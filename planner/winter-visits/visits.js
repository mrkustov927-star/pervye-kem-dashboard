'use strict';
const API='https://geiuieajngqmyrrlicwj.supabase.co', KEY='sb_publishable_xEcnwbpGP0QYiJ1KbuiNgA_euXS0Dgn';
const $=id=>document.getElementById(id);
const tables={places:'/rest/v1/kpo_winter_places',visits:'/rest/v1/kpo_winter_bookings',teams:'/rest/v1/kpo_specialist_teams'};
const statuses={reserved:'Закреплено, визит не согласован',agreed:'Визит согласован',done:'Поздравили'};
const dates=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const from='2026-12-01',until='2027-01-14', validPost=/^https:\/\/(vk\.ru|vk\.com)\/(wall-?[0-9]+_[0-9]+|[^/?#]+\?w=wall-?[0-9]+_[0-9]+)$/;
let session='',role='',own='',teams=[],stamp=0,busy=false;
const admin=()=>role==='municipal_specialist';
function el(tag,text='',cls=''){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function field(text,input){const label=el('label',text);label.append(input);return label}
function btn(text,handler){const e=el('button',text);e.type='button';e.addEventListener('click',handler);return e}
function notify(message){$('notice').textContent=message}
async function query(path,method='GET',data){
 const headers={apikey:KEY,...(session?{Authorization:'Bearer '+session}:{}),...(data?{'Content-Type':'application/json'}:{}),...(method!=='GET'?{Prefer:'return=representation'}:{})};
 const res=await fetch(API+path,{method,headers,cache:'no-store',body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(12000)});
 if(!res.ok){const e=new Error('Не удалось сохранить или загрузить данные.');e.status=res.status;throw e}
 return res.status===204?null:res.json();
}
function reset(message=''){
 session='';role='';own='';teams=[];stamp++;busy=false;
 $('workspace').hidden=true;$('logout').hidden=true;$('login').hidden=false;$('password').value='';
 $('places').replaceChildren();$('loginNotice').textContent=message;
}
function state(place,record){
 const card=el('article','','panel visit-card');
 card.append(el('h2',place.name));
 if(place.is_demo)card.append(el('p','Пробная площадка. Реального визита нет.','visit-trial'));
 if(record){
  card.append(el('p',statuses[record.status]),el('p',record.team_name+' · '+dates.format(new Date(record.visit_on+'T12:00:00Z'))));
  if(record.post_url&&validPost.test(record.post_url)){
   const a=el('a','Открыть итоговый пост');a.href=record.post_url;a.target='_blank';a.rel='noopener noreferrer';card.append(a);
  }
 }else card.append(el('p','Свободно'));
 if(!record||record.team_id===own||admin())card.append(editor(place,record));
 return card;
}
function editor(place,record){
 const form=el('form','','visit-form');
 const date=el('input');date.name='date';date.type='date';date.required=true;date.min=from;date.max=until;date.value=record?.visit_on||'';
 const status=el('select');
 for(const [value,label] of Object.entries(statuses))status.add(new Option(label,value));
 status.value=record?.status||'reserved';
 const post=el('input');post.type='url';post.maxLength=250;post.value=record?.post_url||'';post.placeholder='https://vk.ru/wall…';
 const postField=field('Ссылка на итоговый пост',post);
 const sync=()=>{postField.hidden=status.value!=='done';post.required=!postField.hidden};
 status.addEventListener('change',sync);sync();
 let team=null;
 if(admin()){
  team=el('select');team.required=true;team.add(new Option('Выберите первичку',''));
  for(const t of teams)team.add(new Option(t.name,t.id));
  team.value=record?.team_id||'';form.append(field('Первичка',team));
 }
 form.append(field('Дата визита',date));
 if(record)form.append(field('Статус',status),postField);
 const actions=el('div','','visit-actions'),save=el('button',record?'Сохранить':'Закрепить','primary');
 save.type='submit';actions.append(save);
 if(record)actions.append(btn('Снять закрепление',async()=>{if(confirm('Освободить площадку «'+place.name+'»?'))await change(tables.visits+condition(place,record),'DELETE',undefined,'Площадка снова свободна.')}));
 form.append(actions);
 form.onsubmit=event=>{
  event.preventDefault();
  const post_url=status.value==='done'?post.value.trim():null;
  if(post_url&&!validPost.test(post_url)){notify('Нужна прямая ссылка на запись ВКонтакте (vk.ru или vk.com).');post.focus();return}
  const data={visit_on:date.value,status:status.value,post_url,...(team?{team_id:team.value}:{})};
  if(record)change(tables.visits+condition(place,record),'PATCH',data,'Изменения сохранены.');
  else change(tables.visits,'POST',{place_id:place.id,team_id:team?team.value:own,...data},'Площадка закреплена. Теперь можно согласовать визит.');
 };
 return form;
}
function condition(place,record){return '?place_id=eq.'+encodeURIComponent(place.id)+'&team_id=eq.'+encodeURIComponent(record.team_id)+'&visit_on=eq.'+encodeURIComponent(record.visit_on)+'&status=eq.'+encodeURIComponent(record.status)}
async function load(message=''){
 if(!session)return;
 const id=++stamp;notify('Загружаем площадки…');
 try{
  const rows=await query(tables.places+'?select=id,name,is_demo,kpo_winter_bookings(place_id,team_id,team_name,visit_on,status,post_url)&order=is_demo.asc,name.asc');
  const adminTeams=admin()?await query(tables.teams+'?select=id,name&order=name'):null;
  if(id!==stamp)return;
  if(adminTeams)teams=adminTeams;
  $('places').replaceChildren(...rows.map(row=>state(row,Array.isArray(row.kpo_winter_bookings)?row.kpo_winter_bookings[0]:row.kpo_winter_bookings)));
  notify(message||(!rows.length?'Пока нет площадок.':''));
 }catch(e){
  if(id!==stamp)return;if(e.status===401)reset('Войдите снова.');else notify('Не удалось обновить список. Проверьте доступ и попробуйте ещё раз.');
 }
}
async function change(path,method,data,message){
 if(!session||busy)return;busy=true;const started=session;
 try{
  const result=await query(path,method,data);
  if(started!==session)return;
  await load(Array.isArray(result)&&result.length?message:'Запись уже изменилась. Проверьте обновлённый список.');
 }catch(e){
  if(started!==session)return;
  if(e.status===401)reset('Войдите снова.');
  else if(e.status===409)await load(path===tables.places?'Такая площадка уже есть.':'Эту площадку уже закрепили или запись изменилась. Проверьте список.');
  else notify('Сохранить не удалось. Проверьте права доступа, дату или ссылку и попробуйте снова.');
 }finally{if(started===session)busy=false}
}
$('signin').onsubmit=async event=>{
 event.preventDefault();const submit=event.submitter;submit.disabled=true;$('loginNotice').textContent='';
 try{
  const value=await query('/auth/v1/token?grant_type=password','POST',{email:$('email').value.trim(),password:$('password').value});
  const metadata=value.user?.app_metadata||{};
  if(!value.access_token||!(metadata.kpo_role==='municipal_specialist'||(metadata.kpo_role==='curator'&&metadata.kpo_team_id))){
   reset('Для этой учётной записи не назначена первичка или роль специалиста.');return;
  }
  session=value.access_token;role=metadata.kpo_role;own=metadata.kpo_team_id||'';$('password').value='';
  $('login').hidden=true;$('workspace').hidden=false;$('admin').hidden=!admin();$('logout').hidden=false;await load();
 }catch{reset('Войти не удалось. Проверьте почту и пароль.')}finally{submit.disabled=false}
};
$('addPlace').onsubmit=event=>{
 event.preventDefault();if(!admin())return;
 const input=event.currentTarget.elements.name;
 const name=input.value.trim();if(name.length<3){notify('Введите название площадки.');return}
 change(tables.places,'POST',{name},'Площадка добавлена.');
};
$('refresh').onclick=()=>{if(!busy)load()};
$('logout').onclick=()=>reset();
