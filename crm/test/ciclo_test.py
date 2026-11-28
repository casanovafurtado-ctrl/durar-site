"""Ciclo comercial completo no navegador (Chromium) contra crm/test/local-server.mjs.
Uso: node crm/test/local-server.mjs 8787 &   depois   python3 crm/test/ciclo_test.py [pasta_de_capturas]

Roteiro pedido pela diretoria:
 1. Importar dois condomínios diferentes com o mesmo e-mail de administradora.
 2. Agendar um retorno para hoje e conferir no painel.
 3. Proposta sem retorno mostra "Agendar retorno" sem bloquear o salvamento.
 4. Contrato de R$ 1.500 (digitado "1.500"), duas parcelas de R$ 750, recebimento de uma, saldo R$ 750.
 5. Fechar e abrir o sistema e conferir a gravação.
 6. Dois perfis: compartilhar um serviço mantém o restante da carteira privado.
"""
import json, os, sys, urllib.request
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
    page.goto(f"{BASE}/diretoria/#{hash_part}")
    expect(page.get_by_role("heading", name="Ativar meu acesso")).to_be_visible()
    page.fill("input[name=password]", password)
    page.fill("input[name=confirm]", password)
    page.click("button:has-text('Ativar acesso')")
    expect(page.locator("#feedback")).to_contain_text("Acesso ativado")


def login(page, email, password):
    page.goto(f"{BASE}/diretoria/")
    expect(page.get_by_role("heading", name="Área da Diretoria")).to_be_visible()
    page.fill("input[name=email]", email)
    page.fill("input[name=password]", password)
    page.click("button:has-text('Entrar')")
    expect(page.locator("#logout")).to_be_visible(timeout=8000)


def close_dialog(page):
    page.wait_for_timeout(150)
    page.evaluate("document.getElementById('dlg').open && document.getElementById('dlg').close()")


def open_lead(page, name):
    page.goto(f"{BASE}/diretoria/#carteira")
    page.locator("#leadTable button.link", has_text=name).first.click()
    expect(page.locator("#mt")).to_have_text("Ficha comercial")


csv = os.path.join(OUT, "carteira-administradora.csv")
with open(csv, "w", encoding="utf-8") as f:
    f.write("Condomínio;Síndico;Telefone;E-mail;Cidade\n")
    f.write("Condomínio Atlântico;Marta;81 99999-1001;contato@admprime.test;Recife\n")
    f.write("Edifício Mirante do Mar;Paulo;81 99999-1002;contato@admprime.test;Recife\n")
    f.write("Condomínio Atlântico;Marta;81 99999-1001;contato@admprime.test;Recife\n")

