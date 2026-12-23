"use strict";
function $(s){return document.querySelector(s);}
function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s));}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function nf(n){return Number(n||0).toLocaleString("fr-FR");}
function hm(m){var h=Math.floor(m/60),r=m%60;return h?h+"h"+(r?String(r).padStart(2,"0"):""):r+" min";}
function admin(){return Session.admin();}
function tier(){return Session.tier();}
function toast(msg,kind){
  var host=document.getElementById("toasts");if(!host)return;
  var t=document.createElement("div");t.className="toast"+(kind?" "+kind:"");t.textContent=msg;
  host.appendChild(t);
  setTimeout(function(){t.style.opacity="0";t.style.transform="translateY(10px)";setTimeout(function(){t.remove();},300);},4200);
}
function nav(h){if(location.hash===h)App.route();else location.hash=h;}
function copy(txt){
  function legacy(){var ta=document.createElement("textarea");ta.value=txt;ta.style.position="fixed";ta.style.opacity="0";
    document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand("copy");}catch(e){}ta.remove();return ok;}
  if(navigator.clipboard&&navigator.clipboard.writeText)
    return navigator.clipboard.writeText(txt).then(function(){return true;}).catch(function(){return legacy();});
  return Promise.resolve(legacy());
}
function saveBlob(name,blob){
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},600);
}
var TIER_COLOR={100:"#12e3b2",85:"#9dff3d",80:"#31d0ff",70:"#31d0ff",60:"#ffb020",45:"#a06bff",30:"#7ba7bf"};

function guardData(){
  if(tier()){toast("🔒 Mode consultation : import, export, copie et téléchargement réservés à l'administrateur","bad");return false;}
  return true;
}
function guardInstall(){
  if(tier()){toast("🔒 Mode consultation : installation de l'application interdite","bad");return false;}
  return true;
}
function doLogout(){
  try{Auth.logout();}catch(e){}
  try{Auth.forget();}catch(e){}
  try{if(window.__TK_SCRUB)__TK_SCRUB();}catch(e){}
  try{if(Session.lock)Session.lock();}catch(e){}
  try{sessionStorage.setItem("__tk_lock","1");}catch(e){}
  var dw=$("#dw");if(dw)dw.remove();
  var sc=$("#scrim");if(sc)sc.hidden=true;
  App.selIds=[];App.plan=null;App.invalidate();
  location.hash="";
  App.route();
  toast("🔓 Déconnecté — mot de passe requis à la prochaine ouverture","ok");
}

