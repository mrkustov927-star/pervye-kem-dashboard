(() => {
  "use strict";
  const KEY="kem:calendar-reminders:v1";
  const BASE=new URL("./",location.href);
  const TZ=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"});
  const pretty=new Intl.DateTimeFormat("ru-RU",{timeZone:"Europe/Moscow",day:"numeric",month:"short",year:"numeric"});
  const moscowDay=ms=>{const p=Object.fromEntries(TZ.formatToParts(ms).map(x=>[x.type,x.value]));return [p.year,p.month,p.day].join("-")};
  const dateOK=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T12:00:00+03:00"))&&moscowDay(Date.parse(s+"T12:00:00+03:00"))===s;
  const at9=(date,offset=0)=>Date.parse(date+"T09:00:00+03:00")-offset*86400000;
  const eligible=(row,now)=>dateOK(row.date)&&!row.sent&&row.at<=now&&row.date>=moscowDay(now);
  const keyOf=(id,date)=>id+"|"+date;
  const validId=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
  const linkFor=(id,date)=>{const u=new URL("calendar.html",BASE);if(validId(id)){u.searchParams.set("card",id);if(dateOK(date))u.searchParams.set("date",date)}u.hash="calendar";return u.href};
  function read(){
    try {
      const data=JSON.parse(localStorage.getItem(KEY)||"[]");
      return Array.isArray(data)?data.filter(x=>x&&validId(x.id)&&dateOK(x.date)&&[0,1].includes(x.offset)&&x.at===at9(x.date,x.offset)&&typeof x.title==="string"&&typeof x.label==="string").slice(-100):[];
    } catch {return []}
  }
  function save(rows){try{localStorage.setItem(KEY,JSON.stringify(rows.slice(-100)));return true}catch{return false}}
  const withLock=work=>navigator.locks?.request?navigator.locks.request(KEY,work):Promise.resolve().then(work);
  let approvedWorker=null;
  function permission(){return typeof Notification==="undefined"?"unsupported":Notification.permission}
  function worker(){
    if(!navigator.serviceWorker)return Promise.resolve(null);
    if(!approvedWorker)approvedWorker=navigator.serviceWorker.register(new URL("calendar-reminders-sw.js",BASE)).catch(()=>null);
    return approvedWorker;
  }
  async function systemNotice(title,body,href,tag){
    if(permission()!=="granted")return false;
    try{
      const n=new Notification(title,{body,tag});
      n.onclick=()=>{window.focus();location.assign(href);n.close()};
      return true;
    }catch{}
    try{
      const reg=await worker();
      if(reg?.active){await reg.showNotification(title,{body,tag,data:{href}});return true}
    }catch{}
    return false;
  }
  function pageNotice(title,body,href){
    let list=document.querySelector("#kemReminderInbox");
    if(!list){list=document.createElement("aside");list.id="kemReminderInbox";list.className="kem-reminder-inbox";list.setAttribute("aria-label","Напоминания календаря");list.setAttribute("aria-live","polite");document.body.append(list)}
    const note=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("p"),close=document.createElement("button");
    h.textContent=title;p.textContent=body;close.type="button";close.textContent="Закрыть";close.addEventListener("click",()=>note.remove());
    note.append(h,p);
    if(href){const a=document.createElement("a");a.href=href;a.textContent="Открыть карточку";note.append(a)}
    note.append(close);list.append(note);while(list.children.length>3)list.firstElementChild.remove();
  }
  let checking=false;
  async function tick(){
    if(checking)return;checking=true;
    try{
      const deliveries=await withLock(()=>{
        const now=Date.now(), current=moscowDay(now), rows=read(), kept=[], due=[];
        for(const row of rows){
          if(row.date<current)continue;
          if(eligible(row,now)){due.push(row);kept.push({...row,sent:now})}else kept.push(row);
        }
        if(kept.length!==rows.length||due.length){if(!save(kept))return []; }
        return due;
      });
      for(const row of deliveries){
        const when=row.date===moscowDay(Date.now())?"Сегодня":"Завтра";
        const body=when+" · "+row.label+" · "+row.title;
        const href=linkFor(row.id,row.date);
        pageNotice("Напоминание календаря",body,href);
        await systemNotice("Напоминание календаря",body,href,"kem:"+keyOf(row.id,row.date));
      }
    } catch {} finally {checking=false}
  }
  function mount(root,item){
    if(!root||!validId(item.id)||!Array.isArray(item.dates))return;
    const dates=item.dates.filter(x=>dateOK(x.date)&&x.date>=moscowDay(Date.now()));
    if(!dates.length)return;
    root.innerHTML='<details class="kem-reminder"><summary>Напомнить</summary><div class="kem-reminder-body"><p>Напоминание сохранится в этом браузере. Оно сработает, пока вкладка сайта открыта и браузер её не приостановил.</p><div class="kem-reminder-fields"><label>Дата<select data-kr-date></select></label><label>Когда напомнить<select data-kr-time><option value="1">За день, в 09:00 мск</option><option value="0">В день срока, в 09:00 мск</option></select></label></div><div class="kem-reminder-buttons"><button type="button" data-kr-save>Сохранить</button><button type="button" data-kr-delete hidden>Убрать напоминание</button></div><p class="kem-reminder-status" data-kr-status role="status"></p><div class="kem-reminder-device"><button type="button" data-kr-enable>Включить уведомления устройства</button><button type="button" data-kr-test hidden>Проверить уведомление</button><p data-kr-device aria-live="polite"></p></div></div></details>';
    const q=s=>root.querySelector(s), date=q("[data-kr-date]"), time=q("[data-kr-time]"), saveButton=q("[data-kr-save]"), del=q("[data-kr-delete]"), status=q("[data-kr-status]"), enable=q("[data-kr-enable]"), test=q("[data-kr-test]"), device=q("[data-kr-device]");
    for(const row of dates){const o=document.createElement("option");o.value=row.date;o.textContent=pretty.format(at9(row.date))+" · "+row.label;date.append(o)}
    if(dates.some(x=>x.date===item.preferred))date.value=item.preferred;
    function refreshDevice(message){
      const perm=permission();enable.hidden=perm==="granted"||perm==="unsupported"||perm==="denied";test.hidden=perm!=="granted";
      device.textContent=message??(perm==="granted"?"Уведомления устройства разрешены.":perm==="denied"?"Браузер заблокировал уведомления устройства. Напоминания будут видны на сайте.":perm==="unsupported"?"Этот браузер не поддерживает уведомления устройства. Напоминания будут видны на сайте.":"Без разрешения напоминания будут видны только на сайте.");
    }
    function refresh(message){
      const now=Date.now(), d=date.value, current=read().find(r=>keyOf(r.id,r.date)===keyOf(item.id,d));
      for(const o of time.options)o.disabled=at9(d,Number(o.value))<=now;
      if(current&&!current.sent&&at9(d,current.offset)>now)time.value=String(current.offset);
      else if(time.selectedOptions[0]?.disabled)time.value=[...time.options].find(o=>!o.disabled)?.value??"";
      del.hidden=!current;saveButton.disabled=!time.value;
      status.textContent=message??(current?(current.sent?"Напоминание уже показано.":("Сохранено: "+(current.offset?"за день":"в день срока")+", в 09:00 мск.")):saveButton.disabled?"Оба времени для этой даты уже прошли.":"");
    }
    date.addEventListener("change",()=>refresh());
    saveButton.addEventListener("click",async()=>{
      const d=date.value, offset=Number(time.value), match=dates.find(x=>x.date===d);
      if(!match||!time.value||at9(d,offset)<=Date.now()){refresh();return}
      const ok=await withLock(()=>save(read().filter(r=>keyOf(r.id,r.date)!==keyOf(item.id,d)).concat({id:item.id,date:d,title:String(item.title).slice(0,250),label:String(match.label).slice(0,120),offset,at:at9(d,offset),sent:0}))).catch(()=>false);
      refresh(ok?undefined:"Не удалось сохранить. Проверьте настройки хранения данных в браузере.");
    });
    del.addEventListener("click",async()=>{
      const d=date.value,ok=await withLock(()=>save(read().filter(r=>keyOf(r.id,r.date)!==keyOf(item.id,d)))).catch(()=>false);
      refresh(ok?"Напоминание удалено.":"Не удалось удалить напоминание.");
    });
    enable.addEventListener("click",async()=>{
      try{await Notification.requestPermission();if(permission()==="granted")void worker();refreshDevice()}catch{refreshDevice("Не удалось включить системные уведомления. Напоминания будут видны на сайте.")}
    });
    test.addEventListener("click",async()=>{
      const shown=await systemNotice("Проверка уведомлений","Так будет выглядеть напоминание от календаря.",linkFor(item.id,date.value),"kem:test");
      refreshDevice(shown?"Тестовое уведомление отправлено.":"Системное уведомление не появилось. Проверьте разрешения браузера и устройства.");
    });
    refresh();refreshDevice();
  }
  window.KemCalendarReminders={mount};
  window.addEventListener("focus",tick);
  window.addEventListener("pageshow",tick);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()});
  window.setInterval(tick,30000);
})();