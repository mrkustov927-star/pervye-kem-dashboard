import {firstLeagueDetails} from './first-league.js?v=compact2';
import {appendTaskRecommendations} from './december-guidance.js?v=compact2';
import {scoreActions} from './checklist-scores.js';
import {taskMaterials} from './task-materials.js';
import {contestCards} from './checklist-cards.js';

const leagues={lv:'Лига возможностей',pl:'Первая лига',lo:'Лига открытий'};
const seasonTeams={
 lv:['Кривопорожская СОШ','Подужемская СОШ'],
 pl:['Рабочеостровская СОШ','Кемская СОШ № 3','Кемская СОШ № 1'],
 lo:['Дом творчества','Детский сад № 1 (Рабочеостровск)','Детский сад № 4 (Кемь)']
};
const official='https://первичка.будьвдвижении.рф/';
const order='https://cloud.mail.ru/public/e9J2/qML4h896y';
const competitionRules='https://mk.mosreg.ru/download/document/18427161';
const nashZakon='../../calendar.html?card=dec-2026-nash-zakon#calendar';
const storage='pervye-kem:competition-checks:2026-27:v1';
let marked=new Set();
try{const value=JSON.parse(localStorage.getItem(storage)||'[]');if(Array.isArray(value))marked=new Set(value.filter(v=>typeof v==='string'));}catch{}
function el(tag,text='',className=''){
 const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;
}
function btn(label,fn,cls=''){const n=el('button',label,cls);n.type='button';n.addEventListener('click',fn);return n;}
function a(label,href){const n=el('a',label);n.href=href;if(/^https:\/\//i.test(href)){n.target='_blank';n.rel='noopener noreferrer';}return n;}
function list(node,title,values,tag='ul'){
 const rows=[...new Set((values??[]).filter(Boolean).map(x=>x.trim()))];
 if(!rows.length)return;
 if(title)node.append(el('h3',title));const l=el(tag);
 for(const text of rows)l.append(el('li',text));
 node.append(l);
}
function fold(title,cls=''){const d=el('details','','cl-fold '+cls);d.append(el('summary',title));return d;}
export function leagueTasks(tasks,league){
 return tasks.filter(t=>t.league===league||league==='pl'&&t.league==='lv'&&t.number!==15).sort((a,b)=>a.number-b.number);
}
export function taskVariants(data,league,t){
 if(league==='pl'&&t.key==='pl-15'){
  const replacement=data.tasks.find(x=>x.key==='lv-15');
  if(replacement)return [...t.variants,...replacement.variants.map(v=>({...v,sourceKey:replacement.key,optionLabel:v.title+' (только при отказе подшефной команды)'}))];
 }
 return t.variants;
}
export function recordFor(data,t,v){return data.checklists.find(r=>r.key===(v.sourceKey||t.key)&&r.variantId===v.id);}
function formLinks(id){
 const form1=['Паспорт проекта · форма № 1 (DOCX)', './forms/passport-form1.docx'];
 const form2=['Дорожная карта шефства · форма № 2 (DOCX)', './forms/roadmap-form2.docx'];
 return id==='mentoring'?[form2,form1]:id==='with_mentor'||id==='solo'?[form1]:[];
}
function contextCard(node,t,v){
 if(v.id==='mentoring'||v.id==='with_mentor'){
  const example=el('section','','task-example');
  example.append(el('h3','Пример совместного дела: «По законам сказки»'));
  const head=v.id==='mentoring'
   ?'Рабочеостровская СОШ и Кемская СОШ № 3 могут провести такую встречу каждая со своей закреплённой подшефной первичкой. Для шефа это одно из минимум четырёх мероприятий дорожной карты.'
   :'Для подшефной команды это одно из совместных мероприятий с шефом. Итог задания № 10 — паспорт совместного проекта, пост и закрытое видео. Дорожная карта остаётся отчётным документом шефа.';
  example.append(el('p',head));
  list(example,'',[
   'До встречи: выберите сказку вместе. Шефы помогают подготовить сюжет и карточки ролей, подшефные ребята предлагают вопросы и решения.',
   'На встрече: обе команды участвуют в сценке и обсуждении. Например, по «Заюшкиной избушке» вместе составьте плакат о том, как выслушать обе стороны и договориться.',
   'После: запишите вклад обеих команд и результат. Сохраните кадры совместной работы для видеоотчёта. У шефа занесите встречу в форму № 2; обе команды используют выводы при подготовке проекта.'
  ],'ol');
  example.append(el('p','С дошкольниками можно провести короткую кукольную сценку. Для отдельного зачёта этой акции как ДЕД формат «По законам сказки» рассчитан на начальную школу. Если сдаёте дело в рамках конкурсного задания, в Бортовой журнал его не дублируйте.'));
  example.append(a('Карточка акции: сценарий и материалы',nashZakon));
  node.append(example);
 }
 if(v.id==='journal'){
  const example=el('section','','task-example');
  example.append(el('h3','Пример ДЕД: «Наш закон»'),el('p','Если выполняете акцию отдельно, выберите официальный формат: «Конституция семьи», «По законам сказки» или «Закону быть». Для декабрьской акции 2026 года проведение и итоговый пост — до 16 декабря включительно. В посте покажите самостоятельный вклад ребят и результат.'));
  example.append(el('p','Хештеги для этого ДЕД: #НашЗакон #ДвижениеПервых #НавигаторыДетства #Росдетцентр #ПервичкаВДеле.'));
  example.append(a('Открыть три формата и материалы акции',nashZakon));
  node.append(example);
 }
}
function materialBlock(node,r,v){
 const section=el('section','','task-material-panel');section.append(el('h3','Материалы и приложения'));
 const forms=formLinks(v.id), links=[...forms,...taskMaterials(r)];
 if(forms.length)section.append(el('p','DOCX — редактируемые рабочие копии. Перед сдачей сверьте их с официальным приложением № 3 и сохраните в формате, который принимает ваш кабинет.'));
 if(v.id==='journal')links.push(['Календарь Первых и ДЕД: декабрьское разъяснение','https://t.me/konkurs_pervichek/480']);
 if(v.id==='spartak')section.append(el('p','Видеовызов ищите в карточке задания на конкурсной платформе.'));
 if(v.id==='mentoring'||v.id==='with_mentor')section.append(el('p','Входную диагностическую анкету заполните на официальном сайте конкурса. Паспорт проекта и дорожная карта — разные документы.'));
 links.push(['Порядок Общего зачёта и приложения № 1–3',order],['Официальный сайт и конкурсный кабинет',official]);
 const ul=el('ul'),seen=new Set();
 for(const [label,url] of links){
  if(seen.has(url)||!/^https:\/\/|^\.\/forms\//i.test(url))continue;
  seen.add(url);const li=el('li');const link=a(label,url);if(url.startsWith('./forms/'))link.download='';li.append(link);ul.append(li);
 }
 section.append(ul);node.append(section);
}
function persist(){
 try{localStorage.setItem(storage,JSON.stringify([...marked]));return true}
 catch{
  document.querySelectorAll('.task-verification .task-caption').forEach(p=>p.textContent='Браузер не сохранил отметки. Скачайте копию до закрытия страницы.');
  return false;
 }
}
function refreshMarks(){
 for(const box of document.querySelectorAll('input[data-check]'))box.checked=marked.has(box.dataset.check);
 for(const group of document.querySelectorAll('.task-verification')){
  const inputs=group.querySelectorAll('input');
  group.querySelector('.task-progress').textContent=group.querySelectorAll('input:checked').length+' из '+inputs.length;
 }
}
export function setupTransfer(){
 const get=id=>document.getElementById(id),input=get('marksFile'),message=get('marksResult');
 get('saveMarks').onclick=()=>{
  const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:storage,checks:[...marked]})],{type:'application/json'}));
  a.download='kem-checks-2026-27.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 get('loadMarks').onclick=()=>input.click();
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  try{
   if(file.size>500000)throw Error();
   const data=JSON.parse(await file.text());
   if(data.format!==storage||!Array.isArray(data.checks)||!data.checks.every(x=>typeof x==='string'&&x.length<250&&/^(lv|pl|lo)\/.+\/.+\/\d+$/.test(x)))throw Error();
   const before=marked.size;
   data.checks.forEach(x=>marked.add(x));refreshMarks();
   message.textContent=persist()?' Добавлено отметок: '+(marked.size-before):' Не удалось сохранить. Скачайте копию.';
  }catch{message.textContent=' Выберите файл отметок конкурса сезона 2026–2027.'}
  input.value='';
 };
 window.addEventListener('storage',e=>{
  if(e.key!==storage)return;
  try{const values=JSON.parse(e.newValue||'[]');if(Array.isArray(values)){marked=new Set(values);refreshMarks()}}catch{}
 });
}
function saveChecks(id,checked){
 if(checked)marked.add(id);else marked.delete(id);
 persist();
 for(const copy of document.querySelectorAll('[data-check]'))if(copy.dataset.check===id)copy.checked=checked;
 for(const group of document.querySelectorAll('.task-verification')){
  const boxes=[...group.querySelectorAll('input')];const progress=group.querySelector('.task-progress');
  if(progress)progress.textContent=boxes.filter(x=>x.checked).length+' из '+boxes.length;
 }
}
function worksheet(node,r,t,v){
 if(!r.worksheet?.length)return;
 const d=fold('Рабочий лист команды');
 const table=el('table'),head=table.createTHead().insertRow();
 r.worksheet.forEach(text=>{const cell=el('th',text);cell.scope='col';head.append(cell);});
 const count=r.rows||3,body=table.createTBody();
 for(let i=1;i<=count;i++){const row=body.insertRow();r.worksheet.forEach((_,j)=>row.insertCell().textContent=j===0?i+'.':'');}
 const csv=btn('Скачать рабочую таблицу (CSV)',()=>{
  const encode=s=>'"'+String(s).replaceAll('"','""')+'"';
  const rows=[r.worksheet,...Array.from({length:count},()=>r.worksheet.map(()=>''))];
  const blob=new Blob(['\ufeff',rows.map(row=>row.map(encode).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=a('',url);link.download='Первичка_задание_'+t.number+'_'+v.id+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },'cl-print');
 d.append(csv,table);node.append(d);
}
function buildReports(r,t,v,league){
 const exact=firstLeagueDetails(league,v.id);
 if(exact)return exact.fields.filter(x=>!x.startsWith('Этот вариант Первой лиги применяется'));
 return v.reports.map(x=>x.label.replace(/\s*\(по п\. 2\.3[^)]*\)/g,''));
}
function appendix(node,r,t,v,league){
 const reference=fold('Критерии, особые условия и частые ошибки');
 if(r.special)reference.append(el('p',r.special));
 if(r.alternative)reference.append(el('p',r.alternative));
 const section=el('section','','cl-scoring');section.append(el('h3','Как повысить оценку'));
 const scores=el('ul','','cl-criterion-list'),actions=scoreActions[r.key+'/'+v.id]??scoreActions[r.key]??[];
 const extra=firstLeagueDetails(league,v.id)?.evidence??[];
 for(const [i,c] of r.criteria.entries()){
  const li=el('li'),part=el('div','','cl-criterion');
  part.append(el('strong',c.title),el('span',actions[i]??c.topLevel));
  if(extra[i]&&extra[i]!==(actions[i]??c.topLevel))part.append(el('small','Чем подтвердить: '+extra[i]));
  li.append(el('strong','До '+c.maxPoints+' б.','cl-weight'),part);scores.append(li);
 }
 section.append(scores);reference.append(section);
 list(reference,'Частые ошибки',r.pitfalls);
 const examples=r.sections.flatMap(s=>s.items.filter(x=>x.method).map(x=>[x.label,x.method]));
 if(examples.length){
  const group=fold('Дополнительные подсказки');
  for(const [title,text] of examples)group.append(el('h4',title),el('p',text));
  reference.append(group);
 }
 reference.append(el('p','Источник: Порядок Общего зачёта, с. '+r.sourcePages.join(', ')+'.','cl-source'),a('Положение конкурса',competitionRules));
 node.append(reference);
}
export function showVariant(node,league,t,v,r){
 if(!r){node.replaceChildren(el('p','Не удалось открыть этот вариант. Выберите другое задание.'));return;}
 const card=contestCards[r.key+'/'+v.id]??contestCards[v.id];
 if(!card){node.replaceChildren(el('p','Для этого варианта пока нет инструкции. Откройте Порядок конкурса.'),a('Официальный сайт',official));return;}
 node.replaceChildren();
 node.append(el('p',leagues[league]+' · № '+t.number+' · до '+t.points+' баллов','task-kicker'),el('h2',v.title),el('p',v.specific||card.description,'cl-description'));
 if(v.sourceKey)node.append(el('p','Замена по п. 16.4: только если подшефная команда отказалась от дальнейшего участия и совместной работы. Обоснуйте переход в комментарии к отчёту.','task-alert'));
 else if(v.id==='with_mentor')node.append(el('p','Этот вариант выполняют подшефные команды. Если у вашей первички нет шефа, выберите «От идеи к делу».','task-alert'));
 else if(t.key==='lo-10'&&v.id==='solo')node.append(el('p','Этот вариант предназначен для команд без шефа. Подшефные выполняют «Вместе к общему делу».','task-alert'));
 if(v.needsAnnouncement)node.append(el('p','До мероприятия: опубликуйте анонс минимум за один календарный день. Укажите дату, время, место и как присоединиться.','task-alert'));
 node.append(el('p','Первичка ___________________   Дата __________   Ответственный __________','print-fields'));
 const steps=el('section','','task-algorithm');
 list(steps,'1. Что сделать',card.steps.map(([,instruction])=>instruction),'ol');node.append(steps);
 const reports=el('section','','cl-cabinet task-reports');
 list(reports,'2. Что загрузить в личный кабинет',buildReports(r,t,v,league));
 if(v.tags?.length)reports.append(el('p','Хештеги: '+[...new Set(v.tags)].join(' '),'task-tags'));
 if(r.alternative)reports.append(el('p','Замена формата отчёта для команд по п. 2.3 описана ниже, в особых условиях.','task-caption'));
 node.append(reports);
 const check=el('section','','task-verification');
 const rows=[...new Set([...card.steps.map(([label])=>label),'Ссылки открываются у проверяющего, сведения и материалы сверены.','Капитан отправил отчёт в официальном конкурсном кабинете.'])];
 const progress=el('span','','task-progress');progress.textContent=rows.filter((_,i)=>marked.has([league,r.key,v.id,i].join('/'))).length+' из '+rows.length;
 const head=el('div','','task-check-head');head.append(el('h3','3. Чек-лист перед сдачей'),progress);check.append(head);
 const ul=el('ul','','cl-checks');
 for(const [index,label] of rows.entries()){
  const l=el('label'),input=el('input');input.type='checkbox';input.dataset.check=[league,r.key,v.id,index].join('/');
  input.checked=marked.has(input.dataset.check);input.addEventListener('change',()=>saveChecks(input.dataset.check,input.checked));
  l.append(input,el('span',label));const li=el('li');li.append(l);ul.append(li);
 }
 check.append(ul,el('p','Отметки сохраняются в этом браузере. Они не отправляют отчёт.','task-caption'));node.append(check);
 const post=el('details','','publication-review');
 post.append(el('summary','Если нужен пост · проверка перед публикацией'));
 const checks=el('ul','','cl-checks');
 for(const text of ['Указаны первичка, дата, место и участники.','Понятно, кто предложил идею и что сделали ребята.','Описаны результат и вклад партнёров, если они участвовали.','Фото и видео подтверждают работу команды. Проверены разрешения на публикацию.','Название акции и обязательные хештеги сверены с условиями выбранного формата.','Ссылка доступна проверяющему.']){
  const li=el('li'),label=el('label'),box=el('input');box.type='checkbox';
  label.append(box,el('span',text));li.append(label);checks.append(li);
 }
 post.append(checks,el('p','Для самопроверки. Эти отметки действуют до смены карточки и не входят в конкурсный зачёт.','task-caption'));node.append(post);
 contextCard(node,t,v);materialBlock(node,r,v);if(v.id!=='journal')appendTaskRecommendations(node,league,r.key,v.id);
 appendix(node,r,t,v,league);worksheet(node,r,t,v);
}
export function printContent(node){
 const closed=[...node.querySelectorAll('.cl-fold:not([open])')];closed.forEach(d=>d.open=true);
 node.classList.add('cl-print-target');document.body.classList.add('cl-printing');
 function clear(){closed.forEach(d=>d.open=false);node.classList.remove('cl-print-target');document.body.classList.remove('cl-printing');}
 window.addEventListener('afterprint',clear,{once:true});try{window.print();}catch(error){clear();throw error;}
}
export function mountChecklists(root,data,initialLeague='lv',onChange=()=>{}){
 const picker=el('div','','cl-leagues'),contents=el('section','','cl-contents'),buttons=new Map();
 picker.setAttribute('aria-label','Выбрать лигу');
 root.replaceChildren(picker,contents);
 for(const [key,league] of Object.entries(leagues)){
  const b=btn('',()=>{choose(key);onChange(key)},'cl-league cl-'+key);
  b.append(el('strong',league),el('span',leagueTasks(data.tasks,key).length+' заданий'));
  const teams=el('span','','cl-teams');seasonTeams[key].forEach(team=>teams.append(el('span',team)));b.append(teams);
  buttons.set(key,b);picker.append(b);
 }
 function choose(code){
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===code));
  const list=el('div','','cl-list'),book=el('div','','cl-book'),tool=el('div','','cl-toolbar');book.hidden=true;
  const heading=el('h2',leagues[code]);let opened=null;
  const print=btn('Распечатать сборник',()=>printContent(book),'cl-print');print.hidden=true;
  const change=btn('Смотреть весь сборник',()=>{
   if(book.hidden&&!book.hasChildNodes()){
    for(const t of leagueTasks(data.tasks,code))for(const v of taskVariants(data,code,t)){
     const article=el('article','','cl-article');showVariant(article,code,t,v,recordFor(data,t,v));book.append(article);
    }
   }
   book.hidden=!book.hidden;list.hidden=!book.hidden;print.hidden=book.hidden;
   change.textContent=book.hidden?'Смотреть весь сборник':'К оглавлению';change.setAttribute('aria-expanded',String(!book.hidden));
  },'cl-print');change.setAttribute('aria-expanded','false');tool.append(change,print);
  contents.replaceChildren(heading,tool,list,book);
  for(const t of leagueTasks(data.tasks,code)){
   const row=el('details','','cl-task'),sum=el('summary');
   sum.append(el('span','№ '+t.number,'cl-number'),el('span',t.variants.length===1?t.variants[0].title:t.title,'cl-name'),el('span','до '+t.points+' б.','cl-points'));
   row.append(sum);list.append(row);
   row.addEventListener('toggle',()=>{
    if(!row.open)return;
    if(opened&&opened!==row)opened.open=false;
    opened=row;if(row.childElementCount>1)return;
    const body=el('div','','cl-body'),article=el('article','','cl-article'),variants=taskVariants(data,code,t),options=el('div','','cl-options');
    function select(v){
     showVariant(article,code,t,v,recordFor(data,t,v));
     for(const control of options.children)control.setAttribute('aria-pressed',String(control.dataset.id===v.id));
    }
    if(variants.length>1){
     options.setAttribute('role','group');options.setAttribute('aria-label','Вариант задания');
     for(const v of variants){const b=btn(v.optionLabel||v.title,()=>select(v));b.dataset.id=v.id;options.append(b);}
     body.append(options);
    }
    body.append(btn('Распечатать вариант',()=>printContent(article),'cl-print'),article);row.append(body);select(variants[0]);
   });
  }
 }
 choose(leagues[initialLeague]?initialLeague:'lv');
}

// Compatibility with the private curator planner.
function formatCriterion(criterion, action, evidence) {
  const content = el('span', '', 'cl-criterion');
  content.append(
    el('strong', criterion.title),
    el('span', action),
    el('small', 'Чем подтвердить. ' + evidence)
  );
  return content;
}

function appendCabinetFields(node, details) {
  const fields = el('section', '', 'cl-cabinet');
  list(fields, 'Что загрузить в личный кабинет', details.fields);
  node.append(fields);
}

export function appendFirstLeagueReview(node, task, variant, record, details) {
  appendCabinetFields(node, details);
  const section = el('section', '', 'cl-scoring');
  const scores = el('ul', '', 'cl-criterion-list');
  const actions = scoreActions[task.key + '/' + variant.id] ?? scoreActions[task.key] ?? [];
  record.criteria.forEach((criterion, i) => {
    const item = el('li');
    item.append(
      el('strong', 'До ' + criterion.maxPoints + ' б.', 'cl-weight'),
      formatCriterion(criterion, actions[i] ?? criterion.topLevel, details.evidence[i])
    );
    scores.append(item);
  });
  section.append(el('h3', 'Для максимального балла'), scores);
  node.append(section);
}

