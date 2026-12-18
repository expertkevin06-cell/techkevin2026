"use strict";
const Bus = (() => {
  const K="tk3.bus.cur";
  const url=()=>CONFIG.NTFY;
  async function publish(m){
    m=Object.assign({app:"techkevin2026",v:1,ts:Date.now()},m);
    m.id=(m.ref||"R")+":"+m.type+":"+m.ts;
    let sent=false;
    try{ await fetch(url(),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(m)}); sent=true; }catch(e){}
    try{ await IDB.put("events",m); }catch(e){}
    return {sent,msg:m};
  }
  async function poll(){
    const since=Store.read(K,Math.floor(Date.now()/1000)-600);
    let txt="";
    try{ const r=await fetch(url()+"/json?poll=1&since="+since,{cache:"no-store"}); if(!r.ok) return []; txt=await r.text(); }catch(e){ return []; }
    const out=[];
    txt.split("\n").filter(Boolean).forEach(l=>{
      try{ const env=JSON.parse(l);
        if(env.event==="message"&&env.message){ const m=JSON.parse(env.message);
          if(m&&m.app==="techkevin2026"){ m.id=m.id||((m.ref||"R")+":"+m.type+":"+env.time); out.push(m); } } }catch(e){}
    });
    for(const m of out){ try{ await IDB.put("events",m); }catch(e){} }
    if(out.length) Store.write(K,Math.floor(Date.now()/1000));
    return out;
  }
  async function events(){ try{ return await IDB.all("events"); }catch(e){ return []; } }
  return {publish,poll,events};
})();