errors = []
with sync_playwright() as p:
    browser = p.chromium.launch()

    get("/__test/bootstrap")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pf = ctx.new_page()
    pf.on("pageerror", lambda e: errors.append(str(e)))
    activate(pf, last_link("casanova@durarengenharia.com.br"), "Senha-Felipe-2026")
    login(pf, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    pf.click("#accessManager")
    pf.click("[data-invite=diego]")
    expect(pf.locator("#inviteStatus")).to_contain_text("Convite encaminhado")
    pf.click("#close")

    # 1. Importação com e-mail de administradora repetido
    pf.goto(f"{BASE}/diretoria/#carteira")
    pf.click("button:has-text('Importar planilha')")
    pf.set_input_files("input[name=sheet]", csv)
    pf.click("button:has-text('Ler planilha')")
    expect(pf.locator("#preview")).to_contain_text("2 novos")
    expect(pf.locator("#preview")).to_contain_text("1 repetidos")
    expect(pf.locator("#preview")).to_contain_text("2 para conferir")
    expect(pf.locator(".import-check")).to_contain_text("Mesmo e-mail em condomínios diferentes")
    pf.screenshot(path=f"{OUT}/ciclo-1-importacao.png")
    pf.click("#importNow")
    expect(pf.locator("#leadTable")).to_contain_text("Condomínio Atlântico")
    expect(pf.locator("#leadTable")).to_contain_text("Edifício Mirante do Mar")
    expect(pf.locator("#leadTable")).to_contain_text("Conferir e-mail")
    ok("Importação: dois condomínios com o mesmo e-mail entram, marcados para conferir; a linha idêntica é ignorada")

    # 2. Retorno para hoje aparece no painel
    open_lead(pf, "Condomínio Atlântico")
    pf.fill("textarea[name=result]", "Síndica pediu para falar depois da reunião do conselho")
    pf.select_option("select[name=stage]", "Contato realizado")
    pf.fill("input[name=task]", "Ligar para a síndica após a reunião do conselho")
    today = pf.evaluate("day(0)")
    pf.fill("input[name=next]", today)
    pf.click("#form button[type=submit]")
    expect(pf.locator("#toast")).to_contain_text("Registro salvo")
    pf.goto(f"{BASE}/diretoria/#painel")
    item = pf.locator(".agenda-group.today .agenda-item").first
    expect(item).to_contain_text("Condomínio Atlântico")
    expect(item).to_contain_text("Ligar para a síndica após a reunião do conselho")
    expect(item).to_contain_text("Hoje")
    pf.screenshot(path=f"{OUT}/ciclo-2-painel-hoje.png")
    item.click()
    expect(pf.locator(".followup")).to_contain_text("Retorno combinado · Hoje")
    expect(pf.locator("textarea[name=result]")).to_be_visible()
    expect(pf.locator(".detail")).to_contain_text("Contato registrado · Síndica pediu")
    close_dialog(pf)
    ok("Retorno de hoje aparece no painel como 'Condomínio Atlântico · Ligar para a síndica... · Hoje' e abre a ficha para registrar o resultado")

    # 3. Proposta sem retorno: aviso discreto, salva normalmente
    open_lead(pf, "Edifício Mirante do Mar")
    pf.select_option("select[name=stage]", "Proposta enviada")
    expect(pf.locator("#returnHint")).to_be_visible()
    pf.fill("input[name=estimate]", "1.500")
    pf.click("#form button[type=submit]")
    expect(pf.locator("#toast")).to_contain_text("Registro salvo")
    expect(pf.locator("#leadTable")).to_contain_text("Agendar retorno")
    expect(pf.locator("#leadTable")).to_contain_text("R$ 1.500,00")
    pf.goto(f"{BASE}/diretoria/#painel")
    expect(pf.locator(".agenda-group.missing")).to_contain_text("Edifício Mirante do Mar")
    ok("Proposta sem data mostra 'Agendar retorno' sem bloquear; potencial '1.500' gravado como R$ 1.500,00")

    # 4. Contrato de R$ 1.500 a partir da ficha, parcelas e recebimento
    open_lead(pf, "Condomínio Atlântico")
    pf.click("button:has-text('Novo serviço deste cliente')")
    expect(pf.locator("#mt")).to_have_text("Novo contrato")
    pf.fill("input[name=dealValue]", "1.500")
    pf.click("#form button[type=submit]")
    expect(pf.locator("#toast")).to_contain_text("Registro salvo")
    close_dialog(pf)
    pf.goto(f"{BASE}/diretoria/#carteira")
    row = pf.locator("#leadTable tr", has_text="Condomínio Atlântico")
    expect(row).to_contain_text("Ganha")
    pf.goto(f"{BASE}/diretoria/#contratos")
    pf.locator("#content tr.line", has_text="Condomínio Atlântico").first.click()
    expect(pf.locator(".crm-contract")).to_contain_text("R$ 1.500,00")
    for label in ["Entrada", "Entrega do laudo"]:
        pf.click(".crm-contract button:has-text('Lançar parcela')")
        pf.fill("input[name=label]", label)
        pf.fill("input[name=value]", "750")
        if label == "Entrada":
            pf.fill("input[name=receipt]", "750,00")
        pf.click("#form button[type=submit]")
        expect(pf.locator("#toast")).to_contain_text("Registro salvo")
        close_dialog(pf)
        pf.goto(f"{BASE}/diretoria/#contratos")
        pf.locator("#content tr.line", has_text="Condomínio Atlântico").first.click()
    expect(pf.locator("#mb")).to_contain_text("Entrega do laudo")
    expect(pf.locator("#mb")).to_contain_text("Recebida")
    table_text = pf.locator("#mb").inner_text().replace("\xa0", " ")
    assert table_text.count("R$ 750,00") >= 3, table_text
    close_dialog(pf)
    pf.goto(f"{BASE}/diretoria/#painel")
    saldo = pf.locator(".metric", has_text="Saldo a receber")
    recebido = pf.locator(".metric", has_text="Recebido")
    expect(saldo).to_contain_text("R$ 750,00")
    expect(recebido).to_contain_text("R$ 750,00")
    pf.screenshot(path=f"{OUT}/ciclo-4-painel-financeiro.png")
    ok("Contrato digitado como '1.500' vira R$ 1.500,00, marca a ficha como Ganha; 2 parcelas de R$ 750, uma recebida, saldo R$ 750,00")

    # 5. Fechar e abrir de novo
    pf.click("#logout")
    expect(pf.get_by_role("heading", name="Área da Diretoria")).to_be_visible()
    ctx.close()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pf = ctx.new_page()
    pf.on("pageerror", lambda e: errors.append(str(e)))
    login(pf, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    expect(pf.locator(".metric", has_text="Saldo a receber")).to_contain_text("R$ 750,00")
    pf.goto(f"{BASE}/diretoria/#carteira")
    expect(pf.locator("#leadTable")).to_contain_text("Edifício Mirante do Mar")
    expect(pf.locator("#leadTable")).to_contain_text("Ganha")
    ok("Saí, fechei o navegador e entrei de novo: carteira, contrato, parcelas e saldo continuam gravados")

    # 6. Dois perfis: serviço compartilhado com Diego, restante privado
    pf.goto(f"{BASE}/diretoria/#contratos")
    pf.click("button:has-text('Novo contrato')")
    pf.select_option("select[name=leadId]", label="Edifício Mirante do Mar · Paulo")
    pf.check("[data-partner=diego]")
    pf.fill("input[name=dealValue]", "3.200,00")
    pf.click("#form button[type=submit]")
    expect(pf.locator("#toast")).to_contain_text("Registro salvo")
    close_dialog(pf)

    dctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pd = dctx.new_page()
    pd.on("pageerror", lambda e: errors.append(str(e)))
    activate(pd, last_link("carvalho@durarengenharia.com.br"), "Senha-Diego-2026")
    login(pd, "carvalho@durarengenharia.com.br", "Senha-Diego-2026")
    pd.goto(f"{BASE}/diretoria/#contratos")
    expect(pd.locator("#content")).to_contain_text("Edifício Mirante do Mar")
    expect(pd.locator("#content")).not_to_contain_text("Condomínio Atlântico")
    pd.locator("#content tr.line", has_text="Edifício Mirante do Mar").first.click()
    expect(pd.locator(".crm-contract")).to_contain_text("Serviço em parceria")
    expect(pd.locator(".crm-contract")).to_contain_text("81 99999-1002")
    close_dialog(pd)
    pd.goto(f"{BASE}/diretoria/#carteira")
    expect(pd.locator("#leadTable")).not_to_contain_text("Condomínio Atlântico")
    expect(pd.locator("#leadTable")).not_to_contain_text("Mirante")
    pd.goto(f"{BASE}/diretoria/#painel")
    expect(pd.locator(".agenda")).not_to_contain_text("Atlântico")
    ok("Diego vê só o serviço compartilhado com os dados de contato; a carteira e a agenda do Felipe continuam privadas")

    # Celular: painel sem rolagem lateral
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pm = mctx.new_page()
    login(pm, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    pm.goto(f"{BASE}/diretoria/#painel")
    pm.wait_for_timeout(300)
    assert not pm.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    pm.screenshot(path=f"{OUT}/ciclo-celular-painel.png", full_page=True)
    ok("Painel no celular sem rolagem lateral")

    browser.close()

assert not errors, "Erros de JavaScript: " + "; ".join(errors)
ok("Nenhum erro de JavaScript")
print(f"\nOK: {step} verificações do ciclo comercial.")
