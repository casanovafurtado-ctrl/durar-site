"""Gera o site DURAR em várias páginas (menu em camadas).
Uso: python3 site.py [BASE]   BASE padrão '/nova/' (prévia). Para publicar na raiz: BASE='/'."""
import json, html, re, sys, os, urllib.parse
S='/tmp/claude-0/-home-claude/c7d5fee8-640e-5493-a020-649302415794/scratchpad'
R='/home/claude/durar-site'
BASE=sys.argv[1] if len(sys.argv)>1 else '/nova/'
OUT=R+BASE.rstrip('/') if BASE!='/' else R
PREVIEW=BASE!='/'
e=html.escape
fachada=open(S+'/fachada2.svg').read()
mapa=open(S+'/map.svg').read()
faqs=json.load(open(S+'/faqs.json'))
svcs=json.load(open(S+'/services.json'))
wapath=re.search(r'<path d="([^"]+)"',open(S+'/wa.html').read()).group(1)
waicon=f'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{wapath}"/></svg>'
lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>'
chev='<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'

def U(p=''): return BASE+p
def svc_url(slug): return U('servicos/'+slug+'.html')
def contato(svc=None,who=None):
    q={}
    if svc: q['servico']=svc
    if who: q['perfil']=who
    return U('contato.html')+('?'+urllib.parse.urlencode(q) if q else '')+'#formulario'
byname={s['name']:s for s in svcs}

cats=[('Inspeções e diagnósticos','inspecoes',['Inspeção Predial','Inspeções Especializadas','Inspeção em Garantia','Recebimento de Obras','Vistoria Cautelar','Inspeção de Obras Paralisadas']),
      ('Ensaios','ensaios',['Ensaios Técnicos','Ensaios de Desempenho e Durabilidade']),
      ('Consultoria e obras','consultoria',['Consultoria Técnica','Acompanhamento Técnico de Obras (ATO)','Assistência Técnica']),
      ('Projetos e manutenção','projetos',['Projeto de Impermeabilização','Plano de Manutenção','Manual do Proprietário']),
      ('Documentação técnica','documentacao',['Laudos Técnicos','Pareceres Técnicos'])]
catof={n:(c,k) for c,k,l in cats for n in l}

