"use strict";
var SelfTest=(function(){
  var LAST=[];
  var G={CONFIG:function(){return CONFIG;},Store:function(){return Store;},IDB:function(){return IDB;},
    Session:function(){return Session;},DATA:function(){return DATA;},Engine:function(){return Engine;},
    Auth:function(){return Auth;},Bus:function(){return Bus;},IO:function(){return IO;},Sea:function(){return Sea;},App:function(){return App;}};
  function t(name,fn){
    return Promise.resolve().then(fn).then(function(v){
      if(v===true||v===undefined)return {name:name,ok:true,detail:""};
      if(v&&v.ok)return {name:name,ok:true,detail:v.detail||""};
      return {name:name,ok:false,detail:(v&&v.detail)||"échec"};
    }).catch(function(e){return {name:name,ok:false,detail:e.message};});
  }
  function run(){
    LAST=[];
    var chain=Promise.resolve();
    function add(name,fn){chain=chain.then(function(){return t(name,fn);}).then(function(r){LAST.push(r);});}
    add("Modules chargés",function(){var m=[];for(var k in G){try{G[k]();}catch(e){m.push(k);}}
      return m.length?{ok:false,detail:"absents : "+m.join(", ")}:{ok:true,detail:Object.keys(G).length+" modules"};});
    add("Stockage local",function(){return Store.ok||{ok:false,detail:"localStorage indisponible (mode mémoire)"};});
    add("IndexedDB round-trip",function(){return IDB.open().then(function(){
      var o={k:"st:"+Date.now(),v:1};
      return IDB.put("kv",o).then(function(){return IDB.get("kv",o.k);}).then(function(g){
        return IDB.del("kv",o.k).then(function(){return IDB.get("kv",o.k);}).then(function(a){
          return (g&&g.v===1&&!a)||{ok:false,detail:"round-trip échoué"};});});});});
    add("Catalogue marques",function(){return DATA.BRANDS.length>=30||{ok:false,detail:DATA.BRANDS.length+" marques"};});
    add("5 régions couvertes",function(){var r={};DATA.BRANDS.forEach(function(b){r[b.region]=1;});
      return ["fr","eu","as","us","cn"].every(function(x){return r[x];})||{ok:false,detail:Object.keys(r).join(",")};});
    add("Modèles & motorisations",function(){return {ok:DATA.MODELS.length>=100&&DATA.ENGINES.length>=250,
      detail:DATA.MODELS.length+" modèles · "+DATA.ENGINES.length+" motorisations"};});
    add("Puissances réelles (ch/kW)",function(){return !!DATA.ENGINES.find(function(x){return x.hp>0&&x.kw>0;})||{ok:false,detail:"aucune puissance"};});
    add("Base DTC",function(){return Object.keys(DATA.DTC).length>=90||{ok:false,detail:Object.keys(DATA.DTC).length+" codes"};});
    add("Fiches chargées",function(){return Engine.stats().total>=300||{ok:false,detail:Engine.stats().total+" fiches"};});
    add("Générateur lot 20 000",function(){var g=Engine.generate(50,900000);
      return (g.length>40&&g.every(function(c){return c.id&&c.title&&c.proto&&c.proto.length;}))||{ok:false,detail:g.length+" générées"};});
    add("Corrélation stricte EV",function(){var e=DATA.ENGINES.find(function(x){return x.fuel==="Électrique";});
      var c=Engine.correlate([e]);var bad=c.filter(function(x){return x.organs&&x.organs.some(function(o){return ["inj","allu","depol","dist"].indexOf(o)>=0;});});
      return bad.length===0||{ok:false,detail:bad.length+" fiches thermiques sur EV"};});
    add("Recherche sans accents",function(){return Engine.search(Engine.cards(),"chaine distribution").length>0||{ok:false,detail:"aucun résultat"};});
    add("DTC → fiches liées",function(){var d=Engine.dtcInfo("P0016");return (d.known&&d.related.length>0)||{ok:false,detail:"P0016 non résolu"};});
    add("Plan entretien 200 000 km",function(){var e=DATA.ENGINES.find(function(x){return x.fuel==="Diesel";});
      var p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});var last=p.schedule[p.schedule.length-1];
      return (p.schedule.length>=8&&last.km>=180000&&p.total>0)||{ok:false,detail:p.schedule.length+" échéances"};});
    add("Plan EV sans vidange",function(){var e=DATA.ENGINES.find(function(x){return x.fuel==="Électrique";});
      var p=Engine.plan(e,{km:15000,sev:"normale",clim:"tempere"});
      var bad=p.schedule.some(function(s){return s.ops.some(function(o){return o.code==="oil"||o.code==="spark";});});
      return !bad||{ok:false,detail:"opérations thermiques sur EV"};});
    add("Protocole remise en état",function(){return !!Engine.cards().find(function(x){return (x.proto||[]).length>=4;})||{ok:false,detail:"protocoles absents"};});
    add("Import multi-format",function(){var p=IO.parse('brand,model,engine,energy,power\nRenault,Clio V,1.0 TCe,Essence,90');
      return (p.data&&p.data.length===1)||{ok:false,detail:"CSV non parsé"};});
    add("Export PDF",function(){var b=IO.pdf("Test",[{h:"S",lines:["ligne"]}]);
      return (b instanceof Blob&&b.type==="application/pdf"&&b.size>400)||{ok:false,detail:"PDF invalide"};});
    add("Mot de passe admin",function(){return Auth.verifyAdmin(CONFIG.ADMIN_PASS).then(function(a){
      return Auth.verifyAdmin("x").then(function(b){return (a&&!b)||{ok:false};});});});
    add("Mot de passe tiers",function(){return Auth.verifyTier(CONFIG.TIER_PASS).then(function(a){
      return Auth.verifyTier("x").then(function(b){return (a&&!b)||{ok:false};});});});
    add("Fond animé actif",function(){var c=document.getElementById("sea");
      return (c&&c.width>0&&c.height>0)||{ok:false,detail:"canvas non dimensionné"};});
    add("Service Worker",function(){return ("serviceWorker" in navigator)||{ok:false,detail:"non supporté"};});
    add("Interface montée",function(){return !!document.querySelector("#app .top")||{ok:false};});
    return chain.then(function(){return LAST;});
  }
  return {run:run,last:function(){return LAST;},fails:function(){return LAST.filter(function(x){return !x.ok;});}};
})();
