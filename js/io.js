"use strict";
/* ══════════════════════════════════════════════════════════════════════
   IMPORT / EXPORT / PDF — les sorties de données et l'import sont
   strictement réservés à l'administrateur. Un tiers (Expert83) ne peut
   ni importer, ni exporter, ni télécharger, ni installer la base.
   ══════════════════════════════════════════════════════════════════════ */
var IO = (function () {
  var slug = DATA.slug, norm = DATA.norm;

  function tierBlocked() {
    try { return !!window.Session && Session.tier(); } catch (e) { return false; }
  }
  function deniedWhat() { return "Réservé à l'administrateur (mode consultation actif)"; }

  function detect(t) {
    t = t.trim();
    if (t.charAt(0) === "{" || t.charAt(0) === "[") return "json";
    if (/^\s*<\?xml|^\s*<\w+[\s>]/.test(t)) return "xml";
    if (t.indexOf(";") >= 0 && t.indexOf("\n") >= 0 && t.indexOf(",") < 0) return "csv;";
    if (t.indexOf(",") >= 0 && t.indexOf("\n") >= 0) return "csv,";
    if (t.indexOf("\t") >= 0 && t.indexOf("\n") >= 0) return "tsv";
    if (/\b(?:const|var|let)\s+\w+\s*=/.test(t)) return "js";
    return "txt";
  }
  function splitLine(line, sep) {
    var out = [], cur = "", q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === sep && !q) { out.push(cur); cur = ""; }
      else cur += c;
    }
    out.push(cur); return out.map(function (s) { return s.trim(); });
  }
  function table(text, sep) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length < 2) return [];
    var head = splitLine(lines[0], sep).map(function (h) { return norm(h).replace(/ /g, "_"); });
    return lines.slice(1).map(function (l) { var v = splitLine(l, sep), o = {}; head.forEach(function (h, i) { o[h] = v[i] || ""; }); return o; });
  }
  function xml(text) {
    try {
      var doc = new DOMParser().parseFromString(text, "text/xml");
      return Array.from(doc.querySelectorAll("*")).filter(function (e) { return e.children.length > 1; })
        .map(function (e) { var o = {}; Array.from(e.children).forEach(function (c) { o[norm(c.tagName).replace(/ /g, "_")] = c.textContent.trim(); }); return o; });
    } catch (e) { return []; }
  }
  function jsConsts(text) {
    var out = {}, re = /\b(?:const|var|let)\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*/g, m;
    while ((m = re.exec(text))) {
      var name = m[1], i = m.index + m[0].length, depth = 0, inStr = false, q = "", esc = false, started = false;
      for (; i < text.length; i++) {
        var c = text[i];
        if (esc) { esc = false; continue; }
        if (c === "\\") { esc = true; continue; }
        if (inStr) { if (c === q) inStr = false; continue; }
        if (c === "'" || c === '"' || c === "`") { inStr = true; q = c; started = true; continue; }
        if (c === "[" || c === "{") { depth++; started = true; }
        else if (c === "]" || c === "}") { depth--; if (depth === 0) { i++; break; } }
        else if (c === ";" && depth === 0 && started) break;
      }
      var expr = text.slice(m.index + m[0].length, i).replace(/;\s*$/, "");
      try { out[name] = new Function("return (" + expr + ")")(); } catch (e) { }
    }
    return out;
  }
  function parse(text) {
    var f = detect(text);
    try {
      if (f === "json") return { format: f, data: JSON.parse(text) };
      if (f === "csv;") return { format: "csv (;)", data: table(text, ";") };
      if (f === "csv,") return { format: "csv (,)", data: table(text, ",") };
      if (f === "tsv") return { format: "tsv", data: table(text, "\t") };
      if (f === "xml") return { format: "xml", data: xml(text) };
      if (f === "js") return { format: "js (constantes)", data: jsConsts(text) };
      return { format: "texte", data: text.split(/\r?\n/).filter(Boolean).map(function (l) { return { title: l }; }) };
    } catch (e) { return { format: f, error: e.message }; }
  }

  var FUEL = { essence: "Essence", petrol: "Essence", gasoline: "Essence", diesel: "Diesel", gazole: "Diesel",
    hybride: "Hybride", hybrid: "Hybride", hev: "Hybride", mhev: "Hybride", phev: "PHEV",
    electrique: "Électrique", electric: "Électrique", ev: "Électrique", bev: "Électrique", gpl: "GPL", lpg: "GPL" };
  var REG = { fr: "fr", francaise: "fr", france: "fr", eu: "eu", europeenne: "eu", europe: "eu",
    as: "as", asiatique: "as", asia: "as", jp: "as", us: "us", americaine: "us", usa: "us", cn: "cn", chinoise: "cn", china: "cn" };
  var KIND = { rappel: "rappel", recall: "rappel", campagne: "campagne", campaign: "campagne", tsb: "tsb", bulletin: "tsb", panne: "panne", fault: "panne", issue: "panne" };
  var SEV = { critique: "critique", critical: "critique", 4: "critique", eleve: "eleve", high: "eleve", 3: "eleve",
    moyen: "moyen", medium: "moyen", 2: "moyen", info: "info", low: "info", 1: "info" };
  function g(o, keys, d) {
    for (var i = 0; i < keys.length; i++) for (var kk in o)
      if (norm(kk).replace(/ /g, "_") === keys[i] && o[kk] != null && o[kk] !== "") return o[kk];
    return d;
  }
  function arr(v) { return Array.isArray(v) ? v : (typeof v === "string" ? v.split(/[,;|]/).map(function (s) { return s.trim(); }).filter(Boolean) : (v == null ? [] : [v])); }
  function years(v) { var s = String(v || ""), m = s.match(/(\d{4})\D*(\d{4})?/); return m ? [+m[1], +(m[2] || CONFIG.Y1)] : [CONFIG.Y0, CONFIG.Y1]; }

  function toCards(data) {
    var cards = [], engines = [], brands = [], models = [];
    function pushCard(o) {
      var title = g(o, ["title", "titre", "name", "nom", "component", "composant", "libelle"], "Fiche importée");
      var y = years(g(o, ["years", "annees", "annee", "y0", "year_start", "production"], ""));
      var brandRaw = g(o, ["brand", "marque", "brands", "marques", "make"], "");
      var bs = arr(brandRaw).map(function (b) { return slug(String(b)); });
      var modelRaw = g(o, ["model", "modele", "models", "modeles", "target"], "");
      var ts = arr(modelRaw).map(function (m) { return slug(String(m)); });
      var engRaw = g(o, ["engine", "motorisation", "engines", "motorisations", "fam", "famille"], "");
      var fuelRaw = String(g(o, ["energy", "energie", "fuel", "carburant"], ""));
      var kindRaw = String(g(o, ["kind", "nature", "type"], "panne")).toLowerCase();
      var sevRaw = String(g(o, ["severity", "severite", "sev", "gravite"], "moyen")).toLowerCase();
      cards.push({
        id: g(o, ["id", "ref", "reference"], "IMP-" + slug(title) + "-" + Math.random().toString(36).slice(2, 7)),
        origin: "import", scope: ts.length ? "model" : (bs.length ? "brand" : "rule"),
        brands: bs, targets: ts, engPat: norm(String(engRaw)),
        fuel: FUEL[norm(fuelRaw)] || undefined, kind: KIND[norm(kindRaw)] || "panne", sev: SEV[norm(sevRaw)] || "moyen",
        y0: y[0], y1: y[1], title: title,
        sym: String(g(o, ["sym", "symptoms", "symptomes", "detail", "description", "risk", "risque"], "")),
        dtc: arr(g(o, ["dtc", "dtcs", "code", "codes"], "")).map(function (s) { return String(s).toUpperCase(); }),
        src: String(g(o, ["src", "source", "origin"], "Import")),
        organs: arr(g(o, ["organs", "organes", "domains", "domaines"], "")).map(function (s) { return norm(s).slice(0, 6); }).filter(function (s) { return DATA.ORGMAP[s]; }),
        proto: arr(g(o, ["proto", "protocole", "protocol", "steps", "etapes", "fix", "solution", "remedy"], "")),
        parts: String(g(o, ["parts", "pieces", "organes"], "")),
        cost: +g(o, ["cost", "cout", "price"], 0) || 0, hours: +g(o, ["hours", "heures", "time", "temps"], 0) || 0
      });
      var hp = +g(o, ["power", "puissance", "hp", "ch"], 0) || 0;
      if (hp && bs.length && ts.length) engines.push({ brand: bs[0], model: ts[0], label: String(g(o, ["engine", "motorisation", "label"], fuelRaw + " " + hp)),
        fuel: FUEL[norm(fuelRaw)] || "Essence", hp: hp, code: String(g(o, ["code", "code_moteur"], "IMP")),
        disp: +g(o, ["disp", "cylindree", "cm3", "kwh"], 0) || 0, y0: y[0], y1: y[1] });
      if (brandRaw && !modelRaw) brands.push({ name: String(brandRaw), region: REG[norm(String(g(o, ["region", "origine", "pays", "country"], "eu")))] || "eu" });
      if (brandRaw && modelRaw && !hp) models.push({ brand: bs[0], name: String(modelRaw), y0: y[0], y1: y[1] });
    }
    function walk(o) {
      if (Array.isArray(o)) return o.forEach(walk);
      if (o && typeof o === "object") {
        var keys = Object.keys(o).map(function (k) { return norm(k).replace(/ /g, "_"); });
        if (keys.some(function (k) { return ["title", "titre", "name", "nom", "component", "composant"].indexOf(k) >= 0; })) pushCard(o);
        ["brands", "marques", "models", "modeles", "engines", "motorisations", "faults", "pannes", "recalls", "rappels",
          "tsb", "bulletins", "issues", "cards", "fiches", "cat", "vehicles", "vehicules", "data", "items", "results"].forEach(function (k) {
            for (var kk in o) if (norm(kk).replace(/ /g, "_") === k) walk(o[kk]);
          });
        if (o.cat && Array.isArray(o.cat)) o.cat.forEach(function (b) { if (b.models) walk(b.models); });
      }
    }
    walk(data);
    return { cards: cards, engines: engines, brands: brands, models: models };
  }

  function importFile(file) {
    if (tierBlocked()) return Promise.resolve({ ok: false, format: "-", error: deniedWhat() });
    return file.text().then(function (text) {
      var p = parse(text);
      if (p.error) return { ok: false, format: p.format, error: p.error };
      var n = toCards(p.data);
      var res = Engine.ingest(n.cards, "import");
      var custom = Store.read(CONFIG.K.custom, []).concat(n.cards.slice(0, 5000));
      Store.write(CONFIG.K.custom, custom.slice(-20000));
      var h = Store.read(CONFIG.K.hist, []);
      h.unshift({ file: file.name, format: p.format, at: Date.now(), added: res.added, merged: res.merged,
        engines: n.engines.length, brands: n.brands.length, models: n.models.length });
      Store.write(CONFIG.K.hist, h.slice(0, 40));
      Store.audit("IMPORT", file.name + " +" + res.added);
      return { ok: true, format: p.format, added: res.added, merged: res.merged,
        engines: n.engines.length, brands: n.brands.length, models: n.models.length };
    });
  }

  function download(name, content, mime) {
    if (tierBlocked()) return false;
    var b = new Blob([content], { type: mime || "application/json;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 600);
    return true;
  }
  function exportJSON() {
    if (tierBlocked()) return false;
    download("techkevin2026-base-" + new Date().toISOString().slice(0, 10) + ".json",
      JSON.stringify({ app: CONFIG.APP, version: CONFIG.VERSION, exported: new Date().toISOString(),
        stats: Engine.stats(), brands: DATA.BRANDS, models: DATA.MODELS, engines: DATA.ENGINES,
        organs: DATA.ORGANS, dtc: DATA.DTC, cards: Engine.cards(), plans: DATA.OPS, revisions: DATA.REVISE }, null, 1));
    return true;
  }
  function exportCSV(cards) {
    if (tierBlocked()) return false;
    var head = ["id", "kind", "sev", "title", "sym", "dtc", "src", "y0", "y1", "organs", "cost", "hours", "vehicle"];
    function q(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
    var rows = cards.map(function (c) { return head.map(function (k) { return q(Array.isArray(c[k]) ? c[k].join("|") : c[k]); }).join(","); });
    download("techkevin2026-fiches.csv", [head.join(",")].concat(rows).join("\n"), "text/csv;charset=utf-8");
    return true;
  }
  function cardText(c) {
    return [c.title, "Nature : " + CONFIG.KIND[c.kind] + " · Sévérité : " + CONFIG.SEV[c.sev].n + " · " + c.y0 + "–" + c.y1,
      c.vehicle ? ("Véhicule : " + c.vehicle) : "", "Symptômes : " + c.sym, "DTC : " + (c.dtc || []).join(", "),
      "Organes : " + (c.organs || []).map(function (o) { return DATA.ORGMAP[o] ? DATA.ORGMAP[o].n : o; }).join(", "),
      "", "PROTOCOLE DE REMISE EN ÉTAT"].concat((c.proto || []).map(function (p, i) { return (i + 1) + ") " + p; }))
      .concat(["", "Pièces : " + (c.parts || "—"), "Estimation : " + (c.cost || 0) + " € · " + Math.round((c.hours || 0) / 60 * 10) / 10 + " h", "Source : " + c.src])
      .filter(Boolean).join("\n");
  }
  function planText(p) {
    var e = p.engine;
    return ["PLAN D'ENTRETIEN — " + e.brandName + " " + e.modelName, e.label + " " + e.hp + " ch (" + e.kw + " kW) · " + e.code,
      e.tech + " · " + e.dist + " · " + e.y0 + "–" + e.y1,
      "Usage : " + p.use.km.toLocaleString("fr-FR") + " km/an · " + p.use.sev + " · " + p.use.clim,
      "Total 200 000 km : " + p.total.toLocaleString("fr-FR") + " € · " + Math.round(p.mins / 60) + " h",
      "Coût/an : " + p.perYear.toLocaleString("fr-FR") + " € · Coût/1000 km : " + p.per1000 + " €", ""]
      .concat(p.schedule.map(function (s) {
        return s.km.toLocaleString("fr-FR") + " km — " + s.cost + " € · " + Math.round(s.min / 60 * 10) / 10 + " h\n" +
          s.ops.map(function (o) { return "  • " + o.name + (o.cost ? " : " + o.cost + " €" : "") + (o.rev ? " [RÉVISÉ]" : o.crit ? " [CRITIQUE]" : ""); }).join("\n");
      }))
      .join("\n");
  }

  function pdf(title, sections) {
    function esc(s) { return String(s == null ? "" : s).replace(/[^\x20-\x7E\xA0-\xFF]/g, " ").replace(/[()\\]/g, function (c) { return "\\" + c; }); }
    function wrap(t, n) { var w = String(t || "").split(/\s+/), out = [], cur = "";
      w.forEach(function (x) { var s = cur ? cur + " " + x : x; if (s.length > n) { if (cur) out.push(cur); cur = x; } else cur = s; });
      if (cur) out.push(cur); return out.length ? out : [""]; }
    var pages = [], cur = [];
    function add(t, size, bold) { wrap(t, size > 12 ? 58 : 92).forEach(function (l) { if (cur.length >= 48) { pages.push(cur); cur = []; } cur.push({ l: l, size: size, bold: bold }); }); }
    add(title, 17, true); add(CONFIG.APP + " · " + new Date().toLocaleString("fr-FR"), 9); add("", 9);
    sections.forEach(function (s) { if (cur.length > 42) { pages.push(cur); cur = []; } add(s.h, 12, true); (s.lines || []).forEach(function (l) { add(l, 9); }); add("", 9); });
    if (cur.length) pages.push(cur);
    if (!pages.length) pages.push([{ l: "(vide)", size: 10 }]);
    var objs = [], nP = pages.length, fontR = 3 + nP * 2, fontB = 4 + nP * 2;
    objs[1] = "<</Type/Catalog/Pages 2 0 R>>";
    objs[2] = "<</Type/Pages/Kids[" + pages.map(function (_, i) { return (3 + i * 2) + " 0 R"; }).join(" ") + "]/Count " + nP + ">>";
    pages.forEach(function (lines, i) {
      var pid = 3 + i * 2, cid = 4 + i * 2, y = 800, st = "";
      lines.forEach(function (o) { st += "BT /" + (o.bold ? "F2" : "F1") + " " + o.size + " Tf 42 " + y + " Td (" + esc(o.l) + ") Tj ET\n"; y -= o.size + 5; });
      objs[pid] = "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 " + fontR + " 0 R/F2 " + fontB + " 0 R>>>>/Contents " + cid + " 0 R>>";
      objs[cid] = "<</Length " + st.length + ">>\nstream\n" + st + "endstream";
    });
    objs[fontR] = "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>";
    objs[fontB] = "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>";
    var file = "%PDF-1.4\n", off = {};
    var ids = Object.keys(objs).map(Number).sort(function (a, b) { return a - b; });
    ids.forEach(function (id) { off[id] = file.length; file += id + " 0 obj\n" + objs[id] + "\nendobj\n"; });
    var xref = file.length;
    file += "xref\n0 " + (ids.length + 1) + "\n0000000000 65535 f \n" + ids.map(function (id) { return String(off[id]).padStart(10, "0") + " 00000 n \n"; }).join("");
    file += "trailer\n<</Size " + (ids.length + 1) + "/Root 1 0 R>>\nstartxref\n" + xref + "\n%%EOF";
    var bytes = new Uint8Array(file.length);
    for (var i = 0; i < file.length; i++) bytes[i] = file.charCodeAt(i) & 0xFF;
    return new Blob([bytes], { type: "application/pdf" });
  }
  function pdfDownload(name, title, sections) {
    if (tierBlocked()) return false;
    var b = pdf(title, sections), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 600);
    return true;
  }
  function cardPDF(c) {
    if (tierBlocked()) return false;
    return pdfDownload("fiche-" + slug(c.title).slice(0, 40) + ".pdf", c.title, [
      { h: "Identification", lines: [CONFIG.KIND[c.kind] + " · " + CONFIG.SEV[c.sev].n + " · " + c.y0 + "–" + c.y1, c.vehicle || ""] },
      { h: "Symptômes", lines: [c.sym] },
      { h: "Codes DTC liés", lines: [(c.dtc || []).join(", ") || "—"] },
      { h: "Protocole de remise en état", lines: (c.proto || []).map(function (p, i) { return (i + 1) + ") " + p; }) },
      { h: "Pièces et estimation", lines: [c.parts || "—", (c.cost || 0) + " EUR · " + Math.round((c.hours || 0) / 60 * 10) / 10 + " h"] },
      { h: "Source", lines: [c.src, "Confirmer l'éligibilité au VIN avant intervention."] }
    ]);
  }
  function planPDF(p) {
    if (tierBlocked()) return false;
    var e = p.engine;
    var sections = [
      { h: "Véhicule", lines: [e.brandName + " " + e.modelName, e.label + " " + e.hp + " ch (" + e.kw + " kW) · " + e.code, e.tech + " · " + e.dist + " · " + e.y0 + "–" + e.y1] },
      { h: "Synthèse 200 000 km", lines: ["Total : " + p.total + " EUR", "Atelier : " + Math.round(p.mins / 60) + " h",
        "Coût/an (" + p.use.km + " km/an) : " + p.perYear + " EUR", "Coût/1000 km : " + p.per1000 + " EUR",
        "Usage : " + p.use.sev + " · climat " + p.use.clim] }
    ];
    if (p.revs.length) sections.push({ h: "Intervalles révisés", lines: p.revs.map(function (r) { return r[0] + " : " + r[1] + " → " + r[2] + " km (" + r[6] + ")"; }) });
    p.schedule.forEach(function (s) { sections.push({ h: s.km + " km — " + s.cost + " EUR", lines: s.ops.map(function (o) { return o.name + (o.cost ? " (" + o.cost + " EUR)" : "") + (o.rev ? " [REVISE]" : ""); }) }); });
    sections.push({ h: "Réserve", lines: ["Estimations indicatives pièces + main-d'œuvre. Intervalles et références à confirmer au VIN et au carnet constructeur."] });
    return pdfDownload("entretien-" + slug(e.brandName + "-" + e.modelName) + "-" + e.hp + "ch.pdf", "Plan d'entretien — " + e.brandName + " " + e.modelName, sections);
  }
  function template() {
    if (tierBlocked()) return false;
    return download("gabarit-import-techkevin2026.json", JSON.stringify({
      brands: [{ name: "Renault", region: "fr" }],
      models: [{ brand: "Renault", model: "Clio V", y0: 2019 }],
      engines: [{ brand: "Renault", model: "Clio V", engine: "1.0 TCe", energy: "Essence", power: 90, code: "H4Dt", disp: 999 }],
      faults: [{ code: "P0087", title: "Pression rampe insuffisante", severity: 4, kind: "panne",
        symptoms: ["Démarrage difficile", "Mode dégradé"], dtc: ["P0087", "P0191"],
        proto: ["Lecture pression consigne/réel", "Test débits retour", "Remplacement filtre"],
        parts: "Filtre à carburant, pompe HP", cost: 950, hours: 6, brands: ["Renault"], organs: ["inj"], src: "Base atelier" }],
      recalls: [{ id: "R-2026-01", brands: ["Dacia"], models: ["Spring"], kind: "rappel", severity: "critique",
        title: "Assistance de freinage", risk: "Distance allongée", fix: "MAJ logiciel + purge", y0: 2021, y1: 2026, src: "Rappel Conso" }],
      tsb: [{ id: "T-2026-01", brands: ["Peugeot"], engines: ["1.5 bluehdi"], kind: "tsb", severity: "eleve",
        title: "Chaîne 7 mm", problem: "Allongement", fix: "Chaîne 8 mm", dtc: ["P0016", "P0017"], src: "Bulletin constructeur" }]
    }, null, 1));
  }
  return { parse: parse, importFile: importFile, exportJSON: exportJSON, exportCSV: exportCSV, download: download,
    cardText: cardText, planText: planText, cardPDF: cardPDF, planPDF: planPDF, template: template, pdf: pdf,
    tierBlocked: tierBlocked };
})();
