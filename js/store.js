"use strict";
/* ══════════════════════════════════════════════════════════════════════
   STOCKAGE RÉSILIENT
   · lecture/écriture mémoire d'abord : aucune panne de quota ne peut
     empêcher l'ouverture d'une session (cause du blocage après mot de passe)
   · purge d'urgence des clés volumineuses non vitales
   · refus des payloads démesurés (les lots de fiches restent en mémoire/IDB)
   ══════════════════════════════════════════════════════════════════════ */
var Store=(function(){
  var mem={},ls=true;
  try{localStorage.setItem("__tk_probe","1");localStorage.removeItem("__tk_probe");}catch(e){ls=false;}
  var MAX=1400000; /* ~1,4 Mo par clé : au-delà, mémoire seule */

  function vital(){
    var v=["tk26.views"];
    try{Object.keys(CONFIG.K).forEach(function(k){v.push(CONFIG.K[k]);});}catch(e){}
    return v;
  }
  function isVital(k){return vital().indexOf(k)>=0;}

  function purge(need){
    if(!ls)return false;
    try{
      var rows=[],i,k;
      for(i=0;i<localStorage.length;i++){k=localStorage.key(i);rows.push([k,(localStorage.getItem(k)||"").length]);}
      rows.sort(function(a,b){return b[1]-a[1];});
      var freed=0;
      for(i=0;i<rows.length;i++){
        if(isVital(rows[i][0]))continue;
        if(rows[i][1]<8000)continue;
        localStorage.removeItem(rows[i][0]);freed+=rows[i][1];
        if(freed>need)break;
      }
      return freed>0;
    }catch(e){return false;}
  }

  function read(k,d){
    if(Object.prototype.hasOwnProperty.call(mem,k)){
      var m=mem[k];
      return m===undefined?d:m;
    }
    if(!ls)return d;
    try{
      var raw=localStorage.getItem(k);
      if(raw==null)return d;
      var val=JSON.parse(raw);
      mem[k]=val;
      return val;
    }catch(e){return d;}
  }

  function write(k,v){
    mem[k]=v;
    if(!ls)return false;
    var payload;
    try{payload=JSON.stringify(v);}catch(e){return false;}
    if(payload.length>MAX){
      /* payload démesuré : on libère la place disque et on garde la valeur en mémoire */
      try{localStorage.removeItem(k);}catch(e){}
      return false;
    }
    try{localStorage.setItem(k,payload);return true;}
    catch(e){
      if(purge(payload.length*2)){
        try{localStorage.setItem(k,payload);return true;}catch(e2){}
      }
      if(isVital(k)){
        /* une clé vitale doit passer : on vide tout le non-vital */
        try{
          var keys=[],i;
          for(i=0;i<localStorage.length;i++)keys.push(localStorage.key(i));
          keys.forEach(function(kk){if(!isVital(kk))try{localStorage.removeItem(kk);}catch(e3){}});
          localStorage.setItem(k,payload);return true;
        }catch(e4){}
      }
      return false;
    }
  }

  function del(k){
    delete mem[k];
    if(ls)try{localStorage.removeItem(k);}catch(e){}
  }

  function audit(a,d){
    var l=read(CONFIG.K.audit,[]);
    if(!Array.isArray(l))l=[];
    l.unshift({t:Date.now(),u:(Session.get()||{}).role||"sys",a:a,d:String(d==null?"":d).slice(0,160)});
    write(CONFIG.K.audit,l.slice(0,400));
  }

  function status(){
    var used=0;
    if(ls)try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);used+=(localStorage.getItem(k)||"").length;}}catch(e){}
    return {persistent:ls,bytes:used,memoryOnly:Object.keys(mem).filter(function(k){
      if(!ls)return true;
      try{return localStorage.getItem(k)===null;}catch(e){return true;}
    })};
  }

  return {ok:ls,read:read,write:write,del:del,audit:audit,purge:purge,status:status};
})();