deliver={
 'inspecoes':[('Diagnóstico das anomalias','O que foi encontrado, onde está e a causa provável.'),('Grau de risco e ordem de prioridade','O que é urgente, o que pode ser planejado e o que é rotina.'),('Recomendações técnicas','Como corrigir e como evitar que o problema volte.'),('Registro fotográfico','Cada ponto documentado para consulta e para a obra.'),('ART do responsável técnico','Responsabilidade registrada no conselho profissional.')],
 'ensaios':[('Resultados interpretados','Os números dos ensaios traduzidos em conclusão técnica.'),('Relação com o diagnóstico','O que os resultados confirmam ou descartam sobre a causa.'),('Recomendações técnicas','O que fazer a partir do que foi medido.'),('ART do responsável técnico','Responsabilidade registrada no conselho profissional.')],
 'consultoria':[('Parecer ou relatório de acompanhamento','Registro do que foi analisado, verificado e decidido.'),('Orientação para a decisão','Caminhos possíveis, com riscos e consequências de cada um.'),('Registro fotográfico','Evidência de cada etapa acompanhada.'),('ART do responsável técnico','Responsabilidade registrada no conselho profissional.')],
 'projetos':[('Documento técnico completo','Projeto, plano ou manual pronto para uso.'),('Especificações e rotinas','Materiais, sistemas, periodicidade e responsáveis.'),('Base normativa','Referência às normas técnicas aplicáveis.'),('ART do responsável técnico','Responsabilidade registrada no conselho profissional.')],
 'documentacao':[('Documento fundamentado','Conclusões apoiadas em vistoria, ensaios e normas técnicas.'),('Linguagem clara','Escrito para ser entendido por quem decide, inclusive advogados e conselhos.'),('Registro fotográfico','Evidências organizadas e referenciadas.'),('ART do responsável técnico','Responsabilidade registrada no conselho profissional.')],
}
when={
 'Inspeção Predial':['O prédio nunca passou por uma inspeção predial completa, ou a última foi há anos.','O condomínio ou a empresa vai definir o orçamento de manutenção e não sabe por onde começar.','O município exige inspeção periódica e o prazo está chegando.','Um novo síndico ou gestor assumiu e quer saber o estado real do patrimônio.'],
 'Inspeções Especializadas':['A fachada tem fissuras, manchas ou revestimento soltando.','Infiltração em cobertura, piscina ou reservatório que não se resolve.','Há dúvida sobre um sistema específico, como estrutura, impermeabilização ou SPDA.','Estruturas de concreto em galpões, plantas industriais ou obras de infraestrutura mostram sinais de deterioração.'],
 'Inspeção em Garantia':['Os prazos de garantia da construtora estão perto do fim.','Falhas começaram a aparecer nos primeiros anos da edificação.','O condomínio ou o proprietário precisa documentar o pedido de reparo à construtora.'],
 'Recebimento de Obras':['O condomínio vai receber as áreas comuns do empreendimento.','A construtora quer corrigir pendências antes de entregar.','O comprador quer conferir a unidade antes de assinar o recebimento.'],
 'Vistoria Cautelar':['Uma obra, demolição ou escavação vai começar ao lado de imóveis vizinhos.','Uma reforma grande vai acontecer dentro de um condomínio.','É preciso registrar o estado prévio para evitar disputa depois.'],
 'Inspeção de Obras Paralisadas':['A obra está parada há meses ou anos.','Alguém vai comprar ou retomar um empreendimento interrompido.','É preciso saber o que pode ser aproveitado e o que precisa ser refeito.'],
 'Ensaios Técnicos':['O laudo precisa de evidência medida, não só visual.','É preciso confirmar a causa de uma manifestação patológica.','O projeto de recuperação depende de dados reais da estrutura.'],
 'Ensaios de Desempenho e Durabilidade':['A estrutura fica em ambiente agressivo, como maresia ou processo industrial.','É preciso saber quanto o concreto e a armadura já se deterioraram.','A empresa quer planejar a vida útil antes de uma parada forçada.'],
 'Consultoria Técnica':['Uma decisão técnica importante precisa de opinião independente.','As propostas de obra recebidas não se comparam entre si.','É preciso definir o escopo antes de contratar uma empresa executora.'],
 'Acompanhamento Técnico de Obras (ATO)':['Uma obra de recuperação, fachada ou impermeabilização vai começar.','O contratante quer garantir que o projeto seja seguido.','É preciso conferir cada etapa antes de liberar medições.'],
 'Assistência Técnica':['Chegaram reclamações de clientes depois da entrega.','É preciso separar falha construtiva de falta de manutenção.','O atendimento pós-obra precisa de resposta técnica fundamentada.'],
 'Projeto de Impermeabilização':['A infiltração volta mesmo depois de consertada.','Cobertura, piscina, jardineira ou reservatório vai ser reformado.','Uma obra nova precisa especificar o sistema correto.'],
 'Plano de Manutenção':['O condomínio ou a empresa não tem cronograma de manutenção.','Uma inspeção predial apontou prioridades que precisam virar rotina.','É preciso planejar o orçamento de manutenção dos próximos anos.'],
 'Manual do Proprietário':['O empreendimento está perto da entrega.','O manual existente está desatualizado depois de reformas.','A construtora quer orientar o uso e a manutenção de cada sistema.'],
 'Laudos Técnicos':['É preciso um documento técnico para seguro, financiamento ou processo.','A assembleia precisa de base técnica para aprovar uma obra.','É preciso comprovar a causa de um dano.'],
 'Pareceres Técnicos':['É preciso analisar um laudo ou uma proposta de terceiros.','Um advogado precisa de resposta técnica a questões específicas.','Uma segunda opinião técnica pode mudar a decisão.'],
}
ALL=['condominios','construtoras','empresas']
indicated={'Inspeção Predial':ALL,'Inspeções Especializadas':ALL,'Inspeção em Garantia':['condominios','empresas'],'Recebimento de Obras':['condominios','construtoras'],'Vistoria Cautelar':ALL,'Inspeção de Obras Paralisadas':['construtoras','empresas'],'Ensaios Técnicos':ALL,'Ensaios de Desempenho e Durabilidade':ALL,'Consultoria Técnica':ALL,'Acompanhamento Técnico de Obras (ATO)':ALL,'Assistência Técnica':['construtoras'],'Projeto de Impermeabilização':ALL,'Plano de Manutenção':['condominios','empresas'],'Manual do Proprietário':['construtoras'],'Laudos Técnicos':ALL,'Pareceres Técnicos':ALL}
audiences={
 'condominios':dict(nav='Condomínios',seg='Condomínio',short='Síndicos, conselhos e administradoras',
   title='Condomínios',h1='O síndico decide. A DURAR mostra o que o prédio precisa.',
   lead='Placas de revestimento soltando, infiltração que não acaba, garantia da construtora vencendo e um conselho cobrando resposta. O síndico precisa decidir, e a decisão fica no nome dele. A DURAR entrega o diagnóstico que sustenta essa decisão diante do conselho e da assembleia.',
   stakes=[('Segurança de quem passa embaixo','Revestimento e partes de concreto que se soltam da fachada atingem moradores, visitantes e quem está na calçada.'),('Dinheiro do condomínio','Obra contratada sem diagnóstico corrige o sintoma e o problema volta. Propostas sem escopo comum não se comparam e o mais barato sai caro.'),('Responsabilidade do síndico','O Código Civil atribui ao síndico a conservação das partes comuns. Um laudo documenta o que foi verificado e quais providências foram tomadas.')],
   situ=[('A fachada está soltando revestimento ou apareceram fissuras','Mapeamos as anomalias, identificamos as causas e indicamos o que precisa ser recuperado primeiro, com o escopo pronto para a obra.','Inspeções Especializadas'),('O conselho precisa aprovar uma obra e as propostas não se comparam','Definimos um escopo técnico único para todas as empresas cotarem a mesma coisa e acompanhamos a execução depois de contratada.','Consultoria Técnica'),('O prazo de garantia da construtora está acabando','Vistoriamos as áreas comuns, registramos as falhas construtivas e entregamos o laudo para o condomínio cobrar a construtora dentro do prazo.','Inspeção em Garantia'),('O prédio nunca passou por uma inspeção predial completa','Avaliamos sistemas, conservação e uso conforme a ABNT NBR 16747 e organizamos as prioridades de manutenção dos próximos anos.','Inspeção Predial'),('A infiltração volta mesmo depois de consertada','Investigamos a origem da água e projetamos a impermeabilização correta para o local, em vez de repetir o reparo.','Projeto de Impermeabilização')],
   nums=[('Inspeção predial','200+'),('Laudos técnicos','200+'),('Consultoria técnica','195'),('Ensaios técnicos','132'),('Acompanhamento de obras (ATO)','42'),('Gestão de manutenção','32'),('Inspeção especializada','26'),('Projetos','22'),('Inspeção em garantia e recebimento de obra','13')],
   faq=[0,3,4]),
 'construtoras':dict(nav='Construtoras',seg='Construtora',short='Incorporadoras e construtoras',
   title='Construtoras',h1='Entregue, responda e proteja a obra com documentação técnica independente.',
   lead='Reclamação depois da entrega, vizinho alegando dano, obra parada, prazo de garantia correndo. Para a construtora, cada caso sem documentação vira custo, retrabalho e desgaste com o cliente. A DURAR registra, analisa e responde com base técnica.',
   stakes=[('Reputação na entrega','Pendência que o cliente encontra primeiro vira reclamação. Encontrada antes, vira correção de rotina.'),('Custo do pós-obra','Sem análise técnica, a construtora paga por falhas que são de uso ou de falta de manutenção.'),('Risco com vizinhos','Sem registro do estado prévio, qualquer fissura no vizinho pode ser atribuída à obra.')],
   situ=[('O empreendimento está perto da entrega','Vistoriamos as unidades e as áreas comuns antes da entrega, para a equipe corrigir pendências antes do cliente encontrá-las.','Recebimento de Obras'),('A obra vai começar ao lado de imóveis vizinhos','Registramos o estado dos imóveis vizinhos antes do início, protegendo a construtora contra reclamações sem fundamento.','Vistoria Cautelar'),('Chegaram reclamações de clientes depois da entrega','Analisamos cada caso, separamos falha construtiva de falta de manutenção e orientamos a resposta técnica.','Assistência Técnica'),('Uma obra parada precisa ser retomada','Avaliamos o estado da estrutura exposta e definimos o que precisa ser feito para retomar com segurança.','Inspeção de Obras Paralisadas'),('É hora de entregar o manual do proprietário','Elaboramos o manual com uso, manutenção e garantias de cada sistema construtivo do empreendimento.','Manual do Proprietário')],
   nums=[('Consultoria técnica','50'),('Vistoria de recebimento de obra','45'),('Ensaios de desempenho e durabilidade','38'),('Projeto de impermeabilização','27'),('Manual do proprietário','20'),('Vistoria cautelar','15'),('Inspeção de obra paralisada','9')],
   faq=[1,2,4]),
 'empresas':dict(nav='Empresas e indústrias',seg='Comércio / Indústria',short='Indústria, comércio e órgãos públicos',
   title='Empresas e indústrias',h1='Estruturas que não podem parar a operação.',
   lead='Maresia, ambiente químico, carga pesada e manutenção adiada aceleram a deterioração do concreto. Quando o problema aparece, a operação já está em risco. A DURAR mede o estado da estrutura e planeja a intervenção antes da parada forçada.',
   stakes=[('Continuidade da operação','Uma interdição não planejada custa mais do que qualquer inspeção.'),('Segurança do trabalho','Estrutura deteriorada é risco para quem trabalha embaixo e ao lado dela.'),('Patrimônio e auditoria','Seguradoras, auditorias e processos pedem documentação técnica do estado das instalações.')],
   situ=[('As estruturas ficam em ambiente agressivo, como maresia ou processo industrial','Ensaios de durabilidade medem o avanço da corrosão e do desgaste do concreto antes que vire risco para a operação.','Ensaios de Desempenho e Durabilidade'),('É preciso um laudo para seguro, auditoria ou processo','Laudos e pareceres técnicos fundamentados, assinados por especialistas e com ART.','Laudos Técnicos'),('A manutenção das edificações não tem planejamento','Montamos o plano de manutenção com rotinas, periodicidade e prioridades para cada sistema.','Plano de Manutenção'),('Uma obra de recuperação vai começar','Acompanhamos a execução para garantir que o projeto seja seguido e que o dinheiro investido resolva o problema.','Acompanhamento Técnico de Obras (ATO)')],
   nums=[('Laudos técnicos','40'),('Inspeção predial','35'),('Consultoria técnica','24'),('Ensaios de desempenho e durabilidade','20'),('Inspeções especializadas','14'),('Projeto de impermeabilização','12'),('Plano de manutenção','10'),('Acompanhamento técnico de obras (ATO)','8')],
   faq=[1,2,5]),
}
for k,a in audiences.items(): a['url']=U(k+'.html')

