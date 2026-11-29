# Autodiagnóstico em cinco etapas, com perguntas de detalhe por sinal (executado dentro de pages4.py)
tipos=[('residencial','Condomínio, edifício ou casa','Condomínio'),('comercial','Edificação comercial, loja, escritório ou hospital','Comércio / Indústria'),('industrial','Indústria, galpão, porto ou estrutura de infraestrutura','Comércio / Indústria'),('obra','Obra em andamento, em entrega ou parada','Construtora')]
sinais=[('fissura','Fissuras ou trincas em paredes, vigas, pilares, lajes ou pisos'),
        ('ferrugem','Manchas de ferrugem, concreto estufado ou ferro aparecendo'),
        ('revestimento','Revestimento soltando, estufado, com som oco ou peças caindo'),
        ('infiltracao','Infiltração, manchas de umidade, goteiras ou mofo'),
        ('deformacao','Portas e janelas emperrando, pisos afundando ou desníveis')]
situacoes=[('garantia','O prazo de garantia da construtora está perto do fim'),
        ('entrega','A obra está sendo entregue ou recebida'),
        ('vizinho','Uma obra vai começar ao lado de imóveis vizinhos'),
        ('parada','A obra está parada e precisa ser retomada'),
        ('documento','Preciso de um documento técnico para seguro, processo, banco ou assembleia'),
        ('nunca','Não vejo nada de errado, mas nunca foi feita uma inspeção completa')]
detalhes={
 'fissura':[('f_local','Onde estão as fissuras?',[('vedacao','Em paredes de alvenaria ou divisórias'),('estrutura','Em vigas, pilares ou lajes'),('fachada','Na fachada ou em muros externos'),('piso','No piso ou no contrapiso')]),
            ('f_abert','Qual o tamanho da abertura?',[('fina','Fina como um fio de cabelo'),('media','Passa a ponta de um cartão'),('larga','Aberta, com desnível ou desalinhamento entre os lados')]),
            ('f_evol','Elas estão aumentando?',[('sim','Sim, aumentaram ou surgiram novas'),('nao','Não, estão iguais há bastante tempo'),('naosei','Não sei dizer')])],
 'ferrugem':[('r_ext','O que você vê?',[('mancha','Manchas de ferrugem, sem concreto solto'),('estufado','Concreto estufado, trincado ao longo do ferro ou soltando lascas'),('exposto','Ferro já aparecendo, com perda de material')]),
             ('r_amb','Em que ambiente fica a estrutura?',[('mar','Perto do mar ou em ambiente industrial agressivo'),('umido','Garagem, subsolo, reservatório ou área sempre úmida'),('comum','Ambiente comum, sem exposição especial')])],
 'revestimento':[('v_sit','Qual a situação do revestimento?',[('oco','Som oco ao bater em algumas áreas'),('estufado','Peças estufadas, trincadas ou com rejunte se soltando'),('caiu','Peças ou placas já caíram')]),
                 ('v_onde','Onde fica?',[('fachada','Na fachada, em altura'),('interno','Em área interna, piso ou parede'),('ambos','Nos dois')])],
 'infiltracao':[('i_onde','Onde a umidade aparece?',[('cobertura','No teto do último andar, cobertura ou laje exposta'),('fachada','Em parede externa ou ao redor de janelas e portas'),('tubulacao','Perto de banheiro, cozinha, área de serviço ou tubulação'),('subsolo','Em subsolo, garagem, reservatório ou piscina')]),
                ('i_quando','Quando ela aparece ou piora?',[('chuva','Só quando chove ou logo depois'),('sempre','O tempo todo, mesmo sem chuva'),('uso','Quando se usa água na unidade de cima ou ao lado'),('naosei','Não sei dizer')]),
                ('i_elet','Há umidade perto de tomadas, interruptores ou quadro elétrico?',[('sim','Sim'),('nao','Não')])],
 'deformacao':[('d_onde','Onde você percebe?',[('portas','Portas e janelas que passaram a emperrar'),('piso','Piso afundando, com desnível ou se soltando'),('ambos','Os dois, em mais de um ambiente')]),
               ('d_evol','Começou quando?',[('recente','Há pouco tempo ou depois de uma obra próxima'),('antigo','Há muito tempo, sem mudança'),('naosei','Não sei dizer')])],
 'documento':[('o_fim','Para que é o documento?',[('processo','Processo judicial, perícia ou disputa com construtora'),('seguro','Seguro, banco ou órgão público'),('assembleia','Decisão do condomínio, conselho ou diretoria')])],
}
def radios(name,opts): return ''.join(f'<label class="opt"><input type="radio" name="{name}" value="{v}" data-txt="{e(t)}"><span>{e(t)}</span></label>' for v,t in opts)
tipos_h=''.join(f'<label class="opt"><input type="radio" name="tipo" value="{k}" data-seg="{e(seg)}" data-txt="{e(t)}"><span>{e(t)}</span></label>' for k,t,seg in tipos)
chk=lambda lst: ''.join(f'<label class="opt"><input type="checkbox" name="sinal" value="{k}" data-txt="{e(t)}"><span>{e(t)}</span></label>' for k,t in lst)
det_titles={'fissura':'Sobre as fissuras','ferrugem':'Sobre a ferrugem','revestimento':'Sobre o revestimento','infiltracao':'Sobre a infiltração','deformacao':'Sobre as deformações','documento':'Sobre o documento'}
det_h=''.join(f'<div class="q-det" data-for="{k}" hidden><h3>{det_titles[k]}</h3>'+''.join(f'<div class="q-sub" data-q="{qid}"><p class="q-subt">{e(q)}</p><div class="opts">{radios(qid,o)}</div></div>' for qid,q,o in qs)+'</div>' for k,qs in detalhes.items())
ctx=[('idade','Qual a idade aproximada da edificação?',[('ate5','Até 5 anos'),('5a15','Entre 5 e 15 anos'),('mais15','Mais de 15 anos'),('naosei','Não sei, ou ainda está em obra')]),
     ('reparo','Esse problema já foi reparado antes?',[('voltou','Sim, foi reparado e voltou'),('nunca','Não, nunca foi reparado'),('na','Não se aplica')]),
     ('objetivo','O que você precisa agora?',[('causa','Entender a causa antes de gastar com obra'),('laudo','Um laudo ou parecer assinado'),('projeto','Saber como corrigir, com projeto e especificação'),('obra','Acompanhar uma obra de reparo que já vai começar'),('planejar','Planejar a manutenção dos próximos anos')])]
