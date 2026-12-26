"use strict";
const $=id=>document.getElementById(id);
const norm=v=>String(v).toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const areas=['Кемь','Рабочеостровск','Подужемье','Кривой Порог'];
const areaOf=p=>areas.find(a=>p.name.endsWith(' ('+a+')'))||'Другие площадки';
const key='kem-winter-visit-drafts:v1';
const orgs=Array.from($('draftOrg').options).map(x=>x.value).filter(Boolean);
let data=null, drafts=Object.create(null), activeOrg='', storageOK=true;
function el(tag,text,cl){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cl)e.className=cl;return e}
function readDrafts(){
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  if(orgs.includes(saved.activeOrg))activeOrg=saved.activeOrg;
  for(const org of orgs)if(Array.isArray(saved.drafts?.[org]))drafts[org]=[...new Set(saved.drafts[org].filter(v=>typeof v==='string'))].slice(0,100);
 }catch{storageOK=false}
}
function saveDrafts(){
 try{localStorage.setItem(key,JSON.stringify({activeOrg,drafts}));storageOK=true}
 catch{storageOK=false}
}
function selected(){return activeOrg?(drafts[activeOrg]||[]):[]}
function otherDraft(name){return orgs.find(org=>org!==activeOrg&&drafts[org]?.includes(name))}
function currentPlace(name){return data?.places.find(p=>p.name===name)}
function selectable(name){return Boolean(data&&currentPlace(name)?.occupied===false&&!otherDraft(name))}
function setSelected(name,checked){
 if(!activeOrg)return;
 if(checked&&!selectable(name))return;
 const names=new Set(selected());
 if(checked)names.add(name);else names.delete(name);
 drafts[activeOrg]=[...names];saveDrafts();$('draftTextLabel').hidden=true;render();
}
function renderDraft(){
 const names=selected(), invalid=names.filter(n=>!selectable(n));
 $('draftCount').textContent='Выбрано: '+names.length;
 $('draftJump').textContent='Выбрано: '+names.length+' · к черновику ↑';
 $('draftJump').hidden=!data||!names.length;
 const root=$('draftItems');root.replaceChildren();
 if(!activeOrg)root.append(el('p','Сначала выберите своё первичное отделение.','draft-empty'));
 else if(!names.length)root.append(el('p','Пока ни одна площадка не выбрана. Нажмите на подарок в списке ниже.','draft-empty'));
 else{
  const ul=el('ul');
  for(const name of names){
   const li=el('li');const text=el('span',name);
   if(invalid.includes(name))text.append(el('small','Недоступна по обновлённой сводке или в другом черновике','draft-conflict'));
   const b=el('button','Убрать','draft-remove');b.type='button';b.setAttribute('aria-label','Убрать '+name+' из черновика');b.addEventListener('click',()=>setSelected(name,false));
   li.append(text,b);ul.append(li);
  }
  root.append(ul);
 }
 const canExport=Boolean(data&&activeOrg&&names.length&&!invalid.length);
 $('copyDraft').disabled=!canExport;$('downloadDraft').disabled=!canExport;$('clearDraft').disabled=!names.length;
 $('draftNotice').textContent=invalid.length?'Уберите недоступные площадки из черновика перед копированием.':storageOK?'':'Не удалось сохранить черновик в браузере. Скопируйте список до закрытия страницы.';
}
function render(){
 if(!data)return;
 const a=$('area').value,s=$('state').value,q=norm($('search').value),list=$('places');
 const rows=data.places.filter(p=>(!a||a===areaOf(p))&&(!q||norm(p.name).includes(q))&&(!s||(s==='booked')===p.occupied));
 const selectedNames=new Set(selected());list.replaceChildren();
 for(const name of new Set(rows.map(areaOf))){
  const section=el('section',undefined,'venue-group'),ul=el('ul'),groupRows=rows.filter(p=>areaOf(p)===name),heading=el('h3',name);
  heading.append(el('span',String(groupRows.length),'gift-group-count'));section.append(heading,ul);
  for(const p of groupRows){
   const inDraft=selectedNames.has(p.name),other=otherDraft(p.name);
   const li=el('li',undefined,'venue-row'+(p.occupied?' venue-busy':'')+(inDraft?' venue-selected':''));
   const box=el('span',undefined,'gift-parcel');box.setAttribute('aria-hidden','true');
   const info=el('div',undefined,'gift-tag');
   info.append(el('div',p.name.replace(' ('+name+')',''),'venue-name'),el('p',p.occupied?'Занято':inDraft?'В вашем черновике':other?'В черновике другой первички':'Свободно на дату сводки','venue-meta venue-chip '+(p.occupied?'occupied':inDraft?'drafted':other?'draft-other':'free')));
   li.append(box,info);
   if(!p.occupied){
    const button=el('button',inDraft?'Выбрано':'Выбрать','gift-pick');
    button.type='button';button.setAttribute('aria-label',(inDraft?'Убрать из черновика: ':'Выбрать площадку: ')+p.name);button.setAttribute('aria-pressed',String(inDraft));
    button.disabled=!activeOrg||(!inDraft&&Boolean(other));
    button.addEventListener('click',()=>{setSelected(p.name,!inDraft);const next=Array.from($('places').querySelectorAll('.gift-pick')).find(x=>x.getAttribute('aria-label')===(inDraft?'Выбрать площадку: ':'Убрать из черновика: ')+p.name);next?.focus({preventScroll:true})});
    li.append(button);
   }
   ul.append(li);
  }
  list.append(section);
 }
 if(!rows.length)list.append(el('p','Ничего не найдено.','venue-empty'));
 $('matchCount').textContent='Найдено: '+rows.length+' · Занято: '+rows.filter(p=>p.occupied).length;
 renderDraft();
}
function snapshotDate(){return new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(data.asOf))+' мск'}
function draftText(){
 if(!data||!activeOrg||!selected().length||selected().some(n=>!selectable(n)))return '';
 return 'Черновик для согласования площадок\nАкция «Российский детский Дед Мороз», формат № 1\nПервичное отделение: '+activeOrg+'\nВыбрано: '+selected().length+'\n'+selected().map((n,i)=>(i+1)+'. '+n).join('\n')+'\n\nСостояние открытой сводки: '+snapshotDate()+'\nПросьба согласовать площадки. Черновик не является закреплением.';
}
async function copyDraft(){
 const text=draftText();if(!text)return;
 try{
  if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
  await navigator.clipboard.writeText(text);$('draftNotice').textContent='Список скопирован. Вставьте его в сообщение координатору.';
 }catch{$('draftTextLabel').hidden=false;$('draftText').value=text;$('draftText').focus();$('draftText').select();$('draftNotice').textContent='Выделенный текст можно скопировать вручную.'}
}
function downloadDraft(){
 const text=draftText();if(!text)return;
 const url=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));
 const link=el('a');link.href=url;link.download='Площадки-для-согласования.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $('draftNotice').textContent='Список подготовлен к скачиванию.';
}
async function load(){
 try{
  const response=await fetch('./summary.json?v=20261223',{credentials:'omit',cache:'no-cache'});
  if(!response.ok)throw Error();
  const next=await response.json();
  if(!Array.isArray(next.places)||next.places.some(p=>typeof p.name!=='string'||typeof p.occupied!=='boolean')||!Number.isFinite(new Date(next.asOf).getTime()))throw Error();
  data=next;
  const old=$('area').value;$('area').replaceChildren(new Option('Все населённые пункты',''),...[...new Set(data.places.map(areaOf))].map(a=>new Option(a,a)));$('area').value=old;
  $('state').disabled=false;$('filters').hidden=false;$('places').hidden=false;$('sourceList').hidden=true;$('refresh').hidden=false;
  const booked=data.places.filter(p=>p.occupied).length;
  $('giftTotal').textContent=data.places.length;$('giftFree').textContent=data.places.length-booked;$('giftBooked').textContent=booked;$('giftSnapshot').hidden=false;
  $('availability').textContent='Состояние на '+snapshotDate()+'. Актуальность уточняйте у координатора.';
  $('draftPanel').hidden=false;$('draftOrg').value=activeOrg;render();
 }catch{
  data=null;$('places').hidden=true;$('sourceList').hidden=false;$('filters').hidden=true;$('giftSnapshot').hidden=true;$('draftPanel').hidden=true;$('draftJump').hidden=true;
  $('refresh').hidden=false;$('matchCount').textContent='';
  $('availability').textContent='Сводка недоступна. Ни одна площадка не считается свободной без уточнения.';
 }
}
readDrafts();
for(const id of ['area','state','search'])$(id).addEventListener('input',render);
$('draftOrg').addEventListener('change',()=>{activeOrg=orgs.includes($('draftOrg').value)?$('draftOrg').value:'';saveDrafts();$('draftTextLabel').hidden=true;render()});
$('copyDraft').addEventListener('click',copyDraft);$('downloadDraft').addEventListener('click',downloadDraft);
$('clearDraft').addEventListener('click',()=>{if(activeOrg){drafts[activeOrg]=[];saveDrafts();$('draftTextLabel').hidden=true;render()}});
$('draftJump').addEventListener('click',()=>{$('draftPanel').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});$('draftOrg').focus({preventScroll:true})});
$('refresh').addEventListener('click',load);load();
