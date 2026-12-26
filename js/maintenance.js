"use strict";
/* ══════════════════════════════════════════════════════════════════════
   PLAN DE MAINTENANCE 0 → 250 000 KM — TOUTES MARQUES, MODÈLES,
   MOTORISATIONS ET PUISSANCES
   · Référentiel d'intervalles constructeur par famille de motorisation
     (vidange, filtres, bougies, distribution, fluides, boîte, FAP, HV).
   · Extension de la grande révision de 200 000 à 250 000 km : turbo,
     injection, chaîne 2e vie, boîte, FAP, amortisseurs, direction,
     roulements, embrayage, clim, alternateur, pack HV.
   · Ajuste coûts et cadences selon usage, sévérité, climat, qualité de
     pièces et taux horaire — appliqué à l'instant où le réglage bouge.
   · Étend Engine.plan à 250 000 km, recalcule toutes les synthèses et
     aligne l'interface, les exports texte et PDF sur le nouvel horizon.
   ══════════════════════════════════════════════════════════════════════ */
var Maintenance = (function () {
  var HORIZON = 250000;
  var OPT = { km: 15000, sev: "normale", clim: "tempere", oil: "auto", parts: "oem", rate: 70, showExt: true };
  var DEF = JSON.parse(JSON.stringify(OPT));

  /* cadences en km / mois par famille */
  var PLAN = [
    { id: "psa-ess", re: /puretech|eb2|ep6|thp|vti|t[ -]?jet|firefly|multiair/, oil: 15000, mo: 12, air: 30000, fuel: 0, spark: 45000, belt: 120000, beltMo: 72, cool: 120000, brake: 24, gbox: 100000, note: "Courroie immergée EB2 : contrôle au gabarit tous les 30 000 km." },
    { id: "psa-die", re: /bluehdi|hdi|dv5|dv6|dw10|jtd|multijet/, oil: 20000, mo: 12, air: 40000, fuel: 40000, spark: 0, belt: 160000, beltMo: 96, cool: 120000, brake: 24, gbox: 100000, fap: 80000, note: "FAP additif Eolys sur DW10 : contrôle du dosage à chaque révision." },
    { id: "ren-ess", re: /tce|e[ -]?tech|hr1|h5h|h5f|h4d|h4m|b4d|k4m|f4r/, oil: 20000, mo: 12, air: 40000, fuel: 0, spark: 60000, belt: 120000, beltMo: 72, cool: 120000, brake: 24, gbox: 100000, note: "RN17 sur TCe récents, RN0700 sur générations antérieures." },
    { id: "ren-die", re: /dci|k9k|m9r|f9q|g9u/, oil: 20000, mo: 12, air: 40000, fuel: 40000, spark: 0, belt: 150000, beltMo: 72, cool: 120000, brake: 24, gbox: 100000, fap: 80000, note: "K9K à courroie, M9R à chaîne : contrôle d'allongement à 120 000 km." },
    { id: "vag-ess", re: /tsi|tfsi|ea888|ea111|ea211|fsi|mpi/, oil: 30000, mo: 24, air: 60000, fuel: 0, spark: 60000, belt: 0, chain: 120000, cool: 150000, brake: 24, gbox: 60000, note: "VW 504 00 ; DSG DQ200 vidange mécatronique tous les 60 000 km." },
    { id: "vag-die", re: /tdi|pd|cr\b|ea189|ea288/, oil: 30000, mo: 24, air: 60000, fuel: 60000, spark: 0, belt: 180000, beltMo: 96, cool: 150000, brake: 24, gbox: 60000, fap: 90000, note: "VW 507 00 impératif avec FAP ; courroie 180 000 km ou 8 ans." },
    { id: "bmw", re: /b38|b48|b58|b47|b57|n47|n20|n54|n55|n52|n46|n43|m47|m57|s65|s85/, oil: 30000, mo: 24, air: 60000, fuel: 60000, spark: 60000, belt: 0, chain: 120000, cool: 150000, brake: 24, gbox: 100000, fap: 100000, note: "LL-04 diesel FAP, LL-01 FE essence ; chaîne N47/N20 à surveiller dès 100 000 km." },
    { id: "mb", re: /om65|om64|om62|m271|m272|m276|m278|m270|m274|m156|m157|m133/, oil: 25000, mo: 12, air: 50000, fuel: 50000, spark: 75000, belt: 0, chain: 150000, cool: 150000, brake: 24, gbox: 80000, fap: 100000, note: "MB 229.52 diesel FAP, 229.5 essence ; boîte 7G-Tronic vidange 80 000 km." },
    { id: "ford-ess", re: /ecoboost|duratec|ti[ -]?vct|fox|dragon|coyote/, oil: 20000, mo: 12, air: 40000, fuel: 0, spark: 60000, belt: 200000, beltMo: 120, cool: 120000, brake: 24, gbox: 100000, note: "1.0 EcoBoost courroie humide : remplacement 200 000 km ou 10 ans, contrôle 30 000 km." },
    { id: "ford-die", re: /tdci|ecoblue|duratorq|panther/, oil: 20000, mo: 12, air: 40000, fuel: 40000, spark: 0, belt: 180000, beltMo: 96, cool: 120000, brake: 24, gbox: 100000, fap: 90000, note: "WSS-M2C950-A sur EcoBlue ; DV6 crépine turbo à surveiller." },
    { id: "toy", re: /vvt[ -]?i|valvematic|d[ -]?4d|m15a|m20a|a25a|1ad|2ad|1kd|1gd|2zr|1kr|1nz|3zr|4gr|2gr|1gr/, oil: 15000, mo: 12, air: 40000, fuel: 40000, spark: 100000, belt: 0, chain: 0, cool: 160000, brake: 24, gbox: 100000, fap: 100000, note: "Chaîne sans intervalle de remplacement ; 1KD/1GD à courroie 150 000 km." },
    { id: "honda", re: /vtec|i[ -]?mmd|i[ -]?dtec|i[ -]?ctdi|l15|k20|k24|r18|n22|lfb|leb/, oil: 15000, mo: 12, air: 40000, fuel: 40000, spark: 100000, belt: 0, chain: 150000, cool: 160000, brake: 24, gbox: 100000, note: "L15 turbo : vidange 10 000 km en usage urbain froid (dilution)." },
    { id: "hk", re: /cvvt|gdi|t[ -]?gdi|crdi|smartstream|g3l|g4l|g4f|g4k|d4f|d4h|theta/, oil: 15000, mo: 12, air: 30000, fuel: 40000, spark: 90000, belt: 0, chain: 150000, cool: 150000, brake: 24, gbox: 90000, fap: 100000, note: "Theta II : MAJ KSDS et analyse d'huile tous les 15 000 km." },
    { id: "jp", re: /mivev|mivec|skyactiv|mzr|mz[ -]?cd|boxer|ej2|ee2|fb2|fa2|hr1|mr2|qr2|ys2|vq|j20|m16|k3|3sz|1kr/, oil: 15000, mo: 12, air: 40000, fuel: 40000, spark: 90000, belt: 150000, beltMo: 96, cool: 150000, brake: 24, gbox: 90000, fap: 100000, note: "Skyactiv-D : dilution et chaîne à surveiller ; boxer EJ courroie 150 000 km." },
    { id: "eu", re: /ecotec|duratec|jts|twinport|cdti|z1|a1|a2|pentastar|hemi|powertech|twinair|mjr|tij|revotron|kryotec|mhawk|revotorq/, oil: 15000, mo: 12, air: 40000, fuel: 40000, spark: 60000, belt: 120000, beltMo: 72, cool: 120000, brake: 24, gbox: 100000, note: "Intervalles courts : turbo et crépine à contrôler à chaque révision." },
    { id: "ev", re: /bev|electrique|electric|ev\b|ze\b/, oil: 0, mo: 0, air: 0, fuel: 0, spark: 0, belt: 0, cool: 120000, brake: 24, gbox: 120000, hv: 60000, note: "Réducteur 120 000 km, LDR pack 120 000 km, SOH pack et isolement tous les 60 000 km." }
  ];
  function planFor(e) {
    var hay = (e.label + " " + e.code + " " + e.feed + " " + e.fuel + " " + e.dist + " " + e.tech).toLowerCase();
    if (e.ev) return PLAN[PLAN.length - 1];
    for (var i = 0; i < PLAN.length - 1; i++) if (PLAN[i].re.test(hay)) return PLAN[i];
    return { id: "generic", oil: e.fuel === "Diesel" ? 20000 : 15000, mo: 12, air: 40000, fuel: e.fuel === "Diesel" ? 40000 : 0, spark: e.fuel === "Diesel" ? 0 : 60000, belt: /chaîne|chaine/i.test(e.dist) ? 0 : 150000, beltMo: 96, chain: /chaîne|chaine/i.test(e.dist) ? 150000 : 0, cool: 120000, brake: 24, gbox: 100000, fap: e.fuel === "Diesel" ? 90000 : 0, note: "Cadences constructeur type ; confirmer au carnet du véhicule." };
  }
  function oilInterval(e, p) {
    if (OPT.oil !== "auto") return +OPT.oil;
    var base = p.oil || 20000;
    if (OPT.sev === "severe") base = Math.round(base * 0.6 / 5000) * 5000;
    else if (OPT.sev === "mixte") base = Math.round(base * 0.8 / 5000) * 5000;
    return Math.max(5000, base);
  }
  function costMul() {
    var m = OPT.parts === "oem" ? 1 : OPT.parts === "equiv" ? 0.78 : 0.62;
    return m;
  }
  function labour(mins) { return Math.round(mins / 60 * OPT.rate); }

  /* opérations de la grande révision 200 000 → 250 000 km */
  function heavyOps(e, p, km) {
    var out = [];
    function add(code, name, parts, mins, crit, note) {
      out.push({ code: code, name: name, cost: Math.round(parts * costMul()) + labour(mins), min: mins, crit: !!crit, rev: true, note: note || "" });
    }
    if (km === 210000 && !e.ev) {
      add("H-inj", "Test d'étanchéité et débits de retour injecteurs", 90, 120, true, "Éprouvettes de retour + pression rail : remplacement si écart > 2×.");
      add("H-lambda", "Contrôle sondes lambda amont / aval", 120, 60, false, "Lecture des temps de réponse et de la tension ; remplacement si paresseuse.");
    }
    if (km === 220000) {
      if (!e.ev) add("H-turbo", "Contrôle jeu axial et radial du turbo, crépine d'alimentation", 140, 120, true, "Dépose crépine, nettoyage, mesure de jeu : remplacement préventif si hors tolérance.");
      add("H-susp2", "Remplacement 2e jeu d'amortisseurs et butées", 520, 240, false, "Test de rebond et suintement ; remplacement par paire.");
      add("H-brake2", "Remplacement disques et plaquettes 2e vie, purge liquide", 380, 180, true, "Micromètre 4 points vs mini gravés ; DOT 4 LV.");
    }
    if (km === 230000) {
      if (!e.ev) {
        add("H-chain2", "Contrôle allongement chaîne / courroie 2e vie, tendeur et guides", 260, 240, true, p.chain ? "Gabarit d'allongement : kit complet si hors tolérance." : "Kit courroie + galets + pompe à eau si non remplacés.");
        add("H-fap", "Nettoyage ou remplacement FAP / GPF, pesée des cendres", 640, 300, true, "Masse hors spec = nettoyage professionnel ou remplacement.");
        add("H-clutch", "Contrôle embrayage / volant moteur bi-masse, jeu et broutage", 220, 180, false, "Remplacement si broutage ou jeu de rotation hors tolérance.");
      }
      add("H-bearing", "Remplacement roulements de roue et moyeux 2e vie", 340, 240, false, "Écoute au stéthoscope et jeu à 12 h / 6 h roues suspendues.");
      add("H-bush", "Silentblocs de berceau, barre stabilisatrice et rotules", 300, 240, true, "Levier et observation des déchirures ; géométrie après intervention.");
    }
    if (km === 240000) {
      if (!e.ev) {
        add("H-gbox2", "Vidange boîte 2e vie, filtre / crépine et adaptation", 240, 150, false, "Huile homologuée, adaptation des points de contact au diag.");
        add("H-cool2", "Remplacement radiateur, durites, thermostat et pompe à eau", 480, 300, true, "Mise sous pression, contrôle de tarage et purge sous vide.");
        add("H-egr", "Nettoyage / remplacement vanne et refroidisseur EGR, admission", 380, 240, false, "Écart consigne/réel et encrassement ; décalaminage admission.");
      }
      add("H-ac", "Contrôle compresseur de clim, condenseur et recharge", 260, 150, false, "Pressions HP/BP, recherche de fuite et recharge au poids.");
      add("H-dir", "Contrôle crémaillère, biellettes et assistance, géométrie complète", 220, 180, true, "Jeu volant moteur tournant, courant d'assistance, chasse et parallélisme.");
    }
    if (km === 250000) {
      if (e.ev || e.hev) {
        add("H-hv", "Bilan pack haute tension : SOH, delta cellules, isolement, contacteurs", 260, 300, true, "Mégohmmètre et lecture diag ; remplacement modules si delta hors seuil.");
        add("H-red", "Vidange réducteur 2e vie et contrôle étanchéité", 140, 90, false, "Huile réducteur constructeur, contrôle des jeux de transmission.");
      } else {
        add("H-alt", "Contrôle alternateur, démarreur et circuit de charge sous charge", 220, 150, false, "Tension et ondulation, test de démarrage à froid.");
        add("H-engine", "Bilan mécanique complet : compression, pression d'huile, étanchéité", 160, 240, true, "Comparer aux valeurs constructeur ; décider réparation ou remplacement.");
        add("H-cat", "Contrôle catalyseur / SCR, capteurs NOx et dosage urée", 300, 180, false, "Réfractomètre, dosage injecteur, contre-pression.");
      }
      add("H-body", "Contrôle corrosion châssis, ancrages ceintures et points de levage", 120, 120, true, "Brossage, traitement et remplacement des éléments atteints.");
    }
    return out;
  }

  function dueOps(e, p, km, oilKm) {
    var ops = [];
    function add(code, name, parts, mins, crit, note) {
      ops.push({ code: code, name: name, cost: Math.round(parts * costMul()) + labour(mins), min: mins, crit: !!crit, rev: false, note: note || "" });
    }
    if (oilKm && km % oilKm === 0) {
      add("oil", "Vidange huile moteur — " + (e.ev ? "sans objet" : (e.fuel === "Diesel" ? "5W30 low-SAPS" : "0W20 / 5W30 selon norme")), 85, 30, false, "Norme et grade exacts : voir Spécifications constructeur.");
      add("oilf", "Filtre à huile", 18, 10, false, "");
    }
    if (p.air && km % p.air === 0) add("air", "Filtre à air", 28, 15, false, "");
    if (p.air && km % (p.air * 2) === 0) add("cab", "Filtre d'habitacle", 32, 20, false, "");
    if (p.fuel && km % p.fuel === 0) add("fuel", "Filtre à carburant", 65, 40, false, "Purge et amorçage selon procédure.");
    if (p.spark && km % p.spark === 0) add("spark", "Bougies d'allumage", 90, 60, false, "Indice thermique constructeur, couple contrôlé.");
    if (p.belt && km % p.belt === 0) add("belt", "Kit distribution + galets + pompe à eau", 420, 360, true, "Calage au gabarit, serrage angulaire.");
    if (p.chain && km % p.chain === 0) add("chain", "Contrôle chaîne, tendeur et guides (kit si hors tolérance)", 260, 240, true, "Gabarit d'allongement et corrélation vilo/AAC.");
    if (p.cool && km % p.cool === 0) add("cool", "Liquide de refroidissement", 70, 60, false, "Technologie et teinte constructeur, purge sous vide.");
    if (p.gbox && km % p.gbox === 0) add("gbox", e.ev ? "Vidange réducteur" : "Vidange boîte / transmission", 180, 120, false, "Huile homologuée, filtre ou crépine, adaptation.");
    if (p.fap && km % p.fap === 0) add("fap", "Contrôle FAP / GPF, charge de cendres et ΔP", 160, 120, false, "Pesée et régénération surveillée.");
    if (p.hv && km % p.hv === 0) add("hv", "Bilan pack HV : SOH, delta cellules, isolement", 180, 150, true, "Mégohmmètre et lecture diag.");
    if (km % 30000 === 0) add("brakep", "Contrôle plaquettes, disques et étriers", 60, 45, false, "Micromètre et mobilité des colonnettes.");
    if (km % 60000 === 0) add("align", "Géométrie et équilibrage", 90, 60, false, "Chasse, carrossage, parallélisme.");
    if (km % 60000 === 0) add("beltacc", "Courroie d'accessoires et galets", 120, 60, false, "Contrôle des poulies débrayables.");
    return ops;
  }

  var base = null;
  function wrapPlan() {
    if (!window.Engine || Engine.__maint250) return;
    base = Engine.plan;
    Engine.plan = function (eng, use) {
      var u = { km: OPT.km, sev: OPT.sev, clim: OPT.clim };
      if (use) { u.km = use.km || u.km; u.sev = use.sev || u.sev; u.clim = use.clim || u.clim; }
      OPT.km = u.km; OPT.sev = u.sev; OPT.clim = u.clim;
      var p = base(eng, u);
      var pf = planFor(eng);
      var oilKm = oilInterval(eng, pf);
      var factor = u.sev === "severe" ? 0.6 : u.sev === "mixte" ? 0.8 : 1;

      p.schedule.forEach(function (s) {
        s.ops.forEach(function (o) {
          if (typeof o.cost === "number") o.cost = Math.round(o.cost * costMul());
        });
        s.cost = s.ops.reduce(function (t, o) { return t + o.cost; }, 0);
        s.min = s.ops.reduce(function (t, o) { return t + o.min; }, 0);
        s.crit = s.ops.some(function (o) { return o.crit; });
      });

      var have = {};
      p.schedule.forEach(function (s) { have[s.km] = s; });
      for (var km = 205000; km <= HORIZON; km += 5000) {
        if (have[km]) continue;
        var ops = dueOps(eng, pf, km, oilKm).concat(heavyOps(eng, pf, km));
        if (!ops.length) continue;
        var st = {
          km: km, ops: ops,
          cost: ops.reduce(function (t, o) { return t + o.cost; }, 0),
          min: ops.reduce(function (t, o) { return t + o.min; }, 0),
          crit: ops.some(function (o) { return o.crit; })
        };
        p.schedule.push(st); have[km] = st;
      }
      p.schedule.forEach(function (s) {
        if (s.km <= 200000) return;
        heavyOps(eng, pf, s.km).forEach(function (o) {
          if (!s.ops.some(function (x) { return x.code === o.code; })) s.ops.push(o);
        });
        s.cost = s.ops.reduce(function (t, o) { return t + o.cost; }, 0);
        s.min = s.ops.reduce(function (t, o) { return t + o.min; }, 0);
        s.crit = s.ops.some(function (o) { return o.crit; });
      });

      p.schedule.sort(function (a, b) { return a.km - b.km; });
      p.total = p.schedule.reduce(function (t, s) { return t + s.cost; }, 0);
      p.mins = p.schedule.reduce(function (t, s) { return t + s.min; }, 0);
      p.perYear = Math.round(p.total / Math.max(1, HORIZON / Math.max(1000, u.km)));
      p.per1000 = Math.round(p.total / (HORIZON / 1000));
      p.horizon = HORIZON;
      p.maintPlan = pf;
      p.oilInterval = oilKm;
      p.extSteps = p.schedule.filter(function (s) { return s.km > 200000; });
      p.extCost = p.extSteps.reduce(function (t, s) { return t + s.cost; }, 0);
      p.extMins = p.extSteps.reduce(function (t, s) { return t + s.min; }, 0);
      p.factor = factor;
      return p;
    };
    Engine.__maint250 = true;
  }

  function nf(n) { return Number(n || 0).toLocaleString("fr-FR"); }
  function hm(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + "h" + (r ? String(r).padStart(2, "0") : "") : r + " min"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }

  /* ── alignement de l'interface et des exports sur 250 000 km ── */
  function fixHTML(html) {
    if (typeof html !== "string") return html;
    html = html.replace(/200\s?000/g, "250 000").replace(/200000/g, "250000");
    html = html.replace(/left:([\d.]+)%" data-a="jump" data-km="(\d+)"/g, function (m, l, km) {
      return 'left:' + (Math.min(100, (+km) / HORIZON * 100)).toFixed(2) + '%" data-a="jump" data-km="' + km + '"';
    });
    html = html.replace(/left:([\d.]+)%">(\d+)k<\/i>/g, function (m, l, k) {
      return 'left:' + (Math.min(100, (+k) * 1000 / HORIZON * 100)).toFixed(2) + '%">' + k + 'k</i>';
    });
    return html;
  }
  function wrapUI() {
    if (!window.App || App.__maint250) return;
    App.__maint250 = true;
    ["careView", "careSummary", "bench", "faultsView"].forEach(function (k) {
      if (typeof App[k] !== "function") return;
      var orig = App[k].bind(App);
      App[k] = function () { return fixHTML(orig.apply(null, arguments)); };
    });
    if (window.IO) {
      if (typeof IO.planText === "function") {
        var pt = IO.planText;
        IO.planText = function (p) { return fixHTML(pt(p)); };
      }
      IO.planPDF = function (p) {
        if (Session.tier()) return false;
        var e = p.engine;
        var sec = [
          { h: "Véhicule", lines: [e.brandName + " " + e.modelName, e.label + " " + e.hp + " ch (" + e.kw + " kW) · " + e.code, e.tech + " · " + e.dist + " · " + e.y0 + "–" + e.y1] },
          { h: "Synthèse 0 → 250 000 km", lines: ["Total : " + nf(p.total) + " EUR", "Atelier : " + Math.round(p.mins / 60) + " h", "Coût/an (" + nf(OPT.km) + " km/an) : " + nf(p.perYear) + " EUR", "Coût/1000 km : " + nf(p.per1000) + " EUR", "Usage : " + OPT.sev + " · climat " + OPT.clim + " · pièces " + OPT.parts + " · taux " + OPT.rate + " EUR/h", "Vidange retenue : " + nf(p.oilInterval || 0) + " km", "Grande révision 200 000 → 250 000 km : " + nf(p.extCost || 0) + " EUR"] }
        ];
        if (p.revs && p.revs.length) sec.push({ h: "Intervalles révisés", lines: p.revs.map(function (r) { return r[0] + " : " + nf(r[1]) + " → " + nf(r[2]) + " km"; }) });
        p.schedule.forEach(function (s) {
          sec.push({ h: nf(s.km) + " km — " + nf(s.cost) + " EUR", lines: s.ops.map(function (o) { return o.name + (o.cost ? " (" + nf(o.cost) + " EUR)" : "") + (o.rev ? " [GRANDE RÉVISION]" : o.crit ? " [CRITIQUE]" : ""); }) });
        });
        sec.push({ h: "Réserve", lines: ["Estimations indicatives pièces + main-d'œuvre. Intervalles, normes et références à confirmer au VIN et au carnet constructeur."] });
        var blob = IO.pdf("Plan de maintenance 0 → 250 000 km — " + e.brandName + " " + e.modelName, sec);
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "maintenance-250000-" + e.brand + "-" + String(e.modelName).replace(/\W+/g, "-") + ".pdf";
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 700);
        return true;
      };
    }
  }

  /* ── panneau de réglages permanent ── */
  function currentEngine() { return (window.App && App.engines) ? App.engines()[0] : null; }
  function currentPlan() {
    var e = currentEngine();
    return e ? Engine.plan(e, { km: OPT.km, sev: OPT.sev, clim: OPT.clim }) : null;
  }
  function panelHTML() {
    var e = currentEngine(), p = e ? currentPlan() : null, pf = e ? planFor(e) : null;
    var h = [];
    h.push('<style>#mt-panel .scroll::-webkit-scrollbar{width:10px;height:10px}' +
      '#mt-panel .scroll::-webkit-scrollbar-track{background:#07202c;border-radius:8px}' +
      '#mt-panel .scroll::-webkit-scrollbar-thumb{background:linear-gradient(#ffb020,#ff4d5e);border-radius:8px;border:2px solid #07202c}' +
      '#mt-panel .scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#9dff3d,#ffb020)}' +
      '#mt-panel .scroll{scrollbar-color:#ffb020 #07202c;scrollbar-width:thin}</style>');
    h.push('<div class="card" id="mt-panel" style="border-color:#ffb020">');
    h.push('<div class="row"><h2>🛠 Maintenance 0 → 250 000 km</h2><div class="sp"></div>');
    if (e) {
      h.push('<span class="tag c">' + esc(e.brandName + " " + e.modelName) + '</span>');
      h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
      h.push('<span class="tag g">' + esc(pf.id) + '</span>');
      h.push('<span class="pill on" id="mt-state">' + p.schedule.length + ' échéances</span>');
    } else h.push('<span class="pill">sélectionnez un véhicule</span>');
    h.push('</div>');
    if (!e || !p) {
      h.push('<p class="mut" style="margin-top:.4rem">Le référentiel couvre toutes les marques, tous les modèles, toutes les motorisations et toutes les puissances du catalogue 2006-2027. Sélectionnez un véhicule complet dans le banc pour obtenir son plan jusqu\'à 250 000 km.</p></div>');
      return h.join("");
    }
    h.push('<p class="mut" style="margin-top:.35rem">' + esc(pf.note) + ' · vidange retenue <b>' + nf(p.oilInterval) + ' km</b> · grande révision 200 000 → 250 000 km intégrée.</p>');
    h.push('<div class="grid g3" style="margin-top:.6rem">');
    h.push('<div class="card stat" style="margin:0"><b>' + nf(p.total) + ' €</b><span>Total 250 000 km</span></div>');
    h.push('<div class="card stat" style="margin:0"><b>' + Math.round(p.mins / 60) + ' h</b><span>Atelier cumulé</span></div>');
    h.push('<div class="card stat warn" style="margin:0"><b>' + nf(p.extCost) + ' €</b><span>Grande révision 200→250k</span></div></div>');
    h.push('<div class="grid g3" style="margin-top:.5rem">');
    h.push('<div class="card stat" style="margin:0"><b>' + nf(p.perYear) + ' €</b><span>Coût / an</span></div>');
    h.push('<div class="card stat" style="margin:0"><b>' + nf(p.per1000) + ' €</b><span>Coût / 1 000 km</span></div>');
    h.push('<div class="card stat" style="margin:0"><b>' + p.extSteps.length + '</b><span>Échéances ajoutées</span></div></div>');
    h.push('<div class="seadock" style="margin-top:.7rem">');
    h.push('<div class="ctl"><label>Usage annuel (km) <output id="mo-km">' + OPT.km + '</output></label><input type="range" data-mt="km" min="5000" max="60000" step="1000" value="' + OPT.km + '"></div>');
    h.push('<div class="ctl"><label>Sollicitation</label><select data-mt="sev"><option value="normale" ' + (OPT.sev === "normale" ? "selected" : "") + '>Normale</option><option value="mixte" ' + (OPT.sev === "mixte" ? "selected" : "") + '>Mixte</option><option value="severe" ' + (OPT.sev === "severe" ? "selected" : "") + '>Sévère</option></select></div>');
    h.push('<div class="ctl"><label>Climat</label><select data-mt="clim"><option value="tempere" ' + (OPT.clim === "tempere" ? "selected" : "") + '>Tempéré</option><option value="froid" ' + (OPT.clim === "froid" ? "selected" : "") + '>Froid</option><option value="chaud" ' + (OPT.clim === "chaud" ? "selected" : "") + '>Chaud</option></select></div>');
    h.push('<div class="ctl"><label>Intervalle de vidange</label><select data-mt="oil">' +
      [["auto", "Constructeur (auto)"], ["10000", "10 000 km"], ["15000", "15 000 km"], ["20000", "20 000 km"], ["30000", "30 000 km"]]
        .map(function (o) { return '<option value="' + o[0] + '" ' + (String(OPT.oil) === o[0] ? "selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></div>');
    h.push('<div class="ctl"><label>Qualité des pièces</label><select data-mt="parts"><option value="oem" ' + (OPT.parts === "oem" ? "selected" : "") + '>Origine constructeur</option><option value="equiv" ' + (OPT.parts === "equiv" ? "selected" : "") + '>Équivalence OES</option><option value="eco" ' + (OPT.parts === "eco" ? "selected" : "") + '>Économique</option></select></div>');
    h.push('<div class="ctl"><label>Taux horaire (€/h) <output id="mo-rate">' + OPT.rate + '</output></label><input type="range" data-mt="rate" min="35" max="140" step="5" value="' + OPT.rate + '"></div>');
    h.push('<div class="ctl"><label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0;gap:.4rem"><input type="checkbox" data-mt="showExt" ' + (OPT.showExt ? "checked" : "") + '> Afficher le détail 200→250k</label></div>');
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.7rem">');
    h.push('<button class="btn sm ghost" data-mt-a="reset">↺ Défaut</button>');
    if (!Session.tier()) {
      h.push('<button class="btn sm" data-mt-a="pdf">📄 PDF 250 000 km</button>');
      h.push('<button class="btn sm ghost" data-mt-a="txt">⬇️ Export .txt</button>');
    }
    h.push('<button class="btn sm ghost" data-mt-a="test">🧪 Tester le plan</button>');
    h.push('</div>');
    if (OPT.showExt) {
      h.push('<h3 style="margin-top:.8rem">🧾 Grande révision 200 000 → 250 000 km</h3>');
      h.push('<div class="scroll" style="max-height:34vh;margin-top:.4rem">');
      p.extSteps.forEach(function (s) {
        h.push('<div class="step ' + (s.cost >= 800 ? "big" : "mid") + '" style="margin:.4rem 0">');
        h.push('<div class="row" style="justify-content:space-between"><b>' + nf(s.km) + ' km</b><span class="tag c">' + nf(s.cost) + ' € · ' + hm(s.min) + '</span></div>');
        s.ops.forEach(function (o) {
          h.push('<div class="op"><span>' + (o.rev ? '<span class="tag a">GRANDE RÉV.</span> ' : o.crit ? '<span class="tag r">CRITIQUE</span> ' : '') + esc(o.name) +
            (o.note ? '<div class="tiny">' + esc(o.note) + '</div>' : '') + '</span><span>' + (o.cost ? nf(o.cost) + ' € · ' : '') + o.min + ' min</span></div>');
        });
        h.push('</div>');
      });
      h.push('</div>');
    }
    h.push('<div id="mt-test" class="scroll" style="margin-top:.6rem;max-height:24vh"></div>');
    h.push('</div>');
    return h.join("");
  }
  function render() {
    var main = document.querySelector("#app main");
    if (!main) return;
    var old = document.getElementById("mt-panel");
    var w = document.createElement("div");
    w.innerHTML = panelHTML();
    if (!w.firstChild) return;
    if (old) old.parentNode.replaceChild(w.firstChild, old);
    else {
      var anchor = document.getElementById("veh-panel") || main.querySelector(".card");
      if (anchor && anchor.nextSibling) main.insertBefore(w.firstChild, anchor.nextSibling);
      else main.appendChild(w.firstChild);
    }
  }
  function mount() {
    if (!window.App || !Session.get()) return;
    if (App.view !== "care" && App.view !== "bench") { var p = document.getElementById("mt-panel"); if (p) p.remove(); return; }
    render();
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts"); if (!host) return;
    var t = document.createElement("div"); t.className = "toast" + (kind ? " " + kind : ""); t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 300); }, 4200);
  }
  function selfTest() {
    var host = document.getElementById("mt-test");
    var out = [], bad = 0;
    var sample = [];
    ["Essence", "Diesel", "Hybride", "Électrique"].forEach(function (f) {
      var e = DATA.ENGINES.find(function (x) { return x.fuel === f; });
      if (e) sample.push(e);
    });
    var e2 = currentEngine(); if (e2) sample.push(e2);
    sample.forEach(function (e) {
      var p = Engine.plan(e, { km: OPT.km, sev: OPT.sev, clim: OPT.clim });
      var last = p.schedule[p.schedule.length - 1];
      var ok = p.horizon === HORIZON && last.km >= 245000 && p.total > 0 && p.extSteps.length > 0 &&
        p.schedule.every(function (s, i, a) { return i === 0 || a[i - 1].km < s.km; });
      if (!ok) bad++;
      out.push({ k: e.brandName + " " + e.modelName + " · " + e.label, ok: ok, msg: ok ? p.schedule.length + " échéances · dernier " + nf(last.km) + " km · " + nf(p.total) + " €" : "plan incomplet" });
    });
    var cov = DATA.ENGINES.filter(function (e) { var pf = planFor(e); return !pf || !pf.mo === undefined; }).length;
    if (host) {
      host.innerHTML = '<div class="card" style="margin:0"><h3>🧪 Auto-test du plan — ' + (out.length - bad) + '/' + out.length + ' conformes</h3>' +
        out.map(function (o) {
          return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span><div class="dc"><div class="dm"><b>' + esc(o.k) + '</b> — ' + esc(o.msg) + '</div></div></div>';
        }).join("") + '<p class="tiny" style="margin-top:.4rem">Référentiel : ' + PLAN.length + ' familles de cadences · ' + DATA.ENGINES.length + ' motorisations couvertes · ' + cov + ' anomalies de cadence.</p></div>';
    }
    toast(bad ? "⚠ " + bad + " plan(s) en écart" : "✅ Plans conformes jusqu'à 250 000 km", bad ? "warn" : "ok");
  }
  function exportTXT() {
    if (Session.tier()) { toast("🔒 Mode consultation : export désactivé", "bad"); return; }
    var p = currentPlan(); if (!p) { toast("Sélectionnez un véhicule", "warn"); return; }
    var e = p.engine, L = [];
    L.push("PLAN DE MAINTENANCE 0 → 250 000 km");
    L.push(e.brandName + " " + e.modelName + " · " + e.label + " " + e.hp + " ch (" + e.kw + " kW) · " + e.code);
    L.push(e.tech + " · " + e.dist + " · " + e.y0 + "–" + e.y1);
    L.push("Usage : " + nf(OPT.km) + " km/an · " + OPT.sev + " · " + OPT.clim + " · pièces " + OPT.parts + " · " + OPT.rate + " €/h");
    L.push("Vidange retenue : " + nf(p.oilInterval) + " km · famille " + p.maintPlan.id);
    L.push(p.maintPlan.note);
    L.push("Total : " + nf(p.total) + " € · atelier " + Math.round(p.mins / 60) + " h · " + nf(p.perYear) + " €/an · " + nf(p.per1000) + " €/1000 km");
    L.push("Grande révision 200 000 → 250 000 km : " + nf(p.extCost) + " € · " + hm(p.extMins));
    L.push("");
    p.schedule.forEach(function (s) {
      L.push(nf(s.km) + " km — " + nf(s.cost) + " € · " + hm(s.min));
      s.ops.forEach(function (o) { L.push("  • " + o.name + (o.cost ? " : " + nf(o.cost) + " €" : "") + (o.rev ? " [GRANDE RÉVISION]" : o.crit ? " [CRITIQUE]" : "") + (o.note ? " — " + o.note : "")); });
    });
    L.push("");
    L.push("Estimations indicatives. Intervalles, normes et références à confirmer au VIN et au carnet constructeur.");
    var b = new Blob([L.join("\n")], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "maintenance-250000-" + e.brand + "-" + String(e.modelName).replace(/\W+/g, "-") + ".txt";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 700);
    toast("⬇️ Plan .txt exporté", "ok");
  }

  var attached = false;
  function attach() {
    wrapPlan(); wrapUI();
    if (attached || !window.App) return;
    attached = true;
    var route = App.route.bind(App), repaint = App.repaint.bind(App);
    App.route = function () { route(); mount(); };
    App.repaint = function () { repaint(); mount(); };
    document.addEventListener("input", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-mt]") : null;
      if (!el) return;
      var k = el.getAttribute("data-mt");
      if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = el.value;
      else OPT[k] = parseFloat(el.value);
      var o = document.getElementById("mo-" + k); if (o) o.textContent = OPT[k];
      if (window.App && App.repaint) App.repaint();
    });
    document.addEventListener("change", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-mt]") : null;
      if (!el) return;
      var k = el.getAttribute("data-mt");
      if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = el.value;
      else OPT[k] = parseFloat(el.value);
      if (window.App && App.repaint) App.repaint();
    });
    document.addEventListener("click", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-mt-a]") : null;
      if (!el) return;
      var a = el.getAttribute("data-mt-a");
      if (a === "reset") { Object.keys(DEF).forEach(function (k) { OPT[k] = DEF[k]; }); if (App.repaint) App.repaint(); toast("↺ Réglages par défaut", "ok"); }
      else if (a === "pdf") { var p = currentPlan(); if (p) { IO.planPDF(p); toast("📄 PDF 250 000 km généré", "ok"); } }
      else if (a === "txt") exportTXT();
      else if (a === "test") selfTest();
    });
    mount();
  }

  wrapPlan();
  (function wait() {
    if (window.App && window.Engine && window.DATA && App.engines) attach();
    else setTimeout(wait, 90);
  })();

  function verify() {
    var res = { total: 0, bad: [], horizon: HORIZON, families: PLAN.length };
    if (!window.DATA || !window.Engine) return res;
    DATA.ENGINES.forEach(function (e) {
      res.total++;
      var p = Engine.plan(e, { km: OPT.km, sev: "normale", clim: "tempere" });
      var last = p.schedule[p.schedule.length - 1];
      if (!p || p.horizon !== HORIZON || !last || last.km < 245000 || !(p.total > 0) || !p.extSteps.length) res.bad.push(e.brandName + " " + e.modelName + " " + e.label);
    });
    return res;
  }

  return {
    HORIZON: HORIZON, OPT: OPT, PLAN: PLAN,
    planFor: planFor, attach: attach, mount: mount, render: render,
    verify: verify, selfTest: selfTest, exportTXT: exportTXT, fixHTML: fixHTML,
    stats: function () { return { horizon: HORIZON, families: PLAN.length }; }
  };
})();