ctx_h=''.join(f'<div class="q-sub" data-q="{n}"><p class="q-subt">{e(q)}</p><div class="opts">{radios(n,o)}</div></div>' for n,q,o in ctx)
svcmap=json.dumps({s['name']:{'url':svc_url(s['slug']),'desc':s['desc']} for s in svcs},ensure_ascii=False)
nav=lambda back,fin=False: '<div class="q-nav">'+('<button type="button" class="btn btn-line-dark" data-back>Voltar</button>' if back else '')+(f'<button type="button" class="btn btn-solid" data-finish>Ver resultado</button>' if fin else '<button type="button" class="btn btn-solid" data-next>Continuar</button>')+'</div>'
body=head('Autodiagnóstico | DURAR Consultoria e Engenharia','Responda cinco etapas rápidas e veja o que os sinais da sua edificação podem indicar, com que urgência agir e por onde começar.',BASE+'autodiagnostico.html')+page_hero([('Autodiagnóstico',None)],'Entenda o que a sua edificação está mostrando','Cinco etapas rápidas sobre a edificação, os sinais e o momento. No fim, você vê as origens prováveis de cada sinal, a urgência e o caminho indicado, do diagnóstico à solução.',False)+f'''
<section class="sec"><div class="wrap quiz-wrap">
  <form class="quiz" id="quiz" novalidate>
    <div class="q-prog" aria-hidden="true"><i></i></div>
    <fieldset class="q-step" data-step="tipo"><legend><span class="q-n">Etapa 1 de 5</span>Que tipo de edificação ou estrutura é?</legend><div class="opts">{tipos_h}</div><p class="q-err" hidden>Escolha uma opção para continuar.</p>{nav(False)}</fieldset>
    <fieldset class="q-step" data-step="sinais" hidden><legend><span class="q-n">Etapa 2 de 5</span>O que está acontecendo? Marque tudo o que se aplica.</legend>
      <p class="q-group">Sinais na edificação</p><div class="opts">{chk(sinais)}</div>
      <p class="q-group">Situações e momentos</p><div class="opts">{chk(situacoes)}</div>
      <p class="q-err" hidden>Marque pelo menos uma opção.</p>{nav(True)}</fieldset>
    <fieldset class="q-step" data-step="detalhes" hidden><legend><span class="q-n">Etapa 3 de 5</span>Alguns detalhes sobre o que você marcou</legend><p class="q-help">Um mesmo sinal pode ter origens bem diferentes. Infiltração, por exemplo, pode vir da cobertura, da fachada ou de um vazamento na tubulação, e cada caso pede uma solução. Responda o que souber.</p>{det_h}<p class="q-err" hidden>Responda as perguntas para continuar.</p>{nav(True)}</fieldset>
    <fieldset class="q-step" data-step="contexto" hidden><legend><span class="q-n">Etapa 4 de 5</span>O momento da edificação</legend>{ctx_h}<p class="q-err" hidden>Responda as três perguntas para continuar.</p>{nav(True)}</fieldset>
    <fieldset class="q-step" data-step="risco" hidden><legend><span class="q-n">Etapa 5 de 5</span>Já caiu algum material ou existe risco para quem circula no local?</legend><div class="opts two"><label class="opt"><input type="radio" name="risco" value="sim" data-txt="Sim"><span>Sim, caiu material ou há partes soltas sobre áreas de circulação</span></label><label class="opt"><input type="radio" name="risco" value="nao" data-txt="Não"><span>Não, por enquanto não há risco aparente</span></label></div><p class="q-err" hidden>Escolha uma opção.</p>{nav(True,True)}</fieldset>
    <div class="q-result" id="qResult" hidden tabindex="-1"></div>
  </form>
  <aside class="quiz-side"><h2 class="h2s">Como usar o resultado</h2><p>O autodiagnóstico organiza o que você está vendo e mostra as hipóteses que um engenheiro vai investigar. Ele não substitui a vistoria e não fecha diagnóstico.</p><p>O mesmo sinal pode pedir um reparo simples ou um projeto de recuperação. Quem define isso é a investigação da causa, feita em campo e, quando preciso, com ensaios.</p><p>Nenhum dado é enviado enquanto você responde. Só quando você pedir a proposta, o resumo vai para o formulário, e você revisa antes de enviar.</p></aside>
</div></section>
<script>window.DURAR_SVCS={svcmap};window.DURAR_CONTATO="{U('contato.html')}";</script>
'''+foot()
write('autodiagnostico.html',body)