clients_all=[('banco-do-brasil','Banco do Brasil',''),('tre-pe','Tribunal Regional Eleitoral de Pernambuco','tall'),('queiroz-galvao','Queiroz Galvão',''),('usiminas','Usiminas',''),('neoenergia-cosern','Neoenergia Cosern','tall'),('senai','SENAI',''),('hyundai','Hyundai','tall'),('r-pontes','R Pontes Construtora',''),('atlantico-sul','Estaleiro Atlântico Sul',''),('globo','Globo',''),('santa-casa','Santa Casa de Misericórdia do Recife','tall'),('pague-menos','Pague Menos',''),('stericycle','Stericycle',''),('faculdade-damas','Faculdade Damas','tall'),('sao-jose-agro','São José Agroindustrial','tall'),('aurum','Aurum',''),('colegio-gge','Colégio GGE','tall'),('laureate','Laureate',''),('refimosal','Refimosal','tall'),('alepe','Alepe',''),('teconsuape','TeconSuape',''),('crop','Crop',''),('xinguara','Frigorífico Xinguara',''),('cgr','Cullen Grummitt & Roe',''),('salinas-maragogi','Salinas Maragogi',''),('smart-fit','Smart Fit',''),('amarante','Amarante',''),('beach-class','Beach Class Residence','tall')]
def logos(n=None): return ''.join(f'<img src="/assets/clientes/{f}.png" alt="{e(a)}" class="{c}" loading="lazy">' for f,a,c in clients_all[:n])

# ---------------- partes comuns ----------------
def mega():
    sol=''.join(f'<a class="mlink" href="{a["url"]}"><b>{e(a["nav"])}</b><span>{e(a["short"])}</span></a>' for a in audiences.values())
    cols=''.join(f'<div class="mcol"><h3>{e(c)}</h3>'+''.join(f'<a href="{svc_url(byname[n]["slug"])}">{e(n)}</a>' for n in l)+'</div>' for c,k,l in cats)
    return f'''<nav class="mnav" id="topNav" aria-label="Principal">
      <div class="mitem"><button class="mtrig" aria-expanded="false" aria-controls="mm-sol">Soluções{chev}</button>
        <div class="mpanel mp-sol" id="mm-sol"><div class="mp-in"><div class="mp-lead"><h3>Para quem trabalhamos</h3><p>Cada perfil enfrenta riscos diferentes. Escolha o seu e veja as situações mais comuns.</p><a class="btn btn-solid" href="{contato()}">Falar com um diretor</a></div><div class="mp-links">{sol}</div></div></div></div>
      <div class="mitem"><button class="mtrig" aria-expanded="false" aria-controls="mm-svc">Serviços{chev}</button>
        <div class="mpanel mp-svc" id="mm-svc"><div class="mp-in"><div class="mcols">{cols}</div><a class="mp-all" href="{U('servicos/')}">Ver todos os serviços</a></div></div></div>
      <div class="mitem"><a class="mtop" href="{U('autodiagnostico.html')}">Autodiagnóstico</a></div>
      <div class="mitem"><a class="mtop" href="{U('como-trabalhamos.html')}">Como trabalhamos</a></div>
      <div class="mitem"><a class="mtop" href="{U('a-durar.html')}">A DURAR</a></div>
      <div class="mitem"><button class="mtrig" aria-expanded="false" aria-controls="mm-cont">Conteúdo{chev}</button>
        <div class="mpanel mp-cont" id="mm-cont"><div class="mp-in"><div class="mp-links">
          <a class="mlink" href="{U('antes-de-contratar.html')}"><b>Antes de contratar uma obra</b><span>Sete perguntas que evitam pagar duas vezes pelo mesmo problema</span></a>
          <a class="mlink" href="{U('autodiagnostico.html')}"><b>Autodiagnóstico</b><span>Descubra em um minuto qual serviço o seu caso pede</span></a>
          <a class="mlink" href="{U('duvidas.html')}"><b>Dúvidas frequentes</b><span>Inspeção predial, laudos, pareceres, prazos e garantia</span></a>
        </div></div></div></div>
      <div class="mitem m-only"><a class="mtop" href="{contato()}">Solicitar proposta</a></div>
    </nav>'''

