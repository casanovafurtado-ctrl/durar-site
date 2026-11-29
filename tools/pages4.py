# Páginas novas: autodiagnóstico, guia antes de contratar, privacidade e cookies (executado dentro de site.py)

# ---------- Autodiagnóstico ----------
tipos=[('residencial','Condomínio ou edifício residencial','Condomínio'),('comercial','Edificação comercial, loja ou escritório','Comércio / Indústria'),('industrial','Indústria, galpão ou estrutura de infraestrutura','Comércio / Indústria'),('obra','Obra em andamento, em entrega ou parada','Construtora')]
sinais=[('fissura','Fissuras ou trincas em paredes, vigas, pilares ou lajes','Inspeções Especializadas'),
        ('ferrugem','Manchas de ferrugem ou ferro aparecendo no concreto','Ensaios de Desempenho e Durabilidade'),
        ('revestimento','Revestimento da fachada soltando, estufado ou com som oco','Inspeções Especializadas'),
        ('infiltracao','Infiltração, manchas de umidade ou mofo que voltam','Projeto de Impermeabilização'),
        ('garantia','O prazo de garantia da construtora está perto do fim','Inspeção em Garantia'),
        ('entrega','A obra está sendo entregue ou recebida','Recebimento de Obras'),
        ('vizinho','Uma obra vai começar ao lado de imóveis vizinhos','Vistoria Cautelar'),
        ('parada','A obra está parada e precisa ser retomada','Inspeção de Obras Paralisadas'),
        ('documento','Preciso de um documento técnico para seguro, processo ou assembleia','Laudos Técnicos'),
        ('nunca','Não vejo nada de errado, mas nunca foi feita uma inspeção completa','Inspeção Predial')]
tipos_h=''.join(f'<label class="opt"><input type="radio" name="tipo" value="{k}" data-seg="{e(seg)}" required><span>{e(t)}</span></label>' for k,t,seg in tipos)
sinais_h=''.join(f'<label class="opt"><input type="checkbox" name="sinal" value="{k}" data-svc="{e(sv)}" data-txt="{e(t)}"><span>{e(t)}</span></label>' for k,t,sv in sinais)
svcmap=json.dumps({s['name']:{'url':svc_url(s['slug']),'desc':s['desc']} for s in svcs},ensure_ascii=False)
body=head('Autodiagnóstico | DURAR Consultoria e Engenharia','Responda três perguntas e descubra qual serviço técnico o seu caso pede e com que urgência.',BASE+'autodiagnostico.html')+page_hero([('Autodiagnóstico',None)],'Descubra em um minuto o que o seu caso pede','Três perguntas rápidas sobre a edificação e o que você está vendo. No fim, você recebe uma orientação inicial e pode pedir a proposta já com o serviço indicado.',False)+f'''
<section class="sec"><div class="wrap quiz-wrap">
  <form class="quiz" id="quiz" novalidate>
    <fieldset class="q-step" data-step="1"><legend><span class="q-n">1 de 3</span>Que tipo de edificação ou estrutura é?</legend><div class="opts">{tipos_h}</div><p class="q-err" hidden>Escolha uma opção para continuar.</p><div class="q-nav"><button type="button" class="btn btn-solid" data-next>Continuar</button></div></fieldset>
    <fieldset class="q-step" data-step="2" hidden><legend><span class="q-n">2 de 3</span>O que está acontecendo? Marque tudo o que se aplica.</legend><div class="opts">{sinais_h}</div><p class="q-err" hidden>Marque pelo menos uma opção.</p><div class="q-nav"><button type="button" class="btn btn-line-dark" data-back>Voltar</button><button type="button" class="btn btn-solid" data-next>Continuar</button></div></fieldset>
    <fieldset class="q-step" data-step="3" hidden><legend><span class="q-n">3 de 3</span>Já caiu algum material ou existe risco para quem circula no local?</legend><div class="opts two"><label class="opt"><input type="radio" name="risco" value="sim" required><span>Sim, caiu material ou há partes soltas sobre áreas de circulação</span></label><label class="opt"><input type="radio" name="risco" value="nao"><span>Não, por enquanto não há risco aparente</span></label></div><p class="q-err" hidden>Escolha uma opção.</p><div class="q-nav"><button type="button" class="btn btn-line-dark" data-back>Voltar</button><button type="button" class="btn btn-solid" data-finish>Ver resultado</button></div></fieldset>
    <div class="q-result" id="qResult" hidden tabindex="-1"></div>
  </form>
  <aside class="quiz-side"><h2 class="h2s">Como usar o resultado</h2><p>O autodiagnóstico é uma orientação inicial, não substitui a vistoria. Ele ajuda você a chegar à conversa com o serviço certo em mente e a explicar o caso para quem decide.</p><p>Nenhum dado é enviado enquanto você responde. Só quando você pedir a proposta, o resumo vai para o formulário, e você revisa antes de enviar.</p></aside>
</div></section>
<script>window.DURAR_SVCS={svcmap};window.DURAR_CONTATO="{U('contato.html')}";</script>
'''+foot()
write('autodiagnostico.html',body)

