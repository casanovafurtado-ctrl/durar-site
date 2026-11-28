"""Teste no navegador real (Chromium) contra crm/test/local-server.mjs.
Uso: node crm/test/local-server.mjs 8787 &   depois   python3 crm/test/browser_test.py [pasta_de_capturas]
"""
import json, os, sys, urllib.request
import openpyxl
from playwright.sync_api import sync_playwright, expect

BASE = "http://localhost:8787"
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp"
os.makedirs(OUT, exist_ok=True)
step = 0


def ok(msg):
    global step
    step += 1
    print(f"  ✓ {step}. {msg}")


def get(path):
    return json.loads(urllib.request.urlopen(BASE + path).read())


def last_link(to):
    return [m for m in get("/__test/outbox") if m["to"] == to][-1]["link"].split("#")[1]


def activate(page, hash_part, password):
    page.goto(f"{BASE}/area-interna/#{hash_part}")
    expect(page.get_by_role("heading", name="Ativar meu acesso")).to_be_visible()
    page.fill("input[name=password]", password)
    page.fill("input[name=confirm]", password)
    page.click("button:has-text('Ativar acesso')")
    expect(page.locator("#feedback")).to_contain_text("Acesso ativado")


def close_dialog(page):
    if page.evaluate("document.getElementById('dlg').open"):
        page.click("#close")


def login(page, email, password):
    page.goto(f"{BASE}/area-interna/")
    expect(page.get_by_role("heading", name="Área interna")).to_be_visible()
    page.fill("input[name=email]", email)
    page.fill("input[name=password]", password)
    page.click("button:has-text('Entrar')")
    expect(page.locator("#logout")).to_be_visible(timeout=8000)


# Planilha de teste com duas abas, uma linha repetida e uma sem identificação.
xlsx = os.path.join(OUT, "carteira-teste.xlsx")
wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Contatos"
ws.append(["Condomínio", "Síndico", "Telefone", "E-mail", "Cidade"])
ws.append(["Condomínio Mar Azul", "Ana", "82 99999-0001", "ana@marazul.test", "Maceió"])
ws.append(["Edifício Solar", "Bruno", "81 98888-0002", "bruno@solar.test", "Recife"])
ws.append(["Condomínio Mar Azul", "Ana", "82 99999-0001", "ana@marazul.test", "Maceió"])
ws.append(["", "", "", "", "Sem nome"])
wb.create_sheet("Outra aba").append(["x"])
wb.save(xlsx)

