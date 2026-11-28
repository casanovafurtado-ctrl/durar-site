/* DURAR · Gestão comercial
   Carteira (clientes) → Oportunidades (cada serviço em negociação) → Contratos (parcelas a receber).
   Carregado depois de app.js e antes de crm.js. */

const money=n=>(Number(n||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cents=v=>{let s=String(v??'').trim().replace(/^R\$\s*/i,'').replace(/\s/g,'');if(!s)return 0;if(!/^\d[\d.,]*$/.test(s))throw Error('Informe o valor em reais, como 1.500,00.');let n;if(s.includes(','))n=Number(s.replace(/\./g,'').replace(',','.'));else if(/^\d{1,3}(\.\d{3})+$/.test(s))n=Number(s.replace(/\./g,''));else if(/^\d+\.\d{1,2}$/.test(s))n=Number(s);else n=Number(s.replace(/\./g,''));n=Math.round(n*100);if(!Number.isSafeInteger(n)||n<0)throw Error('Informe o valor em reais, como 1.500,00.');return n};
const amount=v=>v?(v/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'';
const normalize=v=>String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();

/* ---------- Funil ---------- */
const oppStages=['Demanda identificada','Oportunidade qualificada','Escopo em definição','Proposta em decisão'];
const outcomes=['Ganha','Perdida','Adiada'];
const stageTone={'Demanda identificada':0,'Oportunidade qualificada':2,'Escopo em definição':1,'Proposta em decisão':1,'Ganha':3,'Perdida':4,'Adiada':0};
const stageGuide={
 'Demanda identificada':['Registre o empreendimento, o serviço em discussão e o fato que motivou a conversa.','Avança quando o contato confirma a necessidade e aceita um próximo passo com data.'],
 'Oportunidade qualificada':['Descubra quem decide, que informação precisam para decidir e se existe reunião, obra ou entrega que define o prazo.','Avança quando você sabe quem vai avaliar a contratação, em que prazo e com qual objetivo.'],
 'Escopo em definição':['Levante áreas, sistemas, documentos, acessos e entregáveis. Marque conversa técnica ou visita se precisar.','Avança quando há informação para precificar e o cliente entende o que vai receber.'],
 'Proposta em decisão':['Envie a proposta, apresente o escopo e já combine a data do retorno.','Feche quando souber o que falta, seja comparação de propostas, conselho, assembleia, orçamento ou formalização.']
};
const discoveryQuestions=['Qual decisão vocês precisam conseguir tomar depois do nosso trabalho?','Quem, além de você, vai avaliar a proposta?','Já existe uma data de reunião ou de início da obra?','O que vocês vão comparar entre as empresas?'];
const serviceList=['Inspeção predial','Inspeções especializadas','Inspeção de fachada','Inspeção em garantia','Recebimento de obras','Vistoria cautelar','Inspeção de obras paralisadas','Ensaios técnicos','Ensaios de desempenho e durabilidade','Consultoria técnica','Acompanhamento técnico de obras (ATO)','Assistência técnica','Projeto de impermeabilização','Plano de manutenção','Manual do proprietário','Laudo técnico','Parecer técnico','Auditoria pós-obra','Outro serviço'];
const originList=['Indicação','Reativação de cliente','Curso ou palestra','Administradora parceira','Construtora parceira','Site ou WhatsApp','Prospecção ativa','Evento técnico','Outro'];
const lossReasons=['Preço','Escolheu outra empresa','Sem orçamento no momento','Desistiu do serviço','Escopo não atendido','Sem retorno do cliente','Outro'];
const partnerNames={felipe:'Felipe Casa Nova',diego:'Diego Carvalho',luma:'Luma Sampaio'};

const menu={painel:'Painel',carteira:'Carteira',oportunidades:'Oportunidades',contratos:'Contratos',financeiro:'Financeiro',resultados:'Resultados'};
const menuIcons={painel:'painel',carteira:'cadastros',oportunidades:'list',contratos:'contratos',financeiro:'cal',resultados:'relatorios'};
Object.assign(names,menu);
const oldRender=render,oldDetail=contractDetail,oldContractForm=contractForm;
let clientQuery='',clientFilter='',month=day(0).slice(0,7),oppTab='Abertas',oppScope='';

function setupCRM(){data.leads??=[];data.opps??=[];data.installments??=[]}
const pay=()=>data.installments,paid=i=>Number(i.received||0),balance=i=>i.value-paid(i),period=()=>pay().filter(i=>i.due.startsWith(month)),sum=(arr,fn)=>arr.reduce((s,x)=>s+fn(x),0);
const isOpen=o=>oppStages.includes(o.stage);
const oppValue=o=>Number(o.proposed||o.estimate||0);
const mineOpp=o=>(o.portfolio||sessionUser.role)===sessionUser.role;
const clientOf=o=>data.leads.find(l=>l.id===o.leadId)||o.clientContact||{};
const siteOf=o=>o.site||clientOf(o).company||'Cliente';
const firstName=s=>String(s||'').trim().split(/\s+/)[0]||'';
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const partnerIds=c=>Array.isArray(c.partners)?c.partners:String(c.partners||'').split(',').filter(Boolean);
const optional=(t,k,v,type='text')=>field(t,k,v,type,[],true);
function stagePill(s){return pill(s,stageTone[s]??0)}
function partnerTag(o){const ids=partnerIds(o);if(!mineOpp(o))return pill('Parceria de '+firstName(partnerNames[o.portfolio]),2);return ids.length?pill('Com '+ids.map(k=>firstName(partnerNames[k])).join(' e '),2):''}
function whenLabel(d){const t=day(0);if(d<t){const n=daysBetween(d,t);return n===1?'Atrasado há 1 dia':'Atrasado há '+n+' dias'}if(d===t)return 'Hoje';if(d===day(1))return 'Amanhã';return new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'')}
function leadStatus(l){if(data.c.some(c=>c.leadId===l.id))return 'Cliente';if(data.opps.some(o=>o.leadId===l.id&&isOpen(o)))return 'Em negociação';return 'Contato'}
function lastTouch(l){return [l.lastContact,...data.opps.filter(o=>o.leadId===l.id).map(o=>o.lastContact)].filter(Boolean).sort().pop()||''}
const toReactivate=l=>!data.opps.some(o=>o.leadId===l.id&&isOpen(o))&&!(l.next&&l.next>=day(0))&&(!lastTouch(l)||daysBetween(lastTouch(l),day(0))>=90);

function crmCards(items){return '<div class="metrics">'+items.map(([label,val,sub,k,act])=>'<button class="metric" onclick="'+act+'"><span class="row"><span class="iconbox">'+icon(k)+'</span>'+label+'</span><strong class="crm-number">'+esc(val)+'</strong><span class="meta">'+esc(sub)+'</span></button>').join('')+'</div>'}

/* ---------- Tela ---------- */
render=function(){setupCRM();if(!menu[page]){oldRender();return}
 const titles={painel:'Visão geral',carteira:'Carteira de clientes',oportunidades:'Oportunidades',contratos:'Gestão de contratos',financeiro:'Previsão financeira',resultados:'Resultados comerciais'},
  subs={painel:'Com quem falar hoje, propostas em decisão e o que entra no caixa.',carteira:'Seus contatos e clientes. Cada um pode gerar várias oportunidades ao longo dos anos.',oportunidades:'Cada serviço em negociação, da demanda identificada ao desfecho.',contratos:'Serviços contratados, etapas e condições de pagamento.',financeiro:'Parcelas previstas, cobranças emitidas e valores recebidos.',resultados:'De onde vêm as vendas, quanto converte e quem reativar.'};
 $('#nav').innerHTML=Object.entries(menu).map(([k,s])=>'<a class="navbtn '+(page===k?'active':'')+'" href="#'+k+'">'+icon(menuIcons[k])+s+'</a>').join('');
 $('#crumb').innerHTML=icon('home')+' <span>Diretoria</span><span class="crumb-divider">/</span><strong>'+menu[page]+'</strong><time>'+new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric'}).format(new Date())+'</time>';
 const actions=page==='carteira'?btn('Novo contato','leadForm()','plus','primary')+btn('Importar planilha','importForm()','cadastros','dark'):page==='financeiro'?btn('Lançar parcela','paymentForm()','plus','primary'):page==='contratos'?btn('Novo contrato','contractForm()','plus','primary'):btn('Nova oportunidade','oppForm()','plus','primary')+btn('Importar contatos','importForm()','cadastros','dark');
 $('#hero').innerHTML='<img class="blueprint" src="edificio.svg" alt=""><div class="eyebrow"><i></i>GESTÃO COMERCIAL</div><h1>'+titles[page]+'</h1><p>'+subs[page]+'</p><div class="actions">'+actions+'</div>';
 $('#content').innerHTML=page==='painel'?dashboard():page==='carteira'?portfolio():page==='oportunidades'?oppBoard():page==='resultados'?results():page==='contratos'?'<div class="section">'+contracts(false)+'</div>':finance()}

/* ---------- Agenda ---------- */
function agendaEntries(){const out=[];
 for(const l of data.leads)if(l.next)out.push({date:l.next,title:l.company,sub:l.task||'Próximo contato',tag:'Relacionamento',open:"leadForm('"+l.id+"')"});
 for(const o of data.opps){if(isOpen(o)&&o.next)out.push({date:o.next,title:siteOf(o)+' · '+o.service,sub:(o.task||'Retorno combinado')+(o.owner&&o.owner!==sessionUser.role?' · '+firstName(partnerNames[o.owner]):''),tag:o.stage,open:"oppForm('"+o.id+"')"});
  if(o.stage==='Adiada'&&o.resumeOn)out.push({date:o.resumeOn,title:siteOf(o)+' · '+o.service,sub:'Retomar conversa'+(o.resumeNote?' · '+o.resumeNote:''),tag:'Adiada',open:"oppForm('"+o.id+"')"})}
 return out.sort((a,b)=>a.date.localeCompare(b.date))}
function agendaItem(e){const t=day(0),cls=e.date<t?'late':e.date===t?'today':'soon';return '<button class="agenda-item '+cls+'" onclick="'+e.open+'"><span class="agenda-when">'+esc(whenLabel(e.date))+'</span><span class="agenda-main"><b>'+esc(e.title)+'</b><span>'+esc(e.sub)+'</span></span><span class="agenda-stage">'+esc(e.tag)+'</span></button>'}
function group(title,list,cls,render=agendaItem){return list.length?'<div class="agenda-group '+cls+'"><h3>'+title+' <small>'+list.length+'</small></h3>'+list.map(render).join('')+'</div>':''}

function dashboard(){const t=day(0),open=data.opps.filter(isOpen),proposals=open.filter(o=>o.stage==='Proposta em decisão'),all=agendaEntries(),late=all.filter(e=>e.date<t),today=all.filter(e=>e.date===t),soon=all.filter(e=>e.date>t&&e.date<=day(7));
 const week=proposals.filter(o=>o.decisionDate&&o.decisionDate<=day(7)).sort((a,b)=>a.decisionDate.localeCompare(b.decisionDate));
 const noAction=open.filter(o=>!o.next);
 const cards=crmCards([['Oportunidades abertas',open.length,money(sum(open,oppValue))+' em previsão comercial','list',"location.hash='oportunidades'"],['Propostas em decisão',proposals.length,money(sum(proposals,oppValue))+' aguardando decisão','clock',"location.hash='oportunidades'"],['Saldo a receber',money(sum(pay(),balance)),'Parcelas de contratos','cal',"location.hash='financeiro'"],['Recebido',money(sum(pay(),paid)),'Baixas registradas','check',"location.hash='financeiro'"]]);
 const contact='<section class="panel agenda">'+header('Quem preciso contatar hoje','cal',small('Ver carteira',"location.hash='carteira'"))+((group('Atrasados',late,'late')+group('Hoje',today,'today')+group('Próximos 7 dias',soon.slice(0,6),'soon'))||empty('Nenhum retorno marcado. Abra um contato ou uma oportunidade e combine o próximo passo com data.'))+'</section>';
 const decide='<section class="panel agenda">'+header('Propostas com decisão nesta semana','clock')+(week.length?'<div class="agenda-group">'+week.map(o=>'<button class="agenda-item '+(o.decisionDate<t?'late':o.decisionDate===t?'today':'soon')+'" onclick="oppForm(\''+o.id+'\')"><span class="agenda-when">'+esc(o.decisionDate<t?'Decisão vencida':whenLabel(o.decisionDate))+'</span><span class="agenda-main"><b>'+esc(siteOf(o)+' · '+o.service)+'</b><span>'+esc((o.decider?'Decide '+o.decider:'Decisor não identificado')+' · '+money(oppValue(o)))+'</span></span><span class="agenda-stage">'+esc(o.next?'Retorno '+fmt(o.next):'Sem retorno')+'</span></button>').join('')+'</div>':empty('Nenhuma proposta com data de decisão nos próximos 7 dias.'))+'</section>';
 const idle='<section class="panel agenda">'+header('Oportunidades sem próxima ação','alert')+(noAction.length?'<div class="agenda-group missing">'+noAction.slice(0,8).map(o=>'<button class="agenda-item missing" onclick="oppForm(\''+o.id+'\')"><span class="agenda-when">Sem data</span><span class="agenda-main"><b>'+esc(siteOf(o)+' · '+o.service)+'</b><span>'+esc(o.stage)+' · defina o próximo passo</span></span></button>').join('')+'</div>':empty('Todas as oportunidades abertas têm próximo passo marcado.'))+'</section>';
 return cards+'<div class="split"><div class="dashboard-col">'+contact+decide+'</div><div class="dashboard-col">'+idle+funnelPanel(open)+contracts(true)+'</div></div>'}

function funnelPanel(open){const max=Math.max(1,...oppStages.map(s=>open.filter(o=>o.stage===s).length));
 return '<section class="panel pipeline">'+header('Funil comercial','list',small('Abrir quadro',"location.hash='oportunidades'"))+'<div class="pipeline-body">'+oppStages.map((s,i)=>{const list=open.filter(o=>o.stage===s);return '<div class="pipeline-step"><div><span>'+(i+1)+'. '+esc(s)+'</span><b>'+list.length+' · '+money(sum(list,oppValue))+'</b></div><div class="track"><i style="width:'+(100*list.length/max)+'%;--tone:'+['#27839a','#166981','#105270','#103b52'][i]+'"></i></div></div>'}).join('')+'<p class="pipeline-note">Previsão comercial, ainda não é receita. A previsão de recebimento vem das parcelas dos contratos.</p></div></section>'}

/* ---------- Carteira ---------- */
function portfolio(){return '<section class="panel section">'+header('Contatos e clientes','cadastros')+'<div class="crm-tools"><label>Buscar na carteira<input id="q" placeholder="Nome, condomínio, e-mail ou cidade" value="'+esc(clientQuery)+'"></label><label>Situação<select id="clientFilter">'+options([['','Todos'],['Cliente','Clientes com contrato'],['Em negociação','Em negociação'],['Contato','Sem oportunidade aberta'],['reativar','Para reativar (90 dias sem contato)'],['conferir','Conferir e-mail']],clientFilter)+'</select></label></div><div id="leadTable">'+leadRows()+'</div></section>'}
function leadRows(){const q=normalize(clientQuery),ls=data.leads.filter(l=>(!clientFilter||(clientFilter==='reativar'?toReactivate(l):clientFilter==='conferir'?l.checkEmail:leadStatus(l)===clientFilter))&&normalize([l.company,l.person,l.city,l.email,l.phone].join(' ')).includes(q));
 return table(['Cliente / contato','Situação','Próximo contato','Oportunidades'],ls.map(l=>{const os=data.opps.filter(o=>o.leadId===l.id),open=os.filter(isOpen),st=leadStatus(l),lt=lastTouch(l);
  return '<tr><td>'+link(l.company,"leadForm('"+l.id+"')")+(l.checkEmail?' '+pill('Conferir e-mail',1):'')+'<div class="meta">'+esc([l.person,l.phone||l.email].filter(Boolean).join(' · '))+(lt?' · último contato '+esc(fmt(lt)):'')+'</div></td><td>'+pill(st,st==='Cliente'?3:st==='Em negociação'?1:0)+(toReactivate(l)?' '+pill('Reativar',2):'')+'</td><td>'+(l.next?fmt(l.next)+(l.next<day(0)?' '+pill('Atrasado',4):''):'—')+'</td><td>'+(os.length?open.length+' aberta'+(open.length===1?'':'s')+(open.length?' · '+money(sum(open,oppValue)):'')+'<div class="meta">'+os.length+' no total</div>':'—')+'</td></tr>'}))}
document.addEventListener('input',e=>{if(e.target.id==='q'){clientQuery=e.target.value;$('#leadTable').innerHTML=leadRows()}});
document.addEventListener('change',e=>{if(e.target.id==='clientFilter'){clientFilter=e.target.value;$('#leadTable').innerHTML=leadRows()}if(e.target.id==='oppScope'){oppScope=e.target.value;render()}if(e.target.id==='period'&&e.target.value){month=e.target.value;render()}});

function oppList(list){return list.length?'<div class="opp-mini">'+list.map(o=>'<button class="opp-chip" type="button" onclick="oppForm(\''+o.id+'\')"><b>'+esc(o.service)+'</b><span>'+esc(o.stage)+(oppValue(o)?' · '+money(oppValue(o)):'')+'</span></button>').join('')+'</div>':'<p class="meta">Nenhuma oportunidade ainda. Quando surgir uma demanda concreta, abra uma oportunidade para esse serviço.</p>'}
function leadForm(id=''){let l=data.leads.find(x=>x.id===id)||{};
 const followup=id?'<div class="followup wide"><b>'+(l.next?'Próximo contato combinado · '+esc(whenLabel(l.next))+' ('+fmt(l.next)+')':'Nenhum contato marcado')+'</b><p>'+esc(l.task||'Defina abaixo o próximo contato de relacionamento.')+'</p></div>'+optional('Resultado do contato de hoje','result','','area'):'';
 const body=followup+field('Condomínio, empresa ou cliente','company',l.company)+optional('Pessoa de contato','person',l.person)+optional('Telefone / WhatsApp','phone',l.phone)+optional('E-mail','email',l.email,'email')+optional('Cidade','city',l.city)+field('Como conheceu a DURAR','origin',l.origin||'','select',[['','Não informado'],...originList.map(x=>[x,x]),...(l.origin&&!originList.includes(l.origin)?[[l.origin,l.origin]]:[])],true)+optional('Próximo contato (relacionamento)','task',l.task)+optional('Data do próximo contato','next',l.next,'date')+optional('Observações do contato','note',l.note,'area');
 const extra=id?'<div class="detail"><b>Oportunidades deste cliente</b>'+oppList(data.opps.filter(o=>o.leadId===id))+'<div class="row-actions">'+small('Nova oportunidade',"oppForm('','"+id+"');return false",'plus')+small('Mensagem pronta',"messageForm('lead','"+id+"');return false")+data.c.filter(c=>c.leadId===id).map(c=>small('Contrato '+esc(c.code),"contractDetail('"+c.id+"');return false")).join('')+'</div></div>'+historyBlock(l):'';
 form(id?'Ficha do cliente':'Novo contato',body,async v=>{const result=String(v.result||'').trim();delete v.result;let o={...l,...v,id:id||uid()};delete o.checkEmail;if(result)o.lastContact=day(0);hist(o,result?'Contato registrado · '+result+(o.task?' · Próximo contato: '+o.task+(o.next?' em '+fmt(o.next):''):''):id?'Ficha atualizada':'Contato cadastrado');if(id)data.leads[data.leads.indexOf(l)]=o;else data.leads.unshift(o);await finish()},'Salvar ficha',extra)}

/* ---------- Oportunidades ---------- */
function scopeField(c,legend='Sócios participantes'){const owner=c.portfolio||sessionUser.role,selected=partnerIds(c);
 return '<fieldset class="wide service-partners"><legend>'+legend+'</legend>'+Object.entries(partnerNames).filter(([key])=>key!==owner).map(([key,name])=>'<label><input type="checkbox" data-partner="'+key+'" '+(selected.includes(key)?'checked ':'')+(owner!==sessionUser.role?'disabled':'')+'>'+name+'</label>').join('')+'<small>O sócio marcado vê esta oportunidade e o contato do cliente. O restante da sua carteira continua privado.</small></fieldset>'}
function guideBox(stage){const g=stageGuide[stage];if(!g)return '';return '<b>'+esc(stage)+'</b><p>'+esc(g[0])+'</p><p class="guide-next">'+esc(g[1])+'</p>'+(['Oportunidade qualificada','Escopo em definição'].includes(stage)?'<details class="guide-q"><summary>Perguntas para antes da proposta</summary><ol>'+discoveryQuestions.map(q=>'<li>'+esc(q)+'</li>').join('')+'</ol></details>':'')}
function oppForm(id='',leadId=''){let o=data.opps.find(x=>x.id===id)||{},owner=!id||mineOpp(o);
 const lead=data.leads.find(l=>l.id===(o.leadId||leadId)),contact=id?clientOf(o):lead||{};
 const people=[o.portfolio||sessionUser.role,...partnerIds(o)].filter((v,i,a)=>a.indexOf(v)===i);
 const stageOpts=[...oppStages,'Perdida','Adiada',...(o.stage==='Ganha'?['Ganha']:[])];
 const top=id?'<div class="followup wide"><b>'+esc(siteOf(o))+' · '+esc(o.service)+'</b><p>'+esc([contact.person,contact.phone,contact.email].filter(Boolean).join(' · ')||'Sem contato registrado')+'</p>'+(o.next&&isOpen(o)?'<p class="followup-next">Retorno combinado · '+esc(whenLabel(o.next))+' · '+esc(o.task||'')+'</p>':'')+(!owner?'<p class="meta">Oportunidade de '+esc(partnerNames[o.portfolio])+' em parceria com você.</p>':'')+'</div>'+optional('Resultado do contato de hoje','result','','area'):'';
 const body=top+'<div class="guide wide" id="stageGuide"></div>'
  +(!id&&!leadId?field('Cliente da sua carteira','leadId','','select',[['','Selecione o cliente'],...data.leads.map(l=>[l.id,l.company+(l.person?' · '+l.person:'')])]):'')
  +field('Serviço','service',o.service||'','select',[['','Selecione o serviço'],...serviceList.map(x=>[x,x]),...(o.service&&!serviceList.includes(o.service)?[[o.service,o.service]]:[])])
  +field('Empreendimento','site',o.site||contact.company||'')
  +field('Etapa','stage',o.stage||oppStages[0],'select',stageOpts)
  +optional('Próxima ação combinada','task',o.task)+optional('Data do retorno','next',o.next,'date')
  +field('Responsável pela próxima ação','owner',o.owner||sessionUser.role,'select',people.map(k=>[k,partnerNames[k]]))
  +'<p class="return-hint wide" id="returnHint" hidden></p>'
  +'<div class="wide outcome" id="lostBox" hidden>'+field('Motivo da perda','lossReason',o.lossReason||'','select',[['','Selecione o motivo'],...lossReasons.map(x=>[x,x])],true)+optional('Detalhe do motivo','lossNote',o.lossNote)+'</div>'
  +'<div class="wide outcome" id="laterBox" hidden>'+optional('Retomar em','resumeOn',o.resumeOn,'date')+optional('O que precisa acontecer para retomar','resumeNote',o.resumeNote)+'</div>'
  +field('Origem da oportunidade','origin',o.origin||lead?.origin||'','select',[['','Não informada'],...originList.map(x=>[x,x])],true)
  +optional('Motivo da contratação (o que aconteceu)','reason',o.reason,'area')
  +optional('Decisão que o cliente precisa tomar','decision',o.decision)
  +optional('Contato principal','mainContact',o.mainContact||contact.person||'')+optional('Quem decide','decider',o.decider)+optional('Data da decisão (reunião, conselho, assembleia)','decisionDate',o.decisionDate,'date')
  +optional('Valor estimado (R$)','estimate',amount(o.estimate))+optional('Valor proposto (R$)','proposed',amount(o.proposed))
  +(owner?scopeField(o,'Sócios participantes desta oportunidade'):'');
 const extra=id?'<div class="detail"><div class="row-actions">'+small('Mensagem pronta',"messageForm('opp','"+id+"');return false")+(owner&&isOpen(o)?small('Ganhou · gerar contrato',"winOpp('"+id+"');return false",'check'):'')+(o.cid?small('Ver contrato',"contractDetail('"+o.cid+"');return false"):'')+'</div></div>'+historyBlock(o):'';
 form(id?'Oportunidade':'Nova oportunidade',body,async v=>{
  const result=String(v.result||'').trim();delete v.result;
  if(!id&&!leadId&&!v.leadId)throw Error('Selecione o cliente da carteira.');
  if(v.stage==='Perdida'&&!v.lossReason)throw Error('Informe o motivo da perda.');
  if(v.stage==='Adiada'&&!v.resumeOn)throw Error('Informe quando retomar a conversa.');
  const partners=owner?[...$('#form').querySelectorAll('[data-partner]:checked')].map(x=>x.dataset.partner):partnerIds(o);
  let n={...o,...v,id:id||uid(),leadId:o.leadId||leadId||v.leadId,estimate:cents(v.estimate),proposed:cents(v.proposed),partners};
  if(!owner)n.partners=o.partners;
  if(n.stage!=='Perdida'){delete n.lossReason;delete n.lossNote}
  if(n.stage!=='Adiada'){delete n.resumeOn;delete n.resumeNote}
  const idx=oppStages.indexOf(n.stage);n.reached=Math.max(Number(o.reached??-1),idx);
  n.createdAt=o.createdAt||day(0);if(n.stage!==o.stage){n.stageSince=day(0);if(outcomes.includes(n.stage))n.closedAt=day(0)}
  if(result)n.lastContact=day(0);
  hist(n,result?'Contato registrado · '+result+(n.task?' · Próximo passo: '+n.task+(n.next?' em '+fmt(n.next):''):''):!id?'Oportunidade aberta · '+n.service:n.stage!==o.stage?'Etapa · '+n.stage+(n.stage==='Perdida'?' · '+n.lossReason:n.stage==='Adiada'?' · retomar em '+fmt(n.resumeOn):''):'Oportunidade atualizada');
  if(id)data.opps[data.opps.indexOf(o)]=n;else data.opps.unshift(n);await finish()},id?'Salvar':'Abrir oportunidade',extra);
 const f=$('#form'),sync=()=>{const st=f.elements.stage.value;$('#stageGuide').innerHTML=guideBox(st);$('#stageGuide').hidden=!stageGuide[st];$('#lostBox').hidden=st!=='Perdida';$('#laterBox').hidden=st!=='Adiada';
  const miss=[];if(st==='Proposta em decisão'){if(!f.elements.decider.value)miss.push('quem decide');if(!f.elements.decisionDate.value)miss.push('a data da decisão');if(!f.elements.next.value)miss.push('o retorno combinado')}else if(oppStages.includes(st)&&!f.elements.next.value)miss.push('a data do retorno');
  $('#returnHint').hidden=!miss.length;$('#returnHint').textContent=miss.length?(st==='Proposta em decisão'?'Toda proposta da DURAR sai com decisor, data de decisão e retorno combinado. Falta '+miss.join(', ')+'.':'Agendar retorno. Oportunidade sem próximo passo esfria.'):''};
 for(const k of ['stage','next','decider','decisionDate'])f.elements[k].addEventListener('input',sync);f.elements.stage.addEventListener('change',sync);sync()}

function winOpp(id){const o=data.opps.find(x=>x.id===id),lead=data.leads.find(l=>l.id===o.leadId);contractForm('',lead,o)}

function oppCard(o){const t=day(0);return '<button class="opp-card" onclick="oppForm(\''+o.id+'\')"><b>'+esc(siteOf(o))+'</b><span class="opp-service">'+esc(o.service)+'</span><span class="opp-foot"><span>'+(oppValue(o)?money(oppValue(o)):'Sem valor')+'</span>'+(o.next?'<span class="opp-date '+(o.next<t?'late':o.next===t?'today':'')+'">'+esc(whenLabel(o.next))+'</span>':'<span class="opp-date missing">Sem retorno</span>')+'</span>'+(partnerTag(o)?'<span class="opp-tags">'+partnerTag(o)+'</span>':'')+'</button>'}
function oppBoard(){const scoped=data.opps.filter(o=>!oppScope||(oppScope==='minhas'?mineOpp(o):oppScope==='parceria'?(partnerIds(o).length||!mineOpp(o)):true));
 const tabs=['Abertas','Ganha','Perdida','Adiada'],labels={Abertas:'Em andamento',Ganha:'Ganhas',Perdida:'Perdidas',Adiada:'Adiadas'};
 const head='<div class="opp-head"><div class="tabs" role="tablist">'+tabs.map(t=>'<button class="'+(oppTab===t?'sel':'')+'" onclick="oppTab=\''+t+'\';render()">'+labels[t]+' <small>'+scoped.filter(o=>t==='Abertas'?isOpen(o):o.stage===t).length+'</small></button>').join('')+'</div><label class="opp-scope">Mostrar<select id="oppScope">'+options([['','Todas que vejo'],['minhas','Só minhas'],['parceria','Em parceria']],oppScope)+'</select></label></div>';
 if(oppTab==='Abertas')return '<section class="section">'+head+'<div class="board">'+oppStages.map((s,i)=>{const list=scoped.filter(o=>o.stage===s).sort((a,b)=>(a.next||'9').localeCompare(b.next||'9'));return '<div class="board-col"><div class="board-title"><span>'+(i+1)+'. '+esc(s)+'</span><small>'+list.length+' · '+money(sum(list,oppValue))+'</small></div>'+(list.map(oppCard).join('')||'<p class="board-empty">Nenhuma oportunidade nesta etapa.</p>')+'</div>'}).join('')+'</div></section>';
 const list=scoped.filter(o=>o.stage===oppTab);
 return '<section class="section">'+head+'<section class="panel">'+table(['Oportunidade','Valor',oppTab==='Perdida'?'Motivo':oppTab==='Adiada'?'Retomar em':'Contrato','Desfecho'],list.map(o=>'<tr><td>'+link(siteOf(o)+' · '+o.service,"oppForm('"+o.id+"')")+'<div class="meta">'+esc(o.origin||'Origem não informada')+'</div></td><td>'+money(oppValue(o))+'</td><td>'+(oppTab==='Perdida'?esc(o.lossReason||'—'):oppTab==='Adiada'?(o.resumeOn?fmt(o.resumeOn):'—'):(o.cid&&getC(o.cid)?link(getC(o.cid).code,"contractDetail('"+o.cid+"')"):'—'))+'</td><td>'+(o.closedAt?fmt(o.closedAt):'—')+'</td></tr>'))+'</section></section>'}

/* ---------- Resultados ---------- */
function results(){const all=data.opps,won=all.filter(o=>o.stage==='Ganha'),lost=all.filter(o=>o.stage==='Perdida'),open=all.filter(isOpen),decided=won.length+lost.length;
 const rate=decided?Math.round(100*won.length/decided)+'%':'—',ticket=won.length?money(sum(won,oppValue)/won.length):'—',cycle=won.filter(o=>o.createdAt&&o.closedAt),days=cycle.length?Math.round(sum(cycle,o=>daysBetween(o.createdAt,o.closedAt))/cycle.length)+' dias':'—';
 const cards=crmCards([['Taxa de ganho',rate,decided+' oportunidades decididas','check',"oppTab='Ganha';location.hash='oportunidades'"],['Ticket médio',ticket,'Valor das oportunidades ganhas','cal',"oppTab='Ganha';location.hash='oportunidades'"],['Ciclo de venda',days,'Da abertura ao fechamento','clock',"location.hash='oportunidades'"],['Previsão comercial',money(sum(open,oppValue)),open.length+' oportunidades abertas','list',"oppTab='Abertas';location.hash='oportunidades'"]]);
 const reach=oppStages.map((s,i)=>all.filter(o=>Number(o.reached??oppStages.indexOf(o.stage))>=i).length);
 const conv='<section class="panel pipeline">'+header('Conversão por etapa','list')+'<div class="pipeline-body">'+oppStages.map((s,i)=>'<div class="pipeline-step"><div><span>'+(i+1)+'. '+esc(s)+'</span><b>'+reach[i]+(i&&reach[i-1]?' · '+Math.round(100*reach[i]/reach[i-1])+'% da etapa anterior':'')+'</b></div><div class="track"><i style="width:'+(reach[0]?100*reach[i]/reach[0]:0)+'%;--tone:'+['#27839a','#166981','#105270','#103b52'][i]+'"></i></div></div>').join('')+'<div class="pipeline-step"><div><span>Ganhas</span><b>'+won.length+(reach[3]?' · '+Math.round(100*won.length/reach[3])+'% das propostas':'')+'</b></div><div class="track"><i style="width:'+(reach[0]?100*won.length/reach[0]:0)+'%;--tone:#467440"></i></div></div><p class="pipeline-note">'+(decided<20?'Com poucos desfechos os percentuais ainda oscilam. Ficam confiáveis a partir de uns 20 fechamentos.':'Percentuais calculados com o histórico real da DURAR.')+'</p></div></section>';
 const by=(key,list)=>{const m=new Map();for(const o of list){const k=o[key]||'Não informado';if(!m.has(k))m.set(k,[]);m.get(k).push(o)}return [...m.entries()].sort((a,b)=>b[1].length-a[1].length)};
 const origin='<section class="panel">'+header('De onde vêm as vendas','cadastros')+table(['Origem','Oportunidades','Ganhas','Taxa','Valor ganho'],by('origin',all).map(([k,l])=>{const w=l.filter(o=>o.stage==='Ganha'),d=w.length+l.filter(o=>o.stage==='Perdida').length;return '<tr><td>'+esc(k)+'</td><td>'+l.length+'</td><td>'+w.length+'</td><td>'+(d?Math.round(100*w.length/d)+'%':'—')+'</td><td>'+money(sum(w,oppValue))+'</td></tr>'}))+'</section>';
 const service='<section class="panel">'+header('Demanda por serviço','contratos')+table(['Serviço','Oportunidades','Em aberto','Ganhas'],by('service',all).map(([k,l])=>{const op=l.filter(isOpen);return '<tr><td>'+esc(k)+'</td><td>'+l.length+'</td><td>'+op.length+(op.length?' · '+money(sum(op,oppValue)):'')+'</td><td>'+l.filter(o=>o.stage==='Ganha').length+'</td></tr>'}))+'</section>';
 const losses='<section class="panel">'+header('Por que perdemos','alert')+(lost.length?'<div class="pipeline-body">'+by('lossReason',lost).map(([k,l])=>'<div class="pipeline-step"><div><span>'+esc(k)+'</span><b>'+l.length+'</b></div><div class="track"><i style="width:'+(100*l.length/lost.length)+'%;--tone:#aa473d"></i></div></div>').join('')+'</div>':empty('Nenhuma oportunidade perdida registrada.'))+'</section>';
 const re=data.leads.filter(toReactivate),contacted=data.leads.filter(l=>lastTouch(l)&&daysBetween(lastTouch(l),day(0))<=30).length;
 const prospect='<section class="panel agenda">'+header('Prospecção · quem reativar','cal',small('Ver carteira',"clientFilter='reativar';location.hash='carteira'"))+'<div class="cashline"><span>Contatos na carteira<b>'+data.leads.length+'</b></span><span>Falou nos últimos 30 dias<b>'+contacted+'</b></span><span>Para reativar<b>'+re.length+'</b></span></div>'+(re.length?'<div class="agenda-group"><h3>Próximo lote de 20 <small>'+Math.min(20,re.length)+'</small></h3>'+re.slice(0,20).map(l=>'<div class="agenda-item soon react"><span class="agenda-main"><b>'+esc(l.company)+'</b><span>'+esc([l.person,l.origin].filter(Boolean).join(' · ')||'Sem detalhes')+(lastTouch(l)?' · último contato '+esc(fmt(lastTouch(l))):' · nunca contatado')+'</span></span>'+small('Mensagem',"messageForm('lead','"+l.id+"','reativacao')")+small('Ficha',"leadForm('"+l.id+"')")+'</div>').join('')+'</div>':empty('Todos os contatos tiveram conversa recente ou têm oportunidade aberta.'))+'</section>';
 return cards+'<div class="split"><div class="dashboard-col">'+prospect+origin+'</div><div class="dashboard-col">'+conv+losses+service+'</div></div>'}

/* ---------- Mensagens prontas ---------- */
const templates=[
 {key:'reativacao',title:'Reativar contato',text:'Fala, {nome}, tudo bom? Aqui é {eu}, da DURAR. A gente se conheceu {onde}. Como andam as coisas por aí? Vocês têm alguma obra ou contratação técnica prevista para os próximos meses? Se tiver, queria entender em que pé está e ver se consigo contribuir.'},
 {key:'escopo',title:'Pergunta de escopo',text:'{nome}, vocês já têm um escopo definido para todas as empresas cotarem a mesma coisa, ou cada uma está propondo uma solução diferente?'},
 {key:'qualificar',title:'Antes da proposta',text:'{nome}, para eu montar uma proposta que realmente ajude vocês, me conta três coisas. Qual decisão vocês precisam tomar depois do nosso trabalho? Quem, além de você, vai avaliar a proposta? E já existe data de reunião ou de início da obra?'},
 {key:'proposta',title:'Envio da proposta',text:'{nome}, segue a proposta de {servico} para o {empreendimento}. Podemos reservar quinze minutos em {retorno} para eu te mostrar o que está incluído e você me dizer se atende ao que o conselho pediu?'},
 {key:'decisao',title:'Retorno da decisão',text:'Oi, {nome}, tudo bem? Passando para saber como foi a conversa sobre a proposta de {servico} do {empreendimento}. Ficou alguma dúvida que eu possa esclarecer antes da decisão?'},
 {key:'retomada',title:'Retomar conversa adiada',text:'Oi, {nome}, tudo bem? Combinamos de retomar a conversa sobre {servico} no {empreendimento} por agora. Ainda faz sentido para vocês? Se algo mudou, eu atualizo a proposta.'},
 {key:'indicacao',title:'Pedir indicação',text:'{nome}, obrigado pela confiança no trabalho da DURAR. Se você conhecer outro síndico ou gestor passando por uma decisão parecida, fico feliz em conversar com ele. Pode me apresentar?'},
 {key:'parceria',title:'Administradora ou construtora',text:'Olá, {nome}, tudo bem? Aqui é {eu}, da DURAR Consultoria e Engenharia. Atendemos condomínios e construtoras com inspeção predial, fachadas, ensaios e laudos técnicos. Queria entender a carteira e o calendário de obras e assembleias de vocês para ver onde podemos apoiar. Teria vinte minutos nesta semana?'}
];
function suggestTemplate(kind,o){if(kind==='lead')return 'reativacao';return {'Demanda identificada':'qualificar','Oportunidade qualificada':'qualificar','Escopo em definição':'escopo','Proposta em decisão':o.decisionDate&&o.decisionDate<=day(0)?'decisao':'proposta','Adiada':'retomada','Ganha':'indicacao','Perdida':'reativacao'}[o.stage]||'reativacao'}
function fillTemplate(key,kind,rec){const c=kind==='lead'?rec:clientOf(rec),t=templates.find(x=>x.key===key);
 const vars={nome:firstName(kind==='opp'&&rec.mainContact?rec.mainContact:c.person)||'[nome]',eu:firstName(sessionUser.name),onde:'[no curso ou no empreendimento]',servico:kind==='opp'?(rec.service||'').toLowerCase():'[serviço]',empreendimento:kind==='opp'?siteOf(rec):c.company||'[empreendimento]',retorno:kind==='opp'&&rec.next?new Date(rec.next+'T12:00').toLocaleDateString('pt-BR',{weekday:'long'}):'[dia]'};
 return t.text.replace(/\{(\w+)\}/g,(_,k)=>vars[k]??'')}
function waLink(phone,text){let d=String(phone||'').replace(/\D/g,'');if(!d)return '';if(!d.startsWith('55')||d.length<=11)d='55'+d;return 'https://wa.me/'+d+'?text='+encodeURIComponent(text)}
function messageForm(kind,id,key=''){const rec=kind==='lead'?data.leads.find(l=>l.id===id):data.opps.find(o=>o.id===id),c=kind==='lead'?rec:clientOf(rec);key||=suggestTemplate(kind,rec);
 modal('Mensagem pronta','<div class="msg"><label>Modelo<select id="msgKey">'+options(templates.map(t=>[t.key,t.title]),key)+'</select></label><label>Texto (edite à vontade antes de enviar)<textarea id="msgText" rows="7">'+esc(fillTemplate(key,kind,rec))+'</textarea></label><p class="meta">Para '+esc([c.person||c.company,c.phone,c.email].filter(Boolean).join(' · ')||'contato sem telefone ou e-mail')+'. Trechos entre colchetes precisam ser completados.</p><div class="actions msg-actions">'+(c.phone?'<button class="btn primary" id="msgWa">Abrir no WhatsApp</button>':'')+(c.email?'<button class="btn" id="msgMail">Enviar por e-mail</button>':'')+'<button class="btn" id="msgCopy">Copiar texto</button></div><p id="msgStatus" role="status"></p></div>');
 $('#msgKey').onchange=e=>{$('#msgText').value=fillTemplate(e.target.value,kind,rec)};
 const log=async how=>{const t=templates.find(x=>x.key===$('#msgKey').value);hist(rec,'Mensagem · '+t.title+' · '+how);rec.lastContact=day(0);try{await persist()}catch(err){$('#msgStatus').textContent='Mensagem pronta, mas o registro no histórico falhou. '+err.message;return}$('#msgStatus').textContent='Registrado no histórico.'};
 if($('#msgWa'))$('#msgWa').onclick=()=>{window.open(waLink(c.phone,$('#msgText').value),'_blank','noopener');log('WhatsApp')};
 if($('#msgMail'))$('#msgMail').onclick=()=>{location.href='mailto:'+encodeURIComponent(c.email)+'?subject='+encodeURIComponent('DURAR · '+(kind==='opp'?rec.service:'contato'))+'&body='+encodeURIComponent($('#msgText').value);log('e-mail')};
 $('#msgCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#msgText').value)}catch{$('#msgText').select();document.execCommand('copy')}log('copiada')}}
