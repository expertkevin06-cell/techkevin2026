"use strict";
/* ══════════════════════════════════════════════════════════════════════
   PROPRIÉTÉ TECHNOLOGIQUE · AUTO-VÉRIFICATION D'ATTRIBUTION · MÉGA-BASE
   · Attribution jugée sur l'IDENTITÉ de la panne (titre, symptômes,
     pièces), jamais sur le protocole de réparation.
   · Un code moteur n'est un signal de propriété que s'il ressemble à un
     code : chiffre présent, ou acronyme long non linguistique.
   · Codes appariés par séquence de tokens maximale (« LEAP 3 » ≠ « LEAP »).
   · Intersection vide de détenteurs :
       – fiche déclarée sur une marque  → RÉATTRIBUÉE aux détenteurs réels ;
       – signaux contradictoires        → attribution conservée, relâchée ;
       – aucune marque déclarée         → non attribuable, écartée.
   · Fiche machine portant une technologie étrangère : régénérée sur place.
   ══════════════════════════════════════════════════════════════════════ */
var Tech = (function () {
  var norm = DATA.norm;
  var ENGINES = DATA.ENGINES;
  var BRANDS = DATA.BRANDS;
  var NAME = {};
  BRANDS.forEach(function (b) { NAME[b.id] = b.name; });

  function nameOf(id) { return NAME[id] || id; }
  function keepIds(list) { return list.filter(function (x) { return !!NAME[x]; }); }
  function nf(n) { return Number(n || 0).toLocaleString("fr-FR"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;";
      if (c === "<") return "&lt;";
      if (c === ">") return "&gt;";
      if (c === '"') return "&quot;";
      return "&#39;";
    });
  }

  var REF = [
    { k: "dsg", n: "DSG / S-tronic", b: ["volkswagen", "audi", "skoda", "seat", "cupra"], o: "bva", re: /\bdsg\b|dq ?(200|250|381|500)|s[ -]?tronic/ },
    { k: "powershift", n: "PowerShift DPS6", b: ["ford"], o: "bva", re: /powershift|\bdps6\b/ },
    { k: "xtronic", n: "CVT Xtronic / JATCO", b: ["nissan", "mitsubishi"], o: "bva", re: /xtronic|jatco|ns[ -]?3/ },
    { k: "eat", n: "EAT6 / EAT8 Aisin", b: ["peugeot", "citroen", "ds", "opel"], o: "bva", re: /\beat ?[68]\b/ },
    { k: "edc", n: "EDC / DC4", b: ["renault", "dacia", "alpine", "nissan"], o: "bva", re: /\bedc\b|\bdc4\b/ },
    { k: "ecvt", n: "e-CVT planétaire", b: ["toyota", "lexus"], o: "bva", re: /e[ -]?cvt/ },
    { k: "zf8", n: "ZF 8HP", b: ["bmw", "jaguar", "land-rover", "alfa-romeo", "jeep"], o: "bva", re: /zf ?8hp|8hp ?(45|50|70)/ },
    { k: "eb2", n: "EB2 / PureTech", b: ["peugeot", "citroen", "ds", "opel", "fiat", "alfa-romeo", "jeep"], o: "dist", f: ["Essence", "Hybride"], re: /\beb2|puretech/ },
    { k: "dv5", n: "DV5 BlueHDi", b: ["peugeot", "citroen", "ds", "opel"], o: "dist", f: ["Diesel"], re: /\bdv5|bluehdi/ },
    { k: "dw10", n: "DW10 BlueHDi 2.0", b: ["peugeot", "citroen", "ds", "opel"], o: "meca", f: ["Diesel"], re: /\bdw10/ },
    { k: "ep6", n: "EP6 Prince / THP", b: ["peugeot", "citroen", "ds", "mini", "bmw"], o: "dist", f: ["Essence"], re: /\bep6|\bprince\b|\bthp\b/ },
    { k: "h5ft", n: "H5Ft 1.2 TCe", b: ["renault", "dacia", "nissan"], o: "meca", f: ["Essence"], re: /h5ft/ },
    { k: "h5ht", n: "H5Ht / M282", b: ["renault", "dacia", "alpine", "nissan", "mercedes"], o: "dist", f: ["Essence", "Hybride"], re: /h5ht|\bm282\b/ },
    { k: "k9k", n: "K9K 1.5 dCi", b: ["renault", "dacia", "nissan", "mercedes", "suzuki"], o: "inj", f: ["Diesel"], re: /\bk9k\b/ },
    { k: "m9r", n: "M9R 2.0 dCi", b: ["renault", "opel", "nissan", "fiat"], o: "meca", f: ["Diesel"], re: /\bm9r\b/ },
    { k: "hr12", n: "HR12 / HR13", b: ["renault", "dacia", "alpine", "nissan"], o: "meca", re: /\bhr1[23]\b/ },
    { k: "b47", n: "BMW B47", b: ["bmw", "mini"], o: "dist", f: ["Diesel"], re: /\bb47\b/ },
    { k: "b38", n: "BMW B38 / B48 / B58", b: ["bmw", "mini"], o: "meca", re: /\bb(38|48|58)\b/ },
    { k: "n47", n: "BMW N47", b: ["bmw", "mini"], o: "dist", f: ["Diesel"], re: /\bn47\b/ },
    { k: "om654", n: "Mercedes OM654 / OM651", b: ["mercedes"], o: "depol", f: ["Diesel"], re: /\bom65[14]/ },
    { k: "m254", n: "Mercedes M254 / M264", b: ["mercedes"], o: "meca", re: /\bm2(54|64)\b/ },
    { k: "m139", n: "Mercedes-AMG M139", b: ["mercedes"], o: "meca", f: ["Essence"], re: /\bm139\b/ },
    { k: "ea888", n: "VAG EA888 / EA288", b: ["volkswagen", "audi", "skoda", "seat", "cupra"], o: "meca", re: /\bea ?(888|288|897)\b/ },
    { k: "ecoboost", n: "Ford EcoBoost", b: ["ford"], o: "dist", f: ["Essence", "Hybride"], re: /ecoboost/ },
    { k: "ecoblue", n: "Ford EcoBlue Panther", b: ["ford"], o: "dist", f: ["Diesel"], re: /ecoblue|\bpanther\b/ },
    { k: "skyactiv", n: "Mazda Skyactiv", b: ["mazda"], o: "meca", re: /skyactiv/ },
    { k: "boxer", n: "Subaru Boxer / e-Boxer", b: ["subaru", "toyota"], o: "meca", re: /e[ -]?boxer|\bfb2[05]\b|\bfa24\b/ },
    { k: "vtec", n: "Honda VTEC / i-MMD", b: ["honda"], o: "meca", re: /vtec|i[ -]?mmd|\bl15|\bk20c|\blfb\b|\bleb\b/ },
    { k: "etnga", n: "e-TNGA", b: ["toyota", "lexus", "subaru"], o: "train", f: ["Électrique"], re: /e[ -]?tnga/ },
    { k: "egmp", n: "E-GMP / ICCU", b: ["hyundai", "kia", "genesis"], o: "charge", f: ["Électrique"], re: /e[ -]?gmp|\biccu\b/ },
    { k: "theta", n: "Theta II / G4FJ", b: ["hyundai", "kia"], o: "meca", f: ["Essence", "Hybride"], re: /\btheta\b|g4(fj|kh|kj)/ },
    { k: "smartstream", n: "Smartstream T-GDi", b: ["hyundai", "kia", "genesis"], o: "meca", re: /smartstream|g3l[ac]|g4l[ef]|g4f[pt]|g4kr/ },
    { k: "meb", n: "MEB / APP310-APP550", b: ["volkswagen", "audi", "skoda", "cupra", "ford"], o: "bhv", f: ["Électrique"], re: /\bmeb\b|app ?(310|550)|\bicas\b/ },
    { k: "ppe", n: "PPE 800 V", b: ["audi", "porsche"], o: "charge", f: ["Électrique"], re: /\bppe\b/ },
    { k: "j1", n: "J1 800 V", b: ["audi", "porsche"], o: "charge", f: ["Électrique"], re: /\bj1\b|e[ -]?tron gt|taycan/ },
    { k: "stla", n: "STLA Medium / Large", b: ["peugeot", "citroen", "ds", "opel", "fiat", "alfa-romeo", "jeep"], o: "charge", f: ["Électrique", "Hybride"], re: /\bstla\b/ },
    { k: "ingenium", n: "JLR Ingenium / AJ133", b: ["jaguar", "land-rover"], o: "dist", re: /ingenium|\baj133\b/ },
    { k: "multijet", n: "Fiat MultiJet / T-Jet", b: ["fiat", "alfa-romeo", "jeep", "opel"], o: "inj", re: /multijet|t[ -]?jet|firefly|\bf1c\b|\bjtd/ },
    { k: "gm", n: "GM LT2 / Ultium", b: ["chevrolet"], o: "meca", re: /\blt2\b|ultium|\bbev[23]\b/ },
    { k: "tesla", n: "Tesla Autopilot / MCU", b: ["tesla"], o: "adas", f: ["Électrique"], re: /autopilot|\bfsd\b|\bmcu|plaid/ },
    { k: "blade", n: "BYD Blade / CTB / DM-i", b: ["byd"], o: "bhv", re: /\bblade\b|\bctb\b|dm[ -]?i/ },
    { k: "mg", n: "MG MSP / iSMART", b: ["mg"], o: "ota", re: /\bmsp\b|ismart/ },
    { k: "cameleon", n: "Renault Caméléon", b: ["renault"], o: "charge", f: ["Électrique"], re: /cameleon/ },
    { k: "volvo", n: "Volvo SPA2 / CMA", b: ["volvo", "polestar", "lynk-co", "zeekr"], o: "bhv", re: /\bspa2\b|\bcma\b/ },
    { k: "leap", n: "Leapmotor LEAP 3", b: ["leapmotor"], o: "bhv", re: /leap ?3/ },
    { k: "nio", n: "NIO NT2", b: ["nio"], o: "bhv", re: /\bnt2\b/ },
    { k: "chery", n: "Chery E0X / SQRF4J16", b: ["omoda", "jaecoo"], o: "meca", re: /\be0x\b|sqrf4j16/ },
    { k: "xiaomi", n: "Xiaomi V6 / V8s", b: ["xiaomi"], o: "bhv", f: ["Électrique"], re: /\bv8s\b|\bv6s\b/ },
    { k: "seres", n: "Seres DE-i EREV", b: ["seres"], o: "bhv", re: /\bde[ -]?i\b/ }
  ];
  REF.forEach(function (t) { t.b = keepIds(t.b); });
  var BYKEY = {};
  REF.forEach(function (t) { BYKEY[t.k] = t; });

  var STOP = {
    electrique: 1, hybride: 1, hybrid: 1, turbo: 1, kwh: 1, dual: 1, long: 1, range: 1,
    standard: 1, performance: 1, pro: 1, max: 1, gt: 1, gti: 1, gtx: 1, gte: 1, rs: 1,
    quattro: 1, awd: 1, rwd: 1, electric: 1, essence: 1, diesel: 1, gpl: 1, phev: 1,
    mhev: 1, hev: 1, bev: 1, erev: 1, base: 1, plus: 1, grand: 1, grande: 1, new: 1,
    city: 1, cross: 1, sport: 1, touring: 1, limited: 1, premium: 1, urban: 1, active: 1,
    allure: 1, style: 1, line: 1, pack: 1, edition: 1, first: 1, launch: 1, single: 1,
    twin: 1, quad: 1, blue: 1, power: 1, tech: 1, type: 1, courroie: 1, humide: 1,
    chaine: 1, tendeur: 1, allongement: 1, distribution: 1, kit: 1, galets: 1, serie: 1
  };
  var WORD = {
    en: 1, de: 1, des: 1, le: 1, la: 1, les: 1, et: 1, ou: 1, un: 1, une: 1, du: 1,
    dans: 1, sur: 1, avec: 1, pour: 1, par: 1, plus: 1, mode: 1, sans: 1, sous: 1,
    vers: 1, est: 1, ses: 1, son: 1, sa: 1, aux: 1, au: 1, ce: 1, cet: 1, cette: 1,
    ces: 1, qui: 1, que: 1, dont: 1, ne: 1, pas: 1, peu: 1, trop: 1, tres: 1, tout: 1,
    tous: 1, toute: 1, toutes: 1, bien: 1, comme: 1, chaque: 1, entre: 1, contre: 1,
    depuis: 1, pendant: 1, avant: 1, apres: 1, aussi: 1, autre: 1, autres: 1, leur: 1,
    leurs: 1, meme: 1, memes: 1, moins: 1, beaucoup: 1, elle: 1, elles: 1, il: 1,
    ils: 1, je: 1, nous: 1, vous: 1, on: 1, lors: 1, puis: 1, donc: 1, ainsi: 1,
    huile: 1, charge: 1, pression: 1, pompe: 1, frein: 1, freins: 1, disque: 1,
    disques: 1, liquide: 1, filtre: 1, batterie: 1, moteur: 1, boite: 1, bruit: 1,
    fumee: 1, odeur: 1, chaud: 1, froid: 1, perte: 1, puissance: 1, essai: 1,
    controle: 1, mesure: 1, test: 1, analyse: 1, remplacement: 1, nettoyage: 1
  };

  function codeSignal(toks) {
    var joined = toks.join("");
    if (/[0-9]/.test(joined)) return true;
    if (toks.length !== 1) return false;
    var w = toks[0];
    if (w.length < 4) return false;
    if (WORD[w]) return false;
    if (STOP[w]) return false;
    return true;
  }

  var CODE_SEQ = {};
  var LABEL_OWN = {};
  ENGINES.forEach(function (e) {
    var toks = norm(e.code).split(/\s+/).filter(Boolean);
    if (toks.length && codeSignal(toks)) {
      var first = toks[0];
      if (!CODE_SEQ[first]) CODE_SEQ[first] = [];
      var entry = null;
      for (var i = 0; i < CODE_SEQ[first].length; i++) {
        if (CODE_SEQ[first][i].toks.join(" ") === toks.join(" ")) { entry = CODE_SEQ[first][i]; break; }
      }
      if (!entry) { entry = { toks: toks, own: [] }; CODE_SEQ[first].push(entry); }
      if (entry.own.indexOf(e.brand) < 0) entry.own.push(e.brand);
    }
    norm(e.label).split(/\s+/).forEach(function (w) {
      if (w.length < 4) return;
      if (STOP[w] || WORD[w]) return;
      if (/^[0-9]+$/.test(w)) return;
      if (!LABEL_OWN[w]) LABEL_OWN[w] = {};
      LABEL_OWN[w][e.brand] = 1;
    });
  });
  Object.keys(CODE_SEQ).forEach(function (f) {
    CODE_SEQ[f].sort(function (a, b) { return b.toks.length - a.toks.length; });
  });

  function matchCodes(toks) {
    var res = [], i = 0;
    while (i < toks.length) {
      var cands = CODE_SEQ[toks[i]];
      var hit = null;
      if (cands) {
        for (var j = 0; j < cands.length; j++) {
          var cd = cands[j];
          if (i + cd.toks.length > toks.length) continue;
          var ok = true;
          for (var k = 0; k < cd.toks.length; k++) {
            if (toks[i + k] !== cd.toks[k]) { ok = false; break; }
          }
          if (ok) { hit = cd; break; }
        }
      }
      if (hit) { res.push(hit.own); i += hit.toks.length; }
      else i++;
    }
    return res;
  }

  function keysOf(m) { return Object.keys(m || {}); }
  function inter(sets) {
    var live = sets.filter(function (s) { return Array.isArray(s); });
    if (!live.length) return null;
    var out = live[0].slice();
    for (var i = 1; i < live.length; i++) {
      var nx = live[i];
      out = out.filter(function (x) { return nx.indexOf(x) >= 0; });
    }
    return out;
  }

  var MEMO = {};
  var MEMO_N = 0;
  function info(text) {
    var key = text || "";
    var hit = MEMO[key];
    if (hit) return hit;
    var t = norm(key);
    var toks = t.split(/\s+/).filter(Boolean);
    var keys = [], notes = [], techOwners = [], fuels = [], organs = [];
    for (var i = 0; i < REF.length; i++) {
      var r = REF[i];
      if (!r.re.test(t)) continue;
      keys.push(r.k);
      notes.push(r.n);
      techOwners.push(r.b);
      if (r.f) fuels.push(r.f);
      if (r.o) organs.push(r.o);
    }
    var codeOwners = matchCodes(toks);
    var labelOwners = [];
    for (var k = 0; k < toks.length; k++) {
      var lo = LABEL_OWN[toks[k]];
      if (lo) labelOwners.push(keysOf(lo));
    }
    var res = {
      keys: keys,
      notes: notes,
      owners: inter([inter(techOwners), inter(codeOwners), inter(labelOwners)]),
      fuels: fuels.length ? inter(fuels) : null,
      organs: organs.length ? organs : null,
      codes: codeOwners.length,
      labels: labelOwners.length
    };
    if (MEMO_N > 20000) { MEMO = {}; MEMO_N = 0; }
    MEMO[key] = res;
    MEMO_N++;
    return res;
  }

  function canon(c) {
    var t = String(c.title || "");
    var i = t.indexOf(" — ");
    var head = i > 0 ? t.slice(0, i) : t;
    return norm(head) + "|" + norm(c.sym || "");
  }
  function identity(c) { return [c.title, c.sym, c.parts].join(" "); }
  function analyze(c) { return info(c.origin === "gen" ? canon(c) : identity(c)); }

  function foreignTo(i, brands) {
    if (!Array.isArray(i.owners)) return false;
    if (!i.owners.length) return true;
    if (!brands || !brands.length) return false;
    for (var q = 0; q < brands.length; q++) {
      if (i.owners.indexOf(brands[q]) < 0) return true;
    }
    return false;
  }
  function allows(c, e) {
    if (c.blocked) return false;
    if (Array.isArray(c.owners)) {
      if (!c.owners.length) return false;
      if (c.owners.indexOf(e.brand) < 0) return false;
    }
    if (Array.isArray(c.ownerFuels) && c.ownerFuels.length && c.ownerFuels.indexOf(e.fuel) < 0) return false;
    return true;
  }
  function modeAllowed(text, e) {
    var i = info(text);
    if (Array.isArray(i.owners)) {
      if (!i.owners.length) return false;
      if (i.owners.indexOf(e.brand) < 0) return false;
    }
    if (Array.isArray(i.fuels) && i.fuels.length && i.fuels.indexOf(e.fuel) < 0) return false;
    return true;
  }

  function regenerate(c) {
    if (c.origin !== "gen") return false;
    if (typeof c.idx !== "number") return false;
    if (!window.Engine || typeof Engine.generate !== "function") return false;
    var rep = Engine.generate(1, c.idx);
    if (!rep || !rep.length) return false;
    var id = c.id, r = rep[0];
    for (var k in r) { if (Object.prototype.hasOwnProperty.call(r, k)) c[k] = r[k]; }
    c.id = id;
    c._nt = null;
    c._hay = null;
    return true;
  }

  function sanitize(c) {
    var changed = false;
    var why = [];
    var before = {
      brands: (c.brands || []).slice(),
      fuels: (c.fuels || []).slice(),
      blocked: !!c.blocked,
      fixNote: c.fixNote,
      blockReason: c.blockReason,
      relaxed: !!c.relaxed
    };
    var i = analyze(c);

    if (foreignTo(i, c.brands) && regenerate(c)) {
      changed = true;
      why.push("Technologie étrangère à la motorisation · fiche régénérée sur le même index");
      i = analyze(c);
    }

    c.tech = i.keys;
    c.techNotes = i.notes;

    if (Array.isArray(i.owners)) {
      c.owners = i.owners;
      var declared = c.brands || [];
      var next = declared.length
        ? declared.filter(function (b) { return i.owners.indexOf(b) >= 0; })
        : i.owners.slice();
      if (next.length) {
        var diff = next.length !== declared.length;
        if (!diff) {
          for (var q = 0; q < next.length; q++) { if (declared[q] !== next[q]) { diff = true; break; } }
        }
        if (diff) {
          c.brands = next;
          changed = true;
          if (declared.length) {
            var out = declared.filter(function (b) { return next.indexOf(b) < 0; });
            why.push("Marques étrangères retirées : " + out.map(nameOf).join(", "));
          } else {
            why.push("Restriction aux détenteurs : " + next.map(nameOf).join(", "));
          }
        }
        if (c.blocked) { c.blocked = false; c.blockReason = ""; changed = true; why.push("Blocage levé : attribution cohérente"); }
        if (c.relaxed) { c.relaxed = false; changed = true; }
      } else if (i.owners.length && declared.length) {
        /* Déclaration hors détenteurs réels : la fiche décrit un composant
           propriétaire → on la réattribue aux détenteurs de ce composant. */
        c.brands = i.owners.slice();
        c.targets = [];
        c.famIds = [];
        c.engKeys = [];
        c.scope = "brand";
        c.blocked = false;
        c.blockReason = "";
        c.relaxed = false;
        changed = true;
        why.push("Réattribuée aux détenteurs réels du composant : " + i.owners.map(nameOf).join(", "));
      } else if (!i.owners.length && declared.length) {
        /* Signaux de propriété contradictoires (deux technologies disjointes
           citées) : l'attribution documentée est conservée, contrainte relâchée. */
        c.owners = null;
        c.relaxed = true;
        c.blocked = false;
        c.blockReason = "";
        changed = true;
        why.push("Signaux de propriété contradictoires — attribution conservée sur la déclaration documentée");
      } else {
        if (!c.blocked) { c.blocked = true; changed = true; }
        var reason = "Aucune marque déclarée et aucun détenteur commun identifiable";
        if (c.blockReason !== reason) { c.blockReason = reason; changed = true; }
        why.push(reason);
      }
    } else {
      if (c.blocked) { c.blocked = false; c.blockReason = ""; changed = true; why.push("Blocage obsolète levé"); }
      if (c.relaxed) { c.relaxed = false; changed = true; }
      if (!c.owners) c.owners = null;
    }

    if (Array.isArray(i.fuels) && i.fuels.length) {
      c.ownerFuels = i.fuels;
      if (c.fuels && c.fuels.length) {
        var f = c.fuels.filter(function (x) { return i.fuels.indexOf(x) >= 0; });
        if (f.length !== c.fuels.length) {
          c.fuels = f;
          changed = true;
          why.push("Énergies incompatibles retirées");
        }
      }
      if (c.fuel && i.fuels.indexOf(c.fuel) < 0 && !c.blocked) {
        c.blocked = true;
        changed = true;
        c.blockReason = "Énergie " + c.fuel + " incompatible avec la technologie";
        why.push(c.blockReason);
      }
    } else {
      c.ownerFuels = null;
    }

    if (changed) c.fixNote = why.join(" · ");
    else if (c.fixNote && !c.blocked && !c.relaxed) { c.fixNote = ""; changed = true; }
    return { changed: changed, why: why, before: before, info: i };
  }

  var MAXV = 400;
  function audit(cards) {
    var res = {
      total: cards.length, cited: 0, violations: [], violationCount: 0,
      blocked: [], blockedCount: 0, fixed: 0, relaxed: 0, byTech: {}, byBrand: {}
    };
    for (var n = 0; n < cards.length; n++) {
      var c = cards[n];
      var i = analyze(c);
      if (i.keys.length) {
        res.cited++;
        for (var q = 0; q < i.keys.length; q++) {
          res.byTech[i.keys[q]] = (res.byTech[i.keys[q]] || 0) + 1;
        }
      }
      if (c.fixNote) res.fixed++;
      if (c.relaxed) res.relaxed++;
      if (c.blocked) {
        res.blockedCount++;
        if (res.blocked.length < MAXV) {
          res.blocked.push({ id: c.id, title: c.title, sev: c.sev, reason: c.blockReason || c.fixNote || "non attribuable" });
        }
        continue;
      }
      if (c.relaxed) continue;
      if (!Array.isArray(i.owners)) continue;
      var declared = c.brands || [];
      var foreign = declared.filter(function (b) { return i.owners.indexOf(b) < 0; });
      var unrestricted = !declared.length && i.owners.length > 0;
      if (foreign.length || unrestricted || !i.owners.length) {
        res.violationCount++;
        for (var z = 0; z < foreign.length; z++) {
          res.byBrand[foreign[z]] = (res.byBrand[foreign[z]] || 0) + 1;
        }
        if (res.violations.length < MAXV) {
          res.violations.push({
            id: c.id, title: c.title, sev: c.sev,
            tech: i.notes.join(" · ") || i.keys.join(", "),
            declared: declared.map(nameOf), owners: i.owners.map(nameOf),
            kind: !i.owners.length ? "contradiction" : (unrestricted ? "non restreinte" : "marque étrangère"),
            foreign: foreign.map(nameOf)
          });
        }
      }
    }
    return res;
  }

  function report(a) {
    var L = [];
    L.push("TechKevin2026 — audit d'attribution des pannes");
    L.push(new Date().toLocaleString("fr-FR"));
    L.push("Fiches analysées : " + a.total);
    L.push("Fiches citant une technologie propriétaire : " + a.cited);
    L.push("Infractions d'attribution : " + a.violationCount);
    L.push("Fiches non attribuables : " + a.blockedCount);
    L.push("Fiches réattribuées : " + a.fixed);
    L.push("Attributions relâchées (signaux contradictoires) : " + (a.relaxed || 0));
    L.push("");
    if (a.violations.length) {
      L.push("INFRACTIONS (extrait)");
      a.violations.slice(0, 120).forEach(function (v) {
        L.push("• " + v.title + "  [" + v.kind + "]");
        L.push("   technologie : " + v.tech);
        L.push("   déclaré : " + (v.declared.join(", ") || "toutes marques"));
        L.push("   détenteurs réels : " + (v.owners.join(", ") || "aucun détenteur commun"));
        if (v.foreign.length) L.push("   marques étrangères : " + v.foreign.join(", "));
      });
      L.push("");
    }
    if (a.blocked.length) {
      L.push("FICHES NON ATTRIBUTABLES (extrait)");
      a.blocked.slice(0, 60).forEach(function (b) { L.push("• " + b.title + " — " + b.reason); });
    }
    return L.join("\n");
  }

  var state = { tech: "", brand: "", sev: "", auto: true, hide: true, last: null, undo: null, busy: false };
  var attached = false;
  var ORDER = { critique: 0, eleve: 1, moyen: 2, info: 3 };

  function filtered(a) {
    return a.violations.filter(function (v) {
      if (state.sev && ORDER[v.sev] > ORDER[state.sev]) return false;
      if (state.brand) {
        var bn = nameOf(state.brand);
        if (v.foreign.indexOf(bn) < 0 && v.declared.indexOf(bn) < 0) return false;
      }
      if (state.tech) {
        var t = BYKEY[state.tech];
        if (t && v.tech.indexOf(t.n) < 0 && v.tech.indexOf(t.k) < 0) return false;
      }
      return true;
    });
  }
  function opt(value, label, current) {
    var sel = String(current) === String(value) ? " selected" : "";
    return '<option value="' + esc(value) + '"' + sel + '>' + esc(label) + '</option>';
  }

  function panelHTML() {
    var a = state.last || audit(Engine.cards());
    var bad = a.violationCount + a.blockedCount;
    var pillCls = bad ? "off" : "on";
    var pillTxt = bad ? (nf(bad) + " écart(s)") : "attribution conforme";
    var rows = filtered(a).slice(0, 12);
    var isAdmin = Session.admin();
    var canPurge = typeof Engine.purgeBlocked === "function";
    var h = [];

    h.push('<div class="card" id="tk-attr">');
    h.push('<div class="row"><h2>🧬 Attribution des technologies</h2><div class="sp"></div>');
    h.push('<span class="pill ' + pillCls + '">' + pillTxt + '</span>');
    h.push('<span class="pill">' + nf(a.cited) + ' fiches propriétaires</span></div>');
    h.push('<p class="mut">Une fiche citant un composant propriétaire est réattribuée aux détenteurs réels de ce composant ; en cas de signaux contradictoires, l\'attribution documentée est conservée et signalée. Les codes moteur sont appariés par séquence maximale et un mot français n\'est jamais pris pour un code.</p>');

    h.push('<div class="grid g3" style="margin-top:.7rem">');
    h.push('<div class="card stat" style="margin:0"><b>' + nf(a.total) + '</b><span>Fiches analysées</span></div>');
    h.push('<div class="card stat warn" style="margin:0"><b>' + nf(a.violationCount) + '</b><span>Infractions</span></div>');
    h.push('<div class="card stat warn" style="margin:0"><b>' + nf(a.blockedCount) + '</b><span>Non attribuables</span></div>');
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.4rem"><span class="tag g">' + nf(a.fixed) + ' réattribuées</span><span class="tag a">' + nf(a.relaxed || 0) + ' relâchées</span></div>');

    var techKeys = Object.keys(a.byTech).sort(function (x, y) { return a.byTech[y] - a.byTech[x]; }).slice(0, 8);
    if (techKeys.length) {
      h.push('<div class="row" style="margin-top:.5rem">');
      techKeys.forEach(function (k) {
        var lbl = BYKEY[k] ? BYKEY[k].n : k;
        h.push('<span class="tag c">' + esc(lbl) + ' · ' + nf(a.byTech[k]) + '</span>');
      });
      h.push('</div>');
    }
    var brandKeys = Object.keys(a.byBrand).sort(function (x, y) { return a.byBrand[y] - a.byBrand[x]; }).slice(0, 6);
    if (brandKeys.length) {
      h.push('<div class="row" style="margin-top:.35rem">');
      brandKeys.forEach(function (b) {
        h.push('<span class="tag r">' + esc(nameOf(b)) + ' · ' + nf(a.byBrand[b]) + '</span>');
      });
      h.push('</div>');
    }

    h.push('<div class="grid g3" style="margin-top:.7rem">');
    h.push('<div><label>Technologie</label><select data-tk="tech"><option value="">Toutes technologies</option>');
    REF.slice().sort(function (x, y) { return x.n.localeCompare(y.n); }).forEach(function (t) { h.push(opt(t.k, t.n, state.tech)); });
    h.push('</select></div>');
    h.push('<div><label>Marque concernée</label><select data-tk="brand"><option value="">Toutes marques</option>');
    BRANDS.slice().sort(function (x, y) { return x.name.localeCompare(y.name); }).forEach(function (b) { h.push(opt(b.id, b.name, state.brand)); });
    h.push('</select></div>');
    h.push('<div><label>Sévérité minimale</label><select data-tk="sev"><option value="">Toutes</option>');
    Object.keys(CONFIG.SEV).forEach(function (k) { h.push(opt(k, CONFIG.SEV[k].n, state.sev)); });
    h.push('</select></div>');
    h.push('</div>');

    h.push('<div class="row" style="margin-top:.6rem">');
    h.push('<label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0"><input type="checkbox" data-tk="auto"' + (state.auto ? " checked" : "") + '> Sanitiser génération et import</label>');
    h.push('<label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0"><input type="checkbox" data-tk="hide"' + (state.hide ? " checked" : "") + '> Masquer les fiches non attribuables</label>');
    h.push('</div>');

    h.push('<div class="row" style="margin-top:.5rem">');
    h.push('<button class="btn sm ghost" data-tk="scan">🔍 Scanner la base</button>');
    if (isAdmin) {
      h.push('<button class="btn sm warn" data-tk="fix"' + (a.violationCount ? "" : " disabled") + '>🛠 Réattribuer en masse</button>');
      if (canPurge) h.push('<button class="btn sm bad" data-tk="purge"' + (a.blockedCount ? "" : " disabled") + '>♻ Purger et régénérer</button>');
    }
    if (state.undo) h.push('<button class="btn sm" data-tk="undo">↩ Annuler</button>');
    h.push('<button class="btn sm ghost" data-tk="report">📋 Rapport</button>');
    if (isAdmin) h.push('<button class="btn sm ghost" data-tk="reset">↺ Lever les restrictions</button>');
    h.push('</div>');
    h.push('<div id="tk-prog" style="margin-top:.5rem"></div>');

    if (rows.length) {
      h.push('<div class="scroll" style="margin-top:.6rem;max-height:32vh"><table><thead><tr><th>Fiche</th><th>Technologie</th><th>Déclaré</th><th>Détenteurs réels</th></tr></thead><tbody>');
      rows.forEach(function (v) {
        h.push('<tr><td>' + esc(v.title) + '<div class="tiny">' + esc(v.kind) + '</div></td>');
        h.push('<td class="mut">' + esc(v.tech) + '</td>');
        h.push('<td class="mut">' + esc(v.declared.join(", ") || "toutes marques") + '</td>');
        h.push('<td style="color:var(--teal)">' + esc(v.owners.join(", ") || "aucun détenteur commun") + '</td></tr>');
      });
      h.push('</tbody></table></div>');
    } else {
      h.push('<p class="mut" style="margin-top:.6rem">Aucune infraction sur ce filtre. ' + nf(a.blockedCount) + ' fiche(s) non attribuable(s)' + (state.hide ? " masquées de la corrélation" : "") + '.</p>');
    }
    h.push('</div>');
    return h.join("");
  }

  function mount() {
    var main = document.querySelector("main");
    if (!main) return;
    if (document.getElementById("tk-attr")) return;
    var w = document.createElement("div");
    w.innerHTML = panelHTML();
    if (w.firstChild) main.appendChild(w.firstChild);
  }
  function refresh() {
    var el = document.getElementById("tk-attr");
    if (!el || !el.parentNode) return;
    var w = document.createElement("div");
    w.innerHTML = panelHTML();
    if (w.firstChild) el.parentNode.replaceChild(w.firstChild, el);
  }
  function scan() {
    state.last = audit(Engine.cards());
    refresh();
    return state.last;
  }
  function toastTech(msg, kind) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var t = document.createElement("div");
    t.className = "toast" + (kind ? " " + kind : "");
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () {
      t.style.opacity = "0";
      setTimeout(function () { t.remove(); }, 300);
    }, 4200);
  }
  function repaintApp() {
    if (window.App && App.invalidate) { App.invalidate(); App.repaint(); }
  }
  function progInit(label) {
    var host = document.getElementById("tk-prog");
    if (!host) return;
    host.innerHTML = '<div class="bar"><i id="tk-bar"></i></div><p class="mut" id="tk-txt" style="margin-top:.35rem">' + esc(label) + '</p>';
  }
  function progSet(pct, label) {
    var b = document.getElementById("tk-bar");
    var t = document.getElementById("tk-txt");
    if (b) b.style.width = Math.max(0, Math.min(100, pct)) + "%";
    if (t) t.textContent = label;
  }

  function fix() {
    if (!Session.admin()) return;
    if (typeof Engine.fixAttribution !== "function") { toastTech("Réattribution indisponible", "bad"); return; }
    var r = Engine.fixAttribution();
    state.undo = (r.snapshot && r.snapshot.length) ? { kind: "fix", snap: r.snapshot } : null;
    state.last = audit(Engine.cards());
    refresh();
    repaintApp();
    if (r.fixed) toastTech("🛠 " + nf(r.fixed) + " fiche(s) réattribuée(s) — annulable", "ok");
    else toastTech("Aucune réattribution nécessaire", "warn");
  }
  function purge() {
    if (!Session.admin() || state.busy) return;
    if (typeof Engine.purgeBlocked !== "function") { toastTech("Purge indisponible", "bad"); return; }
    var blocked = Engine.cards().filter(function (c) { return c.blocked; });
    if (!blocked.length) { toastTech("Aucune fiche non attribuable", "warn"); return; }
    var count = blocked.length;
    if (!confirm("Retirer " + nf(count) + " fiche(s) non attribuable(s) et régénérer un volume équivalent ?")) return;
    state.busy = true;
    progInit("Purge en cours…");
    Engine.purgeBlocked(function (done, total) {
      progSet(Math.round(done / Math.max(1, total) * 50), "Purge " + nf(done) + " / " + nf(total));
    }).then(function (r) {
      state.undo = { kind: "purge", cards: r.removed };
      progSet(50, "Régénération de " + nf(count) + " fiches…");
      return Engine.batch(count, function (done, total) {
        progSet(50 + Math.round(done / Math.max(1, total) * 50), "Régénération " + nf(done) + " / " + nf(total));
      });
    }).then(function (r) {
      state.busy = false;
      state.last = audit(Engine.cards());
      refresh();
      repaintApp();
      toastTech("♻ Base assainie · " + nf(r.total) + " fiches attribuables", "ok");
    }).catch(function (e) {
      state.busy = false;
      refresh();
      toastTech("❌ " + e.message, "bad");
    });
  }
  function undo() {
    var u = state.undo;
    if (!u) return;
    if (u.kind === "fix") {
      var map = {};
      Engine.cards().forEach(function (c) { map[c.id] = c; });
      u.snap.forEach(function (s) {
        var c = map[s.id];
        if (!c) return;
        c.brands = s.before.brands;
        c.fuels = s.before.fuels;
        c.blocked = s.before.blocked;
        c.fixNote = s.before.fixNote;
        c.blockReason = s.before.blockReason;
        c.relaxed = s.before.relaxed;
        c._nt = null;
        c._hay = null;
      });
      Engine.reindex();
      state.undo = null;
      state.last = audit(Engine.cards());
      refresh();
      repaintApp();
      toastTech("↩ " + nf(u.snap.length) + " fiche(s) restaurée(s)", "ok");
      return;
    }
    if (typeof Engine.restore !== "function") { toastTech("Restauration indisponible", "bad"); return; }
    state.busy = true;
    Engine.restore(u.cards).then(function () {
      state.busy = false;
      state.undo = null;
      state.last = audit(Engine.cards());
      refresh();
      repaintApp();
      toastTech("↩ " + nf(u.cards.length) + " fiche(s) restaurée(s)", "ok");
    }).catch(function (e) {
      state.busy = false;
      toastTech("❌ " + e.message, "bad");
    });
  }
  function resetRestrictions() {
    if (!Session.admin()) return;
    var n = 0;
    Engine.cards().forEach(function (c) {
      if (c.fixNote || c.blocked || c.relaxed) {
        c.blocked = false;
        c.fixNote = "";
        c.blockReason = "";
        c.relaxed = false;
        n++;
      }
    });
    state.undo = null;
    Engine.reindex();
    state.last = audit(Engine.cards());
    refresh();
    repaintApp();
    toastTech(n ? ("↺ Restrictions levées sur " + nf(n) + " fiche(s)") : "Aucune restriction à lever", n ? "warn" : "ok");
  }
  function copyText(txt) {
    function legacy() {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { }
      ta.remove();
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).then(function () { return true; }).catch(function () { return legacy(); });
    }
    return Promise.resolve(legacy());
  }
  function drawerBlock(c) {
    var i = analyze(c);
    var e = (window.App && App.engines) ? App.engines()[0] : null;
    if (!i.keys.length && !i.codes && !i.labels && !c.blocked && !c.relaxed) return "";
    var ok = !e || allows(c, e);
    var border = ok ? "#12e3b2" : "var(--red)";
    var h = [];
    h.push('<div class="card" style="margin:.7rem 0;border-color:' + border + '">');
    h.push('<h3>🧬 Attribution technologique</h3>');
    h.push('<div class="row" style="margin-top:.4rem">');
    if (i.notes.length) {
      i.notes.forEach(function (n) { h.push('<span class="tag c">' + esc(n) + '</span>'); });
    } else {
      h.push('<span class="tag">Aucune technologie propriétaire citée</span>');
    }
    if (i.codes) h.push('<span class="tag a">Code moteur propriétaire</span>');
    if (i.labels) h.push('<span class="tag a">Libellé motorisation propriétaire</span>');
    if (c.relaxed) h.push('<span class="tag" style="border-color:#7a5a12;color:#ffb020">Signaux contradictoires · attribution documentée</span>');
    h.push('</div>');
    if (Array.isArray(i.owners) && i.owners.length) {
      h.push('<p class="mut" style="margin-top:.4rem">Détenteurs réels : <b style="color:var(--teal)">' + esc(i.owners.map(nameOf).join(" · ")) + '</b></p>');
    }
    if (Array.isArray(i.fuels) && i.fuels.length) h.push('<p class="mut">Énergies admissibles : ' + esc(i.fuels.join(" · ")) + '</p>');
    if (e) {
      var head = ok ? "✅ Compatible avec " : "⛔ Incompatible avec ";
      h.push('<p class="mut" style="margin-top:.3rem">' + head + esc(e.brandName + " " + e.modelName + " (" + e.fuel + ")") + '</p>');
    }
    if (c.fixNote) h.push('<p class="mut" style="margin-top:.3rem;color:var(--amber)">Réattribution : ' + esc(c.fixNote) + '</p>');
    if (c.blocked) h.push('<p class="mut" style="color:var(--red)">Fiche non attribuable : ' + esc(c.blockReason || "") + '</p>');
    h.push('</div>');
    return h.join("");
  }
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    var route = App.route.bind(App);
    var repaint = App.repaint.bind(App);
    var openCard = App.openCard.bind(App);

    App.route = function () { route(); mount(); };
    App.repaint = function () { repaint(); mount(); };
    App.openCard = function (id) {
      openCard(id);
      var dw = document.getElementById("dw");
      if (!dw) return;
      var c = Engine.cards().find(function (x) { return x.id === id; });
      if (!c) return;
      var html = drawerBlock(c);
      if (!html) return;
      var w = document.createElement("div");
      w.innerHTML = html;
      if (!w.firstChild) return;
      var anchor = dw.querySelector(".card");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(w.firstChild, anchor);
      else dw.appendChild(w.firstChild);
    };

    document.addEventListener("change", function (e) {
      var el = e.target.closest ? e.target.closest("[data-tk]") : null;
      if (!el) return;
      var k = el.getAttribute("data-tk");
      if (k === "auto" || k === "hide") {
        state[k] = el.checked;
        if (k === "hide") repaintApp(); else refresh();
        return;
      }
      state[k] = el.value;
      refresh();
    });
    document.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-tk]") : null;
      if (!el) return;
      if (el.tagName === "SELECT" || el.tagName === "INPUT") return;
      var k = el.getAttribute("data-tk");
      if (k === "scan") {
        var a = scan();
        var bad = a.violationCount + a.blockedCount;
        if (bad) toastTech("⚠ " + nf(bad) + " écart(s) d'attribution", "warn");
        else toastTech("✅ Attribution conforme sur " + nf(a.total) + " fiches", "ok");
      } else if (k === "fix") fix();
      else if (k === "purge") purge();
      else if (k === "undo") undo();
      else if (k === "reset") resetRestrictions();
      else if (k === "report") {
        copyText(report(state.last || audit(Engine.cards()))).then(function (ok) {
          toastTech(ok ? "📋 Rapport d'attribution copié" : "Copie indisponible", ok ? "ok" : "bad");
        });
      }
    });

    state.last = audit(Engine.cards());
    mount();
  }

  return {
    REF: REF, analyze: analyze, info: info, allows: allows, modeAllowed: modeAllowed,
    sanitize: sanitize, audit: audit, report: report, attach: attach, mount: mount,
    scan: scan, nameOf: nameOf,
    autoSanitize: function () { return state.auto; },
    hideBlocked: function () { return state.hide; },
    drawerBlock: drawerBlock, state: state
  };
})();
