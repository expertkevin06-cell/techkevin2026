"use strict";
var CONFIG = {
  APP: "TechKevin2026",
  VERSION: "5.1.0",
  Y0: 2018,
  Y1: 2027,
  BATCH: 20000,
  AUTO_BATCH: true,
  AUTO_TARGET: 40000,
  PAGE: 30,
  POLL: 20000,
  ADMIN_PASS: "Kevin83600",
  TIER_PASS: "Expert83",
  NTFY: "https://ntfy.sh/techkevin2026-" + (location.hostname || "local").replace(/\W/g, ""),
  K: {
    ses: "tk26.ses", rem: "tk26.rem", audit: "tk26.audit", tiers: "tk26.tiers", req: "tk26.req",
    meta: "tk26.meta", notes: "tk26.notes", custom: "tk26.custom", sea: "tk26.sea", hist: "tk26.hist", bus: "tk26.bus"
  },
  SEV: { critique: { n: "Critique", r: 0 }, eleve: { n: "Élevé", r: 1 }, moyen: { n: "Moyen", r: 2 }, info: { n: "Info", r: 3 } },
  KIND: { rappel: "Rappel", campagne: "Campagne", tsb: "TSB / bulletin", panne: "Panne connue" }
};
