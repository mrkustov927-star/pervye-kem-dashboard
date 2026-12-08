(()=>{
 "use strict";
 const $=id=>document.getElementById(id), frame=$("visualFrame"), workspace=$("visualWorkspace");
 const edit=$("visualDialog"), library=$("visualList"), form=$("visualForm");
 const fields=["title","short","type","category","start","eventDate","deadline","reportDeadline","steps","hashtags"];
 const moments=new Set(["start","eventDate","deadline","reportDeadline"]);
 let backend=null, ready=false, original=null, changed=false, busy=false, generation=0;
 const version=new URL(document.currentScript.src).searchParams.get("v")||"visual1";
 const post=data=>frame.contentWindow?.postMessage(data,location.origin);
 const eligible=i=>i&&i.archived!==true&&i.status!=="draft"&&i.visible!==false;
 const current=()=>backend?.getData()?.items||[];
 const message=s=>{$("visualMessage").textContent=s;};
 const status=s=>{$("visualStatus").textContent=s;};
 const value=(i,key)=>Array.isArray(i?.[key])?i[key].join(key==="hashtags"?" ":"\n"):i?.[key]??"";
 const normalized=(s,key)=>key==="steps"?s.split("\n").map(x=>x.trim()).filter(Boolean):
  key==="hashtags"?s.split(/[\s,]+/).filter(Boolean):moments.has(key)?s||null:s;
 function sendPreview(){
  if(!backend||!ready)return;
  const d=backend.getData();
  const items=(d.items||[]).filter(eligible);
  const ids=new Set(items.map(i=>i.id));
  const documents=(d.documents||[]).filter(x=>!x.itemId||ids.has(x.itemId));
  post({type:"kem-visual-data",data:{meta:d.meta||{},items,documents,updates:[]}});
 }
 function canClose(){return !busy&&(!changed||confirm("Закрыть карточку без сохранения?"));}
 function closeEdit(force=false){
  if(edit.open&&(force||canClose())){edit.close();changed=false;original=null;}
 }
 function close(){
  backend=null;generation++;busy=false;changed=false;ready=false;
  closeEdit(true);if(library.open)library.close();
  frame.removeAttribute("src");workspace.hidden=true;
 }
 function open(api){
  backend=api;workspace.hidden=false;status("Загружаем вид страницы…");
  if(!frame.hasAttribute("src")){ready=false;frame.src="../calendar.html?visualEditor=1&editorRevision="+encodeURIComponent(version);}
  else sendPreview();
 }
 function editItem(item=null){
  if(!backend||busy)return;
  if(edit.open&&!canClose())return;
  original=item?structuredClone(item):null;
  changed=false;form.reset();message("");
  $("visualTitle").textContent=item?"Редактировать карточку":"Новая карточка";
  for(const key of fields)form.elements[key].value=key==="type"&&!item?"action":value(item,key);
  $("visualExtra").open=false;
  const arch=item?.archived===true;
  $("visualArchive").hidden=!item;
  $("visualArchive").textContent=arch?"Вернуть из архива":"Убрать с сайта";
  $("visualFull").hidden=false;
  $("visualSave").textContent=arch?"Сохранить в архиве":item&&!eligible(item)?"Опубликовать карточку":"Опубликовать";
  $("visualItemHint").textContent=arch?"Карточка скрыта. Чтобы снова показать её, нажмите «Вернуть из архива».":"Изменения попадут на сайт только после нажатия «Опубликовать».";
  $("visualCategories").replaceChildren(...[...new Set(current().map(i=>i.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ru")).map(x=>new Option(x,x)));
  if(library.open)library.close();
  if(!edit.open)edit.showModal();
  form.elements.title.focus();
 }
 function renderRows(){
  const query=$("visualSearch").value.trim().toLowerCase(), archive=$("visualFilter").value==="archived";
  $("visualRows").replaceChildren();
  const matches=current().filter(i=>(i.archived===true)===archive&&[i.title,i.category].some(x=>String(x||"").toLowerCase().includes(query)));
  for(const item of matches){
   const button=document.createElement("button"),title=document.createElement("strong"),desc=document.createElement("small");
   button.type="button";button.className="visual-row";title.textContent=item.title;
   desc.textContent=[item.category,item.archived?"Архив":item.status==="draft"?"Черновик":item.visible===false?"Скрыта":"Опубликована"].filter(Boolean).join(" · ");
   button.append(title,desc);button.onclick=()=>editItem(item);$("visualRows").append(button);
  }
  if(!matches.length)$("visualRows").textContent=archive?"В архиве ничего не найдено.":"Карточки не найдены.";
 }
 function toggleBusy(flag){
  busy=flag;
  for(const b of [ $("visualSave"),$("visualArchive"),$("visualFull"),$("visualDismiss") ])b.disabled=flag;
 }
 async function verifyPublic(result,item,serial){
  if(item.archived!==true&&!eligible(item))return;
  for(let attempt=0;attempt<4;attempt++){
   if(!backend||serial!==generation)return;
   try{
    const resp=await fetch("https://geiuieajngqmyrrlicwj.supabase.co/functions/v1/kpo-gateway/content",{cache:"no-store",signal:AbortSignal.timeout(6000)});
    const d=(await resp.json()).data;
    if(d?.meta?.updatedAt===result.updatedAt){
     if(backend&&serial===generation)status(item.archived?"Карточка убрана с сайта.":"Изменения уже на сайте.");
     return;
    }
   }catch{}
   await new Promise(resolve=>setTimeout(resolve,2500));
  }
 }
 async function write(build){
  if(!backend||busy)return;
  const session=backend;toggleBusy(true);message("Сохраняем…");
  try{
   await session.refresh();
   if(backend!==session)return;
   const body=build();
   const result=await session.api(body);
   if(backend!==session)return;
   if(!result.ok||!result.item)throw Error("Сервер не подтвердил сохранение.");
   session.apply(result);
   const serial=++generation;
   closeEdit(true);sendPreview();renderRows();
   status(result.item.archived?"Карточка в архиве. Страница обновляется.":"Сохранено. Публичная страница обновляется.");
   verifyPublic(result,result.item,serial);
  }catch(error){if(backend===session)message(error.message||"Не удалось сохранить изменения.")}
  finally{toggleBusy(false);}
 }
 form.addEventListener("input",()=>{changed=true;});
 form.addEventListener("submit",e=>{
  e.preventDefault();
  const values={};
  for(const key of fields)values[key]=form.elements[key].value.trim();
  if(!values.title||!values.short){message("Укажите название и краткое описание.");return;}
  const baseline=original;
  write(()=>{
   const latest=baseline&&current().find(i=>i.id===baseline.id);
   if(baseline&&!latest)throw Error("Карточка больше недоступна. Откройте список заново.");
   if(latest&&Boolean(baseline.archived)!==Boolean(latest.archived))throw Error("Статус карточки изменился. Откройте её заново.");
   const next={...(latest||{priority:"normal",audience:["schools"]})};
   for(const key of fields){
    if(!baseline||values[key]!==String(value(baseline,key)).trim()){
     if(latest&&value(latest,key)!==value(baseline,key))throw Error("Эту карточку уже изменили. Откройте её заново, чтобы не перезаписать правки.");
     next[key]=normalized(values[key],key);
    }
   }
   if(!latest||!latest.archived){next.visible=true;if(!latest||latest.status==="draft")next.status="active";}
   if(!latest||latest.type!==next.type)next.calendarKind=next.type==="action"?"concept":next.type==="event"?"event":"task";
   return {action:"save-item",item:next};
  });
 });
 $("visualArchive").onclick=()=>{
  if(!original||busy)return;
  if(changed&&!confirm("Несохранённые правки будут отброшены. Продолжить?"))return;
  const id=original.id, wasArchived=Boolean(original.archived);
  if(!confirm(wasArchived?"Вернуть карточку из архива?":"Убрать карточку с сайта? Её можно будет вернуть из архива."))return;
  write(()=>{
   const latest=current().find(i=>i.id===id);
   if(!latest||Boolean(latest.archived)!==wasArchived)throw Error("Статус уже изменился. Откройте карточку заново.");
   return {action:wasArchived?"restore-item":"archive-item",id};
  });
 };
 $("visualDismiss").onclick=()=>closeEdit();
 edit.addEventListener("cancel",e=>{e.preventDefault();closeEdit();});
 $("visualListDismiss").onclick=()=>library.close();
 $("visualNew").onclick=()=>editItem();
 $("visualFind").onclick=()=>{renderRows();if(!library.open)library.showModal();$("visualSearch").focus();};
 $("visualSearch").oninput=renderRows;$("visualFilter").onchange=renderRows;
 function legacy(item){
  if(!backend||!canClose())return;
  const delegate=backend.legacy;close();delegate(item);
 }
 $("visualLegacy").onclick=()=>legacy();
 $("visualFull").onclick=()=>{
  if(original){legacy(original);return;}
  if(!backend||busy)return;
  const draft={priority:"normal",status:"active",visible:true,audience:["schools"]};
  for(const key of fields)draft[key]=normalized(form.elements[key].value.trim(),key);
  const delegate=backend.legacy;close();delegate(draft,true);
 };
 window.addEventListener("beforeunload",e=>{if(changed||busy){e.preventDefault();e.returnValue="";}});
 window.addEventListener("message",e=>{
  if(!backend||workspace.hidden||e.origin!==location.origin||e.source!==frame.contentWindow)return;
  const type=e.data?.type;
  if(type==="kem-visual-ready"){ready=true;status("");sendPreview();}
  if(type==="kem-visual-edit"&&typeof e.data.id==="string"){
   const item=current().find(x=>x.id===e.data.id);if(item)editItem(item);
  }
  if(type==="kem-visual-new")editItem();
  if(type==="kem-visual-error")status("Вид страницы не загрузился. Можно открыть расширенные настройки.");
 });
 window.KemVisualEditor={open,close};
})();
