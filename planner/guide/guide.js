import {createDecemberNotice} from './december-guidance.js?v=compact2';
import {mountRecommendedDays} from './recommended-days.js?v=kem18b';
import {setupTransfer,mountChecklists, showVariant, leagueTasks, taskVariants, recordFor, printContent} from './checklist-reader.js?v=20261225-exact';
(()=>{
  const $=id=>document.getElementById(id);
  $('december-explanation').append(createDecemberNotice());
  let data, tasks;
  const preference='kem.guide.league.26-27';
  function remember(){try{localStorage.setItem(preference,$('league').value)}catch{}}
  setupTransfer();
  $('shareTask').onclick=async()=>{
    const url=new URL(location.href);
    url.search=new URLSearchParams({league:$('league').value,task:currentTask().number,variant:$('variant').value});
    url.hash='assignments';
    try{await navigator.clipboard.writeText(url.href);$('shareTask').textContent='Скопировано';setTimeout(()=>$('shareTask').textContent='Ссылка на вариант',2000)}
    catch{prompt('Скопируйте ссылку',url.href)}
  };
  function options(id,values){$(id).replaceChildren(...values.map(([value,label])=>new Option(label,value)));}
  function chooseLeague(){
    const league=$('league').value;
    tasks=leagueTasks(data.tasks,league);
    options('task',tasks.map(t=>[t.key,'№ '+t.number+' · '+t.title]));
    chooseTask();
  }
  function currentTask(){return tasks.find(t=>t.key===$('task').value);}
  function chooseTask(requested=''){
    const variants=taskVariants(data,$('league').value,currentTask());
    options('variant',variants.map((v,i)=>[v.id,v.sourceKey?'Замена по п. 16.4 · '+v.title:(currentTask().key==='pl-15'?v.title:'Вариант № '+(i+1)+' · '+v.title)]));
    $('taskFullName').textContent='№ '+currentTask().number+' · '+currentTask().title;
    $('variantChoice').hidden=variants.length<2;
    if(typeof requested==='string'&&variants.some(v=>v.id===requested))$('variant').value=requested;
    const quick=$('taskQuick');quick.replaceChildren();
    for(const task of tasks){const b=document.createElement('button');b.type='button';b.className='quick-task';b.setAttribute('aria-pressed',String(task.key===$('task').value));
      const n=document.createElement('span');n.className='quick-number';n.textContent='№ '+task.number;
      const name=document.createElement('span');name.textContent=task.title;
      const points=document.createElement('small');points.textContent=task.points+' б.';
      b.append(n,name,points);b.addEventListener('click',()=>{$('task').value=task.key;chooseTask();$('detail').focus({preventScroll:true});});quick.append(b);}
    render();
  }
  function render(){
    const t=currentTask(),v=taskVariants(data,$('league').value,t).find(v=>v.id===$('variant').value),r=recordFor(data,t,v);
    $('variantFullName').textContent=v.sourceKey?'Замена по п. 16.4: '+v.title:(t.key==='pl-15'?v.title:'Вариант № '+(taskVariants(data,$('league').value,t).findIndex(x=>x.id===v.id)+1)+' · '+v.title);
    showVariant($('detail'), $('league').value, t, v, r);
  }
  function switchSection() {
    const titles = {assignments:'Задания общего зачёта', checklists:'Чек-листы', ded:'Рекомендованные ДЕД'};
    if(['#dashboard','#monitor'].includes(location.hash))history.replaceState(null,'','#assignments');
    const requested = location.hash.slice(1);
    const active = Object.hasOwn(titles, requested) ? requested : 'assignments';
    for (const id of Object.keys(titles)) $(id).hidden = id !== active || (!['ded'].includes(id) && !data);
    $('loading').hidden = Boolean(data) || ['ded'].includes(active);
    for (const link of $('sections').querySelectorAll('a')) {
      if (link.hash === '#' + active) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    $('december-explanation').hidden=active!=='ded';
    $('transfer').hidden=!data||!['assignments','checklists'].includes(active);
    $('winterGuide').hidden=active!=='ded'||Date.now()>=Date.parse('2027-01-15T00:00:00+03:00');
    $('pageTitle').textContent = titles[active];
    document.title = $('pageTitle').textContent + ' · Конкурс первичек';
  }
  if(['#dashboard','#monitor'].includes(location.hash))history.replaceState(null,'','#assignments');
  window.addEventListener('hashchange', switchSection);
  switchSection();
  async function loadCatalog() {
    $('retry').hidden=true;
    $('status').textContent='Загружаем задания…';
    try {
      const response=await fetch('./catalog.json?v=20261225-exact');
      if (!response.ok) throw new Error();
      data=await response.json();
      const params=new URLSearchParams(location.search);
      try{const saved=localStorage.getItem(preference);if(['lv','pl','lo'].includes(saved))$('league').value=saved}catch{}
      if(['lv','pl','lo'].includes(params.get('league')))$('league').value=params.get('league');
      chooseLeague();
      const requestedTask=tasks.find(t=>t.number===Number(params.get('task')));if(requestedTask){$('task').value=requestedTask.key;chooseTask(params.get('variant')||'');}
      mountChecklists($('checklists'),data,$('league').value,code=>{
        if($('league').value===code)return;
        $('league').value=code;chooseLeague();remember();
      });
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
  $('league').onchange=()=>{
    if(!data)return;
    chooseLeague();remember();
    $('checklists').querySelector('.cl-'+$('league').value)?.click();
  };$('task').onchange=chooseTask;$('variant').onchange=render;
  $('print').onclick=()=>printContent($('detail'));
})();