def head(title,desc,canon):
    robots='<meta name="robots" content="noindex, nofollow">' if PREVIEW else '<meta name="robots" content="index, follow">'
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
{robots}
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="https://www.durarengenharia.com.br{canon}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="DURAR Consultoria e Engenharia">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="https://www.durarengenharia.com.br/assets/og-image.jpg">
<meta name="theme-color" content="#0F2A36">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icon.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/archivo-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/v3.css">
<link rel="stylesheet" href="/css/v4.css">
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top">
  <div class="wrap top-in">
    <a class="top-logo" href="{U()}" aria-label="DURAR, página inicial"><img src="/assets/logo-white.png" alt="DURAR Consultoria e Engenharia"></a>
    {mega()}
    <div class="top-actions">
      <details class="team">
        <summary aria-label="Acesso da equipe">{lock}<span>Equipe</span></summary>
        <div class="team-menu"><a href="/area-interna/">Área interna</a><a href="https://webmail-seguro.com.br/durarengenharia" target="_blank" rel="noopener noreferrer">Webmail</a></div>
      </details>
      <a class="btn btn-light solicitar" href="{contato()}">Solicitar proposta</a>
      <button class="menu-btn" id="menuBtn" aria-label="Abrir menu" aria-expanded="false" aria-controls="topNav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg></button>
    </div>
  </div>
</header>
<main id="conteudo">
'''

def foot():
    sv=''.join(f'<a href="{svc_url(byname[n]["slug"])}">{e(n)}</a>' for n in ['Inspeção Predial','Inspeções Especializadas','Inspeção em Garantia','Laudos Técnicos','Consultoria Técnica'])
    au=''.join(f'<a href="{a["url"]}">{e(a["nav"])}</a>' for a in audiences.values())
    return f'''
<section class="cta-band">
  <div class="wrap cta-in">
    <div><h2>A decisão é sua. O diagnóstico é nosso.</h2><p>Conte o que está acontecendo. Um dos diretores responde e indica o caminho, sem compromisso.</p></div>
    <div class="cta-actions"><a class="btn btn-light" href="{contato()}">Solicitar proposta</a><a class="btn btn-line" href="https://wa.me/5581999169637?text=Ol%C3%A1%2C%20vim%20pelo%20site%20da%20DURAR." target="_blank" rel="noopener">{waicon}WhatsApp</a></div>
  </div>
</section>
</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div><img src="/assets/logo-white.png" alt="DURAR Consultoria e Engenharia"><p>Engenharia consultiva em patologia e durabilidade das construções.</p><p>Rua Ribeiro de Brito, 554, sala 503<br>Boa Viagem, Recife/PE</p><p>CNPJ 59.878.947/0001-42<br>CREA 782602</p></div>
      <div><h4>Soluções</h4>{au}<h4 class="mt">Empresa</h4><a href="{U('a-durar.html')}">A DURAR</a><a href="{U('como-trabalhamos.html')}">Como trabalhamos</a><a href="{U('duvidas.html')}">Dúvidas</a><a href="{U('antes-de-contratar.html')}">Antes de contratar</a><a href="{U('autodiagnostico.html')}">Autodiagnóstico</a></div>
      <div><h4>Serviços</h4>{sv}<a href="{U('servicos/')}">Todos os serviços</a></div>
      <div><h4>Contato</h4><a href="mailto:contato@durarengenharia.com.br">contato@durarengenharia.com.br</a><a href="https://wa.me/5581999169637" target="_blank" rel="noopener">(81) 99916-9637</a><a href="https://wa.me/5584988263450" target="_blank" rel="noopener">(84) 98826-3450</a><h4 class="mt">Equipe</h4><a href="/area-interna/">Área interna</a><a href="https://webmail-seguro.com.br/durarengenharia" target="_blank" rel="noopener">Webmail</a></div>
    </div>
    <div class="foot-bottom"><span>© <span id="year"></span> DURAR Consultoria e Engenharia</span><span class="foot-legal"><a href="{U('privacidade.html')}">Política de Privacidade</a><a href="{U('cookies.html')}">Política de Cookies</a><button type="button" class="linklike" data-cookie-prefs>Preferências de cookies</button></span></div>
  </div>
</footer>
<a class="wa-float" href="https://wa.me/5581999169637" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp"><svg width="28" height="28" viewBox="0 0 24 24" fill="white" aria-hidden="true"><path d="{wapath}"/></svg></a>
<div class="cookie-banner" id="cookieBanner" role="region" aria-label="Aviso de cookies">
  <div class="cookie-banner-inner">
    <p>Usamos cookies necessários para o site funcionar e, só com a sua permissão, cookies de estatística para entender como o site é usado. Saiba mais na <a href="{U('cookies.html')}">Política de Cookies</a>.</p>
    <div class="cookie-actions"><button class="btn btn-line-dark" data-cookie="reject">Recusar não necessários</button><button class="btn btn-line-dark" data-cookie-prefs>Configurar</button><button class="btn btn-line-dark" data-cookie="accept">Aceitar todos</button></div>
  </div>
</div>
<dialog class="cookie-dlg" id="cookieDlg" aria-labelledby="cookieDlgT">
  <form method="dialog" class="cookie-form">
    <h2 id="cookieDlgT">Preferências de cookies</h2>
    <p>Escolha por categoria. Você pode mudar isto quando quiser pelo link "Preferências de cookies" no rodapé.</p>
    <div class="ck-cat"><div><b>Necessários</b><span>Guardam a sua escolha sobre cookies e mantêm o site funcionando. Não podem ser desligados.</span></div><span class="ck-always">Sempre ativos</span></div>
    <label class="ck-cat"><div><b>Estatística</b><span>Google Analytics, para contar visitas e entender quais páginas ajudam mais. Os dados são agregados e não usamos para publicidade.</span></div><input type="checkbox" id="ckStats" role="switch"></label>
    <p class="ck-browser">Você também pode bloquear ou apagar cookies nas configurações do seu navegador.</p>
    <div class="cookie-actions"><button class="btn btn-line-dark" data-cookie="reject" value="reject">Recusar não necessários</button><button class="btn btn-line-dark" data-cookie="save" value="save">Salvar preferências</button><button class="btn btn-line-dark" data-cookie="accept" value="accept">Aceitar todos</button></div>
  </form>
