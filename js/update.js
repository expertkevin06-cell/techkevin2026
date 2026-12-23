"use strict";
/* ══════════════════════════════════════════════════════════════════════
   MISES À JOUR À L'OUVERTURE + VERROU D'AUTHENTIFICATION
   1. purge de toute session / mémorisation de connexion héritée ;
   2. lecture de la version publiée : version.json en no-store, puis à
      défaut le marqueur de build de la coquille index.html servie — le
      contrôle aboutit donc même si aucun manifeste n'est déployé ;
   3. purge des caches + désinscription du service worker puis
      rechargement unique si une nouvelle version est publiée ;
   4. enregistrement du service worker avec updateViaCache:"none",
      reg.update(), détection updatefound / waiting / controllerchange ;
   5. journal visible et panneau de contrôle permanent ;
   6. verrou de session : mot de passe admin ou tiers redemandé à chaque
      ouverture réelle et à chaque exécution du noyau.
   ══════════════════════════════════════════════════════════════════════ */
var Update = (function () {
  var LOCAL = "5.14.0";
  var VKEY = "__tk_ver";
  var RKEY = "__tk_upd_rl";
  var LKEY = "__tk_lock";
  var LOG = [];
  var reloading = false;
  var readyResolve;
  var ready = new Promise(function (r) { readyResolve = r; });
  var state = {
    local: LOCAL, remote: null, source: null, status: "init", sw: "absent",
    offline: false, checkedAt: null, applied: false
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }
  function hhmm(t) {
    var d = new Date(t);
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2);
  }
  function log(msg, level) {
    LOG.push({ t: Date.now(), level: level || "info", msg: msg });
    if (LOG.length > 60) LOG.shift();
    var host = document.getElementById("boot-log");
    if (host) {
      var d = document.createElement("div");
      d.className = "bl " + (level === "ok" ? "ok" : level === "bad" ? "bad" : "");
      d.textContent = (level === "ok" ? "✓ " : level === "warn" ? "! " : level === "bad" ? "✕ " : "· ") + msg;
      host.appendChild(d);
      host.scrollTop = host.scrollHeight;
    }
    paint();
  }

  function scrub() {
    try {
      var kill = ["tk26.ses", "tk26.rem", "tk_session_v1", "tk_remember_v1",
        "tk3.ses", "tk3.rem", "kf.ses", "tk.ses", "tk.rem"];
      var i, k;
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i);
        if (k && /(tk|kf)[0-9a-z_]*\.(ses|rem)$/.test(k)) kill.push(k);
      }
      for (i = 0; i < kill.length; i++) localStorage.removeItem(kill[i]);
    } catch (e) { }
  }
  function hardLock(reason) {
    try { if (window.Session && Session.clear) Session.clear(); } catch (e) { }
    try { if (window.Session && Session.lock) Session.lock(); } catch (e) { }
    scrub();
    try { sessionStorage.setItem(LKEY, "1"); } catch (e) { }
    try {
      var dw = document.getElementById("dw"); if (dw) dw.remove();
      var sc = document.getElementById("scrim"); if (sc) sc.hidden = true;
    } catch (e) { }
    try { if (window.App && App.selIds) App.selIds.length = 0; } catch (e) { }
    try { if (window.App && App.invalidate) App.invalidate(); } catch (e) { }
    try { if (window.App && App.route) App.route(); } catch (e) { }
    hardLock.last = reason || "manuel";
  }
  function unlockFlag() { try { sessionStorage.removeItem(LKEY); } catch (e) { } }

  function purgeCaches() {
    if (!window.caches || !caches.keys) return Promise.resolve(0);
    return caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { return caches.delete(k).catch(function () { }); }))
        .then(function () { return ks.length; });
    }).catch(function () { return 0; });
  }
  function unregisterSW() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistrations) return Promise.resolve(0);
    return navigator.serviceWorker.getRegistrations().then(function (rs) {
      return Promise.all(rs.map(function (r) { return r.unregister().catch(function () { }); }))
        .then(function () { return rs.length; });
    }).catch(function () { return 0; });
  }
  function purgeAll() {
    return Promise.all([purgeCaches(), unregisterSW()]).then(function (r) {
      log("Caches purgés (" + r[0] + ") · service workers désinscrits (" + r[1] + ")", "ok");
      return r;
    });
  }
  function swRegister() {
    if (!("serviceWorker" in navigator)) {
      state.sw = "non supporté";
      log("Service worker non supporté : mises à jour par rechargement direct", "info");
      return Promise.resolve(null);
    }
    return navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      state.sw = "actif";
      log("Service worker enregistré · recherche de mise à jour", "ok");
      try { reg.update(); } catch (e) { }
      if (reg.waiting) {
        log("Version en attente détectée · activation immédiate", "ok");
        try { reg.waiting.postMessage("skip"); } catch (e) { }
      }
      reg.addEventListener("updatefound", function () {
        var nw = reg.installing;
        if (!nw) return;
        log("Téléchargement d'une nouvelle version du noyau…", "info");
        nw.addEventListener("statechange", function () {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            log("Nouvelle version installée · activation puis rechargement", "ok");
            try { nw.postMessage("skip"); } catch (e) { }
          }
        });
      });
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (reloading) return;
        reloading = true;
        log("Contrôleur mis à jour · rechargement du noyau", "ok");
        setTimeout(function () { location.reload(); }, 250);
      });
      return reg;
    }).catch(function (e) {
      state.sw = "indisponible";
      log("Service worker indisponible (" + e.message + ") · mises à jour par rechargement direct", "info");
      return null;
    });
  }

  /* Version publiée : manifeste, puis marqueur de build de la coquille. */
  function fetchRemote() {
    return fetch("version.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (r && r.ok) return r.json().then(function (j) {
          if (j && j.version) { state.source = "version.json"; return String(j.version); }
          return null;
        });
        return null;
      })
      .catch(function () { return null; })
      .then(function (v) {
        if (v) return v;
        return fetch("index.html?v=" + Date.now(), { cache: "no-store" })
          .then(function (r) { return r && r.ok ? r.text() : null; })
          .then(function (t) {
            if (!t) return null;
            var m = t.match(/__TK_BUILD\s*=\s*["']([0-9][0-9.]*)["']/);
            if (m) { state.source = "coquille index.html"; return m[1]; }
            return null;
          })
          .catch(function () { return null; });
      });
  }

  function check(manual) {
    state.status = "checking";
    state.checkedAt = Date.now();
    paint();
    log(manual ? "Vérification manuelle des mises à jour…" : "Vérification des mises à jour à l'ouverture…", "info");
    return fetchRemote().then(function (remote) {
      if (!remote) {
        state.offline = true;
        state.status = "local";
        state.source = null;
        log("Référence distante injoignable : noyau " + LOCAL + " conservé, service worker chargé de la mise à jour", "info");
        return swRegister();
      }
      state.offline = false;
      state.remote = remote;
      var prev = null;
      try { prev = localStorage.getItem(VKEY); } catch (e) { }
      var needUpdate = remote !== LOCAL;
      var firstBoot = prev !== LOCAL;
      if (needUpdate || firstBoot) {
        try { localStorage.setItem(VKEY, remote); } catch (e) { }
        var already = false;
        try { already = sessionStorage.getItem(RKEY) === "1"; } catch (e) { }
        if (already) {
          state.status = "local";
          log("Mise à jour déjà tentée sur cet onglet : noyau " + LOCAL + " conservé", "info");
          return swRegister();
        }
        try { sessionStorage.setItem(RKEY, "1"); } catch (e) { }
        state.status = "updating";
        log("Version publiée " + remote + " ≠ noyau chargé " + LOCAL + " : purge puis rechargement", "ok");
        paint();
        return purgeAll().then(function () {
          hardLock("mise à jour");
          location.replace(location.pathname + "?u=" + Date.now());
        });
      }
      state.status = "ready";
      state.applied = true;
      try { sessionStorage.removeItem(RKEY); localStorage.setItem(VKEY, LOCAL); } catch (e) { }
      log("Noyau à jour en version " + LOCAL + " · référence " + state.source, "ok");
      return swRegister();
    }).catch(function (e) {
      state.status = "local";
      state.offline = true;
      log("Contrôle de version interrompu (" + e.message + ") : noyau " + LOCAL + " conservé", "info");
      return swRegister();
    }).then(function () {
      paint();
      if (readyResolve) { var r = readyResolve; readyResolve = null; r(state); }
      return state;
    });
  }

  function statusLabel() {
    if (state.status === "ready") return "à jour";
    if (state.status === "checking") return "vérification…";
    if (state.status === "updating") return "mise à jour…";
    if (state.status === "local") return "noyau local";
    return "initialisation";
  }
  function statusPill() {
    if (state.status === "ready") return "on";
    if (state.status === "updating") return "admin";
    return "";
  }
  function panelHTML() {
    var h = [];
    h.push('<div class="card" id="upd-panel" style="border-color:#31d0ff">');
    h.push('<div class="row"><h2>🔄 Mises à jour à l\'ouverture</h2><div class="sp"></div>');
    h.push('<span class="pill ' + statusPill() + '">' + esc(statusLabel()) + '</span>');
    h.push('<span class="pill">noyau ' + esc(state.local) + '</span>');
    h.push('<span class="pill">' + (state.remote ? "publié " + esc(state.remote) : "publié —") + '</span>');
    h.push('<span class="pill">SW ' + esc(state.sw) + '</span></div>');
    h.push('<p class="mut" style="margin-top:.4rem">À chaque ouverture, la version publiée est comparée au noyau chargé — lue depuis <b>version.json</b>, ou à défaut depuis le marqueur de build de la coquille servie. Si elle diffère : caches purgés, service worker réinscrit, rechargement unique. Le mot de passe administrateur ou tiers reste exigé à chaque lancement.</p>');
    h.push('<div class="row" style="margin-top:.6rem">');
    h.push('<button class="btn sm" data-upd="check">🔍 Vérifier maintenant</button>');
    h.push('<button class="btn sm warn" data-upd="apply">↻ Appliquer et recharger</button>');
    h.push('<button class="btn sm ghost" data-upd="purge">🧹 Purger caches + SW</button>');
    h.push('<button class="btn sm bad" data-upd="lock">⎋ Verrouiller la session</button>');
    h.push('</div>');
    if (LOG.length) {
      h.push('<div class="scroll" style="margin-top:.6rem;max-height:22vh">');
      LOG.slice(-8).reverse().forEach(function (l) {
        var col = l.level === "ok" ? "#12e3b2" : l.level === "warn" ? "#ffb020" : l.level === "bad" ? "#ff4d5e" : "#7ba7bf";
        h.push('<div class="tiny" style="margin:.18rem 0;color:' + col + '">' + hhmm(l.t) + ' · ' + esc(l.msg) + '</div>');
      });
      h.push('</div>');
    }
    h.push('<p class="tiny" style="margin-top:.4rem">Dernier contrôle : ' + (state.checkedAt ? hhmm(state.checkedAt) : "—") +
      ' · référence : ' + esc(state.source || "cache local") + ' · verrou : ' + esc(hardLock.last || "armé") + '</p>');
    h.push('</div>');
    return h.join("");
  }
  function badge() {
    var top = document.querySelector("#app .top");
    if (!top) return;
    var b = top.querySelector("[data-upd-badge]");
    var txt = "v" + state.local + " · " + statusLabel();
    if (b) { b.textContent = txt; b.className = "pill " + statusPill(); return; }
    var brand = top.querySelector(".brand");
    var html = '<span class="pill ' + statusPill() + '" data-upd-badge title="État des mises à jour à l\'ouverture">' + esc(txt) + '</span>';
    if (brand && brand.nextSibling) brand.insertAdjacentHTML("afterend", html);
    else top.insertAdjacentHTML("afterbegin", html);
  }
  function mount() {
    var main = document.querySelector("#app main");
    if (!main) return;
    var old = document.getElementById("upd-panel");
    var html = panelHTML();
    var w = document.createElement("div");
    w.innerHTML = html;
    if (!w.firstChild) return;
    if (old) old.parentNode.replaceChild(w.firstChild, old);
    else main.insertBefore(w.firstChild, main.firstChild);
    badge();
  }
  function paint() {
    if (document.getElementById("upd-panel")) mount();
    else badge();
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var t = document.createElement("div");
    t.className = "toast" + (kind ? " " + kind : "");
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 300); }, 4000);
  }

  var lastTick = Date.now();
  function installLock() {
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") hardLock("arrière-plan");
      else { lastTick = Date.now(); unlockFlag(); }
    });
    try {
      document.addEventListener("webkitvisibilitychange", function () {
        if (document.webkitVisibilityState === "hidden") hardLock("arrière-plan");
      });
    } catch (e) { }
    window.addEventListener("pagehide", function () { hardLock("fermeture"); });
    window.addEventListener("unload", function () { hardLock("déchargement"); });
    document.addEventListener("freeze", function () { hardLock("suspension"); });
    document.addEventListener("resume", function () { hardLock("reprise"); });
    window.addEventListener("pageshow", function (e) {
      if (e && e.persisted) { hardLock("bfcache"); setTimeout(function () { location.reload(); }, 0); }
      else { lastTick = Date.now(); unlockFlag(); }
    });
    window.addEventListener("focus", function () {
      if (Date.now() - lastTick > 3000) hardLock("reprise APK");
      lastTick = Date.now();
    });
    setInterval(function () {
      var now = Date.now();
      if (now - lastTick > 8000) hardLock("veille");
      lastTick = now;
    }, 1000);
  }

  var attached = false;
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    var route = App.route.bind(App);
    var repaint = App.repaint.bind(App);
    App.route = function () { route(); mount(); };
    App.repaint = function () { repaint(); mount(); };
    mount();
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-upd]") : null;
    if (!el) return;
    var a = el.getAttribute("data-upd");
    if (a === "check") {
      check(true).then(function () {
        toast(state.status === "ready" ? "✅ Noyau à jour (" + state.local + ")" : "ℹ " + statusLabel(), state.status === "ready" ? "ok" : "warn");
      });
    } else if (a === "apply") {
      log("Application manuelle : purge puis rechargement", "ok");
      purgeAll().then(function () { hardLock("mise à jour manuelle"); location.replace(location.pathname + "?u=" + Date.now()); });
    } else if (a === "purge") {
      purgeAll().then(function () { toast("🧹 Caches purgés et service workers désinscrits", "ok"); mount(); });
    } else if (a === "lock") {
      hardLock("verrou manuel");
      toast("🔒 Session verrouillée — mot de passe requis", "ok");
    }
  });

  scrub();
  window.__TK_BUILD = LOCAL;
  window.__TK_SCRUB = scrub;
  window.__TK_LOCK = hardLock;
  installLock();
  log("Garde d'ouverture armée · version locale " + LOCAL, "info");
  try { sessionStorage.setItem(LKEY, "1"); } catch (e) { }
  check(false);
  setTimeout(function () { if (readyResolve) { var r = readyResolve; readyResolve = null; r(state); } }, 7000);
  (function wait() {
    if (window.App && App.route) attach();
    else setTimeout(wait, 90);
  })();

  return {
    LOCAL: LOCAL, state: state, ready: ready,
    check: check, log: log, logs: function () { return LOG.slice(); },
    lock: hardLock, scrub: scrub, purge: purgeAll,
    mount: mount, attach: attach, statusLabel: statusLabel,
    stats: function () { return { local: LOCAL, remote: state.remote, status: state.status, sw: state.sw, source: state.source, entries: LOG.length }; }
  };
})();
