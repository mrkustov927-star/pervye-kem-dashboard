const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'public');
const files=['index.html','calendar.html','styles.css','calendar-compact.css','winter-link.css','app.js','access.js','connection.js','favicon.svg','pervye-logo.svg','materials/winter-cards-2026.pdf','materials/winter-cards-2026.zip','admin/index.html','admin/admin.css','admin/admin.js','admin/visual.js','admin/visual.css'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const file of files){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);}
const version=process.env.GITHUB_SHA||process.env.VERCEL_GIT_COMMIT_SHA||'development';
for(const file of ['index.html','calendar.html','admin/index.html']){
  const target=path.join(out,file);
  let html=fs.readFileSync(target,'utf8').replace(/((?:src|href)="(?:\.\/)?(?:styles\.css|calendar-compact\.css|connection\.js|access\.js|app\.js|admin\.css|admin\.js|visual\.js|visual\.css))(?:\?[^"\s]*)?"/g,(_,prefix)=>prefix+'?v='+encodeURIComponent(version)+'"');
  if(file==='calendar.html') html=html.replaceAll('href="./planner/"','href="./planner/?v='+encodeURIComponent(version)+'"');
  fs.writeFileSync(target,html);
}
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(out,'.nojekyll'),'');
for(const file of ['data.js','files','api','lib','README.md'])if(fs.existsSync(path.join(out,file)))throw new Error('Private file in public output: '+file);
console.log('Public interface built; private data and attachments excluded.');
