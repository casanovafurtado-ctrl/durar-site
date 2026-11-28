// ARQUIVO GERADO por crm/build.mjs. Não editar à mão: edite crm/*.mjs e rode node crm/build.mjs.
// Substitui o bucket R2 da Cloudflare por armazenamento privado no Supabase (schema "private",
// fora da API pública). O acesso passa por duas funções SQL (crm_get e crm_put) que só respondem
// a quem apresenta o segredo do servidor (CRM_SERVER_SECRET). O navegador nunca fala com o banco.
// Implementa o subconjunto da API do R2 usado pelo worker: get, head e put com onlyIf.
function createStore(env){
 const base=env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/';
 const key=env.SUPABASE_PUBLISHABLE_KEY;
 const headers={apikey:key,'Content-Type':'application/json',...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})};
 async function rpc(fn,args){
  const r=await fetch(base+fn,{method:'POST',redirect:'error',headers,body:JSON.stringify({p_secret:env.CRM_SERVER_SECRET,...args})});
  if(!r.ok)throw new Error('armazenamento indisponível ('+r.status+')');
  return r.json()
 }
 const toBytes=b64=>Uint8Array.from(Buffer.from(b64,'base64'));
 function wrap(row){
  if(!row)return null;
  const etag=row.etag,decoded=row.body==null?null:row.is_b64?toBytes(row.body):row.body;
  return {
   etag,httpEtag:'"'+etag+'"',
   httpMetadata:{contentType:row.content_type||undefined},
   customMetadata:row.owner?{owner:row.owner}:{},
   body:decoded,
   async text(){return typeof decoded==='string'?decoded:Buffer.from(decoded).toString('utf8')},
   async json(){return JSON.parse(await this.text())}
  }
 }
 async function encode(value){
  if(typeof value==='string')return {body:value,b64:false};
  if(value==null)return {body:'',b64:false};
  const bytes=value instanceof ArrayBuffer||ArrayBuffer.isView(value)?Buffer.from(value.buffer?value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength):value):Buffer.from(await new Response(value).arrayBuffer());
  if(bytes.length>MAX_FILE_BYTES)throw new Error('arquivo acima do limite');
  return {body:bytes.toString('base64'),b64:true}
 }
 return {
  async get(k){return wrap(await rpc('crm_get',{p_key:k,p_with_body:true}))},
  async head(k){return wrap(await rpc('crm_get',{p_key:k,p_with_body:false}))},
  async put(k,value,opts={}){
   const {body,b64}=await encode(value),only=opts.onlyIf||{};
   const mode=only.etagDoesNotMatch==='*'?'create':only.etagMatches?'match':'any';
   const etag=await rpc('crm_put',{p_key:k,p_body:body,p_is_b64:b64,p_content_type:opts.httpMetadata?.contentType||null,p_owner:opts.customMetadata?.owner||null,p_mode:mode,p_etag:only.etagMatches||null});
   return etag?{etag,httpEtag:'"'+etag+'"'}:null
  }
 }
}
// A Vercel aceita até 4,5 MB por requisição; o limite de anexo fica um pouco abaixo disso.
const MAX_FILE_BYTES=4*1024*1024;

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

