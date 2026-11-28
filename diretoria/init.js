let sessionUser;
function showLogin(){
 document.body.classList.add('sign-in');
 document.querySelector('main').innerHTML='<section class="login-card"><img src="./durar-azul.svg" alt="DURAR Consultoria e Engenharia"><h1>Área da Diretoria</h1><p>Acesse sua carteira de clientes e serviços.</p><form id="login"><label>E-mail corporativo<input type="email" name="email" autocomplete="username" required></label><label>Senha<input type="password" name="password" autocomplete="current-password" required></label><button class="btn primary">Entrar</button><p id="feedback" role="status"></p></form></section>';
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
 document.body.classList.add('sign-in');
 document.querySelector('main').innerHTML='<section class="login-card"><img src="./durar-azul.svg" alt="DURAR"><h1>Ativar meu acesso</h1><p>Escolha uma senha com pelo menos 12 caracteres.</p><form id="activate"><label>Nova senha<input type="password" name="password" autocomplete="new-password" minlength="12" maxlength="256" required></label><label>Confirmar senha<input type="password" name="confirm" autocomplete="new-password" required></label><button class="btn primary">Ativar acesso</button><p id="feedback" role="status"></p></form></section>';
 $('#activate').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),password=f.elements.password.value;
  if(password!==f.elements.confirm.value){$('#feedback').textContent='As senhas precisam coincidir.';return}
  b.disabled=true;try{const r=await fetch('./api/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token_hash:token,password})});
   if(r.ok){showLogin();$('#feedback').textContent='Acesso ativado. Entre com seu e-mail e a senha escolhida.';return}
   $('#feedback').textContent=r.status===422?'Escolha outra senha e tente novamente.':'Convite inválido ou expirado. Solicite um novo convite ao gestor.'
  }catch{$('#feedback').textContent='Verifique sua conexão.'}finally{b.disabled=false}
 }
}
