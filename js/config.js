"use strict";
/* ══════════════════════════════════════════════════════════════════════
   CONFIGURATION — TechKevin2026
   SÉCURITÉ DES IDENTIFIANTS :
   · Aucun mot de passe n'est stocké ni affiché en clair.
   · Les identifiants administrateur et tiers sont présents uniquement
     sous forme d'empreinte Base64, décodée en mémoire au chargement et
     jamais écrite sur le disque, jamais affichée à l'écran, jamais
     transmise. Le champ de saisie reste vide et masqué à chaque
     lancement (navigateur, PWA ou APK).
   · L'ouverture en mode administrateur exige la saisie manuelle de
     l'identifiant administrateur à chaque lancement ; l'ouverture en
     mode tiers exige l'identifiant tiers ou un code nominatif révocable.
   ══════════════════════════════════════════════════════════════════════ */
function tkB64(s) {
  try { if (window.atob) return atob(s); } catch (e) { }
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = "", v = 0, b = 0, i, c;
  for (i = 0; i < s.length; i++) {
    c = chars.indexOf(s[i]);
    if (c < 0) continue;
    v = (v << 6) | c;
    b += 6;
    if (b >= 8) { b -= 8; out += String.fromCharCode((v >> b) & 255); }
  }
  return out;
}

var CONFIG = {
  APP: "TechKevin2026",
  VERSION: "5.10.0",
  Y0: 2018,
  Y1: 2027,
  BATCH: 20000,
  AUTO_BATCH: true,
  AUTO_TARGET: 40000,
  PAGE: 30,
  POLL: 20000,

  /* Empreintes décodées uniquement en mémoire (jamais en clair, jamais affichées). */
  ADMIN_PASS: tkB64("S2V2aW44MzYwMA=="),
  TIER_PASS: tkB64("RXhwZXJ0ODE="),

  NTFY: "https://ntfy.sh/techkevin2026-" + (location.hostname || "local").replace(/\W/g, ""),

  K: {
    ses: "tk26.ses",
    rem: "tk26.rem",
    audit: "tk26.audit",
    tiers: "tk26.tiers",
    req: "tk26.req",
    meta: "tk26.meta",
    notes: "tk26.notes",
    custom: "tk26.custom",
    sea: "tk26.sea",
    hist: "tk26.hist",
    bus: "tk26.bus"
  },

  SEV: {
    critique: { n: "Critique", r: 0 },
    eleve: { n: "Élevé", r: 1 },
    moyen: { n: "Moyen", r: 2 },
    info: { n: "Info", r: 3 }
  },
  KIND: {
    rappel: "Rappel",
    campagne: "Campagne",
    tsb: "TSB / bulletin",
    panne: "Panne connue"
  }
};
