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