# ---------- Antes de contratar ----------
perguntas=[
 ('Existe um diagnóstico da causa, ou só do sintoma?','Fissura, infiltração e revestimento soltando são sintomas. Se a causa não foi identificada, a obra trata o que aparece e o problema volta, às vezes em menos de um ano. Peça para ver o diagnóstico antes de aprovar qualquer orçamento.'),
 ('Todas as empresas estão cotando o mesmo escopo?','Quando cada empresa propõe uma solução diferente, os preços não se comparam e o mais barato pode estar orçando outra coisa. Um escopo técnico único, definido antes da cotação, coloca todas na mesma régua.'),
 ('O projeto especifica materiais e procedimentos?','Sem especificação, cada executor escolhe o material que preferir. Recuperação estrutural e impermeabilização dependem de produto certo, preparo de superfície e sequência de execução.'),
 ('Quem vai acompanhar a execução do seu lado?','A empresa executora fiscaliza o próprio trabalho. Um acompanhamento técnico independente confere cada etapa antes de você liberar o pagamento.'),
 ('A execução terá ART?','A Anotação de Responsabilidade Técnica registra no conselho profissional quem responde pelo serviço. Exija a ART da execução, e não só a do projeto ou do laudo.'),
 ('Como cada etapa será medida e recebida?','Defina antes como será a medição, o que conta como etapa concluída e quem assina o recebimento. Isso evita discussão sobre pagamento no meio da obra.'),
 ('O que acontece depois da obra?','Pergunte qual é a garantia do serviço e quais cuidados de manutenção ela exige. Sem manutenção, até uma recuperação bem feita perde vida útil.'),
]
ph=''.join(f'<li class="gq-item"><h2>{e(q)}</h2><p>{e(t)}</p></li>' for q,t in perguntas)
body=head('Antes de contratar uma obra | DURAR Consultoria e Engenharia','Sete perguntas para fazer antes de contratar uma obra de recuperação, fachada ou impermeabilização.',BASE+'antes-de-contratar.html')+page_hero([('Conteúdo',None),('Antes de contratar uma obra',None)],'Sete perguntas antes de contratar uma obra','Recuperação de fachada, estrutura ou impermeabilização é um investimento alto. Estas perguntas ajudam síndicos, gestores e diretorias a não pagar duas vezes pelo mesmo problema.',False)+f'''
<section class="sec"><div class="wrap guide"><ol class="guide-list">{ph}</ol>
<aside class="guide-side"><h2 class="h2s">Ficou alguma dúvida?</h2><p>Se a sua obra ainda não tem diagnóstico ou escopo definido, a DURAR pode fazer isso antes da contratação.</p><a class="btn btn-solid" href="{contato('Consultoria Técnica')}">Pedir apoio na contratação</a><button type="button" class="btn btn-line-dark" onclick="window.print()">Imprimir as perguntas</button></aside></div></section>
'''+foot()
write('antes-de-contratar.html',body)

# ---------- Política de Privacidade ----------
def legal(title,desc,path,h1,lead,sections):
    toc=''.join(f'<a href="#{sid}">{e(t)}</a>' for sid,t,_ in sections)
    secs=''.join(f'<section id="{sid}"><h2>{e(t)}</h2>{html_}</section>' for sid,t,html_ in sections)
    return head(title,desc,BASE+path)+page_hero([(h1,None)],e(h1),lead,False)+f'<section class="sec"><div class="wrap legal"><nav class="legal-toc" aria-label="Nesta página">{toc}</nav><div class="legal-body">{secs}</div></div></section>'+foot()