const sets=['leads','opps','c','f','actions','installments'],catalogs=['clients','projects','sys','elements'];
const own=(record,role)=>(record.portfolio||'felipe')===role;
const roles=['felipe','diego','luma'];
function partners(r){
 const ids=Array.isArray(r.partners)?r.partners:String(r.partners||'').split(',').filter(Boolean);
 if(ids.some(id=>!roles.includes(id)))permitted();
 return [...new Set(ids)].filter(id=>!own(r,id)).sort()
}
function clientContact(l){
 return l?Object.fromEntries(['company','person','phone','email','city'].map(k=>[k,l[k]||''])):null
}
const bag=(s,k)=>s[k]||[];
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
function permitted(){throw new Error('denied')}
function projection(s,role){
 const result={};
 result.leads=bag(s,'leads').filter(l=>own(l,role));
 const leads=new Map(bag(s,'leads').map(l=>[l.id,l]));
 result.c=bag(s,'c').filter(c=>own(c,role)||partners(c).includes(role)).map(c=>{
  const lead=leads.get(c.leadId);
  return {...c,partners:partners(c),clientContact:lead&&own(lead,c.portfolio||'felipe')?clientContact(lead):null}
 });
 result.opps=bag(s,'opps').filter(o=>own(o,role)||partners(o).includes(role)).map(o=>{
  const lead=leads.get(o.leadId);
  return {...o,partners:partners(o),clientContact:lead&&own(lead,o.portfolio||'felipe')?clientContact(lead):null}
 });
 const contracts=new Set(result.c.map(c=>c.id));
 for(const k of ['f','actions','installments'])result[k]=bag(s,k).filter(r=>contracts.has(r.cid));
 const personal=s.catalogs?.[role]||(role==='felipe'?s:{});
 for(const k of catalogs)result[k]=[...new Set([...(personal[k]||[]),...(k==='clients'?result.c.map(c=>c.client):k==='projects'?result.c.map(c=>c.project):k==='sys'?result.f.map(f=>f.system):result.f.map(f=>f.element))].filter(Boolean))];
 for(const k of ['leads','opps','c'])result[k]=result[k].map(r=>({...r,portfolio:r.portfolio||'felipe'}));
 return result
}
function fileIds(row){return [...(row?.docs||[]),...(row?.files||[])].map(f=>f.id)}
function allFiles(s){return new Set(sets.flatMap(k=>bag(s,k).flatMap(fileIds)))}
async function mergeView(s,input,role,bucket){
 const prior=projection(s,role),out={...s,catalogs:{...s.catalogs}};
 for(const k of sets){
  if(!Array.isArray(input[k]))permitted();
  const visible=new Set(prior[k].map(r=>r.id)),all=new Map(bag(s,k).map(r=>[r.id,r])),seen=new Set();
  for(const raw of input[k]){
   if(!validId(raw.id)||seen.has(raw.id))permitted();seen.add(raw.id);
   const existing=all.get(raw.id);
   if(existing&&!visible.has(raw.id))permitted();
   const row={...raw,portfolio:existing?.portfolio||(existing?'felipe':role)};
   delete row.visibility;
   if(k==='c'||k==='opps'){
    delete row.clientContact;
    row.partners=partners(row);
    if(existing&&!own(existing,role)&&JSON.stringify(partners(existing))!==JSON.stringify(row.partners))permitted();
    if(existing&&(existing.leadId||'')!==(row.leadId||''))permitted();
    if(k==='opps'&&existing&&!own(existing,role)&&(existing.cid||'')!==(row.cid||''))permitted()
   }else if(k!=='leads'&&existing&&existing.cid!==row.cid)permitted();
   all.set(row.id,row)
  }
  if(prior[k].some(r=>!seen.has(r.id)))permitted();
  out[k]=[...input[k].map(r=>all.get(r.id)),...bag(s,k).filter(r=>!visible.has(r.id))]
 }
 const after=projection(out,role),allowedContracts=new Set(after.c.map(c=>c.id)),allowedLeads=new Set(after.leads.map(l=>l.id)),findings=new Map(after.f.map(f=>[f.id,f.cid]));
 for(const c of input.c)if(c.leadId&&!bag(s,'c').some(old=>old.id===c.id&&old.leadId===c.leadId)&&!allowedLeads.has(c.leadId))permitted();
 for(const o of input.opps){const old=bag(s,'opps').find(x=>x.id===o.id);if(!old&&(!o.leadId||!allowedLeads.has(o.leadId)))permitted()}
 const ownOpps=new Set(after.opps.filter(o=>own(o,role)).map(o=>o.id));
 for(const c of input.c)if(c.oppId&&!bag(s,'c').some(old=>old.id===c.id&&old.oppId===c.oppId)&&!ownOpps.has(c.oppId))permitted();
 for(const o of input.opps)if(o.cid&&!bag(s,'opps').some(old=>old.id===o.id&&old.cid===o.cid)&&!after.c.some(c=>c.id===o.cid&&c.oppId===o.id))permitted();
 for(const l of input.leads)if(l.cid&&!after.c.some(c=>c.id===l.cid&&c.leadId===l.id))permitted();
 for(const k of ['f','actions','installments'])for(const r of input[k])if(!allowedContracts.has(r.cid)||(r.fid&&findings.get(r.fid)!==r.cid))permitted();
 const visibleFiles=allFiles(prior),allExisting=allFiles(s);
 for(const id of allFiles(input)){if(visibleFiles.has(id))continue;if(!validId(id)||allExisting.has(id))permitted();const file=await bucket.head('evidence/'+id);if(file?.customMetadata?.owner!==role)permitted()}
 out.catalogs[role]={};for(const k of catalogs){if(!Array.isArray(input[k])||input[k].some(v=>typeof v!=='string'))permitted();const personal=s.catalogs?.[role]?.[k]||(role==='felipe'?s[k]:[])||[];out.catalogs[role][k]=[...new Set([...personal,...input[k].filter(v=>!prior[k].includes(v))])]}
 return out
}

