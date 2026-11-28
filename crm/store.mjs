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