errors = []
with sync_playwright() as p:
    browser = p.chromium.launch()

    # Felipe: convite de implantação, ativação, login, Gerenciar acessos.
    get("/__test/bootstrap")
    fel = browser.new_context(viewport={"width": 1440, "height": 900})
    pf = fel.new_page()
    pf.on("pageerror", lambda e: errors.append(str(e)))
    activate(pf, last_link("casanova@durarengenharia.com.br"), "Senha-Felipe-2026")
    login(pf, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    expect(pf.locator("#accessManager")).to_be_visible()
    expect(pf.locator(".profile")).to_contain_text("Felipe Casa Nova")
    ok("Felipe ativa o convite, escolhe a senha, entra e vê Gerenciar acessos")
    pf.screenshot(path=f"{OUT}/crm-painel-desktop.png")

    pf.click("#accessManager")
    pf.click("[data-invite=diego]")
    expect(pf.locator("#inviteStatus")).to_contain_text("Convite encaminhado")
    pf.click("[data-invite=luma]")
    expect(pf.locator("#inviteStatus")).to_contain_text("Convite encaminhado")
    pf.click("#close")
    ok("Felipe convida Diego e Luma pela tela de Gerenciar acessos")

    # Diego: ativa, importa a planilha, cria serviço com o Felipe marcado.
    dio = browser.new_context(viewport={"width": 1440, "height": 900})
    pd = dio.new_page()
    pd.on("pageerror", lambda e: errors.append(str(e)))
    activate(pd, last_link("carvalho@durarengenharia.com.br"), "Senha-Diego-2026")
    login(pd, "carvalho@durarengenharia.com.br", "Senha-Diego-2026")
    expect(pd.locator("#accessManager")).to_have_count(0)
    pd.goto(f"{BASE}/area-interna/#carteira")
    pd.click("button:has-text('Importar planilha')")
    pd.set_input_files("input[name=sheet]", xlsx)
    pd.click("button:has-text('Ler planilha')")
    expect(pd.locator("#preview")).to_contain_text("2 novos")
    expect(pd.locator("#preview")).to_contain_text("1 repetidos")
    expect(pd.locator("#preview")).to_contain_text("1 sem identificação")
    expect(pd.locator("#sheetChoice option")).to_have_count(2)
    pd.click("#importNow")
    expect(pd.locator("#leadTable")).to_contain_text("Edifício Solar")
    ok("Diego importa planilha Excel: escolha da aba, prévia, 2 novos, 1 repetido, 1 sem nome")

    pd.goto(f"{BASE}/area-interna/#contratos")
    pd.click("button:has-text('Novo contrato')")
    pd.select_option("select[name=leadId]", label="Condomínio Mar Azul · Ana")
    pd.check("[data-partner=felipe]")
    pd.fill("input[name=dealValue]", "12.500,00")
    pd.click("#form button[type=submit]")
    expect(pd.locator("#toast")).to_contain_text("Registro salvo")
    close_dialog(pd)
    pd.click("button:has-text('Novo contrato')")
    pd.select_option("select[name=leadId]", label="Edifício Solar · Bruno")
    pd.fill("input[name=dealValue]", "8.000,00")
    pd.click("#form button[type=submit]")
    expect(pd.locator("#toast")).to_contain_text("Registro salvo")
    close_dialog(pd)
    ok("Diego cria dois serviços pela tela: um com Felipe marcado, outro individual")

    # Felipe atualiza: vê só o serviço compartilhado, sem a carteira do Diego.
    pf.goto(f"{BASE}/area-interna/#contratos")
    pf.reload()
    expect(pf.locator("#content")).to_contain_text("Condomínio Mar Azul")
    expect(pf.locator("#content")).not_to_contain_text("Edifício Solar")
    pf.goto(f"{BASE}/area-interna/#carteira")
    expect(pf.locator("#leadTable")).not_to_contain_text("Mar Azul")
    ok("Felipe vê só o serviço em que foi marcado; a carteira do Diego não aparece")

    # Luma: não vê nada do Diego.
    lu = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pl = lu.new_page()
    pl.on("pageerror", lambda e: errors.append(str(e)))
    activate(pl, last_link("luma@durarengenharia.com.br"), "Senha-Luma-20266")
    login(pl, "luma@durarengenharia.com.br", "Senha-Luma-20266")
    pl.goto(f"{BASE}/area-interna/#contratos")
    expect(pl.locator("#content")).not_to_contain_text("Mar Azul")
    overflow = pl.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    assert not overflow, "CRM com rolagem horizontal no celular"
    pl.goto(f"{BASE}/area-interna/#painel")
    pl.wait_for_timeout(400)
    pl.screenshot(path=f"{OUT}/crm-painel-celular.png", full_page=True)
    ok("Luma (no celular) não vê os serviços do Diego; CRM sem rolagem lateral no celular")

    # Persistência: Diego sai e entra de novo.
    pd.click("#logout")
    expect(pd.get_by_role("heading", name="Área interna")).to_be_visible()
    login(pd, "carvalho@durarengenharia.com.br", "Senha-Diego-2026")
    pd.goto(f"{BASE}/area-interna/#carteira")
    expect(pd.locator("#leadTable")).to_contain_text("Edifício Solar")
    pd.goto(f"{BASE}/area-interna/#contratos")
    expect(pd.locator("#content")).to_contain_text("Edifício Solar")
    pd.screenshot(path=f"{OUT}/crm-contratos-desktop.png")
    ok("Diego sai e entra de novo: carteira importada e serviços preservados")

    # Senha errada e convite reaproveitado.
    anon = browser.new_context().new_page()
    anon.goto(f"{BASE}/area-interna/")
    anon.fill("input[name=email]", "carvalho@durarengenharia.com.br")
    anon.fill("input[name=password]", "senha-errada-123")
    anon.click("button:has-text('Entrar')")
    expect(anon.locator("#feedback")).to_contain_text("Confira seu e-mail e senha")
    anon = anon.context.new_page()
    anon.goto(f"{BASE}/area-interna/#{last_link('carvalho@durarengenharia.com.br')}")
    anon.fill("input[name=password]", "Outra-Senha-2026")
    anon.fill("input[name=confirm]", "Outra-Senha-2026")
    anon.click("button:has-text('Ativar acesso')")
    expect(anon.locator("#feedback")).to_contain_text("Convite inválido ou expirado")
    ok("Senha errada recusada; link de convite já usado não funciona de novo")

    browser.close()

assert not errors, "Erros de JavaScript na página: " + "; ".join(errors)
ok("Nenhum erro de JavaScript nas páginas do CRM")
print(f"\nOK: {step} verificações no navegador.")
