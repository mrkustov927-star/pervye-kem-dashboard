'use strict';
const API='https://geiuieajngqmyrrlicwj.supabase.co', KEY='sb_publishable_xEcnwbpGP0QYiJ1KbuiNgA_euXS0Dgn';
const $=id=>document.getElementById(id);
const tables={places:'/rest/v1/kpo_winter_places',visits:'/rest/v1/kpo_winter_bookings',teams:'/rest/v1/kpo_specialist_teams'};
const statuses={reserved:'Закреплено, визит не согласован',agreed:'Визит согласован'};
const dates=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const from='2026-12-01',until='2027-01-14';
let session='', role='', own='', teams=[], data=null, pending='', stamp=0, busy=false;
const admin=()=>role==='municipal_specialist';
const normalize=s=>String(s||'').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const sample=[...document.querySelectorAll('#sourceList [data-area]')].flatMap(g=>[...g.querySelectorAll('li')].map(li=>({title:li.textContent,area:g.dataset.area,name:li.textContent+' ('+g.dataset.area+')'})));
const known=new Set(sample.map(row=>row.area));
const datesLabel=s=>s?dates.format(new Date(s+'T12:00:00Z')):'';
function el(tag,text='',cls=''){const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node}
function field(text,input){const label=el('label',text);label.append(input);return label}
function btn(text,handler,cls=''){const node=el('button',text,cls);node.type='button';node.addEventListener('click',handler);return node}
function notify(text){$('notice').textContent=text}
function booking(place){return Array.isArray(place.kpo_winter_bookings)?place.kpo_winter_bookings[0]:place.kpo_winter_bookings}
function identify(row){
 const suffix=[...known].find(a=>normalize(row.name).endsWith(' ('+normalize(a)+')'));
 return {...row,area:suffix||(row.is_demo?'Учебные площадки':'Другие площадки'),title:suffix?row.name.slice(0,-suffix.length-3):row.name};
}
async function query(path,method='GET',data){
 const headers={apikey:KEY,...(session?{Authorization:'Bearer '+session}:{}),...(data?{'Content-Type':'application/json'}:{}),...(method!=='GET'?{Prefer:'return=representation'}:{})};
 const res=await fetch(API+path,{method,headers,cache:'no-store',body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(12000)});
 if(!res.ok){const e=new Error('Не удалось сохранить или загрузить данные.');e.status=res.status;throw e}
 return res.status===204?null:res.json();
}
function syncControls(){
 const oldArea=$('area').value, areas=[...known];
 if(admin()&&data?.some(p=>p.is_demo))areas.push('Учебные площадки');
 if(data?.some(p=>p.area==='Другие площадки'))areas.push('Другие площадки');
 $('area').replaceChildren(new Option('Все населённые пункты',''),...areas.map(a=>new Option(a,a)));
 if(areas.includes(oldArea))$('area').value=oldArea;
 $('stateFilter').hidden=!session;$('refresh').hidden=!session;
 $('state').querySelector('[value="mine"]').hidden=admin();
 $('state').querySelector('[value="booked"]').hidden=!admin();
 $('admin').hidden=!admin();$('logout').hidden=!session;$('showLogin').hidden=Boolean(session);
 $('visibility').textContent=session?'«Закреплено» означает, что площадку выбрали. Визит нужно согласовать отдельно.':'Вход нужен только для закрепления и просмотра занятости.';
}
function render(){
 const area=$('area').value, state=$('state').value, terms=normalize($('search').value).split(/\s+/).filter(Boolean);
 const matched=(session?(data||[]):sample).filter(p=>{
  if(p.is_demo&&!(admin()&&area==='Учебные площадки'))return false;
  if(area&&p.area!==area)return false;
  if(!terms.every(term=>normalize(p.name).includes(term)))return false;
  const b=booking(p);
  return state==='free'?!b:state==='mine'?b?.team_id===own:state==='booked'?Boolean(b):true;
 });
 $('places').replaceChildren();
 const groups=new Map();
 for(const p of matched){if(!groups.has(p.area))groups.set(p.area,[]);groups.get(p.area).push(p)}
 for(const [name,items] of groups){
  const section=el('section','','venue-group'),list=el('ul');section.append(el('h3',name),list);
  for(const place of items)list.append(renderRow(place,booking(place)));
  $('places').append(section);
 }
 if(!matched.length)$('places').append(el('p',session&&!data?'Площадки пока не загрузились.':'Ничего не найдено. Измените поиск или фильтры.','venue-empty'));
 $('matchCount').textContent='Найдено: '+matched.length;
}
function renderRow(place,b){
 const li=el('li','','venue-row'), info=el('div');
 info.append(el('div',place.title,'venue-name'));li.append(info);
 if(!session){li.append(btn('Выбрать',()=>showLogin(place.name)));return li}
 const status=b?.status==='done'?'agreed':b?.status||'free';
 const meta=el('div','','venue-meta'), message=status==='agreed'?'Визит согласован':status==='reserved'?'Закреплено':'Свободно';
 meta.append(el('span',message,'venue-chip '+status));
 if(b)meta.append(el('span',[b.team_name,datesLabel(b.visit_on)].filter(Boolean).join(' · ')));
 info.append(meta);
 if(!b||b.team_id===own||admin())li.append(btn(b?'Изменить':'Закрепить',()=>edit(place)));
 return li;
}
function showLogin(name=''){
 pending=name;$('selectionNote').textContent=name?'Вы выбрали: '+name:'Войдите как куратор или специалист округа.';
 $('selectionNote').hidden=false;$('loginNotice').textContent='';
 if(!$('login').open)$('login').showModal();$('email').focus();
}
function reset(message=''){
 session='';role='';own='';teams=[];data=null;stamp++;busy=false;pending='';
 for(const id of ['edit','login'])if($(id).open)$(id).close();
 $('editor').replaceChildren();$('password').value='';$('state').value='';
 syncControls();render();notify(message);
}
async function load(message=''){
 if(!session)return false;
 const version=++stamp;notify('Загружаем площадки…');
 try{
  const rows=await query(tables.places+'?select=id,name,is_demo,kpo_winter_bookings(place_id,team_id,team_name,visit_on,status)&order=is_demo.asc,name.asc');
  const list=admin()?await query(tables.teams+'?select=id,name&order=name'):null;
  if(version!==stamp)return false;
  data=rows.map(identify);if(list)teams=list;
  syncControls();render();notify(message);return true;
 }catch(e){
  if(version!==stamp)return false;
  if(e.status===401)reset('Сеанс истёк. Войдите снова.');else notify('Не удалось обновить список. Нажмите «Обновить».');return false;
 }
}
function edit(place){
 const record=booking(place);
 if(!session||!data)return;
 if(record&&record.team_id!==own&&!admin()){notify('Эту площадку уже закрепила другая первичка. Выберите свободную.');return}
 const form=el('form'), date=el('input');date.type='date';date.required=true;date.min=from;date.max=until;date.value=record?.visit_on||'';
 let team;
 if(admin()){
  team=el('select');team.required=true;team.add(new Option('Выберите первичку',''));
  for(const row of teams)team.add(new Option(row.name,row.id));
  team.value=record?.team_id||'';form.append(field('Первичка',team));
 }
 form.append(field('Дата визита',date));
 const status=el('select');
 if(record){
  for(const [value,label] of Object.entries(statuses))status.add(new Option(label,value));
  status.value=record.status==='done'?'agreed':record.status;form.append(field('Статус',status));
 }
 const controls=el('div','','venue-edit-actions'),save=el('button',record?'Сохранить':'Закрепить','primary');save.type='submit';controls.append(save);
 if(record)controls.append(btn('Освободить площадку',()=>{if(confirm('Снять закрепление с площадки «'+place.title+'»?'))change(tables.visits+condition(place,record),'DELETE',undefined,'Площадка снова свободна.')}));
 form.append(controls);
 form.onsubmit=event=>{
  event.preventDefault();
  const payload={visit_on:date.value,status:record?status.value:'reserved',post_url:null,...(team?{team_id:team.value}:{})};
  if(record)change(tables.visits+condition(place,record),'PATCH',payload,'Изменения сохранены.');
  else change(tables.visits,'POST',{...payload,place_id:place.id,team_id:team?team.value:own},'Площадка закреплена.');
 };
 $('editTitle').textContent=place.title+' · '+place.area;$('editor').replaceChildren(form);$('editNotice').textContent='';
 if(!$('edit').open)$('edit').showModal();(team||date).focus();
}
function condition(p,b){return '?place_id=eq.'+encodeURIComponent(p.id)+'&team_id=eq.'+encodeURIComponent(b.team_id)+'&visit_on=eq.'+encodeURIComponent(b.visit_on)+'&status=eq.'+encodeURIComponent(b.status)}
async function change(path,method,payload,success){
 if(!session||busy)return;busy=true;const started=session, dialog=$('edit'), submit=dialog.querySelector('button[type="submit"]');
 if(submit)submit.disabled=true;$('editNotice').textContent='';
 try{
  const result=await query(path,method,payload);
  if(started!==session)return;
  if(dialog.open)dialog.close();
  await load(Array.isArray(result)&&result.length?success:'Запись уже изменилась. Проверьте список.');
 }catch(e){
  if(started!==session)return;
  if(e.status===401)reset('Сеанс истёк. Войдите снова.');
  else if(e.status===409){if(dialog.open)dialog.close();await load(path===tables.places?'Такая площадка уже есть.':'Площадка уже закреплена или запись изменилась. Проверьте список.')}
  else if(dialog.open)$('editNotice').textContent='Не удалось сохранить. Проверьте дату и попробуйте снова.';
  else notify('Не удалось сохранить. Попробуйте снова.');
 }finally{if(started===session)busy=false;if(submit)submit.disabled=false}
}
$('signin').onsubmit=async event=>{
 event.preventDefault();const submit=event.submitter, expected=stamp;
 const name=pending;submit.disabled=true;$('loginNotice').textContent='';
 try{
  const value=await query('/auth/v1/token?grant_type=password','POST',{email:$('email').value.trim(),password:$('password').value});
  if(expected!==stamp||!$('login').open)return;
  const m=value.user?.app_metadata||{};
  if(!value.access_token||!(m.kpo_role==='municipal_specialist'||(m.kpo_role==='curator'&&m.kpo_team_id))){
   $('loginNotice').textContent='Для этой учётной записи не назначен доступ.';return;
  }
  session=value.access_token;role=m.kpo_role;own=m.kpo_team_id||'';$('password').value='';$('login').close();
  $('state').value='';syncControls();
  if(await load()&&name){
   const target=data.find(p=>normalize(p.name)===normalize(name));
   if(target)edit(target);else notify('Этой площадки нет в актуальном списке. Выберите другую.');
  }
 }catch{if($('login').open)$('loginNotice').textContent='Войти не удалось. Проверьте почту и пароль.'}finally{submit.disabled=false}
};
$('addPlace').onsubmit=event=>{
 event.preventDefault();if(!admin())return;const input=event.currentTarget.elements.name, name=input.value.trim();
 if(name.length<3){notify('Введите название площадки.');return}
 change(tables.places,'POST',{name},'Площадка добавлена.');
};
for(const id of ['login','edit'])$(id).querySelector('[data-close]').onclick=()=>$(id).close();
$('login').addEventListener('close',()=>{$('password').value='';pending='';if(!session)stamp++});
$('refresh').onclick=()=>{if(!busy)load()};
$('showLogin').onclick=()=>showLogin();$('logout').onclick=()=>reset('Вы вышли.');
$('search').addEventListener('input',render);$('area').onchange=render;$('state').onchange=render;
syncControls();render();$('sourceList').hidden=true;$('filters').hidden=false;$('places').hidden=false;
