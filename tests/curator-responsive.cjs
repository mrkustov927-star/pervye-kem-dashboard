const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
const zero={draft:0,done:0,review:0,revise:0,verified:0,submitted:0};
const fixture={schema:1,asOf:'2026-12-02T18:00:00Z',teams:['pl','lo'].map((league,i)=>({name:i?'Детский сад — пример':'Кемская школа — пример',league,tasks:Array.from({length:league==='lo'?10:15},(_,n)=>({number:n+1,counts:{...zero,review:n===1?1:0,verified:n===0?1:0,submitted:n===2?1:0}})),journal:Object.fromEntries(['calendar','ded','own'].map(c=>[c,{limit:c==='calendar'?6:c==='ded'?4:league==='lo'?5:15,active:i?(c==='calendar'?6:c==='ded'?4:5):c==='own'?1:0,verified:i?(c==='calendar'?6:c==='ded'?4:5):c==='own'?1:0,counts:{...zero,verified:i?(c==='calendar'?6:c==='ded'?4:5):0,submitted:!i&&c==='own'?1:0}}]))}))};
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CURATOR_CHROMIUM?{executablePath:process.env.CURATOR_CHROMIUM}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:1366,height:768},{width:360,height:740}]){
   const p=await browser.newPage({viewport});
   await p.route('**/kpo-gateway/content',r=>r.abort());
   await p.route('**/calendar-public.json*',r=>r.abort());
   await p.clock.setFixedTime(new Date('2026-12-18T12:00:00+03:00'));
   const widthOK=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2);

   for(const route of ['/planner/guide/','/planner/monitor/','/planner/winter-visits/','/character-first/','/planner/teams.html','/planner/curator-actions/','/planner/specialist/']){
    await p.goto(base+route);
    const section=p.locator('.portal-masthead .portal-section-button:visible');
    await section.waitFor();
    assert.equal(await section.textContent(),'Выбор раздела',route);
    assert.equal(await section.evaluate(el=>new URL(el.href).pathname+new URL(el.href).hash),'/#home',route);
    assert.ok(await section.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>=42;}),route+' '+viewport.width);

   }

   await p.goto(base+'/planner/winter-visits/');
   await p.locator('#sourceList .venue-row').first().waitFor();
   assert.equal(await p.locator('#sourceList .venue-row').count(),49);
   assert.equal(await p.locator('#sourceList .gift-parcel').count(),49);
   assert.equal(await p.locator('#draftPanel, #state, #places, #giftSnapshot, #sourceList button').count(),0);
   assert.equal(await p.locator('#matchCount').textContent(),'Площадок: 49');
   assert.doesNotMatch(await p.locator('main').innerText(),/Занято|Свободно на дату сводки|Закреплено/);
   assert.ok(await widthOK(),'Reference catalogue overflow '+viewport.width);
   await p.locator('#area').selectOption('Кемь');
   assert.equal(await p.locator('#sourceList .venue-row:visible').count(),28);
   await p.locator('#search').fill('Водоканал');
   assert.equal(await p.locator('#sourceList .venue-row:visible').count(),1);
   await p.locator('#search').fill('несуществующая площадка');
   assert.ok(await p.locator('#venueEmpty').isVisible());
   await p.locator('#search').fill('');
   await p.locator('#area').selectOption('');
   assert.equal(await p.locator('#sourceList .venue-row:visible').count(),49);
   await p.locator('.venue-help summary').click();
   assert.ok(await p.locator('.venue-help nav a').first().isVisible());
   assert.ok(await widthOK(),'Expanded reference catalogue overflow '+viewport.width);
   await p.locator('.venue-help summary').click();
   const reference=await (await p.request.get(base+'/planner/winter-visits/summary.json')).json();
   assert.equal(reference.places.length,49);
   assert.ok(reference.places.every(p=>Object.keys(p).join(',')==='name'));
   await p.goto(base+'/');await p.locator('#dates a').first().waitFor();
   assert.ok(await widthOK(),'Home overflow '+viewport.width);
   assert.equal(await p.locator('.atlas-main-action, .atlas-contest-action').count(),2);
   assert.ok(await p.locator('.atlas-main-action').isVisible());
   assert.equal(await p.locator('#weekStrip button').count(),7);
   // Verify the owner's screenshot example deterministically, including an empty date.
   await p.clock.setFixedTime(new Date('2026-12-26T12:00:00+03:00'));
   await p.reload();
   await p.locator('#weekStrip button').first().waitFor();
   const busy=p.locator('#weekStrip button[data-date="2026-12-30"]');
   const empty=p.locator('#weekStrip button[data-date="2026-12-27"]');
   assert.equal(await busy.locator('.calendar-bauble').textContent(),'3');
   assert.equal(await empty.locator('.calendar-bauble').count(),0);
   assert.match(await busy.getAttribute('aria-label'),/записей — 3/);
   assert.ok(await busy.locator('.calendar-bauble').evaluate(el=>{
     const r=el.getBoundingClientRect(),b=el.closest('button').getBoundingClientRect();
     return r.width>=21&&r.height>=21&&r.left>=b.left&&r.right<=b.right&&r.bottom<=b.bottom;
   }));
   await busy.click();
   assert.equal(await p.locator('#dates .atlas-event').count(),3);
   await p.locator('#datesReset').click();
   assert.ok(await widthOK(),'Holiday calendar overflow '+viewport.width);
   await p.clock.setFixedTime(new Date('2026-12-18T12:00:00+03:00'));
   await p.reload();await p.locator('#weekStrip button').first().waitFor();

   assert.match(await p.locator('.atlas-main-action').innerText(),/Перейти к акциям и календарю/);
   await p.locator('#weekStrip button').first().click();
   assert.equal(await p.locator('#weekStrip button[aria-pressed="true"]').count(),1);
   await p.locator('#datesReset').click();
   assert.equal(await p.locator('#weekStrip button[aria-pressed="true"]').count(),0);
   assert.equal(await p.locator('#media, a[href="#media"]').count(),0);
   await p.goto(base+'/#media'); await p.locator('#home').waitFor({state:'visible'}); assert.ok(p.url().endsWith('#home'));
   assert.equal(await p.locator('#home a[href*="winter-visits"]').count(),0);
   assert.equal(await p.locator('#home .atlas-calendar a[href*="?card="]').count(),0);
   assert.equal(await p.locator('.district-demo-entry, a[href*="district-demo.html"]').count(),0);
   assert.match(await p.locator('#home').innerText(),/Демонстрационная версия авторского/);
   assert.equal(await p.locator('.home-service').count(),0);
   await p.locator('.atlas-district-entry').click();
   await p.locator('#content').waitFor({state:'visible'});
   assert.ok(p.url().endsWith('/district-calendar.html'));
   assert.equal(await p.locator('#totalCount').textContent(),'332');
   assert.equal(await p.locator('#datedCount').textContent(),'257');
   assert.equal(await p.locator('#periodCount').textContent(),'75');
   assert.equal(await p.locator('#grid .day').count(),31);
   assert.ok(await widthOK(),'District calendar overflow '+viewport.width);
   const jan7=p.locator('[data-date="2027-01-07"]');
   assert.ok(await jan7.locator('.count').count());
   await jan7.click();
   assert.match(await p.locator('#events').innerText(),/Буратино/);
   assert.equal(await p.locator('#events .district-event').count(),Number(await jan7.locator('.count').textContent()));
   await p.locator('#allDays').click();
   await p.locator('#month').selectOption('1');
   await p.locator('#source').selectOption('Детская школа искусств');
   assert.equal(await p.locator('#events .district-event').count(),1);
   assert.match(await p.locator('#events').innerText(),/Играют и поют мальчишки/);
   await p.locator('#search').fill('несуществующее мероприятие');
   assert.equal(await p.locator('#events .district-event').count(),0);
   await p.locator('#reset').click();
   assert.ok(await p.locator('#events .district-event').count()>1);
   await p.locator('#month').selectOption('0');
   assert.ok(await p.locator('#undated .district-event').count()>0);
   assert.ok(await widthOK(),'District calendar filters overflow '+viewport.width);
   await p.locator('.portal-section-button').click();
   await p.locator('.atlas-district-entry').waitFor();

   await p.goto(base+'/calendar.html');
   await p.locator('#dashboard').waitFor({state:'visible'});
   assert.ok(await p.locator('#calendar').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('#now'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   assert.ok(await p.locator('#calendar details[data-section-disclosure]').evaluate(el=>el.open));
   const toolbar=p.locator('.page-display-toolbar');
   assert.equal(await toolbar.count(),1);
   assert.ok(await toolbar.isVisible(),'Global controls visible on all screen sizes');
   assert.ok(await toolbar.evaluate(el=>el.previousElementSibling.classList.contains('intro')&&el.nextElementSibling.id==='season-projects'));
   await toolbar.locator('[data-sections="collapse"]').click();
   assert.ok(await p.locator('[data-section-disclosure]').evaluateAll(ds=>ds.every(d=>!d.open)));
   await toolbar.locator('[data-sections="expand"]').click();
   assert.ok(await p.locator('[data-section-disclosure]').evaluateAll(ds=>ds.every(d=>d.open)));
   if(viewport.width>820){
     await toolbar.locator('[data-view="list"]').click();
     assert.ok(await p.locator('body').evaluate(el=>el.classList.contains('list-view')));
     await toolbar.locator('[data-view="cards"]').click();
     assert.ok(await p.locator('body').evaluate(el=>!el.classList.contains('list-view')));
   }
   assert.ok(await widthOK(),'Controls fit screen '+viewport.width);

   assert.equal(await p.locator('.hero-actions a').first().getAttribute('href'),'#calendar');
   for(const nav of ['.desktop-sidebar','.mobile-nav','.portal-calendar-nav']){
     const order=await p.locator(nav+' a').evaluateAll(links=>links.map(a=>a.hash));
     assert.ok(order.indexOf('#calendar')<order.indexOf('#now'),nav);
   }
   await p.locator('#calendar details[data-section-disclosure] > summary').click();
   assert.equal(await p.locator('#calendar details[data-section-disclosure]').evaluate(el=>el.open),false);
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('pervye-kem-dashboard:preferences:v1')||'{}').compactSections?.[matchMedia('(max-width: 820px)').matches?'mobile':'desktop']?.calendar===false);
   await p.reload();
   await p.locator('#dashboard').waitFor({state:'visible'});
   assert.equal(await p.locator('#calendar details[data-section-disclosure]').evaluate(el=>el.open),false,'Remember manually collapsed calendar');
   await p.goto(base+'/calendar.html?month=2027-01#calendar');
   await p.locator('#dashboard').waitFor({state:'visible'});
   assert.equal(await p.locator('[data-month][aria-pressed="true"]').getAttribute('data-month'),'2027-01');
   assert.ok(await widthOK(),'Calendar overflow '+viewport.width);
   // Monthly markers track the visible day's entries, also when filtering.
   const monthlyMarkers=()=>p.evaluate(()=>[...document.querySelectorAll('#calendarGrid .calendar-day')].every(day=>{
     const n=day.querySelectorAll('.day-events .day-event').length;
     const marker=day.querySelector('.calendar-day-heading .calendar-bauble');
     return n?marker&&Number(marker.textContent)===n:!marker;
   }));
   assert.ok(await monthlyMarkers());
   await p.locator('[data-calendar-filter="deadlines"]').click();
   assert.ok(await monthlyMarkers());
   await p.locator('[data-calendar-filter="all"]').click();
   // DED classification is independent of start/report/deadline markers.
   const dedMarks=await p.locator('#calendarAgenda .agenda-mobile-card .calendar-ded-badge').count();
   assert.equal(dedMarks,9,'Four January actions and New Year closing date');
   assert.ok(await p.locator('#calendarGrid .day-event.calendar-report.calendar-ded').count()>=4);
   const beforeDed=await p.locator('#calendarAgenda .agenda-mobile-card').count();
   await p.locator('[data-calendar-filter="ded"]').click();
   assert.equal(await p.locator('[data-calendar-filter="ded"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#calendarAgenda .agenda-mobile-card').count(),dedMarks);
   assert.ok(await p.locator('#calendarGrid .day-event').evaluateAll(es=>es.every(e=>e.classList.contains('calendar-ded')&&e.querySelector('.calendar-ded-badge'))));
   assert.ok(await monthlyMarkers());
   assert.ok(await widthOK(),'DED filter fits screen '+viewport.width);
   await p.locator('[data-calendar-filter="all"]').click();
   assert.equal(await p.locator('#calendarAgenda .agenda-mobile-card').count(),beforeDed);

   assert.match(await p.locator('#siteUpdatedAt').textContent(),/Опубликовано/);
   assert.equal(await p.locator('.season-projects-grid a[href*="?card="]').count(),4);
   assert.equal(await p.locator('#venues a[href*="winter-visits"]').count(),1);
   assert.ok(await p.locator('#venues').isVisible());
   await p.goto(base+'/calendar.html?card=dec-2026-new-year-each-home#calendar');
   await p.locator('#detailModal').waitFor({state:'visible'});
   assert.ok(await p.locator('.modal-card').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2;}),'Modal exceeds viewport '+viewport.width);
   if(viewport.width>820){
    await p.keyboard.press('Escape');
    const extra=p.locator('#calendarGrid .day-more').first();
    await extra.locator('summary').click();
    assert.ok(await extra.locator('button').first().isVisible(),'Additional events should open');
   }
   await p.close();
  }
  for(const viewport of [{width:1600,height:1000},{width:390,height:844}]){
   const mobile=viewport.width<760, page=await browser.newPage({viewport});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/supabase\.co|vercel\.app/.test(r.url()))errors.push('Unexpected remote backend request: '+r.url());});
   let currentFixture=structuredClone(fixture);
   await page.route('**/planner/monitor/summary.json*',route=>route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(currentFixture)}));
   await page.route('**/kpo-gateway/content',route=>route.abort());
   await page.route('**/calendar-public.json*',route=>route.abort());
   await page.goto(base+'/calendar.html?card=dec-2026-new-year-each-home#calendar');
   await page.locator('#dashboard').waitFor({state:'visible'});
   assert.equal(await page.locator('#calendarPublicNotice').count(),0);
   assert.ok(await page.locator('#kindnessBanner').isHidden());
   await page.locator('#detailModal').waitFor({state:'visible'});
   assert.match(await page.locator('#detailModal').innerText(),/Новый год в каждый дом/);
   assert.ok(await page.locator('#curatorAccess').isHidden());
   assert.ok(await page.evaluate(()=>window.DASHBOARD_DATA.items.length>=39));
   assert.equal(errors.length,0,errors.join('\n'));
   await page.clock.setFixedTime(new Date('2026-12-18T12:00:00+03:00'));
   await page.goto(base+'/');
   await page.locator('#dates a').first().waitFor({state:'visible'});
   assert.ok(await page.locator('#dates a').count()>0);
   await page.goto(base+'/planner/guide/#assignments');
   await page.locator('#detail h2').waitFor();
   assert.equal(await page.locator('#sections a').count(),3);
   assert.equal(await page.locator('#sections a[href="#dashboard"]').count(),0);
   const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'Page overflow at '+viewport.width+' / '+page.url());
   await noOverflow();
   if(!mobile){
    const width=await page.locator('body>main').evaluate(el=>el.getBoundingClientRect().width);
    assert.ok(width>=1450,'Desktop main too narrow: '+width);
    assert.ok(await page.locator('.task-quick').isVisible());
   }else assert.ok(!(await page.locator('.task-quick').isVisible()));
   await page.locator('#league').selectOption('lo');
   assert.equal(await page.locator('#task option').count(),10);
   assert.match(await page.locator('#task option[value="lo-5"]').textContent(),/Создай свой музыкальный клип Движения Первых.*Играй по-нашему/);
   await page.locator('#task').selectOption('lo-5');
   assert.match(await page.locator('#taskFullName').textContent(),/Играй по-нашему/);
   assert.ok(await page.locator('#task').isVisible());
   await page.locator('#sections a[href="#checklists"]').click();
   assert.equal(await page.locator('.cl-league.cl-lo').getAttribute('aria-pressed'),'true');
   await page.locator('.cl-league').first().click();
   assert.equal(await page.locator('#league').inputValue(),'lv');
   await page.locator('.cl-task summary').first().click();
   await page.locator('.cl-task[open] .cl-article').waitFor();
   await noOverflow();
   await page.locator('#sections a[href="#ded"]').click();
   await page.locator('.ded-months button').nth(1).click();
   await page.locator('.ded-card').first().waitFor();
   await noOverflow();
   assert.equal(await page.locator('#monitorFrame, #sections a[href="#monitor"]').count(),0);
   await noOverflow();
   await page.goto(base+'/planner/guide/?league=lo&task=2#assignments');
   await page.locator('#detail h2').waitFor();
   assert.equal(await page.locator('#league').inputValue(),'lo');
   assert.equal(await page.locator('#task').inputValue(),'lo-2');
   await page.goto(base+'/planner/guide/?league=pl&task=15#assignments');
   await page.locator('#detail h2').waitFor();
   assert.equal(await page.locator('#task option').count(),15);
   assert.match(await page.locator('#detail .task-example').innerText(), /четырёх мероприятий/);
   assert.equal(await page.locator('#detail a[download][href$="roadmap-form2.docx"]').count(),1);
   assert.equal((await page.request.get(base+'/planner/guide/forms/roadmap-form2.docx')).status(),200);
   await page.locator('#detail .cl-checks input').first().check();
   await page.reload();await page.locator('#detail h2').waitFor();
   assert.ok(await page.locator('#detail .cl-checks input').first().isChecked());
   await page.locator('#variant').selectOption('solo');
   assert.match(await page.locator('#detail .task-alert').innerText(), /16\.4/);
   await page.goto(base+'/planner/guide/?league=lo&task=10&variant=with_mentor#assignments');
   await page.locator('#detail h2').waitFor();
   assert.equal(await page.locator('#variant').inputValue(),'with_mentor');
   assert.match(await page.locator('#detail .task-example').innerText(), /Дорожная карта остаётся отчётным документом шефа/);
   assert.equal(await page.locator('#detail a[download][href$="passport-form1.docx"]').count(),1);
   assert.equal((await page.request.get(base+'/planner/guide/forms/passport-form1.docx')).status(),200);
   const coverage=await page.evaluate(()=>{
     const league=document.querySelector('#league'),task=document.querySelector('#task'),variant=document.querySelector('#variant'),out={};
     const change=(node,v)=>{node.value=v;node.dispatchEvent(new Event('change',{bubbles:true}));};
     for(const l of ['lv','pl','lo']){
       change(league,l);out[l]=0;
       for(const t of [...task.options].map(o=>o.value)){
         change(task,t);
         for(const v of [...variant.options].map(o=>o.value)){
           change(variant,v);
           for(const selector of ['h2','.task-algorithm ol li','.task-reports ul li','.task-verification input','.task-material-panel a']){
             if(!document.querySelector('#detail '+selector))throw Error(l+'/'+t+'/'+v+': '+selector);
           }
           out[l]++;
         }
       }
     }
     return out;
   });
   assert.deepEqual(coverage,{lv:25,pl:26,lo:16});
   await noOverflow();
   await page.goto(base+'/planner/guide/#dashboard');
   await page.locator('#assignments').waitFor({state:'visible'});
   assert.ok(page.url().endsWith('#assignments'));
   assert.deepEqual(errors,[],'Browser errors at '+viewport.width);
   await page.close();
   console.log('Curator responsive browser test passed:',viewport.width+'×'+viewport.height);
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