var App={
  sel:{brand:"",model:"",year:"",fam:"",hp:""},
  filt:{q:"",sev:[],kind:"",organs:[],sort:"pert",done:false,region:"",tier:"",fuel:""},
  use:{km:15000,sev:"normale",clim:"tempere"},
  page:0,view:"bench",adminTab:"lots",plan:null,notes:{},deferred:null,poll:null,busy:false,
  selIds:[],undoStack:[],views:[],notesVer:0,_cache:{key:"",val:null},_qTimer:null,

  boot:function(){
    var self=this;
    this.notes=Store.read(CONFIG.K.notes,{})||{};
    this.views=Store.read("tk26.views",[])||[];
    Auth.init().then(function(){
      return Promise.resolve();
    }).then(function(){
      self.route();self.startPoll();
      var f=(window.TKBoot&&TKBoot.faults())||[];
      if(window.__TK_DEGRADED)toast("⚠ Mode dégradé — "+f.length+" défaut(s) au démarrage. Voir 🩺","warn");
      else if(tier())toast("👁 Mode consultation : lecture seule, aucune extraction","ok");
      else toast("✅ "+nf(Engine.stats().total)+" fiches · "+nf(DATA.ENGINES.length)+" motorisations prêtes","ok");
      if(admin()&&CONFIG.AUTO_BATCH&&Engine.stats().total<CONFIG.AUTO_TARGET)
        setTimeout(function(){self.runBatch(CONFIG.BATCH,true);},1600);
      window.addEventListener("hashchange",function(){self.route();});
      window.addEventListener("beforeinstallprompt",function(e){
        if(tier()){e.preventDefault();return;}
        e.preventDefault();self.deferred=e;
      });
      window.addEventListener("online",function(){self.net();self.pollNow();});
      window.addEventListener("offline",function(){self.net();});
    }).catch(function(e){self.crash("Initialisation",e);});
  },

  crash:function(where,e){
    var msg=(e&&e.message)||String(e),loc="";
    var m=((e&&e.stack)||"").match(/([^\/\s(]+\.js):(\d+):(\d+)/);
    if(m)loc=m[1]+":"+m[2]+":"+m[3];
    if(window.TKBoot&&TKBoot.report)try{TKBoot.report().push({level:"fail",module:where,message:msg,where:loc});}catch(_){}
    var app=$("#app");if(!app)return;
    app.hidden=false;
    app.innerHTML='<main style="max-width:640px;padding-top:8vh"><div class="card hero">'+
      '<h1>⚠ Incident d\'affichage</h1><p class="mut">'+esc(where)+' — '+esc(msg)+'</p>'+
      (loc?'<code class="dw">'+esc(loc)+'</code>':'')+
      '<div class="row" style="margin-top:.9rem">'+
      '<button class="btn" data-a="recover">↻ Réessayer l\'affichage</button>'+
      '<button class="btn ghost" data-a="nav" data-v="faults">⚠ Liste des pannes</button>'+
      '<button class="btn ghost" data-a="purge">🧹 Purger cache + SW</button>'+
      '<button class="btn bad" data-a="logout">⎋ Se déconnecter</button></div>'+
      '<p class="mut" style="margin-top:.8rem">La base reste intacte. Si l\'incident persiste, purgez le cache puis rechargez.</p></div></main>';
    toast("Incident : "+msg,"bad");
  },

  startPoll:function(){var self=this;if(this.poll)clearInterval(this.poll);this.pollNow();this.poll=setInterval(function(){self.pollNow();},CONFIG.POLL);},
  pollNow:function(){
    var self=this;if(!navigator.onLine||!window.Bus)return;
    Bus.poll().then(function(m){
      if(!m||!m.length)return;
      m.forEach(function(x){
        if(x.type==="req"&&admin())toast("🔔 Demande d'accès : "+(x.name||"")+" ("+x.ref+")","warn");
        if(x.type==="dec"&&x.status==="revoked"&&Session.get()&&Session.get().code===x.code){
          doLogout();toast("🚫 Accès révoqué","bad");
        }
      });
      if(admin()&&self.view==="admin")self.renderAdminBody();
    }).catch(function(){});
  },
  net:function(){var on=navigator.onLine;$$("[data-net]").forEach(function(e){e.textContent=on?"🌐 en ligne":"⛔ hors ligne";e.className="pill "+(on?"on":"off");});},

  route:function(){
    var app=$("#app");if(!app)return;
    if(!Session.get())return this.login();
    var h=location.hash.replace(/^#\//,"")||"bench";
    var parts=h.split("/"),v=parts[0],arg=parts[1];
    if((v==="admin"||v==="import")&&!admin()){location.hash="#/bench";toast("🔒 Réservé à l'administrateur","bad");return;}
    this.view=v;this.page=0;this.selIds=[];
    try{
      if(v==="dtc"&&arg)return this.shell(this.dtcView(decodeURIComponent(arg)));
      var V={bench:this.bench,faults:this.faultsView,care:this.careView,catalog:this.catalog,
        import:this.importView,admin:this.adminView,diag:this.diagView};
      this.shell((V[v]||V.bench).call(this));
      window.scrollTo({top:0});
    }catch(e){this.crash("Rendu de la vue « "+v+" »",e);}
  },

  shell:function(body){
    var st=Engine.stats(),role=Session.get().role,self=this,isT=role==="tier";
    function A(v){return self.view===v?"on":"";}
    $("#app").hidden=false;
    $("#app").innerHTML=
    '<header class="top" style="position:sticky;top:0;z-index:70;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)">'+
    '<div class="brand"><i>⚙</i>Tech<span>Kevin2026</span></div>'+
    '<span class="pill '+(role==="admin"?"admin":"tier")+'">'+(role==="admin"?"ADMIN":"TIERS")+'</span>'+
    '<span class="pill" data-net></span><span class="pill">'+nf(st.total)+' fiches</span><div class="sp"></div>'+
    (admin()?'<button class="btn sm warn" data-a="batch">⚡ Lot 20 000</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="install">📥 Installer</button>':'')+
    '<button class="btn sm ghost" data-a="share">🔗 Partager</button>'+
    '<button class="btn sm bad" data-a="logout" title="Se déconnecter (administrateur ou tiers)" style="margin-left:.3rem;white-space:nowrap">⎋ Se déconnecter</button>'+
    '</header>'+
    (isT?'<div class="row" style="padding:.45rem .9rem;background:#33101588;border-bottom:1px solid #7a1f28;font-size:.78rem;color:#ffb9c0">🔒 Session consultation : lecture à l\'écran uniquement. Aucun import, export, copie, téléchargement, installation ni enregistrement local de la base. Déconnexion en haut à droite.</div>':'')+
    '<nav class="nav">'+
    '<button data-a="nav" data-v="bench" class="'+A("bench")+'">🎛 Banc</button>'+
    '<button data-a="nav" data-v="faults" class="'+A("faults")+'">⚠ Pannes<span class="cnt">'+nf(st.total)+'</span></button>'+
    '<button data-a="nav" data-v="care" class="'+A("care")+'">🔧 Entretien</button>'+
    '<button data-a="nav" data-v="catalog" class="'+A("catalog")+'">🚗 Catalogue<span class="cnt">'+nf(st.engines)+'</span></button>'+
    (admin()?'<button data-a="nav" data-v="import" class="'+A("import")+'">📥 Import</button>':'')+
    (admin()?'<button data-a="nav" data-v="admin" class="'+A("admin")+'">🛠 Admin</button>':'')+
    '<button data-a="nav" data-v="diag" class="'+A("diag")+'">🩺 Contrôle</button></nav><main>'+body+'</main>';
    this.net();this.bind();
  },

  login:function(){
    var self=this,app=$("#app");
    function rn(){return "f"+Math.random().toString(36).slice(2,9);}
    app.hidden=false;
    var regs=Object.keys(DATA.REGIONS).map(function(k){var r=DATA.REGIONS[k];
      return '<span class="tag" style="border-color:'+r.c+';color:'+r.c+'">'+r.flag+' '+r.n+'</span>';}).join("");
    app.innerHTML='<main style="max-width:520px;padding-top:5vh">'+
    '<input type="text" name="tk_leurre_u" autocomplete="username" tabindex="-1" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">'+
    '<input type="password" name="tk_leurre_p" autocomplete="current-password" tabindex="-1" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">'+
    '<div class="card hero" style="text-align:center"><div style="font-size:2.6rem;color:var(--cyan)">⚙</div>'+
    '<h1 style="font-size:1.6rem">Tech<span style="color:var(--cyan)">Kevin2026</span></h1>'+
    '<p class="mut">Banc de diagnostic expert · '+CONFIG.Y0+'–'+CONFIG.Y1+'<br>'+
    nf(DATA.BRANDS.length)+' marques · '+nf(DATA.MODELS.length)+' modèles · '+nf(DATA.ENGINES.length)+' motorisations réelles</p>'+
    '<div class="row" style="justify-content:center;margin-top:.6rem">'+regs+'</div></div>'+
    '<div class="card" style="border-color:#7a5a12"><div class="row"><span class="pill admin">🔐 Authentification obligatoire</span></div>'+
    '<p class="mut" style="margin-top:.4rem">Le mot de passe est exigé <b>à chaque connexion et à chaque lancement</b> (navigateur, PWA, APK). Aucune session n\'est mémorisée, le champ reste vide et masqué, le remplissage automatique est désactivé : la saisie manuelle est requise. Une fois connecté, le bouton <b>⎋ Se déconnecter</b> est disponible en haut à droite pour admin comme pour tiers.</p></div>'+
    '<div class="card"><h2>🔑 Administrateur</h2><p class="mut">Accès total : lots 20 000, import, exports, réglages, gestion des tiers. La base massive est sauvegardée localement sur cet appareil.</p>'+
    '<label>Mot de passe administrateur</label><input id="ap" type="password" name="'+rn()+'" autocomplete="off" placeholder="Saisir le mot de passe" spellcheck="false" inputmode="text">'+
    '<button class="btn blk" id="la" style="margin-top:.6rem">Ouvrir la session administrateur</button><div id="ea"></div></div>'+
    '<div class="card"><h2>👁 Tiers — consultation stricte</h2>'+
    '<p class="mut">Lecture à l\'écran : recherche, corrélation, protocoles, plans d\'entretien. <b style="color:var(--amber)">Aucun import, aucun export, aucune copie, aucun téléchargement, aucune installation, aucune sauvegarde locale.</b></p>'+
    '<label>Mot de passe tiers</label><input id="tp" type="password" name="'+rn()+'" autocomplete="off" placeholder="Saisir le mot de passe" spellcheck="false">'+
    '<button class="btn ghost blk" id="lt" style="margin-top:.6rem">Entrer en consultation</button><div id="et"></div>'+
    '<hr style="border-color:var(--line);margin:1rem 0"><label>Code d\'accès nominatif</label>'+
    '<input id="tc" name="'+rn()+'" autocomplete="off" placeholder="TIER-XXXXXX" style="text-transform:uppercase">'+
    '<div class="row" style="margin-top:.5rem"><button class="btn ghost" id="lc" style="flex:1">Valider le code</button>'+
    '<button class="btn ghost" id="rq" style="flex:1">🔔 Demander un accès</button></div><div id="ec"></div></div>'+
    '<div class="row" style="justify-content:center"><span class="pill" data-net></span>'+
    '<button class="btn sm ghost" data-a="install">📥 Installer l\'application</button>'+
    '<button class="btn sm ghost" data-a="purge">🧹 Purger le cache</button></div></main>';
    this.net();

    function wipe(){["ap","tp","tc"].forEach(function(i){var e=document.getElementById(i);if(e){e.value="";e.setAttribute("value","");}});}
    wipe();setTimeout(wipe,120);setTimeout(wipe,400);setTimeout(wipe,900);

    function secure(inputId,btnId,errId,label){
      var el=document.getElementById(inputId),btn=document.getElementById(btnId),box=document.getElementById(errId);
      if(!el||!btn)return;
      el.__tkTyped=false;
      el.setAttribute("autocomplete","off");
      el.addEventListener("input",function(){el.__tkTyped=true;});
      el.addEventListener("keydown",function(){el.__tkTyped=true;});
      [0,80,300,800].forEach(function(ms){setTimeout(function(){if(document.activeElement!==el)el.value="";},ms);});
      var orig=btn.onclick;
      btn.onclick=function(ev){
        if(!el.__tkTyped||!el.value){
          if(ev)ev.preventDefault();
          if(box)box.innerHTML='<div class="mut" style="color:var(--amber);margin-top:.4rem">⌨ Saisie manuelle requise : '+label+' (le remplissage automatique est désactivé).</div>';
          el.focus();
          return;
        }
        if(box)box.innerHTML="";
        if(orig)orig(ev);
      };
    }

    function enter(ok,box,okMsg){
      if(!ok){box.innerHTML='<div class="mut" style="color:var(--red);margin-top:.4rem">Mot de passe ou code incorrect.</div>';return;}
      if(!Session.get()){box.innerHTML='<div class="mut" style="color:var(--red);margin-top:.4rem">Session refusée. Réessayez.</div>';return;}
      try{sessionStorage.removeItem("__tk_lock");}catch(e){}
      box.innerHTML='<div class="mut" style="color:var(--teal);margin-top:.4rem">✓ '+okMsg+' — ouverture…</div>';
      nav("#/bench");
      setTimeout(function(){if(!document.querySelector("#app .top"))self.route();},120);
    }

    $("#la").onclick=function(){
      var b=$("#ea");b.innerHTML='<div class="mut" style="margin-top:.4rem">Vérification…</div>';
      Auth.loginAdmin($("#ap").value,false).then(function(ok){enter(ok,b,"Session administrateur ouverte (volatile)");})
        .catch(function(e){b.innerHTML='<div class="mut" style="color:var(--red);margin-top:.4rem">'+esc(e.message)+'</div>';});
    };
    $("#ap").onkeydown=function(e){if(e.key==="Enter")$("#la").click();};
    $("#lt").onclick=function(){
      var b=$("#et");b.innerHTML='<div class="mut" style="margin-top:.4rem">Vérification…</div>';
      Auth.loginTier($("#tp").value).then(function(ok){enter(ok,b,"Mode consultation stricte (volatile)");})
        .catch(function(e){b.innerHTML='<div class="mut" style="color:var(--red);margin-top:.4rem">'+esc(e.message)+'</div>';});
    };
    $("#tp").onkeydown=function(e){if(e.key==="Enter")$("#lt").click();};
    $("#lc").onclick=function(){enter(Auth.loginCode($("#tc").value),$("#ec"),"Accès par code validé (volatile)");};
    $("#tc").onkeydown=function(e){if(e.key==="Enter")$("#lc").click();};
    $("#rq").onclick=function(){self.requestModal();};

    secure("ap","la","ea","mot de passe administrateur");
    secure("tp","lt","et","mot de passe tiers");
    secure("tc","lc","ec","code d'accès");

    this.bind();
  },

  requestModal:function(){
    var d=document.createElement("div");d.className="drawer";d.style.width="min(460px,100%)";
    d.innerHTML='<button class="btn sm ghost close" data-a="close">✕</button><h2>🔔 Demande d\'accès</h2>'+
    '<p class="mut">Notification envoyée à l\'administrateur. Réponse en temps réel dans l\'application.</p>'+
    '<label>Nom / atelier</label><input id="rn" autocomplete="off"><label>Usage prévu</label><input id="rno" autocomplete="off" placeholder="Diagnostic atelier, expertise…">'+
    '<button class="btn blk" id="rs" style="margin-top:.7rem">Envoyer la demande</button><div id="ro"></div>';
    var sc=$("#scrim");sc.hidden=false;document.body.appendChild(d);
    d.querySelector("#rs").onclick=function(){
      var n=d.querySelector("#rn").value.trim();
      if(!n){d.querySelector("#ro").innerHTML='<div class="mut" style="color:var(--red)">Nom requis.</div>';return;}
      var ref=Auth.request(n,d.querySelector("#rno").value.trim());
      d.querySelector("#ro").innerHTML='<div class="mut" style="color:var(--teal);margin-top:.5rem">✅ Demande transmise — référence <b>'+esc(ref)+'</b>. Gardez l\'application ouverte pour la réponse.</div>';
    };
    d.querySelector("[data-a=close]").onclick=function(){d.remove();sc.hidden=true;};
    sc.onclick=function(){d.remove();sc.hidden=true;};
  },

  ctx:function(){
    return {brand:this.sel.brand||"",model:this.sel.model||"",year:this.sel.year||"",
      fam:this.sel.fam||"",hp:this.sel.hp||"",fuel:this.sel.fam&&this.engines()[0]?this.engines()[0].fuel:(this.filt.fuel||"")};
  },
  engines:function(){
    var s=this.sel;
    return DATA.ENGINES.filter(function(e){
      return (!s.brand||e.brand===s.brand)&&(!s.model||e.model===s.model)&&
        (!s.year||(e.y0<=+s.year&&e.y1>=+s.year))&&(!s.fam||Engine.familyId(e)===s.fam)&&(!s.hp||e.hp===+s.hp);
    });
  },
  ready:function(){var s=this.sel;return !!(s.brand&&s.model&&s.year&&s.fam&&s.hp);},
  invalidate:function(){this._cache={key:"",val:null};},
  currentCards:function(){
    var key=JSON.stringify([this.sel,this.filt,Engine.stats().total,this.notesVer]);
    if(this._cache.key===key)return this._cache.val;
    var c=Engine.correlate(this.engines(),this.ctx()),f=this.filt,notes=this.notes;
    if(f.q)c=Engine.search(c,f.q);
    if(f.tier)c=c.filter(function(x){
      var t=x._m?x._m.tier:45;
      if(f.tier==="exact")return t>=80;
      if(f.tier==="family")return t===85||t===80;
      if(f.tier==="model")return t===60;
      if(f.tier==="brand")return t===45;
      if(f.tier==="rule")return t===30;
      return true;
    });
    if(f.sev.length)c=c.filter(function(x){return f.sev.indexOf(x.sev)>=0;});
    if(f.kind)c=c.filter(function(x){return x.kind===f.kind;});
    if(f.organs.length)c=c.filter(function(x){return (x.organs||[]).some(function(o){return f.organs.indexOf(o)>=0;});});
    if(!f.done)c=c.filter(function(x){return !(notes[x.id]&&notes[x.id].done);});
    var out=Engine.sortCards(c,f.sort);
    this._cache={key:key,val:out};
    return out;
  },
  pageCards:function(){return this.currentCards().slice(this.page*CONFIG.PAGE,(this.page+1)*CONFIG.PAGE);},
  selectedCards:function(){var ids=this.selIds;return Engine.cards().filter(function(c){return ids.indexOf(c.id)>=0;});},

  corrPanel:function(cards){
    var ax=this.axes(),f=Engine.facets(cards),self=this,locked=ax.filter(function(a){return a.ok;}).length;
    var e=this.engines()[0];
    var chips=ax.map(function(a){
      return '<span class="tag" style="border-color:'+(a.ok?"#12e3b2":"var(--line2)")+';color:'+(a.ok?"#12e3b2":"var(--mut)")+'">'+
      (a.ok?"✓":"○")+' '+a.n+(a.v?" · "+esc(a.v):"")+'</span>';
    }).join("");
    var tiers=[[100,"Moteur exact"],[85,"Famille moteur"],[80:"Code moteur"],[60,"Modèle"],[45,"Marque"],[30,"Technologie"]];
    var bars=tiers.map(function(t){
      var n=f.tier[t[0]]||0;if(!n)return "";
      var pct=cards.length?Math.round(n/cards.length*100):0;
      return '<div style="margin-top:.35rem"><div class="row" style="justify-content:space-between;font-size:.76rem">'+
      '<span style="color:'+TIER_COLOR[t[0]]+'">'+t[1]+'</span><span class="mut">'+nf(n)+' · '+pct+'%</span></div>'+
      '<div class="bar" style="height:6px;margin-top:.15rem"><i style="width:'+pct+'%;background:'+TIER_COLOR[t[0]]+'"></i></div></div>';
    }).join("");
    var precision=[["","Toutes précisions"],["exact","Moteur / code"],["family","Famille"],["model","Modèle"],["brand","Marque"],["rule","Technologie"]];
    var fuels=Object.keys(f.fuel).sort(function(a,b){return f.fuel[b]-f.fuel[a];}).map(function(k){
      return '<span class="tag g">'+esc(k)+' · '+nf(f.fuel[k])+'</span>';}).join("");
    return '<div class="card"><div class="row"><h2>🎯 Corrélation à 5 axes</h2><div class="sp"></div>'+
      '<span class="pill '+(locked===5?"on":"")+'">'+locked+'/5 axes verrouillés</span>'+
      (e&&this.sel.fam?'<span class="pill on">⚡ '+esc(e.fuel)+'</span>':'')+
      '<span class="pill">'+nf(cards.length)+' fiche(s)</span></div>'+
      '<div class="row" style="margin-top:.5rem">'+chips+'</div>'+
      '<p class="mut" style="margin-top:.5rem">'+(locked===5?
        "Corrélation complète : seules les fiches compatibles avec ce millésime, cette famille moteur, cette puissance exacte et cette énergie sont retenues, classées par précision.":
        (this.sel.brand?"Marque verrouillée : la corrélation moteur est active. Complétez les axes restants pour isoler le moteur exact et sa puissance.":
        "Exploration de toute la base. Choisissez une marque pour activer la corrélation moteur, ou filtrez par énergie pour écarter les organes incompatibles."))+'</p>'+
      (fuels?'<div class="row" style="margin-top:.4rem">'+fuels+'</div>':'')+
      (cards.length?bars:'<p class="mut" style="margin-top:.5rem">Aucune fiche sur ce périmètre.</p>')+
      '<div class="row" style="margin-top:.7rem"><span class="mut">Précision</span>'+
      precision.map(function(p){
        return '<button class="btn sm '+(self.filt.tier===p[0]?"":"ghost")+'" data-a="tier" data-t="'+p[0]+'">'+p[1]+'</button>';
      }).join("")+'</div>'+
      (f.exact||f.family?'<p class="mut" style="margin-top:.5rem">'+nf(f.exact)+' moteur/code exact · '+nf(f.family)+' famille · '+nf(f.model)+' modèle · '+nf(f.brand)+' marque · '+nf(f.rule)+' technologie</p>':'')+
      '</div>';
  },
  axes:function(){
    var s=this.sel,b=s.brand?DATA.BRANDS.find(function(x){return x.id===s.brand;}):null;
    var m=s.model?DATA.MODELS.find(function(x){return x.id===s.model;}):null;
    var e=this.engines()[0];
    return [
      {n:"Marque",v:b?b.name:"",ok:!!s.brand},
      {n:"Modèle",v:m?m.name:"",ok:!!s.model},
      {n:"Millésime",v:s.year||"",ok:!!s.year},
      {n:"Motorisation",v:e&&s.fam?e.label+" · "+(e.ev?e.disp+" kWh":e.disp+" cm³"):"",ok:!!s.fam},
      {n:"Puissance",v:s.hp?s.hp+" ch"+(e?" / "+e.kw+" kW":""):"",ok:!!s.hp}
    ];
  },

  filtersBlock:function(){
    var f=this.filt;
    return '<div class="row" style="margin-top:.5rem"><span class="mut">Sévérité</span><div class="seg" id="sev">'+
    Object.keys(CONFIG.SEV).map(function(k){return '<button data-s="'+k+'" aria-pressed="'+(f.sev.indexOf(k)>=0)+'"><span class="sev s-'+k+'"></span>'+CONFIG.SEV[k].n+'</button>';}).join("")+'</div>'+
    '<label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0"><input type="checkbox" id="f-done" '+(f.done?"checked":"")+'> Inclure les traitées</label></div>'+
    '<div class="row" style="margin-top:.5rem"><span class="mut">Domaines</span>'+
    DATA.ORGANS.map(function(o){var on=f.organs.indexOf(o[0])>=0;
      return '<button class="btn sm '+(on?"":"ghost")+'" data-a="organ" data-o="'+o[0]+'" style="'+(on?"background:"+o[3]+";color:#04121f":"")+'">'+o[2]+' '+o[1]+'</button>';}).join("")+
    (f.organs.length?'<button class="btn sm ghost" data-a="organ-clear">✕ Tous</button>':'')+'</div>';
  },
  sortSelect:function(){
    var f=this.filt;
    return '<select id="f-sort" style="max-width:180px">'+
    [["pert","Pertinence corrélation"],["sev","Tri sévérité"],["year","Année ↓"],["alpha","A → Z"],["src","Source"],["cost","Coût ↓"]]
    .map(function(o){return '<option value="'+o[0]+'" '+(f.sort===o[0]?"selected":"")+'>'+o[1]+'</option>';}).join("")+'</select>';
  },
  kindSelect:function(){
    var f=this.filt;
    return '<select id="f-kind" style="max-width:180px"><option value="">Toutes natures</option>'+
    Object.keys(CONFIG.KIND).map(function(k){return '<option value="'+k+'" '+(f.kind===k?"selected":"")+'>'+CONFIG.KIND[k]+'</option>';}).join("")+'</select>';
  },
  fuelSelect:function(){
    var e=this.engines()[0],locked=!!this.sel.fam&&!!e,val=locked?e.fuel:this.filt.fuel;
    return '<select id="f-fuel" style="max-width:170px" '+(locked?"disabled":"")+' aria-label="Filtrer par énergie">'+
    '<option value="">Toutes énergies</option>'+
    ["Essence","Diesel","Hybride","PHEV","Électrique","GPL"].map(function(f){return '<option value="'+f+'" '+(val===f?"selected":"")+'>'+f+'</option>';}).join("")+'</select>';
  },

  viewsBlock:function(){
    var v=this.views,isT=tier();
    return '<div class="card"><div class="row"><h2>💾 Vues mémorisées</h2><div class="sp"></div>'+
    '<span class="pill">'+v.length+' vue(s)</span></div>'+
    '<p class="mut">'+(isT?"Mode consultation : les vues ne peuvent être ni enregistrées ni supprimées sur cet appareil.":"Enregistrez les 5 axes + filtres + usage pour retrouver un véhicule exact instantanément.")+'</p>'+
    '<div class="row" style="margin-top:.6rem">'+
    '<select id="view-pick" style="flex:1;min-width:200px" '+(v.length?"":"disabled")+'>'+
    (v.length?v.map(function(x,i){return '<option value="'+i+'">'+esc(x.name)+'</option>';}).join(""):'<option>Aucune vue enregistrée</option>')+'</select>'+
    '<button class="btn sm" data-a="view-load" '+(v.length?"":"disabled")+'>▶ Charger</button>'+
    (!isT?'<button class="btn sm ghost" data-a="view-save">💾 Enregistrer la vue actuelle</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="view-del" '+(v.length?"":"disabled")+'>🗑 Supprimer</button>':'')+'</div>'+
    (v.length?'<div class="row" style="margin-top:.5rem">'+v.slice(0,8).map(function(x,i){
      return '<button class="btn sm ghost" data-a="view-quick" data-i="'+i+'">'+esc(x.name)+'</button>';}).join("")+'</div>':'')+'</div>';
  },

  bench:function(){
    var s=this.sel,list=this.engines(),cards=this.currentCards();
    var b=s.brand?DATA.BRANDS.find(function(x){return x.id===s.brand;}):null;
    var models=b?DATA.MODELS.filter(function(m){return m.brand===b.id&&(!s.year||m.engines.some(function(e){return e.y0<=+s.year&&e.y1>=+s.year;}));}):[];
    var m=s.model?DATA.MODELS.find(function(x){return x.id===s.model;}):null;
    var years=m?Array.from(new Set(m.engines.reduce(function(a,e){for(var y=Math.max(e.y0,CONFIG.Y0);y<=Math.min(e.y1,CONFIG.Y1);y++)a.push(y);return a;},[]))).sort(function(a,c){return c-a;}):[];
    var fams=m?Array.from(new Map(m.engines.filter(function(e){return !s.year||(e.y0<=+s.year&&e.y1>=+s.year);}).map(function(e){return [Engine.familyId(e),e];})).values()):[];
    var hps=m?m.engines.filter(function(e){return (!s.year||(e.y0<=+s.year&&e.y1>=+s.year))&&(!s.fam||Engine.familyId(e)===s.fam);}):[];
    var e=list[0],crit=cards.filter(function(c){return c.sev==="critique";}).length;
    var regs=Object.keys(DATA.REGIONS).map(function(k){var r=DATA.REGIONS[k];var n=DATA.BRANDS.filter(function(x){return x.region===k;}).length;
      return '<span class="tag" style="border-color:'+r.c+';color:'+r.c+'">'+r.flag+' '+r.n+' · '+n+'</span>';}).join("");
    return '<div class="card hero"><div class="row"><h1>🎛 Banc de diagnostic expert</h1><div class="sp"></div>'+
    '<span class="pill">'+nf(Engine.stats().total)+' fiches · '+nf(DATA.ENGINES.length)+' motorisations</span></div>'+
    '<p class="mut">Corrélation stricte marque → modèle → millésime → motorisation → puissance, avec étanchéité énergétique et attribution technologique vérifiée.</p>'+
    '<div class="row" style="margin-top:.6rem">'+regs+'</div>'+
    '<div class="grid g5" style="margin-top:.9rem">'+
    '<div><label>1 · Marque</label><select id="s-brand"><option value="">Toutes les marques</option>'+
    DATA.BRANDS.slice().sort(function(a,c){return a.name.localeCompare(c.name);}).map(function(x){return '<option value="'+x.id+'" '+(s.brand===x.id?"selected":"")+'>'+DATA.REGIONS[x.region].flag+' '+esc(x.name)+'</option>';}).join("")+'</select></div>'+
    '<div><label>2 · Modèle</label><select id="s-model" '+(b?"":"disabled")+'><option value="">'+(b?"Choisir un modèle":"Marque d'abord")+'</option>'+
    models.map(function(x){return '<option value="'+x.id+'" '+(s.model===x.id?"selected":"")+'>'+esc(x.name)+' · '+x.y0+'–'+x.y1+'</option>';}).join("")+'</select></div>'+
    '<div><label>3 · Millésime</label><select id="s-year" '+(m?"":"disabled")+'><option value="">Toutes années</option>'+
    years.map(function(y){return '<option '+(s.year==y?"selected":"")+'>'+y+'</option>';}).join("")+'</select></div>'+
    '<div><label>4 · Cylindrée / type</label><select id="s-fam" '+(m?"":"disabled")+'><option value="">Toutes motorisations</option>'+
    fams.map(function(x){var fid=Engine.familyId(x);return '<option value="'+fid+'" '+(s.fam===fid?"selected":"")+'>'+esc(x.label)+' · '+(x.ev?x.disp+" kWh":x.disp+" cm³")+' · '+esc(x.fuel)+'</option>';}).join("")+'</select></div>'+
    '<div><label>5 · Puissance réelle</label><select id="s-hp" '+(m?"":"disabled")+'><option value="">Toutes puissances</option>'+
    Array.from(new Map(hps.map(function(x){return [x.hp+"-"+x.code,x];})).values()).sort(function(a,c){return a.hp-c.hp;}).map(function(x){return '<option value="'+x.hp+'" '+(s.hp==x.hp?"selected":"")+'>'+x.hp+' ch · '+x.kw+' kW · '+esc(x.code)+'</option>';}).join("")+'</select></div></div>'+
    '<div class="row" style="margin-top:.7rem"><button class="btn ghost sm" data-a="reset-sel">↺ Nouvelle recherche</button>'+
    '<button class="btn ghost sm" data-a="rand">🎲 Véhicule au hasard</button>'+
    (this.ready()?'<button class="btn sm" data-a="to-care">🔧 Plan d\'entretien</button>':'')+
    '<div class="sp"></div><span class="pill '+(this.ready()?"on":"")+'">'+(this.ready()?list.length+" motorisation exacte":(list.length?list.length+" motorisation(s) — affinez":"aucune sélection"))+'</span></div>'+
    (e?'<div class="row" style="margin-top:.6rem"><span class="tag c">'+esc(e.brandName)+' '+esc(e.modelName)+'</span>'+
      '<span class="tag">'+esc(e.label)+' · '+e.hp+' ch / '+e.kw+' kW</span><span class="tag a">'+esc(e.code)+'</span>'+
      '<span class="tag g">'+esc(e.fuel)+'</span><span class="tag v">'+esc(e.dist)+'</span>'+
      '<span class="tag">'+(e.nm?e.nm+" N·m":"—")+'</span><span class="tag">'+esc(e.tech)+'</span>'+
      '<span class="tag">'+e.y0+'–'+e.y1+'</span><span class="tag l">'+esc(e.seg)+'</span></div>':'')+'</div>'+
    this.corrPanel(cards)+
    '<div class="card"><div class="row"><h2>🔎 Recherche & filtres</h2><div class="sp"></div>'+
    '<span class="pill">'+nf(cards.length)+' résultat(s)'+(crit?" · "+crit+" critique(s)":"")+'</span></div>'+
    '<div class="row" style="margin-top:.5rem"><input id="q" value="'+esc(this.filt.q)+'" placeholder="Symptôme, organe, DTC (P0016), année (2021), puissance (130ch), code moteur…" style="flex:1;min-width:240px" autocomplete="off">'+
    this.fuelSelect()+this.kindSelect()+this.sortSelect()+'</div>'+this.filtersBlock()+'</div>'+
    this.viewsBlock()+this.seaDock()+
    (this.ready()?this.careSummary():"")+
    '<div id="list">'+this.cardList(cards)+'</div>';
  },

  seaDock:function(){
    var c=Sea.get();
    function ctl(k,label,min,max,step){
      return '<div class="ctl"><label>'+label+' <output id="o-'+k+'">'+c[k]+'</output></label>'+
      '<input type="range" data-sea="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+c[k]+'"></div>';
    }
    return '<div class="card"><div class="row"><h2>🌊 Cascade d\'eau vive — réglages live</h2><div class="sp"></div>'+
    '<button class="btn sm ghost" data-a="sea-reset">↺ Défaut</button>'+
    '<button class="btn sm ghost" data-a="sea-random">🎲 Aléatoire</button>'+
    (!tier()?'<button class="btn sm ghost" data-a="sea-export">🖼 Export PNG</button>':'')+'</div>'+
    '<p class="mut">Le fond « cascade d\'eau vive » est rendu en canvas : filaments de chute accélérés, traits d\'eau, mousse d\'impact, ondes, embruns, reflet du bassin, rochers moussus et bulles colorées flottantes. Chaque réglage s\'applique immédiatement.'+(tier()?" En mode consultation les réglages restent en mémoire seulement.":"")+'</p>'+
    '<div class="seadock" style="margin-top:.6rem">'+
    ctl("speed","Vitesse du courant",0,3,.05)+
    ctl("amp","Puissance de chute",0,3,.05)+
    ctl("density","Densité filaments & bulles",.2,3,.05)+
    ctl("glow","Brume & lumière",0,1.5,.05)+
    ctl("depth","Profondeur du bassin",0,1,.05)+
    ctl("hue","Teinte de l'eau",150,230,1)+
    ctl("foam","Mousse, écume & bulles",0,1.5,.05)+
    ctl("drift","Dérive des embruns",0,2,.05)+
    '<div class="ctl"><label>Qualité <output id="o-quality">'+(c.quality>=1?"haute":"éco")+'</output></label>'+
    '<select data-sea="quality"><option value="1" '+(c.quality>=1?"selected":"")+'>Haute (2×)</option><option value="0.6" '+(c.quality<1?"selected":"")+'>Éco (1.25×)</option></select></div>'+
    '</div></div>';
  },

  bulkBar:function(){
    if(tier())return "";
    var n=this.selIds.length;
    if(!n&&!this.undoStack.length)return "";
    var h='<div class="row" style="margin-top:.6rem;padding:.55rem .7rem;border:1px solid var(--line2);border-radius:10px;background:#0c2c3d">';
    if(n){
      h+='<span class="pill on">'+n+' sélectionnée(s)</span>'+
      (admin()?'<button class="btn sm ok" data-a="bulk-done">✓ Marquer traitées</button>':'')+
      '<button class="btn sm ghost" data-a="bulk-copy">📋 Copier</button>'+
      '<button class="btn sm ghost" data-a="bulk-pdf">📄 PDF</button>'+
      '<button class="btn sm ghost" data-a="sel-clear">✕ Vider</button>';
    }
    if(this.undoStack.length)h+='<div class="sp"></div><button class="btn sm warn" data-a="undo">↩ Annuler : '+esc(this.undoStack[this.undoStack.length-1].label)+'</button>';
    return h+'</div>';
  },

  cardList:function(cards){
    var isT=tier();
    if(!cards.length)return '<div class="card empty"><div class="ico">🔍</div><p>Aucune fiche pour cette combinaison d\'axes et d\'énergie.<br>Retirez un filtre, élargissez le millésime'+(admin()?", ou lancez un lot de 20 000 fiches":"")+'.</p>'+
      '<div class="row" style="justify-content:center;margin-top:.7rem">'+
      (this.filt.tier?'<button class="btn ghost" data-a="tier" data-t="">Toutes précisions</button>':'')+
      (this.filt.fuel?'<button class="btn ghost" data-a="fuel-clear">Toutes énergies</button>':'')+
      (admin()?'<button class="btn" data-a="batch">⚡ Générer 20 000 fiches</button>':'')+'</div>'+this.bulkBar()+'</div>';
    var page=cards.slice(this.page*CONFIG.PAGE,(this.page+1)*CONFIG.PAGE),pages=Math.ceil(cards.length/CONFIG.PAGE);
    var allSel=page.length&&page.every(function(c){return App.selIds.indexOf(c.id)>=0;});
    return '<div class="card"><div class="row"><h2>⚠ Fiches corrélées</h2><div class="sp"></div>'+
    (!isT?'<button class="btn sm ghost" data-a="sel-page">'+(allSel?"☑ Tout désélectionner":"☐ Tout sélectionner")+'</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="copy-all">📋 Copier la page</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="csv">⬇️ CSV</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="pdf-all">📄 PDF</button>':'')+'</div>'+
    this.bulkBar()+
    '<div style="margin-top:.7rem">'+page.map(this.card).join("")+'</div>'+
    (pages>1?'<div class="row" style="justify-content:center;margin-top:.8rem">'+
      '<button class="btn sm ghost" data-a="prev" '+(this.page===0?"disabled":"")+'>◀</button>'+
      '<span class="mut">Page '+(this.page+1)+' / '+pages+'</span>'+
      '<button class="btn sm ghost" data-a="next" '+(this.page>=pages-1?"disabled":"")+'>▶</button></div>':'')+'</div>';
  },
  card:function(c){
    var done=App.notes[c.id]&&App.notes[c.id].done;
    var picked=App.selIds.indexOf(c.id)>=0;
    var isT=tier();
    var om=(c.organs||[]).map(function(o){return DATA.ORGMAP[o];}).filter(Boolean);
    var m=c._m,tc=m?(TIER_COLOR[m.tier]||"#7ba7bf"):"#7ba7bf";
    return '<article class="fiche k-'+c.sev+(done?" done":"")+'" data-a="open" data-id="'+esc(c.id)+'" tabindex="0" style="'+(picked?"border-color:var(--cyan);box-shadow:0 0 0 2px #31d0ff44":"border-left-color:"+tc)+'">'+
    (!isT?'<label style="float:right;margin:0;display:flex;align-items:center;gap:.3rem;font-size:.68rem;color:var(--mut);text-transform:none;letter-spacing:0">'+
    '<input type="checkbox" data-a="sel" data-id="'+esc(c.id)+'" '+(picked?"checked":"")+' aria-label="Sélectionner la fiche"></label>':'')+
    '<div class="meta"><span class="sev s-'+c.sev+'"></span><b>'+CONFIG.SEV[c.sev].n+'</b>'+
    '<span class="tag '+(c.kind==="rappel"?"r":c.kind==="campagne"?"a":c.kind==="tsb"?"v":"c")+'">'+CONFIG.KIND[c.kind]+'</span>'+
    (m?'<span class="tag" style="border-color:'+tc+';color:'+tc+'">'+esc(m.label)+'</span>':'')+
    '<span class="tag">'+c.y0+'–'+c.y1+'</span>'+
    (c.hpRange?'<span class="tag a">'+c.hpRange[0]+'–'+c.hpRange[1]+' ch</span>':'')+
    ((c.fuels&&c.fuels.length&&c.fuels.length<4)?'<span class="tag g">'+esc(c.fuels.join("/"))+'</span>':(c.fuel?'<span class="tag g">'+esc(c.fuel)+'</span>':''))+
    (done?'<span class="tag g">Traitée</span>':'')+
    (c.cost?'<span class="tag a">'+nf(c.cost)+' €</span>':'')+
    (c.hours?'<span class="tag">'+hm(c.hours)+'</span>':'')+'</div>'+
    '<h3>'+esc(c.title)+'</h3><div>'+om.slice(0,4).map(function(o){return '<span class="tag" style="border-color:'+o.c+';color:'+o.c+'">'+o.i+' '+o.n+'</span>';}).join("")+'</div>'+
    '<p class="sym">'+esc(String(c.sym).slice(0,190))+'</p>'+
    (m&&m.reasons?'<p class="tiny" style="margin-top:.3rem;color:'+tc+'">↳ '+esc(m.reasons.slice(0,3).join(" · "))+'</p>':'')+
    '<div class="meta" style="margin-top:.35rem">'+(c.dtc||[]).slice(0,6).map(function(d){return '<span class="code" style="font-size:.72rem">'+esc(d)+'</span>';}).join(" ")+
    '<span class="mut">· '+esc(c.src)+'</span></div>'+
    (c.vehicle?'<div class="tiny" style="margin-top:.25rem">'+esc(c.vehicle)+'</div>':'')+'</article>';
  },

  openCard:function(id){
    var c=Engine.cards().find(function(x){return x.id===id;});if(!c)return;
    var om=(c.organs||[]).map(function(o){return DATA.ORGMAP[o];}).filter(Boolean);
    var rel=(c.dtc||[]).map(function(d){return Engine.dtcInfo(d);}).filter(function(d){return d.known;});
    var done=this.notes[c.id]&&this.notes[c.id].done,m=c._m,isT=tier();
    var old=$("#dw");if(old)old.remove();
    var d=document.createElement("div");d.className="drawer";d.id="dw";
    var tc=m?(TIER_COLOR[m.tier]||"#7ba7bf"):"#7ba7bf";
    d.innerHTML='<button class="btn sm ghost close" data-a="close">✕ Fermer</button>'+
    '<div class="row"><span class="sev s-'+c.sev+'"></span><b>'+CONFIG.SEV[c.sev].n+'</b>'+
    '<span class="tag '+(c.kind==="rappel"?"r":c.kind==="campagne"?"a":c.kind==="tsb"?"v":"c")+'">'+CONFIG.KIND[c.kind]+'</span>'+
    '<span class="tag">'+c.y0+'–'+c.y1+'</span>'+
    (m?'<span class="tag" style="border-color:'+tc+';color:'+tc+'">'+esc(m.label)+'</span>':'')+'</div>'+
    '<h2 style="margin:.5rem 0">'+esc(c.title)+'</h2>'+
    (c.vehicle?'<p class="mut">'+esc(c.vehicle)+'</p>':'')+
    '<div style="margin:.4rem 0">'+om.map(function(o){return '<span class="tag" style="border-color:'+o.c+';color:'+o.c+'">'+o.i+' '+o.n+'</span>';}).join("")+'</div>'+
    (m?'<div class="card" style="margin:.7rem 0;border-color:'+tc+'"><h3>🎯 Pourquoi cette fiche est corrélée</h3>'+
      '<div class="row" style="margin-top:.4rem"><span class="tag" style="border-color:'+tc+';color:'+tc+'">'+esc(m.label)+'</span>'+
      '<span class="tag">Score '+m.score+'</span>'+(m.year?'<span class="tag a">Millésime '+m.year+'</span>':'')+
      (m.hp?'<span class="tag a">'+m.hp+' ch</span>':'')+'</div>'+
      '<ul style="margin-top:.5rem;padding-left:1.1rem;font-size:.84rem">'+m.reasons.map(function(r){return '<li style="margin:.2rem 0">'+esc(r)+'</li>';}).join("")+'</ul>'+
      (m.engine?'<p class="mut" style="margin-top:.4rem">Véhicule de référence : '+esc(m.engine.brand+" "+m.engine.model+" · "+m.engine.label+" "+m.engine.hp+" ch / "+m.engine.kw+" kW · "+m.engine.code+" · "+m.engine.fuel+" · "+m.engine.dist)+'</p>':'')+
      '</div>':'')+
    '<div class="card" style="margin:.7rem 0"><h3>🩺 Symptômes</h3><p style="font-size:.88rem;margin-top:.3rem">'+esc(c.sym)+'</p></div>'+
    (rel.length?'<div class="card" style="margin:.7rem 0"><h3>🔎 Codes DTC liés</h3>'+
      rel.map(function(r){return '<div style="margin-top:.5rem"><span class="code">'+esc(r.code)+'</span> <b>'+esc(r.label)+'</b>'+
      '<p class="mut" style="margin-top:.2rem">Causes : '+esc(r.causes)+'</p><p class="mut">Contrôle : '+esc(r.check)+'</p>'+
      '<button class="btn sm ghost" data-a="dtc" data-code="'+esc(r.code)+'" style="margin-top:.3rem">Voir '+r.related.length+' fiche(s) liée(s)</button></div>';}).join("")+'</div>':'')+
    '<div class="card" style="margin:.7rem 0"><h3>🛠 Protocole de remise en état</h3><ol class="proto" style="margin-top:.4rem">'+
    (c.proto||[]).map(function(p){return '<li>'+esc(p)+'</li>';}).join("")+'</ol></div>'+
    '<div class="grid g3"><div class="card stat"><b>'+nf(c.cost||0)+' €</b><span>Pièces + MO</span></div>'+
    '<div class="card stat"><b>'+hm(c.hours||0)+'</b><span>Temps atelier</span></div>'+
    '<div class="card stat"><b>'+(c.dtc||[]).length+'</b><span>DTC liés</span></div></div>'+
    '<div class="card"><h3>📦 Pièces à prévoir</h3><p style="font-size:.88rem;margin-top:.3rem">'+esc(c.parts||"Selon diagnostic")+'</p>'+
    (c.hpRange?'<p class="mut" style="margin-top:.3rem">Plage de puissance documentée : '+c.hpRange[0]+'–'+c.hpRange[1]+' ch'+(c.prod?' · production '+c.prod[0]+'–'+c.prod[1]:'')+'</p>':'')+
    ((c.fuels&&c.fuels.length)?'<p class="mut">Énergies concernées : '+esc(c.fuels.join(" · "))+'</p>':'')+
    '<p class="mut" style="margin-top:.4rem">Source : '+esc(c.src)+' · Confirmer l\'éligibilité au VIN avant intervention.</p></div>'+
    (isT?'<p class="mut" style="margin-top:.6rem;color:var(--amber)">🔒 Mode consultation : copie, PDF et marquage de traitement désactivés sur cet appareil.</p>'
      :'<div class="row" style="margin-top:.6rem">'+
      (admin()?'<button class="btn '+(done?"ghost":"ok")+'" data-a="done" data-id="'+esc(c.id)+'">'+(done?"↩ Rouvrir":"✓ Marquer traitée")+'</button>':'')+
      '<button class="btn ghost" data-a="copy-card" data-id="'+esc(c.id)+'">📋 Copier</button>'+
      '<button class="btn ghost" data-a="pdf-card" data-id="'+esc(c.id)+'">📄 PDF</button></div>');
    var sc=$("#scrim");sc.hidden=false;document.body.appendChild(d);
    var self=this;
    function close(){d.remove();sc.hidden=true;}
    sc.onclick=close;
    d.addEventListener("click",function(e){
      var el=e.target.closest("[data-a]");if(!el)return;
      var a=el.getAttribute("data-a");
      if(a==="close")close();
      else if(a==="done"){if(!guardData())return;self.toggleDone(el.getAttribute("data-id"));close();self.repaint();}
      else if(a==="copy-card"){if(!guardData())return;copy(IO.cardText(c)).then(function(ok){toast(ok?"📋 Fiche copiée":"Copie indisponible",ok?"ok":"bad");});}
      else if(a==="pdf-card"){if(!guardData())return;IO.cardPDF(c);toast("📄 PDF généré","ok");}
      else if(a==="dtc"){close();nav("#/dtc/"+el.getAttribute("data-code"));}
    });
  },
  toggleDone:function(id){
    this.notes[id]=this.notes[id]||{};
    this.notes[id].done=!this.notes[id].done;
    this.notes[id].at=Date.now();
    this.notesVer++;this.invalidate();
    Store.write(CONFIG.K.notes,this.notes);
    toast(this.notes[id].done?"✓ Fiche marquée traitée":"↩ Fiche rouverte","ok");
  },
  refreshList:function(){var l=$("#list");if(l)l.innerHTML=this.cardList(this.currentCards());},
  repaint:function(){
    var m=document.querySelector("main");if(!m)return this.route();
    try{
      var V={bench:this.bench,faults:this.faultsView,care:this.careView,catalog:this.catalog,
        import:this.importView,admin:this.adminView,diag:this.diagView};
      m.innerHTML=(V[this.view]||V.bench).call(this);this.bind();
    }catch(e){this.crash("Rafraîchissement de la vue",e);}
  },

  careSummary:function(){
    var e=this.engines()[0];if(!e)return "";
    var p=Engine.plan(e,this.use);
    return '<div class="card"><div class="row"><h2>🔧 Plan d\'entretien — aperçu</h2><div class="sp"></div>'+
    '<button class="btn sm" data-a="to-care">Ouvrir le plan complet</button></div>'+
    '<div class="grid g3" style="margin-top:.6rem">'+
    '<div class="card stat" style="margin:0"><b>'+nf(p.total)+' €</b><span>Total 200 000 km</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+Math.round(p.mins/60)+' h</b><span>Atelier cumulé</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+p.schedule.length+'</b><span>Échéances</span></div></div>'+
    '<p class="mut" style="margin-top:.5rem">'+esc(e.label)+' '+e.hp+' ch · '+esc(e.fuel)+' · '+esc(e.dist)+' · '+esc(e.tech)+
    (p.revs.length?' · '+p.revs.length+' intervalle(s) révisé(s) documenté(s)':'')+'</p></div>';
  },

  careView:function(){
    var e=this.engines()[0],isT=tier();
    if(!e)return '<div class="card empty"><div class="ico">🔧</div><p>Sélectionnez un véhicule complet dans le banc pour générer son plan d\'entretien.</p>'+
      '<button class="btn" data-a="nav" data-v="bench" style="margin-top:.7rem">🎛 Aller au banc</button></div>'+this.seaDock();
    var p=Engine.plan(e,this.use);this.plan=p;
    var rail=p.schedule.map(function(s){
      var pos=Math.min(100,(s.km/200000)*100);
      var cls=s.crit?"crit":(s.cost>=400?"maj":"");
      return '<b class="'+cls+'" style="left:'+pos+'%" data-a="jump" data-km="'+s.km+'" title="'+nf(s.km)+' km — '+nf(s.cost)+' €"></b><i style="left:'+pos+'%">'+(s.km/1000)+'k</i>';
    }).join("");
    var steps=p.schedule.map(function(s){
      var cls=s.cost>=400?"big":s.cost>=150?"mid":"";
      return '<div class="step '+cls+'" id="km-'+s.km+'"><div class="row" style="justify-content:space-between">'+
      '<b style="font-size:1rem">'+nf(s.km)+' km</b><span class="tag c">'+nf(s.cost)+' € · '+hm(s.min)+'</span></div>'+
      '<div style="margin-top:.4rem">'+s.ops.map(function(o){
        return '<div class="op"><span>'+(o.rev?'<span class="tag a">RÉVISÉ</span> ':o.crit?'<span class="tag r">CRITIQUE</span> ':'')+esc(o.name)+
        (o.note?'<div class="tiny">'+esc(o.note)+'</div>':'')+'</span><span>'+(o.cost?nf(o.cost)+' € · ':'')+o.min+' min</span></div>';
      }).join("")+'</div></div>';
    }).join("");
    var self=this;
    return '<div class="card hero"><div class="row"><h1>🔧 Plan d\'entretien — 0 à 200 000 km</h1><div class="sp"></div>'+
    (!isT?'<button class="btn sm ghost" data-a="plan-pdf">📄 PDF</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="plan-copy">📋 Copier</button>':'')+
    (!isT?'<button class="btn sm ghost" data-a="plan-txt">⬇️ .txt</button>':'')+'</div>'+
    '<div class="row" style="margin-top:.5rem"><span class="tag c">'+esc(e.brandName)+' '+esc(e.modelName)+'</span>'+
    '<span class="tag">'+esc(e.label)+' · '+e.hp+' ch / '+e.kw+' kW</span><span class="tag a">'+esc(e.code)+'</span>'+
    '<span class="tag g">'+esc(e.fuel)+'</span><span class="tag v">'+esc(e.dist)+'</span><span class="tag">'+esc(e.tech)+'</span>'+
    (this.sel.year?'<span class="tag l">Millésime '+this.sel.year+'</span>':'')+'</div>'+
    '<div class="grid g3" style="margin-top:.8rem">'+
    '<div><label>Usage annuel (km)</label><input id="u-km" type="number" min="1000" max="100000" step="1000" value="'+this.use.km+'"></div>'+
    '<div><label>Sollicitation</label><select id="u-sev">'+[["normale","Normale"],["mixte","Mixte"],["severe","Sévère"]].map(function(o){return '<option value="'+o[0]+'" '+(self.use.sev===o[0]?"selected":"")+'>'+o[1]+'</option>';}).join("")+'</select></div>'+
    '<div><label>Climat</label><select id="u-clim">'+[["tempere","Tempéré"],["froid","Froid"],["chaud","Chaud"]].map(function(o){return '<option value="'+o[0]+'" '+(self.use.clim===o[0]?"selected":"")+'>'+o[1]+'</option>';}).join("")+'</select></div></div>'+
    '<div class="grid g3" style="margin-top:.8rem">'+
    '<div class="card stat" style="margin:0"><b>'+nf(p.total)+' €</b><span>Coût total 200 000 km</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+Math.round(p.mins/60)+' h</b><span>Temps atelier cumulé</span></div>'+
    '<div class="card stat warn" style="margin:0"><b>'+nf(p.perYear)+' €</b><span>Coût / an</span></div></div>'+
    '<div class="grid g3" style="margin-top:.6rem">'+
    '<div class="card stat" style="margin:0"><b>'+p.per1000+' €</b><span>Coût / 1 000 km</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+p.schedule.length+'</b><span>Échéances</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+p.revs.length+'</b><span>Intervalles révisés</span></div></div>'+
    '<h3 style="margin-top:.9rem">📅 Frise des échéances</h3><div class="rail">'+rail+'</div>'+
    '<p class="mut">Point ambre = échéance majeure (≥ 400 €) · point rouge = opération critique ou mise à jour obligatoire. Cliquez un point pour aller au détail.</p></div>'+
    (p.revs.length?'<div class="card"><h2>📐 Intervalles révisés documentés</h2>'+
      p.revs.map(function(r){return '<div class="step mid"><div class="row" style="justify-content:space-between"><b>'+esc(r[0])+'</b>'+
      '<span class="tag a">'+nf(r[1])+' → '+nf(r[2])+' km</span></div><p class="mut" style="margin-top:.3rem">'+esc(r[5])+' · '+esc(r[6])+
      ' · '+r[3]+' → '+r[4]+' mois</p></div>';}).join("")+'</div>':'')+
    '<div class="card"><h2>🧾 Détail par échéance ('+p.schedule.length+')</h2>'+steps+
    '<p class="mut" style="margin-top:.8rem">Estimations indicatives pièces + main-d\'œuvre. Intervalles, normes de fluides et campagnes à confirmer au VIN et au carnet constructeur.</p></div>'+
    this.seaDock();
  },

  faultsView:function(){
    var cards=this.currentCards();
    return '<div class="card hero"><div class="row"><h1>⚠ Pannes, campagnes & TSB</h1><div class="sp"></div>'+
    '<span class="pill">'+nf(cards.length)+' / '+nf(Engine.stats().total)+' fiches</span></div>'+
    '<p class="mut">Recherche plein texte sans accents : symptôme, organe, code DTC (P0016), millésime (2021), puissance (130ch), code moteur. La corrélation du banc reste appliquée.</p>'+
    '<div class="row" style="margin-top:.6rem"><input id="q" value="'+esc(this.filt.q)+'" placeholder="courroie humide, adblue, P0016, 2021, 130ch, H5Ht…" style="flex:1;min-width:240px" autocomplete="off">'+
    this.fuelSelect()+this.kindSelect()+this.sortSelect()+'</div>'+this.filtersBlock()+'</div>'+
    this.corrPanel(cards)+this.viewsBlock()+
    '<div id="list">'+this.cardList(cards)+'</div>'+this.seaDock();
  },

  catalog:function(){
    var q=DATA.norm(this.filt.q||""),reg=this.filt.region||"",fu=this.filt.fuel||"";
    var list=DATA.ENGINES.filter(function(e){
      if(reg&&e.region!==reg)return false;
      if(fu&&e.fuel!==fu)return false;
      if(!q)return true;
      return DATA.norm(e.brandName+" "+e.modelName+" "+e.label+" "+e.code+" "+e.fuel+" "+e.seg+" "+e.hp+"ch "+e.y0+" "+e.y1).indexOf(q)>=0;
    });
    var page=list.slice(this.page*CONFIG.PAGE,(this.page+1)*CONFIG.PAGE),pages=Math.max(1,Math.ceil(list.length/CONFIG.PAGE));
    var regs=Object.keys(DATA.REGIONS).map(function(k){var r=DATA.REGIONS[k];
      var n=DATA.ENGINES.filter(function(e){return e.region===k;}).length;
      return '<span class="tag" style="border-color:'+r.c+';color:'+r.c+'">'+r.flag+' '+r.n+' · '+n+'</span>';}).join("");
    return '<div class="card hero"><div class="row"><h1>🚗 Catalogue motorisations</h1><div class="sp"></div>'+
    '<span class="pill">'+nf(list.length)+' / '+nf(DATA.ENGINES.length)+' motorisations</span></div>'+
    '<div class="row" style="margin-top:.6rem"><input id="q" value="'+esc(this.filt.q)+'" placeholder="Marque, modèle, code moteur, énergie, puissance, année…" style="flex:1;min-width:240px" autocomplete="off">'+
    '<select id="f-fuel" style="max-width:170px"><option value="">Toutes énergies</option>'+
    ["Essence","Diesel","Hybride","PHEV","Électrique","GPL"].map(function(f){return '<option value="'+f+'" '+(fu===f?"selected":"")+'>'+f+'</option>';}).join("")+'</select>'+
    '<select id="f-region" style="max-width:200px"><option value="">Toutes régions</option>'+
    Object.keys(DATA.REGIONS).map(function(k){return '<option value="'+k+'" '+(reg===k?"selected":"")+'>'+DATA.REGIONS[k].flag+' '+DATA.REGIONS[k].n+'</option>';}).join("")+'</select></div>'+
    '<div class="row" style="margin-top:.5rem">'+regs+'</div></div>'+
    '<div class="card"><div class="scroll"><table><thead><tr><th>Marque</th><th>Modèle</th><th>Motorisation</th><th>Énergie</th><th>Puissance</th><th>Code</th><th>Distribution</th><th>Années</th></tr></thead><tbody>'+
    page.map(function(e){var r=DATA.REGIONS[e.region];
      return '<tr class="hit" data-a="load-eng" data-key="'+esc(e.key)+'"><td><span style="color:'+r.c+'">'+r.flag+'</span> '+esc(e.brandName)+'</td>'+
      '<td>'+esc(e.modelName)+'<div class="tiny">'+esc(e.seg)+'</div></td><td>'+esc(e.label)+'<div class="tiny">'+esc(e.tech)+'</div></td>'+
      '<td><span class="tag g">'+esc(e.fuel)+'</span></td><td><b>'+e.hp+' ch</b><div class="tiny">'+e.kw+' kW'+(e.nm?' · '+e.nm+' N·m':'')+'</div></td>'+
      '<td><span class="code">'+esc(e.code)+'</span></td><td><span class="tag v">'+esc(e.dist)+'</span></td><td>'+e.y0+'–'+e.y1+'</td></tr>';}).join("")+
    '</tbody></table></div>'+
    (pages>1?'<div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn sm ghost" data-a="prev" '+(this.page===0?"disabled":"")+'>◀</button>'+
    '<span class="mut">Page '+(this.page+1)+' / '+pages+'</span><button class="btn sm ghost" data-a="next" '+(this.page>=pages-1?"disabled":"")+'>▶</button></div>':'')+
    '</div>'+this.seaDock();
  },

  dtcView:function(code){
    var d=Engine.dtcInfo(code);
    var page=d.related.slice(this.page*CONFIG.PAGE,(this.page+1)*CONFIG.PAGE),pages=Math.max(1,Math.ceil(d.related.length/CONFIG.PAGE));
    return '<div class="card hero"><div class="row"><h1><span class="code">'+esc(d.code)+'</span></h1><div class="sp"></div>'+
    '<button class="btn sm ghost" data-a="nav" data-v="faults">← Toutes les fiches</button></div>'+
    (d.known?'<h2 style="margin-top:.4rem">'+esc(d.label)+'</h2>'+
    '<div class="grid g2" style="margin-top:.6rem"><div class="card" style="margin:0"><h3>🔧 Causes probables</h3><p style="font-size:.88rem;margin-top:.3rem">'+esc(d.causes)+'</p></div>'+
    '<div class="card" style="margin:0"><h3>🩺 Contrôle recommandé</h3><p style="font-size:.88rem;margin-top:.3rem">'+esc(d.check)+'</p></div></div>'
    :'<p class="mut" style="margin-top:.5rem">Code absent du dictionnaire local. Consultez OBD-Codes ou la documentation constructeur.</p>')+
    '<p class="mut" style="margin-top:.6rem">'+nf(d.related.length)+' fiche(s) corrélée(s) à ce code.</p></div>'+
    (page.length?'<div class="card">'+page.map(this.card).join("")+this.bulkBar()+
    (pages>1?'<div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn sm ghost" data-a="prev" '+(this.page===0?"disabled":"")+'>◀</button><span class="mut">Page '+(this.page+1)+' / '+pages+'</span><button class="btn sm ghost" data-a="next" '+(this.page>=pages-1?"disabled":"")+'>▶</button></div>':'')+'</div>'
    :'<div class="card empty"><div class="ico">🔎</div><p>Aucune fiche liée à ce code pour le moment.</p></div>');
  },

  importView:function(){
    if(!admin())return '<div class="card empty"><div class="ico">🔒</div><p>Import réservé à l\'administrateur.</p></div>';
    var hist=Store.read(CONFIG.K.hist,[])||[];
    return '<div class="card hero"><h1>📥 Import massif multi-format</h1>'+
    '<p class="mut">Marques, modèles, motorisations, puissances, pannes, campagnes, TSB, DTC — JSON, CSV, TSV, XML ou constantes JS. Fusion sans doublons puis résolution automatique contre le catalogue.</p>'+
    '<div class="drop" id="drop" tabindex="0" role="button" aria-label="Déposer ou choisir un fichier">'+
    '<input type="file" id="file" accept=".json,.csv,.tsv,.txt,.xml,.js,application/json,text/csv,text/xml" hidden>'+
    '<div class="ico">📁</div><div><b>Déposez un fichier ici</b> — ou cliquez pour parcourir</div>'+
    '<div class="mut">.json · .csv · .tsv · .xml · .js</div></div>'+
    '<div class="row" style="margin-top:.7rem"><button class="btn ghost sm" data-a="template">⬇️ Gabarit JSON complet</button>'+
    '<button class="btn ghost sm" data-a="export-json">⬇️ Exporter toute la base</button></div>'+
    '<div id="imp-out" style="margin-top:.7rem"></div></div>'+
    '<div class="card"><h2>📜 Historique ('+hist.length+')</h2>'+
    (hist.length?'<div class="scroll" style="margin-top:.5rem"><table><thead><tr><th>Date</th><th>Fichier</th><th>Format</th><th>Ajouts</th><th>Fusions</th></tr></thead><tbody>'+
    hist.map(function(h){return '<tr><td class="mut">'+new Date(h.at).toLocaleString("fr-FR")+'</td><td>'+esc(h.file)+'</td>'+
    '<td><span class="tag c">'+esc(h.format)+'</span></td><td><b>+'+h.added+'</b></td><td>'+h.merged+'</td></tr>';}).join("")+'</tbody></table></div>'
    :'<p class="mut">Aucun import effectué.</p>')+'</div>'+
    this.seaDock();
  },

  adminView:function(){
    if(!admin())return '<div class="card empty"><div class="ico">🔒</div><p>Administration réservée à l\'administrateur.</p></div>';
    var tabs=[["lots","⚡ Lots 20 000"],["tiers","👥 Tiers & demandes"],["data","🗄 Données"],["audit","📜 Audit"]];
    var self=this;
    return '<div class="card hero"><div class="row"><h1>🛠 Administration</h1><div class="sp"></div>'+
    '<span class="pill admin">Session administrateur · volatile · persistance base active</span></div>'+
    '<div class="seg" style="margin-top:.6rem">'+tabs.map(function(t){return '<button data-a="atab" data-t="'+t[0]+'" aria-pressed="'+(self.adminTab===t[0])+'">'+t[1]+'</button>';}).join("")+'</div></div>'+
    '<div id="admin-body"></div>'+this.seaDock();
  },
  renderAdminBody:function(){
    var el=$("#admin-body");if(!el)return;
    var st=Engine.stats(),meta=Store.read(CONFIG.K.meta,{batches:0,next:0}),ss=Store.status();
    if(this.adminTab==="lots"){
      el.innerHTML='<div class="card"><h2>⚡ Génération par lots de 20 000 fiches</h2>'+
      '<p class="mut">Chaque lot étend la base corrélée : motorisation réelle × organe compatible × mode de défaillance, avec plage de puissance, fenêtre de production, DTC liés, protocole de remise en état, pièces, temps et coût. Persistance IndexedDB réservée aux sessions administrateur.</p>'+
      '<div class="grid g3" style="margin-top:.7rem">'+
      '<div class="card stat" style="margin:0"><b>'+nf(st.total)+'</b><span>Fiches en base</span></div>'+
      '<div class="card stat" style="margin:0"><b>'+meta.batches+'</b><span>Lots générés</span></div>'+
      '<div class="card stat" style="margin:0"><b>'+nf(meta.next||0)+'</b><span>Index suivant</span></div></div>'+
      '<div class="row" style="margin-top:.8rem"><label style="margin:0">Taille du lot</label>'+
      '<select id="batch-n" style="max-width:180px"><option value="20000">20 000 fiches</option><option value="40000">40 000 fiches</option><option value="60000">60 000 fiches</option><option value="5000">5 000 (test)</option></select>'+
      '<button class="btn warn" data-a="batch-go" '+(this.busy?"disabled":"")+'>⚡ Lancer le lot</button></div>'+
      '<div id="batch-prog" style="margin-top:.7rem"></div>'+
      '<p class="mut" style="margin-top:.5rem">Persistance base : '+(IDB.available()?"IndexedDB active":"IndexedDB indisponible — fiches en mémoire")+' · stockage local '+Math.round(ss.bytes/1024)+' Ko · session volatile.</p></div>';
      return;
    }
    if(this.adminTab==="tiers"){
      var reqs=Auth.requests(),tiers=Auth.tiers();
      el.innerHTML='<div class="card"><h2>👥 Demandes d\'accès ('+reqs.length+')</h2>'+
      '<p class="mut">Un tiers accède en consultation stricte avec le mot de passe partagé ou un code nominatif : lecture seule, aucune extraction, aucune persistance, mot de passe redemandé à chaque connexion.</p>'+
      (reqs.length?'<div class="scroll" style="margin-top:.5rem"><table><thead><tr><th>Réf</th><th>Nom</th><th>Usage</th><th>Statut</th><th>Action</th></tr></thead><tbody>'+
      reqs.map(function(r){
        var badge=r.status==="granted"?'<span class="tag g">accordé</span>':r.status==="denied"?'<span class="tag r">refusé</span>':'<span class="tag a">en attente</span>';
        var act=r.status==="pending"?'<button class="btn sm ok" data-a="grant" data-ref="'+esc(r.ref)+'">✓ Accorder</button> <button class="btn sm bad" data-a="deny" data-ref="'+esc(r.ref)+'">✕ Refuser</button>':(r.code?'<span class="code">'+esc(r.code)+'</span>':'—');
        return '<tr><td class="code">'+esc(r.ref)+'</td><td>'+esc(r.name)+'</td><td class="mut">'+esc(r.note||"—")+'</td><td>'+badge+'</td><td>'+act+'</td></tr>';
      }).join("")+'</tbody></table></div>':'<p class="mut">Aucune demande.</p>')+'</div>'+
      '<div class="card"><h2>🎟 Codes tiers ('+tiers.length+')</h2>'+
      (tiers.length?'<table style="margin-top:.5rem"><thead><tr><th>Code</th><th>Nom</th><th>État</th><th>Action</th></tr></thead><tbody>'+
      tiers.map(function(t){return '<tr><td class="code">'+esc(t.code)+'</td><td>'+esc(t.name)+'</td>'+
      '<td>'+(t.active?'<span class="tag g">actif</span>':'<span class="tag r">révoqué</span>')+'</td>'+
      '<td><button class="btn sm '+(t.active?"bad":"ghost")+'" data-a="revoke" data-code="'+esc(t.code)+'">'+(t.active?"Révoquer":"Réactiver")+'</button></td></tr>';}).join("")+'</tbody></table>'
      :'<p class="mut">Aucun code émis.</p>')+'</div>';
      return;
    }
    if(this.adminTab==="data"){
      el.innerHTML='<div class="card"><h2>🗄 Données & sauvegarde locale</h2>'+
      '<p class="mut">La base massive (lots, imports, réattributions) est sauvegardée localement uniquement pour les sessions administrateur. Les sessions tiers ne lisent ni n\'écrivent jamais ces données. La session de connexion reste toujours volatile.</p>'+
      '<div class="row" style="margin-top:.7rem"><button class="btn" data-a="export-json">⬇️ Export JSON complet</button>'+
      '<button class="btn ghost" data-a="csv">⬇️ Export CSV fiches</button>'+
      '<button class="btn ghost" data-a="template">⬇️ Gabarit d\'import</button>'+
      '<button class="btn bad" data-a="reset-db">🗑 Réinitialiser la base</button></div>'+
      (this.undoStack.length?'<div class="row" style="margin-top:.6rem"><button class="btn warn sm" data-a="undo">↩ Annuler : '+esc(this.undoStack[this.undoStack.length-1].label)+'</button></div>':'')+
      '<div class="grid g3" style="margin-top:.8rem">'+
      '<div class="card stat" style="margin:0"><b>'+nf(st.brands)+'</b><span>Marques</span></div>'+
      '<div class="card stat" style="margin:0"><b>'+nf(st.models)+'</b><span>Modèles</span></div>'+
      '<div class="card stat" style="margin:0"><b>'+nf(st.engines)+'</b><span>Motorisations</span></div></div>'+
      '<div class="grid g3" style="margin-top:.6rem">'+
      '<div class="card stat" style="margin:0"><b>'+nf(st.dtc)+'</b><span>Codes DTC</span></div>'+
      '<div class="card stat" style="margin:0"><b>'+Math.round(ss.bytes/1024)+' Ko</b><span>Stockage local</span></div>'+
      '<div class="card stat" style="margin:0"><b>'+(ss.persistent?"active":"mémoire")+'</b><span>Persistance base</span></div></div>'+
      '<div class="row" style="margin-top:.7rem"><button class="btn ghost sm" data-a="free-space">🧹 Libérer de l\'espace disque</button></div></div>'+
      '<div class="card"><h2>🔐 Session & identifiants</h2>'+
      '<p class="mut">Identifiant exigé à chaque connexion et lancement, saisi manuellement, jamais affiché ni stocké en clair. Administrateur : accès total et persistance de la base. Tiers : consultation stricte, codes nominatifs révocables. Déconnexion en haut à droite.</p>'+
      '<button class="btn ghost" data-a="forget" style="margin-top:.6rem">Effacer toute mémorisation résiduelle</button></div>';
      return;
    }
    if(this.adminTab==="audit"){
      var log=Store.read(CONFIG.K.audit,[])||[];
      el.innerHTML='<div class="card"><h2>📜 Journal d\'audit ('+log.length+')</h2>'+
      (log.length?'<div class="scroll" style="margin-top:.5rem"><table><thead><tr><th>Date</th><th>Rôle</th><th>Action</th><th>Détail</th></tr></thead><tbody>'+
      log.slice(0,200).map(function(x){return '<tr><td class="mut">'+new Date(x.t).toLocaleString("fr-FR")+'</td><td>'+esc(x.u)+'</td>'+
      '<td><span class="tag c">'+esc(x.a)+'</span></td><td class="mut">'+esc(x.d)+'</td></tr>';}).join("")+'</tbody></table></div>'
      :'<p class="mut">Journal vide.</p>')+'</div>';
      return;
    }
  },

  runBatch:function(n,silent){
    if(this.busy){toast("Un lot est déjà en cours","warn");return;}
    if(!admin()){toast("🔒 Réservé à l'administrateur","bad");return;}
    var self=this;this.busy=true;
    var host=$("#batch-prog");
    if(!host){
      var c=document.createElement("div");c.className="card";c.id="batch-floating";
      c.innerHTML='<h2>⚡ Génération en cours</h2><div id="batch-prog"></div>';
      var main=document.querySelector("main");if(main)main.insertBefore(c,main.firstChild);
      host=$("#batch-prog");
    }
    if(host)host.innerHTML='<div class="bar"><i id="bp"></i></div><p class="mut" id="bt" style="margin-top:.4rem">Démarrage…</p>';
    if(!silent)toast("⚡ Lot de "+nf(n)+" fiches lancé","ok");
    Engine.batch(n,function(done,total){
      var b=$("#bp"),t=$("#bt");
      if(b)b.style.width=Math.round(done/total*100)+"%";
      if(t)t.textContent=nf(done)+" / "+nf(total)+" fiches corrélées…";
    }).then(function(r){
      self.busy=false;self.invalidate();
      var t=$("#bt");if(t)t.textContent="✅ "+nf(r.made)+" fiches ajoutées · base totale "+nf(r.total)+" · lot n°"+r.batches;
      var b=$("#bp");if(b)b.style.width="100%";
      toast("✅ Lot terminé · "+nf(r.total)+" fiches en base","ok");
      var fl=$("#batch-floating");if(fl)setTimeout(function(){fl.remove();},2500);
      if(self.view==="admin")self.renderAdminBody();else self.repaint();
    }).catch(function(e){
      self.busy=false;self.invalidate();
      var t=$("#bt");if(t)t.textContent="❌ "+e.message;
      toast("❌ Lot interrompu : "+e.message,"bad");
    });
  },

  diagView:function(){
    var boot=(window.TKBoot&&TKBoot.report())||[];
    var fails=boot.filter(function(r){return r.level==="fail";});
    var warns=boot.filter(function(r){return r.level==="warn";});
    var rows=SelfTest.last(),ss=Store.status();
    function block(title,list,empty){
      if(!list.length)return '<div class="card"><h2>'+title+'</h2><p class="mut">'+empty+'</p></div>';
      return '<div class="card"><h2>'+title+'</h2><div style="margin-top:.5rem">'+list.map(function(r){
        var lvl=r.level||(r.ok?"ok":"fail");
        var name=r.module||r.name,msg=r.message||"",where=r.where||r.detail||"";
        return '<div class="dr '+lvl+'"><span class="di">'+(lvl==="fail"?"✕":lvl==="warn"?"!":"✓")+'</span>'+
        '<div class="dc"><div class="dm"><b>'+esc(name)+'</b> — '+esc(msg)+'</div>'+
        (where?'<code class="dw">'+esc(where)+'</code>':'')+'</div></div>';
      }).join("")+'</div></div>';
    }
    return '<div class="card hero"><div class="row"><h1>🩺 Auto-vérification</h1><div class="sp"></div>'+
    '<span class="pill '+(fails.length?"off":warns.length?"":"on")+'">'+(fails.length?fails.length+" défaut(s)":warns.length?warns.length+" alerte(s)":"tout conforme")+'</span></div>'+
    '<p class="mut">Chargement des modules, contrats d\'interface, corrélation inter-fichiers, attribution technologique, fluides, spécifications, VIN et fonctions métier. Emplacements fautifs au format fichier:ligne:colonne.</p>'+
    '<div class="row" style="margin-top:.7rem"><button class="btn" data-a="rerun">↻ Relancer les tests fonctionnels</button>'+
    '<button class="btn ghost" data-a="boot-report">📋 Copier le rapport de boot</button>'+
    '<button class="btn ghost" data-a="show-boot">🧬 Revoir le diagnostic de boot</button>'+
    '<button class="btn ghost" data-a="purge">🧹 Purger cache + SW</button></div></div>'+
    block("🧬 Chargement & corrélation inter-fichiers",boot,"Rapport de boot indisponible.")+
    block("⚙ Tests fonctionnels",rows,"Lancez les tests pour remplir ce tableau.")+
    '<div class="card"><h2>📊 État de la base & du rôle</h2><div class="grid g3" style="margin-top:.5rem">'+
    '<div class="card stat" style="margin:0"><b>'+nf(Engine.stats().total)+'</b><span>Fiches</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+nf(DATA.ENGINES.length)+'</b><span>Motorisations</span></div>'+
    '<div class="card stat" style="margin:0"><b>'+nf(Object.keys(DATA.DTC).length)+'</b><span>Codes DTC</span></div></div>'+
    '<p class="mut" style="margin-top:.5rem">Rôle : '+(Session.role()||"aucun")+' · session : volatile (identifiant à chaque connexion/lancement) · persistance base : '+(ss.persistent?"active (admin)":"désactivée")+' · IndexedDB base massive : '+(IDB.gated("cards")?"verrouillée (tiers)":(IDB.available()?"active":"indisponible"))+' · build '+ (window.__TK_BUILD||CONFIG.VERSION) +'</p></div>';
  },

  bind:function(){
    var self=this;
    var q=$("#q");
    if(q)q.oninput=function(){
      self.filt.q=q.value;self.page=0;self.invalidate();
      clearTimeout(self._qTimer);
      self._qTimer=setTimeout(function(){self.repaint();},140);
    };
    var fk=$("#f-kind");if(fk)fk.onchange=function(){self.filt.kind=fk.value;self.page=0;self.invalidate();self.repaint();};
    var ff=$("#f-fuel");if(ff)ff.onchange=function(){self.filt.fuel=ff.value;self.page=0;self.invalidate();self.repaint();};
    var fs=$("#f-sort");if(fs)fs.onchange=function(){self.filt.sort=fs.value;self.page=0;self.invalidate();self.refreshList();};
    var fd=$("#f-done");if(fd)fd.onchange=function(){self.filt.done=fd.checked;self.page=0;self.invalidate();self.repaint();};
    var fr=$("#f-region");if(fr)fr.onchange=function(){self.filt.region=fr.value;self.page=0;self.repaint();};
    var sev=$("#sev");
    if(sev)sev.querySelectorAll("button").forEach(function(b){
      b.onclick=function(){var s=b.getAttribute("data-s"),i=self.filt.sev.indexOf(s);
        if(i>=0)self.filt.sev.splice(i,1);else self.filt.sev.push(s);
        b.setAttribute("aria-pressed",String(i<0));self.page=0;self.invalidate();self.repaint();};
    });
    ["brand","model","year","fam","hp"].forEach(function(k){
      var el=$("#s-"+k);if(!el)return;
      el.onchange=function(){
        self.sel[k]=el.value;
        if(k==="brand"){self.sel.model="";self.sel.year="";self.sel.fam="";self.sel.hp="";}
        if(k==="model"){self.sel.year="";self.sel.fam="";self.sel.hp="";}
        if(k==="year"){self.sel.fam="";self.sel.hp="";}
        if(k==="fam"){self.sel.hp="";}
        self.plan=null;self.page=0;self.invalidate();self.repaint();
      };
    });
    ["km","sev","clim"].forEach(function(k){
      var el=$("#u-"+k);if(!el)return;
      el.onchange=function(){
        self.use[k]=k==="km"?Math.max(1000,Math.min(100000,+el.value||15000)):el.value;
        self.plan=null;self.repaint();
      };
    });
    $$("[data-sea]").forEach(function(el){
      var k=el.getAttribute("data-sea");
      var handler=function(){
        var v=+el.value;Sea.set(k,v);
        var o=$("#o-"+k);if(o)o.textContent=(k==="quality")?(v>=1?"haute":"éco"):v;
      };
      el.oninput=handler;el.onchange=handler;
    });
    var drop=$("#drop"),file=$("#file");
    if(drop&&file){
      drop.onclick=function(){file.click();};
      drop.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();file.click();}};
      ["dragenter","dragover"].forEach(function(ev){drop.addEventListener(ev,function(e){e.preventDefault();drop.classList.add("over");});});
      ["dragleave","drop"].forEach(function(ev){drop.addEventListener(ev,function(){drop.classList.remove("over");});});
      drop.addEventListener("drop",function(e){e.preventDefault();var f=e.dataTransfer.files[0];if(f)self.doImport(f);});
      file.onchange=function(){var f=file.files[0];if(f)self.doImport(f);file.value="";};
    }
    if(this.view==="admin")this.renderAdminBody();
  },

  doImport:function(file){
    if(!guardData())return;
    var self=this,out=$("#imp-out");
    if(out)out.innerHTML='<div class="mut">⏳ Analyse de '+esc(file.name)+'…</div>';
    IO.importFile(file).then(function(r){
      if(!r.ok){if(out)out.innerHTML='<div class="mut" style="color:var(--red)">❌ '+esc(r.error)+'</div>';toast("Import échoué","bad");return;}
      self.invalidate();
      toast("✅ Import : +"+r.added+" fiches","ok");
      self.repaint();
      var o=$("#imp-out");
      if(o)o.innerHTML='<div class="mut" style="color:var(--teal)">✅ '+esc(r.format)+' · +'+r.added+' fiche(s) · '+r.merged+' fusion(s) · '+
        r.engines+' motorisation(s) détectée(s) · fiches résolues au catalogue</div>';
    }).catch(function(e){
      if(out)out.innerHTML='<div class="mut" style="color:var(--red)">❌ '+esc(e.message)+'</div>';
      toast("Import échoué : "+e.message,"bad");
    });
  },

  pushUndo:function(label,fn){
    this.undoStack.push({label:label,run:fn});
    if(this.undoStack.length>6)this.undoStack.shift();
  },
  doUndo:function(){
    var u=this.undoStack.pop(),self=this;
    if(!u){toast("Rien à annuler","warn");return;}
    Promise.resolve().then(u.run).then(function(){
      self.notesVer++;self.invalidate();
      toast("↩ Action annulée : "+u.label,"ok");
      self.repaint();
    }).catch(function(e){toast("Annulation impossible : "+e.message,"bad");});
  },
  saveView:function(){
    if(!guardData())return;
    var e=this.engines()[0];
    var def=e?(e.brandName+" "+e.modelName+(this.sel.year?" "+this.sel.year:"")+" · "+e.label+" "+e.hp+" ch"):"Toutes fiches";
    var name=prompt("Nom de la vue :",def);
    if(!name)return;
    this.views.unshift({name:name.slice(0,60),sel:Object.assign({},this.sel),
      filt:{q:this.filt.q,sev:this.filt.sev.slice(),kind:this.filt.kind,organs:this.filt.organs.slice(),sort:this.filt.sort,done:this.filt.done,region:this.filt.region,tier:this.filt.tier,fuel:this.filt.fuel},
      use:Object.assign({},this.use),at:Date.now()});
    this.views=this.views.slice(0,24);
    Store.write("tk26.views",this.views);
    toast("💾 Vue « "+name+" » enregistrée","ok");
    this.repaint();
  },
  loadView:function(i){
    var v=this.views[i];if(!v)return;
    this.sel=Object.assign({brand:"",model:"",year:"",fam:"",hp:""},v.sel);
    this.filt=Object.assign({q:"",sev:[],kind:"",organs:[],sort:"pert",done:false,region:"",tier:"",fuel:""},v.filt);
    this.filt.sev=(v.filt.sev||[]).slice();this.filt.organs=(v.filt.organs||[]).slice();
    this.use=Object.assign({km:15000,sev:"normale",clim:"tempere"},v.use);
    this.plan=null;this.page=0;this.selIds=[];this.invalidate();
    toast("▶ Vue « "+v.name+" » chargée","ok");
    this.repaint();
  },
  delView:function(i){
    if(!guardData())return;
    var v=this.views[i];if(!v)return;
    var self=this;
    this.views.splice(i,1);Store.write("tk26.views",this.views);
    this.pushUndo("suppression vue",function(){self.views.splice(i,0,v);Store.write("tk26.views",self.views);});
    toast("🗑 Vue supprimée — annulable","warn");
    this.repaint();
  },
  bulkDone:function(){
    if(!guardData())return;
    var ids=this.selIds.slice(),self=this,prev={};
    if(!ids.length){toast("Aucune fiche sélectionnée","warn");return;}
    ids.forEach(function(id){prev[id]=self.notes[id]?Object.assign({},self.notes[id]):null;});
    ids.forEach(function(id){self.notes[id]=Object.assign({},self.notes[id],{done:true,at:Date.now()});});
    this.notesVer++;this.invalidate();
    Store.write(CONFIG.K.notes,this.notes);
    this.pushUndo(ids.length+" fiche(s) traitées",function(){
      ids.forEach(function(id){if(prev[id])self.notes[id]=prev[id];else delete self.notes[id];});
      Store.write(CONFIG.K.notes,self.notes);
    });
    this.selIds=[];
    toast("✓ "+ids.length+" fiche(s) marquée(s) traitée(s) — annulable","ok");
    this.repaint();
  },
  resetDB:function(){
    if(!guardData())return;
    var self=this;
    var snapshot=Engine.cards().filter(function(c){return c.origin==="gen"||c.origin==="import";});
    var meta=Store.read(CONFIG.K.meta,{batches:0,next:0});
    Engine.reset().then(function(st){
      self.invalidate();
      self.pushUndo("réinitialisation base",function(){
        return IDB.bulk("cards",snapshot,2000).catch(function(){Engine.ingest(snapshot,"import");})
          .then(function(){Store.write(CONFIG.K.meta,meta);return Engine.load();});
      });
      toast("Base réinitialisée · "+nf(st.total)+" fiches — annulable","warn");
      self.repaint();
    }).catch(function(e){toast("Réinitialisation impossible : "+e.message,"bad");});
  }
};

