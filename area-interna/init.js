let sessionUser;
const authIcons={mail:'M4 6h16v12H4zM4.5 6.5 12 12.5l7.5-6',lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',eye:'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z'};
const authIcon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+authIcons[k]+'"/></svg>';
function authField(label,name,type,auto,extra=''){return '<label class="auth-field">'+label+'<span class="auth-input">'+authIcon(type==='email'?'mail':'lock')+'<input type="'+type+'" name="'+name+'" autocomplete="'+auto+'" '+extra+' required>'+(type==='password'?'<button type="button" class="auth-eye" aria-label="Mostrar senha" onclick="const i=this.previousElementSibling;i.type=i.type===\'password\'?\'text\':\'password\';this.setAttribute(\'aria-label\',i.type===\'password\'?\'Mostrar senha\':\'Ocultar senha\')">'+authIcon('eye')+'</button>':'')+'</span></label>'}
function authShell(title,sub,formHtml,help){
 document.body.classList.add('sign-in');
 document.querySelector('main').innerHTML='<section class="auth"><aside class="auth-art"><img class="auth-logo" src="./durar-branca.svg" alt="DURAR Consultoria e Engenharia"><div class="auth-copy"><span class="auth-eyebrow"><i></i>ACESSO RESTRITO À EQUIPE</span><h2>Carteira, oportunidades e contratos da DURAR num só lugar.</h2><ul><li>Com quem falar hoje</li><li>Propostas em decisão</li><li>Parcelas a receber</li></ul></div><img class="auth-blueprint" src="edificio.svg" alt=""><small class="auth-foot">DURAR Consultoria e Engenharia · Recife, PE</small></aside><div class="auth-main"><div class="login-card"><img class="auth-mark" src="./durar-azul.svg" alt="DURAR"><h1>'+title+'</h1><p class="auth-sub">'+sub+'</p>'+formHtml+'<p class="auth-help">'+help+'</p></div><a class="auth-back" href="/">← Voltar ao site da DURAR</a></div></section>'
}
function showLogin(){
 authShell('Área interna','Acesso restrito à equipe da DURAR. Entre com seu e-mail corporativo.','<form id="login">'+authField('E-mail corporativo','email','email','username','placeholder="nome@durarengenharia.com.br"')+authField('Senha','password','password','current-password')+'<button class="btn primary">Entrar</button><p id="feedback" role="status"></p></form>','Primeiro acesso? Use o link do convite que chegou no seu e-mail. Esqueceu a senha? Fale com o Felipe para receber um novo acesso.');
 $('#login').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;try{const r=await fetch('./api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))});if(r.ok){location.reload();return}$('#feedback').textContent=r.status===429?'Aguarde alguns minutos para tentar novamente.':r.status===401?'Confira seu e-mail e senha.':'Acesso indisponível. Tente novamente em instantes.'}catch{$('#feedback').textContent='Verifique sua conexão.'}finally{b.disabled=false}}
}
(async()=>{try{
 const invitation=new URLSearchParams(location.hash.slice(1)).get('convite');
 if(invitation){window.history.replaceState(null,'',location.pathname);showActivation(invitation);return}
 const r=await fetch('./api/me',{cache:'no-store'});if(r.status===401){showLogin();return}if(!r.ok)throw Error();
 sessionUser=await r.json();$('.profile').innerHTML='<b class="avatar">'+({felipe:'FC',diego:'DC',luma:'LS'}[sessionUser.role])+'</b><span>'+esc(sessionUser.name)+'<small>Diretoria · <button id="logout">Sair</button></small></span>';
 if(sessionUser.role==='felipe'){$('.profile').insertAdjacentHTML('afterbegin','<button class="navbtn" id="accessManager">Gerenciar acessos</button>');$('#accessManager').onclick=openInvites}
 $('#logout').onclick=async()=>{const r=await fetch('./api/logout',{method:'POST'});if(r.ok)location.replace('./');else toast('Falha ao sair. Tente novamente.')};
 data=await get('state','main');go(location.hash.slice(1))
}catch{$('#content').textContent='O CRM está indisponível. Verifique a configuração do servidor e sua conexão.'}})();

function openInvites(){
 modal('Gerenciar acessos',sessionUser.invitees.map(p=>'<div class="detail"><b>'+esc(p.name)+'</b><p>'+esc(p.email||'E-mail corporativo pendente')+'</p>'+(p.email?'<button class="btn" data-invite="'+esc(p.role)+'">Enviar convite</button>':'')+'</div>').join('')+'<p id="inviteStatus" role="status"></p>');
 $('#mb').querySelectorAll('[data-invite]').forEach(b=>b.onclick=async()=>{
  b.disabled=true;try{const res=await fetch('./api/invite',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:b.dataset.invite})});
   $('#inviteStatus').textContent=res.ok?'Convite encaminhado ao e-mail cadastrado.':res.status===409?'O provedor não aceitou o convite. Confira se a conta já existe.':res.status===429?'Aguarde antes de reenviar.':'Não foi possível enviar. Verifique a configuração de acesso.';if(!res.ok)b.disabled=false
  }catch{$('#inviteStatus').textContent='Falha de conexão.';b.disabled=false}
 })
}
function showActivation(token){
 authShell('Ativar meu acesso','Escolha uma senha com pelo menos 12 caracteres. Ela vale só para o CRM.','<form id="activate">'+authField('Nova senha','password','password','new-password','minlength="12" maxlength="256"')+authField('Confirmar senha','confirm','password','new-password')+'<button class="btn primary">Ativar acesso</button><p id="feedback" role="status"></p></form>','Dica: use uma frase fácil de lembrar, como três palavras e um número.');
 $('#activate').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),password=f.elements.password.value;
  if(password!==f.elements.confirm.value){$('#feedback').textContent='As senhas precisam coincidir.';return}
  b.disabled=true;try{const r=await fetch('./api/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token_hash:token,password})});
   if(r.ok){showLogin();$('#feedback').textContent='Acesso ativado. Entre com seu e-mail e a senha escolhida.';return}
   $('#feedback').textContent=r.status===422?'Escolha outra senha e tente novamente.':'Convite inválido ou expirado. Solicite um novo convite ao gestor.'
  }catch{$('#feedback').textContent='Verifique sua conexão.'}finally{b.disabled=false}
 }
}
