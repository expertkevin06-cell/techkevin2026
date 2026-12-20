"use strict";
/* ══════════════════════════════════════════════════════════════════════
   DIAGNOSTIC SUR PHOTO — IA LOCALE GRATUITE, AUCUN ENVOI D'IMAGE
   · Prendre une photo (caméra) ou importer un fichier.
   · Saisir le libellé de la pièce concernée (disque de frein, courroie,
     turbo, injecteur, coussinet, batterie, prise de charge…).
   · Analyse pixel embarquée (teinte / saturation / valeur / texture) qui
     reconnaît les signatures de défaillance : rouille, suie, vernis et
     boues d'huile, bleuissement de pic thermique, vert-de-gris, fuite
     brillante, métal poli, fissuration caoutchouc.
   · Croisement avec le libellé de pièce (défaillances attendues) et avec
     la base de fiches (défaut connu : rappel / campagne / TSB) pour le
     véhicule sélectionné.
   · Verdict catégorisé : défaut connu, lubrification, pic thermique,
     serrage / contrainte mécanique, corrosion / étanchéité, dépôts,
     usure mécanique, ou pièce saine — avec confiance, preuves et actions.
   · 100 % local : aucune photo n'est transmise ; fonctionne hors ligne.
   ══════════════════════════════════════════════════════════════════════ */
