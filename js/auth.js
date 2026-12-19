"use strict";
/* ══════════════════════════════════════════════════════════════════════
   AUTHENTIFICATION — mot de passe exigé à CHAQUE lancement.
   · Administrateur : Kevin83600  (accès total + persistance locale)
   · Tiers          : Expert83    (consultation stricte, aucune extraction)
   · Codes nominatifs TIER-XXXXXX (consultation stricte, révocables)
   Aucune session, aucun jeton, aucune empreinte de connexion n'est
   conservé sur l'appareil : tout reload redemande le mot de passe.
   ══════════════════════════════════════════════════════════════════════ */
var Auth = (function () {
  var AH = null, TH = null;
  function fnv(t) { var h = 5381, s = String(t); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return "fnv" + (h >>> 0).toString(16); }
  function sha(t) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t))).then(function (b) {
        return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
      }).catch(function () { return fnv(t); });
    }
    return Promise.resolve(fnv(t));
  }
  function init() {
    if (AH && TH) return Promise.resolve();
    return sha(CONFIG.ADMIN_PASS).then(function (h) { AH = h; return sha(CONFIG.TIER_PASS); }).then(function (h) { TH = h; });
  }
  function verifyAdmin(p) { return init().then(function () { return sha(p); }).then(function (h) { return h === AH; }); }
  function verifyTier(p) { return init().then(function () { return sha(p); }).then(function (h) { return h === TH; }); }

  /* Le second argument (mémorisation) est accepté mais ignoré : plus
     aucune session n'est persistée, le mot de passe est redemandé à
     chaque lancement. */
  function loginAdmin(p, rem) {
    return verifyAdmin(p).then(function (ok) {
      if (!ok) return false;
      Session.set({ role: "admin", name: "Administrateur", at: Date.now() });
      Store.del(CONFIG.K.rem);
      Store.audit("LOGIN", "admin (session volatile)");
      return true;
    });
  }
  function loginTier(p) {
    return verifyTier(p).then(function (ok) {
      if (!ok) return false;
      Session.set({ role: "tier", name: "Tiers · consultation stricte", at: Date.now() });
      Store.audit("LOGIN", "tier (session volatile)");
      return true;
    });
  }
  /* Plus de connexion automatique : retourne toujours faux. */
  function auto() {
    Store.del(CONFIG.K.rem);
    return Promise.resolve(false);
  }
  function forget() { Store.del(CONFIG.K.rem); }
  function logout() { Session.clear(); Store.audit("LOGOUT", ""); }

  function tiers() { return Store.read(CONFIG.K.tiers, []); }
  function requests() { return Store.read(CONFIG.K.req, []); }
  function request(name, note) {
    var ref = "REQ-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    var l = requests(); l.unshift({ ref: ref, name: name, note: note, status: "pending", at: Date.now() });
    Store.write(CONFIG.K.req, l.slice(0, 200));
    if (window.Bus) Bus.publish({ type: "req", ref: ref, name: name, note: note });
    Store.audit("REQUEST", ref); return ref;
  }
  function decide(ref, ok) {
    var l = requests(), r = null;
    for (var i = 0; i < l.length; i++) if (l[i].ref === ref) { r = l[i]; break; }
    if (!r) return null;
    r.status = ok ? "granted" : "denied"; r.at = Date.now();
    var code = null;
    if (ok) {
      code = "TIER-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      var t = tiers(); t.unshift({ code: code, name: r.name, ref: ref, active: true, at: Date.now() });
      Store.write(CONFIG.K.tiers, t); r.code = code;
    }
    Store.write(CONFIG.K.req, l);
    if (window.Bus) Bus.publish({ type: "dec", ref: ref, status: r.status, code: code });
    Store.audit("DECIDE", ref + "=" + r.status); return { ref: ref, status: r.status, code: code };
  }
  function revoke(code) {
    var t = tiers(), x = null;
    for (var i = 0; i < t.length; i++) if (t[i].code === code) { x = t[i]; break; }
    if (x) { x.active = false; Store.write(CONFIG.K.tiers, t); }
    if (window.Bus) Bus.publish({ type: "dec", ref: x ? x.ref : code, status: "revoked", code: code });
    Store.audit("REVOKE", code);
  }
  function toggle(code) {
    var t = tiers();
    for (var i = 0; i < t.length; i++) if (t[i].code === code) { t[i].active = !t[i].active; break; }
    Store.write(CONFIG.K.tiers, t);
  }
  function loginCode(code) {
    code = String(code || "").trim().toUpperCase();
    var t = tiers(), x = null;
    for (var i = 0; i < t.length; i++) if (t[i].code === code && t[i].active) { x = t[i]; break; }
    if (!x) return false;
    Session.set({ role: "tier", name: x.name, code: code, at: Date.now() });
    Store.audit("LOGIN", "code " + code + " (session volatile)");
    return true;
  }
  return {
    init: init, verifyAdmin: verifyAdmin, verifyTier: verifyTier,
    loginAdmin: loginAdmin, loginTier: loginTier, loginCode: loginCode,
    auto: auto, forget: forget, logout: logout,
    tiers: tiers, requests: requests, request: request, decide: decide, revoke: revoke, toggle: toggle
  };
})();
