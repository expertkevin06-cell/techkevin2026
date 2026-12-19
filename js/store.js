"use strict";
/* ══════════════════════════════════════════════════════════════════════
   STOCKAGE RÉSILIENT + SESSION VOLATILE VERROUILLÉE + RÔLES
   · La SESSION n'existe qu'en mémoire et est détruite :
       – à chaque chargement (scrub des clés héritées),
       – à chaque passage en arrière-plan / suspension (verrou index.html),
       – à chaque fermeture d'onglet ou d'APK.
     Le mot de passe est donc exigé à CHAQUE ouverture, sans exception,
     sur Chrome, Firefox, Edge, Safari et dans l'APK WebView.
   · Administrateur (Kevin83600) : persistance locale de la base massive
     (IndexedDB « cards », imports, lots, notes, vues, ambiance).
   · Tiers (Expert83) : consultation en mémoire uniquement ; aucune
     écriture disque, aucune lecture de la base massive persistée.
   ══════════════════════════════════════════════════════════════════════ */
var Store = (function () {
  var mem = {}, ls = true;
  try { localStorage.setItem("__tk_probe", "1"); localStorage.removeItem("__tk_probe"); } catch (e) { ls = false; }
  var MAX = 1400000;

  function sessionRole() {
    try { return window.Session ? Session.role() : null; } catch (e) { return null; }
  }
  function isTier() { return sessionRole() === "tier"; }
  function canPersist() {
    var r = sessionRole();
    return r === null || r === undefined || r === "admin";
  }
  function baseKeys() { return [CONFIG.K.custom, CONFIG.K.meta]; }
  function vital() {
    var v = ["tk26.views"];
    try { Object.keys(CONFIG.K).forEach(function (k) { v.push(CONFIG.K[k]); }); } catch (e) { }
    return v;
  }
  function isVital(k) { return vital().indexOf(k) >= 0; }

  function purge(need) {
    if (!ls) return false;
    try {
      var rows = [], i, k;
      for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); rows.push([k, (localStorage.getItem(k) || "").length]); }
      rows.sort(function (a, b) { return b[1] - a[1]; });
      var freed = 0;
      for (i = 0; i < rows.length; i++) {
        if (isVital(rows[i][0])) continue;
        if (rows[i][1] < 8000) continue;
        localStorage.removeItem(rows[i][0]); freed += rows[i][1];
        if (freed > need) break;
      }
      return freed > 0;
    } catch (e) { return false; }
  }

  function read(k, d) {
    if (isTier() && baseKeys().indexOf(k) >= 0) return d;
    if (Object.prototype.hasOwnProperty.call(mem, k)) {
      var m = mem[k];
      return m === undefined ? d : m;
    }
    if (!ls) return d;
    try {
      var raw = localStorage.getItem(k);
      if (raw == null) return d;
      var val = JSON.parse(raw);
      mem[k] = val;
      return val;
    } catch (e) { return d; }
  }

  function write(k, v) {
    mem[k] = v;
    if (!canPersist()) return false;
    if (!ls) return false;
    var payload;
    try { payload = JSON.stringify(v); } catch (e) { return false; }
    if (payload.length > MAX) {
      try { localStorage.removeItem(k); } catch (e) { }
      return false;
    }
    try { localStorage.setItem(k, payload); return true; }
    catch (e) {
      if (purge(payload.length * 2)) {
        try { localStorage.setItem(k, payload); return true; } catch (e2) { }
      }
      if (isVital(k)) {
        try {
          var keys = [], i;
          for (i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
          keys.forEach(function (kk) { if (!isVital(kk)) try { localStorage.removeItem(kk); } catch (e3) { } });
          localStorage.setItem(k, payload); return true;
        } catch (e4) { }
      }
      return false;
    }
  }

  function del(k) {
    delete mem[k];
    if (!canPersist()) return;
    if (ls) try { localStorage.removeItem(k); } catch (e) { }
  }

  function audit(a, d) {
    var l = read(CONFIG.K.audit, []);
    if (!Array.isArray(l)) l = [];
    l.unshift({ t: Date.now(), u: sessionRole() || "sys", a: a, d: String(d == null ? "" : d).slice(0, 160) });
    write(CONFIG.K.audit, l.slice(0, 400));
  }

  function status() {
    var used = 0;
    if (ls && canPersist()) try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); used += (localStorage.getItem(k) || "").length; } } catch (e) { }
    return {
      persistent: ls && canPersist(),
      tier: isTier(),
      bytes: used,
      memoryOnly: Object.keys(mem).filter(function (k) {
        if (!ls) return true;
        try { return localStorage.getItem(k) === null; } catch (e) { return true; }
      })
    };
  }

  return {
    ok: ls, read: read, write: write, del: del, audit: audit, purge: purge, status: status,
    canPersist: canPersist, isTier: isTier
  };
})();

