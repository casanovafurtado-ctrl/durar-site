# Página inicial (executado dentro de site.py; usa as funções e dados de lá)
arrow='<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ico={'condominios':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5l7-2v18M11 21h9V9l-9-2M7 8v.01M7 12v.01M7 16v.01M15 12h2M15 16h2"/></svg>',
     'construtoras':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 21h18M6 21V10h6v11M12 13h6v8M4 6l8-3 8 3M9 13v.01M9 17v.01"/></svg>',
     'empresas':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 21V11l5 3V11l5 3V11l5 3V5h3v16zM7 18h2M12 18h2M17 18h2"/></svg>'}
choose=''.join(f'<a class="pick" href="{a["url"]}"><span class="pick-ico">{ico[k]}</span><span class="pick-txt"><b>{e(a["nav"])}</b><span>{e(a["short"])}</span></span>{arrow}</a>' for k,a in audiences.items())
mix=[('Fachada com revestimento soltando ou fissuras','Inspeções Especializadas'),('Garantia da construtora perto do fim','Inspeção em Garantia'),('Empreendimento perto da entrega','Recebimento de Obras'),('Obra vai começar ao lado de vizinhos','Vistoria Cautelar'),('Estrutura de concreto em ambiente agressivo','Ensaios de Desempenho e Durabilidade'),('Laudo para seguro, auditoria ou processo','Laudos Técnicos')]
mixh=''.join(f'<a class="sit" href="{svc_url(byname[sv]["slug"])}"><span class="sit-t">{e(t)}</span><span class="sit-s">{e(sv)}</span>{arrow}</a>' for t,sv in mix)
sitter=[('Projeto',1),('Execução',5),('Manutenção preventiva',25),('Manutenção corretiva',125)]
bars=''.join(f'<div class="bar-row"><span class="bar-l">{e(l)}</span><span class="bar-track"><i style="--w:{max(1.2,100*v/125):.1f}%"></i></span><b>{v}x</b></div>' for l,v in sitter)
guide_q=['Existe um diagnóstico da causa, ou só do sintoma?','Todas as empresas estão cotando o mesmo escopo?','Quem vai acompanhar a execução do seu lado?']
home=head('DURAR Consultoria e Engenharia | Inspeção predial, laudos e patologia das construções','Inspeção predial, laudos técnicos, ensaios e consultoria em patologia das construções para condomínios, construtoras e empresas. Recife-PE, com atendimento em sete estados.','/')+f'''
<section class="h4">
  <div class="h4-mark" aria-hidden="true"><img src="/assets/icon-white-transparent.png" alt=""></div>
  <div class="wrap h4-grid">
    <div class="h4-copy">
      <h1>Antes de investir na obra, saiba o que a estrutura realmente precisa.</h1>
      <p class="hero-lead">Fachada soltando no condomínio, corrosão na estrutura da indústria, infiltração que volta, garantia vencendo. Cada decisão errada sobre uma edificação custa caro e coloca pessoas em risco. A DURAR faz o diagnóstico, assina o laudo e mostra o que fazer primeiro.</p>
      <div class="hero-ctas"><a class="btn btn-light" href="{contato()}">Pedir avaliação do meu caso</a><a class="btn btn-line" href="{U('autodiagnostico.html')}">Fazer o autodiagnóstico</a></div>
    </div>
    <div class="h4-pick">
      <h2>Qual é o seu caso?</h2>
      {choose}
      <a class="pick-quiz" href="{U('autodiagnostico.html')}"><span>Não sabe por onde começar?</span><b>Autodiagnóstico em um minuto</b></a>
    </div>
  </div>
  <div class="wrap"><ul class="creds"><li><b>600+</b> empreendimentos atendidos</li><li><b>7</b> estados com atendimento direto</li><li><b>ALCONPAT</b> diretores nas regionais PE, AL e Nordeste</li><li><b>IBRACON</b> membro do Instituto Brasileiro do Concreto</li><li><b>ART</b> em todo laudo emitido</li></ul></div>
</section>

<section class="clients" aria-labelledby="ct"><div class="wrap clients-in"><div><h2 id="ct">Empresas, órgãos públicos e condomínios que já contrataram a DURAR</h2><a class="clients-all" href="{U('a-durar.html')}#clientes">Ver todos os clientes</a></div><div class="marquee"><div class="mq-track"><div class="mq-set">'''+''.join(f'<img src="/assets/clientes/{f}.png" alt="{e(a)}" class="{c}">' for f,a,c in clients_all)+f'''</div><div class="mq-set" aria-hidden="true">{''.join(f'<img src="/assets/clientes/{f}.png" alt="" class="{c}" loading="lazy">' for f,a,c in clients_all)}</div></div></div></div></section>

<section class="sec"><div class="wrap sitter">
  <div>
    <h2>Quanto custa esperar</h2>
    <p class="lead2">Na engenharia de manutenção, a regra de Sitter descreve como o custo de corrigir um problema cresce em progressão de razão cinco a cada fase em que a intervenção é adiada.</p>
    <p class="lead2">Um problema tratado na manutenção preventiva custa uma fração do que vai custar quando exigir recuperação. O diagnóstico certo, na hora certa, é o investimento mais barato da obra.</p>
    <a class="btn btn-solid mt2" href="{U('autodiagnostico.html')}">Descobrir em que fase está a minha estrutura</a>
  </div>
  <figure class="sitter-fig"><figcaption>Custo relativo da correção, por fase em que ela acontece</figcaption>{bars}<p class="src">Referência: W. R. de Sitter, lei de evolução de custos (1984), difundida no Brasil pela literatura de patologia das construções.</p></figure>
</div></section>

<section class="sec sec-alt"><div class="wrap">{sec_head('Situações que fazem nossos clientes nos chamar','De um condomínio a uma planta industrial, a necessidade quase sempre começa com um destes fatos. Clique para ver o serviço indicado.')}<div class="sits">{mixh}</div><p class="others">Veja as situações completas para <a href="{audiences['condominios']['url']}">condomínios</a>, <a href="{audiences['construtoras']['url']}">construtoras</a> e <a href="{audiences['empresas']['url']}">empresas e indústrias</a>.</p></div></section>

<section class="sec"><div class="wrap">{sec_head('Como trabalhamos','Do primeiro contato ao laudo, você sabe o que vai receber, em que prazo e quem é o responsável técnico.')}{steps_html()}<a class="btn btn-line-dark mt2" href="{U('como-trabalhamos.html')}">Ver o método completo</a></div></section>

<section class="sec facts"><div class="wrap"><div class="sec-head"><h2>Do Nordeste a São Paulo</h2><p>Matriz em Recife, diretores em Pernambuco e no Rio Grande do Norte, atendimento direto em sete estados e inspeções pontuais em qualquer lugar do país.</p></div>
  <div class="facts-grid"><div class="map">{mapa}</div><div><div class="big"><div><strong>600+</strong><span>empreendimentos atendidos</span></div><div><strong>200+</strong><span>inspeções prediais em condomínios</span></div><div><strong>40</strong><span>laudos técnicos para comércio e indústria</span></div></div>
  <div class="facts-links">'''+''.join(f'<a href="{a["url"]}"><b>{e(a["nav"])}</b><span>{a["nums"][0][1]} {e(a["nums"][0][0].lower())}</span></a>' for a in audiences.values())+f'''</div></div></div></div></section>

<section class="sec signers"><div class="wrap">
  <div class="sec-head"><h2>Quem assina o seu laudo</h2><p>Na DURAR, quem conversa com você é quem vai a campo e assina o trabalho. Os dois diretores conduzem pessoalmente cada atendimento.</p></div>
  <div class="sig-grid">
    <article class="sig"><img src="/assets/felipe.jpg" alt="Felipe Casa Nova Furtado" loading="lazy"><div class="sig-body"><h3>Felipe Casa Nova Furtado</h3><p class="role">Diretor técnico comercial</p><p>Mestre em Corrosão e Biocorrosão, mais de 500 imóveis atendidos como consultor, diretor da ALCONPAT Pernambuco e Alagoas e professor de pós-graduação.</p><a href="https://wa.me/5581999169637" target="_blank" rel="noopener">Falar com o Felipe</a></div></article>
    <article class="sig"><img src="/assets/diego.jpg" alt="Diego Carvalho Queiroz" loading="lazy"><div class="sig-body"><h3>Diego Carvalho Queiroz</h3><p class="role">Diretor técnico</p><p>Engenheiro civil e administrador, especialista em engenharia diagnóstica, impermeabilização e fachadas, diretor da ALCONPAT Nordeste e membro do IBRACON.</p><a href="https://wa.me/5584988263450" target="_blank" rel="noopener">Falar com o Diego</a></div></article>
  </div>
</div></section>

<section class="sec sec-alt"><div class="wrap guide-teaser">
  <div><h2>Antes de contratar uma obra, faça estas perguntas</h2><p class="lead2">Sete perguntas que evitam pagar duas vezes pelo mesmo problema. Vale para condomínios, empresas e construtoras.</p><a class="btn btn-solid mt2" href="{U('antes-de-contratar.html')}">Ler as sete perguntas</a></div>
  <ol class="gq">'''+''.join(f'<li>{e(q)}</li>' for q in guide_q)+'''<li class="gq-more">E mais quatro no guia completo</li></ol>
</div></section>
'''+foot()
write('index.html',home)
