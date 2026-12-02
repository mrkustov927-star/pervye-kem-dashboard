'use strict';
const API='https://geiuieajngqmyrrlicwj.supabase.co', KEY='sb_publishable_xEcnwbpGP0QYiJ1KbuiNgA_euXS0Dgn';
const $=id=>document.getElementById(id);
let token='',requestId=0;
async function request(path,options={},session=''){
 const response=await fetch(API+path,{...options,headers:{apikey:KEY,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session}:{})},cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!response.ok){const e=Error('Не удалось открыть рекомендации. Проверьте доступ или войдите снова.');e.status=response.status;throw e}
 return response.json();
}
function add(tag,text){const item=document.createElement(tag);item.textContent=text;return item}
function logout(msg=''){
 token='';requestId++;$('password').value='';$('actions').replaceChildren();$('notice').textContent='';
 $('workspace').hidden=true;$('logout').hidden=true;$('login').hidden=false;$('loginMessage').textContent=msg;
}
async function load(){
 const ownToken=token,id=++requestId;if(!ownToken)return;
 $('refresh').disabled=true;$('notice').textContent='Загружаем рекомендации…';
 try{
  const rows=await request('/rest/v1/kpo_curator_actions?select=task_number,action_text,updated_at&order=updated_at.desc',{},ownToken);
  if(id!==requestId)return;
  $('actions').replaceChildren();
  for(const row of rows){const item=document.createElement('article');item.className='action-card';item.append(add('strong','Задание № '+row.task_number),add('p',row.action_text),add('small',new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeZone:'Europe/Moscow'}).format(new Date(row.updated_at))));$('actions').append(item)}
  $('notice').textContent=rows.length?'Рекомендаций: '+rows.length:'Для вашей первички пока нет опубликованных рекомендаций.';
 }catch(error){if(id!==requestId)return;if(error.status===401||error.status===403)logout('Сеанс недействителен. Войдите снова.');else $('notice').textContent='Не удалось обновить рекомендации. Попробуйте ещё раз.'}
 finally{if(id===requestId)$('refresh').disabled=false}
}
$('loginForm').onsubmit=async event=>{
 event.preventDefault();const button=event.submitter;button.disabled=true;$('loginMessage').textContent='';
 try{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('email').value.trim(),password:$('password').value})});
  const role=result.user?.app_metadata;
  if(role?.kpo_role!=='curator'||!role.kpo_team_id||!result.access_token)throw Error('К этой учётной записи не прикреплена первичка. Обратитесь к муниципальному специалисту.');
  token=result.access_token;$('password').value='';$('login').hidden=true;$('logout').hidden=false;$('workspace').hidden=false;await load();
 }catch(error){$('loginMessage').textContent=error.status?'Не удалось войти. Проверьте почту, пароль и доступ.':error.message}
 finally{button.disabled=false}
};
$('logout').onclick=()=>logout();$('refresh').onclick=load;
