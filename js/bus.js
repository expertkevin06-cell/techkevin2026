"use strict";
var Bus=(function(){
  function url(){return CONFIG.NTFY;}
  function publish(m){
    m=Object.assign({app:"techkevin2026",v:1,ts:Date.now()},m);
    m.id=(m.ref||"R")+":"+m.type+":"+m.ts;
    return fetch(url(),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(m)})
      .then(function(){return true;}).catch(function(){return false;})
      .then(function(sent){return IDB.put("events",m).catch(function(){}).then(function(){return {sent:sent,msg:m};});});
  }
  function poll(){
    var since=Store.read(CONFIG.K.bus,Math.floor(Date.now()/1000)-600);
    return fetch(url()+"/json?poll=1&since="+since,{cache:"no-store"})
      .then(function(r){if(!r.ok)return "";return r.text();}).catch(function(){return "";})
      .then(function(txt){
        var out=[];
        txt.split("\n").filter(Boolean).forEach(function(l){
          try{var env=JSON.parse(l);
            if(env.event==="message"&&env.message){var m=JSON.parse(env.message);
              if(m&&m.app==="techkevin2026"){m.id=m.id||((m.ref||"R")+":"+m.type+":"+env.time);out.push(m);}}}catch(e){}
        });
        var chain=Promise.resolve();
        out.forEach(function(m){chain=chain.then(function(){return IDB.put("events",m).catch(function(){});});});
        return chain.then(function(){if(out.length)Store.write(CONFIG.K.bus,Math.floor(Date.now()/1000));return out;});
      });
  }
  function events(){return IDB.all("events").catch(function(){return [];});}
  return {publish:publish,poll:poll,events:events};
})();
