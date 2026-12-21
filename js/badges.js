"use strict";
/* ══════════════════════════════════════════════════════════════════════
   MONOGRAMMES / EMBLÈMES DE MARQUE — SVG VECTORIELS GÉNÉRÉS LOCALEMENT
   Chaque marque du catalogue reçoit un emblème réaliste dessiné en SVG :
   forme du badge propre au constructeur (losange, bouclier, anneau, ovale,
   hexagone, triangle…), fini métallique brossé avec relief, motif
   caractéristique (chevrons, quadrants, étoile à trois branches, quatre
   anneaux, trois ovales, éclair, nœud papillon, trois losanges, ailes,
   croix, flèche, pléiades, horizon, barre, losange interne) et monogramme.
   Les couleurs d'accent reprennent l'identité visuelle de chaque marque.
   Aucune image externe, aucun réseau : tout est vectoriel et hors ligne.
   Intégration automatique : banc, plan d'entretien, catalogue (colonne
   marque) et tiroir de fiche affichent l'emblème de la marque sélectionnée.
   ══════════════════════════════════════════════════════════════════════ */
var Badges = (function () {
  var UID = 0;

  function B(ac, shape, motif, txt) { return { ac: ac, shape: shape, motif: motif, txt: txt }; }

  var BADGES = {
    renault: B("#FFD200", "diamond", "innerdiamond", ""),
    peugeot: B("#00A3E0", "shield", "none", "P"),
    citroen: B("#FF4B4B", "roundel", "chevrons", ""),
    ds: B("#C9A227", "shield", "none", "DS"),
    dacia: B("#8CC63F", "shield", "none", "D"),
    alpine: B("#0091FF", "roundel", "none", "A"),
    volkswagen: B("#00B0F0", "roundel", "none", "VW"),
    audi: B("#D5001C", "plain", "rings4", ""),
    bmw: B("#1C69D4", "roundel", "quadrants", ""),
    mercedes: B("#2EC4B6", "ring", "star3", ""),
    skoda: B("#4BA82E", "ring", "wings", ""),
    seat: B("#E1001E", "shield", "none", "S"),
    cupra: B("#D08700", "triangle", "none", "C"),
    opel: B("#FFD500", "ring", "bolt", ""),
    fiat: B("#B01E2F", "square", "none", "FIAT"),
    "alfa-romeo": B("#C8102E", "roundel", "cross", ""),
    volvo: B("#5AA9E6", "ring", "arrow", ""),
    polestar: B("#E8B004", "plain", "star4", ""),
    mini: B("#E4002C", "roundel", "wings", ""),
    porsche: B("#D5001C", "shield", "none", "P"),
    "land-rover": B("#35C06A", "oval", "none", "LR"),
    jaguar: B("#E0435C", "oval", "none", "J"),
    tesla: B("#E82127", "shield", "none", "T"),
    ford: B("#3E8EDE", "oval", "none", "F"),
    jeep: B("#79C043", "shield", "none", "J"),
    chevrolet: B("#D1A800", "plain", "bowtie", ""),
    rivian: B("#35C0A0", "square", "none", "R"),
    lucid: B("#5A8DEE", "roundel", "none", "L"),
    toyota: B("#EB0A1E", "oval", "ovales3", ""),
    lexus: B("#C9A227", "oval", "none", "L"),
    honda: B("#FF4444", "shield", "none", "H"),
    nissan: B("#C3002F", "roundel", "bar", ""),
    mazda: B("#E0435C", "oval", "wings", ""),
    hyundai: B("#4C8DFF", "oval", "none", "H"),
    kia: B("#FF4B4B", "oval", "none", "KIA"),
    genesis: B("#C9A227", "shield", "wings", ""),
    suzuki: B("#FF5A5F", "roundel", "none", "S"),
    subaru: B("#5AA9E6", "oval", "cluster", ""),
    mitsubishi: B("#FF4444", "plain", "tridiamond", ""),
    byd: B("#E4002C", "roundel", "none", "BYD"),
    mg: B("#FF4B4B", "hex", "none", "MG"),
    xiaomi: B("#FF6900", "roundel", "none", "MI"),
    nio: B("#5A8DEE", "roundel", "horizon", ""),
    xpeng: B("#35C0A0", "plain", "wings", ""),
    zeekr: B("#00D0C4", "square", "none", "Z"),
    leapmotor: B("#00A0E0", "roundel", "none", "L"),
    "lynk-co": B("#5A8DEE", "square", "none", "LC"),
    omoda: B("#00C2FF", "roundel", "none", "O"),
    jaecoo: B("#C8A24B", "square", "none", "J"),
    chery: B("#E4002C", "roundel", "none", "C"),
    gwm: B("#D2002E", "square", "none", "G"),
    geely: B("#5A8DEE", "shield", "none", "G"),
    ssangyong: B("#FF5A5F", "roundel", "none", "S"),
    isuzu: B("#D2002E", "roundel", "none", "I"),
    aiways: B("#00A0E0", "roundel", "none", "A"),
    seres: B("#00B4A0", "roundel", "none", "S"),
    smart: B("#FFD200", "roundel", "none", "S"),
    infiniti: B("#E0435C", "roundel", "horizon", ""),
    acura: B("#E4002C", "roundel", "none", "A"),
    cadillac: B("#C9A227", "shield", "none", "C"),
    lancia: B("#5A8DEE", "shield", "none", "L"),
    abarth: B("#D2002E", "shield", "none", "A")
  };

  var PALETTE = ["#FFD200", "#00A3E0", "#FF4B4B", "#4BA82E", "#D08700", "#5AA9E6", "#E0435C", "#35C0A0", "#C9A227", "#5A8DEE", "#FF6900", "#00D0C4"];

  function nameOf(id) {
    var b = DATA.BRANDS.find(function (x) { return x.id === id; });
    return b ? b.name : String(id || "");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  function initials(name) {
    var w = String(name || "").split(/[\s-]+/).filter(Boolean);
    if (!w.length) return "?";
    if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
    return (w[0][0] + w[1][0]).toUpperCase();
  }
  function resolve(id) {
    if (BADGES[id]) return BADGES[id];
    var n = nameOf(id);
    return B(PALETTE[hash(id) % PALETTE.length], "roundel", "none", initials(n));
  }

  function shape(sh, metal) {
    switch (sh) {
      case "ring": return '<circle cx="24" cy="24" r="19" fill="none" stroke="url(#' + metal + ')" stroke-width="6"/>';
      case "shield": return '<path d="M24 4 L42 10 V25 C42 35 34 42 24 45 C14 42 6 35 6 25 V10 Z" fill="url(#' + metal + ')"/>' +
        '<path d="M24 8 L38 13 V25 C38 33 31 38.5 24 41 C17 38.5 10 33 10 25 V13 Z" fill="#0d141b"/>';
      case "oval": return '<ellipse cx="24" cy="24" rx="21" ry="13.5" fill="url(#' + metal + ')"/>' +
        '<ellipse cx="24" cy="24" rx="17.5" ry="10" fill="#0d141b"/>';
      case "diamond": return '<path d="M24 3 L45 24 L24 45 L3 24 Z" fill="url(#' + metal + ')"/>' +
        '<path d="M24 8 L40 24 L24 40 L8 24 Z" fill="#0d141b"/>';
      case "hex": return '<path d="M24 4 L41 14 V34 L24 44 L7 34 V14 Z" fill="url(#' + metal + ')"/>' +
        '<path d="M24 8.5 L37 16.5 V31.5 L24 39.5 L11 31.5 V16.5 Z" fill="#0d141b"/>';
      case "square": return '<rect x="6" y="6" width="36" height="36" rx="8" fill="url(#' + metal + ')"/>' +
        '<rect x="10" y="10" width="28" height="28" rx="6" fill="#0d141b"/>';
      case "triangle": return '<path d="M24 5 L44 41 H4 Z" fill="url(#' + metal + ')"/>' +
        '<path d="M24 13 L37.5 37 H10.5 Z" fill="#0d141b"/>';
      case "plain": return '';
      default: return '<circle cx="24" cy="24" r="20" fill="url(#' + metal + ')"/>' +
        '<circle cx="24" cy="24" r="15.5" fill="#0d141b"/>';
    }
  }

  function motif(m, ac) {
    switch (m) {
      case "chevrons": return '<g fill="none" stroke="' + ac + '" stroke-width="4" stroke-linecap="round">' +
        '<path d="M12 21 L24 11 L36 21"/><path d="M12 31 L24 21 L36 31"/></g>';
      case "quadrants": return '<path d="M24 24 L24 7 A17 17 0 0 1 41 24 Z" fill="' + ac + '"/>' +
        '<path d="M24 24 L7 24 A17 17 0 0 0 24 41 Z" fill="' + ac + '"/>' +
        '<path d="M24 24 L41 24 A17 17 0 0 1 24 41 Z" fill="#e8eef4"/>' +
        '<path d="M24 24 L24 7 A17 17 0 0 0 7 24 Z" fill="#e8eef4"/>';
      case "star3": return '<g stroke="' + ac + '" stroke-width="4" stroke-linecap="round">' +
        '<path d="M24 24 L24 7"/><path d="M24 24 L38.7 32.5"/><path d="M24 24 L9.3 32.5"/></g>';
      case "star4": return '<g stroke="' + ac + '" stroke-width="4" stroke-linecap="round">' +
        '<path d="M24 6 L24 42"/><path d="M6 24 L42 24"/></g>';
      case "rings4": return '<g fill="none" stroke="' + ac + '" stroke-width="3.4">' +
        '<circle cx="10.5" cy="24" r="8"/><circle cx="19.5" cy="24" r="8"/><circle cx="28.5" cy="24" r="8"/><circle cx="37.5" cy="24" r="8"/></g>';
      case "ovales3": return '<g fill="none" stroke="' + ac + '" stroke-width="3">' +
        '<ellipse cx="24" cy="24" rx="17" ry="11"/><ellipse cx="24" cy="20" rx="7" ry="10"/><ellipse cx="24" cy="27" rx="11" ry="6"/></g>';
      case "bolt": return '<path d="M27 8 L15 26 L22 26 L19 40 L33 20 L25 20 Z" fill="' + ac + '"/>';
      case "bowtie": return '<path d="M5 19 L19 19 L19 15 L29 15 L29 19 L43 19 L43 29 L29 29 L29 33 L19 33 L19 29 L5 29 Z" fill="' + ac + '"/>';
      case "tridiamond": return '<g fill="' + ac + '"><path d="M24 5 L30 15 L24 25 L18 15 Z"/>' +
        '<path d="M13 22 L19 32 L13 42 L7 32 Z"/><path d="M35 22 L41 32 L35 42 L29 32 Z"/></g>';
      case "wings": return '<g fill="' + ac + '"><path d="M4 24 C12 17 18 17 22 21 L22 27 C18 24 12 26 6 29 Z"/>' +
        '<path d="M44 24 C36 17 30 17 26 21 L26 27 C30 24 36 26 42 29 Z"/></g>';
      case "cross": return '<g fill="' + ac + '"><rect x="21" y="8" width="6" height="32" rx="2"/>' +
        '<rect x="8" y="21" width="32" height="6" rx="2"/></g>';
      case "arrow": return '<g stroke="' + ac + '" stroke-width="4" fill="none" stroke-linecap="round">' +
        '<path d="M10 38 L34 14"/><path d="M22 12 L36 12 L36 26"/></g>';
      case "cluster": return '<g fill="' + ac + '"><circle cx="14" cy="16" r="2.6"/><circle cx="22" cy="12" r="2.6"/>' +
        '<circle cx="30" cy="14" r="2.6"/><circle cx="36" cy="20" r="2.6"/><circle cx="18" cy="24" r="2.6"/><circle cx="27" cy="23" r="2.6"/></g>';
      case "horizon": return '<g fill="none" stroke="' + ac + '" stroke-width="3.6" stroke-linecap="round">' +
        '<path d="M10 27 A16 12 0 0 1 38 27"/><path d="M8 33 L40 33"/></g>';
      case "bar": return '<rect x="8" y="20" width="32" height="8" rx="3" fill="' + ac + '"/>';
      case "innerdiamond": return '<path d="M24 11 L37 24 L24 37 L11 24 Z" fill="none" stroke="' + ac + '" stroke-width="4"/>';
      default: return '';
    }
  }

  function label(txt, ac) {
    if (!txt) return "";
    var fs = txt.length > 2 ? 12 : (txt.length > 1 ? 15 : 19);
    return '<text x="24" y="30" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="' + fs + '" font-weight="800" fill="' + ac + '">' + esc(txt) + '</text>';
  }

  function svg(id, size) {
    var b = resolve(id);
    var uid = ++UID;
    var metal = "mt" + uid;
    return '<svg width="' + (size || 28) + '" height="' + (size || 28) + '" viewBox="0 0 48 48" role="img" aria-label="emblème ' + esc(nameOf(id)) + '" style="display:block">' +
      '<defs><linearGradient id="' + metal + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f4f8fb"/><stop offset=".45" stop-color="#b9c4cf"/>' +
      '<stop offset=".55" stop-color="#8d99a6"/><stop offset="1" stop-color="#e2e9ef"/></linearGradient></defs>' +
      shape(b.shape, metal) + motif(b.motif, b.ac) + label(b.txt, b.ac) +
      '</svg>';
  }

  function decorate() {
    if (!window.App || !App.engines) return;
    var e = App.engines()[0] || null;

    /* Banc & plan d'entretien : emblème devant les tags du véhicule */
    var heroes = document.querySelectorAll("#app main .card.hero");
    Array.prototype.forEach.call(heroes, function (hero) {
      var row = null;
      Array.prototype.forEach.call(hero.querySelectorAll(".row"), function (r) {
        if (!row && r.querySelector(".tag.c")) row = r;
      });
      if (!row) return;
      var old = row.querySelector("[data-bk-hero]");
      if (!e) { if (old) old.remove(); return; }
      if (old && old.getAttribute("data-bk-hero") === e.brand) return;
      if (old) old.remove();
      row.insertAdjacentHTML("afterbegin",
        '<span class="bk" data-bk-hero="' + e.brand + '" title="' + esc(nameOf(e.brand)) + '" ' +
        'style="display:inline-flex;align-items:center;margin-right:.45rem;filter:drop-shadow(0 2px 6px rgba(0,0,0,.55))">' +
        svg(e.brand, 34) + '</span>');
    });

    /* Catalogue : emblème dans la colonne marque */
    var rows = document.querySelectorAll("#app main table tbody tr[data-key]");
    Array.prototype.forEach.call(rows, function (tr) {
      var td = tr.querySelector("td");
      if (!td || td.querySelector("[data-bk-cell]")) return;
      var key = tr.getAttribute("data-key");
      var eng = DATA.ENGINES.find(function (x) { return x.key === key; });
      if (!eng) return;
      td.insertAdjacentHTML("afterbegin",
        '<span data-bk-cell="' + eng.brand + '" style="display:inline-flex;vertical-align:-4px;margin-right:.35rem">' + svg(eng.brand, 18) + '</span>');
    });

    /* Tiroir de fiche : emblème de la marque du véhicule sélectionné */
    var dw = document.getElementById("dw");
    if (dw && e && !dw.querySelector("[data-bk-dw]")) {
      var firstRow = dw.querySelector(".row");
      if (firstRow) firstRow.insertAdjacentHTML("afterbegin",
        '<span class="bk" data-bk-dw="' + e.brand + '" style="display:inline-flex;align-items:center;margin-right:.45rem">' + svg(e.brand, 26) + '</span>');
    }
  }

  function check() {
    var missing = DATA.BRANDS.filter(function (b) { return !BADGES[b.id]; }).map(function (b) { return b.id; });
    return { total: DATA.BRANDS.length, dedicated: Object.keys(BADGES).length, generic: missing.length, missing: missing };
  }

  var attached = false;
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    var route = App.route.bind(App);
    var repaint = App.repaint.bind(App);
    var openCard = App.openCard.bind(App);
    App.route = function () { route(); decorate(); };
    App.repaint = function () { repaint(); decorate(); };
    App.openCard = function (id) { openCard(id); decorate(); };
    decorate();
  }

  (function wait() {
    if (window.App && window.DATA && App.engines) attach();
    else setTimeout(wait, 90);
  })();

  return {
    BADGES: BADGES, svg: svg, resolve: resolve, nameOf: nameOf,
    decorate: decorate, attach: attach, check: check,
    stats: function () { var c = check(); return { dedicated: c.dedicated, generic: c.generic, total: c.total }; }
  };
})();
