import fs from 'node:fs';import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('./access.mjs',import.meta.url),'utf8');
const {projection,mergeView,allFiles}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {projection,mergeView,allFiles}').toString('base64'));
const state={
 leads:[{id:'client1',company:'Edifício',email:'sindico@example.org',note:'prospecção privada',visibility:'Parceria'},{id:'client2',portfolio:'diego'}],
 c:[{id:'private',leadId:'client1'},{id:'joint',leadId:'client1',partners:['diego'],docs:[{id:'attachment'}]}],
 installments:[{id:'p',cid:'joint'}]
};
const diego=projection(state,'diego'),luma=projection(state,'luma');
assert.deepEqual(diego.leads.map(l=>l.id),['client2']);
assert.deepEqual(diego.c.map(c=>c.id),['joint']);assert.equal(diego.c[0].clientContact.email,'sindico@example.org');assert.equal(diego.c[0].clientContact.note,undefined);
assert.equal(luma.c.length,0);assert.equal(allFiles(luma).size,0);assert.equal(diego.installments.length,1);
let forged=structuredClone(diego);forged.c[0].partners.push('luma');await assert.rejects(mergeView(state,forged,'diego',{}));
forged=structuredClone(diego);forged.c.push({id:'forged',leadId:'client1'});await assert.rejects(mergeView(state,forged,'diego',{}));
diego.c[0].notes='Visita concluída';let saved=await mergeView(state,diego,'diego',{});assert.equal(saved.c.find(c=>c.id==='joint').notes,'Visita concluída');
const owner=projection(saved,'felipe');owner.c.find(c=>c.id==='joint').partners=['luma'];saved=await mergeView(saved,owner,'felipe',{});
assert.equal(projection(saved,'diego').c.length,0);assert.equal(allFiles(projection(saved,'diego')).size,0);assert.deepEqual(projection(saved,'luma').c.map(c=>c.id),['joint']);assert.equal(projection(saved,'luma').leads.length,0);
// Oportunidades: dono vê as suas; sócio marcado vê só aquela oportunidade e o contato do cliente.
let st={leads:[{id:'cli',company:'Condomínio Atlântico',person:'Marta',phone:'81 9',note:'privado'},{id:'cli2',company:'Mirante'}],opps:[],c:[],installments:[]};
let fv=projection(st,'felipe');fv.opps.push({id:'op1',leadId:'cli',service:'Inspeção de fachada',partners:['diego'],stage:'Demanda identificada'},{id:'op2',leadId:'cli2',service:'Plano de manutenção',stage:'Escopo em definição'});
st=await mergeView(st,fv,'felipe',{});
let dv=projection(st,'diego');assert.deepEqual(dv.opps.map(o=>o.id),['op1']);assert.equal(dv.opps[0].clientContact.person,'Marta');assert.equal(dv.opps[0].clientContact.note,undefined);assert.equal(dv.leads.length,0);
assert.equal(projection(st,'luma').opps.length,0);
dv.opps[0].next='2026-12-10';dv.opps[0].task='Visita técnica';st=await mergeView(st,dv,'diego',{});assert.equal(st.opps.find(o=>o.id==='op1').task,'Visita técnica');
let bad=projection(st,'diego');bad.opps[0].partners=['diego','luma'];await assert.rejects(mergeView(st,bad,'diego',{}));
bad=projection(st,'diego');bad.opps.push({id:'op3',leadId:'cli',service:'x'});await assert.rejects(mergeView(st,bad,'diego',{}));
bad=projection(st,'diego');bad.opps[0].leadId='cli2';await assert.rejects(mergeView(st,bad,'diego',{}));
bad=projection(st,'diego');bad.c.push({id:'cx',oppId:'op1',leadId:'cli'});bad.opps[0].cid='cx';await assert.rejects(mergeView(st,bad,'diego',{}));
fv=projection(st,'felipe');fv.c.push({id:'ct1',oppId:'op1',leadId:'cli',partners:['diego']});Object.assign(fv.opps.find(o=>o.id==='op1'),{stage:'Ganha',cid:'ct1'});st=await mergeView(st,fv,'felipe',{});
assert.equal(projection(st,'diego').c[0].id,'ct1');
fv=projection(st,'felipe');fv.opps.find(o=>o.id==='op1').partners=[];st=await mergeView(st,fv,'felipe',{});assert.equal(projection(st,'diego').opps.length,0);
console.log('OK: carteiras individuais, oportunidades, serviços do mesmo cliente, contatos, participantes e revogação');
