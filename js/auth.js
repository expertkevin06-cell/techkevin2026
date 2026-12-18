"use strict";
const Auth = (() => {
  let AH=null,TH=null;
  async function sha(t){
    try{ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(t)));
      return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join(""); }
    catch(e){ let h=5381,s=String(t); for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0; return "fnv"+(h>>>0).toString(16); }
  }
  async function init(){ if(!AH)AH=await sha(CONFIG.ADMIN_PASS); if(!TH)TH=await sha(CONFIG.TIER_PASS); }
  async function verifyAdmin(p){ await init(); return await sha(p)===AH; }
  async function verifyTier(p){ await init(); return await sha(p)===TH; }
  async function loginAdmin(p,rem){
    if(!await verifyAdmin(p)) return false;
    Session.set({role:"admin",name:"Administrateur",at:Date.now()});
    if(rem) Store.write(CONFIG.K.rem,{h:AH});
    Store.audit("LOGIN","admin"); return true;
  }
  async function loginTier(p){
    if(!await verifyTier(p)) return false;
    Session.set({role:"tier",name:"Tiers · lecture seule",at:Date.now()});
    Store.audit("LOGIN","tier"); return true;
  }
  async function auto(){
    const r=Store.read(CONFIG.K.rem,null); if(!r) return false;
    await init(); if(r.h!==AH){ Store.del(CONFIG.K.rem); return false; }
    Session.set({role:"admin",name:"Administrateur",at:Date.now()}); return true;
  }
  function forget(){ Store.del(CONFIG.K.rem); }
  function logout(){ Session.clear(); Store.audit("LOGOUT",""); }

  /* tiers par code + demandes */
  function tiers(){ return Store.read(CONFIG.K.tiers,[]); }
  function requests(){ return Store.read(CONFIG.K.req,[]); }
  function request(name,note){
    const ref="REQ-"+Math.random().toString(36).slice(2,8).toUpperCase();
    const l=requests(); l.unshift({ref,name,note,status:"pending",at:Date.now()});
    Store.write(CONFIG.K.req,l.slice(0,200));
    if(window.Bus) Bus.publish({type:"req",ref,name,note});
    Store.audit("REQUEST",ref); return ref;
  }
  function decide(ref,ok){
    const l=requests(), r=l.find(x=>x.ref===ref); if(!r) return null;
    r.status=ok?"granted":"denied"; r.at=Date.now();
    let code=null;
    if(ok){ code="TIER-"+Math.random().toString(36).slice(2,8).toUpperCase();
      const t=tiers(); t.unshift({code,name:r.name,ref,active:true,at:Date.now()}); Store.write(CONFIG.K.tiers,t); r.code=code; }
    Store.write(CONFIG.K.req,l);
    if(window.Bus) Bus.publish({type:"dec",ref,status:r.status,code});
    Store.audit("DECIDE",ref+"="+r.status); return {ref,status:r.status,code};
  }
  function revoke(code){
    const t=tiers(), x=t.find(y=>y.code===code); if(x){ x.active=false; Store.write(CONFIG.K.tiers,t); }
    if(window.Bus) Bus.publish({type:"dec",ref:x?x.ref:code,status:"revoked",code});
    Store.audit("REVOKE",code);
  }
  function toggle(code){ const t=tiers(),x=t.find(y=>y.code===code); if(x){x.active=!x.active;Store.write(CONFIG.K.tiers,t);} }
  function loginCode(code){
    code=String(code||"").trim().toUpperCase();
    const x=tiers().find(y=>y.code===code&&y.active);
    if(!x) return false;
    Session.set({role:"tier",name:x.name,code,at:Date.now()}); Store.audit("LOGIN","code "+code); return true;
  }
  return {init,verifyAdmin,verifyTier,loginAdmin,loginTier,auto,forget,logout,
    tiers,requests,request,decide,revoke,toggle,loginCode};
})();
