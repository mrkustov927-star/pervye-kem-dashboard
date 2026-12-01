import {firstLeagueDetails} from '../guide/first-league.js';
import {appendFirstLeagueReview} from '../guide/checklist-reader.js';
'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Check,Download,FileText,Printer} from 'lucide-react';
import type {Task,Template,Variant} from './model';
import {checklistFor,checkpointKey,isCheckpointDone} from './checklists';
import {appendTaskRecommendations} from '../guide/december-guidance.js';
import type {ChecklistItem} from './checklists';

function exportChecklist(content:HTMLElement,title:string,print:boolean){
  const doc=document.implementation.createHTMLDocument(title);
  doc.documentElement.lang='ru';
  const meta=doc.createElement('meta');meta.setAttribute('charset','utf-8');doc.head.prepend(meta);
  const viewport=doc.createElement('meta');viewport.name='viewport';viewport.content='width=device-width,initial-scale=1';doc.head.append(viewport);
  const css=doc.createElement('style');
  css.textContent='body{max-width:800px;margin:auto;padding:1.2rem;color:#18324b;font:16px/1.5 system-ui,sans-serif}h1{font-size:1.6rem}article,details{border:1px solid #ccd7df;border-radius:8px;padding:.8rem;margin:.75rem 0}summary,label{cursor:pointer;font-weight:600}th,td{vertical-align:top;text-align:left;padding:.4rem;border-bottom:1px solid #ddd}.worksheet table{width:100%;border-collapse:collapse}.worksheet td,.worksheet th{border:1px solid #a8b4bd;padding:6px}.worksheet td{height:25px}input{width:18px;height:18px;margin-right:.6rem}svg{display:none}p{margin:.5rem 0}.checklist-item{border-top:1px solid #ddd;padding:.6rem 0}.checklist-item>div{display:inline}.checklist-section>summary small{display:none}@media print{details,article{break-inside:auto}h2,h3,summary{break-after:avoid}.checklist-item,tr{break-inside:avoid}}';
  doc.head.append(css);
  const h=doc.createElement('h1');h.textContent=title;doc.body.append(h);
  const copy=content.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[data-screen-only],button,svg').forEach(el=>el.remove());
  copy.querySelectorAll('[hidden]').forEach(el=>el.removeAttribute('hidden'));
  copy.querySelectorAll('details').forEach(el=>el.open=true);
  copy.querySelectorAll('input').forEach(el=>{el.disabled=false;el.checked=false;el.removeAttribute('checked')});
  copy.querySelectorAll('.checked').forEach(el=>el.classList.remove('checked'));
  doc.body.append(copy);
  const html='<!doctype html>'+doc.documentElement.outerHTML;
  if(print){
    const frame=document.createElement('iframe');
    frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
    frame.style.cssText='position:fixed;left:-10000px;top:0;width:800px;height:1000px;border:0';
    frame.onload=()=>{
      const win=frame.contentWindow;
      if(!win)return;
      win.addEventListener('afterprint',()=>setTimeout(()=>frame.remove(),0),{once:true});
      win.focus();win.print();
    };
    frame.srcdoc=html;document.body.append(frame);return;
  }
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=title.replace(/[<>:"/\\|?*]/g,' ') + '.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}

export function TaskChecklist({task,template,variant,leagueName,patch,openReports,readOnly=false,initialSection='prepare'}:{task:Task;template:Template;variant:Variant;leagueName:string;patch:(value:Partial<Task>)=>void;initialSection?:string;openReports?:()=>void;readOnly?:boolean}){
  const data=checklistFor(template,variant),[remaining,setRemaining]=useState(false),content=useRef<HTMLDivElement>(null);
  const guidance = useRef<HTMLDivElement>(null);
  const review = useRef<HTMLDivElement>(null);
  const league = leagueName === 'Первая лига' ? 'pl' : template.league;
  const details = firstLeagueDetails(league, variant.id);
  useEffect(() => {
    if (!guidance.current) return;
    guidance.current.replaceChildren();
    appendTaskRecommendations(guidance.current, league, template.key, variant.id);
  }, [league, template.key, variant.id]);
  useEffect(() => {
    if (!review.current || !details) return;
    review.current.replaceChildren();
    appendFirstLeagueReview(review.current, template, variant, checklistFor(template, variant), details);
  }, [details, template, variant]);
  const prefix=useId();
  function exportBlank(print:boolean){
    if(content.current)exportChecklist(content.current,leagueName+' · № '+template.number+' · '+variant.title,print);
  }
  const all=data.sections.flatMap(s=>s.items);
  const done=(item:ChecklistItem)=>isCheckpointDone(task,variant.id,item);
  function toggle(item:ChecklistItem,checked:boolean){
    if(item.reportKey){patch({reports:{...task.reports,[item.reportKey]:{...task.reports[item.reportKey],checked}}});return}
    patch({checklist:{...task.checklist,[checkpointKey(variant.id,item.id)]:checked}});
  }
  return <div className="full-checklist" ref={content}>
    <section className="team-brief"><div className="checklist-overview"><h3>Что сделать</h3><div className="checklist-actions" data-screen-only><button type="button" className="button secondary" onClick={()=>exportBlank(true)}><Printer size={15}/>Распечатать бланк</button><button type="button" className="button secondary" onClick={()=>exportBlank(false)}><Download size={15}/>Скачать чек-лист</button></div></div>
      <p>{variant.specific}</p>
      <div ref={guidance}/>
      {variant.needsAnnouncement&&<p className="note"><strong>До мероприятия</strong> · Опубликуйте анонс минимум за один календарный день и сохраните ссылку.</p>}
      {details ? <div ref={review}/> : <><h3>Что сдать</h3><ul>{variant.reports.map(r=><li key={r.key}>{r.label}</li>)}</ul></>}
      {!!data.materials?.length&&<div><strong>Материалы из Порядка</strong><ul>{data.materials?.map(([label,href])=><li key={href}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>)}</ul></div>}
      {!details&&data.alternative&&<details><summary>Вариант отчёта для организаций с АОП</summary><p>{data.alternative}</p></details>}
      {data.special&&<p className="note">{data.special}</p>}
    </section>
    <div className="checklist-overview"><div><h3>Пошаговый чек-лист команды</h3><p data-screen-only>Отмечено {all.filter(done).length} из {all.length}. Отметки помогают следить за подготовкой.</p></div><button data-screen-only type="button" className="button secondary" aria-pressed={remaining} onClick={()=>setRemaining(!remaining)}>{remaining?'Показать всё':'Только оставшиеся'}</button></div>
    <div className="checklist-sections">{data.sections.map(section=><details className="checklist-section" key={section.id} open={section.id===initialSection}><summary><span>{section.title}</span><small>{section.items.filter(done).length} / {section.items.length}</small></summary>
      <div>{section.items.map(item=>{const id=prefix+'-checkpoint-'+template.key+'-'+variant.id+'-'+item.id;
        return <div hidden={remaining&&done(item)} className={'checklist-item '+(done(item)?'checked':'')} key={item.id}><input type="checkbox" id={id} checked={done(item)} disabled={readOnly} onChange={e=>toggle(item,e.target.checked)}/><div><label htmlFor={id}><span className="step-index">{all.indexOf(item)+1}. </span>{item.label}</label><p>{item.detail}</p>
        {item.method&&<p className="step-method"><b>Как сделать</b> · {item.method}</p>}<p className="checkpoint-evidence"><span><b>Чем подтвердить</b> · {item.evidence}</span></p></div></div>})}
        {remaining&&section.items.every(done)&&<div data-screen-only className="checklist-finished"><Check size={16}/>В этом разделе всё отмечено</div>}
        {section.id==='submission'&&openReports&&<button type="button" className="button secondary" onClick={openReports}><FileText size={16}/>Заполнить поля отчёта</button>}
      </div></details>)}</div>
    {data.worksheet&&<details className="worksheet"><summary>Рабочий лист для заполнения от руки</summary><p>Распечатайте бланк и заполняйте по мере выполнения. Команда может использовать свою форму записи.</p><table><thead><tr>{data.worksheet.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{Array.from({length:data.rows??3},(_,i)=><tr key={i}>{data.worksheet!.map((h,j)=><td key={h}>{j===0?i+1+'.':' '}</td>)}</tr>)}</tbody></table></details>}
    <section className="grade-guide"><h3>За что начисляют баллы</h3><p>За задание можно получить до <strong>{template.points} баллов</strong>. Эксперт оценивает каждый критерий отдельно и складывает баллы.</p>
      {data.criteria.map(c=><article key={c.title}><div className="grade-title"><strong>{c.title}</strong><b>до {c.maxPoints} б.</b></div>
        <p><strong>{c.lower.length?'Для максимума':'Расчёт'}</strong> · {c.topLevel}</p>{c.lower.length>0?<details><summary>Шкала оценивания</summary><table><thead><tr><th scope="col">Баллы</th><th scope="col">Что подтверждают материалы команды</th></tr></thead><tbody>{[...c.lower,c.topLevel].map((label,i)=><tr key={i}><th scope="row">{i*5}</th><td>{label}</td></tr>)}</tbody></table></details>:<p className="note">Например, три зачтённых мероприятия дают 12 баллов по этому критерию. Одно мероприятие учитывается один раз в одной категории.</p>}
      </article>)}
      {template.key==='pl-15'&&<p className="note"><strong>Дополнительно за шефство — 20 баллов к итогу Общего зачёта.</strong> Подшефная первичка должна выполнить все 10 заданий Лиги открытий и получить по экспертной оценке не менее 5 баллов за каждое. Решение утверждает Оргкомитет по п. 2.7.</p>}
    </section>
    {data.pitfalls.length>0&&<details className="checklist-pitfalls"><summary>Перед отправкой проверьте</summary><ul>{data.pitfalls.map(t=><li key={t}>{t}</li>)}</ul></details>}
    <p className="checklist-source-note">Порядок выполнения заданий Общего зачёта · страницы {data.sourcePages.join(', ')}.</p>
  </div>;
}
