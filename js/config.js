"use strict";
const CONFIG = {
  APP:"TechKevin2026", VERSION:"3.0.0", SCHEMA:3,
  Y0:2018, Y1:2027,
  BATCH:20000, AUTO_BATCH:true, AUTO_TARGET:60000,
  PAGE:40, POLL:20000,
  ADMIN_PASS:"Kevin83600", TIER_PASS:"expert",
  NTFY:"https://ntfy.sh/techkevin2026-" + (location.hostname||"local").replace(/\W/g,""),
  REMOTE:[
    {id:"auto-diagnostic", api:"https://api.github.com/repos/expertkevin06-cell/auto-diagnostic/contents/app.js",
     raw:"https://raw.githubusercontent.com/expertkevin06-cell/auto-diagnostic/main/app.js"},
    {id:"V2newprojet2026", api:"https://api.github.com/repos/expertkevin06-cell/V2newprojet2026/contents/data.js",
     raw:"https://raw.githubusercontent.com/expertkevin06-cell/V2newprojet2026/main/data.js"}
  ],
  K:{
    ses:"tk3.ses", rem:"tk3.rem", audit:"tk3.audit", tiers:"tk3.tiers", req:"tk3.req",
    cards:"tk3.cards", meta:"tk3.meta", notes:"tk3.notes", views:"tk3.views",
    custom:"tk3.custom", sea:"tk3.sea", hist:"tk3.hist", ext:"tk3.ext"
  },
  SEV:{critique:{n:"Critique",r:0},eleve:{n:"Élevé",r:1},moyen:{n:"Moyen",r:2},info:{n:"Info",r:3}},
  KIND:{rappel:"Rappel",campagne:"Campagne",tsb:"TSB / bulletin",panne:"Panne connue"}
};
