'use strict';
if(new URLSearchParams(location.search).get('embed')==='1')document.documentElement.classList.add('embedded');
const endpoints=['https://geiuieajngqmyrrlicwj.supabase.co/functions/v1/kpo-public-monitor','https://geiuieajngqmyrrlicwj.functions.supabase.co/kpo-public-monitor'];
const names={pl:'Первая лига',lv:'Лига возможностей',lo:'Лига открытий'};
const labels={draft:'Черновик',done:'Проведено',review:'На проверке',revise:'На доработку',verified:'Проверено',submitted:'Сдано'};
const symbols={draft:'○',done:'●',review:'◐',revise:'!',verified:'✓',submitted:'✓'};
const order=['verified','submitted','done','review','revise','draft'];
const $=id=>document.getElementById(id);
let snapshot=null,catalog=[],busy=false;
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(cls)node.className=cls;return node}
function cell(row,text,tag='td'){const n=el(tag,text);row.append(n);return n}
function num(v){return Number.isInteger(v)&&v>=0?v:0}
function total(c){return order.reduce((a,s)=>a+num(c?.[s]),0)}
function verified(c){return num(c?.verified)+num(c?.submitted)}
function tone(c){return ['revise','review','done','draft','verified','submitted'].find(s=>num(c?.[s]))||'empty'}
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
function journalProgress(t){const j=Object.values(t.journal);return {verified:j.reduce((a,v)=>a+num(v.verified),0),limit:j.reduce((a,v)=>a+num(v.limit),0),complete:j.every(v=>num(v.verified)>=num(v.limit))}}
function taskState(t,k){
 const c=k.counts||{},count=total(c);
 if(k.number===2){const p=journalProgress(t);if(p.complete)return {group:'credited',tone:'verified',label:'Объём мероприятий набран',action:'Проверьте итоговый комплект ссылок, число участников, критерии вовлечённости и результативности. Полное выполнение задания отдельно подтверждается конкурсной комиссией.'};
  return {group:count?'work':'empty',tone:count?(tone(c)==='verified'||tone(c)==='submitted'?'done':tone(c)):'empty',label:'Подтверждено '+p.verified+' из '+p.limit,action:'Продолжайте работу по категориям ниже. Необходимы самостоятельные мероприятия, итоговые публикации и подтверждения по Порядку.'};}
 if(verified(c)>0)return {group:'credited',tone:'verified',label:num(c.verified)>0?'Засчитано специалистом':'Отмечено сданным',action:'Сохраните отчётные материалы. Убедитесь, что отчёт отправлен в официальном кабинете конкурса.'};
 if(num(c.revise))return {group:'work',tone:'revise',label:'На доработку',action:'Уточните замечания у муниципального специалиста, исправьте отчёт и повторно передайте его на проверку.'};
 if(num(c.review))return {group:'work',tone:'review',label:'На проверке',action:'Сверьте отчёт с критериями и подготовьте недостающие подтверждения. Дождитесь решения муниципального специалиста.'};
 if(num(c.done))return {group:'work',tone:'done',label:'Проведено, ещё не засчитано',action:'Подготовьте итоговую публикацию и другие обязательные отчётные материалы; передайте их на проверку.'};
 if(num(c.draft))return {group:'work',tone:'draft',label:'Запланировано / черновик',action:'Выберите вариант, выполните задание и подготовьте подтверждения.'};
 return {group:'empty',tone:'empty',label:'Нет сведений',action:'Если задание уже выполнено, передайте отчёт специалисту. Если нет — выберите вариант и начните подготовку.'};
}
function requirements(t,k){const info=taskList(t.league).find(v=>v.number===k.number), details=el('details',undefined,'work-requirements');details.append(el('summary','Условия и материалы'));
 if(info){for(const v of info.variants||[]){const box=el('div',undefined,'variant-summary');box.append(el('strong',v.title));if(v.specific)box.append(el('p',v.specific));if(v.reports?.length){const ul=el('ul');for(const report of v.reports)ul.append(el('li',report.label));box.append(ul)}details.append(box)}}
 const a=el('a','Открыть задание и критерии ↗','work-link');a.href='../guide/?league='+encodeURIComponent(t.league)+'&task='+k.number+'#assignments';a.target='_blank';a.rel='noopener noreferrer';details.append(a);return details;
}
function journalCards(t){const wrap=el('div',undefined,'mobile-journal');for(const c of ['calendar','ded','own']){const v=t.journal[c],left=Math.max(0,num(v.limit)-num(v.verified)),pending=order.filter(s=>!['verified','submitted'].includes(s)).reduce((a,s)=>a+num(v.counts?.[s]),0),block=el('div',undefined,'journal-card category-'+c);block.append(el('span',categoryNames[c]),el('strong',num(v.verified)+' / '+num(v.limit)),el('small',left?'До лимита: '+left:'Лимит закрыт'),el('small','Не подтверждено: '+pending));const bar=el('div',undefined,'progress'),fill=el('div');fill.style.width=(100*num(v.verified)/Math.max(1,num(v.limit)))+'%';bar.append(fill);block.append(bar,statusLine(v.counts));wrap.append(block)}return wrap}
function renderMobile(teams){
 const host=$('teamCards'),previous=new Set([...host.querySelectorAll('details.team-card[open]')].map(d=>d.dataset.team)),openRequirements=new Set([...host.querySelectorAll('.work-requirements[open]')].map(d=>d.parentElement.dataset.key));host.replaceChildren();
 const filter=$('workFilter').value;
 for(const t of teams){
  const items=t.tasks.map(k=>({k,state:taskState(t,k)})),counts=Object.fromEntries(['credited','work','empty'].map(g=>[g,items.filter(x=>x.state.group===g).length]));
  const card=el('details',undefined,'team-card');card.dataset.team=t.name;card.open=previous.has(t.name)||teams.length===1||Boolean(focusedTask?.team===t.name);
  const summary=el('summary',undefined,'team-summary '+(counts.work?'review':counts.credited?'verified':'empty'));
  const title=el('div',undefined,'team-title');title.append(el('strong',t.name),el('span',names[t.league],'league '+t.league));
  const meta=el('div',undefined,'team-meta');meta.append(el('strong',counts.credited+' / '+t.tasks.length+' подтверждено*'));const pills=el('div',undefined,'status-line');for(const [g,s,label] of [['credited','verified','✓'],['work','review','В работе'],['empty','empty','Нет свед.']])pills.append(el('span',label+' '+counts[g],'pill '+s));meta.append(pills);
  summary.append(title,meta);card.append(summary);
  const content=el('div',undefined,'team-content');
  for(const [group,title] of [['credited','Засчитано / объём набран'],['work','Над чем работать'],['empty','Нет сведений']]){
   if(filter==='unfinished'?group==='credited':filter&&filter!==group)continue;const subset=items.filter(x=>x.state.group===group);
   const section=el('section',undefined,'work-group');section.append(el('h3',title+' · '+subset.length));if(!subset.length)section.append(el('p','Нет заданий в этой группе.','muted'));
   const list=el('div',undefined,'mobile-tasks');
   const priority={revise:0,review:1,done:2,draft:3,empty:4,verified:5};
   subset.sort((a,b)=>priority[a.state.tone]-priority[b.state.tone]||a.k.number-b.k.number);
   for(const {k,state} of subset){const key=t.name+'|'+k.number,task=el('div',undefined,'mobile-task '+state.tone);task.dataset.key=key;task.dataset.number=k.number;task.tabIndex=-1;
    const top=el('div',undefined,'work-task-title');top.append(el('strong','№ '+k.number+' · '+taskTitle(t.league,k.number)),el('span',state.label,'pill '+state.tone));task.append(top);
    if(total(k.counts))task.append(el('span',statusText(k.counts),'mobile-task-state'));
    task.append(el('p',state.action,'next-step'));if(k.number===2)task.append(journalCards(t));
    const req=requirements(t,k);req.open=openRequirements.has(key)||Boolean(focusedTask?.team===t.name&&focusedTask.number===k.number);task.append(req);list.append(task)
   }section.append(list);content.append(section);
  }
  content.append(el('p','* Для Бортового журнала учитывается заполнение объёма, а не итоговая оценка задания.','muted work-footnote'));card.append(content);host.append(card);
 }
}
function showTask(t,n){$('workFilter').value='';focusedTask={team:t.name,number:n};renderMobile(current());const card=[...$('teamCards').querySelectorAll('.team-card')].find(d=>d.dataset.team===t.name);const task=card?.querySelector('[data-number="'+n+'"]');if(task){card.open=true;requestAnimationFrame(()=>{task.focus({preventScroll:true});task.scrollIntoView({behavior:'smooth',block:'center'})})}focusedTask=null}
function render(){const teams=current(),counts={draft:0,done:0,review:0,revise:0,verified:0,submitted:0};for(const t of teams)for(const k of t.tasks)for(const s of order)counts[s]+=num(k.counts?.[s]);const stats=$('stats');stats.replaceChildren();for(const [title,val,s] of [['Первичек',teams.length,'empty'],['Записей в работе',total(counts),'done'],['Проверено / сдано',verified(counts),'verified'],['На проверке',counts.review,'review'],['На доработку',counts.revise,'revise']]){const d=el('div',undefined,'stat '+s);d.append(el('strong',val),el('span',title));stats.append(d)}
renderMobile(teams);
const legend=$('legend');legend.replaceChildren(el('strong','Статусы:'));for(const s of order)legend.append(el('span',symbols[s]+' '+labels[s],'pill '+s));legend.append(el('span','— Нет сведений','pill empty'));
const max=teams.length&&teams.every(t=>t.league==='lo')?10:15;
const b=header($('matrix'),['Первичка / лига',...Array.from({length:max},(_,i)=>'№ '+(i+1))]);for(const t of teams){const tr=b.insertRow();teamLabel(tr,t);for(let n=1;n<=max;n++){const td=cell(tr,undefined);td.className='task';const task=t.tasks.find(k=>k.number===n);if(!task){td.classList.add('not-applicable');td.textContent='—';td.title='Не предусмотрено лигой';continue}const c=task.counts,box=el('button',undefined,'tile '+taskState(t,task).tone);box.type='button';box.addEventListener('click',()=>showTask(t,n));if(n===2){const j=Object.values(t.journal);box.append(el('strong',j.reduce((a,v)=>a+num(v.verified),0)+'/'+j.reduce((a,v)=>a+num(v.limit),0)));if(total(c))box.append(el('small',total(c)+' записей'))}else box.append(el('strong',total(c)?symbols[tone(c)]+' '+total(c):'—'));if(total(c))box.append(statusLine(c));box.title=taskTitle(t.league,n)+' · '+taskState(t,task).label+' · '+statusText(c);box.setAttribute('aria-label',box.title);td.append(box)}}
const j=header($('journal'),['Первичка / лига','Календарь Первых','ДЕД','Собственные мероприятия','Всего проверено']);for(const t of teams){const tr=j.insertRow();teamLabel(tr,t);for(const c of ['calendar','ded','own']){const value=t.journal[c],card=el('div',undefined,'journal-card category-'+c);card.append(el('strong',num(value.verified)+' / '+num(value.limit)),el('small',num(value.active)+' записей'));const bar=el('div',undefined,'progress'),fill=el('div');fill.style.width=(100*num(value.verified)/Math.max(1,num(value.limit)))+'%';bar.append(fill);card.append(bar,statusLine(value.counts));cell(tr,undefined).append(card)}const all=Object.values(t.journal);cell(tr,undefined).append(el('span',all.reduce((a,v)=>a+num(v.verified),0)+' / '+all.reduce((a,v)=>a+num(v.limit),0),'pill '+(all.some(v=>v.verified)?'verified':'empty')))}
const ref=$('taskNames');ref.replaceChildren();const ls=[...new Set(teams.map(t=>t.league))];for(const l of ls){const block=el('div');block.append(el('strong',names[l]));const list=el('ol');for(const t of taskList(l)){const item=el('li',t.title);item.value=t.number;list.append(item)}block.append(list);ref.append(block)}
$('updated').textContent='Сводка на '+new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(snapshot.asOf))+' мск';
}
async function fetchSnapshot(){let last;for(const url of endpoints){try{const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(data.schema!==1||!Array.isArray(data.teams)||!data.asOf)throw Error('Некорректная сводка');return data}catch(e){last=e}}throw last||Error('Нет соединения')}
async function load(){if(busy)return;busy=true;$('refresh').disabled=true;try{if(!catalog.length){const r=await fetch('../guide/catalog.json',{cache:'no-store'});if(r.ok)catalog=(await r.json()).tasks||[]}snapshot=await fetchSnapshot();populateTeams();render();$('workspace').hidden=false;$('notice').textContent=''}catch{$('notice').textContent=snapshot?'Не удалось обновить сводку. Показаны данные предыдущей загрузки.':'Сводка временно недоступна. Нажмите «Обновить данные».'}finally{busy=false;$('refresh').disabled=false}}
$('league').addEventListener('change',()=>{populateTeams();render()});$('team').addEventListener('change',render);$('workFilter').addEventListener('change',()=>renderMobile(current()));$('refresh').addEventListener('click',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});load();setInterval(()=>{if(!document.hidden)load()},60000);
