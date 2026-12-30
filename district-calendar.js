'use strict';
(() => {
 const $=id=>document.getElementById(id), monthNames=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
 const sources=['Центр культуры и спорта','Управление образования','Детская школа искусств'];
 const monthKey=i=>'2027-'+String(i+1).padStart(2,'0');
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 let selectedDay='', data=[];
 const normalize=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е');
 const option=(value,text)=>new Option(text,value);
 const make=(tag,cls,content)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(content!=null)el.textContent=content;return el};
 const dateLabel=d=>d.split('-').reverse().join('.');
 function matches(e){const q=normalize($('search').value.trim());return (!$('source').value||e.source===$('source').value)&&(!$('org').value||e.orgs.includes($('org').value))&&(!q||normalize([e.title,e.source,e.place,e.audience,e.format,...e.orgs].join(' ')).includes(q))}
 function covers(e,d){return Boolean(e.date&&e.date<=d&&(e.dateEnd||e.date)>=d)}
 function card(e){const article=make('article','district-event'),meta=make('div','district-meta');
   meta.append(make('span','district-date',e.date?dateLabel(e.date)+(e.dateEnd&&e.dateEnd!==e.date?' – '+dateLabel(e.dateEnd):''):e.period||'Дата уточняется'),make('span','district-source s'+sources.indexOf(e.source),e.source));
   article.append(meta,make('h3','',e.title));
   if(e.orgs.length&&!(e.orgs.length===1&&e.orgs[0]===e.source))article.append(make('p','district-org','Организации по плану: '+e.orgs.join(', ')));
   for(const [value,label] of [[e.place,'Место'],[e.audience,'Для кого'],[e.format,'Формат / направление']])if(value)article.append(make('p','district-org',label+': '+value));
   if(e.date&&e.period)article.append(make('p','district-warn',e.period));
   return article;
 }
 function show(list,container,empty){container.replaceChildren(...(list.length?list.map(card):[make('p','district-empty',empty)]))}
 function render(){
   const i=Number($('month').value), key=monthKey(i), days=new Date(2027,i+1,0).getDate();
   const first=key+'-01', last=key+'-'+String(days).padStart(2,'0'), matching=data.filter(matches), dated=matching.filter(e=>e.date&&e.date<=last&&(e.dateEnd||e.date)>=first), undated=matching.filter(e=>!e.date&&e.months.split(';').includes(key));
   $('monthTitle').textContent=monthNames[i]+' 2027';$('prev').disabled=i===0;$('next').disabled=i===11;
   $('grid').replaceChildren();
   const offset=(new Date(2027,i,1).getDay()+6)%7;
   for(let n=0;n<offset;n++)$('grid').append(make('span','blank'));
   for(let n=1;n<=days;n++){const date=key+'-'+String(n).padStart(2,'0'), count=dated.filter(e=>covers(e,date)).length;
     const btn=make('button','day'+(count?' has-events':'')+(date===today?' today':''),String(n));btn.type='button';btn.dataset.date=date;btn.setAttribute('aria-pressed',String(date===selectedDay));btn.setAttribute('aria-label',dateLabel(date)+', записей: '+count);if(count)btn.append(make('span','count',String(count)));
     btn.addEventListener('click',()=>{selectedDay=selectedDay===date?'':date;render();$('grid').querySelector('[data-date="'+date+'"]')?.focus()});$('grid').append(btn);
   }
   const list=selectedDay?dated.filter(e=>covers(e,selectedDay)):dated;
   $('listTitle').textContent=selectedDay?'События на '+dateLabel(selectedDay):'События месяца';
   $('allDays').hidden=!selectedDay;
   $('resultCount').textContent='Записей: '+list.length+(selectedDay?'':' · без точного дня: '+undated.length);
   show(list,$('events'),'На выбранные даты с такими фильтрами нет записей.');
   show(undated,$('undated'),'Нет записей без точного дня для выбранного месяца.');
   $('loadStatus').textContent='По выбранным фильтрам: '+(dated.length+undated.length)+' записей за месяц. Совпадение дат не означает конфликт мероприятий.';
 }
 function changeMonth(i){$('month').value=String(i);selectedDay='';render()}
 async function init(){
   try{
     const res=await fetch('./district-calendar-data.json?v=20261230');if(!res.ok)throw Error('HTTP '+res.status);
     data=await res.json();if(!Array.isArray(data)||!data.length)throw Error('Пустой реестр');
     data.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.id-b.id);
     $('totalCount').textContent=data.length;$('datedCount').textContent=data.filter(e=>e.date).length;$('periodCount').textContent=data.filter(e=>!e.date).length;
     monthNames.forEach((m,i)=>$('month').add(option(String(i),m+' 2027')));
     sources.forEach(s=>$('source').add(option(s,s)));
     [...new Set(data.flatMap(e=>e.orgs))].sort((a,b)=>a.localeCompare(b,'ru')).forEach(s=>$('org').add(option(s,s)));
     $('month').value=today.startsWith('2027')?String(Number(today.slice(5,7))-1):'0';
     $('month').addEventListener('change',()=>{selectedDay='';render()});
     $('prev').addEventListener('click',()=>changeMonth(Number($('month').value)-1));$('next').addEventListener('click',()=>changeMonth(Number($('month').value)+1));
     for(const id of ['source','org'])$(id).addEventListener('change',render);
     $('search').addEventListener('input',render);$('allDays').addEventListener('click',()=>{selectedDay='';render()});
     $('reset').addEventListener('click',()=>{for(const id of ['source','org','search'])$(id).value='';selectedDay='';render()});
     $('print').addEventListener('click',()=>window.print());
     $('content').hidden=false;render();
   }catch(err){$('loadStatus').textContent='Не удалось загрузить календарь. Обновите страницу.';console.error(err)}
 }
 init();
})();
