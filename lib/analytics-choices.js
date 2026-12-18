const endpoint = "https://geiuieajngqmyrrlicwj.supabase.co/rest/v1/rpc/kpo_analytics_choice_v1";
const publicKey = "sb_publishable_xEcnwbpGP0QYiJ1KbuiNgA_euXS0Dgn";
let windowStart=0, requests=0;
function acceptChoiceRequest(){
  const now=Date.now();
  if(now-windowStart>=60000){windowStart=now;requests=0;}
  return ++requests<=120;
}
async function analyticsChoice(operation){
  const secret=process.env.CURATOR_ANALYTICS_SHARED_SECRET;
  if(!secret)throw new Error("Counter is not configured");
  const response=await fetch(endpoint,{method:"POST",headers:{apikey:publicKey,"Content-Type":"application/json"},
    body:JSON.stringify({shared_token:secret,operation}),signal:AbortSignal.timeout(3500)});
  if(!response.ok)throw new Error("Counter is unavailable");
  return await response.json();
}
module.exports={analyticsChoice,acceptChoiceRequest};
