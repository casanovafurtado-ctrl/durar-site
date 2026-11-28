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