</dialog>
<script src="/js/v3.js"></script>
<script src="/js/v4.js"></script>
</body>
</html>
'''

def crumbs(items):
    return '<nav class="crumbs" aria-label="Você está em"><a href="'+U()+'">Início</a>'+''.join(f'<span aria-hidden="true">/</span>'+(f'<a href="{u}">{e(t)}</a>' if u else f'<span aria-current="page">{e(t)}</span>') for t,u in items)+'</nav>'

def page_hero(items,h1,lead,ctas=True,extra=''):
    c=f'<div class="hero-ctas"><a class="btn btn-light" href="{contato()}">Solicitar proposta</a><a class="btn btn-line" href="https://wa.me/5581999169637" target="_blank" rel="noopener">{waicon}Conversar no WhatsApp</a></div>' if ctas else ''
    return f'<section class="phero"><div class="wrap">{crumbs(items)}<div class="phero-grid"><div><h1>{h1}</h1><p class="hero-lead">{lead}</p>{c}</div>{extra}</div></div></section>'

def sec_head(h,p): return f'<div class="sec-head"><h2>{h}</h2><p>{p}</p></div>'

def case_rows(rows,seg):
    return ''.join(f'''<div class="case-row"><h3>{e(t)}</h3><p>{e(d)}</p><div class="case-svc"><a class="tag" href="{svc_url(byname[s]["slug"])}">{e(s)}</a><a href="{contato(s,seg)}">Pedir proposta deste serviço</a></div></div>''' for t,d,s in rows)

def steps_html(detail=False):
    st=[('Conversa inicial','Entendemos a decisão que você precisa tomar, o prazo e quem vai avaliar o trabalho.','Você conta o que está acontecendo e envia fotos, plantas e laudos anteriores, se houver.'),
        ('Proposta com escopo claro','O que será inspecionado, quais ensaios entram, o prazo e os documentos que você vai receber.','A proposta já vem pronta para ser apresentada ao conselho, à diretoria ou à assembleia.'),
        ('Inspeção em campo','Vistoria com registro fotográfico e ensaios quando o diagnóstico precisa de confirmação.','Os próprios diretores vão a campo. Você só precisa garantir o acesso às áreas combinadas.'),
        ('Laudo e orientação','Diagnóstico, prioridades e recomendações, explicados para quem vai decidir.','O laudo é entregue com ART, e tiramos as dúvidas de quem vai aprovar a próxima etapa.')]
    return '<ol class="steps">'+''.join(f'<li class="step"><span class="step-n">{i+1}</span><h3>{t}</h3><p>{d}</p>'+(f'<p class="step-more">{m}</p>' if detail else '')+'</li>' for i,(t,d,m) in enumerate(st))+'</ol>'

def phases_html():
    ph=[('Conversa inicial','Entendemos a decisão que você precisa tomar, o prazo e quem vai avaliar o trabalho.',
         [('Como acontece','Por telefone, vídeo ou mensagem, com um dos diretores. Quando o caso pede, uma visita rápida ao local antes da proposta.'),
          ('O que ajuda enviar','Fotos dos pontos que preocupam, plantas, laudos anteriores e o histórico de reparos já feitos.'),
          ('O que você leva','Uma orientação sobre o serviço adequado ao caso, sem compromisso de contratação.')]),
        ('Proposta com escopo claro','O que será inspecionado, quais ensaios entram, o prazo e os documentos que você vai receber.',
         [('O que a proposta traz','Sistemas avaliados, ensaios previstos, prazo de entrega, documentos finais, valor e condições.'),
          ('Pronta para aprovar','Escrita para ser apresentada ao conselho, à diretoria ou à assembleia, sem precisar de tradução técnica.'),
          ('Sem surpresa','O que não estiver no escopo fica dito na proposta, para ninguém descobrir depois.')]),
        ('Inspeção em campo','Vistoria com registro fotográfico e ensaios quando o diagnóstico precisa de confirmação.',
         [('Quem vai','Os próprios diretores conduzem a vistoria. Você só precisa garantir o acesso às áreas combinadas.'),
          ('Como investigamos','Inspeção visual detalhada, registro de cada ponto e, quando o caso pede, ensaios em campo ou em laboratório e drone para a fachada.'),
          ('Se houver risco','Ao encontrar um risco imediato, você é avisado na hora, com a orientação do que fazer, sem esperar o laudo.')]),
        ('Laudo e orientação','Diagnóstico, prioridades e recomendações, explicados para quem vai decidir.',
         deliver['inspecoes']+[('Apresentação dos resultados','Explicamos o laudo para quem vai aprovar a próxima etapa e tiramos as dúvidas.')])]
    out='<div class="phases">'
    for i,(t,d,items) in enumerate(ph):
        out+=f'<details class="phase"{" open" if i==0 else ""}><summary><span class="ph-n">{i+1}</span><span class="ph-t"><b>{t}</b><span>{d}</span></span><svg class="ph-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></summary><dl class="ph-body">'+''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a,b in items)+'</dl></details>'
    return out+'</div>'

def report():
    return '''<figure class="report-fig"><div class="report" aria-hidden="true">
        <div class="report-top"><img src="/assets/logo.png" alt=""><span>Laudo de inspeção predial</span></div>
        <h4>Quadro de anomalias</h4><div class="sub">Edifício residencial, Recife/PE</div>
        <table><thead><tr><th>Anomalia</th><th>Local</th><th>Risco</th><th>Prioridade</th></tr></thead><tbody>
        <tr><td>Corrosão de armadura</td><td>Sacadas, 2º ao 6º</td><td><span class="risk c">Crítico</span></td><td>1</td></tr>
        <tr><td>Desplacamento cerâmico</td><td>Fachada leste</td><td><span class="risk c">Crítico</span></td><td>2</td></tr>
        <tr><td>Fissura em viga de borda</td><td>10º pavimento</td><td><span class="risk m">Médio</span></td><td>3</td></tr>
        <tr><td>Infiltração</td><td>Reservatório superior</td><td><span class="risk m">Médio</span></td><td>4</td></tr>
        <tr><td>Selante ressecado</td><td>Esquadrias</td><td><span class="risk b">Mínimo</span></td><td>5</td></tr></tbody></table>
        <div class="report-photos"><div>Foto 01</div><div>Foto 02</div><div>Foto 03</div></div>
      </div><figcaption class="report-note">Exemplo ilustrativo de página de laudo</figcaption></figure>'''

def deliver_list(items): return '<ul class="deliver-list">'+''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a,b in items)+'</ul>'
def faq_html(idx=None):
    items=[faqs[i] for i in idx] if idx else faqs
    return '<div class="faq">'+''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q,a in items)+'</div>'
def dl(nums): return '<dl class="numlist">'+''.join(f'<div><dt>{e(a)}</dt><dd>{b}</dd></div>' for a,b in nums)+'</dl>'
def people(full=False):
    fel=('Felipe Casa Nova Furtado','Diretor técnico comercial','/assets/felipe.jpg',['Mestre em Corrosão e Biocorrosão','Mais de 500 imóveis atendidos como consultor','Diretor ALCONPAT Pernambuco e Alagoas','Professor de pós-graduação e palestrante técnico'],'(81) 99916-9637','5581999169637','casanova@durarengenharia.com.br',
         'Engenheiro civil, especialista em recuperação, inspeção e manutenção de estruturas de concreto armado e em patologia das construções. Atua há mais de 10 anos na área consultiva, com laudos de análise de risco em estruturas de concreto, análise de fachadas e demais sistemas construtivos, monitoramento de obras, termos de referência e consultoria em manutenção e recuperação predial.')
    die=('Diego Carvalho Queiroz','Diretor técnico','/assets/diego.jpg',['Engenharia Civil e Administração de Empresas','Especialista em engenharia diagnóstica','Diretor ALCONPAT Nordeste e membro do IBRACON','Impermeabilização, fachadas e revestimentos'],'(84) 98826-3450','5584988263450','carvalho@durarengenharia.com.br',
         'Engenheiro civil e administrador, especialista em gerenciamento de obras, engenharia diagnóstica, tecnologia da impermeabilização e tecnologia de fachadas e revestimentos. Atua em diagnóstico estrutural, gerenciamento de obras e soluções de impermeabilização e recuperação de fachadas, unindo o rigor técnico da inspeção ao olhar de gestão que uma obra de recuperação exige.')
    out=''
    for n,r,img,li,tel,wa,mail,bio in (fel,die):
        out+=f'<article class="person"><img src="{img}" alt="{e(n)}"><div><h3>{e(n)}</h3><p class="role">{e(r)}</p><ul>'+''.join(f'<li>{e(x)}</li>' for x in li)+'</ul>'+(f'<p class="bio">{e(bio)}</p>' if full else '')+f'<div class="pcontact"><a href="https://wa.me/{wa}" target="_blank" rel="noopener">{tel}</a><a href="mailto:{mail}">{mail}</a></div></div></article>'
    return '<div class="people">'+out+'</div>'

def write(path,content):
    full=OUT+'/'+path
    os.makedirs(os.path.dirname(full),exist_ok=True)
    open(full,'w').write(content)

# ---------------- Início ----------------
exec(open(S+'/gen/home4.py').read())

# ---------------- Páginas por público ----------------
for k,a in audiences.items():
    stakes=''.join(f'<div class="stake"><h3>{e(t)}</h3><p>{e(d)}</p></div>' for t,d in a['stakes'])
    rel=[s for _,_,s in a['situ']]
    relh=''.join(f'<a class="svc-chip" href="{svc_url(byname[s]["slug"])}"><span class="svc-ico">{byname[s]["icon"]}</span><span><b>{e(s)}</b><small>{e(catof[s][0])}</small></span></a>' for s in rel)
    others=''.join(f'<a href="{b["url"]}">{e(b["nav"])}</a>' for kk,b in audiences.items() if kk!=k)
    body=head(f'{a["title"]} | DURAR Consultoria e Engenharia',a['lead'][:155],BASE+k+'.html')+page_hero([('Soluções',None),(a['title'],None)],e(a['h1']),e(a['lead']))+f'''
