"use strict";
var CACHE="tk26-v9";
var ASSETS=["./","./index.html","./offline.html","./manifest.json","./css/style.css",
"./js/boot.js","./js/config.js","./js/store.js","./js/data.js","./js/catalog-plus.js",
"./js/tech.js","./js/engine.js","./js/fluids.js","./js/auth.js","./js/bus.js","./js/io.js",
"./js/sea.js","./js/selftest.js","./js/app.js","./assets/icons/icon.svg"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(ASSETS.map(function(u){
      return fetch(u,{cache:"reload"}).then(function(r){if(r&&r.ok)return c.put(u,r.clone());}).catch(function(){});
    }));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("message",function(e){
  if(e.data==="purge"){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k);});});}
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  var u=new URL(e.request.url);
  if(u.hostname==="ntfy.sh"){
    e.respondWith(fetch(e.request,{cache:"no-store"}).catch(function(){return new Response("",{status:504});}));return;
  }
  e.respondWith(fetch(e.request).then(function(r){
    if(r&&r.ok&&u.origin===location.origin){var cp=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,cp);});}
    return r;
  }).catch(function(){
    return caches.match(e.request,{ignoreSearch:true}).then(function(hit){
      if(hit)return hit;
      if(e.request.mode==="navigate")return caches.match("./offline.html");
      return new Response("",{status:504});
    });
  }));
});