/* ══════════════ IndexedDB — base massive réservée à l'admin ══════════════ */
var IDB = (function () {
  var p = null, dead = false;
  function gated(store) { return store === "cards" && Store.isTier(); }
  function open() {
    if (p) return p;
    if (dead) return Promise.reject(new Error("IndexedDB indisponible"));
    p = new Promise(function (res, rej) {
      if (!("indexedDB" in window)) { dead = true; return rej(new Error("IndexedDB absent")); }
      var r;
      try { r = indexedDB.open("tk26db", 1); } catch (e) { dead = true; return rej(e); }
      var guard = setTimeout(function () { dead = true; rej(new Error("IndexedDB sans réponse")); }, 8000);
      r.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains("cards")) db.createObjectStore("cards", { keyPath: "id" });
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv", { keyPath: "k" });
        if (!db.objectStoreNames.contains("events")) db.createObjectStore("events", { keyPath: "id" });
      };
      r.onsuccess = function (e) { clearTimeout(guard); res(e.target.result); };
      r.onerror = function (e) { clearTimeout(guard); dead = true; rej(e.target.error || new Error("IDB open")); };
      r.onblocked = function () { clearTimeout(guard); dead = true; rej(new Error("IDB bloqué")); };
    }).catch(function (e) { dead = true; p = null; throw e; });
    return p;
  }
  function run(store, mode, fn) {
    if (gated(store)) return Promise.resolve(undefined);
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t, out;
        try { t = db.transaction(store, mode); out = fn(t.objectStore(store)); } catch (e) { return rej(e); }
        var isReq = out && typeof out === "object" && "result" in out;
        t.oncomplete = function () { res(isReq ? out.result : undefined); };
        t.onerror = function (e) { rej(t.error || e.target.error); };
        t.onabort = function (e) { rej(t.error || e.target.error || new Error("IDB abort")); };
      });
    });
  }
  function bulk(store, items, chunk) {
    if (gated(store)) return Promise.resolve(0);
    chunk = chunk || 1000;
    if (!items || !items.length) return Promise.resolve(0);
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var i = 0;
        (function next() {
          if (i >= items.length) return res(items.length);
          var t, out;
          try { t = db.transaction(store, "readwrite"); out = t.objectStore(store); } catch (e) { return rej(e); }
          var end = Math.min(i + chunk, items.length);
          try { for (; i < end; i++) out.put(items[i]); } catch (e) { return rej(e); }
          t.oncomplete = function () { next(); };
          t.onerror = function (e) { rej(t.error || e.target.error); };
          t.onabort = function (e) { rej(t.error || e.target.error || new Error("IDB bulk abort")); };
        })();
      });
    });
  }
  return {
    open: open, bulk: bulk,
    available: function () { return !dead; },
    gated: gated,
    put: function (s, v) { if (gated(s)) return Promise.resolve(); return run(s, "readwrite", function (o) { return o.put(v); }); },
    get: function (s, k) { if (gated(s)) return Promise.resolve(undefined); return run(s, "readonly", function (o) { return o.get(k); }); },
    all: function (s) { if (gated(s)) return Promise.resolve([]); return run(s, "readonly", function (o) { return o.getAll(); }); },
    del: function (s, k) { if (gated(s)) return Promise.resolve(); return run(s, "readwrite", function (o) { return o.delete(k); }); },
    clear: function (s) { if (gated(s)) return Promise.resolve(); return run(s, "readwrite", function (o) { return o.clear(); }); },
    count: function (s) { if (gated(s)) return Promise.resolve(0); return run(s, "readonly", function (o) { return o.count(); }); }
  };
})();

/* ══════════════ SESSION — mémoire seule, verrouillée à chaque fermeture ══════════════
   get/set/clear/lock en mémoire uniquement. Aucune lecture ni écriture
   disque : un reload, un onglet restauré, une reprise bfcache ou une
   reprise d'APK repartent toujours de zéro et réaffichent l'écran de
   connexion. Le scrub nettoie aussi les clés héritées des versions
   antérieures (tk_session_v1, tk_remember_v1, tk3.*, kf.*). */
var Session = (function () {
  var cur = null;
  (function scrub() {
    if (window.__TK_SCRUB) { try { window.__TK_SCRUB(); } catch (e) { } }
    try {
      var legacy = ["tk26.ses", "tk26.rem", "tk_session_v1", "tk_remember_v1", "tk3.ses", "tk3.rem", "kf.ses", "tk.ses", "tk.rem"];
      legacy.forEach(function (k) { localStorage.removeItem(k); });
      var kill = [], i, k;
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i);
        if (k && /(tk|kf)[0-9a-z_]*\.(ses|rem)$/.test(k)) kill.push(k);
      }
      kill.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { }
  })();
  return {
    get: function () { return cur; },
    set: function (o) { cur = (o && o.role) ? o : null; },
    clear: function () { cur = null; },
    /* Verrou explicite appelé par index.html à chaque arrière-plan. */
    lock: function () { cur = null; return true; },
    role: function () { return cur ? cur.role : null; },
    admin: function () { return this.role() === "admin"; },
    tier: function () { return this.role() === "tier"; },
    persisted: function () { return false; },
    volatile: function () { return true; }
  };
})();
