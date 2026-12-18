(()=>{
  const version=new URL(document.currentScript.src).searchParams.get('v')||'development';
  const message=document.querySelector('#curatorMessage');
  const gate=document.querySelector('#curatorAccess');
  function followSection() {
    if(location.hash==='#home') {location.replace('./');return true;}
    if(location.hash==='#primary'||new URLSearchParams(location.search).get('card')==='primary-contest') {
      location.replace('./planner/guide/?v=open2');return true;
    }
    return false;
  }
  if(new URL(location.href).searchParams.get("visualEditor")==="1" && window.parent!==window){
    let loading=false;
    const send=type=>window.parent.postMessage({type},location.origin);
    document.documentElement.dataset.kemVisual="true";
    window.KEM_ADMIN_PREVIEW=true;
    window.addEventListener("message",e=>{
      if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=="kem-visual-data")return;
      const payload=e.data.data;
      if(!payload||!Array.isArray(payload.items)||!Array.isArray(payload.documents))return;
      window.DASHBOARD_DATA=payload;
      if(window.DASHBOARD_PORTAL?.applyVisual){window.DASHBOARD_PORTAL.applyVisual(payload);return;}
      if(loading)return;
      loading=true;
      const script=document.createElement("script");
      script.src="./app.js?v="+encodeURIComponent(version);
      script.onload=()=>{gate.hidden=true;window.DASHBOARD_PORTAL.open();};
      script.onerror=()=>send("kem-visual-error");
      document.body.append(script);
    });
    document.addEventListener("click",e=>{
      const marker=e.target.closest("[data-kem-edit]");
      if(marker){e.preventDefault();window.parent.postMessage({type:"kem-visual-edit",id:marker.dataset.kemEdit},location.origin);return;}
      if(e.target.closest("[data-kem-new]")){e.preventDefault();send("kem-visual-new");return;}
      const link=e.target.closest("a[href]");
      if(link && !link.getAttribute("href").startsWith("#")){
        link.target="_blank";link.rel="noopener noreferrer";
      }
    },true);
    send("kem-visual-ready");return;
  }
  if(followSection()) return;
  if(Date.now()>=Date.parse('2027-01-15T00:00:00+03:00'))document.querySelector('.winter-header')?.remove();
  window.addEventListener('hashchange',followSection);
  async function request(path,options={}){
    const response=await window.kpoConnection.request(path,options);
    if(!response.ok){let details={};try{details=await response.clone().json()}catch{}
      throw Error(details.error||'Не удалось загрузить данные. Повторите попытку позже.');}
    return response;
  }
  async function download(path){
    if(!/^\/files\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Неверная ссылка на файл.');
    const response=await request('/content?file='+encodeURIComponent(path.slice(1)));
    const blob=await response.blob(),url=URL.createObjectURL(blob);
    const encoded=(response.headers.get('Content-Disposition')||'').match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    let name=path.split('/').pop();try{if(encoded)name=decodeURIComponent(encoded)}catch{}
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const goHome=()=>location.assign('./');
  window.DASHBOARD_ACCESS={download,logout:goHome};
  async function open(){
    let result, snapshot=false;
    try {
      const embedded=document.querySelector('#calendarPublicData');
      if(embedded){
        const data=JSON.parse(embedded.textContent);
        if(Array.isArray(data.items)&&data.items.length&&Array.isArray(data.documents)){result={data};snapshot=true;}
      }
      if(!result){
      const response=await request('/content');
      result=await response.json();
      if(!result.ok||!Array.isArray(result.data?.items))throw Error('Ошибка загрузки.');
      }
    } catch {
      const response=await fetch('./calendar-public.json?v='+encodeURIComponent(version),{credentials:'omit'});
      if(!response.ok)throw Error('Открытый календарь недоступен.');
      const data=await response.json();
      if(!Array.isArray(data.items)||!data.items.length||!Array.isArray(data.documents))throw Error('Нет опубликованных материалов.');
      result={data};snapshot=true;
    }
    window.DASHBOARD_DATA=result.data;
    const notice=document.querySelector('#calendarPublicNotice');
    if(notice)notice.hidden=!snapshot;
    const script=document.createElement('script');script.src='./app.js?v='+encodeURIComponent(version);
    await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(Error('Не удалось открыть кабинет.'));document.body.append(script)});
    gate.hidden=true;
    window.DASHBOARD_PORTAL.open();
  }
  const recovery=document.querySelector('#loadRecovery');
  function loadContent(){
    recovery.hidden=true;
    message.textContent='Загружаем опубликованные материалы.';
    const slow=setTimeout(()=>{
      message.textContent='Ответ задерживается. Можно перейти к заданиям, пока загружается календарь.';
    },6000);
    return open().catch(()=>{
      gate.hidden=false;
      message.textContent=navigator.onLine?'Пока не удалось загрузить календарь и материалы.':'Нет соединения с интернетом. После подключения повторите загрузку.';
      recovery.hidden=false;
    }).finally(()=>clearTimeout(slow));
  }
  document.querySelector('#retryContent').addEventListener('click',loadContent);
  gate.hidden=false;
  loadContent();
})();
