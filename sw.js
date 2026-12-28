"use strict";
/* ══════════════════════════════════════════════════════════════════════
   SERVICE WORKER — cache tk26-v27
   · Network-first strict pour le code, les pages, le manifeste, la
     feuille de style et version.json : aucune version antérieure ne peut
     être exécutée.
   · À l'installation, tous les caches antérieurs sont détruits.
   · Message "skip" → activation immédiate de la version en attente.
   · Hors ligne : repli cache pour les assets, offline.html pour la
     navigation. Photo de fond administrateur, véhicule 3/4 avant,
     emblèmes, catalogue 2006-2027, dictionnaire DTC, maintenance
     250 000 km, photo diagnostic, croquis VIN et cascade : 100 % locaux.
   ══════════════════════════════════════════════════════════════════════ */
var CACHE = "tk26-v27";
var BUILD = "5.14.0";
var ASSETS = ["./", "./index.html", "./offline.html", "./manifest.json", "./version.json", "./css/style.css",
  "./js/update.js", "./js/boot.js", "./js/config.js", "./js/store.js", "./js/data.js",
  "./js/catalog-plus.js", "./js/catalog-2006.js", "./js/dtc-plus.js", "./js/maintenance.js",
  "./js/tech.js", "./js/engine.js", "./js/fluids.js", "./js/specs.js", "./js/vin.js",
  "./js/quick.js", "./js/photo.js", "./js/badges.js", "./js/vehicle.js", "./js/backdrop.js",
  "./js/auth.js", "./js/bus.js", "./js/io.js", "./js/sea.js", "./js/selftest.js", "./js/app.js",
  "./assets/icons/icon.svg"];

function bust(u) { return u + (u.indexOf("?") >= 0 ? "&" : "?") + "b=" + BUILD; }

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return caches.open(CACHE); }).then(function (c) {
      return Promise.all(ASSETS.map(function (u) {
        return fetch(bust(u), { cache: "reload" })
          .then(function (r) { if (r && r.ok) return c.put(u, r.clone()); })
          .catch(function () { });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (e) {
  var d = e.data;
  if (d === "skip" || (d && d.type === "skip")) { self.skipWaiting(); return; }
  if (d === "purge") { caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }); return; }
  if (d === "version") { if (e.source) e.source.postMessage({ cache: CACHE, build: BUILD }); return; }
  if (d === "lock") {
    self.clients.matchAll().then(function (cs) { cs.forEach(function (cl) { cl.postMessage({ lock: true, build: BUILD }); }); });
  }
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var u = new URL(e.request.url);

  if (u.hostname === "ntfy.sh") {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(function () { return new Response("", { status: 504 }); }));
    return;
  }

  var sameOrigin = u.origin === location.origin;
  var path = u.pathname === "/" ? "./" : u.pathname;
  var isCode = sameOrigin && (/\.(js|html|css|json)$/.test(path) || path === "./");

  if (isCode) {
    e.respondWith(
      fetch(bust(path), { cache: "no-store" }).then(function (r) {
        if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(path, cp); }); }
        return r;
      }).catch(function () {
        return caches.match(path, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (e.request.mode === "navigate") return caches.match("./offline.html");
          return new Response("", { status: 504 });
        });
      })
    );
    return;
  }

  e.respondWith(
    fetch(e.request).then(function (r) {
      if (r && r.ok && sameOrigin) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (e.request.mode === "navigate") return caches.match("./offline.html");
        return new Response("", { status: 504 });
      });
    })
  );
});
