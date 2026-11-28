// Teste de ponta a ponta do servidor do CRM na forma em que roda na Vercel (api/diretoria.mjs),
// com Supabase simulado. Roda o roteiro pedido pela DURAR: primeiro acesso do Felipe, convites,
// três carteiras separadas, parceria por serviço nos dois sentidos, revogação de anexos e persistência.
//   node crm/test/server.test.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createMockSupabase} from './mock-supabase.mjs';

const SECRET=crypto.randomBytes(32).toString('hex');
const sb=createMockSupabase({secret:SECRET});
globalThis.fetch=sb.handler;
Object.assign(process.env,{SUPABASE_URL:sb.url,SUPABASE_PUBLISHABLE_KEY:sb.publishable,CRM_SERVER_SECRET:SECRET,LUMA_EMAIL:'luma@durarengenharia.com.br'});
const app=(await import('../../api/diretoria.mjs')).default;

const ORIGIN='https://www.durarengenharia.com.br';
const jar=()=>({c:''});
async function call(who,path,{method='GET',body,headers={},origin=ORIGIN}={}){
 const h={'x-forwarded-host':'www.durarengenharia.com.br','x-forwarded-proto':'https',...headers};
 if(origin&&method!=='GET')h.Origin=origin;
 if(who?.c)h.Cookie=who.c;
 if(body!==undefined&&!(body instanceof Uint8Array)){h['Content-Type']??='application/json';body=JSON.stringify(body)}
 const res=await app.fetch(new Request(ORIGIN+'/api/diretoria?p='+path,{method,headers:h,body}));
 const set=res.headers.get('Set-Cookie');
 if(who&&set){const pair=set.split(';')[0];if(pair.startsWith('__Secure-durar_session='))who.c=pair.endsWith('=')?'':pair;else who.c=[who.c,pair].filter(Boolean).join('; ')}
 return res;
}
const login=async(who,email,password)=>(await call(who,'login',{method:'POST',body:{email,password}})).status;
const state=async who=>{const r=await call(who,'state');assert.equal(r.status,200);return {etag:r.headers.get('ETag'),data:await r.json()}};
const save=async(who,{etag,data})=>{const r=await call(who,'state',{method:'PUT',body:data,headers:etag?{'If-Match':etag}:{}});return r};
const activate=async(token,password)=>(await call(jar(),'activate',{method:'POST',body:{token_hash:token,password}})).status;
let step=0;const ok=m=>console.log('  ✓ '+(++step)+'. '+m);

// 1. Implantação: convite do Felipe criado no Supabase e UID gravado em FELIPE_AUTH_UID antes do link.
const felipeUser=await sb.bootstrapInvite('casanova@durarengenharia.com.br','Felipe Casa Nova');
process.env.FELIPE_AUTH_UID=felipeUser.id;
assert.equal(sb.outbox.length,1);assert.equal(sb.outbox[0].to,'casanova@durarengenharia.com.br');
ok('Convite do Felipe enviado ao e-mail corporativo, UID vinculado antes da abertura');

// 2. Felipe abre o convite, escolhe a senha (mínimo 12), entra e vê Gerenciar acessos.
assert.equal(await activate(sb.outbox[0].token,'curta'),422);
assert.equal(await activate(sb.outbox[0].token,'Senha-Felipe-2026'),204);
assert.equal(await activate(sb.outbox[0].token,'Senha-Felipe-2026'),401);
const felipe=jar();
assert.equal(await login(felipe,'casanova@durarengenharia.com.br','errada-errada-1'),401);
assert.equal(await login(felipe,'casanova@durarengenharia.com.br','Senha-Felipe-2026'),204);
const me=await (await call(felipe,'me')).json();
assert.equal(me.role,'felipe');assert.equal(me.name,'Felipe Casa Nova');assert.deepEqual(me.invitees.map(i=>i.role),['diego','luma']);
ok('Primeiro acesso do Felipe, senha curta recusada, link de uso único, login e perfil de administrador');

