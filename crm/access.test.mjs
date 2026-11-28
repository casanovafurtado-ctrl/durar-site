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
assert.equal(projection(saved,'diego').c.length,0);assert.equal(allFiles(projection(saved,'diego')).size,0);assert.deepEqual(projection(saved,'luma').c.map(c=>c.id),['joint']);assert.equal(projection(saved,'luma').leads.length,0);console.log('OK: carteiras individuais, serviços do mesmo cliente, contatos, participantes e revogação');
