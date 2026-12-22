const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public');
const files=['district-demo.html','metrika-optin.js','metrika-optin.css','index.html','kem-workspace.css','calendar-public.json','character-first/index.html','calendar.html','styles.css','calendar-compact.css','curator-site.css','winter-link.css','app.js','access.js','calendar-reminders.js','calendar-reminders-sw.js','connection.js','favicon.svg','pervye-logo.svg','pervye-vertical.svg','materials/winter-cards-2026.pdf','materials/winter-cards-2026.zip','materials/rshv-2027/card-01.webp','materials/rshv-2027/card-02.webp','materials/rshv-2027/card-03.webp','materials/rshv-2027/card-04.webp','materials/rshv-2027/card-05.webp','materials/rshv-2027/card-06.webp','materials/rshv-2027/cards.pdf','admin/index.html','admin/admin.css','admin/admin.js','admin/visual.js','admin/visual.css'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);}
// Reassemble the original print-quality PDFs; source chunks stay out of Pages.
const calendarHashes={
  junior:'6a6c5358ac85cee82908590a959a1a60eb8c76b8e2f9c342131a7c355a8f5039',
  middle:'5d371eed9c036383ff3090b97766be5e8e21b2d6bd3444f8b5dcc4efcef6d8fb',
  senior:'5a602b35498ef7e50fd549205bd07476499524adde548e40167d31355f55e62c'
};
for(const [edition,expected] of Object.entries(calendarHashes)){
  const source=path.join(root,'materials','calendar-source',edition);
  const files=fs.readdirSync(source).filter(name=>/^\d{2}\.chunk$/.test(name)).sort();
  const pdf=Buffer.concat(files.map(name=>fs.readFileSync(path.join(source,name))));
  if(createHash('sha256').update(pdf).digest('hex')!==expected)throw new Error('Invalid calendar PDF: '+edition);
  fs.writeFileSync(path.join(out,'materials','calendar-pervykh-2026-12-'+edition+'.pdf'),pdf);
}
const version=process.env.GITHUB_SHA||process.env.VERCEL_GIT_COMMIT_SHA||'development';
for(const file of ['index.html','calendar.html','admin/index.html']){
  const target=path.join(out,file);
  let html=fs.readFileSync(target,'utf8').replace(/((?:src|href)="(?:\.\/)?(?:styles\.css|calendar-compact\.css|curator-site\.css|kem-workspace\.css|connection\.js|access\.js|calendar-reminders\.js|app\.js|admin\.css|admin\.js|visual\.js|visual\.css))(?:\?[^"\s]*)?"/g,(_,prefix)=>prefix+'?v='+encodeURIComponent(version)+'"');
  if(file==='calendar.html'||file==='index.html'){
    const payload=JSON.stringify(JSON.parse(fs.readFileSync(path.join(root,'calendar-public.json'),'utf8'))).split('<').join('\\u003c');
    const embedded='<script type="application/json" id="calendarPublicData">'+payload+'</script>';
    html=file==='index.html'?html.replace('</head>',()=>embedded+'\n</head>'):html.replace(/<script src="(?:\.\/)?access\.js\?v=[^"]+"><\/script>/,tag=>embedded+'\n'+tag);
    if(!html.includes('id="calendarPublicData"'))throw new Error('Missing embedded calendar');
    html=html.replaceAll('href="./planner/"','href="./planner/?v='+encodeURIComponent(version)+'"');
  }
  fs.writeFileSync(target,html);
}
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(out,'.nojekyll'),'');
for(const file of ['data.js','files','api','lib','README.md'])if(fs.existsSync(path.join(out,file)))throw new Error('Private file in public output: '+file);
console.log('Public interface built; private data and attachments excluded.');
