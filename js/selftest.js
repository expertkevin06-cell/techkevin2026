"use strict";
var SelfTest=(function(){
  var LAST=[];
  function t(name,fn){
    return Promise.resolve().then(fn).then(function(v){
      if(v===true||v===undefined)return {name:name,ok:true,detail:""};
      if(v&&v.ok)return {name:name,ok:true,detail:v.detail||""};
      return {name:name,ok:false,detail:(v&&v.detail)||"échec"};
    }).catch(function(e){return {name:name,ok:false,detail:e.message};});
  }
  function eng(brand,modelPart,fuel){
    return DATA.ENGINES.find(function(e){
      return e.brand===brand&&(!modelPart||e.model.indexOf(modelPart)>=0)&&(!fuel||e.fuel===fuel);
    });
  }
  function leak(e,techKey){
    if(!e)return [];
    var cards=Engine.correlate([e],{brand:e.brand,model:e.model});
    return cards.filter(function(c){return Tech.info(c.title+" "+c.sym).keys.indexOf(techKey)>=0;});
  }
  function run(){
    LAST=[];
    var chain=Promise.resolve();
    function add(n,f){chain=chain.then(function(){return t(n,f);}).then(function(r){LAST.push(r);});}
    add("Modules chargés",function(){
      var need=["CONFIG","Store","IDB","Session","DATA","Tech","Engine","Fluids","Specs","Quick","Auth","Bus","IO","Sea","App"],m=[];
      need.forEach(function(g){try{if((new Function("return typeof "+g))()==="undefined")m.push(g);}catch(e){m.push(g);}});
      return m.length?{ok:false,detail:"absents : "+m.join(", ")}:{ok:true,detail:need.length+" modules"};});
    add("Stockage local",function(){return Store.ok||{ok:false,detail:"repli mémoire actif"};});
    add("IndexedDB round-trip",function(){return IDB.open().then(function(){
      var o={k:"st:"+Date.now(),v:1};
      return IDB.put("kv",o).then(function(){return IDB.get("kv",o.k);}).then(function(g){
        return IDB.del("kv",o.k).then(function(){return IDB.get("kv",o.k);}).then(function(a){
          return (g&&g.v===1&&!a)||{ok:false,detail:"round-trip échoué"};});});});});
    add("Référentiel technologique",function(){return Tech.REF.length>=40||{ok:false,detail:Tech.REF.length+" technologies"};});
    add("Audit d'attribution global",function(){
      var a=Engine.auditAttribution();
      return a.violationCount?{ok:false,detail:a.violationCount+" infraction(s) : "+a.violations[0].title}:{ok:true,detail:a.total+" fiches · "+a.cited+" propriétaires · "+a.fixed+" réattribuées"};});
    add("DSG jamais sur Peugeot 3008",function(){var l=leak(eng("peugeot","3008"),"dsg");
      return l.length?{ok:false,detail:l.length+" fiche(s) DSG : "+l[0].title}:{ok:true,detail:"étanche"};});
    add("PowerShift jamais sur Toyota",function(){var l=leak(eng("toyota"),"powershift");
      return l.length?{ok:false,detail:l[0].title}:{ok:true,detail:"étanche"};});
    add("Xtronic jamais sur BMW",function(){var l=leak(eng("bmw"),"xtronic");
      return l.length?{ok:false,detail:l[0].title}:{ok:true,detail:"étanche"};});
    add("EcoBoost jamais sur Renault",function(){var l=leak(eng("renault"),"ecoboost");
      return l.length?{ok:false,detail:l[0].title}:{ok:true,detail:"étanche"};});
    add("ICCU E-GMP jamais sur VW",function(){var l=leak(eng("volkswagen"),"egmp");
      return l.length?{ok:false,detail:l[0].title}:{ok:true,detail:"étanche"};});
    add("DSG présent chez Volkswagen",function(){
      var e=eng("volkswagen");if(!e)return {ok:false,detail:"aucun moteur VW"};
      var cards=Engine.correlate([e],{brand:e.brand,model:e.model});
      var hit=cards.filter(function(c){return Tech.info(c.title+" "+c.sym).keys.indexOf("dsg")>=0;});
      return hit.length>0||{ok:false,detail:"DSG absent chez son détenteur"};});
    add("Générateur étanche en attribution",function(){
      var g=Engine.generate(60,424242),bad=g.filter(function(c){
        var i=Tech.info(c.title+" "+c.sym);return Array.isArray(i.owners)&&i.owners.indexOf(c.brands[0])<0;});
      return bad.length?{ok:false,detail:bad.length+"/60 fiches étrangères : "+bad[0].title}:{ok:true,detail:"60/60 correctement attribuées"};});
    add("Specs : compression sur tout thermique",function(){
      var th=DATA.ENGINES.filter(function(e){return !e.ev;});
      var miss=th.filter(function(e){var s=Specs.resolve(e);return !s||!s.comp||!s.oil;});
      return miss.length?{ok:false,detail:miss.length+" thermiques sans specs : "+miss[0].brandName+" "+miss[0].label}:{ok:true,detail:th.length+" thermiques couverts"};});
    add("Specs : valeurs cohérentes",function(){
      var th=DATA.ENGINES.filter(function(e){return !e.ev;});
      var bad=th.filter(function(e){var s=Specs.resolve(e);
        return !s||!(s.comp.min<s.comp.theo)||!(s.oil.min2000>s.oil.idle)||!(s.comp.gap>0);});
      return bad.length?{ok:false,detail:bad.length+" specs incohérentes : "+bad[0].label}:{ok:true,detail:"mini < théorique · 2000 tr/min > ralenti"};});
    add("Specs : diesel au-dessus de l'essence",function(){
      var d=Specs.resolve(eng(null,null,"Diesel")),g=Specs.resolve(eng("toyota","","Essence"))||Specs.resolve(eng(null,null,"Essence"));
      return (d&&g&&d.comp.theo>g.comp.theo)||{ok:false,detail:"compression diesel non supérieure"};});
    add("Specs : EV sans compression",function(){
      var e=eng(null,null,"Électrique");if(!e)return {ok:false};
      var s=Specs.resolve(e);
      return (s&&s.comp===null&&s.oil===null&&!!s.reducer)||{ok:false,detail:"specs EV incohérentes"};});
    add("Méthodologies par organe",function(){
      var miss=DATA.ORGANS.map(function(o){return o[0];}).filter(function(k){return !Quick.has(k);});
      return miss.length?{ok:false,detail:"organes sans méthode : "+miss.slice(0,4).join(", ")}:{ok:true,detail:Quick.stats().organs+" organes couverts"};});
    add("Cas de pannes connues",function(){
      var cs=Quick.cases();
      var bad=cs.filter(function(c){return !(c.re instanceof RegExp)||!c.steps||c.steps.length<3||!c.tip||!c.trap;});
      return bad.length?{ok:false,detail:bad.length+" cas mal formé(s)"}:{ok:true,detail:cs.length+" cas avec signes confirmatifs et infirmatifs"};});
    add("Résolution d'un cas connu",function(){
      var m=Quick.resolve({title:"Courroie humide EB2 — dégradation et colmatage crépine",sym:"Bruit courroie à froid",organs:["dist"]});
      return (m&&m.id==="eb2-wetbelt")||{ok:false,detail:"cas courroie humide non résolu"};});
    add("Verdict de confirmation",function(){
      var a=Quick.verdict([1,1,0]),b=Quick.verdict([2,0,0]),c=Quick.verdict([1,2,0]),d=Quick.verdict([0,0,0]);
      return (a.label==="Panne confirmée"&&b.label==="Panne à écarter"&&c.label==="Signaux mixtes"&&d.label==="Contrôles à réaliser")
        ||{ok:false,detail:"verdict incohérent"};});
    add("Chaque fiche documentée a une méthode",function(){
      var miss=DATA.SEED.filter(function(s){return !Quick.resolve({title:s.t,sym:s.sy,organs:s.o});});
      return miss.length?{ok:false,detail:miss.length+" seed sans méthode : "+miss[0].t}:{ok:true,detail:DATA.SEED.length+" seeds couverts"};});
    add("Fluides : huile sur thermique",function(){
      var e=eng(null,null,"Diesel");if(!e)return {ok:false};
      var f=Fluids.spec(e);
      return (f.oil&&f.oil.visco&&f.oil.spec)||{ok:false,detail:"norme d'huile absente"};});
    add("Fluides : pas d'huile sur EV",function(){
      var e=eng(null,null,"Électrique");if(!e)return {ok:false};
      var f=Fluids.spec(e);
      return !f.oil||{ok:false,detail:"huile moteur sur véhicule électrique"};});
    add("Campagnes obligatoires présentes",function(){
      var e=eng(null,null,"Diesel");if(!e)return {ok:false};
      var f=Fluids.spec(e);
      return f.mandatory.length>0||{ok:false,detail:"aucune mise à jour obligatoire"};});
    add("Catalogue 5 régions",function(){var r={};DATA.BRANDS.forEach(function(b){r[b.region]=1;});
      return ["fr","eu","as","us","cn"].every(function(x){return r[x];})||{ok:false};});
    add("Motorisations & puissances",function(){return {ok:DATA.MODELS.length>=100&&DATA.ENGINES.length>=250,
      detail:DATA.MODELS.length+" modèles · "+DATA.ENGINES.length+" motorisations"};});
    add("Base DTC",function(){return Object.keys(DATA.DTC).length>=90||{ok:false,detail:Object.keys(DATA.DTC).length+" codes"};});
    add("Fiches chargées",function(){return Engine.stats().total>=300||{ok:false,detail:Engine.stats().total+" fiches"};});
    add("Corrélation EV sans thermique",function(){
      var e=eng(null,null,"Électrique");if(!e)return {ok:false};
      var c=Engine.correlate([e],{brand:e.brand,model:e.model});
      var bad=c.filter(function(x){return (x.organs||[]).some(function(o){return ["inj","allu","depol","dist","turbo","meca"].indexOf(o)>=0;});});
      return bad.length?{ok:false,detail:bad.length+" fuites"}:{ok:true,detail:c.length+" fiches EV étanches"};});
    add("Recherche sans accents",function(){return Engine.search(Engine.cards(),"chaine distribution").length>0||{ok:false};});
    add("Recherche DTC / année / puissance",function(){
      var a=Engine.search(Engine.cards(),"P0016").length>0;
      var b=Engine.search(Engine.cards(),"2021").length>0;
      return (a&&b)||{ok:false,detail:"filtres structurés inopérants"};});
    add("DTC → fiches liées",function(){var d=Engine.dtcInfo("P0016");return (d.known&&d.related.length>0)||{ok:false};});
    add("Plan 200 000 km diesel",function(){
      var e=eng(null,null,"Diesel");var p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});
      var last=p.schedule[p.schedule.length-1];
      return (p.schedule.length>=8&&last.km>=180000&&p.total>0)||{ok:false,detail:p.schedule.length+" échéances"};});
    add("Plan EV sans vidange",function(){
      var e=eng(null,null,"Électrique");var p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});
      return !p.schedule.some(function(s){return s.ops.some(function(o){return o.code==="oil"||o.code==="spark";});})||{ok:false};});
    add("Intervalles révisés attribués",function(){
      var e=eng("peugeot","208","Essence");if(!e)return {ok:false};
      var p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});
      var ford=p.revs.some(function(r){return /ecoblue|ecoboost|powershift/i.test(r[0]);});
      return !ford||{ok:false,detail:"intervalle Ford sur Peugeot"};});
    add("Protocoles de remise en état",function(){return !!Engine.cards().find(function(x){return (x.proto||[]).length>=4;})||{ok:false};});
    add("Import CSV",function(){var p=IO.parse('brand,model,engine,energy,power\nRenault,Clio V,1.0 TCe,Essence,90');
      return (p.data&&p.data.length===1)||{ok:false};});
    add("Export PDF",function(){var b=IO.pdf("Test",[{h:"S",lines:["ligne"]}]);
      return (b instanceof Blob&&b.type==="application/pdf"&&b.size>400)||{ok:false};});
    add("Mot de passe admin",function(){return Auth.verifyAdmin(CONFIG.ADMIN_PASS).then(function(a){
      return Auth.verifyAdmin("__faux__").then(function(b){return (a&&!b)||{ok:false};});});});
    add("Mot de passe tiers",function(){return Auth.verifyTier(CONFIG.TIER_PASS).then(function(a){
      return Auth.verifyTier("__faux__").then(function(b){return (a&&!b)||{ok:false};});});});
    add("Fond animé dimensionné",function(){var c=document.getElementById("sea");
      return (c&&c.width>0&&c.height>0)||{ok:false};});
    add("Panneaux techniques montés",function(){
      return !!document.getElementById("tk-attr")||{ok:false,detail:"panneau attribution absent"};});
    add("Interface montée",function(){return !!document.querySelector("#app .top")||{ok:false};});
    return chain.then(function(){return LAST;});
  }
  return {run:run,last:function(){return LAST;},fails:function(){return LAST.filter(function(x){return !x.ok;});}};
})();
