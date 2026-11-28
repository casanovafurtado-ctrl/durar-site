// Servidor local que imita a Vercel para testar o site e o CRM no navegador:
// arquivos estáticos do repositório + regras do vercel.json + a função api/interna.mjs,
// ligada ao Supabase simulado. Uso:  node crm/test/local-server.mjs [porta]
// Rotas só de teste: GET /__test/bootstrap (convite do Felipe) e GET /__test/outbox (e-mails enviados).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createMockSupabase} from './mock-supabase.mjs';

const PORT=Number(process.argv[2]||8787);
const ROOT=path.resolve(new URL('../../',import.meta.url).pathname);
const SECRET=crypto.randomBytes(32).toString('hex');
const sb=createMockSupabase({secret:SECRET});
globalThis.fetch=sb.handler;
Object.assign(process.env,{SUPABASE_URL:sb.url,SUPABASE_PUBLISHABLE_KEY:sb.publishable,CRM_SERVER_SECRET:SECRET,LUMA_EMAIL:'luma@durarengenharia.com.br'});
const app=(await import(path.join(ROOT,'api/interna.mjs'))).default;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.mp4':'video/mp4','.webm':'video/webm','.xml':'application/xml','.txt':'text/plain'};

http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost:'+PORT);
 try{
  if(u.pathname==='/__test/bootstrap'){const r=await sb.bootstrapInvite('casanova@durarengenharia.com.br','Felipe Casa Nova');process.env.FELIPE_AUTH_UID=r.id;res.end(JSON.stringify(r));return}
  if(u.pathname==='/__test/outbox'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(sb.outbox));return}
  if(u.pathname==='/area-interna'||u.pathname==='/diretoria'||u.pathname.startsWith('/diretoria/')){res.writeHead(307,{Location:'/area-interna/'});res.end();return}
  if(u.pathname.startsWith('/area-interna/api/')){
   const chunks=[];for await(const c of req)chunks.push(c);
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
   headers.set('x-forwarded-proto','http');headers.set('x-forwarded-host','localhost:'+PORT);
   const body=['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks);
   const r=await app.fetch(new Request('http://localhost:'+PORT+'/api/interna?p='+encodeURIComponent(u.pathname.slice('/area-interna/api/'.length)),{method:req.method,headers,body}));
   const out={};r.headers.forEach((v,k)=>{if(k!=='set-cookie')out[k]=v});
   const cookies=r.headers.getSetCookie();if(cookies.length)out['set-cookie']=cookies;
   res.writeHead(r.status,out);res.end(Buffer.from(await r.arrayBuffer()));return
  }
  let file=path.join(ROOT,decodeURIComponent(u.pathname));
  if(!file.startsWith(ROOT)||file.includes(path.sep+'crm'+path.sep)){res.writeHead(404);res.end();return}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)){res.writeHead(404);res.end('404');return}
  res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
 }catch(e){console.error(e);res.writeHead(500);res.end()}
}).listen(PORT,()=>console.log('Servidor local em http://localhost:'+PORT));
