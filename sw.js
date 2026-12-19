"use strict";
/* ══════════════════════════════════════════════════════════════════════
   SERVICE WORKER — cache v10
   · Network-first strict pour le code et les pages : aucun navigateur ne
     peut exécuter une version antérieure de l'application (cause d'une
     session restaurée sans mot de passe).
   · À l'installation, tous les caches antérieurs sont détruits
     immédiatement, et chaque asset est requis avec un paramètre anti-cache.
   · Hors ligne : repli sur le cache courant pour les assets, offline.html
     pour la navigation.
   ══════════════════════════════════════════════════════════════════════ */
var CACHE = "tk26-v10";
var BUILD = "5.2.0";
var ASSETS = ["./", "./index.html", "./offline.html", "./manifest.json", "./css/style.css",
  "./js/boot.js", "./js/config.js", "./js/store.js", "./js/data.js", "./js/catalog-plus.js",
  "./js/tech.js", "./js/engine.js", "./js/fluids.js", "./js/auth.js", "./js/bus.js", "./js/io.js",
  "./js/sea.js", "./js/selftest.js", "./js/app.js", "./assets/icons/icon.svg"];

function bust(u) {
  return u + (u.indexOf("?") >= 0 ? "&" : "?") + "b=" + BUILD;
}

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
  if (e.data === "purge") {
    caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); });
  }
  if (e.data === "version") {
    e.source.postMessage({ cache: CACHE, build: BUILD });
  }
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var u = new URL(e.request.url);

  /* Bus de notifications : jamais en cache. */
  if (u.hostname === "ntfy.sh") {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(function () { return new Response("", { status: 504 }); }));
    return;
  }

  var sameOrigin = u.origin === location.origin;

  /* Code, pages, manifest et feuilles de style : réseau obligatoire,
     repli cache seulement si le réseau est réellement indisponible. */
  var isCode = sameOrigin && (/\.(js|html|css|json)$/.test(u.pathname) || u.pathname === "/" || u.pathname.indexOf("/index.html") >= 0);

  if (isCode) {
    e.respondWith(
      fetch(bust(u.pathname === "/" ? "./" : u.pathname), { cache: "no-store" }).then(function (r) {
        if (r && r.ok) {
          var cp = r.clone();
          caches.open(CACHE).then(function (c) { c.put(u.pathname === "/" ? "./" : u.pathname, cp); });
        }
        return r;
      }).catch(function () {
        return caches.match(u.pathname === "/" ? "./" : u.pathname, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (e.request.mode === "navigate") return caches.match("./offline.html");
          return new Response("", { status: 504 });
        });
      })
    );
    return;
  }

  /* Autres ressources same-origin (icônes…) et tout le reste : network-first. */
  e.respondWith(
    fetch(e.request).then(function (r) {
      if (r && r.ok && sameOrigin) {
        var cp = r.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, cp); });
      }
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
