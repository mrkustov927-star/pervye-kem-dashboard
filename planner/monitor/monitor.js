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
const categoryNames={calendar:'Календарь Первых',ded:'ДЕД',own:'Собственные'};
function renderMobile(teams){
 const host=$('teamCards'),previous=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.team));host.replaceChildren();
 for(const t of teams){
  const card=el('details',undefined,'team-card');card.dataset.team=t.name;card.open=previous.has(t.name)||teams.length===1;
  const counts=Object.fromEntries(order.map(s=>[s,t.tasks.reduce((a,k)=>a+num(k.counts?.[s]),0)]));
  const summary=el('summary',undefined,'team-summary '+tone(counts));
  const title=el('div',undefined,'team-title');title.append(el('strong',t.name),el('span',names[t.league],'league '+t.league));
  const meta=el('div',undefined,'team-meta');meta.append(el('strong',total(counts)+' записей'),statusLine(counts));
  summary.append(title,meta);card.append(summary);
  const content=el('div',undefined,'team-content');
  const journals=el('div',undefined,'mobile-journal');
  for(const c of ['calendar','ded','own']){const v=t.journal[c],block=el('div',undefined,'journal-card category-'+c);block.append(el('span',categoryNames[c]),el('strong',num(v.verified)+' / '+num(v.limit)),el('small',num(v.active)+' записей'),statusLine(v.counts));journals.append(block)}
  content.append(el('h3','Бортовой журнал'),journals,el('h3','Все задания'));
  const list=el('div',undefined,'mobile-tasks');
  for(const k of t.tasks){const c=k.counts,task=el('div',undefined,'mobile-task '+tone(c));task.append(el('strong','№ '+k.number+' · '+taskTitle(t.league,k.number)),el('span',total(c)?statusText(c):'Нет сведений','mobile-task-state'));list.append(task)}
  content.append(list);card.append(content);host.append(card);
 }
}
function render(){const teams=current(),counts={draft:0,done:0,review:0,revise:0,verified:0,submitted:0};for(const t of teams)for(const k of t.tasks)for(const s of order)counts[s]+=num(k.counts?.[s]);const stats=$('stats');stats.replaceChildren();for(const [title,val,s] of [['Первичек',teams.length,'empty'],['Записей в работе',total(counts),'done'],['Проверено / сдано',verified(counts),'verified'],['На проверке',counts.review,'review'],['На доработку',counts.revise,'revise']]){const d=el('div',undefined,'stat '+s);d.append(el('strong',val),el('span',title));stats.append(d)}
renderMobile(teams);
const legend=$('legend');legend.replaceChildren(el('strong','Статусы:'));for(const s of order)legend.append(el('span',symbols[s]+' '+labels[s],'pill '+s));legend.append(el('span','— Нет сведений','pill empty'));
const max=teams.length&&teams.every(t=>t.league==='lo')?10:15;
const b=header($('matrix'),['Первичка / лига',...Array.from({length:max},(_,i)=>'№ '+(i+1))]);for(const t of teams){const tr=b.insertRow();teamLabel(tr,t);for(let n=1;n<=max;n++){const td=cell(tr,undefined);td.className='task';const task=t.tasks.find(k=>k.number===n);if(!task){td.classList.add('not-applicable');td.textContent='—';td.title='Не предусмотрено лигой';continue}const c=task.counts,box=el('div',undefined,'tile '+tone(c));if(n===2){const j=Object.values(t.journal);box.append(el('strong',j.reduce((a,v)=>a+num(v.verified),0)+'/'+j.reduce((a,v)=>a+num(v.limit),0)));if(total(c))box.append(el('small',total(c)+' записей'))}else box.append(el('strong',total(c)?symbols[tone(c)]+' '+total(c):'—'));if(total(c))box.append(statusLine(c));box.title=taskTitle(t.league,n)+' · '+statusText(c);box.setAttribute('aria-label',box.title);td.append(box)}}
const j=header($('journal'),['Первичка / лига','Календарь Первых','ДЕД','Собственные мероприятия','Всего проверено']);for(const t of teams){const tr=j.insertRow();teamLabel(tr,t);for(const c of ['calendar','ded','own']){const value=t.journal[c],card=el('div',undefined,'journal-card category-'+c);card.append(el('strong',num(value.verified)+' / '+num(value.limit)),el('small',num(value.active)+' записей'));const bar=el('div',undefined,'progress'),fill=el('div');fill.style.width=(100*num(value.verified)/Math.max(1,num(value.limit)))+'%';bar.append(fill);card.append(bar,statusLine(value.counts));cell(tr,undefined).append(card)}const all=Object.values(t.journal);cell(tr,undefined).append(el('span',all.reduce((a,v)=>a+num(v.verified),0)+' / '+all.reduce((a,v)=>a+num(v.limit),0),'pill '+(all.some(v=>v.verified)?'verified':'empty')))}
const ref=$('taskNames');ref.replaceChildren();const ls=[...new Set(teams.map(t=>t.league))];for(const l of ls){const block=el('div');block.append(el('strong',names[l]));const list=el('ol');for(const t of taskList(l)){const item=el('li',t.title);item.value=t.number;list.append(item)}block.append(list);ref.append(block)}
$('updated').textContent='Сводка на '+new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(snapshot.asOf))+' мск';
}
async function fetchSnapshot(){let last;for(const url of endpoints){try{const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(data.schema!==1||!Array.isArray(data.teams)||!data.asOf)throw Error('Некорректная сводка');return data}catch(e){last=e}}throw last||Error('Нет соединения')}
async function load(){if(busy)return;busy=true;$('refresh').disabled=true;try{if(!catalog.length){const r=await fetch('../guide/catalog.json',{cache:'no-store'});if(r.ok)catalog=(await r.json()).tasks||[]}snapshot=await fetchSnapshot();populateTeams();render();$('workspace').hidden=false;$('notice').textContent=''}catch{$('notice').textContent=snapshot?'Не удалось обновить сводку. Показаны данные предыдущей загрузки.':'Сводка временно недоступна. Нажмите «Обновить данные».'}finally{busy=false;$('refresh').disabled=false}}
$('league').addEventListener('change',()=>{populateTeams();render()});$('team').addEventListener('change',render);$('refresh').addEventListener('click',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});load();setInterval(()=>{if(!document.hidden)load()},60000);
