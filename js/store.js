"use strict";
const Store = (() => {
  const mem = {};
  const ok = (()=>{ try{ localStorage.setItem("__t","1"); localStorage.removeItem("__t"); return true; }catch(e){ return false; } })();
  function read(k,d){ try{ const v = ok ? localStorage.getItem(k) : mem[k]; return v==null?d:JSON.parse(v); }catch(e){ return d; } }
  function write(k,v){ try{ const s=JSON.stringify(v); if(ok) localStorage.setItem(k,s); else mem[k]=s; return true; }catch(e){ return false; } }
  function del(k){ try{ ok?localStorage.removeItem(k):delete mem[k]; }catch(e){} }
  function audit(a,d){
    const l=read(CONFIG.K.audit,[]);
    l.unshift({t:Date.now(),u:(Session.get()||{}).role||"sys",a,d:String(d==null?"":d).slice(0,160)});
    write(CONFIG.K.audit,l.slice(0,600));
  }
  return {ok,read,write,del,audit,quota:ok};
})();

const IDB = (() => {
  let p=null;
  function open(){
    if(p) return p;
    p = new Promise((res,rej)=>{
      if(!("indexedDB" in window)) return rej(new Error("IndexedDB absent"));
      const r = indexedDB.open("techkevin2026",3);
      r.onupgradeneeded = e => {
        const db=e.target.result;
        if(!db.objectStoreNames.contains("cards")) db.createObjectStore("cards",{keyPath:"id"});
        if(!db.objectStoreNames.contains("kv"))    db.createObjectStore("kv",{keyPath:"k"});
        if(!db.objectStoreNames.contains("events"))db.createObjectStore("events",{keyPath:"id"});
      };
      r.onsuccess=e=>res(e.target.result);
      r.onerror=e=>rej(e.target.error||new Error("IDB open"));
      r.onblocked=()=>rej(new Error("IDB bloqué"));
    });
    return p;
  }
  function run(store,mode,fn){
    return open().then(db=>new Promise((res,rej)=>{
      let t,out;
      try{ t=db.transaction(store,mode); out=fn(t.objectStore(store)); }catch(e){ return rej(e); }
      const isReq = out && typeof out==="object" && "result" in out;
      t.oncomplete=()=>res(isReq?out.result:undefined);
      t.onerror=e=>rej(t.error||e.target.error);
      t.onabort=e=>rej(t.error||e.target.error||new Error("IDB abort"));
    }));
  }
  function bulk(store,items,chunk){
    chunk = chunk||1000;
    return open().then(db=>new Promise((res,rej)=>{
      let i=0;
      (function next(){
        if(i>=items.length) return res(items.length);
        const t=db.transaction(store,"readwrite"), os=t.objectStore(store);
        const end=Math.min(i+chunk,items.length);
        for(;i<end;i++) os.put(items[i]);
        t.oncomplete=()=>next();
        t.onerror=e=>rej(t.error||e.target.error);
      })();
    }));
  }
  return {
    open, bulk,
    put:(s,v)=>run(s,"readwrite",o=>o.put(v)),
    get:(s,k)=>run(s,"readonly",o=>o.get(k)),
    all:(s)=>run(s,"readonly",o=>o.getAll()),
    del:(s,k)=>run(s,"readwrite",o=>o.delete(k)),
    clear:(s)=>run(s,"readwrite",o=>o.clear()),
    count:(s)=>run(s,"readonly",o=>o.count())
  };
})();

const Session = {
  get(){ return Store.read(CONFIG.K.ses,null); },
  set(o){ Store.write(CONFIG.K.ses,o); },
  clear(){ Store.del(CONFIG.K.ses); },
  role(){ const s=this.get(); return s?s.role:null; },
  admin(){ return this.role()==="admin"; },
  tier(){ return this.role()==="tier"; }
};