var Photo = (function () {

  /* ── Pièces connues : libellés, organes, catégories attendues, signatures ── */
  var PIECES = [
    { k: "disque", labels: ["disque de frein", "disque"], organs: ["frein"], expect: { corr: .5, heat: .3, mech: .2 }, signs: ["rust", "metal", "heatStraw"] },
    { k: "plaquette", labels: ["plaquette"], organs: ["frein"], expect: { mech: .5, dep: .3, heat: .2 }, signs: ["metal", "soot"] },
    { k: "etrier", labels: ["étrier", "etrier"], organs: ["frein"], expect: { corr: .4, leak: .4, mech: .2 }, signs: ["rust", "wet"] },
    { k: "courroie", labels: ["courroie"], organs: ["dist"], expect: { mech: .5, lub: .3, heat: .2 }, signs: ["crack", "oil", "glaze"] },
    { k: "chaine", labels: ["chaîne de distribution", "chaine"], organs: ["dist"], expect: { mech: .5, lub: .3, heat: .2 }, signs: ["metal", "oil", "stretch"] },
    { k: "turbo", labels: ["turbocompresseur", "turbo"], organs: ["turbo"], expect: { lub: .4, heat: .3, dep: .2, mech: .1 }, signs: ["oil", "soot", "heatBlue"] },
    { k: "injecteur", labels: ["injecteur"], organs: ["inj"], expect: { dep: .5, lub: .3, mech: .2 }, signs: ["soot", "wet", "metal"] },
    { k: "bougie", labels: ["bougie d'allumage", "bougie"], organs: ["allu"], expect: { dep: .4, heat: .3, lub: .2, mech: .1 }, signs: ["soot", "white", "heatStraw"] },
    { k: "prechauffage", labels: ["bougie de préchauffage", "prechauffage"], organs: ["allu"], expect: { dep: .4, heat: .4, mech: .2 }, signs: ["soot", "heatBlue"] },
    { k: "amortisseur", labels: ["amortisseur"], organs: ["train"], expect: { leak: .6, corr: .3, mech: .1 }, signs: ["wet", "rust", "oil"] },
    { k: "rotule", labels: ["rotule", "biellette"], organs: ["train", "dir"], expect: { corr: .5, mech: .4, leak: .1 }, signs: ["rust", "metal", "tear"] },
    { k: "cardan", labels: ["cardan", "transmission"], organs: ["vibr"], expect: { leak: .5, corr: .3, mech: .2 }, signs: ["grease", "tear", "rust"] },
    { k: "radiateur", labels: ["radiateur"], organs: ["refr"], expect: { leak: .5, corr: .4, mech: .1 }, signs: ["wet", "white", "green", "bent"] },
    { k: "durite", labels: ["durite", "tuyau"], organs: ["refr", "turbo"], expect: { mech: .5, leak: .3, heat: .2 }, signs: ["crack", "swell", "wet"] },
    { k: "batterie", labels: ["batterie 12", "batterie"], organs: ["b12", "bhv"], expect: { corr: .6, leak: .3, mech: .1 }, signs: ["white", "green", "swell"] },
    { k: "connecteur", labels: ["connecteur", "faisceau", "prise"], organs: ["charge", "ecl", "b12"], expect: { corr: .5, heat: .3, mech: .2 }, signs: ["green", "white", "melt"] },
    { k: "joint", labels: ["joint de culasse", "joint"], organs: ["meca"], expect: { leak: .4, heat: .3, mech: .3 }, signs: ["white", "oil", "crush"] },
    { k: "piston", labels: ["piston", "segment"], organs: ["meca"], expect: { dep: .4, heat: .3, mech: .2, lub: .1 }, signs: ["soot", "heatStraw", "scoring"] },
    { k: "coussinet", labels: ["coussinet", "palier"], organs: ["meca"], expect: { lub: .5, heat: .3, mech: .2 }, signs: ["copper", "scoring", "heatBlue"] },
    { k: "soupape", labels: ["soupape"], organs: ["meca", "depol"], expect: { dep: .5, heat: .4, mech: .1 }, signs: ["soot", "burn", "heatBlue"] },
    { k: "embrayage", labels: ["embrayage", "volant moteur"], organs: ["bva"], expect: { heat: .5, mech: .3, lub: .2 }, signs: ["heatBlue", "glaze", "crack"] },
    { k: "support", labels: ["support moteur", "support"], organs: ["vibr", "meca"], expect: { mech: .6, leak: .2, corr: .2 }, signs: ["crack", "tear", "oil"] },
    { k: "silentbloc", labels: ["silentbloc", "caoutchouc"], organs: ["train", "dir"], expect: { mech: .7, corr: .3 }, signs: ["crack", "tear", "rust"] },
    { k: "roulement", labels: ["roulement", "moyeu"], organs: ["train"], expect: { mech: .5, corr: .3, leak: .2 }, signs: ["rust", "grease", "heatBlue"] },
    { k: "optique", labels: ["optique", "phare", "feu"], organs: ["ecl"], expect: { leak: .5, heat: .3, mech: .2 }, signs: ["moist", "yellow", "crack"] },
    { k: "charge", labels: ["prise de charge", "trappe de charge"], organs: ["charge"], expect: { heat: .5, corr: .3, mech: .2 }, signs: ["melt", "burn", "green"] },
    { k: "fap", labels: ["fap", "catalyseur", "scr"], organs: ["depol"], expect: { dep: .6, heat: .3, mech: .1 }, signs: ["soot", "melt", "white"] },
    { k: "egr", labels: ["vanne egr", "egr"], organs: ["depol"], expect: { dep: .7, mech: .2, heat: .1 }, signs: ["sticky", "soot"] },
    { k: "pompehuile", labels: ["pompe à huile", "pompe huile"], organs: ["meca", "inj"], expect: { lub: .5, mech: .4, heat: .1 }, signs: ["scoring", "debris", "oil"] },
    { k: "crepine", labels: ["crépine", "crepine"], organs: ["dist", "meca"], expect: { lub: .6, dep: .3, mech: .1 }, signs: ["debris", "oil", "sticky"] }
  ];

  var CATS = {
    known: { label: "Défaut connu documenté", color: "#ff4d5e", detail: "La pièce et/ou le véhicule correspondent à une campagne, un rappel ou un TSB référencé dans la base.", actions: ["Vérifier l'éligibilité au VIN sur Rappel Conso / Safety Gate / portail constructeur", "Ouvrir la fiche liée et suivre son protocole de remise en état", "Conserver la photo comme preuve avant intervention"] },
    lub: { label: "Défaut de lubrification", color: "#ffb020", detail: "Vernis, boues, grippage ou absence de film d'huile : la pièce a travaillé sans lubrification correcte.", actions: ["Contrôler niveau, norme et intervalle réel de l'huile (voir Spécifications constructeur)", "Rechercher la cause amont : crépine, pompe, dilution, fuite", "Remplacer la pièce et rincer le circuit si boues"] },
    heat: { label: "Pic thermique", color: "#ff4fa3", detail: "Bleuissement, décoloration paille/bleu ou cuisson : surchauffe locale dépassant la tenue du matériau.", actions: ["Contrôler refroidissement, thermostat, ventilation et mélange", "Vérifier le couple de serrage et le jeu ayant provoqué l'échauffement", "Remplacer la pièce bleue : sa métallurgie est modifiée"] },
    mech: { label: "Serrage / contrainte mécanique", color: "#a06bff", detail: "Écrasement, marquage, déformation ou fissuration de fatigue : contrainte mécanique anormale.", actions: ["Contrôler les couples de serrage et l'alignement au montage", "Vérifier jeux, faux-rond et portée avant repose", "Remplacer les fixations et pièces marquées"] },
    corr: { label: "Corrosion / étanchéité", color: "#ff8c42", detail: "Rouille, vert-de-gris ou oxyde : attaque chimique ou infiltration d'eau.", actions: ["Rechercher la source d'humidité ou d'électrolyse", "Traiter, protéger ou remplacer selon la profondeur d'attaque", "Contrôler les masses et connectiques adjacentes"] },
    dep: { label: "Dépôts / calamine", color: "#7ba7bf", detail: "Suie, calamine ou résidus de combustion / EGR : encrassement sec ou gras.", actions: ["Contrôler mélange, EGR, régénérations et parcours réels", "Nettoyer ou remplacer selon l'épaisseur des dépôts", "Vérifier la norme d'huile et l'intervalle de vidange"] },
    leak: { label: "Fuite / fluide perdu", color: "#31d0ff", detail: "Fluide présent là où il ne devrait pas : joint, presse-étoupe ou circuit percé.", actions: ["Identifier le fluide (huile, LDR, frein, réfrigérant) par couleur et odeur", "Mettre sous pression / traceur UV pour localiser la fuite", "Remplacer joint ou pièce percée puis contrôler le niveau"] },
    ok: { label: "Pièce saine / usure normale", color: "#12e3b2", detail: "Aucune signature de défaillance dominante : aspect cohérent avec une pièce en service normal.", actions: ["Poursuivre le diagnostic par mesure (jeu, épaisseur, pression, électrique)", "Conserver la photo comme référence d'état", "Recontrôler à l'intervalle d'entretien prévu"] }
  };

  var SIGN_LABEL = {
    rust: "Rouille / oxyde ferreux", soot: "Suie sèche noire", sticky: "Calamine grasse collante",
    oil: "Vernis / brun d'huile chaud", heatBlue: "Bleuissement de pic thermique", heatStraw: "Teinte paille / doré de chauffe",
    green: "Vert-de-gris / corrosion cuivre", white: "Oxyde blanc / émulsion", wet: "Fluide brillant / fuite",
    metal: "Métal nu brillant", crack: "Fissuration caoutchouc / polymère", tear: "Déchirure / arrachement",
    copper: "Cuivre / métal blanc exposé (coussinet)", scoring: "Rayures / polissage d'usure", debris: "Débris / particules incrustées",
    melt: "Fusion / déformation thermique", burn: "Brûlure / carbonisation locale", moist: "Buée / humidité interne",
    yellow: "Jaunissement / UV", swell: "Gonflement / déformation", glaze: "Glaçage de surface", bent: "Ailettes / structure pliée", crush: "Écrasement de joint"
  };

  var history = [];
  var current = null;
  var attached = false;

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
  function norm(s) { return DATA.norm(s); }
  function toast(msg, kind) {
    var host = document.getElementById("toasts"); if (!host) return;
    var t = document.createElement("div"); t.className = "toast" + (kind ? " " + kind : ""); t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 300); }, 4200);
  }
  function guardData() {
    if (Session.tier()) { toast("🔒 Mode consultation : export du rapport désactivé", "bad"); return false; }
    return true;
  }

  function matchPiece(label) {
    var n = norm(label);
    if (!n) return null;
    var best = null, bestLen = 0;
    PIECES.forEach(function (p) {
      p.labels.forEach(function (l) {
        var ln = norm(l);
        if (n.indexOf(ln) >= 0 || ln.indexOf(n) >= 0) {
          if (ln.length > bestLen) { bestLen = ln.length; best = p; }
        }
      });
    });
    return best;
  }

  function knownCards(label, piece) {
    var out = [];
    if (!window.Engine) return out;
    var q = label || (piece ? piece.labels[0] : "");
    var pool = Engine.search(Engine.cards(), q);
    var veh = (window.App && App.ready && App.ready()) ? App.engines()[0] : null;
    if (veh) {
      var corr = Engine.correlate([veh], { brand: veh.brand, model: veh.model });
      var ids = {}; corr.forEach(function (c) { ids[c.id] = 1; });
      pool = pool.filter(function (c) { return ids[c.id]; });
    }
    pool.forEach(function (c) {
      if (["rappel", "campagne", "tsb"].indexOf(c.kind) < 0) return;
      if (["critique", "eleve"].indexOf(c.sev) < 0) return;
      out.push(c);
    });
    out.sort(function (a, b) {
      var s = { critique: 0, eleve: 1 };
      return (s[a.sev] || 2) - (s[b.sev] || 2);
    });
    return out.slice(0, 3);
  }

  function hsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    var h = 0, s = max === 0 ? 0 : d / max, v = max;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) h = ((b - r) / d + 2);
      else h = ((r - g) / d + 4);
      h *= 60;
    }
    return [h, s, v];
  }

  function analyzePixels(img) {
    var S = 200;
    var c = document.createElement("canvas"); c.width = S; c.height = S;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, S, S);
    var d = ctx.getImageData(0, 0, S, S).data;
    var n = S * S;
    var cnt = { rust: 0, soot: 0, sticky: 0, oil: 0, heatBlue: 0, heatStraw: 0, green: 0, white: 0, wet: 0, metal: 0, copper: 0, melt: 0, yellow: 0 };
    var lum = new Float32Array(n);
    var spec = 0, dark = 0, i, p = 0;
    for (i = 0; i < n; i++) {
      var r = d[p], g = d[p + 1], b = d[p + 2]; p += 4;
      var hv = hsv(r, g, b), h = hv[0], s = hv[1], v = hv[2];
      lum[i] = v;
      if (v > 0.93) spec++;
      if (v < 0.12) dark++;
      if (h >= 8 && h <= 38 && s > 0.30 && v > 0.12 && v < 0.75) cnt.rust++;
      if (v < 0.16 && s < 0.30) cnt.soot++;
      if (v < 0.24 && s >= 0.15 && s < 0.55 && h >= 15 && h <= 45) cnt.sticky++;
      if (h >= 18 && h <= 50 && s >= 0.35 && v >= 0.10 && v <= 0.45) cnt.oil++;
      if (h >= 195 && h <= 300 && s >= 0.08 && s <= 0.50 && v >= 0.20 && v <= 0.85) cnt.heatBlue++;
      if (h >= 38 && h <= 62 && s >= 0.30 && s <= 0.85 && v >= 0.45) cnt.heatStraw++;
      if (h >= 70 && h <= 170 && s > 0.25) cnt.green++;
      if (v > 0.86 && s < 0.12) cnt.white++;
      if (v > 0.75 && s < 0.25) cnt.metal++;
      if (h >= 15 && h <= 40 && s > 0.45 && v > 0.45) cnt.copper++;
      if (v > 0.80 && s > 0.55 && (h < 20 || h > 330)) cnt.melt++;
      if (h >= 45 && h <= 70 && s > 0.35 && v > 0.55) cnt.yellow++;
    }
    /* texture : haute fréquence = fissuration / déchirure / rayures */
    var hf = 0, samples = 0;
    for (var y = 1; y < S; y += 2) {
      for (var x = 1; x < S; x += 2) {
        hf += Math.abs(lum[y * S + x] - lum[y * S + x - 1]) + Math.abs(lum[y * S + x] - lum[(y - 1) * S + x]);
        samples++;
      }
    }
    var texture = samples ? hf / samples : 0;
    var prop = {};
    Object.keys(cnt).forEach(function (k) { prop[k] = cnt[k] / n; });
    prop.spec = spec / n; prop.dark = dark / n; prop.texture = texture;
    prop.wet = (prop.spec > 0.015 && prop.dark > 0.15) ? Math.min(1, prop.spec * 6 + prop.dark * 0.4) : prop.spec * 2;
    prop.crack = (texture > 0.10 && prop.dark > 0.25) ? Math.min(1, (texture - 0.10) * 4 + prop.dark * 0.3) : 0;
    prop.tear = (texture > 0.16 && prop.dark > 0.35) ? Math.min(1, (texture - 0.16) * 3) : 0;
    prop.scoring = (prop.metal > 0.25 && texture > 0.06 && texture < 0.14) ? Math.min(1, prop.metal * 1.2) : 0;
    prop.debris = (prop.dark > 0.3 && texture > 0.12 && prop.sticky > 0.05) ? Math.min(1, prop.dark * 0.8) : 0;
    prop.burn = (prop.soot > 0.3 && prop.melt > 0.01) ? Math.min(1, prop.soot) : prop.melt;
    prop.bent = (texture > 0.13 && prop.metal > 0.2) ? Math.min(1, texture * 2) : 0;
    prop.swell = (prop.dark > 0.4 && texture < 0.08) ? Math.min(1, prop.dark * 0.6) : 0;
    prop.glaze = (prop.metal > 0.35 && texture < 0.05) ? Math.min(1, prop.metal) : 0;
    prop.moist = (prop.white > 0.12 && prop.spec > 0.02) ? Math.min(1, prop.white) : 0;
    prop.crush = (prop.dark > 0.3 && prop.crack > 0.2) ? Math.min(1, prop.crack + prop.dark * 0.3) : 0;
    return prop;
  }

  function imageScores(pr) {
    return {
      lub: Math.min(1, pr.oil * 1.0 + pr.sticky * 0.4 + pr.copper * 0.2),
      heat: Math.min(1, pr.heatBlue * 1.0 + pr.heatStraw * 0.8 + pr.melt * 0.6 + pr.soot * 0.15),
      mech: Math.min(1, pr.crack * 0.6 + pr.tear * 0.6 + pr.scoring * 0.5 + pr.crush * 0.5 + pr.bent * 0.4 + pr.metal * 0.15),
      corr: Math.min(1, pr.rust * 1.0 + pr.green * 0.9 + pr.white * 0.4),
      dep: Math.min(1, pr.soot * 0.9 + pr.sticky * 0.6 + pr.debris * 0.4),
      leak: Math.min(1, pr.wet * 1.0 + pr.green * 0.3 + pr.oil * 0.3 + pr.moist * 0.4),
      ok: 0
    };
  }

  function evaluate(prop, label, piece, known) {
    var img = imageScores(prop);
    var prior = { known: 0, lub: 0, heat: 0, mech: 0, corr: 0, dep: 0, leak: 0, ok: 0 };
    if (piece && piece.expect) {
      Object.keys(piece.expect).forEach(function (k) { prior[k] = piece.expect[k]; });
    }
    var knownScore = known.length ? (known[0].sev === "critique" ? 0.9 : 0.6) : 0;
    var cats = ["lub", "heat", "mech", "corr", "dep", "leak"];
    var scores = {};
    var sumImg = 0;
    cats.forEach(function (c) { sumImg += img[c]; });
    cats.forEach(function (c) {
      var imgN = sumImg > 0 ? img[c] / sumImg : 0;
      scores[c] = 0.55 * img[c] + 0.25 * (prior[c] || 0) + 0.10 * imgN;
    });
    scores.known = 0.60 * knownScore + 0.20 * (prior.known || 0) + 0.20 * Math.max(img.heat, img.corr, img.lub, img.mech) * knownScore;
    var maxOther = 0;
    cats.forEach(function (c) { if (scores[c] > maxOther) maxOther = scores[c]; });
    scores.ok = Math.max(0, 0.55 - maxOther) + 0.25 * (1 - Math.min(1, sumImg)) * (prop.metal > 0.2 ? 0.5 : 0.2);

    var order = Object.keys(scores).sort(function (a, b) { return scores[b] - scores[a]; });
    var top = order[0], second = order[1];
    var margin = scores[top] - (scores[second] || 0);
    var confidence = Math.round(Math.min(96, Math.max(35, 40 + scores[top] * 45 + margin * 60)));

    var proofs = [];
    Object.keys(SIGN_LABEL).forEach(function (k) {
      var v = prop[k];
      if (typeof v === "number" && v > 0.035) proofs.push({ sign: k, label: SIGN_LABEL[k], pct: Math.round(v * 100) });
    });
    proofs.sort(function (a, b) { return b.pct - a.pct; });
    proofs = proofs.slice(0, 6);

    return {
      cat: top, scores: scores, order: order, confidence: confidence, proofs: proofs,
      known: known, piece: piece, label: label, prop: prop
    };
  }

  function resultHTML(res) {
    var cat = CATS[res.cat];
    var h = [];
    h.push('<div class="card" style="border-color:' + cat.color + '">');
    h.push('<div class="row"><h2>🧠 Verdict de l\'analyse</h2><div class="sp"></div>');
    h.push('<span class="tag" style="border-color:' + cat.color + ';color:' + cat.color + '">' + esc(cat.label) + '</span>');
    h.push('<span class="pill on">confiance ' + res.confidence + ' %</span></div>');
    h.push('<p class="mut" style="margin-top:.4rem"><b>Pièce concernée :</b> ' + esc(res.label || "non renseignée") +
      (res.piece ? ' · reconnue comme « ' + esc(res.piece.labels[0]) + ' »' : ' · pièce hors référentiel, analyse par signature seule') + '</p>');
    h.push('<p style="margin-top:.4rem;font-size:.88rem">' + esc(cat.detail) + '</p>');
    h.push('<div class="bar" style="margin-top:.6rem"><i style="width:' + res.confidence + '%;background:' + cat.color + '"></i></div>');

    if (res.proofs.length) {
      h.push('<h3 style="margin-top:.8rem">🔬 Signatures détectées sur la photo</h3>');
      h.push('<div class="row" style="margin-top:.35rem">');
      res.proofs.forEach(function (p) { h.push('<span class="tag c">' + esc(p.label) + ' · ' + p.pct + ' %</span>'); });
      h.push('</div>');
    }
    h.push('<h3 style="margin-top:.8rem">🛠 Actions recommandées</h3><ul style="padding-left:1.1rem;margin-top:.35rem;font-size:.86rem">');
    cat.actions.forEach(function (a) { h.push('<li style="margin:.2rem 0">' + esc(a) + '</li>'); });
    h.push('</ul>');

    if (res.known.length) {
      h.push('<h3 style="margin-top:.8rem">⚠ Défauts connus documentés pour cette pièce / ce véhicule</h3>');
      res.known.forEach(function (c) {
        h.push('<div class="fiche k-' + c.sev + '" data-a="open" data-id="' + esc(c.id) + '" style="margin-top:.5rem;cursor:pointer">');
        h.push('<div class="meta"><span class="sev s-' + c.sev + '"></span><b>' + CONFIG.SEV[c.sev].n + '</b>');
        h.push('<span class="tag ' + (c.kind === "rappel" ? "r" : c.kind === "campagne" ? "a" : "v") + '">' + CONFIG.KIND[c.kind] + '</span>');
        h.push('<span class="tag">' + c.y0 + '–' + c.y1 + '</span></div>');
        h.push('<h3>' + esc(c.title) + '</h3><p class="sym">' + esc(String(c.sym).slice(0, 150)) + '</p>');
        h.push('<div class="tiny" style="margin-top:.3rem">Source : ' + esc(c.src) + '</div></div>');
      });
    } else {
      h.push('<p class="mut" style="margin-top:.8rem">Aucun rappel, campagne ou TSB référencé ne correspond à cette pièce pour le périmètre courant.</p>');
    }
    h.push('<p class="tiny" style="margin-top:.8rem">Analyse 100 % locale et gratuite : aucune photo n\'est envoyée sur un serveur. Verdict indicatif à confirmer par mesure et par la documentation constructeur.</p>');
    h.push('<div class="row" style="margin-top:.6rem">');
    if (!Session.tier()) {
      h.push('<button class="btn sm ghost" data-ph="copy">📋 Copier le rapport</button>');
      h.push('<button class="btn sm ghost" data-ph="pdf">📄 PDF</button>');
    }
    h.push('<button class="btn sm ghost" data-ph="new">↺ Nouvelle photo</button>');
    h.push('</div></div>');
    return h.join("");
  }

  function bodyHTML() {
    var veh = (window.App && App.ready && App.ready()) ? App.engines()[0] : null;
    var h = [];
    h.push('<div class="card hero"><div class="row"><h1>📷 Diagnostic sur photo</h1><div class="sp"></div>');
    h.push('<span class="pill on">IA locale gratuite</span><span class="pill">aucun envoi d\'image</span></div>');
    h.push('<p class="mut">Prenez ou importez la photo d\'une pièce mécanique, indiquez son libellé : l\'analyseur embarqué reconnaît les signatures de défaillance (rouille, suie, vernis d\'huile, bleuissement thermique, vert-de-gris, fuite, fissuration) et croise avec le libellé de pièce et la base de défauts connus du véhicule sélectionné.</p>');
    h.push('<div class="grid g2" style="margin-top:.8rem">');
    h.push('<div><label>Libellé de la pièce concernée</label><input id="ph-label" list="ph-pieces" autocomplete="off" placeholder="ex : disque de frein, courroie, turbo, coussinet…">');
    h.push('<datalist id="ph-pieces">' + PIECES.map(function (p) { return '<option value="' + esc(p.labels[0]) + '"></option>'; }).join("") + '</datalist></div>');
    h.push('<div><label>Véhicule de référence</label><input readonly value="' + (veh ? esc(veh.brandName + " " + veh.modelName + " · " + veh.label + " " + veh.hp + " ch") : "Aucun véhicule sélectionné (analyse générique)") + '"></div>');
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.8rem">');
    h.push('<button class="btn" data-ph="camera">📷 Prendre une photo</button>');
    h.push('<button class="btn ghost" data-ph="import">🖼 Importer une photo</button>');
    h.push('<button class="btn ghost" data-ph="selftest">🧪 Tester l\'analyseur</button>');
    h.push('<input type="file" id="ph-cam" accept="image/*" capture="environment" hidden>');
    h.push('<input type="file" id="ph-file" accept="image/*" hidden>');
    h.push('</div>');
    h.push('<div id="ph-preview" style="margin-top:.8rem"></div>');
    h.push('<div id="ph-result" style="margin-top:.8rem"></div>');
    if (history.length) {
      h.push('<div class="card" style="margin-top:.9rem"><h2>🕘 Analyses récentes (' + history.length + ')</h2><div class="row" style="margin-top:.5rem">');
      history.slice(0, 8).forEach(function (it, i) {
        h.push('<button class="btn sm ghost" data-ph="open" data-i="' + i + '" style="padding:.2rem">' +
          '<img src="' + it.thumb + '" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:8px;display:block">' +
          '<div class="tiny" style="margin-top:.2rem">' + esc(it.label || "pièce") + '</div></button>');
      });
      h.push('</div></div>');
    }
    h.push('</div>');
    return h.join("");
  }

  function render() {
    if (!window.App || !App.shell) return;
    App.shell(bodyHTML());
    injectNav(true);
    bindPhoto();
    if (current) {
      var pv = document.getElementById("ph-preview");
      if (pv) pv.innerHTML = previewHTML(current.dataUrl, current.label);
      var rs = document.getElementById("ph-result");
      if (rs && current.result) rs.innerHTML = resultHTML(current.result);
    }
  }

  function previewHTML(url, label) {
    return '<div class="row"><img src="' + url + '" alt="photo pièce" style="max-width:220px;max-height:220px;border-radius:12px;border:1px solid var(--line2);object-fit:cover">' +
      '<div><b>' + esc(label || "Photo chargée") + '</b><p class="mut" style="margin-top:.3rem">Photo chargée localement. Lancez ou relancez l\'analyse après avoir saisi le libellé de la pièce.</p>' +
      '<button class="btn sm" data-ph="analyze" style="margin-top:.5rem">🧠 Analyser la pièce</button></div></div>';
  }

  function injectNav(active) {
    var navEl = document.querySelector(".nav");
    if (!navEl) return;
    var btn = navEl.querySelector('[data-pnav="photo"]');
    if (!btn) {
      navEl.insertAdjacentHTML("beforeend", '<button data-pnav="photo">📷 Diagnostic photo</button>');
      btn = navEl.querySelector('[data-pnav="photo"]');
    }
    if (btn) btn.className = active ? "on" : "";
  }

  function bindPhoto() {
    var cam = document.getElementById("ph-cam");
    var file = document.getElementById("ph-file");
    if (cam) cam.onchange = function () { if (cam.files[0]) loadFile(cam.files[0]); cam.value = ""; };
    if (file) file.onchange = function () { if (file.files[0]) loadFile(file.files[0]); file.value = ""; };
  }

  function loadFile(f) {
    if (!f.type || f.type.indexOf("image/") !== 0) { toast("Fichier non image", "bad"); return; }
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var label = (document.getElementById("ph-label") || {}).value || "";
        current = { dataUrl: ev.target.result, img: img, label: label, result: null };
        var pv = document.getElementById("ph-preview");
        if (pv) pv.innerHTML = previewHTML(ev.target.result, label);
        toast("📷 Photo chargée — saisissez le libellé puis Analyser", "ok");
      };
      img.onerror = function () { toast("Image illisible", "bad"); };
      img.src = ev.target.result;
    };
    reader.onerror = function () { toast("Lecture du fichier impossible", "bad"); };
    reader.readAsDataURL(f);
  }

  function runAnalysis() {
    if (!current || !current.img) { toast("Chargez d'abord une photo", "warn"); return; }
    var labelEl = document.getElementById("ph-label");
    var label = labelEl ? labelEl.value.trim() : (current.label || "");
    current.label = label;
    var piece = matchPiece(label);
    var known = knownCards(label, piece);
    var prop = analyzePixels(current.img);
    var res = evaluate(prop, label, piece, known);
    current.result = res;
    var rs = document.getElementById("ph-result");
    if (rs) rs.innerHTML = resultHTML(res);
    var pv = document.getElementById("ph-preview");
    if (pv) pv.innerHTML = previewHTML(current.dataUrl, label);
    pushHistory();
    toast("🧠 Verdict : " + CATS[res.cat].label + " · confiance " + res.confidence + " %", res.cat === "ok" ? "ok" : "warn");
  }

  function thumbOf(url) {
    try {
      var img = current.img;
      var c = document.createElement("canvas"); c.width = 64; c.height = 64;
      c.getContext("2d").drawImage(img, 0, 0, 64, 64);
      return c.toDataURL("image/jpeg", 0.6);
    } catch (e) { return url; }
  }
  function pushHistory() {
    history.unshift({ thumb: thumbOf(current.dataUrl), label: current.label, cat: current.result.cat, conf: current.result.confidence, at: Date.now(), dataUrl: current.dataUrl });
    history = history.slice(0, 12);
    Store.write("tk26.photo", history.map(function (h) { return { thumb: h.thumb, label: h.label, cat: h.cat, conf: h.conf, at: h.at }; }));
  }

  function reportText(res) {
    var L = [];
    L.push("DIAGNOSTIC PHOTO — " + (res.label || "pièce non renseignée"));
    L.push(new Date().toLocaleString("fr-FR"));
    L.push("Verdict : " + CATS[res.cat].label + " · confiance " + res.confidence + " %");
    L.push("Détail : " + CATS[res.cat].detail);
    L.push("");
    L.push("SIGNATURES DÉTECTÉES");
    res.proofs.forEach(function (p) { L.push("• " + p.label + " : " + p.pct + " %"); });
    L.push("");
    L.push("SCORES PAR CATÉGORIE");
    res.order.forEach(function (k) { L.push("• " + CATS[k].label + " : " + Math.round(res.scores[k] * 100)); });
    L.push("");
    L.push("ACTIONS RECOMMANDÉES");
    CATS[res.cat].actions.forEach(function (a) { L.push("• " + a); });
    if (res.known.length) {
      L.push("");
      L.push("DÉFAUTS CONNUS DOCUMENTÉS");
      res.known.forEach(function (c) { L.push("• " + c.title + " [" + CONFIG.KIND[c.kind] + " · " + CONFIG.SEV[c.sev].n + "] — " + c.src); });
    }
    L.push("");
    L.push("Analyse locale gratuite : aucune photo transmise. Verdict indicatif à confirmer par mesure et documentation constructeur.");
    return L.join("\n");
  }

  function selfTest() {
    function synth(fill, noise) {
      var c = document.createElement("canvas"); c.width = 64; c.height = 64;
      var x = c.getContext("2d");
      x.fillStyle = fill; x.fillRect(0, 0, 64, 64);
      if (noise) {
        for (var i = 0; i < 300; i++) {
          x.fillStyle = "rgba(0,0,0," + (Math.random() * 0.25) + ")";
          x.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
        }
      }
      return c;
    }
    var cases = [
      { fill: "#8a4a1f", expect: "corr", name: "rouille" },
      { fill: "#4a5a8a", expect: "heat", name: "bleuissement thermique" },
      { fill: "#3a2410", expect: "lub", name: "vernis / boue d'huile" },
      { fill: "#141414", expect: "dep", name: "suie / calamine" },
      { fill: "#b9bcc0", expect: "ok", name: "métal sain" }
    ];
    var out = [];
    cases.forEach(function (cs) {
      var img = new Image();
      img.src = synth(cs.fill, true).toDataURL();
      /* analyse synchrone impossible sur Image non chargée : on analyse le canvas directement */
      var prop = analyzeCanvas(synth(cs.fill, true));
      var res = evaluate(prop, cs.name, matchPiece(cs.name), []);
      out.push({ name: cs.name, expect: cs.expect, got: res.cat, ok: res.cat === cs.expect });
    });
    var host = document.getElementById("ph-result");
    if (host) {
      host.innerHTML = '<div class="card"><h2>🧪 Auto-test de l\'analyseur</h2>' +
        out.map(function (o) {
          return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span><div class="dc"><div class="dm">' +
            esc(o.name) + ' → attendu ' + CATS[o.expect].label + ' · obtenu ' + CATS[o.got].label + '</div></div></div>';
        }).join("") + '</div>';
    }
    var bad = out.filter(function (o) { return !o.ok; }).length;
    toast(bad ? "⚠ " + bad + " cas d'auto-test en écart" : "✅ Analyseur conforme sur 5 signatures", bad ? "warn" : "ok");
  }
  function analyzeCanvas(c) {
    var S = 200;
    var t = document.createElement("canvas"); t.width = S; t.height = S;
    var ctx = t.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(c, 0, 0, S, S);
    var d = ctx.getImageData(0, 0, S, S).data;
    var n = S * S, cnt = { rust: 0, soot: 0, sticky: 0, oil: 0, heatBlue: 0, heatStraw: 0, green: 0, white: 0, metal: 0, copper: 0, melt: 0, yellow: 0 };
    var lum = new Float32Array(n), spec = 0, dark = 0, i, p = 0;
    for (i = 0; i < n; i++) {
      var r = d[p], g = d[p + 1], b = d[p + 2]; p += 4;
      var hv = hsv(r, g, b), h = hv[0], s = hv[1], v = hv[2];
      lum[i] = v;
      if (v > 0.93) spec++; if (v < 0.12) dark++;
      if (h >= 8 && h <= 38 && s > 0.30 && v > 0.12 && v < 0.75) cnt.rust++;
      if (v < 0.16 && s < 0.30) cnt.soot++;
      if (v < 0.24 && s >= 0.15 && s < 0.55 && h >= 15 && h <= 45) cnt.sticky++;
      if (h >= 18 && h <= 50 && s >= 0.35 && v >= 0.10 && v <= 0.45) cnt.oil++;
      if (h >= 195 && h <= 300 && s >= 0.08 && s <= 0.50 && v >= 0.20 && v <= 0.85) cnt.heatBlue++;
      if (h >= 38 && h <= 62 && s >= 0.30 && s <= 0.85 && v >= 0.45) cnt.heatStraw++;
      if (h >= 70 && h <= 170 && s > 0.25) cnt.green++;
      if (v > 0.86 && s < 0.12) cnt.white++;
      if (v > 0.75 && s < 0.25) cnt.metal++;
      if (h >= 15 && h <= 40 && s > 0.45 && v > 0.45) cnt.copper++;
      if (v > 0.80 && s > 0.55 && (h < 20 || h > 330)) cnt.melt++;
      if (h >= 45 && h <= 70 && s > 0.35 && v > 0.55) cnt.yellow++;
    }
    var hf = 0, samples = 0;
    for (var y = 1; y < S; y += 2) for (var x = 1; x < S; x += 2) {
      hf += Math.abs(lum[y * S + x] - lum[y * S + x - 1]) + Math.abs(lum[y * S + x] - lum[(y - 1) * S + x]); samples++;
    }
    var texture = samples ? hf / samples : 0;
    var prop = {};
    Object.keys(cnt).forEach(function (k) { prop[k] = cnt[k] / n; });
    prop.spec = spec / n; prop.dark = dark / n; prop.texture = texture;
    prop.wet = (prop.spec > 0.015 && prop.dark > 0.15) ? Math.min(1, prop.spec * 6 + prop.dark * 0.4) : prop.spec * 2;
    prop.crack = (texture > 0.10 && prop.dark > 0.25) ? Math.min(1, (texture - 0.10) * 4 + prop.dark * 0.3) : 0;
    prop.tear = (texture > 0.16 && prop.dark > 0.35) ? Math.min(1, (texture - 0.16) * 3) : 0;
    prop.scoring = (prop.metal > 0.25 && texture > 0.06 && texture < 0.14) ? Math.min(1, prop.metal * 1.2) : 0;
    prop.debris = (prop.dark > 0.3 && texture > 0.12 && prop.sticky > 0.05) ? Math.min(1, prop.dark * 0.8) : 0;
    prop.burn = (prop.soot > 0.3 && prop.melt > 0.01) ? Math.min(1, prop.soot) : prop.melt;
    prop.bent = (texture > 0.13 && prop.metal > 0.2) ? Math.min(1, texture * 2) : 0;
    prop.swell = (prop.dark > 0.4 && texture < 0.08) ? Math.min(1, prop.dark * 0.6) : 0;
    prop.glaze = (prop.metal > 0.35 && texture < 0.05) ? Math.min(1, prop.metal) : 0;
    prop.moist = (prop.white > 0.12 && prop.spec > 0.02) ? Math.min(1, prop.white) : 0;
    prop.crush = (prop.dark > 0.3 && prop.crack > 0.2) ? Math.min(1, prop.crack + prop.dark * 0.3) : 0;
    return prop;
  }

  function copyText(txt) {
    function legacy() {
      var ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) { } ta.remove(); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(function () { return true; }).catch(function () { return legacy(); });
    return Promise.resolve(legacy());
  }

  function attach() {
    if (attached || !window.App) return;
    attached = true;
    history = Store.read("tk26.photo", []) || [];

    var origRoute = App.route.bind(App);
    App.route = function () {
      var h = location.hash.replace(/^#\//, "") || "bench";
      if (h.indexOf("photo") === 0) { render(); window.scrollTo({ top: 0 }); return; }
      origRoute(); injectNav(false);
    };
    var origRepaint = App.repaint.bind(App);
    App.repaint = function () { origRepaint(); injectNav(false); };

    document.addEventListener("click", function (e) {
      var pn = e.target.closest ? e.target.closest('[data-pnav="photo"]') : null;
      if (pn) { nav2("#/photo"); return; }
      var el = e.target.closest ? e.target.closest("[data-ph]") : null;
      if (!el) return;
      var a = el.getAttribute("data-ph");
      if (a === "camera") { var c = document.getElementById("ph-cam"); if (c) c.click(); }
      else if (a === "import") { var f = document.getElementById("ph-file"); if (f) f.click(); }
      else if (a === "analyze") runAnalysis();
      else if (a === "selftest") selfTest();
      else if (a === "new") { current = null; render(); }
      else if (a === "copy") {
        if (!guardData()) return;
        if (current && current.result) copyText(reportText(current.result)).then(function (ok) { toast(ok ? "📋 Rapport photo copié" : "Copie indisponible", ok ? "ok" : "bad"); });
      }
      else if (a === "pdf") {
        if (!guardData()) return;
        if (current && current.result) {
          var res = current.result;
          IO.pdf("Diagnostic photo — " + (res.label || "pièce"), [
            { h: "Verdict", lines: [CATS[res.cat].label + " · confiance " + res.confidence + " %", CATS[res.cat].detail] },
            { h: "Signatures détectées", lines: res.proofs.map(function (p) { return p.label + " : " + p.pct + " %"; }) },
            { h: "Actions recommandées", lines: CATS[res.cat].actions },
            { h: "Défauts connus documentés", lines: res.known.length ? res.known.map(function (c) { return c.title + " [" + CONFIG.KIND[c.kind] + "] — " + c.src; }) : ["Aucun"] }
          ]);
          toast("📄 PDF du diagnostic photo généré", "ok");
        }
      }
      else if (a === "open") {
        var i = +el.getAttribute("data-i");
        var it = history[i];
        if (it) { toast("Historique : rechargez la photo pour ré-analyser (« " + (it.label || "pièce") + " », verdict " + CATS[it.cat].label + ")", "warn"); }
      }
    });

    document.addEventListener("change", function (e) {
      if (e.target && e.target.id === "ph-label" && current) { current.label = e.target.value; }
    });
  }
  function nav2(h) { if (location.hash === h) App.route(); else location.hash = h; }

  (function wait() {
    if (window.App && window.Engine && App.shell) attach();
    else setTimeout(wait, 80);
  })();

  return {
    PIECES: PIECES, CATS: CATS,
    attach: attach, render: render, analyze: runAnalysis, evaluate: evaluate,
    matchPiece: matchPiece, report: reportText,
    stats: function () { return { pieces: PIECES.length, cats: Object.keys(CATS).length }; }
  };
})();
