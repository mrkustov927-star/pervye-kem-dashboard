'use strict';
if(new URLSearchParams(location.search).get('embed')==='1')document.documentElement.classList.add('embedded');
const endpoints=['https://geiuieajngqmyrrlicwj.supabase.co/functions/v1/kpo-public-monitor','https://geiuieajngqmyrrlicwj.functions.supabase.co/kpo-public-monitor'];
const names={pl:'Первая лига',lv:'Лига возможностей',lo:'Лига открытий'};
const labels={draft:'Черновик',done:'Проведено',review:'На проверке',revise:'На доработку',verified:'Проверено',submitted:'Сдано'};
const symbols={draft:'○',done:'●',review:'◐',revise:'!',verified:'✓',submitted:'↑'};
const order=['verified','submitted','done','review','revise','draft'];
const $=id=>document.getElementById(id);
let snapshot=null,catalog=[],busy=false,receivedAt=null;
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(cls)node.className=cls;return node}
function cell(row,text,tag='td'){const n=el(tag,text);row.append(n);return n}
function num(v){return Number.isInteger(v)&&v>=0?v:0}
function total(c){return order.reduce((a,s)=>a+num(c?.[s]),0)}
function verified(c){return num(c?.verified)}
const groups=[
 ['work','Над чем работать'],
 ['ready','Объём журнала набран, проверьте отчёт'],
 ['submitted','Сдано, зачёт не подтверждён'],
 ['credited','Засчитано специалистом'],
 ['empty','Нет сведений'],
];
const matches=(filter,group)=>!filter||(filter==='unfinished'?group!=='credited':filter===group);
const sum=(arr,get)=>arr.reduce((a,v)=>a+get(v),0);
function statusLine(c){const line=el('div',undefined,'status-line');for(const s of order){const n=num(c?.[s]);if(n){const p=el('span',symbols[s]+' '+n,'pill mini '+s);p.title=labels[s]+': '+n;p.setAttribute('aria-label',p.title);line.append(p)}}return line}
function statusText(c){return order.filter(s=>num(c?.[s])).map(s=>labels[s]+': '+c[s]).join('; ')||'Нет сведений'}
function taskList(l){return catalog.filter(x=>l==='pl'?(x.league==='lv'&&x.number<15)||x.league==='pl':x.league===l).sort((a,b)=>a.number-b.number)}
function taskTitle(l,n){return taskList(l).find(t=>t.number===n)?.title||'Задание № '+n}
function header(table,columns){table.replaceChildren();const h=table.createTHead().insertRow();columns.forEach(c=>{const th=cell(h,c,'th');th.scope='col'});return table.createTBody()}
function teamLabel(row,t){const th=cell(row,undefined,'th');th.scope='row';th.append(el('strong',t.name),el('span',names[t.league],'league '+t.league))}
function populateTeams(){const s=$('team'),old=s.value;s.replaceChildren(new Option('Все первички',''));for(const t of snapshot.teams.filter(t=>!$('league').value||t.league===$('league').value)){s.append(new Option(t.name,t.name))}if([...s.options].some(o=>o.value===old))s.value=old}
function current(){return snapshot.teams.filter(t=>(!$('league').value||t.league===$('league').value)&&(!$('team').value||t.name===$('team').value))}
const categoryNames={calendar:'Календарь Первых',ded:'Дни единых действий',own:'Собственные мероприятия'};
let focusedTask=null;
function journalCategory(t,key){
 const value=t.journal?.[key],limit=num(value?.limit),counts=value?.counts||{};
 // The API's legacy "verified" total also includes "submitted". Count the explicit statuses instead.
 return {limit,counts,checked:Math.min(limit,verified(counts)),submitted:num(counts.submitted)};
}
function journalProgress(t){
 const entries=Object.keys(categoryNames).map(key=>({key,...journalCategory(t,key)}));
 return {entries,checked:sum(entries,v=>v.checked),limit:sum(entries,v=>v.limit),
  complete:entries.every(v=>v.limit>0&&v.checked>=v.limit)};
}
function taskState(t,k){
 const c=k.counts||{},count=total(c);
 if(k.number===2){
  const p=journalProgress(t), missing=p.entries.filter(v=>v.limit>v.checked);
  if(p.complete)return {group:'ready',tone:'ready',label:'Объём набран, отчёт ещё нужно проверить',action:'Проверьте ссылки, число участников, вовлечённость и результаты по критериям. Набранный объём не означает зачёт всего задания.'};
  const steps=missing.map(v=>categoryNames[v.key]+': ещё '+(v.limit-v.checked)).join(' · ');
  return {group:count||p.checked?'work':'empty',tone:num(c.revise)?'revise':num(c.review)?'review':num(c.submitted)?'submitted':count||p.checked?'done':'empty',label:'Проверено мероприятий: '+p.checked+' из '+p.limit,
   action:steps?'До требуемого объёма — '+steps+'. Сданные, но ещё не проверенные записи в этот объём не входят.':'Проверьте состав и ссылки отчёта по критериям задания.'};
 }
 if(verified(c))return {group:'credited',tone:'verified',label:'Засчитано специалистом',action:num(c.revise)?'Есть зачтённый материал и отдельные записи на доработку. Уточните у специалиста, что нужно исправить.':'Сохраните подтверждения. Если ещё не отправили отчёт в официальном кабинете конкурса, сделайте это.'};
 if(num(c.revise))return {group:'work',tone:'revise',label:'На доработку',action:'Уточните замечания у муниципального специалиста, исправьте отчёт и снова передайте его на проверку.'};
 if(num(c.submitted))return {group:'submitted',tone:'submitted',label:'Сдано, зачёт не подтверждён',action:'Убедитесь, что отчёт принят на проверку. Дождитесь подтверждения зачёта от специалиста.'};
 if(num(c.review))return {group:'work',tone:'review',label:'На проверке',action:'Сверьте отчёт с критериями и подготовьте недостающие подтверждения. Дождитесь решения муниципального специалиста.'};
 if(num(c.done))return {group:'work',tone:'done',label:'Проведено, ещё не засчитано',action:'Подготовьте итоговую публикацию и обязательные отчётные материалы, затем передайте их на проверку.'};
 if(num(c.draft))return {group:'work',tone:'draft',label:'Запланировано / черновик',action:'Выберите вариант, выполните задание и подготовьте подтверждения.'};
 return {group:'empty',tone:'empty',label:'Нет сведений',action:'Если задание уже выполнено, передайте отчёт специалисту. Если нет, выберите вариант и начните подготовку.'};
}
function requirements(t,k){const info=taskList(t.league).find(v=>v.number===k.number), details=el('details',undefined,'work-requirements');details.append(el('summary','Условия и материалы'));
 if(info){for(const v of info.variants||[]){const box=el('div',undefined,'variant-summary');box.append(el('strong',v.title));if(v.specific)box.append(el('p',v.specific));if(v.reports?.length){const ul=el('ul');for(const report of v.reports)ul.append(el('li',report.label));box.append(ul)}details.append(box)}}
 const a=el('a','Открыть задание и критерии ↗','work-link');a.href='../guide/?league='+encodeURIComponent(t.league)+'&task='+k.number+'#assignments';a.target='_blank';a.rel='noopener noreferrer';details.append(a);return details;
}
function journalCard(t,key){
 const v=journalCategory(t,key),left=Math.max(0,v.limit-v.checked),block=el('div',undefined,'journal-card category-'+key);
 block.append(el('span',categoryNames[key]),el('strong',v.checked+' / '+v.limit),
  el('small',left?'Ещё нужно проверить: '+left:'Объём набран'));
 if(v.submitted)block.append(el('small','Сдано без подтверждения: '+v.submitted));
 const bar=el('div',undefined,'progress'),fill=el('div');bar.setAttribute('aria-hidden','true');fill.style.width=(100*v.checked/Math.max(1,v.limit))+'%';bar.append(fill);
 block.append(bar,statusLine(v.counts));return block;
}
function journalCards(t){const wrap=el('div',undefined,'mobile-journal');for(const key of Object.keys(categoryNames))wrap.append(journalCard(t,key));return wrap}
function renderMobile(teams){
 const host=$('teamCards'),previous=new Set([...host.querySelectorAll('details.team-card[open]')].map(d=>d.dataset.team)),openRequirements=new Set([...host.querySelectorAll('.work-requirements[open], .missing-group[open]')].map(d=>d.dataset.key||d.parentElement.dataset.key));host.replaceChildren();
 const filter=$('workFilter').value;
 let shown=0,shownTeams=0;
 for(const t of teams){
  const items=t.tasks.map(k=>({k,state:taskState(t,k)})),counts=Object.fromEntries(groups.map(([g])=>[g,items.filter(x=>x.state.group===g).length]));
  const shownHere=items.filter(x=>matches(filter,x.state.group)).length;
  if(!shownHere)continue;
  shown+=shownHere;shownTeams++;
  const card=el('details',undefined,'team-card');card.dataset.team=t.name;card.open=previous.has(t.name)||teams.length===1||Boolean(focusedTask?.team===t.name);
  const summaryTone=counts.work?'review':counts.ready?'ready':counts.submitted?'submitted':counts.credited?'verified':'empty';
  const summary=el('summary',undefined,'team-summary '+summaryTone);
  const title=el('div',undefined,'team-title');title.append(el('strong',t.name),el('span',names[t.league],'league '+t.league));
  const meta=el('div',undefined,'team-meta');meta.append(el('strong','Засчитано: '+counts.credited+' из '+t.tasks.length));const pills=el('div',undefined,'status-line');
  for(const [g,s,label] of [['work','review','В работе'],['ready','ready','Журнал на проверку'],['submitted','submitted','Сдано'],['empty','empty','Нет сведений']]){
   if(counts[g])pills.append(el('span',label+': '+counts[g],'pill '+s));
  }
  meta.append(pills);summary.append(title,meta);card.append(summary);
  const content=el('div',undefined,'team-content');
  for(const [group,title] of groups){
   if(!matches(filter,group)||!counts[group])continue;
   const subset=items.filter(x=>x.state.group===group);
   const section=group==='empty'&&!filter?el('details',undefined,'work-group missing-group'):el('section',undefined,'work-group');
   const missingKey=t.name+'|missing';
   if(section.tagName==='DETAILS'){section.dataset.key=missingKey;section.open=openRequirements.has(missingKey)||focusedTask?.team===t.name&&subset.some(x=>x.k.number===focusedTask.number);section.append(el('summary',title+' · '+subset.length))}
   else section.append(el('h3',title+' · '+subset.length));
   const list=el('div',undefined,'mobile-tasks');
   const priority={revise:0,review:1,ready:2,submitted:3,done:4,draft:5,empty:6,verified:7};
   subset.sort((a,b)=>priority[a.state.tone]-priority[b.state.tone]||a.k.number-b.k.number);
   for(const {k,state} of subset){
    const key=t.name+'|'+k.number,task=el('article',undefined,'mobile-task '+state.tone);task.dataset.key=key;task.dataset.number=k.number;task.tabIndex=-1;
    const top=el('div',undefined,'work-task-title');top.append(el('strong','№ '+k.number+' · '+taskTitle(t.league,k.number)),el('span',state.label,'pill '+state.tone));task.append(top);
    if(total(k.counts))task.append(el('span',statusText(k.counts),'mobile-task-state'));
    const step=el('p',undefined,'next-step');step.append(el('strong','Дальше: '),document.createTextNode(state.action));task.append(step);if(k.number===2)task.append(journalCards(t));
    const req=requirements(t,k);req.open=openRequirements.has(key)||Boolean(focusedTask?.team===t.name&&focusedTask.number===k.number);task.append(req);list.append(task);
   }
   section.append(list);content.append(section);
  }
  card.append(content);host.append(card);
 }
 if(filter)$('workResult').textContent=shown?'Найдено заданий: '+shown+' · первичек: '+shownTeams:'По этому фильтру заданий нет. Выберите другой статус или первичку.';
 else $('workResult').textContent='';
}
function showTask(t,n){$('workFilter').value='';focusedTask={team:t.name,number:n};renderMobile(current());const card=[...$('teamCards').querySelectorAll('.team-card')].find(d=>d.dataset.team===t.name);const task=card?.querySelector('[data-number="'+n+'"]');if(task){card.open=true;requestAnimationFrame(()=>{task.focus({preventScroll:true});task.scrollIntoView({behavior:'smooth',block:'center'})})}focusedTask=null}
const showDetails=document.body.dataset.monitorView!=='summary';
for(const id of ['workPanel','journalPanel','workHint'])$(id).hidden=!showDetails;
function render(){const teams=current(),counts={draft:0,done:0,review:0,revise:0,verified:0,submitted:0};for(const t of teams)for(const k of t.tasks)for(const s of order)counts[s]+=num(k.counts?.[s]);const stats=$('stats');stats.replaceChildren();for(const [title,val,s] of [['Первичек',teams.length,'empty'],['Активных записей',total(counts),'done'],['Проверенных записей',verified(counts),'verified'],['Сдано без подтверждения',counts.submitted,'submitted'],['На проверке',counts.review,'review'],['На доработку',counts.revise,'revise']]){const d=el('div',undefined,'stat '+s);d.append(el('strong',val),el('span',title));stats.append(d)}
if(showDetails)renderMobile(teams);
const legend=$('legend');legend.replaceChildren(el('strong','Статусы:'));for(const s of order)legend.append(el('span',symbols[s]+' '+labels[s],'pill '+s));legend.append(el('span','— Нет сведений','pill empty'));
const max=teams.length&&teams.every(t=>t.league==='lo')?10:15;
const b=header($('matrix'),['Первичка / лига',...Array.from({length:max},(_,i)=>'№ '+(i+1))]);for(const t of teams){const tr=b.insertRow();teamLabel(tr,t);for(let n=1;n<=max;n++){const td=cell(tr,undefined);td.className='task';const task=t.tasks.find(k=>k.number===n);if(!task){td.classList.add('not-applicable');td.textContent='—';td.title='Не предусмотрено лигой';continue}const c=task.counts,state=taskState(t,task),box=el(showDetails?'button':'span',undefined,'tile '+state.tone);if(showDetails){box.type='button';box.addEventListener('click',()=>showTask(t,n));}if(n===2){const j=journalProgress(t);box.append(el('strong',j.checked+'/'+j.limit));if(total(c))box.append(el('small',total(c)+' записей'))}else box.append(el('strong',total(c)?(symbols[state.tone]||'•')+' '+total(c):'—'));if(total(c))box.append(statusLine(c));box.title=taskTitle(t.league,n)+' · '+state.label+(total(c)?' · '+statusText(c):'');if(showDetails)box.setAttribute('aria-label',box.title);td.append(box)}}
if(showDetails){const j=header($('journal'),['Первичка / лига','Календарь Первых','ДЕД','Собственные мероприятия','Всего проверено']);for(const t of teams){const tr=j.insertRow();teamLabel(tr,t);for(const key of Object.keys(categoryNames))cell(tr,undefined).append(journalCard(t,key));const p=journalProgress(t);cell(tr,undefined).append(el('span',p.checked+' / '+p.limit,'pill '+(p.complete?'ready':p.checked?'done':'empty')))}}
const ref=$('taskNames');ref.replaceChildren();const ls=[...new Set(teams.map(t=>t.league))];for(const l of ls){const block=el('div');block.append(el('strong',names[l]));const list=el('ol');for(const t of taskList(l)){const item=el('li',t.title);item.value=t.number;list.append(item)}block.append(list);ref.append(block)}
renderUpdated();
}
function renderUpdated(){
 const fmt=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
 $('updated').textContent='Время получения данных: '+fmt.format(receivedAt||new Date(snapshot.asOf))+' мск';
 const review=$('reviewDate'), verified=typeof snapshot.verifiedAt==='string'?Date.parse(snapshot.verifiedAt):NaN;
 if(review)review.textContent=Number.isFinite(verified)?'Данные сверены '+fmt.format(verified)+' мск.':'Дата последней сверки не опубликована.';
}
async function fetchSnapshot(){let last;for(const url of endpoints){try{const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(data.schema!==1||!Array.isArray(data.teams)||!data.asOf)throw Error('Некорректная сводка');return data}catch(e){last=e}}throw last||Error('Нет соединения')}
async function load(){if(busy)return;busy=true;$('refresh').disabled=true;try{
 const oldCatalog=catalog;
 const [next]=await Promise.all([fetchSnapshot(),catalog.length?null:fetch('../guide/catalog.json',{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null).then(data=>{if(Array.isArray(data?.tasks))catalog=data.tasks}).catch(()=>{})]);
 const changed=!snapshot||oldCatalog!==catalog||JSON.stringify(snapshot.teams)!==JSON.stringify(next.teams);
 snapshot=next;receivedAt=new Date();if(changed){populateTeams();render()}else renderUpdated();
 $('workspace').hidden=false;$('notice').textContent='';
 }catch{$('notice').textContent=snapshot?'Не удалось обновить сводку. Показаны данные предыдущей загрузки.':'Сводка временно недоступна. Нажмите «Обновить данные».'}finally{busy=false;$('refresh').disabled=false}
}
function exportSummary(){
 const rows=[['Первичное отделение','Лига','Номер','Задание','Статус специалиста','Сведения','Следующий шаг','Дата сверки','Получено']];
 for(const team of current()){
  for(const task of team.tasks){
   const status=taskState(team,task);
   rows.push([team.name,names[team.league],task.number,taskTitle(team.league,task.number),
     status.label,statusText(task.counts||{}),status.action,$('reviewDate').textContent,$('updated').textContent]);
  }
 }
 const quote=value=>{
  let s=String(value??'').replace(/[\r\n\t]+/g,' ');
  if(/^\s*[=+\-@]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 };
 const csv=rows.map(row=>row.map(quote).join(';')).join('\r\n');
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
 link.download='kem-monitor-'+new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(receivedAt)+'.csv';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$('downloadSummary').addEventListener('click',exportSummary);
$('league').addEventListener('change',()=>{populateTeams();render()});$('team').addEventListener('change',render);$('workFilter').addEventListener('change',()=>renderMobile(current()));$('refresh').addEventListener('click',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});document.addEventListener('kpo-monitor-refresh',load);window.addEventListener('pageshow',event=>{if(event.persisted&&!document.hidden)load();});load();setInterval(()=>{if(!document.hidden)load()},60000);
