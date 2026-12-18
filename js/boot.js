"use strict";
/* ══════════════════════════════════════════════════════════════════════
   BOOTLOADER — chargement séquentiel, capture fichier:ligne:colonne,
   contrats d'interface, puis corrélation inter-fichiers APRÈS chargement
   de la base (l'index du moteur est alors construit).
   ══════════════════════════════════════════════════════════════════════ */
(function(){
var REPORT=[],FAULTS=[],WARNINGS=[],STARTED=false,DEGRADED=false;

var MODULES=[
  {file:"js/config.js",  global:"CONFIG",  kind:"object", label:"Configuration",
   keys:["APP","VERSION","Y0","Y1","BATCH","PAGE","SEV","KIND","K","ADMIN_PASS","TIER_PASS"]},
  {file:"js/store.js",   global:"Store",   kind:"object", label:"Stockage local",
   fns:["read","write","del","audit"], extra:["IDB","Session"],
   extraSpec:{IDB:["open","put","get","all","del","clear","bulk"],Session:["get","set","clear","role","admin","tier"]}},
  {file:"js/data.js",    global:"DATA",    kind:"object", label:"Socle documentaire",
   keys:["BRANDS","MODELS","ENGINES","ORGANS","ORGMAP","DTC","MODES","SEED","OPS","REVISE"],
   fns:["norm","slug"]},
  {file:"js/engine.js",  global:"Engine",  kind:"object", label:"Moteur de corrélation",
   fns:["load","batch","generate","correlate","search","sortCards","plan","dtcInfo","ingest","reset","stats","cards"]},
  {file:"js/auth.js",    global:"Auth",    kind:"object", label:"Authentification",
   fns:["init","loginAdmin","loginTier","loginCode","auto","logout","tiers","requests","request","decide","revoke","verifyAdmin","verifyTier"]},
  {file:"js/bus.js",     global:"Bus",     kind:"object", label:"Bus de notifications",
   fns:["publish","poll","events"], soft:true},
  {file:"js/io.js",      global:"IO",      kind:"object", label:"Import / export / PDF",
   fns:["parse","importFile","exportJSON","exportCSV","cardText","planText","cardPDF","planPDF","template","pdf","download"]},
  {file:"js/sea.js",     global:"Sea",     kind:"object", label:"Fond marin animé",
   fns:["start","set","get","reset","random","exportPNG"], soft:true},
  {file:"js/selftest.js",global:"SelfTest",kind:"object", label:"Autocontrôle fonctionnel",
   fns:["run","last","fails"], soft:true},
  {file:"js/app.js",     global:"App",     kind:"object", label:"Interface applicative",
   fns:["boot","route","shell","login","bench","faultsView","careView","catalog","importView","adminView","diagView","bind"]}
];

function $(s){return document.querySelector(s);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function short(f){return String(f||"").split("/").slice(-2).join("/");}
function step(pct,txt){var f=$("#boot-fill"),s=$("#boot-step");if(f)f.style.width=Math.max(4,Math.min(100,pct))+"%";if(s)s.textContent=txt;}
function log(txt,cls){var l=$("#boot-log");if(!l)return;var d=document.createElement("div");d.className="bl "+(cls||"");d.textContent=txt;l.appendChild(d);l.scrollTop=l.scrollHeight;}

function rec(level,mod,msg,loc){
  var r={level:level,module:mod,message:msg,where:loc||"",at:new Date().toISOString()};
  REPORT.push(r);
  if(level==="fail")FAULTS.push(r);
  if(level==="warn")WARNINGS.push(r);
  return r;
}

var LAST_ERR=null;
window.addEventListener("error",function(e){
  if(e&&e.message){
    var loc=(e.filename?short(e.filename):"?")+":"+(e.lineno||0)+":"+(e.colno||0);
    LAST_ERR={message:e.message,where:loc};
    rec("fail","runtime",e.message,loc);
  }else if(e&&e.target&&e.target.tagName==="SCRIPT"){
    var src=e.target.src||"(inline)";
    LAST_ERR={message:"Script introuvable ou bloqué",where:short(src)};
    rec("fail","réseau","Script introuvable : "+short(src),short(src));
  }
},true);
window.addEventListener("unhandledrejection",function(e){
  var r=e.reason,msg=(r&&r.message)||String(r),st=(r&&r.stack)||"";
  var m=st.match(/([^\/\s(]+\.js):(\d+):(\d+)/);
  rec("fail","promesse",msg,m?short(m[1])+":"+m[2]+":"+m[3]:"");
});

function loadScript(src,timeout){
  return new Promise(function(resolve,reject){
    var s=document.createElement("script"),done=false;
    var timer=setTimeout(function(){if(done)return;done=true;reject(new Error("Délai dépassé ("+timeout+" ms)"));},timeout||15000);
    s.src=src+"?v="+Date.now();
    s.async=false;
    s.onload=function(){if(done)return;done=true;clearTimeout(timer);resolve();};
    s.onerror=function(){if(done)return;done=true;clearTimeout(timer);reject(new Error("Fichier introuvable ou bloqué (404 / CORS / réseau)"));};
    document.head.appendChild(s);
  });
}
function has(g){try{return (new Function("return typeof "+g))()!=="undefined";}catch(e){return false;}}
function get(g){try{return (new Function("return "+g))();}catch(e){return undefined;}}

function checkContract(m){
  if(!has(m.global)){
    rec("fail",m.label,"Variable globale « "+m.global+" » absente après chargement"+(LAST_ERR?" — "+LAST_ERR.message:""),
      LAST_ERR&&LAST_ERR.where?LAST_ERR.where:short(m.file));
    return false;
  }
  var obj=get(m.global),ok=true;
  if(m.kind==="object"&&(obj===null||typeof obj!=="object")){
    rec("fail",m.label,"« "+m.global+" » n'est pas un objet (typeof "+typeof obj+")",short(m.file));return false;
  }
  (m.keys||[]).forEach(function(k){
    if(obj[k]===undefined){rec("fail",m.label,"Clé manquante : "+m.global+"."+k,short(m.file));ok=false;}
  });
  (m.fns||[]).forEach(function(f){
    if(typeof obj[f]!=="function"){rec("fail",m.label,"Fonction manquante : "+m.global+"."+f+"()",short(m.file));ok=false;}
  });
  (m.extra||[]).forEach(function(g){
    if(!has(g)){rec("fail",m.label,"Global compagnon absent : "+g,short(m.file));ok=false;return;}
    var o=get(g),spec=(m.extraSpec||{})[g]||[];
    spec.forEach(function(f){if(typeof o[f]!=="function"){rec("fail",m.label,"Fonction manquante : "+g+"."+f+"()",short(m.file));ok=false;}});
  });
  if(ok)rec("ok",m.label,"Contrat valide · "+((m.fns||[]).length)+" fonction(s) · "+((m.keys||[]).length)+" clé(s)",short(m.file));
  return ok;
}

function correlate(){
  var C=get("CONFIG"),D=get("DATA"),E=get("Engine"),S=get("Store"),I=get("IO"),A=get("Auth");
  if(!C||!D){rec("fail","corrélation","CONFIG ou DATA indisponible — corrélation impossible","js/boot.js");return Promise.resolve();}

  var keys={},dup=[];
  Object.keys(C.K||{}).forEach(function(k){var v=C.K[k];if(keys[v])dup.push(v);keys[v]=1;});
  if(dup.length)rec("fail","corrélation","Clés de stockage en collision : "+dup.join(", "),"js/config.js");
  else rec("ok","corrélation",Object.keys(C.K||{}).length+" clés de stockage distinctes","config ↔ store");

  var regs={};D.BRANDS.forEach(function(b){regs[b.region]=1;});
  var empty=Object.keys(D.REGIONS||{}).filter(function(r){return !regs[r];});
  var unknown=Object.keys(regs).filter(function(r){return !D.REGIONS[r];});
  if(unknown.length)rec("fail","corrélation","Régions inconnues dans BRANDS : "+unknown.join(", "),"js/data.js");
  else rec("ok","corrélation",Object.keys(regs).length+" régions couvertes"+(empty.length?" (vides : "+empty.join(", ")+")":""),"data.REGIONS ↔ data.BRANDS");

  var bid={},mid={},badB=[],badM=[],noPow=[];
  D.BRANDS.forEach(function(b){bid[b.id]=1;});
  D.MODELS.forEach(function(m){mid[m.id]=1;if(!m.engines.length)noPow.push(m.id);});
  D.ENGINES.forEach(function(e){
    if(!bid[e.brand])badB.push(e.key);
    if(!mid[e.model])badM.push(e.key);
    if(!(e.hp>0)||!(e.kw>0))noPow.push(e.key);
  });
  if(badB.length)rec("fail","corrélation",badB.length+" motorisation(s) sans marque : "+badB.slice(0,3).join(", "),"js/data.js");
  if(badM.length)rec("fail","corrélation",badM.length+" motorisation(s) sans modèle : "+badM.slice(0,3).join(", "),"js/data.js");
  if(noPow.length)rec("warn","corrélation",noPow.length+" entrée(s) sans puissance réelle : "+noPow.slice(0,3).join(", "),"js/data.js");
  if(!badB.length&&!badM.length)rec("ok","corrélation",D.BRANDS.length+" marques · "+D.MODELS.length+" modèles · "+D.ENGINES.length+" motorisations reliées","data.BRANDS ↔ MODELS ↔ ENGINES");

  var om=D.ORGMAP||{},modes=D.MODES||{},badO=[],orphan=[];
  Object.keys(modes).forEach(function(o){if(!om[o])orphan.push(o);});
  (D.SEED||[]).forEach(function(s,i){(s.o||[]).forEach(function(o){if(!om[o])badO.push("SEED["+i+"]→"+o);});});
  Object.keys(om).forEach(function(o){if(!modes[o])rec("warn","corrélation","Organe sans mode de défaillance : "+o,"data.ORGANS ↔ data.MODES");});
  if(orphan.length)rec("fail","corrélation","Modes sans organe déclaré : "+orphan.join(", "),"js/data.js");
  if(badO.length)rec("fail","corrélation","Organes inconnus dans SEED : "+badO.slice(0,4).join(", "),"js/data.js");
  if(!orphan.length&&!badO.length)rec("ok","corrélation",Object.keys(om).length+" organes ↔ "+Object.keys(modes).length+" familles de modes","data.ORGMAP ↔ MODES ↔ SEED");

  var dtc=D.DTC||{},absent={},n=0;
  function chk(list){(list||[]).forEach(function(c){n++;if(!dtc[c])absent[c]=1;});}
  Object.keys(modes).forEach(function(o){modes[o].forEach(function(m){chk(m[2]);});});
  (D.SEED||[]).forEach(function(s){chk(s.d);});
  var ak=Object.keys(absent);
  if(ak.length)rec("warn","corrélation",ak.length+" DTC référencés absents du dictionnaire : "+ak.slice(0,6).join(", "),"data.MODES/SEED ↔ data.DTC");
  else rec("ok","corrélation",n+" références DTC toutes résolues ("+Object.keys(dtc).length+" codes)","data.MODES/SEED ↔ data.DTC");

  var badStruct=[];
  Object.keys(modes).forEach(function(o){modes[o].forEach(function(m,j){
    if(!Array.isArray(m)||m.length<6||typeof m[0]!=="string"||typeof m[1]!=="string"||!Array.isArray(m[2])||typeof m[3]!=="number")
      badStruct.push(o+"["+j+"]");});});
  if(badStruct.length)rec("fail","corrélation","Modes mal formés (6 champs requis) : "+badStruct.slice(0,4).join(", "),"js/data.js");
  else rec("ok","corrélation","Structure des modes de défaillance conforme","data.MODES");

  var badSeed=[];
  (D.SEED||[]).forEach(function(s,i){
    if(!s.t||!s.sy||!s.k||!s.s||!Array.isArray(s.p)||!s.p.length)badSeed.push(i);
    if(!C.KIND[s.k])badSeed.push(i+"(kind:"+s.k+")");
    if(!C.SEV[s.s])badSeed.push(i+"(sev:"+s.s+")");
  });
  if(badSeed.length)rec("fail","corrélation",badSeed.length+" fiche(s) SEED incomplète(s) : "+badSeed.slice(0,4).join(", "),"data.SEED ↔ config.KIND/SEV");
  else rec("ok","corrélation",(D.SEED||[]).length+" fiches documentées conformes (nature + sévérité + protocole)","data.SEED ↔ config");

  var ops=D.OPS||{},badOps=[];
  Object.keys(ops).forEach(function(k){var o=ops[k];if(!Array.isArray(o)||o.length<3||typeof o[0]!=="string")badOps.push(k);});
  if(badOps.length)rec("fail","corrélation","Opérations mal formées : "+badOps.join(", "),"js/data.js");
  else rec("ok","corrélation",Object.keys(ops).length+" opérations d'entretien prêtes","data.OPS ↔ engine.plan");

  var badRev=[];
  (D.REVISE||[]).forEach(function(r,i){if(!Array.isArray(r)||r.length<7||typeof r[1]!=="number"||typeof r[2]!=="number")badRev.push(i);});
  if(badRev.length)rec("fail","corrélation","Intervalles révisés mal formés : "+badRev.join(", "),"js/data.js");
  else rec("ok","corrélation",(D.REVISE||[]).length+" intervalles révisés documentés","data.REVISE ↔ engine.plan");

  if(E&&D.ENGINES.length){
    try{
      var g=E.generate(40,777000);
      var bad=g.filter(function(c){return !c.id||!c.title||!Array.isArray(c.proto)||!c.proto.length||!Array.isArray(c.organs)||!c.organs.length;});
      if(bad.length)rec("fail","corrélation",bad.length+"/40 fiches générées incomplètes","js/engine.js");
      else rec("ok","corrélation","Générateur conforme · "+g.length+"/40 fiches complètes","engine.generate ↔ data.MODES");
    }catch(e){rec("fail","corrélation","engine.generate a levé : "+e.message,"js/engine.js");}

    var ev=D.ENGINES.find(function(x){return x.fuel==="Électrique";});
    var th=D.ENGINES.find(function(x){return x.fuel==="Diesel";});
    var ess=D.ENGINES.find(function(x){return x.fuel==="Essence";});

    try{
      if(ev){
        var ce=E.correlate([ev]);
        if(!ce.length)rec("fail","corrélation","Aucune fiche corrélée à un véhicule électrique","engine.correlate");
        else{
          var leak=ce.filter(function(c){return (c.organs||[]).some(function(o){return ["inj","allu","depol","dist","turbo","meca"].indexOf(o)>=0;});});
          if(leak.length)rec("fail","corrélation",leak.length+" fiche(s) thermique(s) corrélée(s) à un véhicule électrique","engine.correlate ↔ engine.applies");
          else rec("ok","corrélation","Étanchéité énergétique EV · "+ce.length+" fiches corrélées, aucune fuite thermique","engine.correlate");
        }
      }
    }catch(e){rec("fail","corrélation","engine.correlate a levé : "+e.message,"js/engine.js");}

    try{
      if(th){
        var ct=E.correlate([th]);
        if(!ct.length)rec("fail","corrélation","Aucune fiche corrélée à un véhicule diesel","engine.correlate");
        else rec("ok","corrélation","Corrélation diesel · "+ct.length+" fiches","engine.correlate");
      }
      if(ess){
        var cs=E.correlate([ess]);
        if(!cs.length)rec("fail","corrélation","Aucune fiche corrélée à un véhicule essence","engine.correlate");
        else rec("ok","corrélation","Corrélation essence · "+cs.length+" fiches","engine.correlate");
      }
    }catch(e){rec("fail","corrélation","engine.correlate (thermique) a levé : "+e.message,"js/engine.js");}

    try{
      if(ev){
        var pe=E.plan(ev,{km:15000,sev:"normale",clim:"tempere"});
        var therm=pe.schedule.some(function(s){return s.ops.some(function(o){return o.code==="oil"||o.code==="spark"||o.code==="fuel";});});
        if(therm)rec("fail","corrélation","Plan EV contient des opérations thermiques","engine.plan");
        else rec("ok","corrélation","Plan EV sans vidange ni bougies · "+pe.schedule.length+" échéances · "+pe.total.toLocaleString("fr-FR")+" €","engine.plan ↔ data.OPS");
      }
    }catch(e){rec("fail","corrélation","engine.plan (EV) a levé : "+e.message,"js/engine.js");}

    try{
      if(th){
        var pt=E.plan(th,{km:15000,sev:"normale",clim:"tempere"});
        var last=pt.schedule[pt.schedule.length-1];
        if(!last||last.km<180000||pt.total<=0)rec("fail","corrélation","Plan thermique incomplet ("+pt.schedule.length+" échéances, dernier "+(last?last.km:0)+" km)","engine.plan");
        else rec("ok","corrélation","Plan thermique jusqu'à "+last.km.toLocaleString("fr-FR")+" km · "+pt.total.toLocaleString("fr-FR")+" € · "+pt.revs.length+" intervalle(s) révisé(s)","engine.plan ↔ data.REVISE");
      }
    }catch(e){rec("fail","corrélation","engine.plan (thermique) a levé : "+e.message,"js/engine.js");}

    try{
      var d=E.dtcInfo("P0016");
      if(!d.known)rec("warn","corrélation","P0016 absent du dictionnaire DTC","engine.dtcInfo ↔ data.DTC");
      else if(!d.related.length)rec("warn","corrélation","P0016 connu mais sans fiche liée","engine.dtcInfo ↔ index");
      else rec("ok","corrélation","P0016 résolu · "+d.related.length+" fiche(s) liée(s)","engine.dtcInfo ↔ data.DTC");
    }catch(e){rec("fail","corrélation","engine.dtcInfo a levé : "+e.message,"js/engine.js");}

    try{
      var st=E.stats();
      if(!st.total)rec("fail","corrélation","Base vide après chargement","engine.load");
      else rec("ok","corrélation",st.total.toLocaleString("fr-FR")+" fiches en base ("+st.seed+" documentées · "+st.rule+" transversales · "+st.gen+" générées · "+st.custom+" importées)","engine.load ↔ IDB");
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
      if(!(b instanceof Blob)||b.type!=="application/pdf"||b.size<400)rec("fail","corrélation","IO.pdf ne produit pas un PDF valide","js/io.js");
      else rec("ok","corrélation","Générateur PDF valide ("+b.size+" octets)","io.pdf");
    }catch(e){rec("fail","corrélation","IO.pdf a levé : "+e.message,"js/io.js");}
  }

  if(S){
    if(!S.ok)rec("warn","corrélation","localStorage indisponible — repli mémoire actif (données non persistées)","js/store.js");
    else rec("ok","corrélation","localStorage lecture/écriture vérifié","store ↔ config.K");
  }

  if(A&&C){
    return Promise.all([A.verifyAdmin(C.ADMIN_PASS),A.verifyAdmin("__faux__"),A.verifyTier(C.TIER_PASS),A.verifyTier("__faux__")])
      .then(function(r){
        if(r[0]&&!r[1]&&r[2]&&!r[3])rec("ok","corrélation","Politique admin/tier étanche (4 tests)","auth ↔ config");
        else rec("fail","corrélation","Politique de mots de passe non étanche : "+JSON.stringify(r),"js/auth.js");
      }).catch(function(e){rec("fail","corrélation","Auth a levé : "+e.message,"js/auth.js");});
  }
  return Promise.resolve();
}

function renderDiag(){
  var body=$("#diag-body");if(!body)return;
  var groups={};
  REPORT.forEach(function(r){(groups[r.module]=groups[r.module]||[]).push(r);});
  var html="";
  Object.keys(groups).forEach(function(g){
    var rows=groups[g],bad=rows.filter(function(r){return r.level==="fail";}).length,warn=rows.filter(function(r){return r.level==="warn";}).length;
    html+='<section class="dg"><header><b>'+esc(g)+'</b><span class="sp"></span>'+
      (bad?'<span class="pill off">'+bad+' défaut(s)</span>':warn?'<span class="pill" style="border-color:#7a5a12;background:#3a2a08;color:#ffb020">'+warn+' alerte(s)</span>':'<span class="pill on">conforme</span>')+'</header>';
    rows.forEach(function(r){
      html+='<div class="dr '+r.level+'"><span class="di">'+(r.level==="fail"?"✕":r.level==="warn"?"!":"✓")+'</span>'+
        '<div class="dc"><div class="dm">'+esc(r.message)+'</div>'+
        (r.where?'<code class="dw">'+esc(r.where)+'</code>':'')+'</div></div>';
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
  var force=$("#diag-force");
  if(force)force.hidden=!(FAULTS.length&&has("App")&&has("DATA")&&has("Engine"));
}
function reportText(){
  return CONFIG_TITLE()+" — rapport d'auto-vérification\n"+new Date().toLocaleString("fr-FR")+"\n"+
    "Défauts : "+FAULTS.length+" · Alertes : "+WARNINGS.length+"\n\n"+
    REPORT.map(function(r){return "["+r.level.toUpperCase()+"] "+r.module+" — "+r.message+(r.where?"  ("+r.where+")":"");}).join("\n");
}
function CONFIG_TITLE(){var C=get("CONFIG");return (C&&C.APP)||"TechKevin2026";}

function start(){
  var i=0,total=MODULES.length;
  function next(){
    if(i>=total)return finish();
    var m=MODULES[i++];
    step(6+(i/total)*68,"Chargement · "+m.label+" ("+i+"/"+total+")");
    LAST_ERR=null;
    loadScript(m.file,15000).then(function(){
      var ok=checkContract(m);
      log((ok?"✓ ":"✕ ")+m.file+(ok?"":" — voir rapport"),ok?"ok":"bad");
      next();
    }).catch(function(e){
      rec("fail",m.label,e.message,short(m.file));
      log("✕ "+m.file+" — "+e.message,"bad");
      next();
    });
  }
  next();
}

/* Chargement de la base AVANT la corrélation : l'index du moteur est alors construit. */
function finish(){
  step(80,"Chargement de la base…");
  var E=get("Engine");
  Promise.resolve().then(function(){
    if(E&&typeof E.load==="function"){
      return E.load().catch(function(e){
        rec("fail","corrélation","Engine.load a levé : "+e.message,"js/engine.js");
      });
    }
    rec("warn","corrélation","Engine.load indisponible — noyau mémoire seul","js/engine.js");
    return null;
  }).then(function(){
    step(92,"Corrélation inter-fichiers…");
    return correlate();
  }).catch(function(e){
    rec("fail","corrélation","Exception : "+e.message,"js/boot.js");
  }).then(function(){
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
    var Sea=get("Sea");if(Sea&&Sea.start)Sea.start();
    var App=get("App");
    window.__TK_REPORT=REPORT;
    window.__TK_FAULTS=FAULTS;
    window.__TK_DEGRADED=degraded;
    App.boot();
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
    var jobs=[];
    if("caches" in window)jobs.push(caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x);}));}));
    if(navigator.serviceWorker)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(x){x.unregister();});}));
    Promise.all(jobs).then(function(){location.reload();});
  };
  if(c)c.onclick=function(){
    var t=reportText();
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(function(){c.textContent="✓ Rapport copié";setTimeout(function(){c.textContent="📋 Copier le rapport";},2000);}).catch(function(){legacy(t);});
    }else legacy(t);
    function legacy(txt){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";
      document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}ta.remove();
      c.textContent="✓ Rapport copié";setTimeout(function(){c.textContent="📋 Copier le rapport";},2000);}
  };
  if(f)f.onclick=function(){launch(true);};
  step(4,"Chargement du noyau…");
  start();
});

window.TKBoot={report:function(){return REPORT;},faults:function(){return FAULTS;},warnings:function(){return WARNINGS;},
  text:reportText,show:showDiag,relaunch:function(){STARTED=false;launch(true);},degraded:function(){return DEGRADED;}};
})();
