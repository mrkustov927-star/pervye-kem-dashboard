const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'district-calendar-data.json'),'utf8'));
class El {
 constructor(){this.children=[];this.events={};this.attrs={};this.dataset={};this.value='';this.textContent='';}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,fn){this.events[k]=fn}
 add(el){this.children.push(el)}
 querySelector(s){return this.children.find(x=>s===('[data-date="'+x.dataset.date+'"]'))}
 focus(){}
 click(){this.events.click()}
}
test('district calendar renders all dates and filters without altering the source data',async()=>{
 const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new El);return els.get(id)};
 const ctx={document:{getElementById:get,createElement:()=>new El},Option:class{constructor(t,v){this.value=v;this.textContent=t}},fetch:async()=>({ok:true,json:async()=>structuredClone(data)}),console,Intl,Date};
 vm.runInNewContext(fs.readFileSync(path.join(root,'district-calendar.js'),'utf8'),ctx);
 await new Promise(setImmediate);
 assert.equal(get('totalCount').textContent,332);
 assert.equal(get('datedCount').textContent,257);
 assert.equal(get('periodCount').textContent,75);
 for(let month=0;month<12;month++){
   get('month').value=String(month);get('month').events.change();
   const key='2027-'+String(month+1).padStart(2,'0'),days=new Date(2027,month+1,0).getDate();
   const buttons=get('grid').children.filter(b=>b.dataset.date);
   assert.equal(buttons.length,days);
   for(const b of buttons){
     const d=b.dataset.date,expected=data.filter(e=>e.date&&e.date<=d&&(e.dateEnd||e.date)>=d).length;
     assert.equal(Number(b.children[0]?.textContent||0),expected,d);
     b.click();
     assert.equal(get('events').children.filter(e=>e.className==='district-event').length,expected,d);
     get('allDays').click();
   }
   assert.equal(get('undated').children.filter(e=>e.className==='district-event').length,data.filter(e=>!e.date&&e.months.split(';').includes(key)).length);
 }
 get('month').value='1';get('month').events.change();
 get('source').value='Детская школа искусств';get('source').events.change();
 assert.equal(get('events').children.filter(e=>e.className==='district-event').length,1);
 get('search').value='несуществующее мероприятие';get('search').events.input();
 assert.equal(get('events').children.filter(e=>e.className==='district-event').length,0);
 get('reset').click();assert.ok(get('events').children.length>1);
});
