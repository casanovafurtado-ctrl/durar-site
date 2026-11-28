// Função da Vercel que atende https://durarengenharia.com.br/area-interna/api/*
// O vercel.json reescreve /area-interna/api/<caminho> para /api/interna?p=<caminho>.
import core,{createStore} from './_lib/crm-core.mjs';

const KEYS=['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','CRM_SERVER_SECRET','FELIPE_AUTH_UID','LUMA_EMAIL'];

export default {
 async fetch(request){
  const env=Object.fromEntries(KEYS.map(k=>[k,process.env[k]]).filter(([,v])=>v));
  if(env.SUPABASE_URL&&env.SUPABASE_PUBLISHABLE_KEY&&env.CRM_SERVER_SECRET)env.BUCKET=createStore(env);
  const path=(new URL(request.url).searchParams.get('p')||'').replace(/^\/+/,'');
  const host=request.headers.get('x-forwarded-host')||request.headers.get('host');
  const proto=request.headers.get('x-forwarded-proto')||'https';
  const url=new URL(proto+'://'+host+'/area-interna/api/'+path);
  try{
   const response=await core.fetch(request,env,url);
   response.headers.set('X-Content-Type-Options','nosniff');
   if(!response.headers.has('Cache-Control'))response.headers.set('Cache-Control','private, no-store');
   return response
  }catch(error){
   console.error('crm',error?.message);
   return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})
  }
 }
};
