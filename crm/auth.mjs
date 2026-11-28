const team={felipe:{email:'casanova@durarengenharia.com.br',name:'Felipe Casa Nova'},diego:{email:'carvalho@durarengenharia.com.br',name:'Diego Carvalho'},luma:{name:'Luma Sampaio'}};
const sessionCookie='__Secure-durar_session';
const denied=()=>new Response(null,{status:401,headers:{'Cache-Control':'no-store'}});
function cookie(value,seconds){return sessionCookie+'='+value+'; Path=/area-interna/; Max-Age='+seconds+'; HttpOnly; Secure; SameSite=Strict'}
function roleFor(user,env){
 if(!user?.email_confirmed_at||!user.id)return null;
 const email=user.email?.toLowerCase();
 return Object.keys(team).find(role=>email===(team[role].email||env.LUMA_EMAIL||'').trim().toLowerCase() && !!email)||null
}
function provider(env,path,method,token,body){
 return fetch(env.SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/'+path,{method,redirect:'error',headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})})
}
async function authenticate(request,env,path){
 const token=(request.headers.get('Cookie')||'').split(';').map(p=>p.trim()).find(p=>p.startsWith(sessionCookie+'='))?.slice(sessionCookie.length+1);
 if(path==='/api/login'&&request.method==='POST'){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return denied();
  const {email,password}=await request.json();
  if(typeof email!=='string'||typeof password!=='string'||password.length>1024)return denied();
  const response=await provider(env,'token?grant_type=password','POST',null,{email,password});
  if(!response.ok)return response.status===429?new Response(null,{status:429}):denied();
  const result=await response.json();
  if(!result.access_token||!await approvedIdentity(result.user,env))return denied();
  return new Response(null,{status:204,headers:{'Set-Cookie':cookie(result.access_token,Math.min(result.expires_in||3600,3600)),'Cache-Control':'no-store'}})
 }
 if(path==='/api/logout'&&request.method==='POST'){
  if(token)await provider(env,'logout?scope=local','POST',token);
  return new Response(null,{status:204,headers:{'Set-Cookie':cookie('',0),'Cache-Control':'no-store'}})
 }
 if(!token)return denied();
 const response=await provider(env,'user','GET',token);if(!response.ok)return denied();
 const user=await response.json(),role=await approvedIdentity(user,env);return role?{role,uid:user.id}:denied()
}

function approvedEmail(role,env){
 return role==='diego'?team.diego.email:role==='luma'?env.LUMA_EMAIL?.trim().toLowerCase():null
}
async function approvedIdentity(user,env){
 const role=roleFor(user,env);
 if(!role)return null;
 if(role==='felipe')return user.id===env.FELIPE_AUTH_UID?role:null;
 const grant=await env.BUCKET.get('invited/'+role);
 return grant&&(await grant.text())===user.id?role:null
}
async function inviteMember(request,env){
 const {role}=await request.json(),email=approvedEmail(role,env);
 if(!email)return new Response(null,{status:400});
 // Adaptação Vercel: a chave de administrador do Supabase nunca sai do Supabase. O convite é criado e
 // enviado pela Edge Function crm-admin (Resend, remetente da DURAR), autorizada pelo segredo do servidor.
 if(!env.CRM_SERVER_SECRET)return new Response(null,{status:503});
 const response=await fetch(env.SUPABASE_URL.replace(/\/$/,'')+'/functions/v1/crm-admin',{
  method:'POST',redirect:'error',headers:{'x-crm-secret':env.CRM_SERVER_SECRET,'Content-Type':'application/json'},body:JSON.stringify({action:'invite',email,name:team[role].name})
 });
 if(!response.ok)return new Response(null,{status:response.status===429?429:response.status<500?409:503});
 const invited=await response.json();
 if(!invited.id||invited.email?.toLowerCase()!==email)return new Response(null,{status:502});
 const key='invited/'+role;
 const created=await env.BUCKET.put(key,invited.id,{onlyIf:{etagDoesNotMatch:'*'}});
 if(!created&&(await (await env.BUCKET.get(key))?.text())!==invited.id)return denied();
 return new Response(null,{status:204})
}
const setupName='__Secure-durar_activate';
function setupCookie(token,age){return setupName+'='+token+'; Path=/area-interna/api/activate; Max-Age='+age+'; HttpOnly; Secure; SameSite=Strict'}
async function activate(request,env){
 const {token_hash,password}=await request.json();
 if(typeof password!=='string'||password.length<12||password.length>256)return new Response(null,{status:422});
 let access=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(setupName+'='))?.slice(setupName.length+1),user;
 if(access){const u=await provider(env,'user','GET',access);if(u.ok)user=await u.json();else access=null}
 if(!access){
  if(typeof token_hash!=='string'||!token_hash||token_hash.length>256)return denied();
  const v=await provider(env,'verify','POST',null,{type:'invite',token_hash});if(!v.ok)return denied();
  const verified=await v.json();access=verified.access_token;user=verified.user
 }
 if(!access||!await approvedIdentity(user,env))return denied();
 const update=await provider(env,'user','PUT',access,{password});
 if(!update.ok)return new Response(null,{status:422,headers:{'Set-Cookie':setupCookie(access,300),'Cache-Control':'no-store'}});
 return new Response(null,{status:204,headers:{'Set-Cookie':setupCookie('',0),'Cache-Control':'no-store'}})
}
