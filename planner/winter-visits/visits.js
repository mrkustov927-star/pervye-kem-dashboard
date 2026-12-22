'use strict';
const API='https://geiuieajngqmyrrlicwj.supabase.co', KEY='sb_publishable_xEcnwbpGP0QYiJ1KbuiNgA_euXS0Dgn';
const $=id=>document.getElementById(id);
const picked=new Set();
let quickSaving=false;
const panel=$('quickPanel');
const tables={places:'/rest/v1/kpo_winter_places',visits:'/rest/v1/kpo_winter_bookings',teams:'/rest/v1/kpo_specialist_teams'};
const statuses={reserved:'Закреплено, визит не согласован',agreed:'Визит согласован'};
const dates=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const from='2026-12-01',until='2027-01-14';
let session='', role='', own='', teams=[], data=null, pending='', pendingTeam='', myTeam='', choices=null, choiceStamp=0, stamp=0, busy=false, availabilityFailed=false;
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
function publicSource(){return choices?choices.places.map(identify):sample}
function fillSelect(select,placeholder,values){
 const previous=select.value;
 select.replaceChildren(new Option(placeholder,''),...values.map(v=>{const o=new Option(v.label,v.value);o.disabled=Boolean(v.disabled);return o}));
 if(values.some(v=>v.value===previous&&!v.disabled))select.value=previous;
}
function syncQuick(keepNotice=false){
 const teamList=admin()&&data?teams.map(t=>t.name):choices?.teams||[];
 fillSelect($('quickTeam'),'Выберите первичку',teamList.map(name=>({label:name,value:name})));
 if(session&&!admin()&&myTeam)$('quickTeam').value=myTeam;
 $('quickTeam').disabled=Boolean(session&&!admin());
 syncPicked();

}
function canPick(p){
 return !p.is_demo&&(session?Boolean(data&&!booking(p)):Boolean(choices&&!availabilityFailed&&!p.occupied));
}
function syncPanel(){
 const count=picked.size, notice=$('quickNotice').textContent;
 $('chosenCount').textContent=count?'Выбрано: '+count:'';
 $('chosenCount').title=[...picked].join(', ');
 $('clearPicked').hidden=!count;
 $('clearPicked').disabled=quickSaving;
 $('closeNotice').hidden=Boolean(count)||!notice||quickSaving;
 $('quickForm').hidden=!count;
 panel.hidden=!count&&!notice;
 $('quickNext').disabled=!count||quickSaving||(!session&&availabilityFailed)||!$('quickTeam').value;
}
function syncPicked(){
 const pool=session?(data||[]):publicSource();
 if(!quickSaving&&(session?Boolean(data):Boolean(choices&&!availabilityFailed))){
  const allowed=new Set(pool.filter(canPick).map(p=>p.name));
  for(const name of picked)if(!allowed.has(name))picked.delete(name);
 }
 for(const r of $('places').querySelectorAll('input[name="venueChoice"]')){
  r.checked=picked.has(r.value)&&!r.disabled;
 }
 syncPanel();
}
function drawMarker(place,info){
 const label=el('label','','venue-pick'), radio=el('input');
 radio.type='checkbox';radio.name='venueChoice';radio.value=place.name;radio.disabled=!canPick(place);
 radio.checked=picked.has(radio.value)&&!radio.disabled;
 radio.addEventListener('change',()=>{
  if(radio.disabled||quickSaving){radio.checked=picked.has(radio.value);return;}
  if(radio.checked && place.area==='Кемь' && /^(ПЧ|Пожарная часть)(?: \(|$)/i.test(place.name)){
   if(!confirm('В Кеми указаны «ПЧ» и «Пожарная часть». Вы уточнили у координатора, какую площадку выбрать?')){radio.checked=false;return}
  }
  if(radio.checked)picked.add(radio.value);else picked.delete(radio.value);
  $('quickNotice').textContent='';syncPanel();
 });
 label.append(radio,info);return label;
}
async function loadChoices(quiet=false){
 const id=++choiceStamp, token=session;
 try{
  const result=await query('/rest/v1/rpc/kpo_winter_choices');
  if(id!==choiceStamp||token!==session)return false;
  if(!Array.isArray(result.places)||!Array.isArray(result.teams))throw Error('Bad availability result');
  choices=result;availabilityFailed=false;myTeam=typeof result.my_team==='string'?result.my_team:'';
  syncControls();render();syncQuick(quiet);return true;
 }catch{
  if(id!==choiceStamp||token!==session)return false;
  if(!session){availabilityFailed=true;syncControls();render();}return false;
 }
}
function syncControls(){
 const oldArea=$('area').value, areas=[...known];
 if(admin()&&data?.some(p=>p.is_demo))areas.push('Учебные площадки');
 if((data||publicSource()).some(p=>p.area==='Другие площадки'))areas.push('Другие площадки');
 $('area').replaceChildren(new Option('Все населённые пункты',''),...areas.map(a=>new Option(a,a)));
 if(areas.includes(oldArea))$('area').value=oldArea;
 $('stateFilter').hidden=false;$('refresh').hidden=false;
 $('state').disabled=session?!Array.isArray(data):!choices||availabilityFailed;
 if(!session&&availabilityFailed)$('state').value='';
 const availability=$('availability');
 availability.dataset.state=!session&&availabilityFailed?'error':'';
 availability.textContent=session?'':availabilityFailed?(choices?'Не удалось обновить статусы. Показаны последние данные; выбор временно недоступен.':'Статусы пока недоступны. Этот список не означает, что площадки свободны. Нажмите «Обновить».'):!choices?'Проверяем, какие площадки уже заняты…':'';
 $('state').querySelector('[value="mine"]').hidden=!session||admin();
 $('state').querySelector('[value="booked"]').hidden=Boolean(session&&!admin());
 if(!session&&$('state').value==='mine')$('state').value='';
 $('admin').hidden=!admin();$('reviewPanel').hidden=!admin();$('showProposal').hidden=!admin();$('logout').hidden=!session;$('showLogin').hidden=Boolean(session);
 $('visibility').textContent=session?'«Закреплено» означает, что площадку выбрали. Визит нужно согласовать отдельно.':'Свободную организацию можно закрепить без входа: только учреждение из списка и дата. Не передавайте персональные данные.';
}
function render(){
 const area=$('area').value, state=$('state').value, terms=normalize($('search').value).split(/\s+/).filter(Boolean);
 const matched=(session?(data||[]):publicSource()).filter(p=>{
  if(p.is_demo&&!(admin()&&area==='Учебные площадки'))return false;
  if(area&&p.area!==area)return false;
  if(!terms.every(term=>normalize(p.name).includes(term)))return false;
  const b=booking(p), occupied=session?Boolean(b):p.occupied===true;
  return state==='free'?!occupied:state==='mine'?b?.team_id===own:state==='booked'?occupied:true;
 });
 const scrollTop=window.scrollY;
 $('places').replaceChildren();
 const groups=new Map();
 for(const p of matched){if(!groups.has(p.area))groups.set(p.area,[]);groups.get(p.area).push(p)}
 for(const [name,items] of groups){
  const section=el('section','','venue-group'),list=el('ul');section.append(el('h3',name),list);
  for(const place of items)list.append(renderRow(place,booking(place)));
  $('places').append(section);
 }
 if(!matched.length)$('places').append(el('p',session&&!data?'Площадки пока не загрузились.':'Ничего не найдено. Измените поиск или фильтры.','venue-empty'));
 const occupiedCount=matched.filter(p=>session?Boolean(booking(p)):p.occupied===true).length;
 $('matchCount').textContent='Найдено: '+matched.length+((session&&data||!session&&choices&&!availabilityFailed)?' · Занято: '+occupiedCount:'');
 syncPicked();
 if(window.scrollY!==scrollTop)window.scrollTo({top:scrollTop,behavior:'instant'});
}
function renderRow(place,b){
 const li=el('li','','venue-row'), info=el('div');
 info.append(el('div',place.title,'venue-name'));
 if(!session){
  if(place.occupied===true){li.classList.add('venue-busy');info.append(el('p','Занято','venue-meta venue-chip occupied'));}
  li.append(drawMarker(place,info));
  return li;
 }
 const status=b?.status==='done'?'agreed':b?.status||'free';
 const meta=el('div','','venue-meta'), message=status==='agreed'?'Визит согласован':status==='reserved'?'Закреплено':'Свободно';
 meta.append(el('span',message,'venue-chip '+status));
 if(b){li.classList.add('venue-busy');meta.append(el('span',[b.team_name,datesLabel(b.visit_on)||'Дата не указана'].filter(Boolean).join(' · ')));}
 info.append(meta);
 if(place.is_demo)li.append(info);
 else li.append(drawMarker(place,info));
 if((b&&(b.team_id===own||admin()))||(place.is_demo&&admin()))li.append(btn(b?'Изменить':'Закрепить',()=>edit(place)));
 return li;
}
function showLogin(name='',team=''){
 pending=name;pendingTeam=team;$('selectionNote').textContent=name?'Вы выбрали: '+(team?team+' · ':'')+name:'Служебный вход только для владельца сайта.';
 $('selectionNote').hidden=false;$('loginNotice').textContent='';
 if(!$('login').open)$('login').showModal();$('email').focus();
}
function reset(message=''){
 picked.clear();session='';role='';own='';teams=[];data=null;myTeam='';stamp++;busy=false;pending='';pendingTeam='';
 for(const id of ['edit','login'])if($(id).open)$(id).close();
 $('editor').replaceChildren();$('password').value='';$('state').value='';$('proposalRows').replaceChildren();$('proposalCount').textContent='';$('reviewNotice').textContent='';$('reviewPanel').open=false;
 syncControls();render();syncQuick();notify(message);loadChoices();
}
async function load(message='',quiet=false){
 if(!session)return false;
 const version=++stamp;if(!quiet)notify('Загружаем площадки…');
 try{
  const rows=await query(tables.places+'?select=id,name,is_demo,kpo_winter_bookings(place_id,team_id,team_name,visit_on,status)&order=is_demo.asc,name.asc');
  const list=admin()&&(!quiet||!teams.length)?await query(tables.teams+'?select=id,name&order=name'):null;
  if(version!==stamp)return false;
  data=rows.map(identify);if(list)teams=list;
  syncControls();render();syncQuick(quiet);if(!quiet)notify(message);return true;
 }catch(e){
  if(version!==stamp)return false;
  if(e.status===401)reset('Сеанс истёк. Войдите снова.');else if(!quiet)notify('Не удалось обновить список. Нажмите «Обновить».');return false;
 }
}
function edit(place,preferredTeam=''){
 const record=booking(place);
 if(!session||!data)return;
 if(record&&record.team_id!==own&&!admin()){notify('Эту площадку уже закрепила другая первичка. Выберите свободную.');return}
 const form=el('form'), date=el('input');date.type='date';date.min=from;date.max=until;date.value=record?.visit_on||'';
 let team;
 if(admin()){
  team=el('select');team.required=true;team.add(new Option('Выберите первичку',''));
  for(const row of teams)team.add(new Option(row.name,row.id));
  team.value=record?.team_id||teams.find(t=>normalize(t.name)===normalize(preferredTeam))?.id||'';form.append(field('Первичка',team));
 }
 form.append(field('Дата визита (необязательно)',date));
 let replacement=place.id;
 if(record&&!place.is_demo){
  const candidates=(data||[]).filter(p=>p.id!==place.id&&canPick(p));
  if(candidates.length){
   const expand=el('details','','venue-move'), title=el('summary','Заменить организацию');
   const explanation=el('p','При замене прежняя площадка освободится, а визит в новую нужно будет согласовать.','hint');
   const options=el('div','','venue-move-options');
   for(const p of [place,...candidates]){
    const marker=el('input');marker.type='radio';marker.name='replacementVenue';marker.value=p.id;marker.checked=p.id===place.id;
    marker.addEventListener('change',()=>{replacement=p.id;status.disabled=replacement!==place.id;});
    options.append(field(p.name+(p.id===place.id?' (сейчас)':''),marker));
   }
   expand.append(title,explanation,options);form.append(expand);
  }
 }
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
  const moved=replacement!==place.id;
  const payload={visit_on:date.value||null,status:record&&!moved?status.value:'reserved',post_url:null,...(team?{team_id:team.value}:{}),...(moved?{place_id:replacement}:{})};
  if(record)change(tables.visits+condition(place,record),'PATCH',payload,moved?'Организация заменена. Согласуйте новый визит.':'Изменения сохранены.');
  else change(tables.visits,'POST',{...payload,place_id:place.id,team_id:team?team.value:own},'Площадка закреплена.');
 };
 $('editTitle').textContent=place.title+' · '+place.area;$('editor').replaceChildren(form);$('editNotice').textContent='';
 if(!$('edit').open)$('edit').showModal();(team||date).focus();
}
function condition(p,b){return '?place_id=eq.'+encodeURIComponent(p.id)+'&team_id=eq.'+encodeURIComponent(b.team_id)+'&visit_on='+(b.visit_on?'eq.'+encodeURIComponent(b.visit_on):'is.null')+'&status=eq.'+encodeURIComponent(b.status)}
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
 const name=pending, chosenTeam=pendingTeam;submit.disabled=true;$('loginNotice').textContent='';
 try{
  const value=await query('/auth/v1/token?grant_type=password','POST',{email:$('email').value.trim(),password:$('password').value});
  if(expected!==stamp||!$('login').open)return;
  const m=value.user?.app_metadata||{};
  if(!value.access_token||!(m.kpo_role==='municipal_specialist'||(m.kpo_role==='curator'&&m.kpo_team_id))){
   $('loginNotice').textContent='Для этой учётной записи не назначен доступ.';return;
  }
  session=value.access_token;role=m.kpo_role;own=m.kpo_team_id||'';$('password').value='';$('login').close();
  $('state').value='';syncControls();render();syncQuick();
  const [ready,checks]=await Promise.all([load(),loadChoices()]);if(admin())loadProposals();
  if(ready&&name){
   if(!admin()&&chosenTeam&&(!checks||normalize(myTeam)!==normalize(chosenTeam))){
    notify(checks?'Вы вошли от другой первички. Выберите организацию заново для своей первички.':'Не удалось подтвердить выбранную первичку. Выберите площадку из списка ниже.');return;
   }
   const target=data.find(p=>normalize(p.name)===normalize(name));
   if(target)edit(target,chosenTeam);else notify('Этой площадки нет в актуальном списке. Выберите другую.');
  }
 }catch{if($('login').open)$('loginNotice').textContent='Войти не удалось. Проверьте почту и пароль.'}finally{submit.disabled=false}
};
$('addPlace').onsubmit=event=>{
 event.preventDefault();if(!admin())return;const input=event.currentTarget.elements.name, name=input.value.trim();
 if(name.length<3){notify('Введите название площадки.');return}
 change(tables.places,'POST',{name},'Площадка добавлена.');
};
function reviewMessage(value){$('reviewNotice').textContent=value}
async function loadProposals(message=''){
 if(!admin()||!session)return;
 const token=session;
 try{
  const rows=await query('/rest/v1/kpo_winter_proposals?select=id,venue_name,place_area&status=eq.pending&order=submitted_at.asc&limit=100');
  if(session!==token||!admin())return;
  $('proposalCount').textContent=rows.length?'('+rows.length+')':'';
  $('proposalRows').replaceChildren(...rows.map(row=>{
   const item=el('li','','proposal-row'),actions=el('div','','venue-edit-actions');
   item.append(el('span',row.venue_name+' · '+row.place_area));
   for(const [decision,label] of [['approved','Одобрить'],['rejected','Отклонить']]){
    const action=btn(label,async()=>{
     for(const b of actions.querySelectorAll('button'))b.disabled=true;
     try{
      const result=await query('/rest/v1/rpc/kpo_winter_review_proposal','POST',{proposal_id:row.id,decision});
      if(session!==token||!admin())return;
      if(result==='approved')await Promise.all([load(),loadChoices()]);
      await loadProposals(result==='approved'?'Площадка добавлена в список.':result==='rejected'?'Предложение отклонено.':'Предложение уже обработано или нет доступа.');
     }catch{if(session===token)reviewMessage('Не удалось сохранить решение. Попробуйте ещё раз.');}
     finally{for(const b of actions.querySelectorAll('button'))b.disabled=false;}
    },decision==='approved'?'primary':'');actions.append(action);
   }
   item.append(actions);return item;
  }));
  reviewMessage(message||(!rows.length?'Предложений на проверке пока нет.':''));
 }catch{if(session===token&&admin())reviewMessage('Не удалось загрузить предложения. Сверните и снова откройте этот блок.');}
}
$('reviewPanel').addEventListener('toggle',()=>{if($('reviewPanel').open)loadProposals()});
function syncProposalArea(){
 const other=$('proposedArea').value==='other';$('proposalOtherLabel').hidden=!other;$('proposalOther').required=other;
}
$('proposedArea').onchange=syncProposalArea;
$('showProposal').onclick=()=>{
 if(!admin())return;
 $('proposalNotice').textContent='';if(!$('proposal').open)$('proposal').showModal();$('proposedName').focus();
};
$('proposePlace').onsubmit=async e=>{
 e.preventDefault();if(!admin())return;const button=e.submitter, n=$('proposedName').value.trim();
 const locality=$('proposedArea').value==='other'?$('proposalOther').value.trim():$('proposedArea').value;
 button.disabled=true;$('proposalNotice').textContent='Отправляем предложение…';
 try{
  const result=await query('/rest/v1/rpc/kpo_winter_propose','POST',{org_name:n,locality});
  if(result==='submitted'||result==='pending'){
   $('proposePlace').reset();syncProposalArea();$('proposal').close();
   $('quickNotice').textContent=result==='submitted'?'Предложение отправлено. После проверки организация появится в списке.':'Такое предложение уже на проверке.';
   if(admin())loadProposals();
  }else if(result==='listed')$('proposalNotice').textContent='Организация уже есть в списке. Найдите её через поиск.';
  else $('proposalNotice').textContent='Проверьте название и населённый пункт. Не указывайте телефоны, почту и ссылки.';
 }catch{$('proposalNotice').textContent='Не удалось отправить. Попробуйте ещё раз.';}finally{button.disabled=false}
};
for(const id of ['login','edit','proposal'])$(id).querySelector('[data-close]').onclick=()=>$(id).close();
$('login').addEventListener('close',()=>{$('password').value='';pending='';pendingTeam='';if(!session)stamp++});
$('refresh').onclick=()=>{if(!busy&&!quickSaving){if(session){load();if(admin())loadProposals();}else loadChoices();}};
$('quickTeam').addEventListener('change',syncPicked);
$('quickDate').addEventListener('input',syncPicked);
$('clearPicked').onclick=()=>{if(quickSaving)return;picked.clear();$('quickNotice').textContent='';syncPicked();};
$('closeNotice').onclick=()=>{$('quickNotice').textContent='';syncPanel();};
new MutationObserver(syncPanel).observe($('quickNotice'),{childList:true,characterData:true,subtree:true});
$('quickForm').onsubmit=async event=>{
 event.preventDefault();
 if(quickSaving)return;
 const team=$('quickTeam').value, date=$('quickDate').value||null, token=session;
 const pool=session?(data||[]):publicSource();
 const names=[...picked].filter(name=>pool.some(p=>p.name===name&&canPick(p)));
 if(!team||!names.length||session&&!admin()&&normalize(myTeam)!==normalize(team))return;
 quickSaving=true;
 $('quickNotice').textContent='Закрепляем: '+names.length+'…';syncPanel();
 const saved=[],occupied=[],failed=[];
 try{
  for(const name of names){
   if(token!==session)break;
   try{
    const result=await query('/rest/v1/rpc/kpo_winter_reserve','POST',{venue_name:name,branch_name:team,chosen_date:date});
    if(result==='reserved'){saved.push(name);picked.delete(name);}
    else if(result==='occupied'){occupied.push(name);picked.delete(name);}
    else failed.push(name);
   }catch{failed.push(name);}
  }
  if(token===session){
   await Promise.all([loadChoices(true),...(session?[load('',true)]:[])]);
   if(!failed.length&&!picked.size)$('quickDate').value='';
   $('quickNotice').textContent=[
    saved.length===1?'Закреплено: '+saved[0]+'.':saved.length?'Закреплено площадок: '+saved.length+'.':'',
    occupied.length?'Уже заняты: '+occupied.join(', ')+'.':'',
    failed.length?'Не удалось подтвердить: '+failed.join(', ')+'. Проверьте статус перед повтором.':''
   ].filter(Boolean).join(' ');
  }
 }finally{quickSaving=false;syncPicked();}
};
let refreshing=false;
async function refreshVisible(){
 if(document.hidden||refreshing||busy||quickSaving||['login','edit','proposal'].some(id=>$(id).open))return;
 if(['quickTeam','quickDate','area','state'].includes(document.activeElement?.id)||document.activeElement?.name==='venueChoice')return;
 refreshing=true;
 try{if(session)await load('',true);else await loadChoices(true);}
 finally{refreshing=false;}
}
document.addEventListener('visibilitychange',refreshVisible);
window.addEventListener('focus',refreshVisible);
window.setInterval(refreshVisible,30000);
$('showLogin').onclick=()=>showLogin();$('logout').onclick=()=>reset('Вы вышли.');
$('search').addEventListener('input',render);$('area').onchange=render;$('state').onchange=render;
syncControls();render();syncQuick();$('sourceList').hidden=true;$('filters').hidden=false;$('places').hidden=false;$('quickBox').hidden=false;loadChoices();