priv=[
 ('controlador','Quem cuida dos seus dados','<p>A controladora é a DURAR Consultoria e Engenharia Ltda., CNPJ 59.878.947/0001-42, com sede na Rua Ribeiro de Brito, 554, sala 503, Boa Viagem, Recife/PE. O canal para qualquer assunto de dados pessoais é o e-mail <a href="mailto:contato@durarengenharia.com.br?subject=Prote%C3%A7%C3%A3o%20de%20dados">contato@durarengenharia.com.br</a>, com o assunto "Proteção de dados".</p>'),
 ('dados','Quais dados coletamos','<p><b>Formulário de proposta.</b> Nome, WhatsApp, e-mail, cidade, perfil, serviço de interesse, prazo de decisão e a mensagem que você escrever.</p><p><b>Autodiagnóstico.</b> As respostas ficam só no seu navegador. Nada é enviado, a menos que você leve o resumo para o formulário e envie.</p><p><b>Navegação.</b> Se você permitir cookies de estatística, o Google Analytics registra páginas visitadas, tempo no site, tipo de dispositivo e origem do acesso, de forma agregada.</p><p><b>WhatsApp e e-mail.</b> Ao clicar nesses botões, a conversa acontece nos serviços do WhatsApp ou do seu e-mail, conforme as políticas deles.</p>'),
 ('finalidade','Para que usamos e com que base legal','<ul><li>Responder ao seu pedido e preparar a proposta. Base legal, procedimentos preliminares a um contrato a seu pedido (LGPD, art. 7º, V).</li><li>Cumprir obrigações legais e regulatórias, quando houver contrato (art. 7º, II).</li><li>Medir o uso do site para melhorá-lo, só com o seu consentimento (art. 7º, I).</li></ul><p>Não vendemos nem alugamos dados pessoais e não usamos os seus dados para publicidade.</p>'),
 ('compartilhamento','Com quem compartilhamos','<p>O formulário é processado pelo FormSubmit, que apenas encaminha a mensagem ao nosso e-mail. As estatísticas, quando permitidas, são processadas pelo Google. Esses fornecedores podem tratar dados fora do Brasil, conforme as próprias políticas. Fora isso, só compartilhamos dados quando a lei ou uma autoridade exigir.</p>'),
 ('retencao','Por quanto tempo guardamos','<p>Mensagens do formulário ficam no nosso e-mail pelo tempo do atendimento e, se virar contrato, pelo prazo das obrigações contratuais e legais. Dados de estatística seguem a retenção configurada no Google Analytics, de até 14 meses.</p>'),
 ('direitos','Seus direitos','<p>Pela LGPD (art. 18), você pode pedir confirmação e acesso aos seus dados, correção, anonimização ou eliminação, portabilidade, informação sobre compartilhamento e revogação do consentimento. Escreva para <a href="mailto:contato@durarengenharia.com.br?subject=Prote%C3%A7%C3%A3o%20de%20dados">contato@durarengenharia.com.br</a>. Você também pode procurar a Autoridade Nacional de Proteção de Dados.</p>'),
 ('cookies','Cookies','<p>Explicamos quais cookies usamos e como mudar a sua escolha na <a href="'+U('cookies.html')+'">Política de Cookies</a>. Para revisar sua escolha agora, use <button type="button" class="linklike" data-cookie-prefs>Preferências de cookies</button>.</p>'),
 ('seguranca','Segurança','<p>O site usa conexão criptografada (HTTPS). O acesso aos e-mails e sistemas internos é restrito à diretoria, com senha individual.</p>'),
 ('alteracoes','Alterações','<p>Podemos atualizar esta política quando o site mudar. A data abaixo indica a versão em vigor.</p><p class="updated">Última atualização em novembro de 2026.</p>'),
]
write('privacidade.html',legal('Política de Privacidade | DURAR Consultoria e Engenharia','Como a DURAR trata dados pessoais no site, conforme a LGPD.','privacidade.html','Política de Privacidade','Como tratamos os dados de quem visita o site e de quem pede uma proposta, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).',priv))

ck=[
 ('o-que-sao','O que são cookies','<p>Cookies são pequenos arquivos ou registros guardados pelo navegador. Alguns são necessários para o site funcionar. Outros, como os de estatística, só são usados com a sua permissão.</p>'),
 ('quais','Quais usamos','<div class="ck-table"><table><thead><tr><th>Nome</th><th>Categoria</th><th>Para que serve</th><th>Duração</th></tr></thead><tbody><tr><td>durar_cookie_consent</td><td>Necessário</td><td>Guarda a sua escolha sobre cookies, para não perguntar de novo</td><td>Até você apagar os dados do navegador</td></tr><tr><td>_ga</td><td>Estatística (Google)</td><td>Distingue visitantes para contar visitas</td><td>2 anos</td></tr><tr><td>_ga_&lt;ID&gt;</td><td>Estatística (Google)</td><td>Mantém o estado da sessão para as estatísticas</td><td>2 anos</td></tr></tbody></table></div><p>Os cookies de estatística vêm desligados e só são ativados se você aceitar.</p>'),
 ('mudar','Como mudar a sua escolha','<p>Use <button type="button" class="linklike" data-cookie-prefs>Preferências de cookies</button>, também disponível no rodapé de todas as páginas. Ao retirar a permissão, deixamos de carregar o Google Analytics e apagamos os cookies dele deste site.</p><p>Você também pode bloquear ou apagar cookies nas configurações do navegador. Nesse caso, perguntaremos de novo na próxima visita.</p>'),
 ('terceiros','Terceiros','<p>O Google Analytics é fornecido pelo Google, que trata os dados conforme a própria política de privacidade. Não usamos cookies de publicidade nem de redes sociais.</p>'),
 ('contato-ck','Dúvidas','<p>Escreva para <a href="mailto:contato@durarengenharia.com.br?subject=Prote%C3%A7%C3%A3o%20de%20dados">contato@durarengenharia.com.br</a>. Veja também a <a href="'+U('privacidade.html')+'">Política de Privacidade</a>.</p><p class="updated">Última atualização em novembro de 2026.</p>'),
]
write('cookies.html',legal('Política de Cookies | DURAR Consultoria e Engenharia','Quais cookies o site da DURAR usa e como mudar a sua escolha.','cookies.html','Política de Cookies','Quais cookies usamos, para quê, por quanto tempo e como você muda a sua escolha a qualquer momento.',ck))
