"use strict";
const $=id=>document.getElementById(id);
const norm=v=>String(v).toLocaleLowerCase('ru').replaceAll('ё','е').trim();
let data;
const areas=['Кемь','Рабочеостровск','Подужемье','Кривой Порог'];
const areaOf=p=>areas.find(a=>p.name.endsWith(' ('+a+')'))||'Другие площадки';
function el(tag,text,cl){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cl)e.className=cl;return e}
function render(){
 if(!data)return;
 const a=$('area').value,s=$('state').value,q=norm($('search').value),list=$('places');
 const rows=data.places.filter(p=>(!a||a===areaOf(p))&&(!q||norm(p.name).includes(q))&&(!s||(s==='booked')===p.occupied));
 list.replaceChildren(); for(const name of new Set(rows.map(areaOf))){const section=el('section',undefined,'venue-group'),ul=el('ul');const groupRows=rows.filter(p=>areaOf(p)===name),heading=el('h3',name);heading.append(el('span',String(groupRows.length),'gift-group-count'));section.append(heading,ul);for(const p of groupRows){const li=el('li',undefined,'venue-row'+(p.occupied?' venue-busy':''));const box=el('span',undefined,'gift-parcel');box.setAttribute('aria-hidden','true');const info=el('div',undefined,'gift-tag');info.append(el('div',p.name.replace(' ('+name+')',''),'venue-name'),el('p',p.occupied?'Занято':'Свободно на дату сводки','venue-meta venue-chip '+(p.occupied?'occupied':'free')));li.append(box,info);ul.append(li)}list.append(section)}
 if(!rows.length)list.append(el('p','Ничего не найдено.','venue-empty'));
 $('matchCount').textContent='Найдено: '+rows.length+' · Занято: '+rows.filter(p=>p.occupied).length;
}
async function load(){try{const response=await fetch('./summary.json?v=20261223',{credentials:'omit'});if(!response.ok)throw Error();data=await response.json(); if(!Array.isArray(data.places))throw Error();const old=$('area').value;$('area').replaceChildren(new Option('Все населённые пункты',''),...[...new Set(data.places.map(areaOf))].map(a=>new Option(a,a)));$('area').value=old;$('state').disabled=false;$('filters').hidden=false;$('places').hidden=false;$('sourceList').hidden=true;$('refresh').hidden=false;const booked=data.places.filter(p=>p.occupied).length;$('giftTotal').textContent=data.places.length;$('giftFree').textContent=data.places.length-booked;$('giftBooked').textContent=booked;$('giftSnapshot').hidden=false;$('availability').textContent='Состояние на '+new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(data.asOf))+' мск. Актуальность уточняйте у координатора.';render()}catch{$('availability').textContent='Сводка недоступна. Ни одна площадка не считается свободной без уточнения.'}}
for(const id of ['area','state','search'])$(id).addEventListener('input',render);$('refresh').addEventListener('click',load);load();
