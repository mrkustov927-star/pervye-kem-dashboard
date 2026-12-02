// Public, read-only monitoring. Never return source records, IDs, notes, links or individual scores.
const statuses = ["draft","done","review","revise","verified","submitted"];
const categories = ["calendar","ded","own"];
const confirmed = (r) => r.status === "verified" || r.status === "submitted";
function aggregate(teams, records) {
  return teams.filter(t=>["lv","pl","lo"].includes(t.league)).map(t=>{
    const rows=records.filter(r=>r.team_id===t.id && statuses.includes(r.status));
    const tasks=Array.from({length:t.league==="lo"?10:15},(_,i)=>{
      const n=i+1, items=rows.filter(r=>r.task_number===n);
      const counts=Object.fromEntries(statuses.map(s=>[s,items.filter(r=>r.status===s).length]));
      return {number:n,counts};
    });
    const journal=Object.fromEntries(categories.map(c=>{
      const items=rows.filter(r=>r.task_number===2 && r.category===c);
      const limit=c==="calendar"?6:c==="ded"?4:t.league==="lo"?5:15;
      return [c,{limit,active:items.length,verified:Math.min(limit,items.filter(confirmed).length),counts:Object.fromEntries(statuses.map(s=>[s,items.filter(r=>r.status===s).length]))}];
    }));
    return {name:t.name,league:t.league,tasks,journal};
  });
}
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"};
const json=(body,status=200)=>Response.json(body,{status,headers});
async function readTable(table,query) {
  const base=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!base||!key) throw Error("Storage unavailable");
  const all=[];
  for(let offset=0;offset<100000;offset+=500) {
    const response=await fetch(base+"/rest/v1/"+table+"?"+query+"&limit=500&offset="+offset,{headers:{apikey:key,Authorization:"Bearer "+key},cache:"no-store",signal:AbortSignal.timeout(12000)});
    if(!response.ok) throw Error("Storage unavailable");
    const batch=await response.json();
    if(!Array.isArray(batch))throw Error("Storage unavailable");
    all.push(...batch);if(batch.length<500)return all;
  }
  throw Error("Storage limit");
}
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="GET")return json({error:"Только просмотр"},405);
  try {
    // Fixed projections and filters only; no user input is forwarded to the data API.
    const [teams,records]=await Promise.all([
      readTable("kpo_specialist_teams","select=id,name,league&order=name.asc,id.asc"),
      readTable("kpo_specialist_records","select=team_id,task_number,category,status&status=in.(draft,done,review,revise,verified,submitted)&order=id.asc")
    ]);
    return json({schema:1,asOf:new Date().toISOString(),teams:aggregate(teams,records)});
  }catch{return json({error:"Сводка временно недоступна"},503)}
});
