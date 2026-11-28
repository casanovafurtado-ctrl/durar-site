// Supabase simulado para testes locais: login (Auth), banco (crm_get/crm_put com as mesmas regras
// condicionais do SQL real) e a Edge Function crm-admin (convite com e-mail guardado numa "caixa de saída").
import crypto from 'node:crypto';

export function createMockSupabase({url='https://mock.supabase.test',publishable='sb_publishable_test',secret}){
 const users=new Map(),tokens=new Map(),invites=new Map(),objects=new Map(),outbox=[];
 const sha=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
 const secretHash=sha(secret);
 const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'Content-Type':'application/json'}});
 const okSecret=s=>typeof s==='string'&&s.length>=32&&sha(s)===secretHash;
 const userOf=init=>{const t=(init.headers?.Authorization||init.headers?.authorization||'').replace('Bearer ','');return tokens.get(t)};
 const publicUser=u=>({id:u.id,email:u.email,email_confirmed_at:u.email_confirmed_at||null});

 async function handler(input,init={}){
  const u=new URL(typeof input==='string'?input:input.url);
  if(!u.href.startsWith(url))throw new Error('fetch inesperado para '+u.href);
  const path=u.pathname,body=init.body?JSON.parse(init.body):{};
  const apikey=init.headers?.apikey;
  if(path.startsWith('/auth/v1/')||path.startsWith('/rest/v1/')){if(apikey!==publishable)return json({msg:'bad key'},401)}

  if(path==='/auth/v1/token'){
   const usr=[...users.values()].find(x=>x.email===String(body.email).toLowerCase());
   if(!usr||!usr.password||usr.password!==body.password)return json({error:'invalid_grant'},400);
   const t=crypto.randomUUID();tokens.set(t,usr);return json({access_token:t,expires_in:3600,user:publicUser(usr)})
  }
  if(path==='/auth/v1/user'&&init.method==='GET'){const usr=userOf(init);return usr?json(publicUser(usr)):json({},401)}
  if(path==='/auth/v1/user'&&init.method==='PUT'){const usr=userOf(init);if(!usr)return json({},401);if(String(body.password).length<6)return json({},422);usr.password=body.password;return json(publicUser(usr))}
  if(path==='/auth/v1/logout'){const t=(init.headers?.Authorization||'').replace('Bearer ','');tokens.delete(t);return new Response(null,{status:204})}
  if(path==='/auth/v1/verify'){
   const inv=invites.get(body.token_hash);
   if(body.type!=='invite'||!inv||inv.used)return json({error:'otp_expired'},403);
   inv.used=true;const usr=users.get(inv.uid);usr.email_confirmed_at=new Date().toISOString();
   const t=crypto.randomUUID();tokens.set(t,usr);return json({access_token:t,user:publicUser(usr)})
  }
  if(path==='/functions/v1/crm-admin'){
   if(!okSecret(init.headers?.['x-crm-secret']))return new Response(null,{status:403});
   const email=String(body.email||'').toLowerCase();
   if(body.action!=='invite'||!/@durarengenharia\.com\.br$/.test(email))return new Response(null,{status:400});
   let usr=[...users.values()].find(x=>x.email===email);
   if(usr?.email_confirmed_at)return json({error:'already registered'},409);
   if(!usr){usr={id:crypto.randomUUID(),email};users.set(usr.id,usr)}
   const token=crypto.randomBytes(20).toString('hex');invites.set(token,{uid:usr.id});
   if(body.send!==false)outbox.push({to:email,name:body.name,link:'https://www.durarengenharia.com.br/area-interna/#convite='+token,token});
   return json({id:usr.id,email:usr.email})
  }
  if(path==='/rest/v1/rpc/crm_get'){
   if(!okSecret(body.p_secret))return json({code:'42501'},403);
   const r=objects.get(body.p_key);if(!r)return json(null);
   return json({body:body.p_with_body?r.body:null,is_b64:r.is_b64,content_type:r.content_type,owner:r.owner,etag:r.etag})
  }
  if(path==='/rest/v1/rpc/crm_put'){
   if(!okSecret(body.p_secret))return json({code:'42501'},403);
   const v=crypto.randomUUID(),cur=objects.get(body.p_key),row={body:body.p_body,is_b64:!!body.p_is_b64,content_type:body.p_content_type,owner:body.p_owner,etag:v};
   if(body.p_mode==='create'){if(cur)return json(null);objects.set(body.p_key,row);return json(v)}
   if(body.p_mode==='match'){if(!cur||cur.etag!==body.p_etag)return json(null);objects.set(body.p_key,row);return json(v)}
   if(body.p_mode==='any'){objects.set(body.p_key,row);return json(v)}
   return json({code:'22023'},400)
  }
  return new Response(null,{status:404})
 }
 // Convite "de implantação" do Felipe, como será feito no Supabase real antes de ele abrir o link.
 function bootstrapInvite(email,name){return handler(url+'/functions/v1/crm-admin',{method:'POST',headers:{'x-crm-secret':secret},body:JSON.stringify({action:'invite',email,name})}).then(r=>r.json())}
 return {url,publishable,handler,users,objects,outbox,bootstrapInvite}
}
