"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FOND D'ÉCRAN VIVANT — EMBLÈME DE MARQUE + MINIATURE PHOTO-RÉALISTE
  Compose, derrière toute l'interface, une scène de studio automobile :
     · emblème réel de la marque sélectionnée, rendu chrome / filigrane /
       néon, en très grand format, avec halo et relief ;
     · miniature du modèle sélectionné traitée comme une photographie :
       carrosserie à dégradés multiples, reflet de ciel, balayage
       spéculaire, vitrage teinté, jantes according à la motorisation,
       feux avec bloom, ombre de contact, reflet au sol flouté ;
     · atmosphère : poussière lumineuse dérivante, grain argentique,
       vignettage, halo de studio pulsant ;
     · voile de l'interface réglable pour laisser transparaître la scène.
   Tout est dessiné localement en canvas 2D, sans image externe ni réseau.
   Rendu compilé en calques hors écran puis recomposé à chaque image :
   un seul requestAnimationFrame, pixel ratio plafonné, aucune
   reconstruction de géométrie pendant l'animation.
   Panneau de réglages permanent, appliqué à l'instant où il bouge.
   ══════════════════════════════════════════════════════════════════════ */
var Backdrop = (function () {
  var OPT = {
    logoAlpha: 0.30, logoSize: 1.00, logoX: 0.74, logoY: 0.30, logoStyle: "chrome",
    carAlpha: 0.85, carScale: 1.00, carY: 0.72, carX: 0.50,
    blur: 3, grain: 0.35, vignette: 0.55, light: 1.00,
    paint: null, refl: true, motion: true, veil: 0.34
  };
  var DEF = JSON.parse(JSON.stringify(OPT));
  var cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0, running = false, ready = false;
  var bgC = null, sceneC = null, reflC = null, logoC = null, grainC = null;
  var sceneKey = "", logoKey = "", bgKey = "", grainKey = "";
  var dust = [], panelBuilt = false, attached = false;
  var logoImg = null, logoImgKey = "";

  /* ─────────── utilitaires couleur ─────────── */
  function rgb(h) {
    h = String(h || "#888888").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  }
  function hx(a) {
    return "#" + a.map(function (v) {
      var n = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return n.length < 2 ? "0" + n : n;
    }).join("");
  }
  function sh(c, k) {
    var a = rgb(c);
    return hx(k >= 0 ? a.map(function (v) { return v + (255 - v) * k; }) : a.map(function (v) { return v * (1 + k); }));
  }
  function rgba(c, a) { var v = rgb(c); return "rgba(" + v[0] + "," + v[1] + "," + v[2] + "," + a + ")"; }
  function lum(c) { var a = rgb(c); return (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }
  function nf(n) { return Number(n || 0).toLocaleString("fr-FR"); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var ACCENT = {
    renault: "#FFD200", dacia: "#8CC63F", peugeot: "#31d0ff", citroen: "#ff4d5e", ds: "#C9A227",
    opel: "#FFD500", fiat: "#ff4d5e", "alfa-romeo": "#ff4d5e", lancia: "#5A8DEE", abarth: "#ff4d5e",
    volkswagen: "#31d0ff", audi: "#ff4d5e", skoda: "#4BA82E", seat: "#ff4d5e", cupra: "#D08700",
    bmw: "#1C69D4", mini: "#ff4d5e", mercedes: "#2EC4B6", porsche: "#ff4d5e", smart: "#FFD200",
    volvo: "#5AA9E6", polestar: "#E8B004", "land-rover": "#35C06A", jaguar: "#ff4fa3",
    tesla: "#ff4d5e", ford: "#3E8EDE", jeep: "#79C043", chevrolet: "#D1A800", cadillac: "#C9A227",
    rivian: "#35C0A0", lucid: "#5A8DEE", toyota: "#ff4d5e", lexus: "#C9A227", honda: "#ff4d5e",
    nissan: "#ff4d5e", mazda: "#ff4fa3", hyundai: "#4C8DFF", kia: "#ff4d5e", genesis: "#C9A227",
    suzuki: "#ff4d5e", subaru: "#5AA9E6", mitsubishi: "#ff4d5e", byd: "#ff4d5e", mg: "#ff4d5e",
    xiaomi: "#FF6900", nio: "#5A8DEE", xpeng: "#35C0A0", zeekr: "#12e3b2", leapmotor: "#31d0ff",
    "lynk-co": "#5A8DEE", omoda: "#31d0ff", jaecoo: "#C8A24B", chery: "#ff4d5e", gwm: "#ff4d5e",
    geely: "#5A8DEE", ssangyong: "#ff4d5e", isuzu: "#ff4d5e", aiways: "#31d0ff", seres: "#12e3b2",
    alpine: "#0091FF", acura: "#ff4d5e", infiniti: "#ff4fa3"
  };
  function accentOf(b) { return ACCENT[b] || "#31d0ff"; }

  var PAINT = {
    renault: "#E8B71C", dacia: "#6E7A58", peugeot: "#6E7377", citroen: "#EDEEEF", ds: "#14161A",
    opel: "#D9C21A", fiat: "#B0121B", "alfa-romeo": "#8E1B22", lancia: "#22405E", abarth: "#B0121B",
    volkswagen: "#1D4E8C", audi: "#B7BCC0", skoda: "#2E5C4A", seat: "#A31B26", cupra: "#7A5A38",
    bmw: "#1F4E9C", mini: "#AF1F24", mercedes: "#C2C6C9", porsche: "#C4121B", smart: "#DDB41A",
    volvo: "#2C4A6E", polestar: "#E9ECED", "land-rover": "#3B4A3A", jaguar: "#8E1B21",
    tesla: "#E9ECED", ford: "#1F5FA8", jeep: "#4A5A3A", chevrolet: "#A81B22", cadillac: "#131518",
    rivian: "#2C4436", lucid: "#EFF1F2", toyota: "#C4121B", lexus: "#EEEFF0", honda: "#EFF1F2",
    nissan: "#5E6469", mazda: "#A1121B", hyundai: "#1F5A9C", kia: "#A81B22", genesis: "#131518",
    suzuki: "#DDB41A", subaru: "#1F4E9C", mitsubishi: "#A81B22", byd: "#22405E", mg: "#A81B22",
    xiaomi: "#1F7A9C", nio: "#2A5A8C", xpeng: "#EFF1F2", zeekr: "#1F5A8C", leapmotor: "#2A5A8C",
    "lynk-co": "#22405E", omoda: "#1E3A5C", jaecoo: "#3B4A3A", chery: "#A81B22", gwm: "#A81B22",
    geely: "#1E3A5C", ssangyong: "#A81B22", isuzu: "#A81B22", aiways: "#2A5A8C", seres: "#1E3A5C",
    alpine: "#0F5AA8", acura: "#A81B22", infiniti: "#5E6469"
  };
  function paintOf(e) { return OPT.paint || PAINT[e.brand] || "#6E7479"; }

  /* ─────────── silhouette du modèle ─────────── */
  var LOCAL = {
    city: { tail: "hatch", roof: .78, hood: .46, belt: .52, wsB: .22, wsT: .36, rEnd: .74, gEnd: .88, wa: .21, wr: .80, wR: .19, ride: .13, doors: 4, rails: 0, step: 0 },
    hatch: { tail: "hatch", roof: .74, hood: .44, belt: .50, wsB: .26, wsT: .40, rEnd: .76, gEnd: .90, wa: .22, wr: .80, wR: .19, ride: .12, doors: 4, rails: 0, step: 0 },
    sedan: { tail: "notch", roof: .74, hood: .44, belt: .50, wsB: .28, wsT: .42, rEnd: .64, gEnd: .76, trunk: .86, wa: .22, wr: .80, wR: .19, ride: .12, doors: 4, rails: 0, step: 0 },
    aero: { tail: "fast", roof: .72, hood: .42, belt: .49, wsB: .24, wsT: .40, rEnd: .62, gEnd: .88, wa: .21, wr: .81, wR: .20, ride: .11, doors: 4, rails: 0, step: 0 },
    coupe: { tail: "fast", roof: .64, hood: .42, belt: .47, wsB: .32, wsT: .46, rEnd: .58, gEnd: .86, wa: .22, wr: .80, wR: .21, ride: .09, doors: 2, rails: 0, step: 0 },
    estate: { tail: "box", roof: .76, hood: .44, belt: .50, wsB: .27, wsT: .40, rEnd: .88, gEnd: .94, wa: .21, wr: .81, wR: .19, ride: .12, doors: 4, rails: 1, step: 0 },
    suv: { tail: "hatch", roof: .84, hood: .52, belt: .58, wsB: .27, wsT: .40, rEnd: .80, gEnd: .92, wa: .21, wr: .81, wR: .22, ride: .17, doors: 4, rails: 1, step: 0 },
    suvCoupe: { tail: "fast", roof: .82, hood: .52, belt: .58, wsB: .27, wsT: .41, rEnd: .60, gEnd: .90, wa: .21, wr: .81, wR: .23, ride: .17, doors: 4, rails: 0, step: 0 },
    suvBig: { tail: "box", roof: .88, hood: .54, belt: .60, wsB: .27, wsT: .39, rEnd: .90, gEnd: .95, wa: .20, wr: .82, wR: .23, ride: .19, doors: 4, rails: 1, step: 1 },
    van: { tail: "box", roof: .96, hood: .52, belt: .60, wsB: .18, wsT: .30, rEnd: .95, gEnd: .96, wa: .17, wr: .85, wR: .19, ride: .15, doors: 4, rails: 1, step: 1 },
    lcv: { tail: "box", roof: .92, hood: .50, belt: .58, wsB: .20, wsT: .32, rEnd: .94, gEnd: .93, wa: .18, wr: .84, wR: .19, ride: .16, doors: 4, rails: 1, step: 1 },
    pickup: { tail: "bed", roof: .88, hood: .56, belt: .60, wsB: .22, wsT: .33, rEnd: .52, gEnd: .56, bed: .58, wa: .19, wr: .84, wR: .24, ride: .22, doors: 4, rails: 1, step: 1 }
  };
  function segKey(seg) {
    var s = String(seg || "").toLowerCase();
    if (/quadricycle/.test(s)) return "city";
    if (/pick-?up|tout-terrain/.test(s)) return "pickup";
    if (/utilitaire|fourgon/.test(s)) return "van";
    if (/van|monospace|combi/.test(s)) return "van";
    if (/ludospace/.test(s)) return "lcv";
    if (/break/.test(s)) return "estate";
    if (/fastback/.test(s)) return "aero";
    if (/coup|roadster|cabriolet/.test(s)) return "coupe";
    if (/suv.*coup/.test(s)) return "suvCoupe";
    if (/suv.*(7 places|luxe|familial)/.test(s)) return "suvBig";
    if (/suv/.test(s)) return "suv";
    if (/berline/.test(s)) return "sedan";
    if (/citadine|micro|kei/.test(s)) return "city";
    return "hatch";
  }
  function profileOf(e) {
    if (window.Vehicle && Vehicle.resolve) {
      var r = Vehicle.resolve(e);
      if (r && r.prof) {
        var p = r.prof;
        return {
          tail: p.tail, roof: p.roof, hood: p.hood, belt: p.belt, wsB: p.wsBase, wsT: p.wsTop,
          rEnd: p.roofEnd, gEnd: p.glassEnd, trunk: p.trunk, bed: p.bedStart, wa: p.wa, wr: p.wr,
          wR: p.wheelR, ride: p.ride, doors: p.doors, rails: p.rails, step: p.step,
          gen: r.gen, sig: r.sig, key: r.key
        };
      }
    }
    var k = segKey(e.seg), b = LOCAL[k], o = {};
    for (var q in b) if (Object.prototype.hasOwnProperty.call(b, q)) o[q] = b[q];
    o.gen = e.seg || "—"; o.sig = "Signature constructeur"; o.key = k;
    return o;
  }

  function engine() {
    if (!window.App || !App.engines) return null;
    return App.engines()[0] || null;
  }

  /* ─────────── emblème de marque ─────────── */
  function nativeLogo(c, brand, S, accent) {
    var m = S / 2, R = S * 0.42, i, a;
    var chrome = c.createLinearGradient(0, m - R, 0, m + R);
    chrome.addColorStop(0, "#f6fafc"); chrome.addColorStop(.42, "#b9c4cf");
    chrome.addColorStop(.56, "#78838b"); chrome.addColorStop(1, "#e4ebef");
    c.save();
    c.translate(m, m);
    if (brand === "audi") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.035;
      for (i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * S * 0.19, 0, S * 0.155, 0, 6.2832); c.stroke(); }
    } else if (brand === "mercedes") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.035;
      c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
      c.lineWidth = S * 0.045; c.lineCap = "round";
      for (i = 0; i < 3; i++) {
        a = -Math.PI / 2 + i * 2.0944;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); c.stroke();
      }
    } else if (brand === "bmw") {
      c.fillStyle = "#0d1114"; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill();
      c.fillStyle = "#e9eff3"; c.beginPath(); c.arc(0, 0, R * 0.74, 0, 6.2832); c.fill();
      c.fillStyle = accent;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 0.74, -Math.PI / 2, 0); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 0.74, Math.PI / 2, Math.PI); c.closePath(); c.fill();
      c.strokeStyle = chrome; c.lineWidth = S * 0.03; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
    } else if (brand === "volkswagen") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.035;
      c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
      c.lineWidth = S * 0.05; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(-R * .42, -R * .52); c.lineTo(0, -R * .04); c.lineTo(R * .42, -R * .52); c.stroke();
      c.beginPath(); c.moveTo(-R * .58, R * .06); c.lineTo(-R * .26, R * .58); c.lineTo(0, R * .12); c.lineTo(R * .26, R * .58); c.lineTo(R * .58, R * .06); c.stroke();
    } else if (brand === "renault" || brand === "dacia") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.045; c.lineJoin = "round";
      c.beginPath(); c.moveTo(0, -R); c.lineTo(R * .70, 0); c.lineTo(0, R); c.lineTo(-R * .70, 0); c.closePath(); c.stroke();
      c.lineWidth = S * 0.022;
      c.beginPath(); c.moveTo(0, -R * .62); c.lineTo(R * .42, 0); c.lineTo(0, R * .62); c.lineTo(-R * .42, 0); c.closePath(); c.stroke();
    } else if (brand === "toyota") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.038;
      c.beginPath(); c.ellipse(0, 0, R, R * .66, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, -R * .18, R * .34, R * .50, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, R * .16, R * .62, R * .28, 0, 0, 6.2832); c.stroke();
    } else if (brand === "tesla") {
      c.fillStyle = chrome;
      c.beginPath(); c.moveTo(-R * .78, -R * .48); c.quadraticCurveTo(0, -R * .86, R * .78, -R * .48);
      c.lineTo(R * .60, -R * .22); c.quadraticCurveTo(0, -R * .52, -R * .60, -R * .22); c.closePath(); c.fill();
      c.fillRect(-R * .16, -R * .34, R * .32, R * 1.16);
    } else if (brand === "citroen") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.055; c.lineJoin = "round"; c.lineCap = "round";
      for (i = 0; i < 2; i++) {
        var oy = -R * .28 + i * R * .60;
        c.beginPath(); c.moveTo(-R * .74, oy + R * .30); c.lineTo(0, oy - R * .22); c.lineTo(R * .74, oy + R * .30); c.stroke();
      }
    } else if (brand === "peugeot") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.032;
      c.beginPath(); c.moveTo(0, -R); c.lineTo(R * .78, -R * .52); c.lineTo(R * .66, R * .40);
      c.quadraticCurveTo(0, R * 1.02, -R * .66, R * .40); c.lineTo(-R * .78, -R * .52); c.closePath(); c.stroke();
      c.fillStyle = chrome;
      c.beginPath(); c.moveTo(-R * .22, R * .40); c.lineTo(-R * .10, -R * .34); c.lineTo(R * .10, -R * .34);
      c.lineTo(R * .22, R * .40); c.lineTo(0, R * .62); c.closePath(); c.fill();
    } else if (brand === "honda") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.035;
      c.beginPath(); c.moveTo(-R * .78, -R * .62); c.lineTo(R * .78, -R * .62); c.lineTo(R * .62, R * .62); c.lineTo(-R * .62, R * .62); c.closePath(); c.stroke();
      c.lineWidth = S * 0.075; c.lineCap = "butt";
      c.beginPath(); c.moveTo(-R * .34, -R * .34); c.lineTo(-R * .34, R * .34); c.moveTo(R * .34, -R * .34); c.lineTo(R * .34, R * .34);
      c.moveTo(-R * .34, 0); c.lineTo(R * .34, 0); c.stroke();
    } else if (brand === "mazda") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.035;
      c.beginPath(); c.ellipse(0, 0, R, R * .68, 0, 0, 6.2832); c.stroke();
      c.lineWidth = S * 0.05; c.lineCap = "round";
      c.beginPath(); c.moveTo(-R * .60, -R * .18); c.quadraticCurveTo(0, R * .52, R * .60, -R * .18); c.stroke();
      c.beginPath(); c.moveTo(-R * .34, -R * .30); c.lineTo(0, R * .06); c.lineTo(R * .34, -R * .30); c.stroke();
    } else if (brand === "hyundai") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.035;
      c.beginPath(); c.ellipse(0, 0, R, R * .66, 0, 0, 6.2832); c.stroke();
      c.lineWidth = S * 0.07; c.lineCap = "round";
      c.beginPath(); c.moveTo(-R * .38, -R * .30); c.lineTo(-R * .28, R * .30); c.moveTo(R * .38, -R * .30); c.lineTo(R * .28, R * .30);
      c.moveTo(-R * .32, 0); c.lineTo(R * .32, 0); c.stroke();
    } else if (brand === "kia") {
      c.fillStyle = chrome; c.font = "800 " + (S * 0.24) + "px Arial,Helvetica,sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("KIA", 0, 0);
      c.strokeStyle = chrome; c.lineWidth = S * 0.022;
      c.beginPath(); c.ellipse(0, 0, R, R * .52, 0, 0, 6.2832); c.stroke();
    } else if (brand === "ford") {
      c.fillStyle = "#123a6b"; c.beginPath(); c.ellipse(0, 0, R, R * .56, 0, 0, 6.2832); c.fill();
      c.strokeStyle = chrome; c.lineWidth = S * 0.026; c.beginPath(); c.ellipse(0, 0, R, R * .56, 0, 0, 6.2832); c.stroke();
      c.fillStyle = "#eef4f8"; c.font = "italic 700 " + (S * 0.22) + "px Georgia,serif";
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Ford", 0, S * 0.01);
    } else if (brand === "volvo") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.038;
      c.beginPath(); c.arc(0, 0, R * .86, 0, 6.2832); c.stroke();
      c.lineWidth = S * 0.05; c.lineCap = "round";
      c.beginPath(); c.moveTo(-R * .60, R * .60); c.lineTo(R * .70, -R * .70); c.stroke();
      c.beginPath(); c.moveTo(R * .30, -R * .78); c.lineTo(R * .82, -R * .78); c.lineTo(R * .82, -R * .26); c.stroke();
      c.lineWidth = S * 0.06; c.beginPath(); c.moveTo(-R * .96, 0); c.lineTo(R * .96, 0); c.stroke();
    } else if (brand === "porsche") {
      c.fillStyle = chrome;
      c.beginPath(); c.moveTo(-R * .72, -R * .82); c.lineTo(R * .72, -R * .82); c.lineTo(R * .62, R * .34);
      c.quadraticCurveTo(0, R * 1.02, -R * .62, R * .34); c.closePath(); c.fill();
      c.fillStyle = "#12181c";
      c.beginPath(); c.moveTo(-R * .56, -R * .66); c.lineTo(R * .56, -R * .66); c.lineTo(R * .48, R * .26);
      c.quadraticCurveTo(0, R * .82, -R * .48, R * .26); c.closePath(); c.fill();
      c.fillStyle = accent; c.fillRect(-R * .16, -R * .40, R * .32, R * .74);
    } else if (brand === "jeep") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.03;
      for (i = 0; i < 7; i++) {
        var gx = -R * .68 + i * R * .226;
        c.beginPath(); c.roundRect ? c.roundRect(gx, -R * .40, R * .14, R * .80, R * .07) : c.rect(gx, -R * .40, R * .14, R * .80);
        c.stroke();
      }
      c.beginPath(); c.arc(-R * .94, 0, R * .20, 0, 6.2832); c.stroke();
      c.beginPath(); c.arc(R * .94, 0, R * .20, 0, 6.2832); c.stroke();
    } else if (brand === "mitsubishi") {
      c.fillStyle = accent;
      for (i = 0; i < 3; i++) {
        a = -Math.PI / 2 + i * 2.0944;
        c.save(); c.rotate(a);
        c.beginPath(); c.moveTo(0, -R * .12); c.lineTo(R * .34, -R * .70); c.lineTo(0, -R * 1.02); c.lineTo(-R * .34, -R * .70); c.closePath(); c.fill();
        c.restore();
      }
    } else if (brand === "subaru") {
      c.strokeStyle = chrome; c.lineWidth = S * 0.03;
      c.beginPath(); c.ellipse(0, 0, R, R * .62, 0, 0, 6.2832); c.stroke();
      c.fillStyle = accent;
      var pts = [[-.46, -.16], [-.16, -.30], [.12, -.22], [.38, -.06], [-.28, .16], [.06, .12]];
      pts.forEach(function (p, k2) {
        var rr = S * (k2 === 1 ? .052 : .034);
        c.beginPath();
        for (i = 0; i < 8; i++) {
          a = i / 8 * 6.2832; var rad = i % 2 ? rr * .42 : rr;
          var px = p[0] * R + Math.cos(a) * rad, py = p[1] * R + Math.sin(a) * rad;
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill();
      });
    } else if (brand === "chevrolet") {
      c.fillStyle = accent;
      c.beginPath();
      c.moveTo(-R, -R * .22); c.lineTo(-R * .34, -R * .22); c.lineTo(-R * .34, -R * .46);
      c.lineTo(R * .34, -R * .46); c.lineTo(R * .34, -R * .22); c.lineTo(R, -R * .22);
      c.lineTo(R, R * .22); c.lineTo(R * .34, R * .22); c.lineTo(R * .34, R * .46);
      c.lineTo(-R * .34, R * .46); c.lineTo(-R * .34, R * .22); c.lineTo(-R, R * .22);
      c.closePath(); c.fill();
      c.strokeStyle = chrome; c.lineWidth = S * 0.02; c.stroke();
    } else {
      c.strokeStyle = chrome; c.lineWidth = S * 0.032;
      c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
      c.fillStyle = chrome;
      var name = (window.DATA && DATA.BRANDS) ? (DATA.BRANDS.find(function (b) { return b.id === brand; }) || {}).name : brand;
      var ini = String(name || brand || "?").split(/[\s-]+/).filter(Boolean);
      var txt = ini.length > 1 ? (ini[0][0] + ini[1][0]).toUpperCase() : String(ini[0] || "?").slice(0, 2).toUpperCase();
      c.font = "800 " + (S * 0.30) + "px Arial,Helvetica,sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(txt, 0, S * 0.015);
    }
    c.restore();
  }

  function buildLogo(e) {
    var key = e.brand + "|" + OPT.logoStyle;
    if (logoC && logoKey === key) return;
    logoKey = key;
    var S = 640;
    logoC = document.createElement("canvas");
    logoC.width = S; logoC.height = S;
    var c = logoC.getContext("2d");
    var accent = accentOf(e.brand);
    if (OPT.logoStyle === "neon") {
      c.shadowColor = accent; c.shadowBlur = 46;
      nativeLogo(c, e.brand, S, accent);
      c.shadowBlur = 22;
      nativeLogo(c, e.brand, S, accent);
      c.shadowBlur = 0;
    } else if (OPT.logoStyle === "wire") {
      c.globalAlpha = .9;
      nativeLogo(c, e.brand, S, accent);
    } else {
      c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
      nativeLogo(c, e.brand, S, accent);
      c.shadowBlur = 0; c.shadowOffsetY = 0;
      var g = c.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, "rgba(255,255,255,.30)");
      g.addColorStop(.45, "rgba(255,255,255,0)");
      g.addColorStop(.55, "rgba(255,255,255,.14)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = g; c.fillRect(0, 0, S, S);
      c.globalCompositeOperation = "source-over";
    }
    if (window.Badges && Badges.svg && OPT.logoStyle !== "wire") {
      var bk = e.brand + "|" + OPT.logoStyle;
      if (logoImgKey !== bk) {
        logoImgKey = bk; logoImg = null;
        var im = new Image();
        im.onload = function () { logoImg = im; logoKey = ""; };
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(Badges.svg(e.brand, 512));
      }
    }
  }

  /* ─────────── miniature photo-réaliste ─────────── */
  function wheel(c, cx, cy, r, style, brake) {
    var i, a, ri = r * .62, hub = r * .17;
    c.fillStyle = "#0b0f12"; c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.fill();
    var tg = c.createLinearGradient(cx, cy - r, cx, cy + r);
    tg.addColorStop(0, "#242c31"); tg.addColorStop(.5, "#12181c"); tg.addColorStop(1, "#080c0f");
    c.strokeStyle = tg; c.lineWidth = r * .17; c.beginPath(); c.arc(cx, cy, r * .90, 0, 6.2832); c.stroke();
    c.fillStyle = "#161d22"; c.beginPath(); c.arc(cx, cy, r * .78, 0, 6.2832); c.fill();
    var dg = c.createRadialGradient(cx - ri * .3, cy - ri * .3, ri * .1, cx, cy, ri);
    dg.addColorStop(0, "#b6c0c7"); dg.addColorStop(1, "#5c666d");
    c.fillStyle = dg; c.beginPath(); c.arc(cx, cy, ri * .95, 0, 6.2832); c.fill();
    c.fillStyle = brake;
    c.beginPath(); c.arc(cx, cy, ri * .92, -0.9, 0.5); c.arc(cx, cy, ri * .60, 0.5, -0.9, true); c.closePath(); c.fill();
    var rg = c.createLinearGradient(cx - ri, cy - ri, cx + ri, cy + ri);
    rg.addColorStop(0, "#f4f8fa"); rg.addColorStop(.44, "#aeb8bf"); rg.addColorStop(.56, "#6f797f"); rg.addColorStop(1, "#dde5ea");
    if (style === "aero") {
      c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, ri, 0, 6.2832); c.fill();
      c.fillStyle = "rgba(12,18,22,.55)";
      for (i = 0; i < 7; i++) {
        a = i / 7 * 6.2832;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * hub * 1.3, cy + Math.sin(a) * hub * 1.3);
        c.lineTo(cx + Math.cos(a + .55) * ri * .94, cy + Math.sin(a + .55) * ri * .94);
        c.lineTo(cx + Math.cos(a + .16) * ri * .94, cy + Math.sin(a + .16) * ri * .94);
        c.closePath(); c.fill();
      }
    } else if (style === "steel") {
      c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, ri, 0, 6.2832); c.fill();
      c.fillStyle = "rgba(12,18,22,.6)";
      for (i = 0; i < 5; i++) { a = i / 5 * 6.2832; c.beginPath(); c.arc(cx + Math.cos(a) * ri * .6, cy + Math.sin(a) * ri * .6, ri * .19, 0, 6.2832); c.fill(); }
    } else {
      c.fillStyle = "#0f1519"; c.beginPath(); c.arc(cx, cy, ri, 0, 6.2832); c.fill();
      var n = style === "multi" ? 10 : 5, w = style === "multi" ? .055 : style === "sport" ? .13 : .10;
      c.fillStyle = rg;
      for (i = 0; i < n; i++) {
        a = i / n * 6.2832;
        var offs = style === "twin" ? [-.10, .10] : [0];
        offs.forEach(function (o) {
          var aa = a + o;
          c.beginPath();
          c.moveTo(cx + Math.cos(aa - w * .5) * hub, cy + Math.sin(aa - w * .5) * hub);
          c.lineTo(cx + Math.cos(aa - w * .34) * ri * .96, cy + Math.sin(aa - w * .34) * ri * .96);
          c.lineTo(cx + Math.cos(aa + w * .34) * ri * .96, cy + Math.sin(aa + w * .34) * ri * .96);
          c.lineTo(cx + Math.cos(aa + w * .5) * hub, cy + Math.sin(aa + w * .5) * hub);
          c.closePath(); c.fill();
        });
      }
    }
    c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, hub, 0, 6.2832); c.fill();
    c.fillStyle = "#39434a";
    for (i = 0; i < 5; i++) { a = i / 5 * 6.2832 + .3; c.beginPath(); c.arc(cx + Math.cos(a) * hub * .6, cy + Math.sin(a) * hub * .6, hub * .16, 0, 6.2832); c.fill(); }
    c.strokeStyle = "rgba(190,205,215,.6)"; c.lineWidth = 1.4;
    c.beginPath(); c.arc(cx, cy, ri, 0, 6.2832); c.stroke();
  }

  function lamps(c, brand, x, y, w, h, ev) {
    var led = ev ? "#9fe9ff" : "#e8f6ff", i;
    c.save();
    c.shadowColor = led; c.shadowBlur = h * 1.6;
    c.fillStyle = led; c.strokeStyle = led; c.lineCap = "round"; c.lineJoin = "round";
    if (brand === "peugeot") {
      for (i = 0; i < 3; i++) c.fillRect(x + i * w * .26, y + h * .1, w * .13, h * .8);
    } else if (brand === "citroen") {
      c.lineWidth = h * .17;
      c.beginPath(); c.moveTo(x, y + h * .55); c.lineTo(x + w * .5, y + h * .12); c.lineTo(x + w, y + h * .55); c.stroke();
      c.globalAlpha = .8;
      c.beginPath(); c.moveTo(x, y + h * .92); c.lineTo(x + w * .5, y + h * .5); c.lineTo(x + w, y + h * .92); c.stroke();
    } else if (brand === "renault" || brand === "dacia" || brand === "alpine" || brand === "ford") {
      c.lineWidth = h * .16;
      c.beginPath(); c.moveTo(x + w * .86, y + h * .12); c.lineTo(x + w * .2, y + h * .12); c.lineTo(x + w * .2, y + h * .88); c.lineTo(x + w * .86, y + h * .88); c.stroke();
    } else if (brand === "volvo" || brand === "polestar") {
      c.fillRect(x, y + h * .34, w, h * .18);
      c.fillRect(x + w * .36, y + h * .06, w * .2, h * .86);
    } else if (brand === "bmw" || brand === "mini") {
      c.lineWidth = h * .16;
      c.beginPath(); c.moveTo(x, y + h * .3); c.lineTo(x + w * .55, y + h * .3); c.lineTo(x + w * .55, y + h * .8); c.stroke();
      c.beginPath(); c.moveTo(x + w * .45, y + h * .2); c.lineTo(x + w, y + h * .2); c.lineTo(x + w, y + h * .7); c.stroke();
    } else if (brand === "hyundai" || brand === "kia" || brand === "genesis" || brand === "audi") {
      for (i = 0; i < 6; i++) c.fillRect(x + i * w * .17, y + h * .3, w * .11, h * .4);
    } else if (brand === "porsche") {
      for (i = 0; i < 4; i++) { c.beginPath(); c.arc(x + w * (.16 + i * .23), y + h * .5, h * .16, 0, 6.2832); c.fill(); }
    } else if (brand === "nissan" || brand === "infiniti") {
      c.lineWidth = h * .17;
      c.beginPath(); c.moveTo(x, y + h * .86); c.lineTo(x + w * .62, y + h * .14); c.lineTo(x + w, y + h * .4); c.stroke();
    } else {
      c.fillRect(x, y + h * .3, w, h * .22);
      c.globalAlpha = .7; c.fillRect(x + w * .1, y + h * .66, w * .8, h * .14);
    }
    c.restore();
  }

  function buildScene(e) {
    var P = profileOf(e);
    var key = e.key + "|" + paintOf(e) + "|" + OPT.light.toFixed(2);
    if (sceneC && sceneKey === key) return P;
    sceneKey = key;
    var SW = 1500, SH = 620;
    sceneC = document.createElement("canvas");
    sceneC.width = SW; sceneC.height = SH;
    var c = sceneC.getContext("2d");
    var paint = paintOf(e), L = OPT.light;
    var bw = SW * .86, bh = SH * .60;
    var x0 = (SW - bw) / 2, ground = SH * .80;
    var ride = Math.max(10, P.ride * bh);
    var sill = ground - ride, roof = ground - P.roof * bh, hood = ground - P.hood * bh, belt = ground - P.belt * bh;
    function u(f) { return x0 + f * bw; }
    var r = Math.min(bh * .30, P.wR * bh);
    var wa = u(P.wa), wr = u(P.wr), cy = ground - r;
    var style = e.ev ? "aero" : /pick|tout-terrain/i.test(e.seg || "") ? "steel" : e.hp >= 250 ? "multi" : e.hp >= 150 ? "sport" : "twin";
    var brake = e.hp >= 300 ? "#e0342c" : e.hp >= 200 ? "#d8a12a" : "#7d878e";

    /* ombre de contact */
    c.save();
    c.filter = "blur(18px)";
    c.fillStyle = "rgba(0,0,0,.62)";
    c.beginPath(); c.ellipse(SW / 2, ground + 14, bw * .47, 22, 0, 0, 6.2832); c.fill();
    c.restore();

    /* carrosserie */
    function bodyPath() {
      c.beginPath();
      c.moveTo(u(.020), sill);
      c.lineTo(u(.008), sill - bh * .10);
      c.quadraticCurveTo(u(0), hood + bh * .07, u(.070), hood);
      c.lineTo(u(P.wsB), hood - bh * .012);
      c.lineTo(u(P.wsT), roof);
      c.lineTo(u(P.rEnd), roof);
      if (P.tail === "notch") {
        c.lineTo(u(P.trunk || .86), belt - bh * .06);
        c.lineTo(u(.965), belt - bh * .05);
        c.quadraticCurveTo(u(.995), belt - bh * .02, u(.988), sill - bh * .09);
      } else if (P.tail === "fast") {
        c.quadraticCurveTo(u(P.rEnd + .16), roof + bh * .06, u(.955), belt - bh * .02);
        c.quadraticCurveTo(u(.995), belt + bh * .02, u(.985), sill - bh * .09);
      } else if (P.tail === "bed") {
        c.lineTo(u(P.rEnd + .03), belt);
        c.lineTo(u(P.bed || .58), belt);
        c.lineTo(u(P.bed || .58), belt - bh * .10);
        c.lineTo(u(.985), belt - bh * .10);
        c.lineTo(u(.99), sill - bh * .08);
      } else if (P.tail === "box") {
        c.lineTo(u(.972), belt - bh * .02);
        c.quadraticCurveTo(u(.995), belt + bh * .02, u(.985), sill - bh * .09);
      } else {
        c.lineTo(u(.955), belt + bh * .01);
        c.quadraticCurveTo(u(.995), belt + bh * .05, u(.985), sill - bh * .09);
      }
      c.lineTo(u(.978), sill);
      c.closePath();
    }
    var pg = c.createLinearGradient(0, roof - 20, 0, sill + 10);
    pg.addColorStop(0, sh(paint, clamp(.62 * L, 0, .92)));
    pg.addColorStop(.18, sh(paint, clamp(.30 * L, 0, .8)));
    pg.addColorStop(.42, sh(paint, .04));
    pg.addColorStop(.58, paint);
    pg.addColorStop(.76, sh(paint, -.26));
    pg.addColorStop(.92, sh(paint, -.48));
    pg.addColorStop(1, sh(paint, -.62));
    bodyPath(); c.fillStyle = pg; c.fill();
    c.strokeStyle = sh(paint, lum(paint) > .6 ? -.48 : -.62); c.lineWidth = 2; c.stroke();

    /* reflet de ciel sur les surfaces hautes */
    c.save(); bodyPath(); c.clip();
    var sky = c.createLinearGradient(0, roof, 0, belt);
    sky.addColorStop(0, "rgba(190,232,255," + (.34 * L).toFixed(3) + ")");
    sky.addColorStop(.55, "rgba(120,180,215," + (.10 * L).toFixed(3) + ")");
    sky.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sky; c.fillRect(0, roof - 30, SW, belt - roof + 30);
    var sweep = c.createLinearGradient(u(.10), roof, u(.62), sill);
    sweep.addColorStop(0, "rgba(255,255,255,0)");
    sweep.addColorStop(.42, "rgba(255,255,255," + (.16 * L).toFixed(3) + ")");
    sweep.addColorStop(.52, "rgba(255,255,255," + (.26 * L).toFixed(3) + ")");
    sweep.addColorStop(.64, "rgba(255,255,255,0)");
    c.fillStyle = sweep; c.fillRect(0, 0, SW, SH);
    c.fillStyle = "rgba(0,0,0,.34)";
    c.fillRect(0, sill - bh * .10, SW, bh * .12);
    c.restore();

    /* ligne de caisse */
    c.strokeStyle = sh(paint, .72); c.globalAlpha = .5; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(u(.09), belt + bh * .075); c.lineTo(u(.93), belt + bh * .065); c.stroke();
    c.globalAlpha = 1;

    /* vitrage */
    c.beginPath();
    c.moveTo(u(P.wsB + .035), belt - bh * .012);
    c.lineTo(u(P.wsT + .035), roof + bh * .035);
    c.lineTo(u(Math.min(P.rEnd - .02, P.gEnd - .03)), roof + bh * .035);
    c.lineTo(u(P.gEnd), belt - bh * .02);
    c.closePath();
    var gg = c.createLinearGradient(u(P.wsB), roof, u(P.gEnd), belt);
    gg.addColorStop(0, "rgba(176,222,244,.52)");
    gg.addColorStop(.38, "rgba(38,58,72,.86)");
    gg.addColorStop(.72, "rgba(16,26,34,.95)");
    gg.addColorStop(1, "rgba(58,86,102,.72)");
    c.fillStyle = gg; c.fill();
    c.strokeStyle = sh(paint, -.6); c.lineWidth = 2; c.stroke();
    c.save(); c.clip();
    c.fillStyle = "rgba(210,240,255,.16)";
    c.beginPath(); c.moveTo(u(P.wsB), belt); c.lineTo(u(P.wsT + .12), roof); c.lineTo(u(P.wsT + .26), roof); c.lineTo(u(P.wsB + .18), belt); c.closePath(); c.fill();
    c.restore();
    var pil = P.doors >= 4 ? [P.wsT + (P.gEnd - P.wsT) * .42, P.wsT + (P.gEnd - P.wsT) * .74] : [P.wsT + (P.gEnd - P.wsT) * .55];
    c.strokeStyle = sh(paint, -.55); c.lineWidth = 7;
    pil.forEach(function (pf) { c.beginPath(); c.moveTo(u(pf), roof + bh * .04); c.lineTo(u(pf + .012), belt - bh * .02); c.stroke(); });

    /* portes, poignées, rétro */
    c.strokeStyle = sh(paint, -.44); c.lineWidth = 1.8; c.globalAlpha = .85;
    var dl = P.doors >= 4 ? [P.wsB + .10, (P.wsB + P.gEnd) / 2 + .02, P.gEnd - .04] : [(P.wsB + P.gEnd) / 2 + .04];
    dl.forEach(function (df) { c.beginPath(); c.moveTo(u(df), belt - bh * .01); c.lineTo(u(df + .006), sill - bh * .05); c.stroke(); });
    c.globalAlpha = 1;
    c.fillStyle = e.ev ? sh(paint, -.34) : "#cfd8de";
    (P.doors >= 4 ? [P.wsB + .16, P.gEnd - .14] : [P.wsB + .20]).forEach(function (hf) {
      c.beginPath();
      var hx0 = u(hf), hy0 = belt + bh * .045, hw = bw * .045, hh = 8;
      c.moveTo(hx0 + hh / 2, hy0); c.lineTo(hx0 + hw - hh / 2, hy0);
      c.quadraticCurveTo(hx0 + hw, hy0, hx0 + hw, hy0 + hh / 2);
      c.quadraticCurveTo(hx0 + hw, hy0 + hh, hx0 + hw - hh / 2, hy0 + hh);
      c.lineTo(hx0 + hh / 2, hy0 + hh);
      c.quadraticCurveTo(hx0, hy0 + hh, hx0, hy0 + hh / 2);
      c.quadraticCurveTo(hx0, hy0, hx0 + hh / 2, hy0);
      c.fill();
    });
    c.fillStyle = sh(paint, -.28);
    c.beginPath();
    c.moveTo(u(P.wsB + .015), belt - bh * .01);
    c.lineTo(u(P.wsB + .015) - bw * .035, belt - bh * .045);
    c.lineTo(u(P.wsB + .015) - bw * .057, belt - bh * .033);
    c.lineTo(u(P.wsB + .015) - bw * .027, belt + bh * .003);
    c.closePath(); c.fill();

    /* bas de caisse, marchepied */
    c.fillStyle = "rgba(10,16,20,.66)";
    c.fillRect(u(.06), sill - bh * .04, bw * .88, bh * .04);
    if (P.step) { c.fillStyle = "#2b343a"; c.fillRect(u(.16), sill + 3, bw * .66, 8); }

    /* arches + roues */
    c.fillStyle = "#080d10";
    [wa, wr].forEach(function (cx) { c.beginPath(); c.arc(cx, sill, r * 1.22, Math.PI, 0); c.closePath(); c.fill(); });
    [wa, wr].forEach(function (cx) { wheel(c, cx, cy, r, style, brake); });

    /* feux */
    var hlY = hood + bh * .02, hlH = Math.max(14, bh * .075);
    c.fillStyle = "#0d1418";
    c.beginPath(); c.moveTo(u(.012), hlY); c.lineTo(u(.085), hlY - bh * .008); c.lineTo(u(.085), hlY + hlH); c.lineTo(u(.014), hlY + hlH * .9); c.closePath(); c.fill();
    lamps(c, e.brand, u(.018), hlY + hlH * .08, bw * .062, hlH * .84, e.ev);
    var tlY = P.tail === "bed" ? belt - bh * .09 : belt + bh * .01;
    c.save(); c.shadowColor = "#ff3b47"; c.shadowBlur = 26;
    c.fillStyle = "#ff4d5e"; c.fillRect(u(.958), tlY + bh * .012, bw * .028, bh * .030);
    c.fillStyle = "#ff8a3c"; c.globalAlpha = .85; c.fillRect(u(.958), tlY + bh * .056, bw * .028, bh * .022);
    c.restore();

    /* pare-chocs */
    c.fillStyle = "#141c21";
    c.beginPath(); c.moveTo(u(.008), sill - bh * .10); c.lineTo(u(.055), sill - bh * .09); c.lineTo(u(.055), sill - bh * .02); c.lineTo(u(.010), sill - bh * .015); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(u(.945), sill - bh * .09); c.lineTo(u(.99), sill - bh * .085); c.lineTo(u(.988), sill - bh * .015); c.lineTo(u(.945), sill - bh * .02); c.closePath(); c.fill();

    /* énergie */
    if (e.ev) {
      c.fillStyle = sh(paint, -.34);
      c.fillRect(u(.80), belt + bh * .03, bw * .055, bh * .055);
      c.strokeStyle = "#31d0ff"; c.lineWidth = 2; c.strokeRect(u(.80), belt + bh * .03, bw * .055, bh * .055);
      c.save(); c.shadowColor = "#31d0ff"; c.shadowBlur = 14; c.fillStyle = "#31d0ff";
      c.beginPath(); c.arc(u(.8275), belt + bh * .058, 5, 0, 6.2832); c.fill(); c.restore();
    } else {
      var pipes = e.hp >= 200 ? 2 : 1;
      for (var pi = 0; pi < pipes; pi++) {
        c.fillStyle = "#98a2a9"; c.fillRect(u(.90 + pi * .045), sill - bh * .014, bw * .032, 10);
        c.fillStyle = "#080d10"; c.fillRect(u(.903 + pi * .045), sill - bh * .010, bw * .026, 5);
      }
    }
    if (e.hev || e.fuel === "PHEV") {
      c.fillStyle = sh(paint, -.3); c.fillRect(u(.14), belt + bh * .03, bw * .05, bh * .05);
      c.strokeStyle = "#9dff3d"; c.lineWidth = 1.8; c.strokeRect(u(.14), belt + bh * .03, bw * .05, bh * .05);
    }
    if (P.rails) {
      c.fillStyle = "#39434a";
      c.fillRect(u(P.wsT + .03), roof - 9, bw * Math.max(.05, P.rEnd - P.wsT - .06), 6);
      c.fillRect(u(P.wsT + .06), roof - 4, 7, 5);
      c.fillRect(u(P.rEnd - .08), roof - 4, 7, 5);
    }
    if (P.tail === "bed") {
      c.fillStyle = "rgba(10,16,20,.5)";
      for (var bi = 0; bi < 5; bi++) c.fillRect(u((P.bed || .58) + .04 + bi * .075), belt - bh * .095, 3, bh * .085);
    }
    c.fillStyle = sh(paint, -.3);
    c.beginPath(); c.moveTo(u(P.rEnd - .06), roof); c.lineTo(u(P.rEnd - .06) + bw * .028, roof - bh * .03); c.lineTo(u(P.rEnd - .06) + bw * .04, roof); c.closePath(); c.fill();
    c.fillStyle = "rgba(232,238,242,.92)"; c.fillRect(u(.44), sill - bh * .075, bw * .10, bh * .045);
    c.fillStyle = "#1f4e9c"; c.fillRect(u(.44), sill - bh * .075, bw * .014, bh * .045);

    /* reflet au sol pré-rendu */
    reflC = document.createElement("canvas");
    reflC.width = SW; reflC.height = SH;
    var rc = reflC.getContext("2d");
    rc.save();
    rc.translate(0, ground * 2 + 26);
    rc.scale(1, -1);
    rc.filter = "blur(" + (2 + OPT.blur * 0.9).toFixed(1) + "px)";
    rc.globalAlpha = .40;
    rc.drawImage(sceneC, 0, 0);
    rc.restore();
    rc.globalCompositeOperation = "destination-in";
    var fade = rc.createLinearGradient(0, ground + 20, 0, SH);
    fade.addColorStop(0, "rgba(0,0,0,.75)");
    fade.addColorStop(.55, "rgba(0,0,0,.20)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    rc.fillStyle = fade; rc.fillRect(0, 0, SW, SH);
    rc.globalCompositeOperation = "source-over";
    return P;
  }

  function buildBg() {
    var key = W + "x" + H + "|" + OPT.vignette.toFixed(2) + "|" + OPT.light.toFixed(2);
    if (bgC && bgKey === key) return;
    bgKey = key;
    bgC = document.createElement("canvas");
    bgC.width = Math.max(1, Math.round(W * dpr));
    bgC.height = Math.max(1, Math.round(H * dpr));
    var c = bgC.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = c.createLinearGradient(0, 0, W * .35, H);
    g.addColorStop(0, "#061a28");
    g.addColorStop(.34, "#0a2a3d");
    g.addColorStop(.62, "#07202e");
    g.addColorStop(1, "#030d15");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var mesh = [
      [W * .18, H * .18, "#0e4a63", .55],
      [W * .84, H * .26, "#123f5e", .48],
      [W * .62, H * .88, "#0b3a44", .42],
      [W * .06, H * .78, "#132a4a", .40]
    ];
    mesh.forEach(function (m) {
      var rg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], Math.max(W, H) * m[3]);
      rg.addColorStop(0, rgba(m[2], .55 * OPT.light));
      rg.addColorStop(1, rgba(m[2], 0));
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    });
    var fl = c.createLinearGradient(0, H * .70, 0, H);
    fl.addColorStop(0, "rgba(4,14,22,0)");
    fl.addColorStop(1, "rgba(2,8,14,.85)");
    c.fillStyle = fl; c.fillRect(0, H * .70, W, H * .30);
    var v = c.createRadialGradient(W * .5, H * .46, Math.min(W, H) * .20, W * .5, H * .5, Math.max(W, H) * .82);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(1,5,10," + clamp(OPT.vignette, 0, .95).toFixed(2) + ")");
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  function buildGrain() {
    if (grainC) return;
    var S = 128;
    grainC = document.createElement("canvas");
    grainC.width = S; grainC.height = S;
    var c = grainC.getContext("2d");
    var img = c.createImageData(S, S), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 120 + Math.random() * 135;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 26 + Math.random() * 40;
    }
    c.putImageData(img, 0, 0);
    grainKey = "ok";
  }

  function seedDust() {
    dust = [];
    for (var i = 0; i < 46; i++) {
      dust.push({
        x: Math.random() * W, y: Math.random() * H,
        r: .7 + Math.random() * 2.6,
        vx: (Math.random() - .5) * 9, vy: -(4 + Math.random() * 16),
        a: .06 + Math.random() * .22, ph: Math.random() * 6.283
      });
    }
  }

  function frame(now) {
    if (!running) return;
    if (!last) last = now;
    var dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    if (OPT.motion) t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (bgC) ctx.drawImage(bgC, 0, 0, W, H);

    var e = engine();
    if (e) {
      buildLogo(e);
      var P = buildScene(e);
      var accent = accentOf(e.brand);

      /* halo studio pulsant */
      var pulse = .5 + .5 * Math.sin(t * .55);
      var halo = ctx.createRadialGradient(W * OPT.logoX, H * OPT.logoY, 0, W * OPT.logoX, H * OPT.logoY, Math.max(W, H) * .38);
      halo.addColorStop(0, rgba(accent, (.10 + .07 * pulse) * OPT.light * OPT.logoAlpha * 2));
      halo.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

      /* emblème */
      var ls = Math.min(W, H) * .62 * OPT.logoSize;
      ctx.save();
      ctx.globalAlpha = clamp(OPT.logoAlpha, 0, 1);
      ctx.translate(W * OPT.logoX, H * OPT.logoY);
      ctx.rotate(Math.sin(t * .18) * .022);
      if (OPT.blur > 0) ctx.filter = "blur(" + (OPT.blur * .55).toFixed(1) + "px)";
      if (logoImg && OPT.logoStyle !== "wire") {
        ctx.drawImage(logoImg, -ls / 2, -ls / 2, ls, ls);
      } else if (logoC) {
        ctx.drawImage(logoC, -ls / 2, -ls / 2, ls, ls);
      }
      ctx.filter = "none";
      ctx.restore();

      /* véhicule + reflet */
      var cw = Math.min(W * 1.02, 1500) * OPT.carScale;
      var chh = cw * (620 / 1500);
      var cx0 = W * OPT.carX - cw / 2;
      var bob = OPT.motion ? Math.sin(t * .7) * 3 : 0;
      var cy0 = H * OPT.carY - chh * .80 + bob;
      if (OPT.refl && reflC) {
        ctx.save();
        ctx.globalAlpha = clamp(OPT.carAlpha * .55, 0, 1);
        ctx.drawImage(reflC, cx0, cy0, cw, chh);
        ctx.restore();
      }
      if (sceneC) {
        ctx.save();
        ctx.globalAlpha = clamp(OPT.carAlpha, 0, 1);
        ctx.drawImage(sceneC, cx0, cy0, cw, chh);
        ctx.restore();
      }
      /* signature lumineuse au sol */
      var lg = ctx.createLinearGradient(0, cy0 + chh * .80, 0, cy0 + chh * .92);
      lg.addColorStop(0, rgba(accent, .16 * OPT.carAlpha));
      lg.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = lg;
      ctx.fillRect(cx0 + cw * .08, cy0 + chh * .80, cw * .84, chh * .12);
      if (P) { /* P conservé pour cohérence de scène */ }
    }

    /* poussière lumineuse */
    for (var i = 0; i < dust.length; i++) {
      var p = dust[i];
      if (OPT.motion) {
        p.x += (p.vx + Math.sin(t * .6 + p.ph) * 6) * dt;
        p.y += p.vy * dt;
        if (p.y < -12) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 10;
        if (p.x > W + 12) p.x = -10;
      }
      ctx.fillStyle = "rgba(190,235,255," + (p.a * (.5 + .5 * Math.sin(t * 1.2 + p.ph))).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }

    /* grain argentique */
    if (OPT.grain > 0 && grainC) {
      var pat = ctx.createPattern(grainC, "repeat");
      ctx.save();
      ctx.globalAlpha = clamp(OPT.grain * .5, 0, .5);
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = pat;
      ctx.translate((t * 13) % 128 - 128, (t * 7) % 128 - 128);
      ctx.fillRect(0, 0, W + 256, H + 256);
      ctx.restore();
    }
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgKey = ""; buildBg(); seedDust();
  }

  function applyVeil() {
    var st = document.getElementById("bd-style");
    if (!st) { st = document.createElement("style"); st.id = "bd-style"; document.head.appendChild(st); }
    var a = (1 - clamp(OPT.veil, 0, .62) * .78).toFixed(3);
    st.textContent =
      "#sea{position:fixed;inset:0;z-index:-1}" +
      "#bd{position:fixed;inset:0;z-index:0;pointer-events:none}" +
      "#app{position:relative;z-index:2}" +
      "#app .card{background:rgba(8,26,38," + a + ")!important;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}" +
      "#app .card.hero{background:linear-gradient(135deg,rgba(10,36,52," + a + "),rgba(6,22,34," + a + "))!important}" +
      "#bd-panel .scroll::-webkit-scrollbar,#veh-test::-webkit-scrollbar{width:10px;height:10px}" +
      "#bd-panel .scroll::-webkit-scrollbar-track{background:#07202c;border-radius:8px}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb{background:linear-gradient(#31d0ff,#12e3b2);border-radius:8px;border:2px solid #07202c}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#9dff3d,#31d0ff)}" +
      "#bd-panel .scroll{scrollbar-color:#31d0ff #07202c;scrollbar-width:thin}";
  }

  function start() {
    if (ready) return;
    cv = document.getElementById("bd");
    if (!cv) {
      cv = document.createElement("canvas");
      cv.id = "bd"; cv.setAttribute("aria-hidden", "true");
      document.body.insertBefore(cv, document.body.firstChild);
    }
    ctx = cv.getContext("2d");
    if (!ctx) return;
    ready = true;
    applyVeil();
    buildGrain();
    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    });
    running = true; last = 0; raf = requestAnimationFrame(frame);
  }

  /* ─────────── panneau de réglages permanent ─────────── */
  function rng(k, label, min, max, step, unit) {
    return '<div class="ctl"><label>' + label + ' <output id="bo-' + k + '">' + OPT[k] + (unit || "") + '</output></label>' +
      '<input type="range" data-bd="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + OPT[k] + '"></div>';
  }
  function sel(k, label, opts) {
    return '<div class="ctl"><label>' + label + '</label><select data-bd="' + k + '">' +
      opts.map(function (o) { return '<option value="' + o[0] + '" ' + (String(OPT[k]) === String(o[0]) ? "selected" : "") + '>' + esc(o[1]) + '</option>'; }).join("") +
      '</select></div>';
  }
  function chk(k, label) {
    return '<div class="ctl"><label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0;gap:.4rem">' +
      '<input type="checkbox" data-bd="' + k + '" ' + (OPT[k] ? "checked" : "") + '> ' + label + '</label></div>';
  }
  function panelHTML() {
    var e = engine(), h = [];
    var P = e ? profileOf(e) : null;
    h.push('<div class="card" id="bd-panel" style="border-color:#ff4fa3">');
    h.push('<div class="row"><h2>🎬 Fond d\'écran — emblème &amp; miniature photo</h2><div class="sp"></div>');
    if (e) {
      h.push('<span class="tag c">' + esc(e.brandName + " " + e.modelName) + '</span>');
      h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
      h.push('<span class="tag g">' + esc(P.gen) + '</span>');
      h.push('<span class="tag v">' + esc(P.sig) + '</span>');
    } else h.push('<span class="pill">aucun véhicule sélectionné — scène neutre</span>');
    h.push('<span class="pill on" id="bd-state">scène active</span></div>');
    h.push('<p class="mut" style="margin-top:.35rem">L\'emblème de la marque et la miniature du modèle sont composés en direct derrière l\'interface : carrosserie à reflets de ciel, jantes selon la motorisation, feux à signature de marque, ombre de contact, reflet au sol, poussière lumineuse, grain argentique et vignettage. Le voile de l\'interface laisse transparaître la scène.</p>');
    h.push('<div class="seadock" style="margin-top:.7rem">');
    h.push(rng("logoAlpha", "Opacité emblème", 0, 1, .02, ""));
    h.push(rng("logoSize", "Taille emblème", .3, 2.2, .05, "×"));
    h.push(rng("logoX", "Emblème · horizontal", 0, 1, .02, ""));
    h.push(rng("logoY", "Emblème · vertical", 0, 1, .02, ""));
    h.push(sel("logoStyle", "Rendu emblème", [["chrome", "Chrome relief"], ["neon", "Néon"], ["wire", "Filigrane"]]));
    h.push(rng("carAlpha", "Opacité miniature", 0, 1, .02, ""));
    h.push(rng("carScale", "Échelle miniature", .5, 1.6, .05, "×"));
    h.push(rng("carX", "Miniature · horizontal", 0, 1, .02, ""));
    h.push(rng("carY", "Miniature · vertical", .2, 1.1, .02, ""));
    h.push('<div class="ctl"><label>Teinte carrosserie <output id="bo-paint">' + esc(e ? paintOf(e) : "#6E7479") + '</output></label><input type="color" data-bd="paint" value="' + (e ? paintOf(e) : "#6E7479") + '" style="height:34px;padding:2px"></div>');
    h.push(rng("blur", "Profondeur de champ", 0, 12, .5, " px"));
    h.push(rng("light", "Lumière studio", .3, 2, .05, "×"));
    h.push(rng("grain", "Grain argentique", 0, 1, .05, ""));
    h.push(rng("vignette", "Vignettage", 0, .95, .05, ""));
    h.push(rng("veil", "Voile interface", 0, .62, .02, ""));
    h.push(chk("refl", "Reflet au sol"));
    h.push(chk("motion", "Animation de la scène"));
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.7rem">');
    h.push('<button class="btn sm ghost" data-bd-a="reset">↺ Défaut</button>');
    h.push('<button class="btn sm ghost" data-bd-a="random">🎲 Aléatoire</button>');
    if (!Session.tier()) h.push('<button class="btn sm" data-bd-a="png">🖼 Exporter le fond</button>');
    h.push('<button class="btn sm ghost" data-bd-a="test">🧪 Tester la scène</button>');
    h.push('<div class="sp"></div><button class="btn sm bad" data-bd-a="hide">👁 Masquer le fond</button>');
    h.push('</div>');
    h.push('<div id="bd-test" class="scroll" style="margin-top:.6rem;max-height:26vh"></div>');
    h.push('</div>');
    return h.join("");
  }
  function syncOutputs() {
    ["logoAlpha", "logoSize", "logoX", "logoY", "carAlpha", "carScale", "carX", "carY", "blur", "light", "grain", "vignette", "veil"].forEach(function (k) {
      var o = document.getElementById("bo-" + k);
      if (o) o.textContent = OPT[k] + (k === "blur" ? " px" : (k === "logoSize" || k === "carScale" || k === "light") ? "×" : "");
    });
    var e = engine(), po = document.getElementById("bo-paint");
    if (po && e) po.textContent = paintOf(e);
  }
  function render() {
    var main = document.querySelector("#app main");
    if (!main) return;
    var old = document.getElementById("bd-panel");
    var w = document.createElement("div");
    w.innerHTML = panelHTML();
    if (!w.firstChild) return;
    if (old) old.parentNode.replaceChild(w.firstChild, old);
    else main.insertBefore(w.firstChild, main.firstChild);
    panelBuilt = true;
    syncOutputs();
  }
  function mount() {
    if (!window.App || !Session.get()) return;
    var main = document.querySelector("#app main");
    if (!main) return;
    if (!document.getElementById("bd-panel")) render();
    else syncOutputs();
  }

  function invalidate(k) {
    if (k === "paint" || k === "light") { sceneKey = ""; bgKey = ""; }
    if (k === "blur") sceneKey = "";
    if (k === "vignette" || k === "light") bgKey = "";
    if (k === "logoStyle") { logoKey = ""; logoImgKey = ""; logoImg = null; }
    if (k === "veil") applyVeil();
    syncOutputs();
    var st = document.getElementById("bd-state");
    if (st) st.textContent = "scène active · " + (engine() ? engine().brandName : "neutre");
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : "");
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () { el.style.opacity = "0"; setTimeout(function () { el.remove(); }, 300); }, 4000);
  }

  function exportPNG() {
    if (Session.tier()) { toast("🔒 Mode consultation : export désactivé", "bad"); return; }
    if (!cv) return;
    cv.toBlob(function (b) {
      if (!b) { toast("Export impossible", "bad"); return; }
      var e = engine();
      var a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "fond-" + (e ? e.brand + "-" + String(e.modelName).replace(/\W+/g, "-") : "scene") + ".png";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 700);
      toast("🖼 Fond exporté en PNG", "ok");
    }, "image/png");
  }

  function selfTest() {
    var host = document.getElementById("bd-test");
    var e = engine(), out = [], bad = 0;
    var checks = [
      ["canvas dimensionné", !!(cv && cv.width > 0 && cv.height > 0)],
      ["boucle d'animation unique", running && raf > 0],
      ["décor compilé", !!bgC],
      ["grain compilé", !!grainC],
      ["poussière initialisée", dust.length > 0]
    ];
    if (e) {
      buildLogo(e); buildScene(e);
      checks.push(["emblème compilé", !!logoC]);
      checks.push(["miniature compilée", !!sceneC && sceneC.width === 1500]);
      checks.push(["reflet compilé", !!reflC]);
      var P = profileOf(e);
      checks.push(["silhouette résolue", !!(P && P.tail && P.gEnd)]);
      var before = sceneKey;
      buildScene(e);
      checks.push(["cache stable (pas de reconstruction)", sceneKey === before]);
    }
    checks.forEach(function (c) { if (!c[1]) bad++; out.push({ k: c[0], ok: c[1] }); });
    if (host) {
      host.innerHTML = '<div class="card" style="margin:0"><h3>🧪 Auto-test de la scène — ' + (checks.length - bad) + '/' + checks.length + ' conformes</h3>' +
        out.map(function (o) {
          return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span><div class="dc"><div class="dm">' + esc(o.k) + '</div></div></div>';
        }).join("") + '</div>';
    }
    toast(bad ? "⚠ " + bad + " contrôle(s) en écart" : "✅ Scène de fond conforme (" + checks.length + " contrôles)", bad ? "warn" : "ok");
  }

  function randomize() {
    OPT.logoAlpha = Math.round((.12 + Math.random() * .5) * 50) / 50;
    OPT.logoSize = Math.round((.5 + Math.random() * 1.5) * 20) / 20;
    OPT.logoX = Math.round(Math.random() * 20) / 20;
    OPT.logoY = Math.round((.1 + Math.random() * .6) * 20) / 20;
    OPT.logoStyle = ["chrome", "neon", "wire"][Math.floor(Math.random() * 3)];
    OPT.carAlpha = Math.round((.5 + Math.random() * .5) * 50) / 50;
    OPT.carScale = Math.round((.7 + Math.random() * .8) * 20) / 20;
    OPT.carY = Math.round((.55 + Math.random() * .45) * 50) / 50;
    OPT.blur = Math.round(Math.random() * 16) / 2;
    OPT.light = Math.round((.6 + Math.random() * 1.2) * 20) / 20;
    OPT.grain = Math.round(Math.random() * 20) / 20;
    OPT.vignette = Math.round(Math.random() * 16) / 20;
    var e = engine();
    if (e) {
      var keys = Object.keys(PAINT);
      OPT.paint = PAINT[keys[Math.floor(Math.random() * keys.length)]];
    }
    logoKey = ""; logoImgKey = ""; logoImg = null; sceneKey = ""; bgKey = "";
    syncControls();
    invalidate("veil");
    toast("🎬 Scène aléatoire appliquée", "ok");
  }
  function reset() {
    Object.keys(DEF).forEach(function (k) { OPT[k] = DEF[k]; });
    logoKey = ""; logoImgKey = ""; logoImg = null; sceneKey = ""; bgKey = "";
    syncControls();
    invalidate("veil");
    toast("↺ Scène par défaut", "ok");
  }
  function syncControls() {
    var p = document.getElementById("bd-panel");
    if (!p) return;
    ["logoAlpha", "logoSize", "logoX", "logoY", "carAlpha", "carScale", "carX", "carY", "blur", "light", "grain", "vignette", "veil"].forEach(function (k) {
      var el = p.querySelector('[data-bd="' + k + '"]');
      if (el) el.value = OPT[k];
    });
    var st = p.querySelector('[data-bd="logoStyle"]');
    if (st) st.value = OPT.logoStyle;
    ["refl", "motion"].forEach(function (k) {
      var el = p.querySelector('[data-bd="' + k + '"]');
      if (el) el.checked = !!OPT[k];
    });
    var e = engine(), pc = p.querySelector('[data-bd="paint"]');
    if (pc && e) pc.value = paintOf(e);
    syncOutputs();
  }

  var hidden = false;
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    start();
    var route = App.route.bind(App);
    var repaint = App.repaint.bind(App);
    App.route = function () { route(); sceneKey = ""; logoKey = ""; mount(); };
    App.repaint = function () { repaint(); mount(); };

    document.addEventListener("input", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      var k = el.getAttribute("data-bd");
      if (k === "paint") OPT.paint = el.value;
      else if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = el.value;
      else OPT[k] = parseFloat(el.value);
      invalidate(k);
    });
    document.addEventListener("change", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      var k = el.getAttribute("data-bd");
      if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = el.value;
      else if (k === "paint") OPT.paint = el.value;
      else OPT[k] = parseFloat(el.value);
      invalidate(k);
    });
    document.addEventListener("click", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd-a]") : null;
      if (!el) return;
      var a = el.getAttribute("data-bd-a");
      if (a === "reset") reset();
      else if (a === "random") randomize();
      else if (a === "png") exportPNG();
      else if (a === "test") selfTest();
      else if (a === "hide") {
        hidden = !hidden;
        if (cv) cv.style.opacity = hidden ? "0" : "1";
        el.textContent = hidden ? "👁 Afficher le fond" : "👁 Masquer le fond";
        toast(hidden ? "Fond masqué" : "Fond rétabli", "ok");
      }
    });
    mount();
  }

  (function wait() {
    if (window.App && window.DATA && window.Session && App.engines) attach();
    else setTimeout(wait, 90);
  })();

  return {
    OPT: OPT, start: start, attach: attach, mount: mount, render: render,
    exportPNG: exportPNG, selfTest: selfTest, profileOf: profileOf,
    stats: function () {
      return { w: W, h: H, dpr: dpr, dust: dust.length, scene: !!sceneC, logo: !!logoC, running: running };
    }
  };
})();
