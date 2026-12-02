import {createDecemberNotice} from './december-guidance.js';
import {mountRecommendedDays} from './recommended-days.js?v=december2';
import {mountChecklists, showVariant, leagueTasks} from './checklist-reader.js?v=league1';
(()=>{
  const $=id=>document.getElementById(id);
  $('december-explanation').append(createDecemberNotice());
  let data, tasks;
  function options(id,values){$(id).replaceChildren(...values.map(([value,label])=>new Option(label,value)));}
  function chooseLeague(){
    const league=$('league').value;
    tasks=leagueTasks(data.tasks,league);
    options('task',tasks.map(t=>[t.key,'№ '+t.number+' · '+t.title+(league==='pl'&&t.key==='lv-15'?' (замена по п. 16.4)':'')]));
    chooseTask();
  }
  function currentTask(){return tasks.find(t=>t.key===$('task').value);}
  function chooseTask(){options('variant',currentTask().variants.map((v,i)=>[v.id,(i+1)+'. '+v.title]));render();}
  function render(){
    const t=currentTask(),v=t.variants.find(v=>v.id===$('variant').value),r=data.checklists.find(r=>r.key===t.key&&r.variantId===v.id);
    showVariant($('detail'), $('league').value, t, v, r);
  }
  function switchSection() {
    const titles = {assignments:'Задания общего зачёта', checklists:'Чек-листы', ded:'Рекомендованные ДЕД', monitor:'Мониторинг первичек'};
    const requested = location.hash.slice(1)==='dashboard' ? 'monitor' : location.hash.slice(1);
    const active = Object.hasOwn(titles, requested) ? requested : 'assignments';
    for (const id of Object.keys(titles)) $(id).hidden = id !== active || (!['ded','monitor'].includes(id) && !data);
    $('loading').hidden = Boolean(data) || ['ded','monitor'].includes(active);
    for (const link of $('sections').querySelectorAll('a')) {
      if (link.hash === '#' + active) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    document.body.classList.toggle('monitor-view',active==='monitor');
    $('december-explanation').hidden=active==='monitor';
    if(active==='monitor')openMonitor();
    $('pageTitle').textContent = titles[active];
    document.title = $('pageTitle').textContent + ' · Конкурс первичек';
  }
  let monitorObserver;
  function resizeMonitor(){
    const frame=$('monitorFrame');
    try {const main=frame.contentDocument?.querySelector('main');
      if(main && !$('monitor').hidden)frame.style.height=Math.max(250,Math.ceil(main.getBoundingClientRect().height)+12)+'px';
    } catch {}
  }
  function openMonitor(){
    const frame=$('monitorFrame');
    if(!frame.hasAttribute('src'))frame.src=frame.dataset.src;
    else requestAnimationFrame(resizeMonitor);
  }
  $('monitorFrame').addEventListener('load',()=>{
    monitorObserver?.disconnect();
    try {const main=$('monitorFrame').contentDocument?.querySelector('main');
      if(main){monitorObserver=new ResizeObserver(resizeMonitor);monitorObserver.observe(main);resizeMonitor();}
    } catch {}
  });
  window.addEventListener('resize',resizeMonitor);
  if(location.hash==='#dashboard')history.replaceState(null,'','#monitor');
  window.addEventListener('hashchange', switchSection);
  switchSection();
  async function loadCatalog() {
    $('retry').hidden=true;
    $('status').textContent='Загружаем задания…';
    try {
      const response=await fetch('./catalog.json');
      if (!response.ok) throw new Error();
      data=await response.json();
      chooseLeague();
      mountChecklists($('checklists'),data,$('league').value);
      switchSection();
    } catch {
      data=undefined;
      switchSection();
      $('status').textContent='Не удалось загрузить задания. Проверьте соединение и попробуйте ещё раз.';
      $('retry').hidden=false;
    }
  }
  mountRecommendedDays($('ded'));
  $('retry').addEventListener('click',loadCatalog);
  loadCatalog();
  $('league').onchange=chooseLeague;$('task').onchange=chooseTask;$('variant').onchange=render;
  $('print').onclick=()=>window.print();
})();