// 3. Felipe convida Diego e Luma; cada um define a própria senha.
assert.equal((await call(felipe,'invite',{method:'POST',body:{role:'diego'}})).status,204);
assert.equal((await call(felipe,'invite',{method:'POST',body:{role:'luma'}})).status,204);
assert.equal((await call(felipe,'invite',{method:'POST',body:{role:'intruso'}})).status,400);
const inv=to=>sb.outbox.filter(m=>m.to===to).at(-1);
assert.equal(await activate(inv('carvalho@durarengenharia.com.br').token,'Senha-Diego-2026'),204);
assert.equal(await activate(inv('luma@durarengenharia.com.br').token,'Senha-Luma-20266'),204);
const diego=jar(),luma=jar();
assert.equal(await login(diego,'carvalho@durarengenharia.com.br','Senha-Diego-2026'),204);
assert.equal(await login(luma,'luma@durarengenharia.com.br','Senha-Luma-20266'),204);
assert.equal((await call(diego,'invite',{method:'POST',body:{role:'luma'}})).status,403);
ok('Convites de Diego e Luma pelo Felipe; sócio não consegue convidar');

// 4. Carteiras começam vazias.
for(const w of [felipe,diego,luma]){const s=(await state(w)).data;assert.equal(s.leads.length+s.c.length+s.installments.length,0)}
ok('As três carteiras começam vazias');

// 5. Diego: um condomínio com três serviços (sozinho, com Felipe, com Luma), parcelas e anexos.
const upload=async(who,id,text)=>(await call(who,'file/'+id,{method:'PUT',body:new TextEncoder().encode(text),headers:{'Content-Type':'application/pdf'}})).status;
const [a1,a2,a3]=[crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID()];
assert.equal(await upload(diego,a1,'ART solo'),201);assert.equal(await upload(diego,a2,'ART com Felipe'),201);assert.equal(await upload(diego,a3,'ART com Luma'),201);
let d=await state(diego);
d.data.leads.push({id:'cond-mar',company:'Condomínio Mar Azul',person:'Síndica Ana',phone:'82 99999-0000',email:'sindica@marazul.test',city:'Maceió',note:'Prospecção privada do Diego',stage:'Ganha'});
d.data.c.push({id:'s1',leadId:'cond-mar',code:'CT-1',client:'Condomínio Mar Azul',project:'Mar Azul',service:'Inspeção predial',partners:[],docs:[{id:a1,name:'a1.pdf'}]});
d.data.c.push({id:'s2',leadId:'cond-mar',code:'CT-2',client:'Condomínio Mar Azul',project:'Mar Azul',service:'Laudo técnico',partners:['felipe'],docs:[{id:a2,name:'a2.pdf'}]});
d.data.c.push({id:'s3',leadId:'cond-mar',code:'CT-3',client:'Condomínio Mar Azul',project:'Mar Azul',service:'Fiscalização',partners:['luma'],docs:[{id:a3,name:'a3.pdf'}]});
d.data.installments.push({id:'p1',cid:'s1',value:100000},{id:'p2',cid:'s2',value:200000},{id:'p3',cid:'s3',value:300000});
assert.equal((await save(diego,d)).status,200);
ok('Diego cadastra cliente, três serviços, parcelas e anexos');

// 6. Visibilidade: Diego vê tudo; Felipe só o serviço 2; Luma só o serviço 3; prospecção fica com o Diego.
const ids=s=>s.c.map(c=>c.id).sort();
const fv=(await state(felipe)).data,lv=(await state(luma)).data,dv=(await state(diego)).data;
assert.deepEqual(ids(dv),['s1','s2','s3']);assert.deepEqual(ids(fv),['s2']);assert.deepEqual(ids(lv),['s3']);
assert.equal(fv.leads.length,0);assert.equal(lv.leads.length,0);
assert.equal(fv.c[0].clientContact.email,'sindica@marazul.test');assert.equal(fv.c[0].clientContact.note,undefined);
assert.deepEqual(fv.installments.map(p=>p.id),['p2']);assert.deepEqual(lv.installments.map(p=>p.id),['p3']);
ok('Diego vê os três; Felipe só o 2º e o contato do cliente; Luma só o 3º; prospecção e parcelas dos outros ficam ocultas');

