"use strict";
const SelfTest = (() => {
  let LAST=[];
  const G={CONFIG:()=>CONFIG,Store:()=>Store,IDB:()=>IDB,Session:()=>Session,DATA:()=>DATA,Engine:()=>Engine,
    Auth:()=>Auth,Bus:()=>Bus,IO:()=>IO,Sea:()=>Sea,App:()=>App};
  async function t(name,fn){
    try{ const v=await fn();
      if(v===true||v===undefined) return {name,ok:true,detail:""};
      if(v&&v.ok) return {name,ok:true,detail:v.detail||""};
      return {name,ok:false,detail:(v&&v.detail)||"échec"};
    }catch(e){ return {name,ok:false,detail:e.message}; }
  }
  async function run(){
    LAST=[];
    LAST.push(await t("Modules chargés",()=>{ const m=[]; for(const k in G){ try{G[k]();}catch(e){m.push(k);} }
      return m.length?{ok:false,detail:"absents : "+m.join(", ")}:{ok:true,detail:Object.keys(G).length+" modules"}; }));
    LAST.push(await t("Stockage local",()=>Store.ok||{ok:false,detail:"localStorage indisponible (mode mémoire)"}));
    LAST.push(await t("IndexedDB",async()=>{ await IDB.open();
      const o={id:"st:"+Date.now(),v:1}; await IDB.put("kv",Object.assign({k:o.id},o));
      const g=await IDB.get("kv",o.id); await IDB.del("kv",o.id); const a=await IDB.get("kv",o.id);
      return (g&&g.v===1&&!a)||{ok:false,detail:"round-trip échoué"}; }));
    LAST.push(await t("Catalogue marques",()=>DATA.BRANDS.length>=40||{ok:false,detail:DATA.BRANDS.length+" marques"}));
    LAST.push(await t("5 régions couvertes",()=>{ const r=new Set(DATA.BRANDS.map(b=>b.region));
      return ["fr","eu","as","us","cn"].every(x=>r.has(x))||{ok:false,detail:[...r].join(",")}; }));
    LAST.push(await t("Modèles & motorisations",()=>({ok:DATA.MODELS.length>=150&&DATA.ENGINES.length>=400,
      detail:DATA.MODELS.length+" modèles · "+DATA.ENGINES.length+" motorisations"})));
    LAST.push(await t("Puissances réelles (ch/kW)",()=>{ const e=DATA.ENGINES.find(x=>x.hp>0&&x.kw>0);
      return !!e||{ok:false,detail:"aucune puissance renseignée"}; }));
    LAST.push(await t("Base DTC",()=>Object.keys(DATA.DTC).length>=90||{ok:false,detail:Object.keys(DATA.DTC).length+" codes"}));
    LAST.push(await t("Fiches chargées",()=>Engine.stats().total>=300||{ok:false,detail:Engine.stats().total+" fiches"}));
    LAST.push(await t("Générateur lot 20 000",()=>{ const g=Engine.generate(50,900000);
      return (g.length>40&&g.every(c=>c.id&&c.title&&c.proto&&c.proto.length))||{ok:false,detail:g.length+" générées"}; }));
    LAST.push(await t("Corrélation stricte",()=>{ const e=DATA.ENGINES.find(x=>x.fuel==="Électrique");
      const c=Engine.correlate([e]); const bad=c.filter(x=>x.organs&&x.organs.some(o=>["inj","allu","depol","dist"].includes(o)));
      return bad.length===0||{ok:false,detail:bad.length+" fiches thermiques sur EV"}; }));
    LAST.push(await t("Recherche sans accents",()=>{ const c=Engine.search(Engine.cards(),"chaine distribution");
      return c.length>0||{ok:false,detail:"aucun résultat"}; }));
    LAST.push(await t("DTC → fiches liées",()=>{ const d=Engine.dtcInfo("P0016");
      return (d.known&&d.related.length>0)||{ok:false,detail:"P0016 non résolu"}; }));
    LAST.push(await t("Plan entretien 200 000 km",()=>{ const e=DATA.ENGINES.find(x=>x.fuel==="Diesel");
      const p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});
      const last=p.schedule[p.schedule.length-1];
      return (p.schedule.length>=8&&last.km>=180000&&p.total>0)||{ok:false,detail:p.schedule.length+" échéances"}; }));
    LAST.push(await t("Plan EV sans vidange",()=>{ const e=DATA.ENGINES.find(x=>x.fuel==="Électrique");
      const p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});
      const bad=p.schedule.some(s=>s.ops.some(o=>o.code==="oil"||o.code==="spark"));
      return !bad||{ok:false,detail:"opérations thermiques sur EV"}; }));
    LAST.push(await t("Protocole remise en état",()=>{ const c=Engine.cards().find(x=>(x.proto||[]).length>=4);
      return !!c||{ok:false,detail:"protocoles absents"}; }));
    LAST.push(await t("Import multi-format",()=>{ const p=IO.parse('brand,model,engine,energy,power\nRenault,Clio V,1.0 TCe,Essence,90');
      return (p.data&&p.data.length===1)||{ok:false,detail:"CSV non parsé"}; }));
    LAST.push(await t("Export PDF",()=>{ const b=IO.pdf("Test",[{h:"S",lines:["ligne"]}]);
      return (b instanceof Blob&&b.type==="application/pdf"&&b.size>400)||{ok:false,detail:"PDF invalide"}; }));
    LAST.push(await t("Mot de passe admin",async()=>{ const a=await Auth.verifyAdmin(CONFIG.ADMIN_PASS),b=await Auth.verifyAdmin("x");
      return (a&&!b)||{ok:false}; }));
    LAST.push(await t("Mot de passe tiers",async()=>{ const a=await Auth.verifyTier(CONFIG.TIER_PASS),b=await Auth.verifyTier("x");
      return (a&&!b)||{ok:false}; }));
    LAST.push(await t("Fond animé actif",()=>{ const c=document.getElementById("sea");
      return (c&&c.width>0&&c.height>0)||{ok:false,detail:"canvas non dimensionné"}; }));
    LAST.push(await t("Service Worker",()=>("serviceWorker" in navigator)||{ok:false,detail:"non supporté"}));
    LAST.push(await t("Interface montée",()=>!!document.querySelector("#app .top")||{ok:false}));
    return LAST;
  }
  return {run,last:()=>LAST,fails:()=>LAST.filter(x=>!x.ok)};
})();
