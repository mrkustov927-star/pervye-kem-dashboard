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

const teams=[{id:'t1',name:'МБОУ Рабочеостровская СОШ с очень длинным наименованием для проверки',league:'pl'},{id:'t2',name:'Детский сад № 4 (Кемь)',league:'lo'}];
const first={id:'r1',team_id:'t1',task_number:2,category:'own',status:'review',title:'Неделя психологии',event_date:'2026-11-23',publication_date:'2026-12-01',participants:20,score:4,post_url:'https://vk.ru/wall-example_1',evidence:'Фото',notes:'Проверить',disposition_reason:'',updated_at:'2026-12-02T12:00:00.000Z'};
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  for(const viewport of [{width:1456,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));let rows=[{...first},{...first,id:'r2',team_id:'t2',status:'excluded',score:null,post_url:'https://vk.ru/wall-example_2',disposition_reason:'Не подходит'} ,{...first,id:'r3',team_id:'t2',task_number:1,category:'task',status:'submitted',title:'Сданный отчёт',post_url:'https://vk.ru/wall-example_3'}];let writes=0;
   await page.route('https://geiuieajngqmyrrlicwj.supabase.co/**',async route=>{
    const req=route.request(),url=new URL(req.url()),method=req.method(),send=data=>route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body:JSON.stringify(data)});
    if(method==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS'}});
    if(url.pathname.includes('/auth/'))return send({access_token:'fixture-token',user:{app_metadata:{kpo_role:'municipal_specialist'}}});
    if(url.pathname.endsWith('/kpo_specialist_teams'))return send(teams);
    if(url.pathname.endsWith('/kpo_specialist_history'))return send([{changed_at:'2026-12-02T16:00:00Z',change_kind:'update',before_state:{team_id:'t1',status:'done',task_number:2,category:'own'},after_state:{team_id:'t1',status:'review',task_number:2,category:'own'}}]);
    if(method==='GET')return send(rows);
    if(method==='PATCH'){writes++;const id=url.searchParams.get('id').slice(3),version=url.searchParams.get('updated_at').slice(3),index=rows.findIndex(r=>r.id===id&&r.updated_at===version);if(index<0)return send([]);rows[index]={...rows[index],...req.postDataJSON()};return send([rows[index]])}
    if(method==='POST'){writes++;const data=req.postDataJSON();const added=(Array.isArray(data)?data:[data]).map((r,i)=>({...r,id:'new'+i,updated_at:new Date().toISOString()}));rows.push(...added);return send(added)}
    return route.abort();
   });
   await page.goto('http://127.0.0.1:'+server.address().port+'/planner/specialist/');
   await page.locator('#email').fill('test@example.com');await page.locator('#password').fill('test-only');await page.locator('#loginForm button[type=submit]').click();await page.locator('#workspace').waitFor();
   assert.match(await page.locator('#reviewQueue').innerText(), /Неделя психологии/);
   assert.match(await page.locator('#stats').innerText(), /0\s+Проверено/);
   assert.match(await page.locator('#stats').innerText(), /1\s+Сдано без подтверждения/);
   await page.locator('#reviewMode').selectOption('submitted');
   assert.match(await page.locator('#reviewQueue').innerText(), /Сданный отчёт/);
   await page.locator('#reviewMode').selectOption('review');
   const choose=async(id,value)=>{await page.locator('#'+id+'Menu summary').click();await page.locator('#'+id+'Menu button[data-value="'+value+'"]').click()};
   await choose('teamFilter','t1');await choose('taskFilter','2');assert.equal(await page.locator('#records .record-row').count(),1);
   const fits=await page.locator('.registry .filter-field').evaluateAll(els=>els.every(e=>{const b=e.getBoundingClientRect(),s=e.querySelector('summary').getBoundingClientRect();return s.left>=b.left-1&&s.right<=b.right+1}));assert.ok(fits,'filter overlap');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'page overflow');
   await page.locator('#search').fill('нет совпадений');assert.equal(await page.locator('#records .record-row').count(),0);await page.locator('#search').clear();
   assert.equal(await page.locator('#records .post-link').getAttribute('href'),first.post_url);
   const downloaded=page.waitForEvent('download');await page.locator('#csv').click();const file=await (await downloaded).path();const csv=fs.readFileSync(file,'utf8');
   assert.match(csv,/Неделя психологии/);assert.doesNotMatch(csv,/Сданный отчёт|Не подходит/);
   await page.locator('#reviewQueue').getByRole('button',{name:'Проверить'}).click();
   await page.locator('#history summary').click();
   await page.locator('#historyRows').getByText(/Проведено.*На проверке/).waitFor();
   await page.locator('#cancel').click();
   await page.locator('#records').getByRole('button',{name:'Карточка',exact:true}).click();await page.locator('#editor').waitFor();
   await page.locator('#participants').fill('21');await page.locator('#curatorAction').fill('Проверьте число участников.');await page.locator('#curatorShare').check();await page.locator('#save').click();await page.locator('#editor').waitFor({state:'hidden'});assert.equal(rows[0].participants,21);assert.equal(rows[0].curator_action,'Проверьте число участников.');assert.equal(rows[0].curator_share,true);
   await page.locator('#records').getByRole('button',{name:'Перенести',exact:true}).click();await page.locator('#task').selectOption('3');assert.equal(await page.locator('#score').inputValue(),'');await page.locator('#reason').fill('Тест переноса');await page.locator('#save').click();await page.locator('#editor').waitFor({state:'hidden'});assert.equal(rows[0].task_number,3);assert.equal(rows[0].score,null);assert.equal(rows[0].curator_share,false);
   await choose('taskFilter','3');await page.locator('#records').getByRole('button',{name:'Исключить',exact:true}).click();await page.locator('#reason').fill('');await page.locator('#save').click();assert.ok(await page.locator('#editor').isVisible());await page.locator('#reason').fill('Тест исключения');await page.locator('#save').click();await page.locator('#editor').waitFor({state:'hidden'});assert.equal(rows[0].status,'excluded');
   await page.locator('#records').getByRole('button',{name:'Вернуть',exact:true}).click();await page.locator('#save').click();await page.locator('#editor').waitFor({state:'hidden'});assert.equal(rows[0].status,'review');
   await page.locator('#records').getByRole('button',{name:'Карточка',exact:true}).click();rows[0].updated_at='2026-12-02T23:59:59.000Z';await page.locator('#save').click();await page.locator('#editorMessage').getByText('Запись изменена или нет прав.',{exact:false}).waitFor();await page.locator('#cancel').click();
   await page.locator('#resetFilters').click();await choose('teamFilter','t2');assert.equal(await page.locator('#taskFilter option').count(),11);
   await page.locator('#logout').click();assert.ok(await page.locator('#login').isVisible());assert.equal(await page.locator('#records .record-row').count(),0);assert.equal(writes,5);
   assert.deepEqual(errors,[]);await page.close();console.log('Specialist registry browser tests passed:',viewport.width+'×'+viewport.height);
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
