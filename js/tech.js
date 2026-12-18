"use strict";
/* ══════════════════════════════════════════════════════════════════════
   RÉFÉRENTIEL DE PROPRIÉTÉ TECHNOLOGIQUE + AUTO-VÉRIFICATION D'ATTRIBUTION
   Une panne ne peut être attribuée qu'aux marques qui possèdent réellement
   l'organe, la famille moteur, la boîte ou la plateforme cités.
   ══════════════════════════════════════════════════════════════════════ */
var Tech=(function(){
var norm=DATA.norm,slug=DATA.slug,ENGINES=DATA.ENGINES,BRANDS=DATA.BRANDS;
var BRAND_IDS={};BRANDS.forEach(function(b){BRAND_IDS[b.id]=b.name;});
function ids(list){return list.filter(function(x){return BRAND_IDS[x];});}

/* technologies propriétaires : marques détentrices, énergies, organe imposé */
var REF=[
 {k:"dsg",n:"DSG / S-tronic (DQ200-DQ500)",b:["volkswagen","audi","skoda","seat","cupra"],o:"bva",re:/\bdsg\b|dq ?(200|250|381|500)|s[ -]?tronic/},
 {k:"powershift",n:"PowerShift DPS6",b:["ford"],o:"bva",re:/powershift|\bdps6\b/},
 {k:"xtronic",n:"CVT Xtronic / JATCO NS-3",b:["nissan","mitsubishi"],o:"bva",re:/xtronic|jatco|ns[ -]?3/},
 {k:"eat",n:"EAT6 / EAT8 (Aisin)",b:["peugeot","citroen","ds","opel"],o:"bva",re:/\beat ?[68]\b/},
 {k:"edc",n:"EDC / DC4",b:["renault","dacia","alpine","nissan"],o:"bva",re:/\bedc\b|\bdc4\b/},
 {k:"ecvt",n:"e-CVT (train planétaire)",b:["toyota","lexus"],o:"bva",re:/e[ -]?cvt/},
 {k:"zf8",n:"ZF 8HP",b:["bmw","jaguar","land-rover","alfa-romeo","jeep"],o:"bva",re:/zf ?8hp|8hp ?(45|50|70)/},
 {k:"eb2",n:"EB2 PureTech — courroie humide",b:["peugeot","citroen","ds","opel","fiat","alfa-romeo","jeep"],o:"dist",f:["Essence","Hybride"],re:/courroie humide|wet ?belt|\beb2\w*/},
 {k:"dv5",n:"DV5 BlueHDi — chaîne 7 mm",b:["peugeot","citroen","ds","opel"],o:"dist",f:["Diesel"],re:/\bdv5\w*|bluehdi/},
 {k:"dw10",n:"DW10 BlueHDi 2.0",b:["peugeot","citroen","ds","opel"],o:"meca",f:["Diesel"],re:/\bdw10\w*/},
 {k:"ep6",n:"EP6 Prince / THP",b:["peugeot","citroen","ds","mini","bmw"],o:"dist",f:["Essence"],re:/\bep6\w*|\bprince\b|\bthp\b/},
 {k:"h5ft",n:"H5Ft 1.2 TCe",b:["renault","dacia","nissan"],o:"meca",f:["Essence"],re:/h5ft/},
 {k:"h5ht",n:"H5Ht / M282 1.3 TCe",b:["renault","dacia","alpine","nissan","mercedes"],o:"dist",f:["Essence","Hybride"],re:/h5ht|\bm282\b/},
 {k:"k9k",n:"K9K 1.5 dCi",b:["renault","dacia","nissan","mercedes","suzuki"],o:"inj",f:["Diesel"],re:/\bk9k\b/},
 {k:"m9r",n:"M9R 2.0 dCi",b:["renault","opel","nissan","fiat"],o:"meca",f:["Diesel"],re:/\bm9r\b/},
 {k:"hr12",n:"HR12 1.2 E-Tech",b:["renault","dacia","alpine","nissan"],o:"meca",re:/\bhr1[23]\b/},
 {k:"b47",n:"BMW B47 (chaîne côté boîte)",b:["bmw","mini"],o:"dist",f:["Diesel"],re:/\bb47\b/},
 {k:"b38",n:"BMW B38/B48/B58",b:["bmw","mini"],o:"meca",re:/\bb(38|48|58)\b/},
 {k:"n47",n:"BMW N47",b:["bmw","mini"],o:"dist",f:["Diesel"],re:/\bn47\b/},
 {k:"om654",n:"Mercedes OM654/OM651",b:["mercedes"],o:"depol",f:["Diesel"],re:/\bom65[14]\w*/},
 {k:"m254",n:"Mercedes M254/M264",b:["mercedes"],o:"meca",re:/\bm2(54|64)\b/},
 {k:"m139",n:"Mercedes-AMG M139",b:["mercedes"],o:"meca",f:["Essence"],re:/\bm139\b/},
 {k:"ea888",n:"VAG EA888 / EA288",b:["volkswagen","audi","skoda","seat","cupra"],o:"meca",re:/\bea ?(888|288|897)\b/},
 {k:"ecoboost",n:"Ford EcoBoost",b:["ford"],o:"dist",f:["Essence","Hybride"],re:/ecoboost/},
 {k:"ecoblue",n:"Ford EcoBlue Panther",b:["ford"],o:"dist",f:["Diesel"],re:/ecoblue|\bpanther\b/},
 {k:"skyactiv",n:"Mazda Skyactiv",b:["mazda"],o:"meca",re:/skyactiv/},
 {k:"boxer",n:"Subaru Boxer / e-Boxer",b:["subaru","toyota"],o:"meca",re:/e[ -]?boxer|\bfb2[05]\b|\bfa24\b/},
 {k:"vtec",n:"Honda VTEC / e:HEV i-MMD",b:["honda"],o:"meca",re:/vtec|e:hev|i[ -]?mmd|\bl15\w*|\bk20c\w*|\blfb\b|\bleb\b/},
 {k:"etnga",n:"e-TNGA",b:["toyota","lexus","subaru"],o:"train",f:["Électrique"],re:/e[ -]?tnga/},
 {k:"egmp",n:"E-GMP / ICCU",b:["hyundai","kia","genesis"],o:"charge",f:["Électrique"],re:/e[ -]?gmp|\biccu\b/},
 {k:"theta",n:"Theta II / G4FJ",b:["hyundai","kia"],o:"meca",f:["Essence","Hybride"],re:/\btheta\b|g4(fj|kh|kj)/},
 {k:"smartstream",n:"Smartstream T-GDi",b:["hyundai","kia","genesis"],o:"meca",re:/smartstream|g3l[ac]|g4l[ef]|g4f[pt]|g4kr|g4lf/},
 {k:"meb",n:"MEB / APP310-APP550",b:["volkswagen","audi","skoda","cupra","ford"],o:"bhv",f:["Électrique"],re:/\bmeb\b|app ?(310|550)|\bicas\b|\bicu\b/},
 {k:"ppe",n:"PPE 800 V",b:["audi","porsche"],o:"charge",f:["Électrique"],re:/\bppe\b/},
 {k:"j1",n:"J1 800 V (e-tron GT / Taycan)",b:["audi","porsche"],o:"charge",f:["Électrique"],re:/\bj1\b|e[ -]?tron gt|taycan/},
 {k:"stla",n:"STLA Medium / Large",b:["peugeot","citroen","ds","opel","fiat","alfa-romeo","jeep"],o:"charge",f:["Électrique","Hybride"],re:/\bstla\b/},
 {k:"ingenium",n:"JLR Ingenium",b:["jaguar","land-rover"],o:"dist",re:/ingenium|\baj133\b/},
 {k:"multijet",n:"Fiat MultiJet / T-Jet",b:["fiat","alfa-romeo","jeep","opel"],o:"inj",re:/multijet|t[ -]?jet|firefly|\bf1c\b|\bjtdm?\b/},
 {k:"lt2",n:"GM LT2 / Ultium",b:["chevrolet"],o:"meca",re:/\blt2\b|ultium|\bbev[23]\b/},
 {k:"autopilot",n:"Tesla Autopilot / FSD / MCU",b:["tesla"],o:"adas",f:["Électrique"],re:/autopilot|\bfsd\b|\bmcu[12]?\b|plaid/},
 {k:"blade",n:"BYD Blade / CTB / DM-i",b:["byd"],o:"bhv",re:/\bblade\b|\bctb\b|dm[ -]?i/},
 {k:"msp",n:"MG MSP / iSMART",b:["mg"],o:"ota",re:/\bmsp\b|ismart/},
 {k:"cameleon",n:"Renault Caméléon 22 kW",b:["renault"],o:"charge",f:["Électrique"],re:/cam[ée]l[ée]on/},
 {k:"spa",n:"Volvo SPA2 / CMA",b:["volvo","polestar","lynk-co","zeekr"],o:"bhv",re:/\bspa2\b|\bcma\b/},
 {k:"leap",n:"Leapmotor LEAP 3",b:["leapmotor"],o:"bhv",re:/leap ?3/},
 {k:"nt2",n:"NIO NT2",b:["nio"],o:"bhv",re:/\bnt2\b/},
 {k:"chery",n:"Chery E0X / SQRF4J16",b:["omod
a","jaecoo"],o:"meca",re:/\be0x\b|sqrf4j16/},
 {k:"xiaomi",n:"Xiaomi V6 / V8s",b:["xiaomi"],o:"bhv",f:["Électrique"],re:/\bv8s\b|\bv6s\b/},
 {k:"erei",n:"Seres DE-i EREV",b:["seres"],o:"bhv",re:/de[ -]?i\b/}
];
REF.forEach(function(t){t.b=ids(t.b);});
var BYKEY={};REF.forEach(function(t){BYKEY[t.k]=t;});

/* index de propriété dérivé du catalogue réel : codes moteur et libellés distinctifs */
var STOP={electrique:1,electrique:1,hybride:1,hybrid:1,turbo:1,turbo:1,kwh:1,dual:1,long:1,range:1,standard:1,
 performance:1,pro:1,max:1,gt:1,gti:1,gtx:1,gte:1,rs:1,quattro:1,awd:1,rwd:1,electric:1,essence:1,diesel:1,
 gpl:1,phev:1,mhev:1,hev:1,bev:1,erev:1,base:1,plus:1,grand:1,grande:1,new:1,city:1,cross:1,sport:1,
 touring:1,limited:1,premium:1,urban:1,active:1,allure:1,style:1,line:1,pack:1,edition:1,first:1,launch:1};
var CODE_OWN={},LABEL_OWN={};
ENGINES.forEach(function(e){
  var c=norm(e.code).replace(/ /g,"");
  if(c.length>=2){(CODE_OWN[c]=CODE_OWN[c]||{})[e.brand]=1;}
  norm(e.label).split(/\s+/).forEach(function(w){
    if(w.length<4||STOP[w]||/^[0-9]+$/.test(w))return;
    (LABEL_OWN[w]=LABEL_OWN[w]||{})[e.brand]=1;
  });
});
function keysOf(map){return Object.keys(map||{});}
function inter(sets){
  var live=sets.filter(function(s){return s&&s.length;});
  if(!live.length)return null;
  var out=live[0].slice();
  for(var i=1;i<live.length;i++)out=out.filter(function(x){return live[i].indexOf(x)>=0;});
  return out;
}

var MEMO={};
function info(text){
  var key=text||"";
  if(MEMO[key])return MEMO[key];
  var t=norm(key),techs=[],techOwners=[],fuels=[],organs=[],notes=[];
  REF.forEach(function(r){
    if(!r.re.test(t))return;
    techs.push(r.k);notes.push(r.n);
    techOwners.push(r.b);
    if(r.f)fuels.push(r.f);
    if(r.o)organs.push(r.o);
  });
  var codeOwners=[],toks=t.split(/\s+/).filter(Boolean);
  Object.keys(CODE_OWN).forEach(function(c){
    var hit=c.length>=4?(t.replace(/ /g,"").indexOf(c)>=0):toks.indexOf(c)>=0;
    if(hit)codeOwners.push(keysOf(CODE_OWN[c]));
  });
  var labelOwners=[];
  toks.forEach(function(w){if(LABEL_OWN[w])labelOwners.push(keysOf(LABEL_OWN[w]));});
  var owners=inter([inter(techOwners),inter(codeOwners),inter(labelOwners)]);
  var fuelSet=fuels.length?inter(fuels):null;
  var res={keys:techs,notes:notes,owners:owners,fuels:fuelSet,organs:organs.length?organs:null,
    codes:codeOwners.length,labels:labelOwners.length};
  MEMO[key]=res;return res;
}
function cardText(c){return [c.title,c.sym,(c.proto||[]).join(" "),c.parts].join(" ");}
function analyze(c){return info(cardText(c));}

/* verdict rapide pour la corrélation : la fiche porte ses propriétaires résolus */
function allows(c,e){
  if(c.blocked)return false;
  if(c.owners&&c.owners.length&&c.owners.indexOf(e.brand)<0)return false;
  if(c.ownerFuels&&c.ownerFuels.length&&c.ownerFuels.indexOf(e.fuel)<0)return false;
  return true;
}
function modeAllowed(text,e){
  var i=info(text);
  if(i.owners&&i.owners.indexOf(e.brand)<0)return false;
  if(i.fuels&&i.fuels.indexOf(e.fuel)<0)return false;
  return true;
}

/* sanitisation : restreint la fiche à ses propriétaires réels, ou la déclare non attribuable */
function sanitize(c){
  var i=analyze(c),before={brands:(c.brands||[]).slice(),fuels:(c.fuels||[]).slice(),blocked:!!c.blocked},changed=false,why=[];
  c.tech=i.keys;c.techNotes=i.notes;c.owners=i.owners;c.ownerFuels=i.fuels;
  if(i.owners){
    var declared=c.brands||[];
    var next=declared.length?declared.filter(function(b){return i.owners.indexOf(b)>=0;}):i.owners.slice();
    if(!next.length){
      if(!c.blocked){c.blocked=true;changed=true;}
      why.push("Aucune marque commune entre l'attribution déclarée et les détenteurs réels ("+i.owners.map(nameOf).join(", ")+")");
      c.blockReason=why.join(" · ");
    }else{
      if(next.length!==declared.length||next.some(function(b,k){return declared[k]!==b;})){
        c.brands=next;changed=true;
        if(declared.length)why.push("Marques étrangères retirées : "+declared.filter(function(b){return next.indexOf(b)<0;}).map(nameOf).join(", "));
        else why.push("Restriction aux détenteurs : "+next.map(nameOf).join(", "));
      }
      if(c.blocked){c.blocked=false;changed=true;}
    }
  }
  if(i.fuels){
    var f=(c.fuels||[]).filter(function(x){return i.fuels.indexOf(x)>=0;});
    if(c.fuels&&c.fuels.length&&f.length!==c.fuels.length){c.fuels=f;changed=true;why.push("Énergies incompatibles retirées");}
    if(c.fuel&&i.fuels.indexOf(c.fuel)<0){c.blocked=true;changed=true;why.push("Énergie "+c.fuel+" incompatible avec la technologie");}
  }
  if(changed)c.fixNote=why.join(" · ");
  return {changed:changed,why:why,before:before,info:i};
}
function nameOf(id){return BRAND_IDS[id]||id;}

/* audit de toute la base : infractions d'attribution, technologies citées, fiches bloquées */
function audit(cards){
  var res={total:cards.length,cited:0,violations:[],blocked:[],fixed:0,byTech:{},byBrand:{}};
  cards.forEach(function(c){
    var i=analyze(c);
    if(i.keys.length){res.cited++;i.keys.forEach(function(k){res.byTech[k]=(res.byTech[k]||0)+1;});}
    if(c.fixNote)res.fixed++;
    if(c.blocked){res.blocked.push({id:c.id,title:c.title,reason:c.blockReason||c.fixNote||"non attribuable"});return;}
    if(!i.owners)return;
    var declared=c.brands||[];
    var foreign=declared.filter(function(b){return i.owners.indexOf(b)<0;});
    var unrestricted=!declared.length;
    if(foreign.length||unrestricted){
      res.violations.push({id:c.id,title:c.title,tech:i.notes.join(" · ")||i.keys.join(", "),
        declared:declared.map(nameOf),owners:i.owners.map(nameOf),
        kind:unrestricted?"non restreinte":"marque étrangère",
        foreign:foreign.map(nameOf)});
      foreign.forEach(function(b){res.byBrand[b]=(res.byBrand[b]||0)+1;});
    }
  });
  return res;
}
function report(a){
  var L=["TechKevin2026 — audit d'attribution des pannes",new Date().toLocaleString("fr-FR"),
    "Fiches analysées : "+a.total,"Fiches citant une technologie propriétaire : "+a.cited,
    "Infractions d'attribution : "+a.violations.length,"Fiches non attribuables : "+a.blocked.length,
    "Fiches réattribuées : "+a.fixed,""];
  if(a.violations.length){
    L.push("INFRACTIONS");
    a.violations.slice(0,120).forEach(function(v){
      L.push("• "+v.title+"  ["+v.kind+"]");
      L.push("   technologie : "+v.tech);
      L.push("   déclaré : "+(v.declared.join(", ")||"toutes marques")+"  →  détenteurs réels : "+v.owners.join(", "));
      if(v.foreign.length)L.push("   marques étrangères : "+v.foreign.join(", "));
    });
    L.push("");
  }
  if(a.blocked.length){
    L.push("FICHES NON ATTRIBUTABLES");
    a.blocked.slice(0,60).forEach(function(b){L.push("• "+b.title+" — "+b.reason);});
  }
  return L.join("\n");
}

/* ═══════════ panneau d'attribution permanent + actions en masse ═══════════ */
var state={tech:"",brand:"",sev:"",auto:true,hide:true,last:null,undo:null,busy:false};
var attached=false;
function panelHTML(){
  var a=state.last||audit(Engine.cards());
  var techOpts=REF.slice().sort(function(x,y){return x.n.localeCompare(y.n);}).map(function(t){
    return '<option value="'+t.k+'" '+(state.tech===t.k?"selected":"")+'>'+t.n+'</option>';}).join("");
  var brandOpts=BRANDS.slice().sort(function(x,y){return x.name.localeCompare(y.name);}).map(function(b){
    return '<option value="'+b.id+'" '+(state.brand===b.id?"selected":"")+'>'+b.name+'</option>';}).join("");
  var rows=a.violations.filter(function(v){
    if(state.brand&&v.foreign.indexOf(BRAND_IDS[state.brand])<0&&v.declared.indexOf(BRAND_IDS[state.brand])<0)return false;
    if(state.tech&&v.tech.toLowerCase().indexOf(BYKEY[state.tech].n.toLowerCase().slice(0,6))<0)return false;
    return true;
  }).slice(0,12);
  var top=Object.keys(a.byTech).sort(function(x,y){return a.byTech[y]-a.byTech[x];}).slice(0,8)
    .map(function(k){return '<span class="tag c">'+(BYKEY[k]?BYKEY[k].n:k)+' · '+a.byTech[k]+'</span>';}).join("");
  return '<div class="card" id="tk-attr"><div class="row"><h2>🧬 Attribution des technologies</h2><div class="sp"></div>'+
    '<span class="pill '+(a.violations.length?"off":"on")+'">'+(a.violations.length?a.violations.length+" infraction(s)":"attribution conforme")+'</span>'+
    '<span class="pill">'+nf(a.cited)+' fiches propriétaires</span></div>'+
    '<p class="mut">Chaque panne est confrontée aux détenteurs réels de la technologie, du code moteur et du libellé de motorisation. Une boîte DSG ne peut pas être attribuée à Peugeot, un PowerShift à Toyota, un ICCU E-GMP à Volkswagen.</p>'+
    '<div class="grid g3" style="margin-top:.7rem">'+
    '<div class="card stat" style="margin:0"><b>'+nf(a.total)+'</b><span>Fiches analysées</span></div>'+
    '<div class="card stat warn" style="margin:0"><b>'+nf(a.violations.length)+'</b><span>Infractions</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+nf(a.fixed)+'</b><span>Réattribuées</span></div></div>'+
    (top?'<div class="row" style="margin-top:.5rem">'+top+'</div>':'')+
    '<div class="grid g3" style="margin-top:.7rem">'+
    '<div><label>Technologie</label><select data-tk="tech"><option value="">Toutes technologies</option>'+techOpts+'</select></div>'+
    '<div><label>Marque étrangère</label><select data-tk="brand"><option value="">Toutes marques</option>'+brandOpts+'</select></div>'+
    '<div><label>Sévérité minimale</label><select data-tk="sev"><option value="">Toutes</option>'+
    Object.keys(CONFIG.SEV).map(function(k){return '<option value="'+k+'" '+(state.sev===k?"selected":"")+'>'+CONFIG.SEV[k].n+'</option>';}).join("")+'</select></div></div>'+
    '<div class="row" style="margin-top:.6rem">'+
    '<label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0"><input type="checkbox" data-tk="auto" '+(state.auto?"checked":"")+'> Sanitiser à la génération et à l\'import</label>'+
    '<label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0"><input type="checkbox" data-tk="hide" '+(state.hide?"checked":"")+'> Masquer les fiches non attribuables</label>'+
    '<div class="sp"></div>'+
    '<button class="btn sm ghost" data-tk="scan">🔍 Scanner</button>'+
    (Session.admin()?'<button class="btn sm warn" data-tk="fix" '+(a.violations.length||a.blocked.length?"":"disabled")+'>🛠 Corriger massivement</button>':'')+
    (state.undo?'<button class="btn sm" data-tk="undo">↩ Annuler la correction</button>':'')+
    '<button class="btn sm ghost" data-tk="report">📋 Rapport</button>'+
    '<button class="btn sm ghost" data-tk="reset">↺ Lever les restrictions</button></div>'+
    (rows.length?'<div class="scroll" style="margin-top:.7rem;max-height:34vh"><table><thead><tr><th>Fiche</th><th>Technologie</th><th>Déclaré</th><th>Détenteurs réels</th></tr></thead><tbody>'+
      rows.map(function(v){return '<tr><td>'+v.title+'<div class="tiny">'+v.kind+'</div></td><td class="mut">'+v.tech+'</td>'+
      '<td class="mut">'+(v.declared.join(", ")||"toutes marques")+'</td><td style="color:var(--teal)">'+v.owners.join(", ")+'</td></tr>';}).join("")+
      '</tbody></table></div>'
      :'<p class="mut" style="margin-top:.6rem">Aucune infraction sur ce filtre. '+nf(a.blocked.length)+' fiche(s) non attribuable(s)'+(state.hide?" masquées de la corrélation":"")+'.</p>')+
    '</div>';
}
function nf(n){return Number(n||0).toLocaleString("fr-FR");}
function mount(){
  var main=document.querySelector("main");if(!main)return;
  if(document.getElementById("tk-attr"))return;
  var wrap=document.createElement("div");
  wrap.innerHTML=panelHTML();
  main.appendChild(wrap.firstChild);
}
function refresh(){
  var el=document.getElementById("tk-attr");if(!el)return;
  var wrap=document.createElement("div");wrap.innerHTML=panelHTML();
  el.parentNode.replaceChild(wrap.firstChild,el);
}
function scan(){state.last=audit(Engine.cards());refresh();return state.last;}
function fix(){
  if(!Session.admin())return;
  var cards=Engine.cards(),snap=[],n=0;
  cards.forEach(function(c){
    var before={brands:(c.brands||[]).slice(),fuels:(c.fuels||[]).slice(),blocked:!!c.blocked,fixNote:c.fixNote,blockReason:c.blockReason};
    var r=sanitize(c);
    if(r.changed){snap.push({id:c.id,before:before});n++;}
  });
  state.undo=snap.length?snap:null;
  Engine.reindex();
  state.last=audit(cards);
  refresh();
  if(window.App&&App.invalidate){App.invalidate();App.repaint();}
  toastTech(n?("🛠 "+n+" fiche(s) réattribuée(s) — annulable"):"Aucune correction nécessaire",n?"ok":"warn");
  if(n)Engine.persistFixes(cards.filter(function(c){return c.fixNote;}));
}
function undo(){
  if(!state.undo)return;
  var map={};Engine.cards().forEach(function(c){map[c.id]=c;});
  state.undo.forEach(function(s){
    var c=map[s.id];if(!c)return;
    c.brands=s.before.brands;c.fuels=s.before.fuels;c.blocked=s.before.blocked;
    c.fixNote=s.before.fixNote;c.blockReason=s.before.blockReason;
  });
  var n=state.undo.length;state.undo=null;
  Engine.reindex();state.last=audit(Engine.cards());refresh();
  if(window.App&&App.invalidate){App.invalidate();App.repaint();}
  toastTech("↩ "+n+" fiche(s) restaurée(s)","ok");
}
function resetRestrictions(){
  if(!Session.admin())return;
  var n=0;
  Engine.cards().forEach(function(c){
    if(c.fixNote||c.blocked){c.blocked=false;c.fixNote="";c.blockReason="";n++;}
  });
  state.undo=null;Engine.reindex();state.last=audit(Engine.cards());refresh();
  if(window.App&&App.invalidate){App.invalidate();App.repaint();}
  toastTech(n?("↺ Restrictions levées sur "+n+" fiche(s)"):"Aucune restriction à lever",n?"warn":"ok");
}
function toastTech(msg,kind){
  var host=document.getElementById("toasts");if(!host)return;
  var t=document.createElement("div");t.className="toast"+(kind?" "+kind:"");t.textContent=msg;host.appendChild(t);
  setTimeout(function(){t.style.opacity="0";setTimeout(function(){t.remove();},300);},4200);
}
function copyText(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).then(function(){return true;}).catch(function(){return legacy();});
  return Promise.resolve(legacy());
  function legacy(){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";
    document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand("copy");}catch(e){}ta.remove();return ok;}
}
function drawerBlock(c){
  var i=analyze(c),e=(window.App&&App.engines)?App.engines()[0]:null;
  if(!i.keys.length&&!i.codes&&!i.labels)return "";
  var ok=!e||allows(c,e);
  return '<div class="card" style="margin:.7rem 0;border-color:'+(ok?"#12e3b2":"var(--red)")+'">'+
    '<h3>🧬 Attribution technologique</h3>'+
    '<div class="row" style="margin-top:.4rem">'+(i.notes.length?i.notes.map(function(n){return '<span class="tag c">'+n+'</span>';}).join(""):'<span class="tag">Aucune technologie propriétaire citée</span>')+
    (i.codes?'<span class="tag a">Code moteur propriétaire</span>':'')+(i.labels?'<span class="tag a">Libellé motorisation propriétaire</span>':'')+'</div>'+
    (i.owners?'<p class="mut" style="margin-top:.4rem">Détenteurs réels : <b style="color:var(--teal)">'+i.owners.map(nameOf).join(" · ")+'</b></p>':'')+
    (i.fuels?'<p class="mut">Énergies admissibles : '+i.fuels.join(" · ")+'</p>':'')+
    (e?'<p class="mut" style="margin-top:.3rem">'+(ok?"✅ Compatible avec "+e.brandName+" "+e.modelName+" ("+e.fuel+")":"⛔ Incompatible avec "+e.brandName+" "+e.modelName)+'</p>':'')+
    (c.fixNote?'<p class="mut" style="margin-top:.3rem;color:var(--amber)">Réattribution : '+c.fixNote+'</p>':'')+
    (c.blocked?'<p class="mut" style="color:var(--red)">Fiche non attribuable : '+(c.blockReason||"")+'</p>':'')+
    '</div>';
}
function attach(){
  if(attached||!window.App)return;
  attached=true;
  var route=App.route.bind(App),repaint=App.repaint.bind(App),openCard=App.openCard.bind(App);
  App.route=function(){route();mount();};
  App.repaint=function(){repaint();mount();};
  App.openCard=function(id){
    openCard(id);
    var dw=document.getElementById("dw"),c=Engine.cards().find(function(x){return x.id===id;});
    if(dw&&c){
      var html=drawerBlock(c);
      if(html){var w=document.createElement("div");w.innerHTML=html;
        var anchor=dw.querySelector(".card");
        if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(w.firstChild,anchor);
        else dw.appendChild(w.firstChild);}
    }
  };
  document.addEventListener("change",function(e){
    var el=e.target.closest("[data-tk]");if(!el)return;
    var k=el.getAttribute("data-tk");
    if(k==="auto"||k==="hide"){state[k]=el.checked;if(k==="hide"&&window.App){App.invalidate();App.repaint();}else refresh();return;}
    state[k]=el.value;refresh();
  });
  document.addEventListener("click",function(e){
    var el=e.target.closest("[data-tk]");if(!el||el.tagName==="SELECT"||el.tagName==="INPUT")return;
    var k=el.getAttribute("data-tk");
    if(k==="scan"){var a=scan();toastTech(a.violations.length?("⚠ "+a.violations.length+" infraction(s) d'attribution"):"✅ Attribution conforme sur toute la base",a.violations.length?"warn":"ok");}
    else if(k==="fix")fix();
    else if(k==="undo")undo();
    else if(k==="reset")resetRestrictions();
    else if(k==="report")copyText(report(state.last||audit(Engine.cards()))).then(function(ok){toastTech(ok?"📋 Rapport d'attribution copié":"Copie indisponible",ok?"ok":"bad");});
  });
  state.last=audit(Engine.cards());
  mount();
}
return {REF:REF,analyze:analyze,info:info,allows:allows,modeAllowed:modeAllowed,sanitize:sanitize,
  audit:audit,report:report,attach:attach,mount:mount,scan:scan,nameOf:nameOf,
  autoSanitize:function(){return state.auto;},hideBlocked:function(){return state.hide;},
  drawerBlock:drawerBlock,state:state};
})();
