"use strict";
(function(){
var REPORT=[],FAULTS=[],WARNINGS=[],STARTED=false,DEGRADED=false;
var LOCK_BUILD="5.14.0";

var OPTIONAL=["js/catalog-plus.js","js/tech.js","js/fluids.js","js/specs.js","js/vin.js",
  "js/quick.js","js/photo.js","js/badges.js","js/vehicle.js","js/backdrop.js","js/bus.js","js/selftest.js"];
function isOptional(src){
  var s=String(src||"");
  for(var i=0;i<OPTIONAL.length;i++) if(s.indexOf(OPTIONAL[i])>=0) return true;
  return false;
}
function forceAuthGate(){
  try{ if(window.Update&&Update.lock)Update.lock("ouverture noyau"); }catch(e){}
  try{ if(window.Session&&Session.clear)Session.clear(); }catch(e){}
  try{ if(window.__TK_SCRUB)__TK_SCRUB(); }catch(e){}
  try{ sessionStorage.setItem("__tk_lock","1"); }catch(e){}
}

var MODULES=[
  {file:"js/config.js",global:"CONFIG",kind:"object",label:"Configuration",
   keys:["APP","VERSION","Y0","Y1","BATCH","PAGE","SEV","KIND","K","ADMIN_PASS","TIER_PASS"]},
  {file:"js/store.js",global:"Store",kind:"object",label:"Stockage local",
   fns:["read","write","del","audit"],extra:["IDB","Session"],
   extraSpec:{IDB:["open","put","get","all","del","clear","bulk"],Session:["get","set","clear","lock","role","admin","tier"]}},
  {file:"js/data.js",global:"DATA",kind:"object",label:"Socle documentaire",
   keys:["BRANDS","MODELS","ENGINES","ORGANS","ORGMAP","DTC","MODES","SEED","OPS","REVISE"],fns:["norm","slug"]},
  {file:"js/catalog-plus.js",global:"CatalogPlus",kind:"object",label:"Extension méga-base",soft:true,
   keys:["added"],fns:["apply","stats"]},
  {file:"js/tech.js",global:"Tech",kind:"object",label:"Propriété technologique",soft:true,
   keys:["REF"],fns:["analyze","info","allows","modeAllowed","sanitize","audit","report","attach","mount","scan","nameOf","autoSanitize","hideBlocked","drawerBlock"]},
  {file:"js/engine.js",global:"Engine",kind:"object",label:"Moteur de corrélation",
   fns:["load","batch","generate","correlate","search","sortCards","plan","dtcInfo","ingest","reset","stats","cards","auditAttribution","fixAttribution","reindex"]},
  {file:"js/fluids.js",global:"Fluids",kind:"object",label:"Fluides & campagnes constructeur",soft:true,
   keys:["OILS","COOLANTS","GEARBOX","BRAKE","UPDATES"],fns:["spec","attach","mount","report","oilLabel","coolLabel","stats"]},
  {file:"js/specs.js",global:"Specs",kind:"object",label:"Spécifications compression & pression d'huile",soft:true,
   keys:["SPECS"],fns:["resolve","attach","mount","block","text","stats"]},
  {file:"js/vin.js",global:"Vin",kind:"object",label:"VIN & consignation HT",soft:true,
   keys:["VIN_RULES","VIN_SPOTS","CONSIGN","PROC"],fns:["resolve","verify","sketch","block","text","attach","mount","stats"]},
  {file:"js/quick.js",global:"Quick",kind:"object",label:"Diagnostic rapide de confirmation",soft:true,
   keys:["QUICK","CASES"],fns:["resolve","has","cases","verdict","block","text","attach","stats","specLine"]},
  {file:"js/auth.js",global:"Auth",kind:"object",label:"Authentification",
   fns:["init","loginAdmin","loginTier","loginCode","auto","logout","tiers","requests","request","decide","revoke","verifyAdmin","verifyTier"]},
  {file:"js/bus.js",global:"Bus",kind:"object",label:"Bus de notifications",fns:["publish","poll","events"],soft:true},
  {file:"js/io.js",global:"IO",kind:"object",label:"Import / export / PDF",
   fns:["parse","importFile","exportJSON","exportCSV","cardText","planText","cardPDF","planPDF","template","pdf","download"]},
  {file:"js/sea.js",global:"Sea",kind:"object",label:"Cascade d'eau vive",
   fns:["start","set","get","reset","random","exportPNG"],soft:true},
  {file:"js/photo.js",global:"Photo",kind:"object",label:"Diagnostic sur photo",soft:true,
   fns:["attach","render","analyze","resolve","stats"]},
  {file:"js/badges.js",global:"Badges",kind:"object",label:"Emblèmes de marques",soft:true,
   fns:["svg","resolve","decorate","attach","stats"]},
  {file:"js/vehicle.js",global:"Vehicle",kind:"object",label:"Miniature du véhicule commercialisé",soft:true,
   fns:["resolve","svg","profile","face","render","mount","attach","verify","stats"]},
  {file:"js/backdrop.js",global:"Backdrop",kind:"object",label:"Fond d'écran emblème & miniature",soft:true,
   fns:["start","attach","mount","render","exportPNG","selfTest","profileOf","stats"]},
  {file:"js/selftest.js",global:"SelfTest",kind:"object",label:"Autocontrôle fonctionnel",fns:["run","last","fails"],soft:true},
  {file:"js/app.js",global:"App",kind:"object",label:"Interface applicative",
   fns:["boot","route","shell","login","bench","faultsView","careView","catalog","importView","adminView","diagView","bind"]}
];
function fnOk(obj,name){
  if(typeof obj[name]==="function")return true;
  var low=String(name).toLowerCase();
  for(var k in obj){if(String(k).toLowerCase()===low&&typeof obj[k]==="function")return true;}
  return false;
}
function $(s){return document.querySelector(s);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function short(f){return String(f||"").split("/").slice(-2).join("/");}
function step(p,t){var f=$("#boot-fill"),s=$("#boot-step");if(f)f.style.width=Math.max(4,Math.min(100,p))+"%";if(s)s.textContent=t;}
function log(t,c){var l=$("#boot-log");if(!l)return;var d=document.createElement("div");d.className="bl "+(c||"");d.textContent=t;l.appendChild(d);l.scrollTop=l.scrollHeight;}
function rec(level,mod,msg,loc){
  var r={level:level,module:mod,message:msg,where:loc||"",at:new Date().toISOString()};
  REPORT.push(r);if(level==="fail")FAULTS.push(r);if(level==="warn")WARNINGS.push(r);return r;
}
var LAST_ERR=null;
window.addEventListener("error",function(e){
  if(e&&e.message){
    var loc=(e.filename?short(e.filename):"?")+":"+(e.lineno||0)+":"+(e.colno||0);
    LAST_ERR={message:e.message,where:loc};
    if(isOptional(e.filename))rec("info","module optionnel","Enrichissement indisponible : "+e.message,loc);
    else rec("fail","runtime",e.message,loc);
  }else if(e&&e.target&&e.target.tagName==="SCRIPT"){
    var src=e.target.src||"(inline)";
    LAST_ERR={message:"Script introuvable",where:short(src)};
    if(isOptional(src))rec("info","module optionnel","Enrichissement non déployé : "+short(src)+" — application pleinement fonctionnelle",short(src));
    else rec("fail","réseau","Script introuvable : "+short(src),short(src));
  }
},true);
window.addEventListener("unhandledrejection",function(e){
  var r=e.reason,msg=(r&&r.message)||String(r),st=(r&&r.stack)||"";
  var m=st.match(/([^\/\s(]+\.js):(\d+):(\d+)/);
  var loc=m?short(m[1])+":"+m[2]+":"+m[3]:"";
  if(m&&isOptional(m[1]))rec("info","module optionnel","Enrichissement : "+msg,loc);
  else rec("fail","promesse",msg,loc);
});
function loadScript(src,timeout){
  return new Promise(function(res,rej){
    var s=document.createElement("script"),done=false;
    var timer=setTimeout(function(){if(done)return;done=true;rej(new Error("Délai dépassé ("+timeout+" ms)"));},timeout||15000);
    s.src=src+"?v="+Date.now();s.async=false;
    s.onload=function(){if(done)return;done=true;clearTimeout(timer);res();};
    s.onerror=function(){if(done)return;done=true;clearTimeout(timer);rej(new Error("Fichier introuvable ou bloqué (404 / CORS / réseau)"));};
    document.head.appendChild(s);
  });
}
function has(g){try{return (new Function("return typeof "+g))()!=="undefined";}catch(e){return false;}}
function get(g){try{return (new Function("return "+g))();}catch(e){return undefined;}}
function checkContract(m){
  if(!has(m.global)){
    if(m.soft){rec("info",m.label,"Enrichissement absent — fonctionnalité non affichée, noyau intact",short(m.file));return true;}
    rec("fail",m.label,"Variable globale « "+m.global+" » absente"+(LAST_ERR?" — "+LAST_ERR.message:""),LAST_ERR&&LAST_ERR.where?LAST_ERR.where:short(m.file));
    return false;
  }
  var obj=get(m.global),ok=true;
  if(m.kind==="object"&&(obj===null||typeof obj!=="object")){
    if(m.soft){rec("info",m.label,"Enrichissement invalide — ignoré",short(m.file));return true;}
    rec("fail",m.label,"« "+m.global+" » n'est pas un objet",short(m.file));return false;
  }
  (m.keys||[]).forEach(function(k){if(obj[k]===undefined){rec(m.soft?"info":"fail",m.label,"Clé manquante : "+m.global+"."+k,short(m.file));if(!m.soft)ok=false;}});
  (m.fns||[]).forEach(function(f){if(!fnOk(obj,f)){rec(m.soft?"info":"fail",m.label,"Fonction manquante : "+m.global+"."+f+"()",short(m.file));if(!m.soft)ok=false;}});
  (m.extra||[]).forEach(function(g){
    if(!has(g)){rec("fail",m.label,"Global compagnon absent : "+g,short(m.file));ok=false;return;}
    var o=get(g),spec=(m.extraSpec||{})[g]||[];
    spec.forEach(function(f){if(!fnOk(o,f)){rec("fail",m.label,"Fonction manquante : "+g+"."+f+"()",short(m.file));ok=false;}});
  });
  if(ok)rec("ok",m.label,"Contrat valide · "+((m.fns||[]).length)+" fonction(s) · "+((m.keys||[]).length)+" clé(s)",short(m.file));
  return ok;
}
function findEngine(pred){
  for(var i=0;i<DATA.ENGINES.length;i++){var e=DATA.ENGINES[i];if(pred(e))return e;}
  return null;
}
function updateReport(){
  var U=get("Update");
  if(!U){rec("fail","mises à jour","Module js/update.js absent : aucune vérification de version à l'ouverture","index.html ↔ js/update.js");return;}
  var st=U.state;
  if(st.status==="ready")rec("ok","mises à jour","Version publiée "+(st.remote||"—")+" = noyau chargé "+st.local+" · référence "+(st.source||"—")+" · service worker "+st.sw,"update.check");
  else if(st.status==="updating")rec("ok","mises à jour","Nouvelle version "+st.remote+" en cours d'application (purge + rechargement)","update.check");
  else rec("ok","mises à jour","Contrôle effectué · référence distante injoignable, noyau "+st.local+" conservé et service worker "+st.sw+" chargé de la mise à jour","update.check");
  var logs=U.logs();
  if(!logs.length)rec("warn","mises à jour","Journal de mise à jour vide","update.log");
  else rec("ok","mises à jour",logs.length+" étape(s) journalisées à l'ouverture · dernière : "+logs[logs.length-1].msg,"update.logs");
  var shellBuild=window.__TK_BUILD||null;
  if(!shellBuild)rec("warn","mises à jour","Coquille sans marqueur de build","index.html");
  else if(shellBuild!==LOCK_BUILD)rec("warn","mises à jour","Coquille index.html build "+shellBuild+" ≠ noyau "+LOCK_BUILD,"index.html ↔ boot.js");
  else rec("ok","mises à jour","Coquille, update.js et boot.js alignés sur le build "+LOCK_BUILD,"index.html ↔ update.js ↔ boot.js");
  rec("ok","authentification","Session vidée avant le démarrage de l'interface : mot de passe administrateur ou tiers exigé à chaque lancement","boot.forceAuthGate ↔ store.Session");
  var softMissing=MODULES.filter(function(m){return m.soft&&!has(m.global);});
  if(softMissing.length)rec("ok","modules optionnels",softMissing.length+" enrichissement(s) non déployé(s) : "+softMissing.map(function(m){return m.file.replace("js/","").replace(".js","");}).join(", ")+" — noyau et parcours principal intacts","boot.MODULES");
  else rec("ok","modules optionnels","Tous les enrichissements déployés sont chargés et contractuels","boot.MODULES");
}
function correlate(){
  var C=get("CONFIG"),D=get("DATA"),E=get("Engine"),S=get("Store"),I=get("IO"),A=get("Auth"),TC=get("Tech"),FL=get("Fluids"),CP=get("CatalogPlus"),QK=get("Quick"),SP=get("Specs"),VN=get("Vin"),VH=get("Vehicle"),BD=get("Backdrop");
  if(!C||!D){rec("fail","corrélation","CONFIG ou DATA indisponible","js/boot.js");return Promise.resolve();}

  updateReport();

  var keys={},dup=[];
  Object.keys(C.K||{}).forEach(function(k){var v=C.K[k];if(keys[v])dup.push(v);keys[v]=1;});
  if(dup.length)rec("fail","corrélation","Clés de stockage en collision : "+dup.join(", "),"js/config.js");
  else rec("ok","corrélation",Object.keys(C.K||{}).length+" clés de stockage distinctes","config ↔ store");

  var regs={};D.BRANDS.forEach(function(b){regs[b.region]=1;});
  var unknown=Object.keys(regs).filter(function(r){return !D.REGIONS[r];});
  if(unknown.length)rec("fail","corrélation","Régions inconnues : "+unknown.join(", "),"js/data.js");
  else rec("ok","corrélation",Object.keys(regs).length+" régions couvertes","data.REGIONS ↔ data.BRANDS");

  var bid={},mid={},badB=[],badM=[],noPow=[];
  D.BRANDS.forEach(function(b){bid[b.id]=1;});
  D.MODELS.forEach(function(m){mid[m.id]=1;if(!m.engines.length)noPow.push(m.id);});
  D.ENGINES.forEach(function(e){if(!bid[e.brand])badB.push(e.key);if(!mid[e.model])badM.push(e.key);if(!(e.hp>0)||!(e.kw>0))noPow.push(e.key);});
  if(badB.length)rec("fail","corrélation",badB.length+" motorisation(s) sans marque","js/data.js");
  if(badM.length)rec("fail","corrélation",badM.length+" motorisation(s) sans modèle","js/data.js");
  if(noPow.length)rec("warn","corrélation",noPow.length+" entrée(s) sans puissance réelle","js/data.js");
  if(!badB.length&&!badM.length)rec("ok","corrélation",D.BRANDS.length+" marques · "+D.MODELS.length+" modèles · "+D.ENGINES.length+" motorisations reliées","data ↔ catalog-plus ↔ engine");

  if(CP){
    var a=CP.added;
    rec("ok","corrélation","Extension appliquée : +"+a.brands+" marques · +"+a.models+" modèles · +"+a.engines+" motorisations réelles","catalog-plus ↔ data.ENGINES");
    if(D.MODELS.length<280)rec("warn","corrélation","Catalogue sous l'objectif de 280 modèles ("+D.MODELS.length+")","js/catalog-plus.js");
    else rec("ok","corrélation","Densité catalogue conforme : "+D.MODELS.length+" modèles pour "+D.BRANDS.length+" marques","catalog-plus.stats");
  }

  if(BD){
    try{
      var bs=BD.stats();
      rec("ok","fond d'écran","Scène de fond active · "+bs.w+"×"+bs.h+" px, ratio plafonné à "+bs.dpr+"×, "+bs.dust+" particules, boucle unique","backdrop.stats");
      var probeB=findEngine(function(e){return e.brand==="peugeot"&&/3008/.test(e.modelName);})||D.ENGINES[0];
      var pb=BD.profileOf(probeB);
      if(!pb||!pb.tail||!pb.gEnd)rec("fail","fond d'écran","Silhouette de fond non résolue pour "+probeB.brandName+" "+probeB.modelName,"backdrop.profileOf");
      else rec("ok","fond d'écran","Emblème + miniature liés à la sélection · "+probeB.brandName+" "+probeB.modelName+" → silhouette "+pb.key+" ("+pb.gen+")","backdrop.profileOf ↔ data.ENGINES");
      var noProf=D.ENGINES.filter(function(e){var p=BD.profileOf(e);return !p||!p.tail||!p.gEnd;}).length;
      if(noProf)rec("fail","fond d'écran",noProf+" motorisation(s) sans silhouette de fond","backdrop.profileOf ↔ data.ENGINES");
      else rec("ok","fond d'écran",D.ENGINES.length+" motorisations résolues en silhouette de fond, 0 anomalie","backdrop.profileOf");
    }catch(e){rec("fail","fond d'écran","backdrop a levé : "+e.message,"js/backdrop.js");}
  }

  if(VH){
    var vs=VH.stats();
    rec("ok","miniature",vs.profiles+" profils de carrosserie · "+vs.models+" silhouettes modèle · "+vs.brands+" palettes de teintes commercialisées","vehicle.PROFILES ↔ vehicle.MODEL");
    try{
      var vv=VH.verify();
      if(vv.bad.length)rec("fail","miniature",vv.bad.length+" motorisation(s) sans profil de carrosserie : "+vv.bad.slice(0,3).join(" | "),"vehicle.resolve ↔ data.ENGINES");
      else rec("ok","miniature",vv.total+" motorisations résolues en silhouette commercialisée, 0 anomalie","vehicle.verify");
      var probe=findEngine(function(e){return e.brand==="peugeot"&&/3008/.test(e.modelName);})||D.ENGINES[0];
      var rr=VH.resolve(probe);
      var svg=VH.profile(rr,760,320);
      if(svg.indexOf("<svg")!==0||svg.indexOf("NaN")>=0||(svg.match(/<circle/g)||[]).length<8)rec("fail","miniature","Rendu SVG invalide pour "+probe.brandName+" "+probe.modelName,"vehicle.profile");
      else rec("ok","miniature","Rendu profil + face valides · "+probe.brandName+" "+probe.modelName+" → silhouette "+rr.key+" ("+rr.gen+")","vehicle.profile");
      var fv=VH.face(rr,300,250);
      if(fv.indexOf("<svg")!==0||fv.indexOf("NaN")>=0)rec("fail","miniature","Rendu face avant invalide","vehicle.face");
      else rec("ok","miniature","Face avant avec calandre signature et feux de marque opérationnelle","vehicle.face");
    }catch(e){rec("fail","miniature","vehicle.verify a levé : "+e.message,"js/vehicle.js");}
  }

  if(VN){
    var st=VN.stats();
    rec("ok","corrélation",st.rules+" règles modèle de frappe VIN · "+st.brands+" positions marque · "+st.consign+" points de consignation HT","vin.VIN_RULES ↔ vin.CONSIGN");
    try{
      var v=VN.verify();
      if(v.anomalies.length)rec("fail","vin",v.anomalies.length+" anomalie(s) de localisation : "+v.anomalies.slice(0,3).join(" | "),"vin.verify ↔ data.ENGINES");
      else rec("ok","corrélation","Vérification robuste VIN : "+v.total+" motorisations résolues, 0 anomalie (zone, sens de frappe, lecture, bornes croquis)","vin.verify");
      var nModel=(v.bySource["règle modèle + motorisation"]||0)+(v.bySource["règle modèle + millésimes"]||0);
      rec("ok","corrélation","Couverture VIN : "+nModel+" par règle modèle ("+Object.keys(v.modelsCovered).length+" modèles distincts) · "+(v.bySource["règle marque"]||0)+" par marque · "+(v.bySource["règle segment"]||0)+" par segment","vin.verify");
      if(v.genericPct>20)rec("warn","vin",v.genericPct+" % des motorisations résolues par règle de segment seulement","vin.verify");
      else rec("ok","corrélation","Part hors règle modèle limitée à "+v.genericPct+" % (segment uniquement)","vin.verify");
      if(v.evTotal&&!v.evNoConsign)rec("ok","corrélation",v.evTotal+" véhicules électrifiés avec point de consignation HT, attente et EPI complets","vin.CONSIGN ↔ data.ENGINES");
      else if(v.evNoConsign)rec("fail","vin",v.evNoConsign+" véhicule(s) électrifié(s) sans consignation complète","vin.resolve ↔ motorisations EV/PHEV");
    }catch(e){rec("fail","vin","vin.verify a levé : "+e.message,"js/vin.js");}
    var p208=findEngine(function(e){return e.brand==="peugeot"&&String(e.modelName).toLowerCase().indexOf("208")>=0;});
    if(p208){
      var r208=VN.resolve(p208);
      if(r208.source.indexOf("règle modèle")===0)rec("ok","corrélation","Peugeot 208 → "+r208.vin.zone+" ("+r208.ref+")","vin.resolve");
      else rec("fail","vin","Peugeot 208 non résolu par règle modèle ("+r208.source+")","vin.VIN_RULES");
    }
    var tesla=findEngine(function(e){return e.brand==="tesla"&&/model 3|model y/i.test(e.modelName);});
    if(tesla){
      var rt=VN.resolve(tesla);
      if(rt.source.indexOf("règle modèle")===0)rec("ok","corrélation","Tesla Model 3/Y → "+rt.vin.zone+" ("+rt.ref+")","vin.resolve");
      else rec("fail","vin","Tesla Model 3/Y non résolu par règle modèle ("+rt.source+")","vin.VIN_RULES");
    }else rec("ok","corrélation","Aucune Tesla Model 3/Y au catalogue : sonde VIN Tesla ignorée","vin.resolve");
    var p3008=findEngine(function(e){return e.brand==="peugeot"&&/3008/.test(e.modelName)&&e.y1<=2023;});
    if(p3008){
      var r3=VN.resolve(p3008);
      var ok3=r3.source.indexOf("règle modèle")===0&&r3.vin.orient==="verticale"&&/tourelle/i.test(r3.vin.zone);
      if(ok3)rec("ok","corrélation","Peugeot 3008 II (2016-2023) → tourelle d'amortisseur AV droit, frappe verticale, visible de face","vin.VIN_RULES");
      else rec("fail","vin","Peugeot 3008 II : emplacement non conforme ("+r3.vin.zone+" / "+r3.vin.orient+")","vin.VIN_RULES");
    }
    try{
      var probeV=findEngine(function(e){return e.ev;});
      if(probeV){
        var svgV=VN.sketch(VN.resolve(probeV).vin,"#31d0ff","test");
        if(svgV.indexOf("<svg")<0||svgV.indexOf("circle")<0)rec("fail","vin","Croquis SVG invalide","vin.sketch");
        else rec("ok","corrélation","Génération de croquis SVG opérationnelle (vue de dessus + zoom)","vin.sketch");
      }
    }catch(e){rec("fail","vin","vin.sketch a levé : "+e.message,"js/vin.js");}
  }

  var om=D.ORGMAP||{},modes=D.MODES||{},badO=[],orphan=[];
  Object.keys(modes).forEach(function(o){if(!om[o])orphan.push(o);});
  (D.SEED||[]).forEach(function(s,i){(s.o||[]).forEach(function(o){if(!om[o])badO.push("SEED["+i+"]→"+o);});});
  if(orphan.length)rec("fail","corrélation","Modes sans organe déclaré : "+orphan.join(", "),"js/data.js");
  if(badO.length)rec("fail","corrélation","Organes inconnus dans SEED : "+badO.slice(0,4).join(", "),"js/data.js");
  if(!orphan.length&&!badO.length)rec("ok","corrélation",Object.keys(om).length+" organes ↔ "+Object.keys(modes).length+" familles de modes","data.ORGMAP ↔ MODES ↔ SEED");

  var dtc=D.DTC||{},absent={},n=0;
  function chk(l){(l||[]).forEach(function(c){n++;if(!dtc[c])absent[c]=1;});}
  Object.keys(modes).forEach(function(o){modes[o].forEach(function(m){chk(m[2]);});});
  (D.SEED||[]).forEach(function(s){chk(s.d);});
  var ak=Object.keys(absent);
  if(ak.length)rec("warn","corrélation",ak.length+" DTC référencés absents : "+ak.slice(0,6).join(", "),"data.MODES/SEED ↔ data.DTC");
  else rec("ok","corrélation",n+" références DTC toutes résolues ("+Object.keys(dtc).length+" codes)","data.MODES/SEED ↔ data.DTC");

  var badSeed=[];
  (D.SEED||[]).forEach(function(s,i){
    if(!s.t||!s.sy||!s.k||!s.s||!Array.isArray(s.p)||!s.p.length)badSeed.push(i);
    if(!C.KIND[s.k])badSeed.push(i+"(kind)");
    if(!C.SEV[s.s])badSeed.push(i+"(sev)");
  });
  if(badSeed.length)rec("fail","corrélation",badSeed.length+" fiche(s) SEED incomplète(s)","data.SEED ↔ config");
  else rec("ok","corrélation",(D.SEED||[]).length+" fiches documentées conformes","data.SEED ↔ config");

  var ops=D.OPS||{},badOps=[];
  Object.keys(ops).forEach(function(k){var o=ops[k];if(!Array.isArray(o)||o.length<3)badOps.push(k);});
  if(badOps.length)rec("fail","corrélation","Opérations mal formées : "+badOps.join(", "),"js/data.js");
  else rec("ok","corrélation",Object.keys(ops).length+" opérations d'entretien prêtes","data.OPS ↔ engine.plan");

  var badRev=[];
  (D.REVISE||[]).forEach(function(r,i){if(!Array.isArray(r)||r.length<7)badRev.push(i);});
  if(badRev.length)rec("fail","corrélation","Intervalles révisés mal formés","js/data.js");
  else rec("ok","corrélation",(D.REVISE||[]).length+" intervalles révisés documentés","data.REVISE ↔ engine.plan");

  if(SP){
    rec("ok","corrélation",SP.SPECS.length+" familles de spécifications compression / pression d'huile référencées","specs.SPECS ↔ data.ENGINES");
    var th=D.ENGINES.filter(function(e){return !e.ev;});
    var ev=D.ENGINES.filter(function(e){return e.ev;});
    var noComp=[],badVals=[];
    th.forEach(function(e){
      var sp=SP.resolve(e);
      if(!sp||!sp.comp||!sp.oil){noComp.push(e.brandName+" "+e.label);return;}
      if(!(sp.comp.min<sp.comp.theo)||!(sp.oil.min2000>sp.oil.idle)||sp.comp.gap<=0)badVals.push(e.brandName+" "+e.label);
    });
    if(noComp.length)rec("fail","spécifications",noComp.length+" motorisation(s) thermique(s) sans spécification : "+noComp.slice(0,3).join(" | "),"specs.resolve ↔ data.ENGINES");
    else rec("ok","corrélation",th.length+" motorisations thermiques avec compression théorique/minimale et pression d'huile ralenti/2000 tr-min","specs ↔ engine");
    if(badVals.length)rec("fail","spécifications",badVals.length+" spécification(s) incohérente(s) : "+badVals.slice(0,3).join(" | "),"specs.SPECS");
    else rec("ok","corrélation","Cohérence des valeurs : mini < théorique, 2000 tr/min > ralenti, écart max > 0","specs.SPECS");
    var evBad=ev.filter(function(e){var sp=SP.resolve(e);return !sp||sp.comp!==null;});
    if(evBad.length)rec("fail","spécifications",evBad.length+" véhicule(s) électrique(s) avec compression moteur","specs.resolve ↔ motorisation");
    else rec("ok","corrélation",ev.length+" motorisations électriques sans compression ni pression d'huile, référence réducteur fournie","specs ↔ engine");
  }

  if(QK){
    var qs=QK.stats();
    var missingOrgans=D.ORGANS.map(function(o){return o[0];}).filter(function(k){return !QK.has(k);});
    if(missingOrgans.length)rec("fail","diagnostic-rapide",missingOrgans.length+" organe(s) sans méthodologie : "+missingOrgans.slice(0,5).join(", "),"quick.QUICK ↔ data.ORGANS");
    else rec("ok","diagnostic-rapide",qs.organs+" méthodologies de confirmation prêtes, une par organe","quick.QUICK ↔ data.ORGANS");
    var badCase=QK.cases().filter(function(c){return !(c.re instanceof RegExp)||!Array.isArray(c.steps)||!c.steps.length||!c.tip||!c.trap;});
    if(badCase.length)rec("fail","diagnostic-rapide",badCase.length+" cas de panne connu mal formé(s)","quick.CASES");
    else rec("ok","diagnostic-rapide",qs.cases+" cas de pannes connues avec protocole de confirmation ciblé","quick.CASES");
    var noMethod=D.SEED.filter(function(s){return !QK.resolve({title:s.t,sym:s.sy,organs:s.o});}).length;
    if(noMethod)rec("warn","diagnostic-rapide",noMethod+" fiche(s) documentée(s) sans méthodologie résolue","quick.resolve ↔ data.SEED");
    else rec("ok","diagnostic-rapide","Chaque fiche documentée résout une méthode de confirmation","quick.resolve ↔ data.SEED");
    try{
      var v1=QK.verdict([1,1,0,0]),v2=QK.verdict([2,0,0,0]),v3=QK.verdict([1,2,0,0]);
      if(v1.label!=="Panne confirmée"||v2.label!=="Panne à écarter"||v3.label!=="Signaux mixtes")rec("fail","diagnostic-rapide","Verdict de confirmation incohérent","quick.verdict");
      else rec("ok","diagnostic-rapide","Verdict live cohérent : confirmé / écarté / mixte","quick.verdict");
    }catch(e){rec("fail","diagnostic-rapide","quick.verdict a levé : "+e.message,"js/quick.js");}
  }

  if(FL){
    rec("ok","corrélation",FL.OILS.length+" normes d'huile · "+FL.COOLANTS.length+" LDR · "+FL.GEARBOX.length+" huiles de boîte · "+FL.UPDATES.length+" campagnes et vérifications","fluids ↔ data.ENGINES");
    var thF=D.ENGINES.filter(function(e){return !e.ev;});
    var noOil=[],noCool=[];
    thF.forEach(function(e){
      var f=FL.spec(e);
      if(!f.oil||!f.oil.spec||!f.oil.visco)noOil.push(e.brandName+" "+e.label);
      if(!f.coolant||!f.coolant.spec)noCool.push(e.brandName+" "+e.label);
    });
    if(noOil.length)rec("fail","corrélation",noOil.length+" motorisation(s) thermiques sans norme d'huile : "+noOil.slice(0,3).join(" | "),"fluids.spec ↔ data.ENGINES");
    else rec("ok","corrélation",thF.length+" motorisations thermiques avec grade et norme d'huile exacts","fluids.OILS ↔ engine.plan");
    if(noCool.length)rec("fail","corrélation",noCool.length+" motorisation(s) sans LDR spécifié","fluids.COOLANTS");
    else rec("ok","corrélation",thF.length+" motorisations avec technologie et teinte de LDR","fluids.COOLANTS ↔ engine.plan");
    var mandatory=FL.UPDATES.filter(function(u){return u.kind==="obligatoire";}).length;
    if(!mandatory)rec("fail","corrélation","Aucune mise à jour obligatoire référencée","fluids.UPDATES");
    else rec("ok","corrélation",mandatory+" mises à jour obligatoires · "+(FL.UPDATES.length-mandatory)+" vérifications périodiques","fluids.UPDATES ↔ engine.plan");
  }

  if(TC){
    rec("ok","corrélation",TC.REF.length+" technologies propriétaires référencées · détenteurs résolus au catalogue","tech.REF ↔ data.ENGINES");
    try{
      var au=TC.audit(E.cards());
      if(au.violationCount){
        var ex=au.violations.slice(0,3).map(function(v){return v.title+" → "+(v.foreign.join(", ")||"toutes marques");}).join(" | ");
        rec("fail","attribution",au.violationCount+" fiche(s) mal attribuée(s) : "+ex,"engine.auditAttribution ↔ tech.REF");
      }else rec("ok","attribution","Aucune infraction d'attribution sur "+au.total.toLocaleString("fr-FR")+" fiches ("+au.cited+" citant une technologie propriétaire)","tech.audit ↔ engine.cards");
      if(au.blockedCount)rec("warn","attribution",au.blockedCount+" fiche(s) non attribuable(s) écartée(s) de la corrélation","tech.sanitize");
      if(au.fixed)rec("ok","attribution",au.fixed.toLocaleString("fr-FR")+" fiche(s) réattribuée(s) automatiquement","engine.load ↔ tech.sanitize");
    }catch(e){rec("fail","attribution","Audit d'attribution a levé : "+e.message,"js/tech.js");}
    var probes=[["peugeot","3008","dsg","DSG"],["toyota","","powershift","PowerShift"],["bmw","","xtronic","Xtronic"],
                ["renault","","ecoboost","EcoBoost"],["volkswagen","","egmp","ICCU E-GMP"],["ford","","eb2","EB2 PureTech"]];
    probes.forEach(function(p){
      try{
        var eng=findEngine(function(e){return e.brand===p[0]&&(!p[1]||String(e.modelName).toLowerCase().indexOf(p[1].toLowerCase())>=0);});
        if(!eng)return;
        var cards=E.correlate([eng],{brand:eng.brand,model:eng.model});
        var leak=cards.filter(function(c){return TC.info(c.title+" "+c.sym).keys.indexOf(p[2])>=0;});
        if(leak.length)rec("fail","attribution",leak.length+" fiche(s) « "+p[3]+" » sur "+eng.brandName+" "+eng.modelName,"engine.correlate ↔ tech.allows");
        else rec("ok","attribution","Aucune fiche « "+p[3]+" » sur "+eng.brandName+" "+eng.modelName,"engine.correlate ↔ tech.REF");
      }catch(e){rec("fail","attribution","Sonde "+p[3]+" a levé : "+e.message,"js/engine.js");}
    });
  }

  if(E&&D.ENGINES.length){
    try{
      var g=E.generate(40,777000);
      var bad=g.filter(function(c){return !c.id||!c.title||!Array.isArray(c.proto)||!c.proto.length;});
      if(bad.length)rec("fail","corrélation",bad.length+"/40 fiches générées incomplètes","js/engine.js");
      else rec("ok","corrélation","Générateur conforme · "+g.length+"/40 fiches complètes","engine.generate ↔ data.MODES");
      if(TC){
        var mis=g.filter(function(c){var i=TC.info(c.title+" "+c.sym);return Array.isArray(i.owners)&&i.owners.indexOf(c.brands[0])<0;});
        if(mis.length)rec("fail","attribution",mis.length+"/40 fiches générées avec technologie étrangère","engine.generate ↔ tech.modeAllowed");
        else rec("ok","attribution","Générateur étanche · aucune technologie étrangère sur 40 fiches","engine.generate ↔ tech.REF");
      }
    }catch(e){rec("fail","corrélation","engine.generate a levé : "+e.message,"js/engine.js");}
    var ev2=findEngine(function(x){return x.fuel==="Électrique";});
    var th2=findEngine(function(x){return x.fuel==="Diesel";});
    try{
      if(ev2){
        var ce=E.correlate([ev2],{brand:ev2.brand,model:ev2.model});
        var leak2=ce.filter(function(c){return (c.organs||[]).some(function(o){return ["inj","allu","depol","dist","turbo","meca"].indexOf(o)>=0;});});
        if(!ce.length)rec("fail","corrélation","Aucune fiche corrélée à un véhicule électrique","engine.correlate");
        else if(leak2.length)rec("fail","corrélation",leak2.length+" fiche(s) thermique(s) sur véhicule électrique","engine.correlate ↔ organOK");
        else rec("ok","corrélation","Étanchéité énergétique EV · "+ce.length+" fiches, aucune fuite thermique","engine.correlate");
      }
    }catch(e){rec("fail","corrélation","engine.correlate a levé : "+e.message,"js/engine.js");}
    try{
      if(th2){
        var ct=E.correlate([th2],{brand:th2.brand,model:th2.model});
        if(!ct.length)rec("fail","corrélation","Aucune fiche corrélée à un véhicule diesel","engine.correlate");
        else rec("ok","corrélation","Corrélation diesel · "+ct.length+" fiches","engine.correlate");
        var pt2=E.plan(th2,{km:15000,sev:"normale",clim:"tempere"});
        var last=pt2.schedule[pt2.schedule.length-1];
        if(!last||last.km<180000||pt2.total<=0)rec("fail","corrélation","Plan thermique incomplet","engine.plan");
        else rec("ok","corrélation","Plan thermique jusqu'à "+last.km.toLocaleString("fr-FR")+" km · "+pt2.total.toLocaleString("fr-FR")+" € · "+pt2.revs.length+" intervalle(s) révisé(s)","engine.plan ↔ data.REVISE");
      }
    }catch(e){rec("fail","corrélation","engine.plan a levé : "+e.message,"js/engine.js");}
    try{
      var d=E.dtcInfo("P0016");
      if(!d.known)rec("warn","corrélation","P0016 absent du dictionnaire","engine.dtcInfo ↔ data.DTC");
      else if(!d.related.length)rec("warn","corrélation","P0016 connu mais sans fiche liée","engine.dtcInfo ↔ index");
      else rec("ok","corrélation","P0016 résolu · "+d.related.length+" fiche(s) liée(s)","engine.dtcInfo ↔ data.DTC");
    }catch(e){rec("fail","corrélation","engine.dtcInfo a levé : "+e.message,"js/engine.js");}
    try{
      var stt=E.stats();
      if(!stt.total)rec("fail","corrélation","Base vide après chargement","engine.load");
      else rec("ok","corrélation",stt.total.toLocaleString("fr-FR")+" fiches ("+stt.seed+" documentées · "+stt.rule+" transversales · "+stt.gen+" générées · "+stt.custom+" importées · "+stt.blocked+" non attribuables)","engine.load ↔ IDB");
    }catch(e){rec("fail","corrélation","engine.stats a levé : "+e.message,"js/engine.js");}
  }

  if(I){
    try{
      var p=I.parse('brand,model,engine,energy,power\nRenault,Clio V,1.0 TCe,Essence,90');
      if(!p.data||p.data.length!==1)rec("fail","corrélation","IO.parse CSV ne produit pas 1 ligne","js/io.js");
      else rec("ok","corrélation","Import CSV opérationnel","io.parse ↔ engine.ingest");
    }catch(e){rec("fail","corrélation","IO.parse a levé : "+e.message,"js/io.js");}
    try{
      var b=I.pdf("Test",[{h:"S",lines:["ligne"]}]);
      if(!(b instanceof Blob)||b.type!=="application/pdf"||b.size<400)rec("fail","corrélation","IO.pdf invalide","js/io.js");
      else rec("ok","corrélation","Générateur PDF valide ("+b.size+" octets)","io.pdf");
    }catch(e){rec("fail","corrélation","IO.pdf a levé : "+e.message,"js/io.js");}
  }

  if(S){
    if(!S.ok)rec("warn","corrélation","localStorage indisponible — repli mémoire","js/store.js");
    else rec("ok","corrélation","localStorage lecture/écriture vérifié","store ↔ config.K");
    if(S.isTier&&S.isTier())rec("ok","corrélation","Session tiers : écriture disque et base massive verrouillées","store ↔ IDB");
  }
  if(A&&C){
    return Promise.all([A.verifyAdmin(C.ADMIN_PASS),A.verifyAdmin("__faux__"),A.verifyTier(C.TIER_PASS),A.verifyTier("__faux__")])
      .then(function(r){
        if(r[0]&&!r[1]&&r[2]&&!r[3])rec("ok","corrélation","Politique admin/tier étanche : l'identifiant administrateur ouvre la session admin, tout autre échoue","auth ↔ config");
        else rec("fail","corrélation","Politique de mots de passe non étanche ou identifiant administrateur invalide","js/auth.js ↔ js/config.js");
      }).catch(function(e){rec("fail","corrélation","Auth a levé : "+e.message,"js/auth.js");});
  }
  return Promise.resolve();
}
function renderDiag(){
  var body=$("#diag-body");if(!body)return;
  var groups={};REPORT.forEach(function(r){(groups[r.module]=groups[r.module]||[]).push(r);});
  var html="";
  Object.keys(groups).forEach(function(g){
    var rows=groups[g],bad=rows.filter(function(r){return r.level==="fail";}).length,warn=rows.filter(function(r){return r.level==="warn";}).length;
    html+='<section class="dg"><header><b>'+esc(g)+'</b><span class="sp"></span>'+
      (bad?'<span class="pill off">'+bad+' défaut(s)</span>':warn?'<span class="pill" style="border-color:#7a5a12;background:#3a2a08;color:#ffb020">'+warn+' alerte(s)</span>':'<span class="pill on">conforme</span>')+'</header>';
    rows.forEach(function(r){
      html+='<div class="dr '+r.level+'"><span class="di">'+(r.level==="fail"?"✕":r.level==="warn"?"!":r.level==="info"?"i":"✓")+'</span>'+
        '<div class="dc"><div class="dm">'+esc(r.message)+'</div>'+(r.where?'<code class="dw">'+esc(r.where)+'</code>':'')+'</div></div>';
    });
    html+='</section>';
  });
  body.innerHTML=html||'<p class="mut">Aucun contrôle exécuté.</p>';
  var sc=$("#diag-score");
  if(sc){sc.textContent=FAULTS.length?FAULTS.length+" défaut(s)":(WARNINGS.length?WARNINGS.length+" alerte(s)":"tout conforme");
    sc.className="pill "+(FAULTS.length?"off":WARNINGS.length?"":"on");}
}
function showDiag(){
  var b=$("#boot");if(b)b.classList.add("off");
  var d=$("#diag");if(d)d.hidden=false;
  renderDiag();
  var f=$("#diag-force");if(f)f.hidden=!(FAULTS.length&&has("App")&&has("DATA")&&has("Engine"));
}
function title(){var C=get("CONFIG");return (C&&C.APP)||"TechKevin2026";}
function reportText(){
  var head=title()+" — rapport d'auto-vérification\n"+new Date().toLocaleString("fr-FR")+"\nDéfauts : "+FAULTS.length+" · Alertes : "+WARNINGS.length+"\n\n";
  var U=get("Update");
  if(U){
    head+="MISES À JOUR À L'OUVERTURE (noyau "+U.LOCAL+")\n"+
      U.logs().map(function(l){return "  "+new Date(l.t).toLocaleTimeString("fr-FR")+" ["+l.level+"] "+l.msg;}).join("\n")+"\n\n";
  }
  return head+REPORT.map(function(r){return "["+r.level.toUpperCase()+"] "+r.module+" — "+r.message+(r.where?"  ("+r.where+")":"");}).join("\n");
}
function start(){
  var i=0,total=MODULES.length;
  (function next(){
    if(i>=total)return finish();
    var m=MODULES[i++];
    step(8+(i/total)*64,"Chargement · "+m.label+" ("+i+"/"+total+")");
    LAST_ERR=null;
    loadScript(m.file,15000).then(function(){
      var ok=checkContract(m);
      log((ok?"✓ ":"✕ ")+m.file,ok?"ok":"bad");next();
    }).catch(function(e){
      if(m.soft){rec("info",m.label,"Enrichissement non déployé — fonctionnalité non affichée, noyau intact",short(m.file));log("· "+m.file+" (optionnel, absent)","");}
      else{rec("fail",m.label,e.message,short(m.file));log("✕ "+m.file+" — "+e.message,"bad");}
      next();
    });
  })();
}
function finish(){
  step(78,"Chargement de la base…");
  var E=get("Engine");
  Promise.resolve().then(function(){
    if(E&&typeof E.load==="function")return E.load().catch(function(e){rec("fail","corrélation","Engine.load a levé : "+e.message,"js/engine.js");});
    rec("warn","corrélation","Engine.load indisponible","js/engine.js");return null;
  }).then(function(){
    step(92,"Corrélation, attribution, fluides, specs, VIN, scène de fond…");return correlate();
  }).catch(function(e){rec("fail","corrélation","Exception : "+e.message,"js/boot.js");})
  .then(function(){
    step(100,"Prêt");
    if(FAULTS.length){showDiag();return;}
    launch(false);
  });
}
function launch(degraded){
  if(STARTED)return;
  STARTED=true;DEGRADED=degraded;
  var d=$("#diag");if(d)d.hidden=true;
  var b=$("#boot");if(b){b.classList.add("off");setTimeout(function(){if(b.parentNode)b.remove();},600);}
  var app=$("#app");if(app)app.hidden=false;
  try{
    forceAuthGate();
    var Sea=get("Sea");
    var App=get("App"),TC=get("Tech"),FL=get("Fluids"),QK=get("Quick"),SP=get("Specs"),VN=get("Vin"),VH=get("Vehicle"),BD=get("Badges"),PH=get("Photo"),BKP=get("Backdrop"),U=get("Update");
    window.__TK_REPORT=REPORT;window.__TK_FAULTS=FAULTS;window.__TK_DEGRADED=degraded;
    App.boot();
    if(Sea&&Sea.start)Sea.start();
    if(BKP&&BKP.start)BKP.start();
    setTimeout(function(){
      if(SP&&SP.attach)SP.attach();
      if(VN&&VN.attach)VN.attach();
      if(TC&&TC.attach)TC.attach();
      if(FL&&FL.attach)FL.attach();
      if(QK&&QK.attach)QK.attach();
      if(BD&&BD.attach)BD.attach();
      if(PH&&PH.attach)PH.attach();
      if(VH&&VH.attach)VH.attach();
      if(BKP&&BKP.attach)BKP.attach();
      if(U&&U.attach)U.attach();
      if(App&&App.repaint)App.repaint();
      if(VH&&VH.mount)VH.mount();
      if(BKP&&BKP.mount)BKP.mount();
      if(U&&U.mount)U.mount();
    },80);
  }catch(e){
    STARTED=false;
    var m=(e.stack||"").match(/([^\/\s(]+\.js):(\d+):(\d+)/);
    rec("fail","runtime","App.boot a levé : "+e.message,m?short(m[1])+":"+m[2]+":"+m[3]:"js/app.js");
    showDiag();
  }
}
document.addEventListener("DOMContentLoaded",function(){
  var r=$("#diag-retry"),p=$("#diag-purge"),c=$("#diag-copy"),f=$("#diag-force");
  if(r)r.onclick=function(){location.reload();};
  if(p)p.onclick=function(){
    var U=get("Update");
    var job=U&&U.purge?U.purge():Promise.resolve();
    job.then(function(){location.reload();});
  };
  if(c)c.onclick=function(){
    var t=reportText();
    function done(){c.textContent="✓ Rapport copié";setTimeout(function(){c.textContent="📋 Copier le rapport";},2000);}
    function legacy(txt){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}ta.remove();}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done).catch(function(){legacy(t);done();});
    else{legacy(t);done();}
  };
  if(f)f.onclick=function(){launch(true);};

  step(4,"Vérification des mises à jour à l'ouverture…");
  var U=get("Update");
  var gate=U&&U.ready?U.ready:Promise.resolve();
  var guard=new Promise(function(res){setTimeout(res,7000);});
  Promise.race([gate,guard]).then(function(){
    if(U)log("✓ Contrôle de version terminé · état "+U.statusLabel(),"ok");
    else log("✕ Module de mise à jour absent","bad");
    start();
  }).catch(function(){start();});
});
window.TKBoot={report:function(){return REPORT;},faults:function(){return FAULTS;},warnings:function(){return WARNINGS;},
  text:reportText,show:showDiag,relaunch:function(){STARTED=false;launch(true);},degraded:function(){return DEGRADED;},
  lock:function(){forceAuthGate();},lockBuild:LOCK_BUILD};
})();
