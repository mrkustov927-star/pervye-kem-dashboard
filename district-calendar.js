'use strict';
const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const pad=n=>String(n).padStart(2,'0'),ym=m=>'2027-'+pad(m+1),day=(m,d)=>ym(m)+'-'+pad(d);
const lastDay=m=>new Date(2027,m+1,0).getDate(),fmt=s=>new Date(s+'T12:00:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const norm=t=>String(t??'').toLowerCase().replaceAll('ё','е');
const onDay=(e,d)=>!!e.date&&e.date<=d&&(e.dateEnd||e.date)>=d;
const inMonth=(e,m)=>e.date?e.date<=day(m,lastDay(m))&&(e.dateEnd||e.date)>=day(m,1):e.months.split(';').includes(ym(m));
const dateText=e=>e.date?fmt(e.date)+(e.dateEnd?' – '+fmt(e.dateEnd):'')+(e.period?' · '+e.period:''):(e.period||'Дата уточняется');
const $=id=>document.getElementById(id),el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
let events=[],month=0,selected=1,mode='grid';
function filter(){const q=norm($('q').value.trim()),src=$('source').value,org=$('org').value;return events.filter(e=>(!src||src===e.source)&&(!org||e.orgs.includes(org))&&(!q||norm([e.title,e.source,...e.orgs].join(' ')).includes(q)))}
function cls(e){return e.source==='Управление образования'?'uo':''}
function list(box,rows,empty){box.replaceChildren();if(!rows.length){box.append(el('p','empty',empty));return}for(const e of rows){const c=el('article','card');c.append(el('span','tag '+cls(e),e.source),el('span','when',dateText(e)),el('h3','',e.title),el('p','org',e.orgs.join(' · ')));box.append(c)}}
function draw(){
 const all=filter(),scoped=all.filter(e=>inMonth(e,month)),ds=scoped.filter(e=>e.date),ps=scoped.filter(e=>!e.date);
 $('total').textContent=all.length;$('dated').textContent=all.filter(e=>e.date).length;$('undated').textContent=all.filter(e=>!e.date).length;
 $('month').textContent=months[month]+' 2027';$('jump').value=String(month);$('prev').disabled=month===0;$('next').disabled=month===11;
 $('calendar').hidden=mode!=='grid';$('datedBlock').hidden=mode!=='list';$('gridmode').classList.toggle('selected',mode==='grid');$('listmode').classList.toggle('selected',mode==='list');
 const grid=$('days');grid.replaceChildren();const first=(new Date(2027,month,1).getDay()+6)%7;
 for(let i=0;i<first;i++)grid.append(el('div','blank'));
 for(let d=1;d<=lastDay(month);d++){const ev=ds.filter(e=>onDay(e,day(month,d))),b=el('button','day'+(d===selected?' selected':''));b.type='button';b.setAttribute('aria-label',fmt(day(month,d))+': '+ev.length+' событий');const num=el('span','date-num',d);if(ev.length)num.append(el('small','',ev.length));b.append(num);for(const e of ev.slice(0,2)){const item=el('span','mini '+cls(e),e.title);item.title=e.title;b.append(item)}if(ev.length>2)b.append(el('span','more','+'+(ev.length-2)));b.onclick=()=>{selected=d;draw()};grid.append(b)}
 const next=ds.filter(e=>onDay(e,day(month,selected)));$('selectedDate').textContent=fmt(day(month,selected));$('selectedCount').textContent=next.length?'Записей на дату: '+next.length:'';
 list($('selectedList'),next,'Нет событий с точной датой.');list($('datedList'),ds,'Нет событий с точными датами.');list($('periodList'),ps,'Нет событий без точного дня в этом месяце.');
}
function jump(m){month=Math.min(11,Math.max(0,m));selected=1;draw()}
function option(v){const o=el('option','',v);o.value=v;return o}
function initialize(a){
 if(!Array.isArray(a)||!a.every(e=>typeof e.title==='string'&&Array.isArray(e.orgs)&&typeof e.months==='string'))throw Error('invalid');
 events=a;for(const x of [...new Set(a.map(e=>e.source))].sort())$('source').append(option(x));for(const x of [...new Set(a.flatMap(e=>e.orgs))].sort((a,b)=>a.localeCompare(b,'ru')))$('org').append(option(x));
 months.forEach((m,i)=>{const o=option(m);o.value=String(i);$('jump').append(o)});
 for(const x of ['source','org','q'])$(x).oninput=draw;$('reset').onclick=()=>{for(const x of ['source','org','q'])$(x).value='';draw()};$('prev').onclick=()=>jump(month-1);$('next').onclick=()=>jump(month+1);$('jump').onchange=()=>jump(Number($('jump').value));$('gridmode').onclick=()=>{mode='grid';draw()};$('listmode').onclick=()=>{mode='list';draw()};
 const today=new Date();if(today.getFullYear()===2027){month=today.getMonth();selected=today.getDate()}draw()
}
fetch('./district-calendar-data.json',{credentials:'omit',cache:'no-store'}).then(r=>{if(!r.ok)throw Error('load');return r.json()}).then(initialize).catch(()=>{$('error').hidden=false});
