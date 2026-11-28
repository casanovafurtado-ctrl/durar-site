"""Ciclo comercial completo no navegador (Chromium) contra crm/test/local-server.mjs.
Uso: reinicie o servidor local (node crm/test/local-server.mjs 8787 &) e rode
     python3 crm/test/ciclo_test.py [pasta_de_capturas]

Roteiro:
 1. Importar dois condomínios diferentes com o mesmo e-mail de administradora.
 2. Próximo contato de relacionamento para hoje aparece no painel.
 3. Duas oportunidades para o mesmo condomínio; uma em parceria com o Diego.
 4. Proposta sem decisor e sem retorno mostra o aviso, sem bloquear; com data de decisão entra em "decisão nesta semana".
 5. Ganhar gera contrato de R$ 1.500 ("1.500"), duas parcelas de R$ 750, recebe uma, saldo R$ 750.
 6. Perdida exige motivo; Adiada exige data e volta para a agenda.
 7. Resultados mostram taxa de ganho, origem, motivo de perda e lote para reativar.
 8. Mensagem pronta preenchida com o nome do contato e registrada no histórico.
 9. Sair e entrar de novo: tudo gravado.
10. Diego vê só a oportunidade compartilhada com o contato do cliente; a carteira do Felipe continua privada.
11. Celular sem rolagem lateral.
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
    page.goto(f"{BASE}/area-interna/#{hash_part}")
    expect(page.get_by_role("heading", name="Ativar meu acesso")).to_be_visible()
    page.fill("input[name=password]", password)
    page.fill("input[name=confirm]", password)
    page.click("button:has-text('Ativar acesso')")
    expect(page.locator("#feedback")).to_contain_text("Acesso ativado")


def login(page, email, password):
    page.goto(f"{BASE}/area-interna/")
    expect(page.get_by_role("heading", name="Área interna")).to_be_visible()
    page.fill("input[name=email]", email)
    page.fill("input[name=password]", password)
    page.click("button:has-text('Entrar')")
    expect(page.locator("#logout")).to_be_visible(timeout=8000)


def close_dialog(page):
    page.wait_for_timeout(150)
    page.evaluate("document.getElementById('dlg').open && document.getElementById('dlg').close()")


def save(page):
    page.click("#form button[type=submit]")
    expect(page.locator("#toast")).to_contain_text("Registro salvo")


def open_lead(page, name):
    page.goto(f"{BASE}/area-interna/#carteira")
    page.locator("#leadTable button.link", has_text=name).first.click()
    expect(page.locator("#mt")).to_have_text("Ficha do cliente")


def new_opp(page, lead, service, stage, **fields):
    open_lead(page, lead)
    page.click("#mb button:has-text('Nova oportunidade')")
    expect(page.locator("#mt")).to_have_text("Nova oportunidade")
    page.select_option("select[name=service]", service)
    page.select_option("select[name=stage]", stage)
    for k, v in fields.items():
        sel = f"[name={k}]"
        if page.locator(f"select{sel}").count():
            page.select_option(f"select{sel}", v)
        else:
            page.fill(sel, v)


def open_opp(page, text):
    page.goto(f"{BASE}/area-interna/#oportunidades")
    page.evaluate("oppTab='Abertas';render()")
    page.locator(".opp-card", has_text=text).first.click()
    expect(page.locator("#mt")).to_have_text("Oportunidade")


csv = os.path.join(OUT, "carteira-administradora.csv")
with open(csv, "w", encoding="utf-8") as f:
    f.write("Condomínio;Síndico;Telefone;E-mail;Cidade\n")
    f.write("Condomínio Atlântico;Marta Lima;81 99999-1001;contato@admprime.test;Recife\n")
    f.write("Edifício Mirante do Mar;Paulo;81 99999-1002;contato@admprime.test;Recife\n")
    f.write("Condomínio Atlântico;Marta Lima;81 99999-1001;contato@admprime.test;Recife\n")
    f.write("Residencial Jardins;Clara;82 98888-2003;clara@jardins.test;Maceió\n")

errors = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    get("/__test/bootstrap")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
    pf = ctx.new_page()
    pf.on("pageerror", lambda e: errors.append(str(e)))
    activate(pf, last_link("casanova@durarengenharia.com.br"), "Senha-Felipe-2026")
    login(pf, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    today = pf.evaluate("day(0)")
    in2 = pf.evaluate("day(2)")
    pf.click("#accessManager")
    pf.click("[data-invite=diego]")
    expect(pf.locator("#inviteStatus")).to_contain_text("Convite encaminhado")
    pf.click("#close")

    # 1. Importação
    pf.goto(f"{BASE}/area-interna/#carteira")
    pf.click("button:has-text('Importar planilha')")
    pf.set_input_files("input[name=sheet]", csv)
    pf.click("button:has-text('Ler planilha')")
    expect(pf.locator("#preview")).to_contain_text("3 novos")
    expect(pf.locator("#preview")).to_contain_text("1 repetidos")
    expect(pf.locator("#preview")).to_contain_text("2 para conferir")
    pf.screenshot(path=f"{OUT}/ciclo-1-importacao.png")
    pf.click("#importNow")
    expect(pf.locator("#leadTable")).to_contain_text("Edifício Mirante do Mar")
    expect(pf.locator("#leadTable")).to_contain_text("Conferir e-mail")
    ok("Importação: dois condomínios com o mesmo e-mail entram marcados para conferir; a linha idêntica é ignorada")

    # 2. Relacionamento: próximo contato hoje
    open_lead(pf, "Residencial Jardins")
    pf.fill("textarea[name=result]", "Conversamos no curso de síndicos")
    pf.fill("input[name=task]", "Mandar mensagem de reativação")
    pf.fill("input[name=next]", today)
    save(pf)
    pf.goto(f"{BASE}/area-interna/#painel")
    expect(pf.locator(".agenda-group.today")).to_contain_text("Residencial Jardins")
    ok("Próximo contato de relacionamento marcado para hoje aparece em 'Quem preciso contatar hoje'")

    # 3. Duas oportunidades para o mesmo condomínio
    new_opp(pf, "Condomínio Atlântico", "Inspeção de fachada", "Demanda identificada",
            task="Ligar para a síndica após a reunião do conselho", next=today, origin="Indicação",
            reason="Conselho vai discutir a fachada na próxima reunião", estimate="1.500")
    expect(pf.locator("#stageGuide")).to_contain_text("Avança quando o contato confirma")
    save(pf)
    new_opp(pf, "Condomínio Atlântico", "Plano de manutenção", "Proposta em decisão", origin="Indicação", proposed="3.200,00")
    pf.check("[data-partner=diego]")
    expect(pf.locator("#returnHint")).to_contain_text("Toda proposta da DURAR sai com decisor")
    save(pf)
    pf.goto(f"{BASE}/area-interna/#painel")
    item = pf.locator(".agenda-group.today .agenda-item", has_text="Inspeção de fachada")
    expect(item).to_contain_text("Condomínio Atlântico")
    expect(item).to_contain_text("Ligar para a síndica após a reunião do conselho")
    expect(item).to_contain_text("Hoje")
    expect(pf.locator("section.agenda", has_text="Oportunidades sem próxima ação")).to_contain_text("Plano de manutenção")
    ok("Duas oportunidades para o mesmo condomínio; a de hoje aparece no painel e a proposta sem retorno cai em 'sem próxima ação'")

    # 4. Proposta com decisor e data de decisão
    open_opp(pf, "Plano de manutenção")
    pf.fill("input[name=decider]", "Conselho consultivo")
    pf.fill("input[name=decisionDate]", in2)
    pf.fill("input[name=task]", "Apresentar a proposta à síndica")
    pf.fill("input[name=next]", in2)
    expect(pf.locator("#returnHint")).to_be_hidden()
    save(pf)
    pf.goto(f"{BASE}/area-interna/#painel")
    expect(pf.locator("section.agenda", has_text="Propostas com decisão nesta semana")).to_contain_text("Conselho consultivo")
    pf.screenshot(path=f"{OUT}/ciclo-2-painel.png", full_page=True)
    ok("Proposta com decisor e data de decisão aparece em 'Propostas com decisão nesta semana'")

    # 5. Ganhar: contrato, parcelas e saldo
    open_opp(pf, "Inspeção de fachada")
    pf.click("#mb button:has-text('Ganhou')")
    expect(pf.locator("#mt")).to_have_text("Novo contrato")
    expect(pf.locator("input[name=dealValue]")).to_have_value("1.500,00")
    pf.fill("input[name=dealValue]", "1.500")
    save(pf)
    close_dialog(pf)
    pf.goto(f"{BASE}/area-interna/#oportunidades")
    pf.evaluate("oppTab='Ganha';render()")
    expect(pf.locator("#content")).to_contain_text("Inspeção de fachada")
    pf.goto(f"{BASE}/area-interna/#contratos")
    pf.locator("#content tr.line", has_text="Condomínio Atlântico").first.click()
    expect(pf.locator(".crm-contract")).to_contain_text("R$ 1.500,00")
    for label in ["Entrada", "Entrega do laudo"]:
        pf.click(".crm-contract button:has-text('Lançar parcela')")
        pf.fill("input[name=label]", label)
        pf.fill("input[name=value]", "750")
        if label == "Entrada":
            pf.fill("input[name=receipt]", "750,00")
        save(pf)
        close_dialog(pf)
        pf.goto(f"{BASE}/area-interna/#contratos")
        pf.locator("#content tr.line", has_text="Condomínio Atlântico").first.click()
    txt = pf.locator("#mb").inner_text().replace("\xa0", " ")
    assert txt.count("R$ 750,00") >= 3 and "Recebida" in txt, txt
    close_dialog(pf)
    pf.goto(f"{BASE}/area-interna/#painel")
    expect(pf.locator(".metric", has_text="Saldo a receber")).to_contain_text("R$ 750,00")
    expect(pf.locator(".metric", has_text="Recebido")).to_contain_text("R$ 750,00")
    ok("Ganhou: contrato de R$ 1.500,00 gerado da oportunidade, 2 parcelas de R$ 750, uma recebida, saldo R$ 750,00")

    # 6. Perdida exige motivo; Adiada exige data e volta para a agenda
    new_opp(pf, "Edifício Mirante do Mar", "Laudo técnico", "Perdida", origin="Prospecção ativa", estimate="2.000")
    pf.click("#form button[type=submit]")
    expect(pf.locator("#err")).to_contain_text("Informe o motivo da perda")
    pf.select_option("select[name=lossReason]", "Preço")
    save(pf)
    new_opp(pf, "Edifício Mirante do Mar", "Inspeção predial", "Adiada", origin="Prospecção ativa")
    pf.click("#form button[type=submit]")
    expect(pf.locator("#err")).to_contain_text("Informe quando retomar")
    pf.fill("input[name=resumeOn]", today)
    pf.fill("input[name=resumeNote]", "Depois da assembleia de orçamento")
    save(pf)
    pf.goto(f"{BASE}/area-interna/#painel")
    expect(pf.locator(".agenda-group.today")).to_contain_text("Retomar conversa · Depois da assembleia de orçamento")
    ok("Perdida exige motivo; Adiada exige data e volta para a agenda no dia de retomar")

    # 7. Resultados
    pf.goto(f"{BASE}/area-interna/#resultados")
    expect(pf.locator(".metric", has_text="Taxa de ganho")).to_contain_text("50%")
    expect(pf.locator("section.panel", has_text="De onde vêm as vendas")).to_contain_text("Indicação")
    expect(pf.locator("section.panel", has_text="Por que perdemos")).to_contain_text("Preço")
    expect(pf.locator("section.panel", has_text="quem reativar")).to_contain_text("Próximo lote de 20")
    pf.screenshot(path=f"{OUT}/ciclo-3-resultados.png", full_page=True)
    ok("Resultados: taxa de ganho 50%, vendas por origem, motivo de perda e lote para reativar")

    # 8. Mensagem pronta
    open_opp(pf, "Plano de manutenção")
    pf.click("#mb button:has-text('Mensagem pronta')")
    expect(pf.locator("#mt")).to_have_text("Mensagem pronta")
    expect(pf.locator("#msgText")).to_contain_text("Marta")
    expect(pf.locator("#msgWa")).to_be_visible()
    pf.screenshot(path=f"{OUT}/ciclo-4-mensagem.png")
    pf.click("#msgCopy")
    expect(pf.locator("#msgStatus")).to_contain_text("Registrado no histórico")
    close_dialog(pf)
    open_opp(pf, "Plano de manutenção")
    expect(pf.locator("#mb")).to_contain_text("Mensagem · ")
    close_dialog(pf)
    ok("Mensagem pronta preenchida com o nome da síndica, com WhatsApp e cópia; envio registrado no histórico")

    # 9. Persistência
    pf.click("#logout")
    ctx.close()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pf = ctx.new_page()
    pf.on("pageerror", lambda e: errors.append(str(e)))
    login(pf, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    expect(pf.locator(".metric", has_text="Saldo a receber")).to_contain_text("R$ 750,00")
    pf.goto(f"{BASE}/area-interna/#oportunidades")
    expect(pf.locator(".board")).to_contain_text("Plano de manutenção")
    pf.screenshot(path=f"{OUT}/ciclo-5-quadro.png")
    ok("Saí e entrei de novo: carteira, oportunidades, contrato, parcelas e saldo continuam gravados")

    # 10. Diego
    dctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pd = dctx.new_page()
    pd.on("pageerror", lambda e: errors.append(str(e)))
    activate(pd, last_link("carvalho@durarengenharia.com.br"), "Senha-Diego-2026")
    login(pd, "carvalho@durarengenharia.com.br", "Senha-Diego-2026")
    pd.goto(f"{BASE}/area-interna/#oportunidades")
    expect(pd.locator(".board")).to_contain_text("Plano de manutenção")
    expect(pd.locator(".board")).not_to_contain_text("Inspeção de fachada")
    expect(pd.locator(".board")).not_to_contain_text("Mirante")
    pd.locator(".opp-card", has_text="Plano de manutenção").click()
    expect(pd.locator(".followup")).to_contain_text("Marta Lima")
    expect(pd.locator(".followup")).to_contain_text("Oportunidade de Felipe Casa Nova")
    expect(pd.locator("#mb button:has-text('Ganhou')")).to_have_count(0)
    pd.fill("input[name=task]", "Visita técnica com o Diego")
    save(pd)
    pd.goto(f"{BASE}/area-interna/#carteira")
    expect(pd.locator("#leadTable")).not_to_contain_text("Atlântico")
    expect(pd.locator("#leadTable")).not_to_contain_text("Jardins")
    pd.goto(f"{BASE}/area-interna/#painel")
    expect(pd.locator("#content")).not_to_contain_text("Residencial Jardins")
    pf.reload()
    pf.goto(f"{BASE}/area-interna/#oportunidades")
    pf.locator(".opp-card", has_text="Plano de manutenção").click()
    expect(pf.locator("input[name=task]")).to_have_value("Visita técnica com o Diego")
    close_dialog(pf)
    ok("Diego vê só a oportunidade compartilhada, com o contato da síndica, e atualiza o próximo passo; carteira e agenda do Felipe continuam privadas")

    # 11. Celular
    mctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pm = mctx.new_page()
    pm.on("pageerror", lambda e: errors.append(str(e)))
    login(pm, "casanova@durarengenharia.com.br", "Senha-Felipe-2026")
    for hsh in ["painel", "oportunidades", "resultados", "carteira"]:
        pm.goto(f"{BASE}/area-interna/#{hsh}")
        pm.wait_for_timeout(300)
        assert not pm.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth"), hsh
    pm.goto(f"{BASE}/area-interna/#painel")
    pm.wait_for_timeout(300)
    pm.screenshot(path=f"{OUT}/ciclo-6-celular.png", full_page=True)
    ok("Painel, oportunidades, resultados e carteira no celular sem rolagem lateral")
    browser.close()

assert not errors, "Erros de JavaScript: " + "; ".join(errors)
ok("Nenhum erro de JavaScript")
print(f"\nOK: {step} verificações do ciclo comercial.")
