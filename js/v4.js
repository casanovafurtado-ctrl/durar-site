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
  const result = document.getElementById('qResult');
  let cur = 0;
  function show(i) {
    steps.forEach((s, j) => { s.hidden = j !== i; });
    result.hidden = true;
    cur = i;
    const first = steps[i].querySelector('input');
    if (first) first.focus({ preventScroll: true });
    quiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function valid(i) {
    const s = steps[i];
    const ok = s.querySelector('input:checked') !== null;
    s.querySelector('.q-err').hidden = ok;
    return ok;
  }
  quiz.addEventListener('click', e => {
    if (e.target.closest('[data-next]')) { if (valid(cur)) show(cur + 1); }
    else if (e.target.closest('[data-back]')) show(cur - 1);
    else if (e.target.closest('[data-finish]')) { if (valid(cur)) finish(); }
    else if (e.target.closest('[data-restart]')) { quiz.reset(); show(0); }
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
  function finish() {
    const tipo = quiz.querySelector('input[name=tipo]:checked');
    const sinais = [...quiz.querySelectorAll('input[name=sinal]:checked')];
    const risco = quiz.querySelector('input[name=risco]:checked').value === 'sim';
    const svcs = [...new Set(sinais.map(s => s.dataset.svc))];
    if (tipo.value === 'industrial' && !svcs.includes('Ensaios de Desempenho e Durabilidade') && sinais.some(s => ['fissura', 'ferrugem'].includes(s.value))) svcs.push('Ensaios de Desempenho e Durabilidade');
    const main = svcs[0];
    const catalog = window.DURAR_SVCS || {};
    const level = risco ? 'alta' : (sinais.some(s => ['ferrugem', 'revestimento', 'fissura'].includes(s.value)) ? 'media' : 'planejada');
    const head = {
      alta: ['Prioridade alta', 'Há risco para pessoas. Isole a área abaixo do ponto afetado e procure avaliação técnica o quanto antes.'],
      media: ['Avaliar em breve', 'Os sinais indicam um processo em andamento. Quanto antes o diagnóstico, menor o custo da correção.'],
      planejada: ['Planejar com antecedência', 'Não há sinal de urgência. É o melhor momento para diagnosticar e planejar sem pressa.']
    }[level];
    const resumo = 'Autodiagnóstico do site. Tipo: ' + tipo.closest('label').innerText.trim() + '. Sinais: ' + sinais.map(s => s.dataset.txt).join('; ') + '. Risco para pessoas: ' + (risco ? 'sim' : 'não') + '.';
    const url = (window.DURAR_CONTATO || 'contato.html') + '?' + new URLSearchParams({ servico: main || '', perfil: tipo.dataset.seg, resumo: resumo, urgente: risco ? '1' : '0' }).toString() + '#formulario';
    result.innerHTML =
      '<div class="r-head r-' + level + '"><span>Resultado</span><h2>' + esc(head[0]) + '</h2><p>' + esc(head[1]) + '</p></div>' +
      '<h3>Serviço' + (svcs.length > 1 ? 's' : '') + ' indicado' + (svcs.length > 1 ? 's' : '') + '</h3><ul class="r-svcs">' +
      svcs.map(n => '<li><a href="' + esc((catalog[n] || {}).url || '#') + '"><b>' + esc(n) + '</b><span>' + esc((catalog[n] || {}).desc || '') + '</span></a></li>').join('') + '</ul>' +
      '<div class="q-nav"><a class="btn btn-solid" href="' + esc(url) + '">Pedir proposta com este resultado</a><button type="button" class="btn btn-line-dark" data-restart>Refazer</button></div>' +
      '<p class="r-note">Orientação inicial, baseada só nas suas respostas. A definição do serviço é confirmada na conversa com um dos diretores.</p>';
    steps.forEach(s => { s.hidden = true; });
    result.hidden = false;
    result.focus({ preventScroll: true });
    quiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof window.gtag === 'function') window.gtag('event', 'autodiagnostico', { nivel: level, servico: main });
  }
})();