/* ══════════════ IndexedDB — base massive des fiches ══════════════ */
var IDB=(function(){
  var p=null,dead=false;
  function open(){
    if(p)return p;
    if(dead)return Promise.reject(new Error("IndexedDB indisponible"));
    p=new Promise(function(res,rej){
      if(!("indexedDB" in window)){dead=true;return rej(new Error("IndexedDB absent"));}
      var r;
      try{r=indexedDB.open("tk26db",1);}catch(e){dead=true;return rej(e);}
      var guard=setTimeout(function(){dead=true;rej(new Error("IndexedDB sans réponse"));},8000);
      r.onupgradeneeded=function(e){
        var db=e.target.result;
        if(!db.objectStoreNames.contains("cards"))db.createObjectStore("cards",{keyPath:"id"});
        if(!db.objectStoreNames.contains("kv"))db.createObjectStore("kv",{keyPath:"k"});
        if(!db.objectStoreNames.contains("events"))db.createObjectStore("events",{keyPath:"id"});
      };
      r.onsuccess=function(e){clearTimeout(guard);res(e.target.result);};
      r.onerror=function(e){clearTimeout(guard);dead=true;rej(e.target.error||new Error("IDB open"));};
      r.onblocked=function(){clearTimeout(guard);dead=true;rej(new Error("IDB bloqué"));};
    }).catch(function(e){dead=true;p=null;throw e;});
    return p;
  }
  function run(store,mode,fn){
    return open().then(function(db){
      return new Promise(function(res,rej){
        var t,out;
        try{t=db.transaction(store,mode);out=fn(t.objectStore(store));}catch(e){return rej(e);}
        var isReq=out&&typeof out==="object"&&"result" in out;
        t.oncomplete=function(){res(isReq?out.result:undefined);};
        t.onerror=function(e){rej(t.error||e.target.error);};
        t.onabort=function(e){rej(t.error||e.target.error||new Error("IDB abort"));};
      });
    });
  }
  function bulk(store,items,chunk){
    chunk=chunk||1000;
    if(!items||!items.length)return Promise.resolve(0);
    return open().then(function(db){
      return new Promise(function(res,rej){
        var i=0;
        (function next(){
          if(i>=items.length)return res(items.length);
          var t,out;
          try{t=db.transaction(store,"readwrite");out=t.objectStore(store);}catch(e){return rej(e);}
          var end=Math.min(i+chunk,items.length);
          try{for(;i<end;i++)out.put(items[i]);}catch(e){return rej(e);}
          t.oncomplete=function(){next();};
          t.onerror=function(e){rej(t.error||e.target.error);};
          t.onabort=function(e){rej(t.error||e.target.error||new Error("IDB bulk abort"));};
        })();
      });
    });
  }
  return {
    open:open,bulk:bulk,
    available:function(){return !dead;},
    put:function(s,v){return run(s,"readwrite",function(o){return o.put(v);});},
    get:function(s,k){return run(s,"readonly",function(o){return o.get(k);});},
    all:function(s){return run(s,"readonly",function(o){return o.getAll();});},
    del:function(s,k){return run(s,"readwrite",function(o){return o.delete(k);});},
    clear:function(s){return run(s,"readwrite",function(o){return o.clear();});},
    count:function(s){return run(s,"readonly",function(o){return o.count();});}
  };
})();

/* ══════════════ SESSION — mémoire immédiate + persistance best-effort ══════════════
   Une session ouverte reste valide même si le disque refuse l'écriture :
   c'est ce qui garantit l'entrée dans l'application après le mot de passe. */
var Session=(function(){
  var cur=null,loaded=false;
  function load(){
    if(loaded)return;
    loaded=true;
    var v=Store.read(CONFIG.K.ses,null);
    cur=(v&&typeof v==="object"&&v.role)?v:null;
  }
  return {
    get:function(){load();return cur;},
    set:function(o){cur=(o&&o.role)?o:null;loaded=true;Store.write(CONFIG.K.ses,cur);},
    clear:function(){cur=null;loaded=true;Store.del(CONFIG.K.ses);},
    role:function(){var s=this.get();return s?s.role:null;},
    admin:function(){return this.role()==="admin";},
    tier:function(){return this.role()==="tier";},
    persisted:function(){
      if(!Store.ok)return false;
      try{return localStorage.getItem(CONFIG.K.ses)!==null;}catch(e){return false;}
    }
  };
})();
