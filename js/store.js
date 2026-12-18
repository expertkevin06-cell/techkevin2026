"use strict";
var Store=(function(){
  var mem={};
  var ok=(function(){try{localStorage.setItem("__t","1");localStorage.removeItem("__t");return true;}catch(e){return false;}})();
  function read(k,d){try{var v=ok?localStorage.getItem(k):mem[k];return v==null?d:JSON.parse(v);}catch(e){return d;}}
  function write(k,v){try{var s=JSON.stringify(v);if(ok)localStorage.setItem(k,s);else mem[k]=s;return true;}catch(e){return false;}}
  function del(k){try{if(ok)localStorage.removeItem(k);else delete mem[k];}catch(e){}}
  function audit(a,d){var l=read(CONFIG.K.audit,[]);l.unshift({t:Date.now(),u:(Session.get()||{}).role||"sys",a:a,d:String(d==null?"":d).slice(0,160)});write(CONFIG.K.audit,l.slice(0,600));}
  return {ok:ok,read:read,write:write,del:del,audit:audit};
})();

var IDB=(function(){
  var p=null;
  function open(){
    if(p)return p;
    p=new Promise(function(res,rej){
      if(!("indexedDB" in window))return rej(new Error("IndexedDB absent"));
      var r;
      try{r=indexedDB.open("tk26db",1);}catch(e){return rej(e);}
      r.onupgradeneeded=function(e){var db=e.target.result;
        if(!db.objectStoreNames.contains("cards"))db.createObjectStore("cards",{keyPath:"id"});
        if(!db.objectStoreNames.contains("kv"))db.createObjectStore("kv",{keyPath:"k"});
        if(!db.objectStoreNames.contains("events"))db.createObjectStore("events",{keyPath:"id"});};
      r.onsuccess=function(e){res(e.target.result);};
      r.onerror=function(e){rej(e.target.error||new Error("IDB open"));};
      r.onblocked=function(){rej(new Error("IDB bloqué"));};
    });
    return p;
  }
  function run(store,mode,fn){
    return open().then(function(db){return new Promise(function(res,rej){
      var t,out;
      try{t=db.transaction(store,mode);out=fn(t.objectStore(store));}catch(e){return rej(e);}
      var isReq=out&&typeof out==="object"&&"result" in out;
      t.oncomplete=function(){res(isReq?out.result:undefined);};
      t.onerror=function(e){rej(t.error||e.target.error);};
      t.onabort=function(e){rej(t.error||e.target.error||new Error("IDB abort"));};
    });});
  }
  function bulk(store,items,chunk){
    chunk=chunk||1000;
    return open().then(function(db){return new Promise(function(res,rej){
      var i=0;
      (function next(){
        if(i>=items.length)return res(items.length);
        var t=db.transaction(store,"readwrite"),os=t.objectStore(store);
        var end=Math.min(i+chunk,items.length);
        for(;i<end;i++)os.put(items[i]);
        t.oncomplete=function(){next();};
        t.onerror=function(e){rej(t.error||e.target.error);};
      })();
    });});
  }
  return {open:open,bulk:bulk,
    put:function(s,v){return run(s,"readwrite",function(o){return o.put(v);});},
    get:function(s,k){return run(s,"readonly",function(o){return o.get(k);});},
    all:function(s){return run(s,"readonly",function(o){return o.getAll();});},
    del:function(s,k){return run(s,"readwrite",function(o){return o.delete(k);});},
    clear:function(s){return run(s,"readwrite",function(o){return o.clear();});},
    count:function(s){return run(s,"readonly",function(o){return o.count();});}};
})();

var Session={
  get:function(){return Store.read(CONFIG.K.ses,null);},
  set:function(o){Store.write(CONFIG.K.ses,o);},
  clear:function(){Store.del(CONFIG.K.ses);},
  role:function(){var s=this.get();return s?s.role:null;},
  admin:function(){return this.role()==="admin";},
  tier:function(){return this.role()==="tier";}
};
