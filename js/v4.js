/* DURAR · consentimento de cookies (guia da ANPD), autodiagnóstico e preenchimento do pedido de proposta */
(function () {
  'use strict';

  /* ---------- Cookies ---------- */
  const KEY = 'durar_cookie_consent';
  const GA_ID = 'G-YR15WBT79Z';
  const banner = document.getElementById('cookieBanner');
  const dlg = document.getElementById('cookieDlg');
  const statsBox = document.getElementById('ckStats');

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      if (raw === 'accepted') return { stats: true };
      if (raw === 'rejected') return { stats: false };
      return JSON.parse(raw);
    } catch (_) { return null; }
  }
  function loadGA() {
    if (window.__gaLoaded) { window['ga-disable-' + GA_ID] = false; return; }
    window.__gaLoaded = true;
    window['ga-disable-' + GA_ID] = false;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
  }
  function stopGA() {
    window['ga-disable-' + GA_ID] = true;
    const host = location.hostname, parts = host.split('.');
    const domains = ['', host];
    for (let i = 1; i < parts.length - 1; i++) domains.push('.' + parts.slice(i).join('.'));
    document.cookie.split(';').map(c => c.trim().split('=')[0]).filter(n => /^_ga/.test(n)).forEach(n => {
      domains.forEach(d => { document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : ''); });
    });
  }
  function save(stats) {
    try { localStorage.setItem(KEY, JSON.stringify({ stats: !!stats, at: new Date().toISOString() })); } catch (_) {}
    if (stats) loadGA(); else stopGA();
    if (banner) banner.classList.remove('show');
    if (dlg && dlg.open) dlg.close();
  }
  function openPrefs() {
    const c = read();
    if (statsBox) statsBox.checked = !!(c && c.stats);
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
  }
  const state = read();
  if (!state) { if (banner) setTimeout(() => banner.classList.add('show'), 600); }
  else if (state.stats) loadGA();

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cookie], [data-cookie-prefs]');
    if (!b) return;
    if (b.hasAttribute('data-cookie-prefs')) { e.preventDefault(); openPrefs(); return; }
    e.preventDefault();
    const act = b.getAttribute('data-cookie');
    if (act === 'accept') save(true);
    else if (act === 'reject') save(false);
    else if (act === 'save') save(statsBox && statsBox.checked);
  });

  /* ---------- Pedido de proposta: resumo vindo do autodiagnóstico ---------- */
  try {
    const q = new URLSearchParams(location.search);
    const msg = document.getElementById('mensagem');
    if (msg && q.get('resumo')) msg.value = q.get('resumo');
    const prazo = document.getElementById('prazo');
    if (prazo && q.get('urgente') === '1') prazo.value = 'É urgente, há risco ou prazo vencendo';
  } catch (_) {}

  /* ---------- Autodiagnóstico ---------- */
  const quiz = document.getElementById('quiz');
  if (!quiz) return;
  const steps = [...quiz.querySelectorAll('.q-step')];
  const byName = n => steps.findIndex(s => s.dataset.step === n);
  const result = document.getElementById('qResult');
  const prog = quiz.querySelector('.q-prog i');
  let cur = 0;
  const val = n => { const i = quiz.querySelector('input[name="' + n + '"]:checked'); return i ? i.value : ''; };
  const txt = n => { const i = quiz.querySelector('input[name="' + n + '"]:checked'); return i ? i.dataset.txt : ''; };
  const picked = () => new Set([...quiz.querySelectorAll('input[name=sinal]:checked')].map(i => i.value));
  const dets = () => [...quiz.querySelectorAll('.q-det')];
  function syncDets() { const p = picked(); dets().forEach(d => { d.hidden = !p.has(d.dataset.for); }); return dets().some(d => !d.hidden); }
  function show(i) {
    steps.forEach((s, j) => { s.hidden = j !== i; });
    result.hidden = true; cur = i;
    if (prog) prog.style.width = ((i + 1) / steps.length * 100) + '%';
    const first = steps[i].querySelector('input'); if (first) first.focus({ preventScroll: true });
    quiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function valid(i) {
    const s = steps[i]; let ok;
    if (s.dataset.step === 'sinais') ok = picked().size > 0;
    else {
      const subs = [...s.querySelectorAll('.q-sub')].filter(q => !q.closest('.q-det[hidden]'));
      ok = subs.length ? subs.every(q => q.querySelector('input:checked')) : s.querySelector('input:checked') !== null;
      s.querySelectorAll('.q-sub').forEach(q => q.classList.toggle('q-miss', subs.includes(q) && !q.querySelector('input:checked')));
    }
    s.querySelector('.q-err').hidden = ok;
    return ok;
  }
  function next() {
    const name = steps[cur].dataset.step;
    if (name === 'sinais') show(syncDets() ? byName('detalhes') : byName('contexto'));
    else show(cur + 1);
  }
  function back() {
    const name = steps[cur].dataset.step;
    if (name === 'contexto' && !syncDets()) show(byName('sinais')); else show(cur - 1);
  }
  quiz.addEventListener('change', e => { const q = e.target.closest('.q-sub'); if (q) q.classList.remove('q-miss'); });
  quiz.addEventListener('click', e => {
    if (e.target.closest('[data-next]')) { if (valid(cur)) next(); }
    else if (e.target.closest('[data-back]')) back();
    else if (e.target.closest('[data-finish]')) { if (valid(cur)) finish(); }
    else if (e.target.closest('[data-restart]')) { quiz.reset(); dets().forEach(d => { d.hidden = true; }); show(0); }
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }

  function finish() {
    const p = picked(), has = k => p.has(k), v = val;
    const tipoEl = quiz.querySelector('input[name=tipo]:checked');
    const risco = v('risco') === 'sim';
    const hyp = [], urg = [], notes = [];
    const first = [], after = [];
    const add = (list, n) => { if (!first.includes(n) && !after.includes(n)) list.push(n); };
    let path = 0; // 0 reparo localizado, 1 ensaios e projeto, 2 avaliação estrutural prioritária
    const bump = n => { path = Math.max(path, n); };

    if (has('fissura')) {
      const h = [], l = v('f_local'), a = v('f_abert'), ev = v('f_evol');
      if (l === 'vedacao') h.push('Movimentação térmica ou retração da alvenaria', 'Falta de ligação entre a parede e a estrutura');
      if (l === 'estrutura') h.push('Esforço acima do previsto ou deformação de viga e laje', 'Corrosão da armadura empurrando o concreto');
      if (l === 'fachada') h.push('Movimentação da estrutura transmitida ao revestimento', 'Ausência ou falha de juntas de movimentação');
      if (l === 'piso') h.push('Retração do contrapiso ou acomodação do aterro', 'Falta de juntas no piso');
      if (ev === 'sim') h.push('Fissura ativa, que pede monitoramento antes de qualquer reparo. Fechar uma fissura ativa só faz ela voltar');
      if (a === 'larga') h.push('Abertura com desnível indica movimentação relevante, a ser avaliada com prioridade');
      hyp.push(['Fissuras e trincas', h]);
      if (l === 'estrutura' || a === 'larga') { bump(a === 'larga' || ev === 'sim' ? 2 : 1); add(first, 'Inspeções Especializadas'); add(first, 'Ensaios Técnicos'); }
      else { bump(ev === 'sim' || a === 'media' ? 1 : 0); add(first, 'Inspeções Especializadas'); }
      add(after, 'Consultoria Técnica');
      if (a === 'larga' && (l === 'estrutura' || ev === 'sim')) urg.push('Evite colocar carga extra sobre a área e acompanhe se a abertura aumenta, com data e foto.');
    }
    if (has('ferrugem')) {
      const h = [], x = v('r_ext'), amb = v('r_amb');
      h.push('Corrosão da armadura, por carbonatação do concreto ou por cloretos');
      if (amb === 'mar') h.push('Cloretos da maresia ou do processo industrial, o cenário que mais acelera a corrosão');
      if (amb === 'umido') h.push('Umidade constante mantendo a corrosão ativa');
      if (x === 'mancha') h.push('Pode ser só uma peça metálica superficial ou o começo da corrosão. Os ensaios dizem qual');
      else h.push('Perda de cobrimento e de seção do aço, que pede recuperação estrutural com projeto');
      hyp.push(['Ferrugem e concreto', h]);
      bump(x === 'exposto' ? 2 : 1);
      add(first, 'Inspeções Especializadas');
      add(first, amb === 'mar' ? 'Ensaios de Desempenho e Durabilidade' : 'Ensaios Técnicos');
      add(after, 'Consultoria Técnica');
    }
    if (has('revestimento')) {
      const h = ['Perda de aderência da argamassa ou da placa', 'Falta de juntas de movimentação ou dilatação térmica', 'Água entrando por trás do revestimento'], s = v('v_sit'), o = v('v_onde');
      if (o !== 'interno') h.push('Em altura, peça solta é risco de queda. O teste de percussão em toda a fachada mostra onde está o problema');
      hyp.push(['Revestimento', h]);
      bump(o === 'interno' && s !== 'caiu' ? 0 : 1);
      add(first, 'Inspeções Especializadas'); add(after, 'Consultoria Técnica');
      if (s === 'caiu' && o !== 'interno') { bump(2); urg.push('Isole a área abaixo da fachada afetada até a avaliação. Bandejas ou tela de proteção reduzem o risco de queda.'); }
    }
    if (has('infiltracao')) {
      const h = [], o = v('i_onde'), q = v('i_quando');
      if (o === 'cobertura') h.push('Falha na impermeabilização da cobertura ou da laje');
      if (o === 'fachada') h.push('Fissuras na fachada, rejuntes abertos ou vedação das esquadrias');
      if (o === 'tubulacao') h.push('Vazamento em tubulação de água ou esgoto. Nesse caso a solução é hidráulica, não de impermeabilização');
      if (o === 'subsolo') h.push('Pressão de água do solo, falha da impermeabilização ou vazamento do reservatório');
      if (q === 'chuva') h.push('Água de chuva entrando pela cobertura ou pelas paredes externas');
      if (q === 'sempre' || q === 'uso') h.push('Origem provável na instalação hidráulica, sem relação com a chuva. Vale testar a estanqueidade das tubulações antes de qualquer obra');
      if (v('i_elet') === 'sim') { h.push('Umidade junto a componentes energizados, com risco elétrico'); urg.push('Desligue o circuito afetado no quadro e chame um eletricista. A causa da água é avaliada em seguida.'); }
      hyp.push(['Infiltração e umidade', h]);
      add(first, 'Inspeções Especializadas');
      const rain = q === 'chuva' || q === 'naosei';
      if (o !== 'tubulacao' && rain) { add(after, 'Projeto de Impermeabilização'); bump(1); }
      if (o === 'tubulacao' || !rain) notes.push('Se a investigação confirmar origem hidráulica, o reparo é feito por instalador. A DURAR indica o ponto e o que precisa ser corrigido, para não refazer revestimento à toa.');
    }
    if (has('deformacao')) {
      const h = ['Recalque da fundação ou do aterro', 'Deformação excessiva de vigas e lajes'], o = v('d_onde'), ev = v('d_evol');
      if (o === 'portas') h.push('Pode ser só ajuste das esquadrias, ou o primeiro sinal de movimentação da estrutura');
      if (ev === 'recente') h.push('Se começou depois de uma obra próxima, registre tudo com data e fotos. Isso vale como prova');
      hyp.push(['Deformações e desníveis', h]);
      bump(o === 'portas' && ev !== 'recente' ? 1 : 2);
      add(first, 'Inspeções Especializadas'); add(after, 'Consultoria Técnica');
    }
    const sit = { garantia: 'Inspeção em Garantia', entrega: 'Recebimento de Obras', vizinho: 'Vistoria Cautelar', parada: 'Inspeção de Obras Paralisadas', nunca: 'Inspeção Predial' };
    Object.keys(sit).forEach(k => { if (has(k)) add(first, sit[k]); });
    if (has('documento')) { add(first, 'Laudos Técnicos'); if (v('o_fim') === 'processo') add(first, 'Pareceres Técnicos'); }

    const sinaisFis = ['fissura', 'ferrugem', 'revestimento', 'infiltracao', 'deformacao'].filter(has);
    if (sinaisFis.length >= 3 && tipoEl.value !== 'obra') { add(first, 'Inspeção Predial'); notes.push('Com vários sinais ao mesmo tempo, uma inspeção completa costuma sair mais barata do que investigar cada problema separado, e mostra o que fazer primeiro.'); }
    const idade = v('idade'), rep = v('reparo'), obj = v('objetivo');
    if (idade === 'ate5' && sinaisFis.length && !has('garantia')) { add(first, 'Inspeção em Garantia'); notes.push('Com menos de cinco anos, parte do que você vê pode estar coberta pela garantia da construtora. Documente antes de corrigir por conta própria.'); }
    if (rep === 'voltou') { notes.push('O problema voltou depois do reparo. Isso costuma indicar que o sintoma foi tratado e a causa não. Investigar a origem evita pagar pela terceira vez.'); }
    if (obj === 'laudo' && !has('documento')) add(first, 'Laudos Técnicos');
    if (obj === 'obra') add(first, 'Acompanhamento Técnico de Obras (ATO)');
    else if (after.includes('Consultoria Técnica') || after.includes('Projeto de Impermeabilização')) add(after, 'Acompanhamento Técnico de Obras (ATO)');
    if (obj === 'planejar' || idade === 'mais15') add(after, 'Plano de Manutenção');
    if (!first.length) add(first, 'Inspeção Predial');

    const level = risco || path === 2 || urg.length ? 'alta' : (sinaisFis.length || has('parada') || rep === 'voltou' ? 'media' : 'planejada');
    if (risco && !urg.some(u => /^Isole/.test(u))) urg.unshift('Isole a área abaixo do ponto afetado e não deixe pessoas ou veículos circularem ali até a avaliação.');
    const head = {
      alta: ['Prioridade alta', 'Pelo que você descreveu, o caso pede avaliação técnica o quanto antes.'],
      media: ['Avaliar em breve', 'Os sinais indicam um processo em andamento. Quanto antes a causa for identificada, menor o custo da correção.'],
      planejada: ['Planejar com antecedência', 'Não há sinal de urgência. É o melhor momento para diagnosticar e planejar sem pressa.']
    }[level];
    const paths = [
      ['Reparo localizado, depois de confirmada a causa', 'O cenário mais provável é uma correção pontual. Ainda assim, vale confirmar a origem antes, para o reparo não voltar.'],
      ['Investigação com ensaios e projeto de correção', 'O cenário pede investigação da causa, com ensaios quando necessário, e uma solução especificada em projeto antes da obra.'],
      ['Avaliação técnica prioritária', 'Os sinais podem envolver a segurança da estrutura ou de quem usa o local. O primeiro passo é uma avaliação em campo, antes de qualquer orçamento de obra.']
    ][sinaisFis.length ? path : 0];
    const catalog = window.DURAR_SVCS || {};
    const list = arr => '<ul class="r-svcs">' + arr.map(n => '<li><a href="' + esc((catalog[n] || {}).url || '#') + '"><b>' + esc(n) + '</b><span>' + esc((catalog[n] || {}).desc || '') + '</span></a></li>').join('') + '</ul>';

    const det = [];
    quiz.querySelectorAll('.q-det:not([hidden]) .q-sub').forEach(q => { const i = q.querySelector('input:checked'); if (i) det.push(q.querySelector('.q-subt').textContent.replace(/\?$/, '') + ' ' + i.dataset.txt.toLowerCase()); });
    const sel = [...quiz.querySelectorAll('input[name=sinal]:checked')].map(i => i.dataset.txt);
    const resumo = ['Autodiagnóstico do site.', 'Edificação: ' + tipoEl.dataset.txt + '.', 'O que está acontecendo: ' + sel.join('; ') + '.']
      .concat(det.length ? ['Detalhes: ' + det.join('; ') + '.'] : [])
      .concat(['Idade: ' + txt('idade') + '.', 'Reparo anterior: ' + txt('reparo') + '.', 'Preciso: ' + txt('objetivo') + '.', 'Risco para pessoas: ' + (risco ? 'sim' : 'não') + '.']).join('\n');
    const url = (window.DURAR_CONTATO || 'contato.html') + '?' + new URLSearchParams({ servico: first[0] || '', perfil: tipoEl.dataset.seg, resumo: resumo, urgente: level === 'alta' ? '1' : '0' }).toString() + '#formulario';

    result.innerHTML =
      '<div class="r-head r-' + level + '"><span>Resultado</span><h2>' + esc(head[0]) + '</h2><p>' + esc(head[1]) + '</p></div>' +
      (urg.length ? '<div class="r-urg"><h3>O que fazer agora</h3><ul>' + urg.map(u => '<li>' + esc(u) + '</li>').join('') + '</ul></div>' : '') +
      (hyp.length ? '<h3>O que os sinais podem indicar</h3><p class="r-lead">Hipóteses que o engenheiro vai investigar. Só a vistoria confirma qual é a causa no seu caso.</p><div class="r-hyps">' + hyp.map(([t, h]) => '<div class="r-hyp"><b>' + esc(t) + '</b><ul>' + h.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>').join('') + '</div>' : '') +
      (sinaisFis.length ? '<div class="r-path"><span>Caminho mais provável</span><b>' + esc(paths[0]) + '</b><p>' + esc(paths[1]) + '</p></div>' : '') +
      (notes.length ? '<ul class="r-notes">' + notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '') +
      '<h3>Primeiro passo</h3>' + list(first) +
      (after.length ? '<h3 class="r-after">Depois do diagnóstico, se for o caso</h3>' + list(after) : '') +
      '<div class="q-nav"><a class="btn btn-solid" href="' + esc(url) + '">Pedir proposta com este resultado</a><button type="button" class="btn btn-line-dark" data-restart>Refazer</button></div>' +
      '<p class="r-note">Orientação inicial, baseada só nas suas respostas. A definição do serviço é confirmada na conversa com um dos diretores.</p>';
    steps.forEach(s => { s.hidden = true; });
    if (prog) prog.style.width = '100%';
    result.hidden = false;
    result.focus({ preventScroll: true });
    quiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof window.gtag === 'function') window.gtag('event', 'autodiagnostico', { nivel: level, servico: first[0] });
  }
})();
