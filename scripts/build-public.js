const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public');
const files=['district-calendar.html','district-calendar.css','district-calendar.js','district-calendar-data.json','winter-town.svg','404.html','portal-next.css','legal.html','metrika-optin.js','metrika-optin.css','index.html','kem-workspace.css','calendar-public.json','character-first/index.html','calendar.html','styles.css','calendar-compact.css','curator-site.css','winter-link.css','app.js','access.js','calendar-reminders.js','calendar-reminders-sw.js','favicon.svg','pervye-logo.svg','pervye-vertical.svg','materials/winter-print.html','materials/rshv-print.html','planner/index.html'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);}
const version=process.env.GITHUB_SHA||process.env.VERCEL_GIT_COMMIT_SHA||'development';
for(const file of ['index.html','calendar.html']){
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
// Public release contains only the information part. Retain legacy URLs, but never publish their forms or scripts.
for(const dir of ['guide','winter-visits'])fs.cpSync(path.join(root,'planner',dir),path.join(out,'planner',dir),{recursive:true});
// Publish names only. Keep the original allocation snapshot in the source repository.
const venuesPath=path.join(out,'planner/winter-visits/summary.json');
const venues=JSON.parse(fs.readFileSync(venuesPath,'utf8'));
fs.writeFileSync(venuesPath,JSON.stringify({places:venues.places.map(p=>({name:p.name}))},null,2)+'\n');

fs.mkdirSync(path.join(out,'planner/specialist'),{recursive:true});
fs.copyFileSync(path.join(root,'planner/specialist/specialist.css'),path.join(out,'planner/specialist/specialist.css'));
for(const file of ['admin/index.html','planner/teams.html','planner/connection.html','planner/curator-actions/index.html','planner/specialist/index.html','planner/monitor/index.html']){
  const dest=path.join(out,file),prefix='../'.repeat(file.split('/').length-1);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Служебный раздел временно недоступен</title><link rel="stylesheet" href="${prefix}kem-workspace.css"><link rel="stylesheet" href="${prefix}portal-next.css?v=20261225-v4"></head><body class="kem-redesign"><header class="portal-masthead"><div class="portal-topline"><a class="portal-brand" href="${prefix}#home"><span class="portal-brand-name"><strong>Сайт кураторов первичных отделений</strong><span>Кемского муниципального округа</span></span></a><nav class="portal-top-actions"><a class="portal-section-button" href="${prefix}#home">Выбор раздела</a></nav></div></header><main style="max-width:720px;margin:32px auto;padding:24px"><h1 class="portal-page-title">Служебный раздел временно недоступен</h1><p>Сайт работает в информационном режиме. Вход и изменение записей отключены; рабочие данные сохранены.</p><p><a href="${prefix}">На главную</a> · <a href="${prefix}legal.html">О сайте и контакты</a></p></main></body></html>`);
}
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(out,'.nojekyll'),'');
for(const file of ['data.js','files','api','lib','README.md'])if(fs.existsSync(path.join(out,file)))throw new Error('Private file in public output: '+file);
console.log('Public interface built; private data and attachments excluded.');
