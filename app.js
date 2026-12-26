(()=> {
  let D=(window.DASHBOARD_DATA&&typeof window.DASHBOARD_DATA==="object")
    ? window.DASHBOARD_DATA
    : {meta:{},items:[],documents:[],updates:[]};
  const santaId="russian-kids-santa-2026-2027", homeId="dec-2026-new-year-each-home";
  const isWinter=i=>[santaId,homeId].includes(i.id);
  const winterDates=i=>i.id===santaId
    ? [["Приём заявок","30 ноября 2026 – 11 января 2027"],["Проведение","1 декабря 2026 – 14 января 2027"],["Публикация","Отдельный срок в программе не указан"]]
    : [["Проведение","10 декабря 2026 – 11 января 2027"],["Публикация","Отдельный срок в рекомендациях не указан"]];
  const mapItems=d=>(Array.isArray(d.items)?d.items:[]).map(i=>{
    if(i.id!==santaId)return i;
    const [workshop,congratulations,trees]=i.formatDetails||[];
    const formats=workshop&&congratulations&&trees?[
      {...congratulations,name:"Российский детский Дед Мороз",actions:[
        ...congratulations.actions,
        "В заявке на платформе мастер-класс и поздравление можно выбрать как отдельные активности. Мастер-класс — это изготовление подарков своими руками. В муниципальной форме они не образуют два отдельных номера."
      ]}, trees, ...i.formatDetails.slice(3)
    ]:i.formatDetails;
    const registration="russian-kids-santa-registration-2026";
    return {...i,reportDeadline:"",calendarMap:{},formatDetails:formats,
      stages:[
        {id:"santa-application",itemId:registration,title:"Дед Мороз: подача заявок",start:"2026-11-30",end:"2027-01-11",kind:"registration"},
        {id:"santa-activities",title:"Дед Мороз: проведение мероприятий",start:"2026-12-01",end:"2027-01-14",kind:"concept"}
      ],
      publication:{...i.publication,deadline:"Отдельный срок для публикации не указан в федеральной программе и программе Карелии."}
    };
  });
  let items=mapItems(D);
  const visual=window.KEM_ADMIN_PREVIEW===true;
  const $=(s,r=document)=>r&&typeof r.querySelector==="function"?r.querySelector(s):null;
  const $$=(s,r=document)=>r&&typeof r.querySelectorAll==="function"?[...r.querySelectorAll(s)]:[];
  const run=(name,fn)=>{try{return fn()}catch(error){console.error("[dashboard] "+name,error);return null}};
  const moscowDay=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"});
  let todayMoscow=moscowDay.format(new Date());
  let now=new Date(todayMoscow+"T12:00:00");
  const monthNames=["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const monthShort=["янв","фев","мар","апр","май","июн","июл","авг","сен","окт","ноя","дек"];
  let currentFilter="all";
  let showFullCurrent=false;
  let currentYm=todayMoscow.slice(0,7);
  const requestedMonth=new URLSearchParams(location.search).get("month");
  let calendarMonth=/^\d{4}-(0[1-9]|1[0-2])$/.test(requestedMonth||"")?requestedMonth:currentYm;
  let lastFocused=null;

  const parseDate=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d||""))return null;const date=new Date(d+"T12:00:00");return Number.isNaN(date.getTime())?null:date};
  const days=d=>Math.round((parseDate(d)-now)/86400000);
  const monthEnd=m=>{if(!/^\d{4}-\d{2}$/.test(m||""))return null;const [y,n]=m.split("-").map(Number);return y+"-"+String(n).padStart(2,"0")+"-"+new Date(y,n,0).getDate()};
  const stagesFor=i=>Array.isArray(i.stages)?i.stages:[];
  const endDate=i=>{
    let raw=i.type==="event"?[i.eventDate||i.deadline||i.start]
      :i.type==="action"?[i.deadline||i.eventDate]
      :i.type==="task"?[i.deadline,i.reportDeadline,...(!i.deadline&&!i.reportDeadline?[i.eventDate]:[])]:[i.deadline,i.eventDate,i.reportDeadline];
    if(i.type!=="info")stagesFor(i).forEach(s=>{
      const month=s.monthEnd||s.monthStart;
      raw.push(s.end||s.start||(month&&i.deadline?.startsWith(month)?i.deadline:monthEnd(month)));
    });
    const dates=raw.map(parseDate).filter(Boolean);return dates.length?new Date(Math.max(...dates.map(d=>d.getTime()))):null;
  };
  const stageEnd=s=>s.end||s.start||monthEnd(s.monthEnd||s.monthStart);
  const futureStage=s=>!stageEnd(s)||stageEnd(s)>=todayMoscow;
  const expired=i=>i.status==="done"||(endDate(i)&&endDate(i)<now);
  const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c]));
  const fmt=d=>{const x=parseDate(d);return x?x.getDate()+" "+monthNames[x.getMonth()]:"Срок уточняется"};
  const fmtShort=d=>{const x=parseDate(d);return x?x.getDate()+" "+monthShort[x.getMonth()]:"—"};
  const typeLabel={task:"Задача",project:"Проект",action:"Акция",event:"Событие",info:"Информация"};
  const officialDedIds=new Set(["dec-2026-dobro-tvori","dec-2026-spasibo-geroyam","dec-2026-nash-zakon","dec-2026-new-year-each-home"]);
  const isDed=i=>i.type==="action"&&(i.isDed===true||officialDedIds.has(i.id)||/Движение Первых и Росдетцентр\s*·\s*рекомендации/i.test(i.source||""));
  const isPublic=i=>i.visible!==false&&i.status!=="draft"&&i.archived!==true;
  const pastCard=i=>expired(i)&&!reportPending(i);
  const pastDed=i=>isDed(i)&&pastCard(i);
  const dateKey=d=>d?d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"):null;
  const cutoff=i=>[dateKey(endDate(i)),parseDate(i.reportDeadline)?i.reportDeadline:null].filter(Boolean).sort().at(-1)||null;
  const isAutumnFinished=i=>{
    const date=cutoff(i);
    return Boolean(date&&date>="2026-09-01"&&date<="2026-11-30"&&pastCard(i));
  };
  const isPublicDocument=d=>d.itemId?items.some(i=>i.id===d.itemId&&isPublic(i)):Boolean(d.url);
  const reportPending=i=>i.status!=="done"&&Boolean(parseDate(i.reportDeadline)&&days(i.reportDeadline)>=0);
  const reminderLabel=e=>/^напоминание(?:\s|$)/i.test(String(e?.label||""));
  const nextDeadline=i=>{
    const dates=[i.deadline,i.taskDeadline,i.reportDeadline,...stagesFor(i).filter(s=>!reminderLabel(s)&&(s.kind==="registration"||s.kind==="report"||s.kind==="task")).map(s=>s.end||s.start)].filter(d=>parseDate(d)&&days(d)>=0).sort();
    return dates[0]||null;
  };
  const safeUrl=u=>{
    const v=String(u||"").trim();
    return (/^https?:\/\//i.test(v)||/^\/files\//.test(v))?esc(v):"#";
  };
  const startsInFuture=i=>{const s=parseDate(i.start);return Boolean(s&&s>now)};
  const isOngoing=i=>{
    const s=parseDate(i.start),e=endDate(i);
    if(s&&s>now) return false;
    return !e||e>=now;
  };

  const activeItem=i=>isPublic(i)&&(!expired(i)||reportPending(i));
  const fmtYear=d=>parseDate(d)?fmt(d)+" "+d.slice(0,4):"Срок уточняется";
  function currentGroups(){
    const active=items.filter(activeItem);
    const owners=new Map();
    active.filter(i=>i.type!=="task"&&!expired(i)).forEach(parent=>stagesFor(parent).forEach(stage=>{
      const child=active.find(i=>i.id===stage.itemId&&i.type==="task");
      if(child&&!owners.has(child.id))owners.set(child.id,parent.id);
    }));
    const documentItems=new Set((D.documents||[]).map(d=>d.itemId).filter(Boolean));
    return active.filter(i=>!owners.has(i.id)&&(i.type!=="info"||!documentItems.has(i.id))).map(item=>{
      const tasks=active.filter(i=>owners.get(i.id)===item.id);
      const deadline=[nextDeadline(item),...tasks.map(nextDeadline)].filter(Boolean).sort()[0]||null;
      return {item,tasks,deadline};
    }).sort((a,b)=>(a.deadline||"9999").localeCompare(b.deadline||"9999")||a.item.title.localeCompare(b.item.title,"ru"));
  }
  function calendarViewEntries(){
    return calendarEntries();
  }
  function calendarViewStages(month){
    return stagesInMonth(month);
  }
  function canonicalSection(hash){
    return ({"#archive":"#now","#projects":"#now","#week":"#calendar"})[hash]||hash;
  }

  const preferencesKey="pervye-kem-dashboard:preferences:v1";
  function readPreferences(){
    try{const value=JSON.parse(localStorage.getItem(preferencesKey)||"{}");return value&&typeof value==="object"&&!Array.isArray(value)?value:{}}catch{return {}}
  }
  let preferences=readPreferences();
  let favorites=new Set(Array.isArray(preferences.favorites)?preferences.favorites.filter(x=>typeof x==="string"):[]);
  function savePreferences(){
    preferences.favorites=[...favorites];
    try{localStorage.setItem(preferencesKey,JSON.stringify(preferences))}catch{/* The page remains usable without storage. */}
  }

  // Keep separate disclosure preferences for phones and computers.
  const compactScreen=window.matchMedia("(max-width: 820px)");
  const sectionDisclosures=()=>$$('[data-section-disclosure]');
  function numberSections(){
    sectionDisclosures().forEach((section,index)=>{
      const badge=$(".section-number",section);
      if(badge)badge.textContent=String(index+1).padStart(2,"0");
    });
  }
  const disclosureMode=()=>compactScreen.matches?"mobile":"desktop";
  function disclosureId(el){return el.id||el.closest("section[id]")?.id}
  function rememberSections(){
    if(!preferences.compactSections||typeof preferences.compactSections!=="object"||Array.isArray(preferences.compactSections)) preferences.compactSections={};
    const state={};
    sectionDisclosures().forEach(el=>{const id=disclosureId(el);if(id!=="archive")state[id]=el.open});
    preferences.compactSections[disclosureMode()]=state;
    savePreferences();
  }
  function revealSection(hash){
    const canonical=canonicalSection(hash);
    if(canonical!==hash){const url=new URL(location.href);url.hash=canonical;history.replaceState(null,"",url);hash=canonical}
    if(!/^#[a-z-]+$/.test(hash)) return;
    const section=$(hash);
    const disclosure=section&&$("[data-section-disclosure]",section);
    if(disclosure) disclosure.open=true;
  }
  function adaptSections(){
    // Reveal the newly prioritised calendar once for existing visitors.
    // Preserve favourites, other disclosure choices and subsequent calendar toggles.
    if(preferences.calendarFirstLayout!==1){
      for(const mode of ["desktop","mobile"]){
        const saved=preferences.compactSections?.[mode];
        if(saved&&typeof saved==="object"&&!Array.isArray(saved))saved.calendar=true;
      }
      preferences.calendarFirstLayout=1;
      savePreferences();
    }
    const state=preferences.compactSections?.[disclosureMode()]||{};
    sectionDisclosures().forEach(el=>{
      const id=disclosureId(el);
      el.open=id==="archive"?false:typeof state[id]==="boolean"?state[id]:(id==="calendar"||id==="now");
    });
    revealSection(location.hash);
  }
  function setSectionCount(id,count){
    const el=$('[data-section-count="'+id+'"]');
    if(el){el.textContent=count;el.setAttribute("aria-label","Количество записей: "+count)}
    $$('[data-nav-count="'+id+'"]').forEach(el=>{el.textContent=count});
  }
  run("responsive-sections",()=>{
    adaptSections();
    compactScreen.addEventListener("change",adaptSections);
    window.addEventListener("hashchange",()=>revealSection(location.hash));
    sectionDisclosures().forEach(el=>el.addEventListener("toggle",rememberSections));
  });

  function applyView(){
    const list=preferences.view==="list";
    document.body.classList.toggle("list-view",list);
    $$('[data-view]').forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.view===(list?"list":"cards"))));
  }
  const documentKey=d=>"doc:"+String(d.id||d.url||d.itemId||d.title);
  function favoriteButton(key,title){
    const active=favorites.has(key);
    const label=(active?"Убрать из избранного: ":"Добавить в избранное: ")+title;
    return '<button type="button" class="favorite-toggle" data-favorite="'+esc(key)+'" aria-pressed="'+active+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+(active?"★":"☆")+'</button>';
  }
  function decorateCards(id){
    const root=$("#"+id);if(!root)return;
    $$(':scope > button[data-open]',root).forEach(button=>{
      const i=items.find(i=>i.id===button.dataset.open);if(!i)return;
      const shell=document.createElement("article");shell.className="saved-card-shell";
      button.before(shell);shell.append(button);
      shell.insertAdjacentHTML("beforeend",favoriteButton("item:"+i.id,i.title));
    });
  }
  function refreshFavoriteButtons(){
    $$('[data-favorite]').forEach(button=>{
      const active=favorites.has(button.dataset.favorite);
      const label=button.getAttribute("aria-label").replace(/^(Добавить в избранное|Убрать из избранного): /,"");
      button.setAttribute("aria-pressed",String(active));
      button.setAttribute("aria-label",(active?"Убрать из избранного: ":"Добавить в избранное: ")+label);
      button.title=button.getAttribute("aria-label");button.textContent=active?"★":"☆";
    });
  }
  function renderFavorites(){
    const cards=items.filter(i=>isPublic(i)&&favorites.has("item:"+i.id)).map(i=>{
      const key="item:"+i.id;
      return '<article class="saved-card-shell"><button class="saved-entry" data-open="'+esc(i.id)+'"><small>'+esc(typeLabel[i.type]||"Материал")+'</small><strong>'+esc(i.title)+'</strong><span>'+esc(i.short||i.category)+'</span><em>Открыть материал →</em></button>'+favoriteButton(key,i.title)+'</article>';
    });
    (D.documents||[]).filter(d=>favorites.has(documentKey(d))&&isPublicDocument(d)).forEach(d=>{
      const action=d.itemId?'button data-open="'+esc(d.itemId)+'"':'a href="'+safeUrl(d.url)+'" target="_blank" rel="noopener"';
      const tag=d.itemId?"button":"a";
      cards.push('<article class="saved-card-shell"><'+action+' class="saved-entry"><small>'+esc(d.kind||"Документ")+'</small><strong>'+esc(d.title)+'</strong><span>'+esc(d.description)+'</span><em>Открыть документ ↗</em></'+tag+'>'+favoriteButton(documentKey(d),d.title)+'</article>');
    });
    setSectionCount("favorites",cards.length);
    $("#favoritesList").innerHTML=cards.join("")||'<div class="empty">Пока здесь пусто. Добавьте нужную карточку или документ звёздочкой ☆.</div>';
  }
  function calendarLabel(title,kind,{label,type,stage=false}={}){
    if(typeof label==="string"&&label.trim())return label.trim();
    const text=String(title||"").toLowerCase();
    if(kind==="report")return "Публикация и отчёт";
    if(kind==="registration")return /документ/.test(text)?"Приём документов":/материал|видео/.test(text)?"Приём материалов":"Приём заявок";
    if(/информаци.*(?:итогов|финал)|анонс.*финал/.test(text))return "Информация о финале";
    if(/фиксаци.*активност/.test(text))return "Фиксация активности";
    if(/модерац|экспертиз/.test(text))return "Модерация";
    if(/подведени.*итог|(?:^|[ :—])итоги|формировани.*рейтинг|публикаци.*рейтинг|определени.*приз[её]р/.test(text))return "Подведение итогов";
    if(/муниципальн.*этап/.test(text))return "Муниципальные этапы";
    if(/региональн.*этап/.test(text))return "Региональные этапы";
    if(/школьн.*этап/.test(text))return "Школьные этапы";
    if(/окружн.*(?:этап|отбор)/.test(text))return "Окружные этапы";
    if(/федеральн.*(?:этап|отбор)/.test(text))return "Федеральные этапы";
    if(/финал/.test(text))return "Финал";
    if(/общий зач[её]т/.test(text))return "Общий зачёт";
    if(/основной этап/.test(text))return "Основной этап";
    if(/сертификат/.test(text))return "Выдача сертификатов";
    if(/регламент/.test(text))return "Публикация регламента";
    if(/практическ.*активност|завершить 12 активност/.test(text))return "Практические активности";
    if(/задани.*отч[её]т/.test(text))return "Задания и отчёты";
    if(/конкурсн.*задани/.test(text))return "Конкурсные задания";
    if(/сл[её]т/.test(text))return /региональн/.test(text)?"Региональный слёт":"Слёт";
    if(/мастер-класс|обучени|школа актива/.test(text))return "Обучение";
    if(/выбор/.test(text))return "Выборы";
    if(kind==="concept")return type==="action"?"Начало акции":"Старт проекта";
    if(kind==="task")return type==="action"?"Завершение акции":"Срок выполнения";
    return stage?"Этап конкурса":"Мероприятие";
  }
  function calendarEntries(){
    const events=[];
    const labels={concept:"Концепция",task:"Задача",event:"Мероприятие",registration:"Регистрация",report:"Публикация / отчёт"};
    const push=(date,item,kind,extra={})=>{
      if(!parseDate(date)||!labels[kind])return;
      const entry={date,item,kind,label:calendarLabel(item.title,kind,{type:item.type}),title:item.title,...extra};
      if(entry.actionStart)entry.label="Начало акции";
      const index=events.findIndex(e=>e.date===date&&e.item.id===item.id&&e.kind===kind&&(!e.stageId||!extra.stageId||e.stageId===extra.stageId));
      if(index<0)events.push(entry);else if(extra.stageId)events[index]=entry;
    };
    items.filter(isPublic).forEach(i=>{
      const kind=i.calendarKind||(i.type==="action"?"concept":i.type==="event"?"event":"task");
      if(i.calendarDisplayDate)push(i.calendarDisplayDate,i,i.calendarDisplayKind||kind,{actionStart:i.type==="action"&&i.calendarDisplayDate===i.start&&(i.calendarDisplayKind||kind)==="concept"});
      else if(i.type==="project"&&stagesFor(i).length){/* Structured stages replace broad project markers. */}
      else if(i.calendarMap&&typeof i.calendarMap==="object"){
        ["start","deadline","eventDate","reportDeadline"].forEach(field=>push(i[field],i,i.calendarMap[field],{actionStart:field==="start"&&i.type==="action"&&i.calendarMap[field]==="concept"}));
      }else if(kind==="concept"){
        push(i.start,i,"concept",{actionStart:i.type==="action"});push(i.eventDate,i,"event");push(i.deadline,i,"task");
      }else if(kind==="registration"){
        push(i.deadline,i,"registration");push(i.eventDate,i,"event");
      }else if(kind==="event")push(i.eventDate||i.start||i.deadline,i,"event");
      else{push(i.deadline,i,"task");push(i.eventDate,i,"event")}
      // Reporting dates must not disappear when a calendar map is present.
      if(i.reportDeadline)push(i.reportDeadline,i,"report");
      stagesFor(i).forEach(stage=>{
        const linked=items.find(x=>x.id===stage.itemId&&isPublic(x));
        const target=linked||i;
        const extra={stageId:stage.id,stageOwner:i.id,title:stage.title,label:calendarLabel(stage.title,stage.kind||"event",{label:stage.label,type:i.type,stage:true}),tentative:stage.tentative===true};
        const actionStart=i.type==="action"&&(stage.kind==="concept"||!stage.kind||stage.kind==="event");
        if(stage.start)push(stage.start,target,stage.kind||"event",{...extra,actionStart,boundary:!actionStart&&stage.end&&stage.end!==stage.start?"start":"",title:stage.title+(!actionStart&&stage.end&&stage.end!==stage.start?" — начало":"")});
        if(stage.end&&stage.end!==stage.start)push(stage.end,target,stage.kind||"event",{...extra,boundary:stage.start?"end":"",title:stage.title+(stage.start?" — завершение":"")});
      });
    });
    const unique=events.filter(e=>e.stageId||!events.some(other=>other.stageId&&other.date===e.date&&other.item.id===e.item.id&&other.kind===e.kind));
    const closingPriority={report:0,task:1,event:2,concept:3,registration:4};
    for(const item of items.filter(i=>isPublic(i)&&isAutumnFinished(i))){
      const date=cutoff(item);
      const closing=unique.filter(e=>e.item.id===item.id&&e.date===date).sort((a,b)=>closingPriority[a.kind]-closingPriority[b.kind])[0];
      if(closing)closing.finished=true;
      else unique.push({date,item,title:item.title,kind:item.reportDeadline===date?"report":"task",label:"",finished:true});
    }
    // Keep the calendar chronological; surface reporting deadlines before the day's overflow.
    const reportPriority=entry=>entry.kind==="report"?0:1;
    return unique.sort((a,b)=>a.date.localeCompare(b.date)||reportPriority(a)-reportPriority(b)||a.title.localeCompare(b.title,"ru"));
  }
  function stagePeriod(stage){
    let text="";
    if(stage.start&&stage.end&&stage.start!==stage.end)text=fmt(stage.start)+(stage.start.slice(0,4)!==stage.end.slice(0,4)?" "+stage.start.slice(0,4):"")+" — "+fmt(stage.end)+" "+stage.end.slice(0,4);
    else if(stage.start||stage.end)text=(stage.start?"":"до ")+fmt(stage.start||stage.end)+" "+(stage.start||stage.end).slice(0,4);
    else{
      const f=m=>parseDate(m+"-01")?.toLocaleDateString("ru-RU",{month:"long",year:"numeric"})||"";
      const first=stage.monthStart||stage.monthEnd;
      text=f(first)+(stage.monthEnd&&stage.monthEnd!==first?" — "+f(stage.monthEnd):"")+" · точные даты уточняются";
    }
    return text+(stage.tentative?" · ориентировочно":"");
  }
  function stagesInMonth(month){
    return items.filter(isPublic).flatMap(item=>stagesFor(item).filter(stage=>{
      const from=(stage.start||stage.end||stage.monthStart||stage.monthEnd||"").slice(0,7);
      const to=(stage.end||stage.start||stage.monthEnd||stage.monthStart||"").slice(0,7);
      return from&&from<=month&&to>=month;
    }).map(stage=>({item,stage}))).sort((a,b)=>(a.stage.start||a.stage.end||a.stage.monthStart).localeCompare(b.stage.start||b.stage.end||b.stage.monthStart));
  }
  function setupSidebar(){
    const sections=$$("#dashboard main > section[id]").filter(el=>el.id!=="top");
    const update=()=>{
      if($("#dashboard").hidden)return;
      let active="";
      sections.forEach(el=>{if(el.getBoundingClientRect().top<=150)active=el.id});
      $$(".desktop-sidebar a,.header-links a,.mobile-nav a").forEach(a=>{
        const current=a.hash==="#"+active;
        if(current)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");
      });
    };
    let queued=false;
    window.addEventListener("scroll",()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;update()})}},{passive:true});
    window.addEventListener("resize",update);
    document.addEventListener("toggle",update,true);update();
  }

  function renderFreshness(){
    const el=$("#siteUpdatedAt");
    if(!el) return;
    const raw=D.meta?.publishedAt||D.meta?.updatedAt;
    if(!raw){el.textContent="";return}
    const d=new Date(raw);
    if(Number.isNaN(d.getTime())){el.textContent="";return}
    el.textContent=(D.meta?.publishedAt?"Опубликовано ":"Обновлено ")+d.toLocaleDateString("ru-RU",{day:"numeric",month:"long",timeZone:"Europe/Moscow"})+(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(raw)?"":" · "+d.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"}));
  }

  function applySiteSettings(){
    const s=(D.meta&&D.meta.site)||{};
    const put=(selector,value)=>{const el=$(selector);if(el&&value)el.textContent=value};
    if(s.siteTitle){
      document.title=s.siteTitle+" — рабочий кабинет";
      put("#footerSiteTitle",s.siteTitle);
    }
    put("#districtLabel",s.districtLabel);
    put("#heroEyebrow",s.heroEyebrow);
    put("#heroTitle",s.heroTitle);
    put("#heroAccent",s.heroAccent);
    put("#heroLead",s.heroLead);
    put("#heroPrimary",s.heroPrimary);
    put("#heroSecondary",s.heroSecondary);
    put("#now-title",s.nowTitle&&!/^Что требует внимания$/.test(s.nowTitle)?s.nowTitle:"Актуальное");
    put("#nowSubtitle",s.nowSubtitle);
    put("#calendar-title",s.calendarTitle&&s.calendarTitle!=="Календарь Первых"?s.calendarTitle:"Календарь");
    put("#calendarSubtitle",s.calendarSubtitle);
    put("#docs-title",s.docsTitle&&s.docsTitle!=="Ссылки и документы"?s.docsTitle:"Документы");
    put("#docsSubtitle",s.docsSubtitle);
    const legacyArchiveTitle=/^Прошедшие задания и мероприятия(?:\s*\(.*\))?$/i;
    put("#archiveTitle",s.archiveTitle&&!legacyArchiveTitle.test(s.archiveTitle)?s.archiveTitle:"Архив");
    put("#footerSubtitle",s.footerSubtitle);
    const navTitles={now:"#now-title",calendar:"#calendar-title",docs:"#docs-title",favorites:"#favorites-title",archive:"#archiveTitle"};
    Object.entries(navTitles).forEach(([id,selector])=>{
      const title=$(selector)?.textContent;if(!title)return;
      $$('.header-links a[href="#'+id+'"],.desktop-sidebar a[href="#'+id+'"],.mobile-nav a[href="#'+id+'"]')
        .forEach(link=>{const count=link.querySelector("[data-nav-count]");link.replaceChildren(document.createTextNode(title+(count?" ":"")));if(count)link.append(count)});
    });
    const banner=$("#kindnessBanner");
    if(banner){
      const enabled=s.announcementEnabled!=="false";
      banner.hidden=!enabled;
      put("#announcementTitle",s.announcementTitle);
      put("#announcementText",s.announcementText);
      const link=$("#announcementLink");
      if(link){
        const target=String(s.announcementUrl||"").trim();
        const hasUrl=/^https?:\/\//i.test(target);
        if(hasUrl) link.href=target; else link.removeAttribute("href");
        link.hidden=!hasUrl;
        link.style.display=hasUrl?"":"none";
        if(s.announcementButton) link.textContent=s.announcementButton+" ↗";
      }
    }
  }

  function deadlineLabel(i){
    const date=nextDeadline(i);
    if(!date) return pastCard(i)?(cutoff(i)?"Срок завершён: "+fmtYear(cutoff(i)):"Завершено"):"Срок уточняется";
    const d=days(date);
    if(d===0) return "Сегодня";
    if(d===1) return "Завтра";
    return d<0?"Срок завершён "+fmt(date):"До "+fmt(date);
  }

  function badgeMarkup(i){
    return (i.badges||[]).slice(0,2).map(b=>{
      let c="";
      if(/сроч/i.test(b)) c="urgent";
      else if(/нов/i.test(b)) c="new";
      else if(/отч/i.test(b)) c="report";
      else if(/идёт/i.test(b)) c="active";
      else if(i.priority==="high") c="high";
      return '<span class="badge '+c+'">'+esc(b)+'</span>';
    }).join("");
  }

  function calendarSelectionAttrs(e){
    const values={date:e.date,stage:e.stageId,kind:e.kind};
    return Object.entries(values).filter(([,v])=>v).map(([n,v])=>' data-calendar-'+n+'="'+esc(v)+'"').join("");
  }
  function selectedCalendarEntry(i,date,stage,kind){
    if(!parseDate(date))return null;
    const entries=calendarViewEntries().filter(e=>e.item.id===i.id&&e.date===date);
    return entries.find(e=>(!stage||e.stageId===stage)&&(!kind||e.kind===kind))||entries[0]||null;
  }
  function modalFromUrl(id){
    const p=new URL(location.href).searchParams;
    return openModal(id,p.get("date")||"",p.get("stage")||"",p.get("kind")||"");
  }
  function renderHero(){
    const seen=new Set();
    const week=calendarViewEntries().filter(entry=>{
      const key=entry.date+"|"+entry.title;
      if(entry.date<todayMoscow||days(entry.date)>6||seen.has(key))return false;
      seen.add(key);return true;
    }).slice(0,3);
    $("#heroOverview").innerHTML=week.map(e=>
      '<button type="button" class="near-date" data-open="'+esc(e.item.id)+'"'+calendarSelectionAttrs(e)+'>'+
      '<time datetime="'+esc(e.date)+'">'+esc(fmtShort(e.date))+'</time>'+
      '<span>'+esc(e.title)+(e.tentative?' <small>Дата уточняется</small>':'')+'</span></button>'
    ).join("")||'<p class="no-near-dates">На эту неделю пока нет опубликованных дат.</p>';
  }

  function audienceText(i){
    const map={schools:"школы",spo:"СПО",family:"семьи",mentors:"наставники",other:"другие организации"};
    const a=(i.audience||[]).map(x=>map[x]||x);
    return a.length?"Кому: "+a.join(", "):"";
  }

  function renderCardArchive(){
    const root=$("#cardArchive"), list=$("#cardArchiveList");
    if(!root||!list)return;
    const closed=items.filter(i=>isPublic(i)&&pastCard(i)).sort((a,b)=>(cutoff(b)||"").localeCompare(cutoff(a)||"")||a.title.localeCompare(b.title,"ru"));
    root.hidden=!closed.length;
    $("#cardArchiveCount").textContent=closed.length;
    const groups=new Map();
    for(const item of closed){
      const month=cutoff(item)?.slice(0,7)||"";
      if(!groups.has(month))groups.set(month,[]);
      groups.get(month).push(item);
    }
    const previous=$$("details[data-archive-month]",list);
    const expanded=new Set(previous.filter(d=>d.open).map(d=>d.dataset.archiveMonth));
    list.innerHTML=[...groups].map(([month,group],index)=>{
      const title=month?new Intl.DateTimeFormat("ru-RU",{month:"long",year:"numeric"}).format(parseDate(month+"-01")):"Без точной даты";
      return '<details class="calendar-stages" data-archive-month="'+esc(month)+'"'+(expanded.has(month)||!previous.length&&!index?' open':'')+'><summary>'+esc(title)+' <span>'+group.length+'</span></summary>'+group.map(i=>'<button type="button" class="calendar-stage-row" data-open="'+esc(i.id)+'"><span><em class="calendar-stage-type">'+esc(isDed(i)?"День единых действий":typeLabel[i.type]||"Материал")+'</em><b>'+esc(i.title)+'</b></span><span>'+esc(i.reportDeadline?"Публикация / отчёт до "+fmtYear(i.reportDeadline):cutoff(i)?"Срок: "+fmtYear(cutoff(i)):"Завершено")+'</span></button>').join("")+'</details>';
    }).join("");
  }
  function renderCurrent(){
    renderCardArchive();
    const filters=[["all","Все"],["week","На 7 дней"],["action","Акции"],["ded","ДЕД"],["project","Проекты"],["event","Мероприятия"],["tasks","Задания"],["schools","Для школ"]];
    $("#currentFilters").innerHTML=filters.map(([id,title])=>'<button class="filter-btn '+(currentFilter===id?'active':'')+'" data-current-filter="'+id+'" aria-pressed="'+(currentFilter===id)+'">'+title+'</button>').join("");
    const all=currentGroups();
    const weekIds=new Set(calendarViewEntries().filter(e=>e.date>=todayMoscow&&days(e.date)<=6).flatMap(e=>[e.item.id,e.stageOwner].filter(Boolean)));
    const list=all.filter(({item,tasks})=>{
      if(currentFilter==="ded")return isDed(item);
      if(currentFilter==="week")return [item,...tasks].some(i=>weekIds.has(i.id));
      if(currentFilter==="tasks")return tasks.length||item.type==="task"||reportPending(item)||stagesFor(item).some(stage=>["task","registration","report"].includes(stage.kind)&&(stage.end||stage.start||monthEnd(stage.monthEnd||stage.monthStart)||"")>=todayMoscow);
      if(currentFilter==="schools")return [item,...tasks].some(i=>(i.audience||[]).includes("schools"));
      return currentFilter==="all"||item.type===currentFilter;
    });
    setSectionCount("now",all.length);
    const max=6;
    const visible=showFullCurrent?list:list.slice(0,max);
    const more=$("#moreCurrent");
    if(more){
      more.hidden=list.length<=max;
      more.setAttribute("aria-expanded",String(showFullCurrent&&list.length>max));
      more.textContent=showFullCurrent?"Свернуть до "+max:"Показать все ("+list.length+")";
    }
    $("#currentResult").textContent="Показано: "+visible.length+" из "+list.length;
    $("#currentList").innerHTML=visible.map(({item:i,tasks,deadline})=>{
      const reportOnly=expired(i)&&reportPending(i);
      const title=reportOnly?"Публикация и отчёт: "+i.title:i.title;
      const status=reportOnly?"Отчёт до "+fmtYear(i.reportDeadline):deadline?"Ближайший срок: "+fmtYear(deadline):i.eventDate?"Дата: "+fmtYear(i.eventDate):"Срок уточняется";
      return '<article class="current-card"><button class="current-main" data-open="'+esc(i.id)+'"><span class="current-category">'+esc(isDed(i)?"ДЕД":typeLabel[i.type]||"Материал")+' · '+esc(i.category)+'</span><strong>'+esc(title)+'</strong><span class="current-summary">'+esc(i.short)+'</span><span class="current-deadline">'+esc(status)+'</span><span class="current-open">Открыть инструкцию</span></button>' +(visual?'<div class="visual-card-actions"><button type="button" data-kem-edit="'+esc(i.id)+'">Изменить</button></div>':favoriteButton("item:"+i.id,i.title))
        +(tasks.length?'<details class="current-tasks"'+(currentFilter==="tasks"?' open':'')+'><summary>Задания и регистрация <span>'+tasks.length+'</span></summary><div>'+tasks.sort((a,b)=>(nextDeadline(a)||"9999").localeCompare(nextDeadline(b)||"9999")).map(task=>'<button data-open="'+esc(task.id)+'"><strong>'+esc(task.title)+'</strong><small>'+esc(fmtYear(nextDeadline(task)))+(startsInFuture(task)?" · с "+fmtYear(task.start):"")+'</small></button>').join("")+'</div></details>':'')+'</article>';
    }).join("")||'<div class="empty">По этому фильтру актуальных материалов нет.</div>';
  }

  const requestedFilter=new URLSearchParams(location.search).get("filter");
  let calendarFilter=["all","deadlines","ded"].includes(requestedFilter)?requestedFilter:"all";
  const isCalendarDeadline=e=>!reminderLabel(e)&&!e.actionStart&&e.boundary!=="start"&&["report","registration","task"].includes(e.kind);
  function renderCalendar(){
    const monthNom=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
    const fullCalendar=calendarViewEntries();
    const allEvents=calendarFilter==="deadlines"?fullCalendar.filter(isCalendarDeadline):calendarFilter==="ded"?fullCalendar.filter(e=>isDed(e.item)):fullCalendar;
    document.querySelectorAll("#calendar [data-calendar-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.calendarFilter===calendarFilter)));
    const monthSet=new Set([currentYm]);
    fullCalendar.forEach(e=>monthSet.add(e.date.slice(0,7)));
    items.filter(isPublic).forEach(i=>stagesFor(i).forEach(stage=>{
      const from=(stage.start||stage.end||stage.monthStart||stage.monthEnd||"").slice(0,7);
      const to=(stage.end||stage.start||stage.monthEnd||stage.monthStart||"").slice(0,7);
      if(!from||!to)return;
      let [y,m]=from.split("-").map(Number);
      for(let n=0;n<60;n++){
        const key=y+"-"+String(m).padStart(2,"0");if(key>to)break;
        monthSet.add(key);
        if(++m>12){m=1;y++}
      }
    }));
    const monthKeys=[...monthSet].sort();
    if(!monthKeys.includes(calendarMonth))calendarMonth=currentYm;
    const years=new Set(monthKeys.map(m=>m.slice(0,4)));
    const monthLabel=key=>{
      const [y,m]=key.split("-").map(Number);
      return monthNom[m-1]+(years.size>1?" "+y:"");
    };
    const idx=monthKeys.indexOf(calendarMonth);
    const near=monthKeys.filter((m,n)=>Math.abs(n-idx)<=1||m===currentYm);
    $("#calendarMonths").innerHTML=near.map(key=>'<button class="'+(calendarMonth===key?"active":"")+'" data-month="'+key+'" aria-pressed="'+(calendarMonth===key?true:false)+'">'+monthLabel(key)+'</button>').join("")+(monthKeys.length>near.length?'<label class="calendar-other-month"><select id="calendarMonthSelect" aria-label="Перейти к месяцу"><option value="">Другой месяц</option>'+monthKeys.map(k=>'<option value="'+k+'"'+(k===calendarMonth?' disabled':'')+'>'+monthLabel(k)+'</option>').join("")+'</select></label>':"");
    if(!(D.meta?.site?.calendarSubtitle)&&monthKeys.length){
      const from=monthKeys[0],to=monthKeys[monthKeys.length-1];
      $("#calendarSubtitle").textContent=monthNom[Number(from.slice(5))-1]+" "+from.slice(0,4)+(from!==to?" — "+monthNom[Number(to.slice(5))-1]+" "+to.slice(0,4):"");
    }
    const [y,m]=calendarMonth.split("-").map(Number);
    const start=(new Date(y,m-1,1).getDay()+6)%7;
    const events=allEvents.filter(e=>e.date.startsWith(calendarMonth));
    setSectionCount("calendar",events.length);
    const calendarNote=e=>e.finished?"Закончились":[e.label,e.tentative?"ориентировочно":""].filter(Boolean).join(" · ");
    const calendarRoleClass=e=>{
      const ded=isDed(e.item)?" calendar-ded":"";
      if(e.finished)return ded;
      if(e.actionStart)return " calendar-action-start"+ded;
      const label=String(e.label||"").toLowerCase();
      if(/^(?:действи[ея]|итоги) организатора/.test(label))return " calendar-role-organizer"+ded;
      if(label==="конкурсные задания")return " calendar-role-contest"+ded;
      if(label==="практические активности")return " calendar-role-practice"+ded;
      if(label==="напоминание о регистрации")return " calendar-role-reminder"+ded;
      return ded;
    };
    const calendarBoundaryMarkup=e=>!e.finished&&e.boundary?'<span class="calendar-stage-boundary"><i aria-hidden="true" class="calendar-date-icon calendar-date-icon--'+(e.boundary==="start"?"start":"end")+'"></i>'+(e.boundary==="start"?"Начало этапа":"Завершение этапа")+'</span>':"";
    const calendarLabelMarkup=(e,tag)=>{
      const ded=isDed(e.item)?'<span class="calendar-ded-badge" title="Дни единых действий">ДЕД</span>':'';
      const label=calendarNote(e);
      if(!label)return ded;
      const icon=e.finished?"":e.kind==="report"?"report":e.actionStart?"start":"";
      return ded+'<'+tag+' class="calendar-date-label">'+(icon?'<i aria-hidden="true" class="calendar-date-icon calendar-date-icon--'+icon+'"></i>':'')+esc(label)+'</'+tag+'>';
    };
    const calendarTitle=e=>{
      if(!e.finished&&e.boundary)return e.title.replace(/ — (?:начало|завершение)$/,"");
      return e.item.type==="action"?(e.title.match(/^Всероссийская акция «(.+)»$/i)?.[1]||e.title):e.title;
    };
    const eventButton=e=>'<button class="day-event calendar-'+e.kind+calendarRoleClass(e)+'" data-open="'+esc(e.item.id)+'"'+calendarSelectionAttrs(e)+' title="'+esc(e.title)+'">'+calendarLabelMarkup(e,"span")+calendarBoundaryMarkup(e)+'<strong class="calendar-event-title">'+esc(calendarTitle(e))+'</strong></button>';
    let markup=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(day=>'<div class="calendar-weekday">'+day+'</div>').join("");
    for(let z=0;z<42;z++){
      const date=new Date(y,m-1,z-start+1);
      const iso=date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
      const dayEvents=allEvents.filter(e=>e.date===iso);
      markup+='<div class="calendar-day '+(date.getMonth()!==m-1?'outside ':'')+(iso===todayMoscow?'today':'')+'"><div class="calendar-day-heading"><span class="day-num">'+date.getDate()+'</span>'+(dayEvents.length?'<span class="calendar-bauble" title="Записей: '+dayEvents.length+'" aria-label="Записей: '+dayEvents.length+'">'+dayEvents.length+'</span>':"")+'</div><div class="day-events">'+dayEvents.slice(0,2).map(eventButton).join("")+(dayEvents.length>2?'<details class="day-more"><summary>Ещё '+(dayEvents.length-2)+'</summary>'+dayEvents.slice(2).map(eventButton).join("")+'</details>':'')+'</div></div>';
    }
    $("#calendarGrid").innerHTML=markup;
    const emptyDeadlines=$("#calendarNoDeadlines");if(emptyDeadlines){emptyDeadlines.hidden=calendarFilter==="all"||events.length>0;emptyDeadlines.textContent=calendarFilter==="ded"?"В этом месяце нет Дней единых действий. Выберите другой месяц или нажмите «Все даты».":"В этом месяце нет сроков. Выберите другой месяц или нажмите «Все даты».";}
    $("#calendarAgenda").innerHTML=events.map(e=>{
      const date=parseDate(e.date);
      return '<button class="agenda-mobile-card" data-open="'+esc(e.item.id)+'"'+calendarSelectionAttrs(e)+'><span class="agenda-mobile-date calendar-'+e.kind+calendarRoleClass(e)+'"><b>'+date.getDate()+'</b><small>'+monthShort[date.getMonth()]+'</small></span><span class="agenda-mobile-copy">'+calendarLabelMarkup(e,"small")+calendarBoundaryMarkup(e)+'<b>'+esc(calendarTitle(e))+'</b>'+(e.actionStart?'':'<span>'+esc(e.item.category)+'</span>')+'</span></button>';
    }).join("")||'<div class="empty">В этом месяце нет записей для выбранного фильтра.</div>';
    const stages=calendarViewStages(calendarMonth).filter(({item,stage})=>calendarFilter==="ded"?isDed(item):calendarFilter!=="deadlines"||isCalendarDeadline(stage));
    $("#calendarStageCount").textContent=stages.length;
    $("#calendarStages").innerHTML=stages.map(({item,stage})=>'<button class="calendar-stage-row" data-open="'+esc(item.id)+'"><span><em class="calendar-stage-type">'+esc(calendarLabel(stage.title,stage.kind,{label:stage.label,type:item.type,stage:true}))+'</em><b>'+esc(stage.title)+'</b><small>'+esc(item.title)+'</small></span><span>'+esc(stagePeriod(stage))+'</span></button>').join("")||'<div class="empty">Этапы с установленными сроками на этот месяц не указаны.</div>';
  }

  function renderDocs(){
    const docs=(D.documents||[]).filter(d=>isPublicDocument(d)&&(!d.itemId||items.some(i=>i.id===d.itemId&&activeItem(i))));
    setSectionCount("docs",docs.length);
    $("#docsList").innerHTML=docs.map(d=>{
      const action=d.itemId
        ? '<button data-open="'+d.itemId+'">Открыть →</button>'
        : '<a href="'+safeUrl(d.url)+'" target="_blank" rel="noopener">Открыть →</a>';
      return '<article class="doc-card saved-document"><div class="doc-icon">'+(d.kind==="Курс"?"▶":d.kind==="Справочник"?"#":"↗")+'</div><div><small>'+esc(d.kind)+'</small><h3>'+esc(d.title)+'</h3><p>'+esc(d.description)+'</p>'+action+'</div>'+favoriteButton(documentKey(d),d.title)+'</article>';
    }).join("");
  }

  function addDaysIso(iso,days=1){
    const d=parseDate(iso); if(!d) return "";
    d.setDate(d.getDate()+days);
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  }
  function calendarEventFor(i,selected=null){
    const upcoming=nextDeadline(i);
    const date=selected?.date||(expired(i)&&reportPending(i)?i.reportDeadline:i.type==="event"?(i.eventDate||i.start||i.deadline):(upcoming||i.eventDate||i.deadline||i.start));
    if(!date) return null;
    const kind=date===i.reportDeadline?"report":date===i.eventDate?"event":upcoming||date===i.deadline?"deadline":"start";
    const title=selected?(selected.stageId?selected.title:(selected.label?selected.label+": ":"")+i.title):kind==="report"?"Публикация / отчёт: "+i.title:kind==="deadline"?"Дедлайн: "+i.title:i.title;
    const u=new URL(location.origin+location.pathname);
    u.searchParams.set("card",i.id);
    if(selected){u.searchParams.set("date",date);if(selected.stageId)u.searchParams.set("stage",selected.stageId);u.searchParams.set("kind",selected.kind);u.hash="calendar"}
    const cardUrl=u.href;
    const external=(i.links&&i.links[0]&&/^https?:\/\//i.test(i.links[0].url||""))?i.links[0].url:"";
    const details=[
      i.short||"",
      i.category?("Раздел: "+i.category):"",
      selected?"Дата: "+fmtYear(date):kind==="deadline"?"Срок выполнения: "+fmt(date):"",
      "Карточка на сайте: "+cardUrl,
      external?("Рабочая ссылка: "+external):""
    ].filter(Boolean).join("\n\n");
    return {date,title,details,cardUrl,key:[i.id,date,selected?.stageId||selected?.kind||kind].join("-")};
  }
  function googleCalendarUrl(i,selected=null){
    const ev=calendarEventFor(i,selected); if(!ev) return "";
    const start=ev.date.replace(/-/g,"");
    const end=addDaysIso(ev.date,1).replaceAll("-","");
    const p=new URLSearchParams({
      action:"TEMPLATE",
      text:ev.title,
      dates:start+"/"+end,
      details:ev.details
    });
    return "https://calendar.google.com/calendar/render?"+p.toString();
  }
  function icsEscape(v){
    return String(v||"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
  }
  function downloadIcs(i,selected=null){
    const ev=calendarEventFor(i,selected); if(!ev) return;
    const start=ev.date.replace(/-/g,"");
    const end=addDaysIso(ev.date,1).replaceAll("-","");
    const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
    const uid=ev.key+"@pervye-kem-dashboard";
    const body=[
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Pervye Kem//Dashboard//RU",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:"+icsEscape(uid),
      "DTSTAMP:"+stamp,
      "DTSTART;VALUE=DATE:"+start,
      "DTEND;VALUE=DATE:"+end,
      "SUMMARY:"+icsEscape(ev.title),
      "DESCRIPTION:"+icsEscape(ev.details),
      "URL:"+icsEscape(ev.cardUrl),
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob=new Blob([body],{type:"text/calendar;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;
    a.download=(i.title||"event").replace(/[\\/:*?"<>|]+/g," ").trim().slice(0,80)+".ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }

  function openModal(id,preferredDate="",preferredStage="",preferredKind=""){
    const i=items.find(x=>x.id===id); if(!i||!isPublic(i))return;
    const selected=selectedCalendarEntry(i,preferredDate,preferredStage,preferredKind);
    const selectionBox=selected?'<section class="detail-overview selected-calendar-date"><div><span>'+esc(reminderLabel(selected)?"Напоминание в календаре":"Выбранная дата в календаре")+'</span><strong>'+esc(fmtYear(selected.date))+'</strong><small>'+esc(selected.title)+'</small></div></section>':"";
    let detail="";
    if(i.id==="rshv-2026-2027"){
      detail+='<section class="detail-section"><h3>Материалы для печати</h3><p>Обновлённая текстовая памятка по условиям фестиваля, без графических логотипов.</p><div class="detail-actions"><a href="./materials/rshv-print.html" target="_blank" rel="noopener">Открыть памятки и распечатать</a></div></section>';
    }
    const groups=currentGroups();
    const group=groups.find(g=>g.item.id===i.id);
    const owner=groups.find(g=>g.tasks.some(task=>task.id===i.id));
    if(owner)detail+='<div class="related-owner"><button data-open="'+esc(owner.item.id)+'">К проекту: '+esc(owner.item.title)+'</button></div>';
    if(group?.tasks.length)detail+='<section class="detail-section"><h3>Задания и регистрация</h3><div class="related-tasks">'+group.tasks.map(task=>'<button data-open="'+esc(task.id)+'"><strong>'+esc(task.title)+'</strong><span>'+esc(fmtYear(nextDeadline(task)))+'</span></button>').join("")+'</div></section>';

    const upcomingStages=stagesFor(i).filter(stage=>pastCard(i)||futureStage(stage));
    if(upcomingStages.length){
      detail+='<section class="detail-section"><details class="stage-timeline"><summary>Этапы и сроки ('+upcomingStages.length+')</summary><ol>'+upcomingStages.map(stage=>'<li><strong>'+esc(stage.title)+'</strong><span>'+esc(stagePeriod(stage))+'</span>'+(stage.note?'<small>'+esc(stage.note)+'</small>':"")+'</li>').join("")+'</ol></details></section>';
    }
    if(i.completion){
      const done=Array.isArray(i.completion)?i.completion:[i.completion];
      detail+='<section class="completion-box"><h3>Когда задача считается выполненной</h3>'+done.map(x=>'<p>✓ '+esc(x)+'</p>').join("")+'</section>';
    }
    if(i.steps&&i.steps.length) detail+='<section class="detail-section"><h3>Что нужно сделать</h3><div class="steps">'+i.steps.map((s,n)=>'<div class="step"><b>'+(n+1)+'</b><p>'+esc(s)+'</p></div>').join("")+'</div></section>';
    if(isWinter(i)){
      const peer=items.find(x=>x.id===(i.id===santaId?homeId:santaId)&&isPublic(x));
      detail+='<section class="detail-section"><h3>Новогодние форматы Кемского округа</h3><p class="section-help">Номера совпадают с формой для наставников: № 1–2 относятся к «Российскому детскому Деду Морозу», № 3–10 — к акции «Новый год в каждый дом». Для плана укажите номер, дату, время, место и количество участников.</p><div class="detail-actions">'+(i.id===santaId?'<a class="primary" href="./planner/winter-visits/">Справочник площадок для поздравлений</a>':'')+'<a href="./materials/winter-print.html" target="_blank" rel="noopener">Памятки по форматам · печать / PDF</a>'+(peer?'<button type="button" data-open="'+esc(peer.id)+'">'+(i.id===santaId?'К форматам № 3–10':'К форматам № 1–2')+'</button>':'')+'</div></section>';
    }
    if(i.formatDetails&&i.formatDetails.length){
      detail+='<section class="detail-section"><h3>Форматы участия</h3><p class="section-help">'+(pastDed(i)?"Срок акции прошёл. Откройте формат, чтобы сверить требования и даты.":"Откройте формат, чтобы посмотреть требования и сроки.")+'</p><div class="format-details">'+i.formatDetails.map((f,n)=>'<details class="format-detail" '+(n===0?'open':'')+'><summary><span><b>'+(n+(i.id===homeId?3:1))+'</b><strong>'+esc(f.name)+'</strong></span><em>'+esc(f.audience||'')+'</em></summary><div class="format-body">'+(isDed(i)&&(f.publicationDeadline||i.publication?.deadline||i.reportDeadline)?'<p class="format-result"><strong>Крайний срок публикации:</strong> '+esc(f.publicationDeadline||i.publication?.deadline||fmtYear(i.reportDeadline))+'</p>':'')+(f.description?'<p>'+esc(f.description)+'</p>':'')+((f.actions||[]).length?'<ol>'+f.actions.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':'')+(f.result?'<div class="format-result"><strong>Результат:</strong> '+esc(f.result)+'</div>':'')+((f.links||[]).length?'<div class="detail-actions">'+f.links.map(l=>'<a href="'+safeUrl(l.url)+'" target="_blank" rel="noopener">'+esc(l.label)+' ↗</a>').join('')+'</div>':'')+'</div></details>').join('')+'</div></section>';
    } else if(i.formats&&i.formats.length){
      detail+='<section class="detail-section"><h3>Форматы участия</h3><div class="steps">'+i.formats.map((s,n)=>'<div class="step"><b>'+(n+1)+'</b><p>'+esc(s)+'</p></div>').join("")+'</div></section>';
    }
    if(i.deliverables&&i.deliverables.length) detail+='<section class="detail-section"><h3>Что сдаём</h3>'+i.deliverables.map(x=>'<p>✓ '+esc(x)+'</p>').join("")+'</section>';
    if(i.publication){
      const p=i.publication;
      detail+='<section class="detail-section publication-section"><h3>Публикация и отчётность</h3><div class="publication-grid">'
        +(p.deadline?'<div><span>Срок</span><strong>'+esc(p.deadline)+'</strong></div>':'')
        +(p.where?'<div><span>Где разместить</span><strong>'+esc(p.where)+'</strong></div>':'')
        +(p.report?'<div><span>Что приложить</span><strong>'+esc(p.report)+'</strong></div>':'')
        +'</div>'+((p.requirements||[]).length?'<ul class="publication-list">'+p.requirements.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'</section>';
    }
    if(i.hashtags&&i.hashtags.length) detail+='<section class="detail-section"><h3>Хештеги</h3><p>'+i.hashtags.map(esc).join(" ")+'</p><div class="detail-actions"><button data-copy-hashtags="'+i.id+'">Скопировать хештеги</button></div></section>';
    if(i.hashtagsByOrg&&i.hashtagsByOrg.length) detail+='<section class="detail-section"><h3>Хештеги первичек</h3>'+i.hashtagsByOrg.map(x=>'<p>'+esc(x)+'</p>').join("")+'<div class="detail-actions"><button data-copy-hashtags="'+i.id+'">Скопировать список</button></div></section>';
    if(i.notes&&i.notes.length) detail+='<section class="detail-section"><h3>Важно</h3>'+i.notes.map(x=>'<p>'+esc(x)+'</p>').join("")+'</section>';
    if(i.attachments&&i.attachments.length){
      detail+='<section class="detail-section"><h3>Файлы для скачивания</h3><div class="attachment-list">'+i.attachments.map(a=>{
        const ext=(a.name||"").split(".").pop().toUpperCase();
        const size=a.size?(a.size<1048576?Math.round(a.size/1024)+" КБ":(a.size/1048576).toFixed(1).replace(".0","")+" МБ"):"";
        return '<a class="attachment-download" href="'+safeUrl(a.url)+'" download><span class="attachment-type">'+esc(ext||"ФАЙЛ")+'</span><span class="attachment-copy"><strong>'+esc(a.name)+'</strong><small>'+esc(size)+'</small></span><span class="attachment-arrow">Скачать ↓</span></a>';
      }).join("")+'</div></section>';
    }
    const links=[...(i.links||[]),...(i.materials||[])];
    if(links.length||i.copyText) detail+='<section class="detail-section"><h3>Действия</h3><div class="detail-actions">'+links.map((l,n)=>'<a class="'+(n===0?"primary":"")+'" href="'+safeUrl(l.url)+'" target="_blank" rel="noopener">'+esc(l.label)+' ↗</a>').join("")+(i.copyText?'<button data-copy="'+i.id+'">Скопировать инструкцию</button>':"")+'</div></section>';
    const audience=audienceText(i);
    const overview=isWinter(i)?'<section class="detail-overview">'+winterDates(i).map(([label,date])=>'<div><span>'+esc(label)+'</span><strong>'+esc(date)+'</strong></div>').join("")+'</section>':'<section class="detail-overview"><div><span>Срок</span><strong>'+esc(deadlineLabel(i))+'</strong></div>'+(i.eventDate?'<div><span>Дата события</span><strong>'+esc(fmt(i.eventDate))+'</strong></div>':"")+(i.reportDeadline?'<div><span>Публикация / отчёт</span><strong>до '+esc(fmt(i.reportDeadline))+'</strong></div>':"")+(audience?'<div><span>Для кого</span><strong>'+esc(audience.replace("Кому: ",""))+'</strong></div>':"")+'</section>';
    const cal=selected?calendarEventFor(i,selected):pastCard(i)?null:calendarEventFor(i);
    const calendarActions=cal?'<section class="calendar-add"><div><span>Не пропустить дату</span><strong>Добавить в свой календарь</strong><small>'+esc(fmtYear(cal.date))+'</small></div><div class="calendar-add-actions"><a href="'+safeUrl(googleCalendarUrl(i,selected))+'" target="_blank" rel="noopener" class="google-calendar-btn">Google Calendar ↗</a><button type="button" data-apple-calendar="'+esc(i.id)+'"'+(selected?calendarSelectionAttrs(selected):"")+' class="apple-calendar-btn">Apple Calendar / .ics ↓</button></div></section>':"";
    $("#modalContent").innerHTML='<div class="modal-kicker"><span class="badge">'+esc(pastCard(i)?(isDed(i)?"ДЕД · срок прошёл":"Архив · срок прошёл"):expired(i)&&reportPending(i)?"Публикация / отчёт":isDed(i)?"ДЕД":typeLabel[i.type]||i.type)+'</span><span class="tag">'+esc(i.category)+'</span>'+badgeMarkup(i)+'</div><h2 id="modalTitle">'+esc(i.title)+ '</h2>'+(visual?'<div class="visual-card-actions"><button type="button" data-kem-edit="'+esc(i.id)+'">Изменить карточку</button></div>':'<div class="modal-save">'+favoriteButton("item:"+i.id,i.title)+'<span>Сохранить в избранном</span></div>')+'<p class="modal-summary">' +esc(i.short)+'</p>'+overview+selectionBox+'<div id="kemReminderSlot"></div>'+calendarActions+detail;
    if(!visual&&window.KemCalendarReminders){
      const dateMap=new Map();
      for(const e of calendarEntries()){
        if(e.item.id!==id||e.finished||e.date<todayMoscow||dateMap.has(e.date))continue;
        dateMap.set(e.date,{date:e.date,label:[e.label,e.boundary==="start"?"начало этапа":e.boundary==="end"?"завершение этапа":""].filter(Boolean).join(" · ")||"Дата мероприятия"});
      }
      if(cal?.date>=todayMoscow&&!dateMap.has(cal.date))dateMap.set(cal.date,{date:cal.date,label:cal.kind==="report"?"Публикация и отчёт":"Срок или дата мероприятия"});
      if(selected&&selected.date>=todayMoscow)dateMap.set(selected.date,{date:selected.date,label:selected.title});
      const dates=[...dateMap.values()].sort((a,b)=>a.date.localeCompare(b.date));
      window.KemCalendarReminders.mount($("#kemReminderSlot"),{id,title:i.title,dates,preferred:selected?.date||preferredDate});
    }
    if($("#detailModal").hidden)lastFocused=document.activeElement;
    $("#searchPanel").hidden=true;
    $("#detailModal").hidden=false;
    document.body.style.overflow="hidden";
    const url=new URL(location.href);
    url.searchParams.set("card",i.id);
    for(const k of ["date","stage","kind"])url.searchParams.delete(k);
    if(selected){
      url.searchParams.set("date",selected.date);
      if(selected.stageId)url.searchParams.set("stage",selected.stageId);
      url.searchParams.set("kind",selected.kind);
    }
    history.replaceState(null,"",url);
    requestAnimationFrame(()=>{const closeBtn=$(".modal-close");if(closeBtn)closeBtn.focus()});
  }

  function closeModal(){ const modal=$("#detailModal"); if(!modal.hidden){modal.hidden=true;document.body.style.overflow="";const url=new URL(location.href);url.searchParams.delete("card");url.searchParams.delete("date");url.searchParams.delete("stage");url.searchParams.delete("kind");history.replaceState(null,"",url);if(lastFocused&&lastFocused.focus)lastFocused.focus();} }
  function toast(t){ const el=$("#toast"); el.textContent=t; el.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),1800); }

  async function copyItem(id,hashtags=false){
    const i=items.find(x=>x.id===id); if(!i)return;
    const text=hashtags?(i.hashtagsByOrg||i.hashtags||[]).join(i.hashtagsByOrg?"\n":" "):(i.copyText||i.short||i.title);
    try{ await navigator.clipboard.writeText(text); toast("Скопировано"); }catch{ toast("Не удалось скопировать"); }
  }

  const normalizeSearch=s=>String(s||"").toLowerCase().replaceAll("ё","е").trim();
  const searchAliases=i=>{
    const t=normalizeSearch(i.title), found=[];
    if(/российская школьная весна/.test(t))found.push("ршв");
    if(/российский детский дед мороз/.test(t))found.push("рддм");
    if(isDed(i))found.push("дед дни единых действий");
    return found.join(" ");
  };
  function doSearch(q){
    q=normalizeSearch(q);
    const panel=$("#searchPanel");
    if(!q){panel.hidden=true;panel.innerHTML="";return}
    const resItems=items.filter(i=>isPublic(i)&&normalizeSearch([
      i.title,i.short,i.category,searchAliases(i),
      ...(i.steps||[]),...(i.hashtags||[]),...(i.formats||[]),...(i.notes||[]),...(i.deliverables||[]),
      ...(i.links||[]).flatMap(x=>[x.label,x.url]),
      ...(i.materials||[]).flatMap(x=>[x.label,x.url]),
      ...(i.attachments||[]).map(x=>x.name)
    ].join(" ")).includes(q)).slice(0,7);
    const resDocs=(D.documents||[]).filter(d=>isPublicDocument(d)&&normalizeSearch([d.title,d.description,d.kind].join(" ")).includes(q)).slice(0,4);
    const itemHtml=resItems.map(i=>'<button class="search-result" data-open="'+i.id+'"><strong>'+esc(i.title)+'</strong><span>'+(pastCard(i)?"Архив · ":expired(i)&&reportPending(i)?"Публикация / отчёт · ":"Актуальное · ")+esc(i.category||typeLabel[i.type])+'</span></button>').join("");
    const docHtml=resDocs.map(d=>d.itemId
      ? '<button class="search-result" data-open="'+d.itemId+'"><strong>'+esc(d.title)+'</strong><span>'+esc(d.kind)+'</span></button>'
      : '<a class="search-result" href="'+safeUrl(d.url)+'" target="_blank" rel="noopener"><strong>'+esc(d.title)+'</strong><span>'+esc(d.kind)+'</span></a>').join("");
    panel.innerHTML='<strong>Результаты поиска</strong><div class="search-results">'+(itemHtml+docHtml||'<span>Ничего не найдено</span>')+'</div>';
    panel.hidden=false;
  }

  document.addEventListener("click",e=>{
    const attachment=e.target.closest('a[href^="/files/"]');
    if(attachment){e.preventDefault();window.DASHBOARD_ACCESS.download(attachment.getAttribute("href")).catch(error=>toast(error.message));return;}

    const anchor=e.target.closest('a[href^="#"]');
    if(anchor) revealSection(anchor.getAttribute("href"));
    let x=e.target.closest("[data-favorite]");if(x){
      const key=x.dataset.favorite;
      const wasSaved=favorites.has(key);
      const inFavorites=Boolean(x.closest("#favoritesList"));
      if(wasSaved)favorites.delete(key);else favorites.add(key);
      savePreferences();refreshFavoriteButtons();renderFavorites();
      if(inFavorites){const target=$("#favoritesList [data-favorite]")||$("#favorites .section-summary");if(target)target.focus()}
      toast(wasSaved?"Убрано из избранного":"Добавлено в избранное");return;
    }
    x=e.target.closest("[data-sections]");if(x){
      const open=x.dataset.sections==="expand";
      sectionDisclosures().forEach(el=>{el.open=open});rememberSections();return;
    }
    x=e.target.closest("[data-view]");if(x){preferences.view=x.dataset.view;savePreferences();applyView();return}
    x=e.target.closest("[data-open]"); if(x){openModal(x.dataset.open,x.dataset.calendarDate,x.dataset.calendarStage,x.dataset.calendarKind);return}
    x=e.target.closest("#moreCurrent");if(x){showFullCurrent=!showFullCurrent;renderCurrent();return}
    x=e.target.closest("[data-current-filter]");if(x){currentFilter=x.dataset.currentFilter;showFullCurrent=false;renderCurrent();$('[data-current-filter="'+currentFilter+'"]')?.focus({preventScroll:true});return}
    x=e.target.closest("[data-calendar-filter]"); if(x){calendarFilter=x.dataset.calendarFilter;renderCalendar();return}
    x=e.target.closest("[data-month]"); if(x){calendarMonth=x.dataset.month;renderCalendar();$('[data-month="'+calendarMonth+'"]')?.focus({preventScroll:true});return}
    x=e.target.closest("[data-close-modal]"); if(x){closeModal();return}
    x=e.target.closest("[data-copy-hashtags]"); if(x){copyItem(x.dataset.copyHashtags,true);return}
    x=e.target.closest("[data-apple-calendar]"); if(x){const item=items.find(i=>i.id===x.dataset.appleCalendar);if(item)downloadIcs(item,selectedCalendarEntry(item,x.dataset.calendarDate,x.dataset.calendarStage,x.dataset.calendarKind));return}
    x=e.target.closest("[data-copy]"); if(x){copyItem(x.dataset.copy);return}
    x=e.target.closest("[data-toast]"); if(x){toast(x.dataset.toast);return}
    if(!e.target.closest(".search-panel")&&!e.target.closest(".search-wrap")){const panel=$("#searchPanel");if(panel)panel.hidden=true;}
  });

  document.addEventListener("change",e=>{
    if(e.target.id==="calendarMonthSelect"&&/^\d{4}-\d{2}$/.test(e.target.value)){
      calendarMonth=e.target.value;renderCalendar();$("#calendarMonthSelect")?.focus({preventScroll:true});
    }
  });
  const searchInput=$("#globalSearch");
  if(searchInput) searchInput.oninput=e=>doSearch(e.target.value);
  document.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();const input=$("#globalSearch");if(input){if($("#dashboard").hidden){location.hash="#top";routeWorkspace();}input.focus()}}
    if(e.key==="Escape"){closeModal();const panel=$("#searchPanel");if(panel)panel.hidden=true;document.body.style.overflow="";return}
    const modal=$("#detailModal");
    if(e.key==="Tab"&&modal&&!modal.hidden){
      const focusables=$$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary',modal).filter(x=>x.offsetParent!==null);
      if(!focusables.length)return;
      const first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });

  const shortcut=$("#searchShortcut");
  if(shortcut) shortcut.textContent=/Mac|iPhone|iPad/i.test(navigator.platform||"")?"⌘ K":"Ctrl K";
  window.addEventListener("storage",e=>{
    if(e.key!==preferencesKey&&e.key!==null)return;
    preferences=readPreferences();favorites=new Set(Array.isArray(preferences.favorites)?preferences.favorites.filter(x=>typeof x==="string"):[]);
    applyView();refreshFavoriteButtons();renderFavorites();
  });
  run("view",applyView);
  run("section-numbers",numberSections);
  run("settings",applySiteSettings);
  run("freshness",renderFreshness);
  run("hero",renderHero);
  run("current",renderCurrent);
  run("calendar",renderCalendar);
  run("docs",renderDocs);
  run("favorites",renderFavorites);
  run("sidebar",setupSidebar);
  function renderPrimary(){
    const root=$("#primaryContent");
    const contest=items.find(i=>i.id==="primary-contest"&&isPublic(i));
    if(!contest){root.innerHTML='<h1 id="primaryTitle" tabindex="-1">Конкурс первичных отделений</h1><p class="empty">Материалы конкурса готовятся.</p>';return;}
    const stages=stagesFor(contest);
    const tasks=stages.map(stage=>items.find(i=>i.id===stage.itemId&&i.type==="task"&&isPublic(i))).filter(Boolean);
    const uniqueTasks=[...new Map(tasks.map(i=>[i.id,i])).values()];
    const activeTasks=uniqueTasks.filter(i=>!expired(i)||reportPending(i));
    const taskCards=list=>'<div class="primary-task-list">'+list.map(i=>'<button class="saved-entry" data-open="'+esc(i.id)+'"><strong>'+esc(i.title)+'</strong><span>'+esc(i.short)+'</span>'+(nextDeadline(i)?'<em>До '+esc(fmtYear(nextDeadline(i)))+'</em>':'')+'</button>').join('')+'</div>';
    const current=stages.filter(stage=>futureStage(stage)).sort((a,b)=>(a.start||a.end||a.monthStart||"9999").localeCompare(b.start||b.end||b.monthStart||"9999"));
    const rows=list=>'<ol class="primary-stages">'+list.map(stage=>'<li><span class="primary-stage-label">'+esc(calendarLabel(stage.title,stage.kind,{label:stage.label,type:contest.type,stage:true}))+'</span><h3>'+esc(stage.title)+'</h3><p class="primary-stage-date">'+esc(stagePeriod(stage))+'</p>'+(stage.note?'<p>'+esc(stage.note)+'</p>':"")+(stage.itemId&&uniqueTasks.some(i=>i.id===stage.itemId)?'<button class="secondary-action" type="button" data-open="'+esc(stage.itemId)+'">Открыть задание</button>':"")+'</li>').join("")+'</ol>';
    const deadlines=[stages.find(stage=>stage.id==="applications"),stages.find(stage=>stage.id==="moderation")].filter(stage=>stage&&futureStage(stage));
    root.innerHTML='<section class="primary-intro"><p class="curator-kicker">Сезон 2026–2027</p><h1 id="primaryTitle" tabindex="-1">Конкурс первичных отделений</h1><p class="portal-lead">'+esc(contest.short)+'</p><button class="primary-action" type="button" data-open="'+esc(contest.id)+'">Условия и документы</button> <a class="primary-action" href="./planner/guide/?v=open2">Открыть конкурс трёх лиг</a></section>'+
      (deadlines.length?'<div class="primary-deadlines">'+deadlines.map(stage=>'<article><h2>'+esc(calendarLabel(stage.title,stage.kind,{label:stage.label,stage:true}))+'</h2><strong>'+esc(stagePeriod(stage))+'</strong>'+(stage.note?'<p>'+esc(stage.note)+'</p>':"")+'</article>').join("")+'</div>':"")+
      '<section class="primary-panel" aria-labelledby="primaryTasksTitle"><h2 id="primaryTasksTitle">Конкурсные задания</h2>'+(activeTasks.length?taskCards(activeTasks):'<p>'+ (uniqueTasks.length?'Сейчас нет опубликованных заданий с действующим сроком.':'Задания с конкретными сроками появятся здесь после получения материалов конкурса.')+'</p>')+'</section>'+
      '<section class="primary-panel" aria-labelledby="primaryStagesTitle"><h2 id="primaryStagesTitle">Этапы и сроки</h2>'+ (current.length?rows(current):'<p>Все опубликованные этапы завершены.</p>')+'</section>';
  }
  let workspaceReady=false;
  function routeWorkspace(focus=false){
    if(!workspaceReady)return;
    const hash=canonicalSection(location.hash);
    const deepCard=new URL(location.href).searchParams.get("card");
    const primary=items.find(i=>i.id==="primary-contest"&&isPublic(i));
    const primaryIds=new Set([primary?.id,...stagesFor(primary||{}).map(stage=>stage.itemId)].filter(Boolean));
    const view=hash==="#home"?"home":hash==="#primary"?"primary":hash?"calendar":deepCard?(primaryIds.has(deepCard)?"primary":"calendar"):"calendar";
    if(document.body.dataset.workspace&&document.body.dataset.workspace!==view)closeModal();
    document.body.dataset.workspace=view;
    $("#dashboard").hidden=view!=="calendar";
    $("#primaryWorkspace").hidden=view!=="primary";
    $("#searchPanel").hidden=true;
    document.title=(view==="home"?"Выбор раздела":view==="primary"?"Конкурс первичных отделений":"Календарь и материалы")+" · Первые · Кемский округ";
    if(view==="calendar")revealSection(hash);
    window.dispatchEvent(new Event("resize"));
    requestAnimationFrame(()=>{
      const target=view==="home"?$("#workspaceTitle"):view==="primary"?$("#primaryTitle"):(/^#[a-z-]+$/.test(hash)?$(hash):null)||$("#top");
      if(view==="calendar")target?.scrollIntoView();else window.scrollTo(0,0);
      if(focus){const heading=view==="calendar"?$("summary",target)||$("h1",target):target;heading?.focus({preventScroll:true});}
    });
  }
  window.DASHBOARD_PORTAL={open(){
    workspaceReady=true;
    renderPrimary();
    routeWorkspace();
    const deepLinkedCard=new URL(location.href).searchParams.get("card");
    if(deepLinkedCard){
      if(items.some(i=>i.id===deepLinkedCard&&isPublic(i)))modalFromUrl(deepLinkedCard);
      else{
        const url=new URL(location.href);
        url.searchParams.delete("card");
        history.replaceState(null,"",url);
        toast("Карточка больше не актуальна");
      }
    }
  }};
  if(visual){
    const target=$(".disclosure-actions");
    if(target){const add=document.createElement("button");add.type="button";add.dataset.kemNew="";add.textContent="+ Карточка";target.prepend(add);}
    window.DASHBOARD_PORTAL.applyVisual=data=>{
      D=data;items=mapItems(data);
      for(const render of [renderFreshness,applySiteSettings,renderHero,renderCurrent,renderCalendar,renderDocs,renderFavorites])run(render.name,render);
      const id=new URL(location.href).searchParams.get("card");
      if(id&&!items.some(i=>i.id===id&&isPublic(i)))closeModal();
      else if(id&&!$("#detailModal").hidden)modalFromUrl(id);
    };
  }
  function refreshPublicDay(){
    const next=moscowDay.format(new Date());
    if(next===todayMoscow)return;
    const previousYm=currentYm;
    todayMoscow=next;
    now=new Date(next+"T12:00:00");
    currentYm=next.slice(0,7);
    if(calendarMonth===previousYm)calendarMonth=currentYm;
    for(const render of [renderHero,renderCurrent,renderCalendar,renderDocs,renderFavorites,renderPrimary])run(render.name,render);
    const id=new URL(location.href).searchParams.get("card");
    if(id&&!items.some(i=>i.id===id&&isPublic(i)))closeModal();
    const search=$("#searchPanel");
    if(search&&!search.hidden&&searchInput)doSearch(searchInput.value);
  }
  // Backwards-compatible while the cached HTML may still contain the old archive controls.
  $$('#archive, a[href="#archive"], .calendar-history').forEach(el=>el.remove());
  window.setInterval(refreshPublicDay,30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshPublicDay()});
  window.addEventListener("hashchange",()=>routeWorkspace(true));
})();