// Adaptação Vercel: as telas (/area-interna/*.html, .js, .css, .svg) são servidas como arquivos estáticos
// pela própria Vercel. Este servidor atende somente /area-interna/api/*. O endereço público original
// (com o domínio da DURAR) chega pelo terceiro parâmetro, montado em api/interna.mjs.
export default {
 async fetch(request,env,url=new URL(request.url)){
  const base='/area-interna';
  if(!url.pathname.startsWith(base+'/api/'))return new Response(null,{status:404});
  const path=url.pathname.slice(base.length);
  const bucket=env.BUCKET,deny=()=>new Response(null,{status:403});
  if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return deny();
  if(!bucket||!env.SUPABASE_URL||!env.SUPABASE_PUBLISHABLE_KEY)return new Response(null,{status:503});
  if(path==='/api/activate'&&request.method==='POST'){try{return await activate(request,env)}catch{return new Response(null,{status:503})}}
  let auth;try{auth=await authenticate(request,env,path)}catch{return new Response(null,{status:503})}
  if(auth instanceof Response)return auth;
  const {role,uid}=auth,memberKey='members/'+role;
  let member=await bucket.get(memberKey);
  if(!member){const added=await bucket.put(memberKey,uid,{onlyIf:{etagDoesNotMatch:'*'}});if(!added)member=await bucket.get(memberKey)}
  if(member&&(await member.text())!==uid)return deny();
  if(path==='/api/invite'&&request.method==='POST'){
   if(role!=='felipe')return deny();
   try{return await inviteMember(request,env)}catch{return new Response(null,{status:503})}
  }
  const headers={'Cache-Control':'private, no-store','Content-Type':'application/json'};
  if(path==='/api/me'&&request.method==='GET')return Response.json({role,...(role==='felipe'?{invitees:['diego','luma'].map(r=>({role:r,name:team[r].name,email:approvedEmail(r,env)||null}))}:{}),name:role==='felipe'?'Felipe Casa Nova':role==='diego'?'Diego Carvalho':'Luma Sampaio'},{headers});
  const state=path==='/api/state',file=/^\/api\/file\/([a-f0-9-]{36})$/.exec(path);
  if(!state&&!file)return new Response(null,{status:404});
  const key='operations/records.json',obj=await bucket.get(key),s=obj?await obj.json():{},view=projection(s,role);
  if(request.method==='GET'){
   if(state){return Response.json(view,{headers:{...headers,...(obj?{ETag:obj.httpEtag}:{})}})}
   if(!allFiles(view).has(file[1]))return deny();
   const o=await bucket.get('evidence/'+file[1]);if(!o)return new Response(null,{status:404});
   return new Response(o.body,{headers:{...headers,'Content-Type':o.httpMetadata?.contentType||'application/octet-stream','Content-Disposition':'attachment','X-Content-Type-Options':'nosniff'}})
  }
  if(request.method!=='PUT')return new Response(null,{status:405});
  if(file){const o=await bucket.put('evidence/'+file[1],request.body,{onlyIf:{etagDoesNotMatch:'*'},customMetadata:{owner:role},httpMetadata:{contentType:request.headers.get('Content-Type')||'application/octet-stream'}});return new Response(null,{status:o?201:409})}
  const etag=request.headers.get('If-Match');if(obj?etag!==obj.httpEtag:!!etag)return new Response(null,{status:409});
  let out;try{const input=await request.json();out=await mergeView(s,input,role,bucket)}catch{return deny()}
  const written=await bucket.put(key,JSON.stringify(out),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}});
  return written?new Response(null,{headers:{ETag:written.httpEtag}}):new Response(null,{status:409})
 }
};

export {createStore,projection,mergeView,allFiles};
