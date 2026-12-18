const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../public");
const types={".html":"text/html",".js":"application/javascript",".css":"text/css",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{
 let file=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,"index.html");
 if(!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.writeHead(200,{"Content-Type":(types[path.extname(file)]||"application/octet-stream")+"; charset=utf-8"});fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const base="http://127.0.0.1:"+server.address().port;
 let browser;
 try{
 browser=await chromium.launch({args:["--no-sandbox"]});
 for(const width of [390,1280]){
  const data={meta:{},documents:[],updates:[],items:[{id:"fixture",title:"Тестовая акция",short:"Тестовое описание",type:"action",category:"Волонтёрство",visible:true,status:"active",deadline:"2099-12-31",stages:[{title:"Этап сохранится",kind:"event",start:"2099-12-20",end:"2099-12-20"}],attachments:[{title:"Материал",path:"files/example.pdf"}]},{id:"private-test",title:"Неопубликованный пример",short:"Черновик",type:"action",visible:false,status:"draft"}]};
  let writes=[],errors=[];
  const page=await browser.newPage({viewport:{width,height:850}});
  page.on("pageerror",e=>errors.push(e.message));
  const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS"};
  await page.route("**/api/admin",r=>{
   if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers});
   if(r.request().method()==="GET")return r.fulfill({headers,json:{configured:true}});
   const b=r.request().postDataJSON();
   if(b.action==="login")return r.fulfill({headers,json:{ok:true,token:"local-fixture"}});
   assert.equal(r.request().headers().authorization,"Bearer local-fixture");
   if(b.action==="read-data")return r.fulfill({headers,json:{ok:true,data}});
   writes.push(b);
   let item;
   if(b.action==="save-item"){
    item={...b.item,id:b.item.id||"created"};
    const idx=data.items.findIndex(x=>x.id===item.id);
    if(idx<0)data.items.push(item);else data.items[idx]=item;
   }else{
    item=data.items.find(x=>x.id===b.id);
    if(b.action==="archive-item"){item.archived=true;item.visible=false;}
    else{delete item.archived;item.visible=true;}
   }
   data.meta.updatedAt=new Date().toISOString();
   return r.fulfill({headers,json:{ok:true,item,updatedAt:data.meta.updatedAt}});
  });
  await page.route("**/kpo-gateway/content",r=>r.fulfill({headers,json:{ok:true,data:{...data,items:data.items.filter(i=>i.visible!==false)}}}));
  await page.goto(base+"/calendar.html?visualEditor=1");
  await page.locator("#dashboard").waitFor({state:"visible"});
  assert.equal(await page.locator('#calendarPublicNotice').count(),0);
  assert.ok(await page.locator('#kindnessBanner').isHidden());
  assert.ok(await page.evaluate(()=>window.DASHBOARD_DATA.items.some(i=>i.id==="dec-2026-new-year-each-home")));
  assert.equal(await page.locator("[data-kem-edit]").count(),0);
  await page.goto(base+"/admin/");
  assert.equal(await page.locator("#visualFrame").getAttribute("src"),null);
  await page.locator("#passwordInput").fill("local-fixture");
  await page.getByRole("button",{name:"Войти",exact:true}).click();
  const frame=page.frameLocator("#visualFrame");
  await frame.locator('#currentList [data-kem-edit="fixture"]').click();
  await page.locator("#visualForm [name=title]").fill("Обновлённая акция");
  assert.equal(writes.length,0);
  await page.locator("#visualSave").click();
  await frame.locator("#currentList").getByText("Обновлённая акция",{exact:true}).waitFor();
  assert.equal(writes[0].item.stages.length,1);assert.equal(writes[0].item.attachments.length,1);
  await page.locator("#visualNew").click();
  await page.locator("#visualForm [name=title]").fill("Добавленная карточка");
  await page.locator("#visualForm [name=short]").fill("Описание новой карточки.");
  await page.locator("#visualSave").click();
  await frame.locator("#currentList").getByText("Добавленная карточка",{exact:true}).waitFor();
  await frame.locator('#currentList [data-kem-edit="created"]').click();
  page.once("dialog",d=>d.accept());
  await page.locator("#visualArchive").click();
  await frame.locator('#currentList [data-kem-edit="created"]').waitFor({state:"detached"});
  await page.locator("#visualFind").click();
  await page.locator("#visualFilter").selectOption("archived");
  await page.locator("#visualRows").getByText("Добавленная карточка",{exact:true}).click();
  page.once("dialog",d=>d.accept());
  await page.locator("#visualArchive").click();
  await frame.locator('#currentList [data-kem-edit="created"]').waitFor();
  assert.deepEqual(writes.map(b=>b.action),["save-item","save-item","archive-item","restore-item"]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.locator("#visualLegacy").click();
  assert(await page.locator("#workspace").isVisible());
  await page.locator("#openVisual").click();
  await frame.locator('#currentList [data-kem-edit="fixture"]').waitFor();
  await page.locator("#logoutBtn").click();
  assert.equal(await page.locator("#visualFrame").getAttribute("src"),null);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log("Visual administrator: desktop/mobile, public view separation, authenticated add/edit/archive/restore and preserved details.");
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