// 7. Anexos obedecem à mesma regra no servidor.
assert.equal((await call(felipe,'file/'+a2)).status,200);
assert.equal((await call(felipe,'file/'+a1)).status,403);assert.equal((await call(felipe,'file/'+a3)).status,403);
assert.equal((await call(luma,'file/'+a3)).status,200);assert.equal((await call(luma,'file/'+a2)).status,403);
assert.equal(await (await call(felipe,'file/'+a2)).text(),'ART com Felipe');
ok('Anexos abrem só para quem participa do serviço');

// 8. Parceria no outro sentido: Felipe cria serviço próprio e marca Diego.
let f=await state(felipe);
f.data.leads.push({id:'cli-fel',company:'Construtora Atlântico',email:'obras@atlantico.test',note:'Prospecção privada do Felipe'});
f.data.c.push({id:'sf',leadId:'cli-fel',code:'CT-F1',client:'Construtora Atlântico',project:'Torre A',service:'Auditoria pós-obra',partners:['diego']});
assert.equal((await save(felipe,f)).status,200);
assert.deepEqual(ids((await state(diego)).data),['s1','s2','s3','sf']);
assert.ok(!(await state(diego)).data.leads.some(l=>l.id==='cli-fel'));assert.deepEqual(ids((await state(luma)).data),['s3']);
ok('Parceria no sentido Felipe → Diego, sem expor a prospecção do Felipe');

// 9. Participante não consegue se dar mais acesso nem mudar parceiros do serviço de outro.
let fv2=await state(felipe);fv2.data.c.find(c=>c.id==='s2').partners=['felipe','luma'];
assert.equal((await save(felipe,fv2)).status,403);
ok('Participante não altera os sócios de um serviço que não é dele');

// 10. Diego retira o Felipe do serviço 2: acesso ao serviço, parcela e anexo revogados.
d=await state(diego);d.data.c.find(c=>c.id==='s2').partners=[];
assert.equal((await save(diego,d)).status,200);
assert.deepEqual(ids((await state(felipe)).data),['sf']);assert.equal((await call(felipe,'file/'+a2)).status,403);
assert.equal((await state(felipe)).data.installments.length,0);
ok('Revogação: Felipe perde o serviço, a parcela e o anexo assim que é retirado');

// 11. Concorrência e proteções.
const old=await state(diego);d=await state(diego);d.data.c.find(c=>c.id==='s1').notes='edição nova';assert.equal((await save(diego,d)).status,200);
old.data.c.find(c=>c.id==='s1').notes='edição antiga';assert.equal((await save(diego,old)).status,409);
assert.equal((await call(diego,'state',{method:'PUT',body:(await state(diego)).data,origin:'https://site-malicioso.test'})).status,403);
assert.equal((await call(jar(),'state')).status,401);
assert.equal((await login(jar(),'invasor@gmail.com','qualquer-coisa-1')),401);
assert.equal((await call(diego,'file/'+crypto.randomUUID(),{method:'PUT',body:new Uint8Array(4*1024*1024+10)})).status,503);
ok('Edição antiga recusada (409), outro site bloqueado, sem sessão bloqueado, anexo acima de 4 MB recusado');

// 12. Persistência: sair e entrar de novo mantém os dados.
assert.equal((await call(diego,'logout',{method:'POST'})).status,204);assert.equal(diego.c,'');
assert.equal((await call(diego,'state')).status,401);
assert.equal(await login(diego,'carvalho@durarengenharia.com.br','Senha-Diego-2026'),204);
const back=(await state(diego)).data;assert.deepEqual(ids(back),['s1','s2','s3','sf']);assert.equal(back.c.find(c=>c.id==='s1').notes,'edição nova');
ok('Sair e entrar de novo: dados preservados no armazenamento');

// 13. Vínculo por identidade: outra conta com o mesmo papel não entra.
const forged=[...sb.users.values()].find(u=>u.email==='carvalho@durarengenharia.com.br');const realId=forged.id;forged.id=crypto.randomUUID();
const intruder=jar();assert.equal(await login(intruder,'carvalho@durarengenharia.com.br','Senha-Diego-2026'),401);forged.id=realId;
ok('Conta recriada com o mesmo e-mail não herda a carteira (vínculo pelo identificador)');

console.log('\nOK: '+step+' verificações do servidor do CRM na forma da Vercel.');
