/* DURAR · site institucional: comportamento das páginas */
document.documentElement.classList.add('js');

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* Menu no celular */
const menuBtn = document.getElementById('menuBtn');
const nav = document.getElementById('topNav');
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));
}

/* Menu em camadas (Soluções e Serviços) */
const triggers=[...document.querySelectorAll('.mtrig')];
function closeAll(except){ triggers.forEach(t=>{ if(t!==except){ t.setAttribute('aria-expanded','false'); document.getElementById(t.getAttribute('aria-controls')).classList.remove('open'); } }); }
triggers.forEach(t=>{
  const panel=document.getElementById(t.getAttribute('aria-controls'));
  t.addEventListener('click',()=>{ if(Date.now()-(t._hoverAt||0)<500) return; const open=t.getAttribute('aria-expanded')!=='true'; closeAll(t); t.setAttribute('aria-expanded',open); panel.classList.toggle('open',open); });
  const item=t.parentElement, desk=()=>window.matchMedia('(min-width:1041px) and (hover:hover)').matches;
  let timer;
  item.addEventListener('mouseenter',()=>{ if(!desk())return; clearTimeout(timer); if(t.getAttribute('aria-expanded')!=='true') t._hoverAt=Date.now(); closeAll(t); t.setAttribute('aria-expanded','true'); panel.classList.add('open'); });
  item.addEventListener('mouseleave',()=>{ if(!desk())return; timer=setTimeout(()=>{ t.setAttribute('aria-expanded','false'); panel.classList.remove('open'); },180); });
});
document.addEventListener('click',e=>{ if(!e.target.closest('.mitem')&&window.matchMedia('(min-width:1041px)').matches) closeAll(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeAll(); });

/* Acesso da equipe: fecha ao clicar fora ou com Esc */
const team = document.querySelector('.team');
if (team) {
  document.addEventListener('click', e => { if (team.open && !team.contains(e.target)) team.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') team.open = false; });
}

/* Prancha do topo: os pontos de anomalia aparecem em sequência quando a página abre */
const sheet = document.querySelector('.sheet');
if (sheet) requestAnimationFrame(() => setTimeout(() => sheet.classList.add('on'), 150));

/* Situações por público (abas acessíveis) */
const whoTabs = [...document.querySelectorAll('.who [role=tab]')];
function pickWho(tab, focus) {
  whoTabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) tab.focus();
}
whoTabs.forEach((tab, i) => {
  tab.addEventListener('click', () => pickWho(tab));
  tab.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    pickWho(whoTabs[(i + d + whoTabs.length) % whoTabs.length], true);
  });
});

/* "Pedir proposta deste serviço": marca o serviço e o perfil no formulário */
const servico = document.getElementById('servico');
const perfil = document.getElementById('segmento');
function markService(name, who) {
  if (servico && [...servico.options].some(o => o.text === name)) {
    servico.value = name;
    servico.classList.remove('form-highlight'); void servico.offsetWidth; servico.classList.add('form-highlight');
  }
  if (perfil && who) perfil.value = who;
}
document.querySelectorAll('[data-service]').forEach(a => a.addEventListener('click', () => {
  markService(a.dataset.service, a.dataset.who);
  if (typeof window.gtag === 'function') window.gtag('event', 'solicitar_proposta', { servico: a.dataset.service });
}));
try {
  const pedido = new URLSearchParams(location.search).get('servico');
  const perfilPedido = new URLSearchParams(location.search).get('perfil');
  if (pedido || perfilPedido) markService(pedido || '', perfilPedido);
} catch (_) {}

/* Cookies e Google Analytics (mesma chave do site atual) */
const cookieBanner = document.getElementById('cookieBanner');
const COOKIE_KEY = 'durar_cookie_consent';
const GA_ID = 'G-YR15WBT79Z';
function loadGoogleAnalytics() {
  if (window.__gaLoaded) return;
  window.__gaLoaded = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
}
try {
  const consent = localStorage.getItem(COOKIE_KEY);
  if (!consent) setTimeout(() => cookieBanner && cookieBanner.classList.add('show'), 900);
  else if (consent === 'accepted') loadGoogleAnalytics();
} catch (_) {}
function setConsent(v) {
  try { localStorage.setItem(COOKIE_KEY, v); } catch (_) {}
  if (cookieBanner) cookieBanner.classList.remove('show');
  if (v === 'accepted') loadGoogleAnalytics();
}
document.getElementById('cookieAccept')?.addEventListener('click', () => setConsent('accepted'));
document.getElementById('cookieReject')?.addEventListener('click', () => setConsent('rejected'));

/* Formulário de proposta */
const form = document.getElementById('contactForm');
const status = document.getElementById('formStatus');
if (form) form.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = form.querySelector('button[type=submit]');
  const label = btn.textContent;
  btn.textContent = 'Enviando...';
  btn.disabled = true;
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error();
    status.textContent = 'Pedido enviado. Um dos diretores vai responder em breve.';
    status.className = 'form-status ok';
    form.reset();
    if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead');
  } catch (_) {
    status.textContent = 'Não foi possível enviar agora. Tente de novo ou chame no WhatsApp.';
    status.className = 'form-status err';
  } finally {
    btn.textContent = label;
    btn.disabled = false;
  }
});
