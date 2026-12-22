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
  if(followSection()) return;
  if(Date.now()>=Date.parse('2027-01-15T00:00:00+03:00'))document.querySelector('.winter-header')?.remove();
  window.addEventListener('hashchange',followSection);
  const goHome=()=>location.assign('./');
  window.DASHBOARD_ACCESS={download:()=>Promise.reject(Error('Скачивание закрытых материалов приостановлено.')),logout:goHome};
  async function open(){
    let result, snapshot=false;
    try {
      const embedded=document.querySelector('#calendarPublicData');
      if(embedded){
        const data=JSON.parse(embedded.textContent);
        if(Array.isArray(data.items)&&data.items.length&&Array.isArray(data.documents)){result={data};snapshot=true;}
      }
      if(!result)throw Error('Загрузите открытую сводку.');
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
