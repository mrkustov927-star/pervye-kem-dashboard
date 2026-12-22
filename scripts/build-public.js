const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public');
const files=['legal.html','district-demo.html','metrika-optin.js','metrika-optin.css','index.html','kem-workspace.css','calendar-public.json','character-first/index.html','calendar.html','styles.css','calendar-compact.css','curator-site.css','winter-link.css','app.js','access.js','calendar-reminders.js','calendar-reminders-sw.js','connection.js','favicon.svg','pervye-logo.svg','pervye-vertical.svg','materials/winter-print.html','materials/rshv-print.html','admin/index.html','admin/admin.css','admin/admin.js','admin/visual.js','admin/visual.css'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);}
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