<section class="sec"><div class="wrap">{sec_head('O que está em jogo','Adiar uma decisão técnica não faz o problema parar. Ele continua avançando, e a conta aumenta.')}<div class="stakes">{stakes}</div></div></section>
<section class="sec sec-alt"><div class="wrap">{sec_head('Situações mais comuns','Encontre a situação mais próxima da sua e peça a proposta já com o serviço certo.')}{case_rows(a['situ'],a['seg'])}<div class="cases-foot"><p>Não encontrou a sua situação?</p><a class="btn btn-line-dark" href="{contato(None,a['seg'])}">Descrever o problema</a></div></div></section>
<section class="sec"><div class="wrap split2"><div><h2>Serviços indicados</h2><p class="lead2">Cada serviço tem página própria, com quando contratar e o que você recebe.</p><div class="svc-chips">{relh}</div><a class="btn btn-line-dark mt2" href="{U('servicos/')}">Ver todos os serviços</a></div><div class="numbox"><h3>O que já entregamos para {e(a['nav'].lower())}</h3>{dl(a['nums'])}</div></div></section>
<section class="sec sec-alt"><div class="wrap">{sec_head('Dúvidas comuns','Se a sua dúvida não estiver aqui, pergunte direto a um dos diretores.')}{faq_html(a['faq'])}<p class="others">Veja também as soluções para {others}.</p></div></section>
'''+foot()
    write(k+'.html',body)

# ---------------- Serviços ----------------
idx=''.join(f'<section class="svc-group" id="{key}"><h2>{e(c)}</h2><div class="svc-grid3">'+''.join(f'<a class="svc-card2" href="{svc_url(byname[n]["slug"])}"><span class="svc-ico">{byname[n]["icon"]}</span><h3>{e(n)}</h3><p>{e(byname[n]["desc"])}</p><span class="more">Quando contratar e o que você recebe</span></a>' for n in l)+'</div></section>' for c,key,l in cats)
jump=''.join(f'<a href="#{key}">{e(c)}</a>' for c,key,l in cats)
body=head('Serviços | DURAR Consultoria e Engenharia','Inspeção predial, inspeções especializadas, inspeção em garantia, vistoria cautelar, ensaios, consultoria, acompanhamento de obras, projetos de impermeabilização, planos de manutenção, laudos e pareceres técnicos.',BASE+'servicos/')+page_hero([('Serviços',None)],'Dezesseis serviços, uma mesma régua técnica','Do diagnóstico à documentação, cada serviço parte da inspeção em campo e termina numa recomendação que o cliente consegue executar.',True,'')+f'<section class="sec"><div class="wrap"><nav class="jump" aria-label="Frentes de serviço">{jump}</nav>{idx}</div></section>'+foot()
write('servicos/index.html',body)

for c,key,l in cats:
    for n in l:
        s=byname[n]
        wl='<ul class="when">'+''.join(f'<li>{e(x)}</li>' for x in when[n])+'</ul>'
        aud=[audiences[x] for x in indicated[n]]
        audh=''.join(f'<a class="tag" href="{a["url"]}">{e(a["nav"])}</a>' for a in aud) or ''.join(f'<a class="tag" href="{a["url"]}">{e(a["nav"])}</a>' for a in audiences.values())
        rel=''.join(f'<a class="svc-chip" href="{svc_url(byname[m]["slug"])}"><span class="svc-ico">{byname[m]["icon"]}</span><span><b>{e(m)}</b><small>{e(c)}</small></span></a>' for m in l if m!=n)
        side=f'''<aside class="svc-side"><span class="svc-ico big">{s["icon"]}</span><p class="side-k">{e(c)}</p><p class="side-t">Indicado para</p><div class="tags">{audh}</div><a class="btn btn-light" href="{contato(n)}">Pedir proposta deste serviço</a><a class="btn btn-line" href="https://wa.me/5581999169637?text={urllib.parse.quote('Olá, vim pelo site da DURAR e quero falar sobre '+n+'.')}" target="_blank" rel="noopener">{waicon}Perguntar no WhatsApp</a></aside>'''
        body=head(f'{n} | DURAR Consultoria e Engenharia',s['desc'][:155],BASE+'servicos/'+s['slug']+'.html')+page_hero([('Serviços',U('servicos/')),(n,None)],e(n),e(s['desc']),False,side)+f'''