document.addEventListener("click",function(e){
  var el=e.target.closest("[data-a]");if(!el)return;
  var a=el.getAttribute("data-a"),S=App;

  if(a==="recover"){S.invalidate();S.route();return;}
  if(a==="tier"){S.filt.tier=el.getAttribute("data-t")||"";S.page=0;S.invalidate();S.repaint();return;}
  if(a==="fuel-clear"){S.filt.fuel="";S.page=0;S.invalidate();S.repaint();return;}
  if(a==="sel"){
    if(tier())return;
    var id=el.getAttribute("data-id"),i=S.selIds.indexOf(id);
    if(i>=0)S.selIds.splice(i,1);else S.selIds.push(id);
    S.refreshList();return;
  }
  if(a==="sel-page"){
    if(tier())return;
    var pg=S.pageCards(),all=pg.length&&pg.every(function(c){return S.selIds.indexOf(c.id)>=0;});
    pg.forEach(function(c){var i=S.selIds.indexOf(c.id);
      if(all){if(i>=0)S.selIds.splice(i,1);}else if(i<0)S.selIds.push(c.id);});
    S.refreshList();return;
  }
  if(a==="sel-clear"){S.selIds=[];S.refreshList();return;}
  if(a==="bulk-done"){S.bulkDone();return;}
  if(a==="bulk-copy"){
    if(!guardData())return;
    var cs=S.selectedCards();
    if(!cs.length){toast("Aucune fiche sélectionnée","warn");return;}
    copy(cs.map(IO.cardText).join("\n\n────────\n\n")).then(function(ok){toast(ok?"📋 "+cs.length+" fiche(s) copiée(s)":"Copie indisponible",ok?"ok":"bad");});
    return;
  }
  if(a==="bulk-pdf"){
    if(!guardData())return;
    var cs2=S.selectedCards();
    if(!cs2.length){toast("Aucune fiche sélectionnée","warn");return;}
    saveBlob("techkevin2026-selection.pdf",IO.pdf("Sélection — "+cs2.length+" fiche(s)",cs2.map(function(c){
      return {h:c.title,lines:[CONFIG.KIND[c.kind]+" · "+CONFIG.SEV[c.sev].n+" · "+c.y0+"–"+c.y1,
        c._m?("Corrélation : "+c._m.label+" — "+c._m.reasons.join(" · ")):"",c.sym,
        "DTC : "+(c.dtc||[]).join(", "),"Protocole : "+(c.proto||[]).join(" → ")]};
    })));
    toast("📄 PDF de la sélection généré","ok");return;
  }
  if(a==="undo"){if(!guardData())return;S.doUndo();return;}
  if(a==="view-save"){S.saveView();return;}
  if(a==="view-load"){var p=$("#view-pick");if(p)S.loadView(+p.value);return;}
  if(a==="view-quick"){S.loadView(+el.getAttribute("data-i"));return;}
  if(a==="view-del"){S.delView(+($("#view-pick")||{value:0}).value);return;}

  if(a==="nav"){nav("#/"+el.getAttribute("data-v"));return;}
  if(a==="logout"){doLogout();return;}
  if(a==="install"){
    if(!guardInstall())return;
    if(S.deferred){S.deferred.prompt();S.deferred.userChoice.then(function(r){toast(r.outcome==="accepted"?"📥 Installation lancée":"Installation annulée");S.deferred=null;});}
    else toast("Menu du navigateur → « Installer l'application » / « Ajouter à l'écran d'accueil »");
    return;}
  if(a==="share"){
    var url=location.origin+location.pathname;
    if(navigator.share)navigator.share({title:CONFIG.APP,url:url}).catch(function(){});
    else copy(url).then(function(ok){toast(ok?"🔗 Lien copié":"Partage indisponible",ok?"ok":"bad");});
    return;}
  if(a==="open"){S.openCard(el.getAttribute("data-id"));return;}
  if(a==="organ"){
    var o=el.getAttribute("data-o"),i2=S.filt.organs.indexOf(o);
    if(i2>=0)S.filt.organs.splice(i2,1);else S.filt.organs.push(o);
    S.page=0;S.invalidate();S.repaint();return;}
  if(a==="organ-clear"){S.filt.organs=[];S.page=0;S.invalidate();S.repaint();return;}
  if(a==="prev"||a==="next"){
    if(a==="prev")S.page=Math.max(0,S.page-1);else S.page++;
    if(S.view==="catalog"||S.view==="dtc")S.repaint();else S.refreshList();
    window.scrollTo({top:0,behavior:"smooth"});return;}
  if(a==="reset-sel"){S.sel={brand:"",model:"",year:"",fam:"",hp:""};S.plan=null;S.page=0;S.selIds=[];S.filt.tier="";S.filt.fuel="";S.invalidate();S.repaint();toast("Sélection réinitialisée");return;}
  if(a==="rand"){
    var en=DATA.ENGINES[Math.floor(Math.random()*DATA.ENGINES.length)];
    var ys=[];for(var y=Math.max(en.y0,CONFIG.Y0);y<=Math.min(en.y1,CONFIG.Y1);y++)ys.push(y);
    S.sel={brand:en.brand,model:en.model,year:String(ys[Math.floor(Math.random()*ys.length)]||en.y0),fam:Engine.familyId(en),hp:String(en.hp)};
    S.plan=null;S.page=0;S.invalidate();S.repaint();
    toast("🎲 "+en.brandName+" "+en.modelName+" "+S.sel.year+" · "+en.label+" "+en.hp+" ch");return;}
  if(a==="load-eng"){
    var eg=DATA.ENGINES.find(function(x){return x.key===el.getAttribute("data-key");});
    if(eg){S.sel={brand:eg.brand,model:eg.model,year:String(Math.max(eg.y0,CONFIG.Y0)),fam:Engine.familyId(eg),hp:String(eg.hp)};
      S.plan=null;S.invalidate();nav("#/bench");toast("Véhicule chargé dans le banc","ok");}
    return;}
  if(a==="to-care"){S.plan=null;nav("#/care");return;}
  if(a==="jump"){
    var t=document.getElementById("km-"+el.getAttribute("data-km"));
    if(t){t.scrollIntoView({behavior:"smooth",block:"center"});t.classList.add("flash");setTimeout(function(){t.classList.remove("flash");},1400);}
    return;}
  if(a==="plan-pdf"){if(!guardData())return;if(S.plan){IO.planPDF(S.plan);toast("📄 PDF du plan généré","ok");}return;}
  if(a==="plan-copy"){if(!guardData())return;if(S.plan)copy(IO.planText(S.plan)).then(function(ok){toast(ok?"📋 Plan copié":"Copie indisponible",ok?"ok":"bad");});return;}
  if(a==="plan-txt"){if(!guardData())return;if(S.plan){IO.download("plan-entretien.txt",IO.planText(S.plan),"text/plain;charset=utf-8");toast("⬇️ Plan .txt téléchargé","ok");}return;}
  if(a==="copy-all"){
    if(!guardData())return;
    var cp=S.pageCards();
    if(!cp.length){toast("Aucune fiche à copier","warn");return;}
    copy(cp.map(IO.cardText).join("\n\n────────\n\n")).then(function(ok){toast(ok?"📋 "+cp.length+" fiche(s) copiée(s)":"Copie indisponible",ok?"ok":"bad");});
    return;}
  if(a==="csv"){if(!guardData())return;IO.exportCSV(S.currentCards());toast("⬇️ CSV téléchargé","ok");return;}
  if(a==="pdf-all"){
    if(!guardData())return;
    var cs3=S.pageCards();
    if(!cs3.length){toast("Aucune fiche à exporter","warn");return;}
    saveBlob("techkevin2026-fiches.pdf",IO.pdf("Fiches corrélées — "+cs3.length+" résultat(s)",cs3.map(function(c){
      return {h:c.title,lines:[CONFIG.KIND[c.kind]+" · "+CONFIG.SEV[c.sev].n+" · "+c.y0+"–"+c.y1,
        c._m?("Corrélation : "+c._m.label+" — "+c._m.reasons.join(" · ")):"",c.sym,"DTC : "+(c.dtc||[]).join(", ")]};
    })));
    toast("📄 PDF de la page généré","ok");return;}
  if(a==="batch"||a==="batch-go"){
    if(!guardData())return;
    var bn=$("#batch-n");
    var n=a==="batch-go"&&bn?+bn.value:CONFIG.BATCH;
    if(S.view!=="admin"){S.adminTab="lots";nav("#/admin");setTimeout(function(){S.runBatch(n,false);},260);}
    else S.runBatch(n,false);
    return;}
  if(a==="atab"){S.adminTab=el.getAttribute("data-t");S.repaint();return;}
  if(a==="grant"){var r=Auth.decide(el.getAttribute("data-ref"),true);
    toast(r?"✅ Accès accordé · code "+r.code:"Demande introuvable",r?"ok":"bad");S.renderAdminBody();return;}
  if(a==="deny"){Auth.decide(el.getAttribute("data-ref"),false);toast("Refus notifié","warn");S.renderAdminBody();return;}
  if(a==="revoke"){
    var code=el.getAttribute("data-code"),tt=Auth.tiers().find(function(x){return x.code===code;});
    var wasActive=tt&&tt.active;
    if(wasActive)Auth.revoke(code);else Auth.toggle(code);
    toast(wasActive?"🚫 Code révoqué":"↩ Code réactivé","ok");S.renderAdminBody();return;}
  if(a==="export-json"){if(!guardData())return;IO.exportJSON();toast("⬇️ Base exportée","ok");return;}
  if(a==="template"){if(!guardData())return;IO.template();toast("⬇️ Gabarit téléchargé","ok");return;}
  if(a==="free-space"){
    var freed=Store.purge(4000000);
    toast(freed?"🧹 Espace disque libéré":"Rien à libérer",freed?"ok":"warn");
    S.renderAdminBody();return;}
  if(a==="reset-db"){
    if(!guardData())return;
    if(!confirm("Réinitialiser la base sur le noyau documenté ? Les fiches générées et importées seront retirées (action annulable)."))return;
    S.resetDB();return;}
  if(a==="forget"){Auth.forget();toast("Mémorisation résiduelle effacée","ok");if(S.view==="admin")S.renderAdminBody();return;}
  if(a==="rerun"){toast("Tests en cours…");SelfTest.run().then(function(){
    S.repaint();
    var f=SelfTest.fails();toast(f.length?"⚠ "+f.length+" test(s) en écart":"✅ Tous les tests fonctionnels passent",f.length?"warn":"ok");});
    return;}
  if(a==="boot-report"){copy(window.TKBoot?TKBoot.text():"Rapport indisponible").then(function(ok){toast(ok?"📋 Rapport copié":"Copie indisponible",ok?"ok":"bad");});return;}
  if(a==="show-boot"){if(window.TKBoot)TKBoot.show();return;}
  if(a==="purge"){
    var jobs=[];
    if("caches" in window)jobs.push(caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x);}));}));
    if(navigator.serviceWorker)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(x){x.unregister();});}));
    Promise.all(jobs).then(function(){toast("Cache purgé — rechargement","ok");setTimeout(function(){location.reload();},700);});
    return;}
  if(a==="sea-reset"){Sea.reset();S.repaint();toast("Cascade réinitialisée");return;}
  if(a==="sea-random"){Sea.random();S.repaint();toast("🎲 Cascade aléatoire");return;}
  if(a==="sea-export"){if(!guardData())return;Sea.exportPNG();toast("🖼 Fond cascade exporté en PNG","ok");return;}
});

document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){var d=$("#dw");if(d){d.remove();$("#scrim").hidden=true;}}
  if(e.key==="Enter"&&e.target&&e.target.classList&&e.target.classList.contains("fiche")){
    App.openCard(e.target.getAttribute("data-id"));
  }
});