<section class="sec"><div class="wrap split2"><div><h2>Quando contratar</h2><p class="lead2">Se alguma dessas situações descreve o seu caso, este é o serviço indicado.</p>{wl}</div><div><h2>O que você recebe</h2>{deliver_list(deliver[key])}</div></div></section>
<section class="sec sec-alt"><div class="wrap">{sec_head('Como funciona','Você sabe o que vai receber, em que prazo e quem é o responsável técnico antes de contratar.')}{steps_html()}</div></section>
'''+(f'<section class="sec"><div class="wrap"><h2 class="h2s">Serviços relacionados</h2><div class="svc-chips">{rel}</div></div></section>' if rel else '')+foot()
        write('servicos/'+s['slug']+'.html',body)

# ---------------- Como trabalhamos ----------------
normas=[('ABNT NBR 16747','Inspeção predial'),('ABNT NBR 5674','Manutenção de edificações'),('ABNT NBR 14037','Manual de uso, operação e manutenção'),('ABNT NBR 15575','Desempenho de edificações habitacionais'),('ABNT NBR 6118','Projeto de estruturas de concreto')]
body=head('Como trabalhamos | DURAR Consultoria e Engenharia','Da conversa inicial ao laudo com ART: como a DURAR conduz inspeções, ensaios e consultorias.',BASE+'como-trabalhamos.html')+page_hero([('Como trabalhamos',None)],'Do primeiro contato ao laudo, sem surpresa','Você sabe o que vai receber, em que prazo e quem é o responsável técnico antes de contratar. E quem conversa com você é quem vai a campo.')+f'''
<section class="sec"><div class="wrap">{sec_head('Quatro etapas','O mesmo método para uma inspeção predial, um ensaio ou um parecer. Clique em cada etapa para ver os detalhes.')}{phases_html()}</div></section>
<section class="sec sec-alt"><div class="wrap deliver"><div><h2>Como é o laudo</h2><p class="lead2">Escrito para quem decide, seja síndico, conselho, gestor ou diretoria, entender o que fazer primeiro, e não só para cumprir uma exigência.</p>{deliver_list(deliver['inspecoes'])}</div>{report()}</div></section>
<section class="sec"><div class="wrap split2"><div><h2>Normas de referência</h2><p class="lead2">O trabalho segue as normas técnicas brasileiras aplicáveis a cada serviço. As principais são estas.</p></div><dl class="numlist light norms">'''+''.join(f'<div><dt>{e(b)}</dt><dd>{e(a)}</dd></div>' for a,b in normas)+'''</dl></div></section>
<section class="sec sec-alt"><div class="wrap split2"><div><h2>O que define o valor da proposta</h2><p class="lead2">Cada caso é orçado depois da conversa inicial, porque o esforço técnico muda muito de uma edificação para outra.</p></div><dl class="numlist light"><div><dt>Tamanho e tipo</dt><dd>Área, número de pavimentos e uso da edificação</dd></div><div><dt>Sistemas avaliados</dt><dd>Estrutura, fachada, impermeabilização, instalações</dd></div><div><dt>Ensaios e equipamentos</dt><dd>Ensaios em campo ou laboratório, drone para a fachada</dd></div><div><dt>Prazo</dt><dd>Data da reunião, assembleia ou entrega</dd></div><div><dt>Local</dt><dd>Deslocamento até a obra</dd></div></dl></div></section>
'''+foot()
write('como-trabalhamos.html',body)

# ---------------- A DURAR ----------------
allnums=''.join(f'<div><h3>{e(a["nav"])}</h3>{dl(a["nums"])}</div>' for a in audiences.values())
body=head('A DURAR | Consultoria e Engenharia','Engenharia consultiva em patologia e durabilidade das construções. Diretores, atuação e números.',BASE+'a-durar.html')+page_hero([('A DURAR',None)],'Especialistas em fazer estruturas durarem','A DURAR reúne engenheiros com formação e experiência em patologia e durabilidade das construções, dos materiais aos sistemas construtivos. Atendemos edificações residenciais, comerciais e industriais, além de pontes, portos e demais construções em concreto armado.')+f'''
<section class="sec"><div class="wrap">{sec_head('Quem assina o seu laudo','Os diretores conduzem o atendimento, vão a campo e assinam cada trabalho.')}{people(True)}</div></section>
<section class="sec facts"><div class="wrap"><div class="sec-head"><h2>Do Nordeste a São Paulo</h2><p>Pernambuco, Alagoas, Rio Grande do Norte, Ceará, Paraíba, Bahia e São Paulo, com inspeções pontuais em qualquer lugar do país.</p></div><div class="facts-grid"><div class="map">{mapa}</div><div><div class="big"><div><strong>600+</strong><span>empreendimentos atendidos</span></div><div><strong>7</strong><span>estados com atendimento direto</span></div><div><strong>13+ anos</strong><span>de experiência técnica dos diretores</span></div></div><div class="seg3">{allnums}</div></div></div></div></section>
<section class="sec"><div class="wrap"><h2 class="h2s" id="clientes">Clientes atendidos</h2><div class="logos all">{logos()}</div></div></section>
'''+foot()
write('a-durar.html',body)

# ---------------- Dúvidas ----------------
body=head('Dúvidas | DURAR Consultoria e Engenharia','Perguntas frequentes sobre inspeção predial, laudos, pareceres, prazos e garantia.',BASE+'duvidas.html')+page_hero([('Dúvidas',None)],'Dúvidas comuns antes de contratar','Se a sua dúvida não estiver aqui, pergunte direto a um dos diretores pelo WhatsApp.')+f'<section class="sec"><div class="wrap narrow">{faq_html()}</div></section>'+foot()
ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
body=body.replace('</head>','<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>\n</head>',1)
write('duvidas.html',body)

# ---------------- Contato ----------------
opts=''.join(f'<option>{e(s["name"])}</option>' for s in svcs)
body=head('Solicitar proposta | DURAR Consultoria e Engenharia','Conte o que está acontecendo na sua edificação e receba uma proposta com o escopo adequado.',BASE+'contato.html')+page_hero([('Solicitar proposta',None)],'Conte o que está acontecendo','Condomínio, obra, loja, galpão ou planta industrial. Com as informações certas, a proposta já vem com o escopo adequado. Se preferir, fale direto com um dos diretores.',False)+f'''
<section class="sec contact-sec" id="formulario"><div class="wrap contact-grid">
  <div><h2 class="h2s">Fale direto com um diretor</h2>
    <div class="direct"><a href="https://wa.me/5581999169637?text=Ol%C3%A1%2C%20Felipe.%20Vim%20pelo%20site%20da%20DURAR." target="_blank" rel="noopener"><img src="/assets/felipe.jpg" alt=""><span><b>Felipe Casa Nova</b><span>WhatsApp (81) 99916-9637</span></span></a><a href="https://wa.me/5584988263450?text=Ol%C3%A1%2C%20Diego.%20Vim%20pelo%20site%20da%20DURAR." target="_blank" rel="noopener"><img src="/assets/diego.jpg" alt=""><span><b>Diego Carvalho</b><span>WhatsApp (84) 98826-3450</span></span></a></div>
    <p class="addr">Rua Ribeiro de Brito, 554, sala 503, Boa Viagem, Recife/PE<br>contato@durarengenharia.com.br</p>
    <div class="expect"><h3>O que define o valor da proposta</h3><p>Tamanho e tipo da edificação, sistemas que serão avaliados, necessidade de ensaios ou de drone para acessar a fachada, prazo de entrega e deslocamento. Por isso a proposta é feita para o seu caso, depois da conversa inicial.</p></div>
    <div class="expect"><h3>O que acontece depois</h3><ol><li>Um dos diretores lê o seu pedido e entra em contato.</li><li>Se precisar, pedimos fotos, plantas ou laudos anteriores.</li><li>Você recebe a proposta com escopo, prazo e entregáveis.</li></ol></div>
  </div>
  <form id="contactForm" class="qform" action="https://formsubmit.co/contato@durarengenharia.com.br" method="POST">
    <input type="hidden" name="_subject" value="Pedido de proposta pelo site DURAR"><input type="hidden" name="_captcha" value="false"><input type="hidden" name="_template" value="table">
    <h3>Pedir proposta</h3><p class="hint">Leva cerca de um minuto.</p>
    <div class="fgrid">
      <div><label for="nome">Nome</label><input id="nome" name="Nome" autocomplete="name" required></div>
      <div><label for="telefone">WhatsApp</label><input id="telefone" name="Telefone" type="tel" autocomplete="tel" required></div>
      <div><label for="email">E-mail</label><input id="email" name="E-mail" type="email" autocomplete="email" required></div>
      <div><label for="cidade">Cidade/UF</label><input id="cidade" name="Cidade/UF" placeholder="Ex.: Maceió/AL" autocomplete="address-level2" maxlength="60"></div>
      <div><label for="segmento">Você é</label><select id="segmento" name="Segmento"><option>Condomínio</option><option>Construtora</option><option>Comércio / Indústria</option><option>Administradora</option><option>Outro</option></select></div>
      <div><label for="servico">Serviço</label><select id="servico" name="Serviço"><option value="">Ainda não sei, quero orientação</option>{opts}</select></div>
      <div class="full"><label for="prazo">Quando vocês precisam decidir?</label><select id="prazo" name="Prazo da decisão"><option>Ainda sem data</option><option>Nas próximas semanas</option><option>Há uma reunião ou assembleia marcada</option><option>É urgente, há risco ou prazo vencendo</option></select></div>
      <div class="full"><label for="mensagem">O que está acontecendo?</label><textarea id="mensagem" name="Mensagem" required placeholder="Ex.: revestimento caindo na fachada do bloco B, corrosão nos pilares do galpão ou infiltração na laje da loja."></textarea></div>
    </div>
    <button type="submit" class="btn btn-solid">Enviar pedido de proposta</button>
    <p class="form-status" id="formStatus" role="status"></p>
  </form>
</div></section>
'''+foot().replace('<section class="cta-band">','<section class="cta-band" hidden>')
write('contato.html',body)
exec(open(S+'/gen/pages4.py').read())
print('ok', OUT)
