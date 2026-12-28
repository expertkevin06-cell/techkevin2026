"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FOND D'ÉCRAN — TROIS SOURCES, UNE SEULE ÉTAT
   « gt3 »   : la scène de votre photo, repeinte en canvas et pilotable —
               Porsche 911 GT3 RS blanche, trois-quarts arrière, aileron
               Martini Racing, jantes noires à étriers ambre, doubles
               sorties centrales, plaque 3481 KLR, Golf grise à gauche,
               bardage et béton, baies vitrées aluminium reflétant le
               crépuscule et les camions, bitume humide et feuilles.
   « studio »: décor abstrait animé (mesh, halos, anneaux, poussière).
   « photo » : le fichier original importé par l'administrateur.
   Chaque source partage la même table de réglages image, appliquée à
   l'instant où elle bouge. Couches posées explicitement (top/left/
   width/height, z-index nommés) pour rester correctes dans une WebView
   d'APK ancienne. Une seule boucle rAF, calques pré-rendus par clé.
   ══════════════════════════════════════════════════════════════════════ */
var Backdrop = (function () {
  var OPT = {
    bgMode: "gt3",
    imFit: "cover", imScale: 1.08, imX: 0.5, imY: 0.48, imRot: 0, imFlip: false,
    imAlpha: 1, imBlur: 0, imBright: 1, imContrast: 1.06, imSat: 1.04, imHue: 0,
    imGray: 0, imSepia: 0, imBlend: "normal", imTint: "#0a2033", imTintAmt: 0.1,
    imDim: 0.34, imMotion: true, imSpeed: 0.45, imZoom: 0.07,
    scHour: 0.62, scGlass: 0.85, scMist: 0.35, scWet: 0.6, scLeaves: 0.7,
    scWall: 0.9, scSharp: 0.8, scFlare: 0.5,
    bgHue: 196, bgGlow: 0.85, bgRings: 0.5, bgDust: 0.6, bgVeil: 0.3,
    overlayCar: false, overlayLogo: false,
    yaw: 34, pitch: 13, dist: 8.2, paint: null, finish: "metal", wheel: 19, ride: 0,
    lightAngle: 128, light: 1.05, bloom: 0.85, carAlpha: 0.94, scale: 1, carY: 0.74,
    logoAlpha: 0.28, logoSize: 1, logoX: 0.76, logoY: 0.28, logoStyle: "chrome",
    refl: true, blur: 4, grain: 0.26, vignette: 0.46, veil: 0.44,
    ghost: false, guides: false, motion: true, quality: 1
  };
  var DEF = {};
  (function () { var k; for (k in OPT) if (Object.prototype.hasOwnProperty.call(OPT, k)) DEF[k] = OPT[k]; })();

  var CAR_KEYS = ["yaw", "pitch", "dist", "paint", "finish", "wheel", "ride", "lightAngle", "light", "bloom", "refl", "blur", "ghost", "guides"];
  var IM_KEYS = ["imBlur", "imBright", "imContrast", "imSat", "imHue", "imGray", "imSepia", "imTint", "imTintAmt"];
  var SC_KEYS = ["scHour", "scGlass", "scMist", "scWet", "scLeaves", "scWall", "scSharp", "scFlare"];
  var BG_KEYS = ["bgHue", "bgGlow", "bgVeil"];
  var OPT_STORE = "tk26.bg.opts";
  var IDB_KEY = "tk26.bgphoto";
  var SW2 = 1600, SH2 = 1000;

  var cv = null, ctx = null, W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0;
  var running = false, ready = false, attached = false, hidden = false;
  var stage = null, sctx = null, SGW = 0, SGH = 0;
  var bgC = null, bgKey = "", vigC = null, vigKey = "";
  var gt3C = null, gt3Key = "", gt3Leaves = [];
  var sceneC = null, reflC = null, sceneKey = "";
  var logoC = null, logoKey = "", logoImg = null, logoImgKey = "";
  var imgC = null, imgKey = "", grainC = null, dust = [], geoCache = null, geoKey = "";
  var photoImg = null, photoMeta = null, photoBusy = false, photoTried = false;
  var dragDepth = 0, stats = { quads: 0, wheels: 0, ms: 0, paintMs: 0 };

  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;";
      if (c === "<") return "&lt;";
      if (c === ">") return "&gt;";
      if (c === '"') return "&quot;";
      return "&#39;";
    });
  }
  function isAdmin() { try { return !!(window.Session && Session.admin()); } catch (e) { return false; } }
  function keyOf(l) { var a = [], i; for (i = 0; i < l.length; i++) a.push(OPT[l[i]]); return a.join("|"); }
  function rgb(h) {
    h = String(h || "#888888").replace("#", "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  }
  function hx(a) { var o = "#", i, n; for (i = 0; i < 3; i++) { n = Math.max(0, Math.min(255, Math.round(a[i]))).toString(16); o += n.length < 2 ? "0" + n : n; } return o; }
  function sh(c, k) { var a = rgb(c), o = [], i; for (i = 0; i < 3; i++) o.push(k >= 0 ? a[i] + (255 - a[i]) * k : a[i] * (1 + k)); return hx(o); }
  function hsl(h, s, l, a) { return "hsla(" + Math.round(h) + "," + Math.round(s) + "%," + Math.round(l) + "%," + (a === undefined ? 1 : a) + ")"; }
  function rgba(c, al) { var v = rgb(c); return "rgba(" + v[0] + "," + v[1] + "," + v[2] + "," + al + ")"; }
  function mixc(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(a, al) { return "rgba(" + Math.round(a[0]) + "," + Math.round(a[1]) + "," + Math.round(a[2]) + "," + (al === undefined ? 1 : al) + ")"; }
  function toast(m, k) {
    var host = document.getElementById("toasts"); if (!host) return;
    var e = document.createElement("div");
    e.className = "toast" + (k ? " " + k : ""); e.textContent = m; host.appendChild(e);
    setTimeout(function () { e.style.opacity = "0"; setTimeout(function () { e.remove(); }, 300); }, 4200);
  }
  function engine() { return (window.App && App.engines) ? App.engines()[0] : null; }
  function seaAlive() { var s = document.getElementById("sea"); return !!(window.Sea && s && s.width > 0); }
  function photoActive() { return isAdmin() && OPT.bgMode === "photo" && !!photoImg; }
  function imageMode() { return OPT.bgMode === "gt3" || photoActive(); }

  var ACCENT = { renault: "#FFD200", dacia: "#8CC63F", peugeot: "#31d0ff", citroen: "#ff4d5e", ds: "#C9A227", opel: "#FFD500",
    fiat: "#ff4d5e", "alfa-romeo": "#ff4d5e", lancia: "#5A8DEE", abarth: "#ff4d5e", volkswagen: "#31d0ff", audi: "#ff4d5e",
    skoda: "#4BA82E", seat: "#ff4d5e", cupra: "#D08700", bmw: "#1C69D4", mini: "#ff4d5e", mercedes: "#2EC4B6",
    porsche: "#ff4d5e", smart: "#FFD200", volvo: "#5AA9E6", polestar: "#E8B004", "land-rover": "#35C06A", jaguar: "#ff4fa3",
    tesla: "#ff4d5e", ford: "#3E8EDE", jeep: "#79C043", chevrolet: "#D1A800", cadillac: "#C9A227", rivian: "#35C0A0",
    lucid: "#5A8DEE", toyota: "#ff4d5e", lexus: "#C9A227", honda: "#ff4d5e", nissan: "#ff4d5e", mazda: "#ff4fa3",
    hyundai: "#4C8DFF", kia: "#ff4d5e", genesis: "#C9A227", suzuki: "#ff4d5e", subaru: "#5AA9E6", mitsubishi: "#ff4d5e",
    byd: "#ff4d5e", mg: "#ff4d5e", xiaomi: "#FF6900", nio: "#5A8DEE", xpeng: "#35C0A0", zeekr: "#12e3b2",
    leapmotor: "#31d0ff", "lynk-co": "#5A8DEE", omoda: "#31d0ff", jaecoo: "#C8A24B", chery: "#ff4d5e", gwm: "#ff4d5e",
    geely: "#5A8DEE", ssangyong: "#ff4d5e", isuzu: "#ff4d5e", aiways: "#31d0ff", seres: "#12e3b2", alpine: "#0091FF",
    acura: "#ff4d5e", infiniti: "#ff4fa3" };
  var PAINT = { porsche: "#EDEFF1", renault: "#E8B71C", dacia: "#6E7A58", peugeot: "#6E7377", citroen: "#EDEEEF", ds: "#14161A",
    opel: "#D9C21A", fiat: "#B0121B", "alfa-romeo": "#8E1B22", lancia: "#22405E", abarth: "#B0121B", volkswagen: "#1D4E8C",
    audi: "#B7BCC0", skoda: "#2E5C4A", seat: "#A31B26", cupra: "#7A5A38", bmw: "#1F4E9C", mini: "#AF1F24", mercedes: "#C2C6C9",
    smart: "#DDB41A", volvo: "#2C4A6E", polestar: "#E9ECED", "land-rover": "#3B4A3A", jaguar: "#8E1B21", tesla: "#E9ECED",
    ford: "#1F5FA8", jeep: "#4A5A3A", chevrolet: "#A81B22", cadillac: "#131518", rivian: "#2C4436", lucid: "#EFF1F2",
    toyota: "#C4121B", lexus: "#EEEFF0", honda: "#EFF1F2", nissan: "#5E6469", mazda: "#A1121B", hyundai: "#1F5A9C",
    kia: "#A81B22", genesis: "#131518", suzuki: "#DDB41A", subaru: "#1F4E9C", mitsubishi: "#A81B22", byd: "#22405E",
    mg: "#A81B22", xiaomi: "#1F7A9C", nio: "#2A5A8C", xpeng: "#EFF1F2", zeekr: "#1F5A8C", leapmotor: "#2A5A8C",
    "lynk-co": "#22405E", omoda: "#1E3A5C", jaecoo: "#3B4A3A", chery: "#A81B22", gwm: "#A81B22", geely: "#1E3A5C",
    ssangyong: "#A81B22", isuzu: "#A81B22", aiways: "#2A5A8C", seres: "#1E3A5C", alpine: "#0F5AA8", acura: "#A81B22", infiniti: "#5E6469" };
  function accentOf(b) { return ACCENT[b] || "#31d0ff"; }
  function paintOf(e) { return OPT.paint || (e && PAINT[e.brand]) || "#6E7479"; }

  /* ══════════ SCENE GT3 RS — repeinte d'après la photo ══════════ */
  function P(c, pts, fill, stroke, lw) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function lg(c, x0, y0, x1, y1, stops) {
    var g = c.createLinearGradient(x0, y0, x1, y1), i;
    for (i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function ell(c, x, y, rx, ry, rot, fill, stroke, lw) {
    c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, 6.2832);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function spaced(c, txt, x, y, size, weight, color, gap, italic) {
    c.save();
    c.font = (italic ? "italic " : "") + weight + " " + size + "px Arial,Helvetica,sans-serif";
    c.fillStyle = color; c.textBaseline = "middle"; c.textAlign = "left";
    var i, w, cx = x;
    for (i = 0; i < txt.length; i++) {
      c.fillText(txt.charAt(i), cx, y);
      w = c.measureText(txt.charAt(i)).width;
      cx += w + gap;
    }
    c.restore();
    return cx - x;
  }
  function wheelBlack(c, cx, cy, r, squash, spokes) {
    var i, a;
    ell(c, cx, cy, r, r * squash, 0, "#0a0c0e");
    ell(c, cx, cy, r * 0.965, r * squash * 0.965, 0, lg(c, cx, cy - r, cx, cy + r, [[0, "#23282c"], [0.5, "#0e1114"], [1, "#05070880"]]));
    ell(c, cx, cy, r * 0.70, r * squash * 0.70, 0, "#14181b");
    ell(c, cx, cy, r * 0.60, r * squash * 0.60, 0, "#2a2f33");
    c.save();
    c.beginPath(); c.ellipse(cx, cy, r * 0.60, r * squash * 0.60, 0, 0, 6.2832); c.clip();
    c.fillStyle = "#f2b01e";
    c.beginPath();
    c.ellipse(cx + r * 0.30, cy - r * 0.10, r * 0.16, r * squash * 0.34, 0.2, 0, 6.2832);
    c.fill();
    c.restore();
    for (i = 0; i < spokes; i++) {
      a = i / spokes * 6.2832 + 0.18;
      var w = 0.085;
      P(c, [
        [cx + Math.cos(a - w) * r * 0.16, cy + Math.sin(a - w) * r * squash * 0.16],
        [cx + Math.cos(a - w * 0.55) * r * 0.66, cy + Math.sin(a - w * 0.55) * r * squash * 0.66],
        [cx + Math.cos(a + w * 0.55) * r * 0.66, cy + Math.sin(a + w * 0.55) * r * squash * 0.66],
        [cx + Math.cos(a + w) * r * 0.16, cy + Math.sin(a + w) * r * squash * 0.16]
      ], lg(c, cx - r, cy - r, cx + r, cy + r, [[0, "#3b4247"], [0.5, "#171b1e"], [1, "#2c3236"]]));
    }
    ell(c, cx, cy, r * 0.15, r * squash * 0.15, 0, "#2f353a", "#0c0f11", 2);
    ell(c, cx, cy, r * 0.055, r * squash * 0.055, 0, "#c9a227");
    ell(c, cx, cy, r * 0.70, r * squash * 0.70, 0, null, "rgba(150,164,176,.22)", 2);
  }
  function paintGT3() {
    var key = keyOf(SC_KEYS);
    if (gt3C && gt3Key === key) return;
    gt3Key = key;
    var t0 = now();
    gt3C = document.createElement("canvas");
    gt3C.width = SW2; gt3C.height = SH2;
    var c = gt3C.getContext("2d");
    var hour = OPT.scHour, glass = OPT.scGlass, mist = OPT.scMist, wet = OPT.scWet, wall = OPT.scWall;
    var skyTop = mixc([46, 62, 86], [126, 152, 176], hour);
    var skyMid = mixc([120, 138, 158], [214, 196, 176], hour);
    var skyLow = mixc([176, 178, 176], [244, 206, 168], hour);
    var i, j, x, y, g;

    /* ciel de fond (visible par les reflets) */
    c.fillStyle = lg(c, 0, 0, 0, SH2, [[0, css(skyTop)], [0.45, css(skyMid)], [1, css(skyLow)]]);
    c.fillRect(0, 0, SW2, SH2);

    /* bardage vertical gauche */
    P(c, [[0, 0], [252, 0], [252, 452], [0, 470]], lg(c, 0, 0, 252, 470, [
      [0, sh("#cdc6b2", 0.06 * wall)], [0.5, "#c6bfaa"], [1, sh("#b3ac97", -0.06)]]));
    c.strokeStyle = "rgba(120,114,98,.5)"; c.lineWidth = 2;
    for (i = 0; i < 15; i++) { x = 8 + i * 16.6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 3, 468); c.stroke(); }
    c.fillStyle = "rgba(60,56,48,.16)"; c.fillRect(0, 440, 252, 30);

    /* panneau bleu */
    P(c, [[6, 0], [186, 0], [180, 104], [2, 112]], lg(c, 0, 0, 186, 112, [[0, "#2f4f96"], [1, "#1c3570"]]), "rgba(230,238,246,.35)", 2);
    spaced(c, "Professionnels", 14, 24, 20, "700", "#e8eef6", 0.4, true);
    spaced(c, "02 32 200 100", 14, 66, 27, "800", "#f2f6fb", 0.8, false);

    /* mur béton */
    P(c, [[252, 0], [SW2, 0], [SW2, 470], [252, 452]], lg(c, 252, 0, SW2, 470, [
      [0, sh("#ddd6c6", 0.04 * wall)], [0.55, "#d3ccbb"], [1, sh("#c2bbaa", -0.05)]]));
    c.fillStyle = "rgba(150,144,130,.22)";
    for (i = 0; i < 90; i++) { x = 260 + Math.random() * 1330; y = Math.random() * 450; c.fillRect(x, y, 2 + Math.random() * 5, 1 + Math.random() * 3); }
    /* poteaux */
    [690, 1128, 1560].forEach(function (px) {
      P(c, [[px, 0], [px + 46, 0], [px + 46, 500], [px, 500]], lg(c, px, 0, px + 46, 0, [[0, "#b9b2a2"], [0.4, "#cdc6b6"], [1, "#a8a191"]]));
      c.fillStyle = "rgba(90,86,76,.25)";
      for (j = 0; j < 7; j++) c.fillRect(px + 4, 40 + j * 62, 38, 3);
      c.fillStyle = "rgba(70,66,58,.18)"; c.fillRect(px, 0, 5, 500);
    });

    /* baies vitrées */
    var bays = [[262, 686], [736, 1122], [1174, 1596]];
    bays.forEach(function (b, bi) {
      var x0 = b[0], x1 = b[1], y0 = 150 + bi * 4, y1 = 452;
      P(c, [[x0 - 8, y0 - 10], [x1 + 8, y0 - 12], [x1 + 8, y1 + 10], [x0 - 8, y1 + 12]], "#5b6a78");
      var panes = 3, pw = (x1 - x0) / panes, k;
      for (k = 0; k < panes; k++) {
        var px0 = x0 + k * pw + 3, px1 = x0 + (k + 1) * pw - 3;
        P(c, [[px0, y0], [px1, y0 - 1], [px1, y1], [px0, y1 + 1]], lg(c, px0, y0, px1, y1, [
          [0, css(mixc(skyTop, [30, 44, 60], 0.35), 0.92 * glass + 0.08)],
          [0.42, css(mixc(skyMid, [58, 74, 92], 0.42), 0.9 * glass + 0.08)],
          [0.72, css(mixc(skyLow, [96, 104, 110], 0.5), 0.86 * glass + 0.1)],
          [1, "rgba(38,50,62,.94)"]]));
        /* reflets : camions, lampadaires, ciel */
        c.save();
        c.beginPath(); c.rect(px0, y0, px1 - px0, y1 - y0); c.clip();
        c.globalAlpha = 0.5 * glass;
        c.fillStyle = "#e6e9ec";
        c.fillRect(px0 + 18 + k * 12, y0 + 96, 118, 74);
        c.fillStyle = "#cfd4d8"; c.fillRect(px0 + 132 + k * 12, y0 + 118, 34, 52);
        c.fillStyle = "rgba(40,52,64,.7)"; c.fillRect(px0 + 18 + k * 12, y0 + 168, 152, 8);
        c.fillStyle = "rgba(226,232,238,.65)"; c.fillRect(px0 + 40, y0 + 190, 92, 40);
        c.strokeStyle = "rgba(210,220,230,.5)"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(px0 + 60, y0 + 30); c.lineTo(px0 + 60, y0 + 150); c.stroke();
        c.beginPath(); c.moveTo(px0 + 60, y0 + 30); c.lineTo(px0 + 96, y0 + 24); c.stroke();
        c.fillStyle = "rgba(255,246,224,.5)"; c.fillRect(px0 + 92, y0 + 20, 12, 6);
        c.fillStyle = "rgba(28,38,48,.45)";
        c.fillRect(px0 + 10, y1 - 96, 70, 96);
        c.fillRect(px0 + 96, y1 - 70, 54, 70);
        c.globalAlpha = 0.26 * glass;
        c.fillStyle = "#f6d9b4";
        c.beginPath(); c.moveTo(px0, y0 + 130); c.lineTo(px1, y0 + 96); c.lineTo(px1, y0 + 150); c.lineTo(px0, y0 + 184); c.closePath(); c.fill();
        c.globalAlpha = 1;
        c.restore();
        c.strokeStyle = "rgba(120,136,152,.85)"; c.lineWidth = 5;
        c.strokeRect(px0, y0, px1 - px0, y1 - y0);
      }
      c.fillStyle = "rgba(150,164,178,.5)"; c.fillRect(x0 - 8, y1 + 6, x1 - x0 + 16, 8);
    });

    /* soubassement + sol */
    P(c, [[0, 468], [SW2, 452], [SW2, 566], [0, 590]], lg(c, 0, 460, 0, 590, [[0, "#c8c1b0"], [1, "#a9a292"]]));
    c.strokeStyle = "rgba(120,114,100,.5)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 520); c.lineTo(SW2, 506); c.stroke();
    c.fillStyle = lg(c, 0, 560, 0, SH2, [[0, "#7c7b78"], [0.35, "#6e6d6a"], [1, "#5a5957"]]);
    c.fillRect(0, 556, SW2, SH2 - 556);
    c.fillStyle = "rgba(40,40,40,.2)";
    for (i = 0; i < 260; i++) { x = Math.random() * SW2; y = 566 + Math.random() * (SH2 - 566); c.fillRect(x, y, 1 + Math.random() * 4, 1 + Math.random() * 3); }
    /* taches humides + flaques */
    for (i = 0; i < 16; i++) {
      x = 200 + Math.random() * 1350; y = 620 + Math.random() * 360;
      ell(c, x, y, 40 + Math.random() * 150, 12 + Math.random() * 40, Math.random() * 0.4, "rgba(38,40,42," + (0.1 + 0.24 * wet).toFixed(3) + ")");
    }
    ell(c, 1300, 900, 300, 70, -0.06, "rgba(30,34,38," + (0.16 + 0.2 * wet).toFixed(3) + ")");
    ell(c, 420, 960, 260, 56, 0.04, "rgba(30,34,38," + (0.12 + 0.18 * wet).toFixed(3) + ")");

    /* Golf grise à gauche */
    c.save();
    P(c, [[0, 470], [150, 452], [318, 470], [432, 520], [470, 596], [452, 676], [120, 690], [0, 672]],
      lg(c, 0, 450, 470, 690, [[0, "#7d838a"], [0.4, "#5f666d"], [1, "#3f454b"]]), "rgba(20,24,28,.5)", 2);
    P(c, [[16, 486], [148, 470], [286, 486], [300, 540], [20, 552]], lg(c, 0, 470, 300, 552, [[0, "#9fb4c2"], [0.5, "#41525f"], [1, "#22303a"]]));
    c.strokeStyle = "rgba(24,30,36,.7)"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(150, 470); c.lineTo(158, 548); c.stroke();
    P(c, [[300, 494], [418, 528], [430, 566], [304, 546]], "#2c3a45");
    P(c, [[0, 556], [468, 592], [462, 618], [0, 584]], "rgba(24,28,32,.5)");
    c.fillStyle = "#c8ced4"; c.fillRect(120, 596, 52, 9);
    ell(c, 392, 596, 34, 20, -0.2, "#e9eef2", "rgba(40,50,60,.5)", 2);
    ell(c, 404, 664, 62, 60, 0, "#0d1013");
    ell(c, 404, 664, 40, 39, 0, "#4a5158");
    ell(c, 404, 664, 16, 16, 0, "#2b3136");
    ell(c, 24, 690, 54, 52, 0, "#0d1013");
    ell(c, 24, 690, 32, 31, 0, "#454c52");
    c.restore();

    /* ombre au sol de la Porsche */
    c.save();
    try { c.filter = "blur(26px)"; } catch (e) { }
    ell(c, 800, 880, 560, 84, -0.03, "rgba(16,18,20,.62)");
    ell(c, 1120, 800, 230, 46, -0.05, "rgba(16,18,20,.4)");
    c.restore();
    if (wet > 0.2) {
      c.save(); c.globalAlpha = 0.16 * wet;
      c.translate(0, 1760); c.scale(1, -1);
      ell(c, 800, 880, 470, 120, 0, "#cfd6dc");
      c.restore();
    }

    /* ── Porsche GT3 RS ── */
    var bodyTop = "#fbfcfd", bodyMid = "#e7eaee", bodyLow = "#b9c1c9", bodyDark = "#8e97a1";
    /* caisse principale */
    c.beginPath();
    c.moveTo(238, 700);
    c.quadraticCurveTo(232, 636, 300, 606);
    c.lineTo(470, 578);
    c.quadraticCurveTo(600, 500, 760, 452);
    c.quadraticCurveTo(900, 424, 1058, 452);
    c.quadraticCurveTo(1180, 478, 1268, 540);
    c.quadraticCurveTo(1352, 566, 1392, 616);
    c.quadraticCurveTo(1414, 664, 1382, 700);
    c.lineTo(1180, 742);
    c.quadraticCurveTo(1080, 806, 940, 812);
    c.lineTo(700, 862);
    c.quadraticCurveTo(430, 880, 262, 836);
    c.quadraticCurveTo(228, 792, 238, 700);
    c.closePath();
    c.fillStyle = lg(c, 300, 420, 900, 880, [[0, bodyTop], [0.28, bodyMid], [0.62, "#d3dae1"], [0.86, bodyLow], [1, bodyDark]]);
    c.fill();
    c.strokeStyle = "rgba(96,106,116,.55)"; c.lineWidth = 2.5; c.stroke();

    /* reflet ciel sur les surfaces hautes */
    c.save();
    c.beginPath();
    c.moveTo(470, 578); c.quadraticCurveTo(600, 500, 760, 452);
    c.quadraticCurveTo(900, 424, 1058, 452); c.quadraticCurveTo(1180, 478, 1268, 540);
    c.lineTo(1240, 566); c.quadraticCurveTo(1080, 492, 900, 470);
    c.quadraticCurveTo(700, 492, 520, 596); c.closePath();
    c.fillStyle = "rgba(214,236,252,.5)"; c.fill();
    c.restore();

    /* lunette arrière + vitres latérales */
    P(c, [[556, 566], [742, 486], [968, 470], [1010, 528], [700, 578], [592, 596]],
      lg(c, 556, 470, 1010, 596, [[0, "rgba(150,182,204,.9)"], [0.4, "rgba(44,60,74,.94)"], [1, "rgba(22,32,40,.96)"]]), "rgba(30,40,48,.8)", 3);
    c.save();
    c.beginPath(); c.moveTo(556, 566); c.lineTo(742, 486); c.lineTo(968, 470); c.lineTo(1010, 528); c.lineTo(700, 578); c.lineTo(592, 596); c.closePath(); c.clip();
    c.globalAlpha = 0.4; c.fillStyle = "#cfe0ec";
    c.beginPath(); c.moveTo(600, 560); c.lineTo(780, 492); c.lineTo(830, 500); c.lineTo(660, 574); c.closePath(); c.fill();
    c.globalAlpha = 0.32; c.fillStyle = "#e8dcc4";
    c.fillRect(700, 500, 120, 30); c.fillRect(840, 494, 90, 24);
    c.globalAlpha = 1; c.restore();
    P(c, [[1024, 522], [1160, 540], [1236, 574], [1120, 588], [1030, 566]],
      lg(c, 1024, 522, 1236, 588, [[0, "rgba(140,172,196,.86)"], [0.5, "rgba(38,52,64,.95)"], [1, "rgba(20,28,36,.96)"]]), "rgba(28,38,46,.85)", 3);
    c.strokeStyle = "rgba(120,132,144,.6)"; c.lineWidth = 6;
    c.beginPath(); c.moveTo(1014, 520); c.lineTo(1026, 578); c.stroke();

    /* capot moteur noir + grilles */
    P(c, [[318, 612], [470, 582], [700, 580], [830, 618], [700, 650], [400, 652]],
      lg(c, 318, 580, 830, 652, [[0, "#3c4348"], [0.45, "#1d2327"], [1, "#0e1215"]]), "rgba(10,14,17,.8)", 2);
    c.strokeStyle = "rgba(140,152,164,.35)"; c.lineWidth = 2;
    for (i = 0; i < 9; i++) { x = 352 + i * 44; c.beginPath(); c.moveTo(x, 600); c.lineTo(x + 12, 646); c.stroke(); }
    P(c, [[470, 588], [700, 586], [706, 604], [472, 606]], "#0a0d0f");
    spaced(c, "PORSCHE", 520, 596, 15, "700", "rgba(190,200,210,.55)", 2.4, false);

    /* aileron Martini Racing */
    P(c, [[300, 566], [352, 556], [372, 664], [318, 668]], lg(c, 300, 556, 372, 668, [[0, "#22282c"], [1, "#0c1013"]]));
    P(c, [[622, 596], [688, 588], [706, 700], [640, 704]], lg(c, 622, 588, 706, 704, [[0, "#22282c"], [1, "#0c1013"]]));
    P(c, [[330, 600], [356, 596], [364, 646], [336, 650]], "#0a0d0f");
    P(c, [[648, 630], [676, 626], [684, 682], [654, 686]], "#0a0d0f");
    c.save();
    c.beginPath();
    c.moveTo(168, 540); c.lineTo(902, 592); c.lineTo(898, 634); c.lineTo(164, 582); c.closePath();
    c.fillStyle = lg(c, 168, 540, 902, 634, [[0, "#1b3f9c"], [0.5, "#16307a"], [1, "#122a68"]]);
    c.fill();
    c.strokeStyle = "rgba(8,12,20,.85)"; c.lineWidth = 3; c.stroke();
    c.clip();
    c.save();
    c.translate(196, 574); c.rotate(0.0712); c.transform(1, 0, -0.16, 1, 0, 0);
    spaced(c, "MARTINI RACING", 0, 0, 46, "800", "#f4f7fb", 5.5, true);
    c.restore();
    c.restore();
    P(c, [[164, 582], [898, 634], [896, 648], [162, 596]], "#0b0f14");
    P(c, [[700, 596], [896, 618], [906, 664], [716, 646]], lg(c, 700, 596, 906, 664, [[0, "#1a1f23"], [1, "#0a0d10"]]));

    /* bandeau de feux arrière */
    P(c, [[244, 654], [830, 668], [828, 700], [246, 690]], lg(c, 244, 654, 830, 700, [[0, "#4a1116"], [0.5, "#7d1a20"], [1, "#3a0e12"]]));
    c.save();
    c.shadowColor = "#ff2b36"; c.shadowBlur = 26;
    P(c, [[560, 664], [812, 672], [810, 692], [562, 686]], lg(c, 560, 664, 812, 692, [[0, "#ff4a52"], [0.5, "#e01f28"], [1, "#b8161e"]]));
    P(c, [[252, 660], [318, 662], [318, 684], [254, 682]], "#e8323c");
    c.restore();
    c.strokeStyle = "rgba(255,190,196,.5)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(566, 676); c.lineTo(806, 683); c.stroke();

    /* badge + plaque */
    spaced(c, "GT3 RS", 372, 716, 30, "600", "#6c757e", 1.6, true);
    P(c, [[318, 754], [566, 764], [562, 826], [316, 816]], "#f2f4f6", "rgba(60,68,76,.6)", 2);
    P(c, [[318, 754], [344, 755], [342, 817], [316, 816]], "#1b3f9c");
    spaced(c, "E", 324, 800, 15, "700", "#f4d64a", 0, false);
    spaced(c, "3481 KLR", 356, 790, 44, "700", "#1b2126", 2.2, false);
    ell(c, 596, 792, 13, 13, 0, "#dfe4e8", "rgba(80,90,100,.5)", 2);

    /* diffuseur + sorties */
    P(c, [[248, 828], [700, 862], [760, 892], [640, 916], [330, 892], [244, 862]],
      lg(c, 248, 828, 760, 916, [[0, "#2a3034"], [0.5, "#14181b"], [1, "#080a0c"]]));
    for (i = 0; i < 7; i++) { x = 300 + i * 62; P(c, [[x, 866], [x + 14, 868], [x + 18, 906], [x + 4, 902]], "#0a0d0f"); }
    ell(c, 452, 886, 30, 24, 0.08, "#0a0c0e", "#5c666e", 3);
    ell(c, 512, 892, 30, 24, 0.08, "#0a0c0e", "#5c666e", 3);
    ell(c, 452, 886, 20, 15, 0.08, "#05070880");
    ell(c, 512, 892, 20, 15, 0.08, "#05070880");
    /* réflecteurs */
    P(c, [[700, 836], [790, 842], [788, 862], [698, 856]], "#c8202a");
    P(c, [[262, 796], [300, 800], [298, 816], [260, 812]], "#c8202a");

    /* flanc : ligne de caisse, prise d'air, bas de caisse */
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(846, 664); c.quadraticCurveTo(1080, 636, 1330, 616); c.stroke();
    c.strokeStyle = "rgba(120,132,144,.4)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(880, 726); c.quadraticCurveTo(1100, 716, 1330, 690); c.stroke();
    P(c, [[900, 660], [986, 654], [1000, 716], [906, 722]], lg(c, 900, 654, 1000, 722, [[0, "#2b3237"], [1, "#0d1114"]]));
    c.strokeStyle = "rgba(150,162,174,.35)"; c.lineWidth = 2;
    for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(910, 668 + i * 13); c.lineTo(992, 662 + i * 13); c.stroke(); }
    P(c, [[1180, 742], [1382, 700], [1392, 726], [1188, 770]], "#1b2126");
    P(c, [[700, 862], [940, 812], [948, 838], [706, 886]], "#1b2126");
    /* poignée + rétro */
    P(c, [[1146, 646], [1206, 640], [1208, 656], [1148, 662]], "#dfe5ea", "rgba(90,100,110,.5)", 2);
    P(c, [[1230, 548], [1276, 540], [1290, 566], [1240, 574]], lg(c, 1230, 540, 1290, 574, [[0, "#fbfcfd"], [1, "#c3cbd2"]]), "rgba(90,100,110,.5)", 2);
    /* ouïe d'aile avant */
    P(c, [[1268, 596], [1330, 606], [1326, 626], [1264, 616]], "#20262b");

    /* arches + roues */
    c.save();
    c.fillStyle = "#0b0e10";
    c.beginPath(); c.ellipse(1084, 762, 152, 140, -0.04, Math.PI, 0); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(1348, 648, 112, 100, -0.06, Math.PI, 0); c.closePath(); c.fill();
    c.restore();
    wheelBlack(c, 1084, 764, 128, 0.97, 10);
    wheelBlack(c, 1348, 650, 94, 0.97, 10);
    c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 5;
    c.beginPath(); c.ellipse(1084, 762, 154, 142, -0.04, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
    c.beginPath(); c.ellipse(1348, 648, 114, 102, -0.06, Math.PI * 1.04, Math.PI * 1.96); c.stroke();

    /* feuilles mortes */
    gt3Leaves = [];
    var nl = Math.round(10 * OPT.scLeaves);
    for (i = 0; i < nl; i++) {
      x = 120 + Math.random() * 1420; y = 640 + Math.random() * 340;
      var rr = 8 + Math.random() * 12, rot = Math.random() * 6.28;
      gt3Leaves.push({ x: x, y: y, r: rr, rot: rot });
      c.save(); c.translate(x, y); c.rotate(rot);
      c.fillStyle = ["#8a5a24", "#a8712c", "#6f4a1e"][i % 3];
      c.beginPath(); c.ellipse(0, 0, rr, rr * 0.55, 0, 0, 6.2832); c.fill();
      c.strokeStyle = "rgba(50,34,14,.6)"; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(-rr, 0); c.lineTo(rr, 0); c.stroke();
      c.restore();
    }

    /* buée / atmosphère */
    if (mist > 0) {
      c.fillStyle = lg(c, 0, 380, 0, 720, [[0, "rgba(214,226,236,0)"], [0.5, "rgba(214,226,236," + (0.16 * mist).toFixed(3) + ")"], [1, "rgba(214,226,236,0)"]]);
      c.fillRect(0, 380, SW2, 340);
    }
    /* flare crépuscule */
    if (OPT.scFlare > 0) {
      var fg = c.createRadialGradient(1460, 150, 0, 1460, 150, 620);
      fg.addColorStop(0, "rgba(255,226,182," + (0.2 * OPT.scFlare * hour).toFixed(3) + ")");
      fg.addColorStop(1, "rgba(255,226,182,0)");
      c.fillStyle = fg; c.fillRect(0, 0, SW2, SH2);
    }
    /* netteté : léger voile de contraste */
    if (OPT.scSharp > 0) {
      c.save();
      c.globalCompositeOperation = "overlay";
      c.globalAlpha = 0.1 * OPT.scSharp;
      c.fillStyle = lg(c, 0, 0, SW2, SH2, [[0, "#ffffff"], [0.5, "#808080"], [1, "#000000"]]);
      c.fillRect(0, 0, SW2, SH2);
      c.restore();
    }
    stats.paintMs = Math.round(now() - t0);
  }

  /* ══════════ image (photo importée ou scène GT3) ══════════ */
  function sourceCanvas() {
    if (photoActive()) return photoImg;
    if (OPT.bgMode === "gt3") { paintGT3(); return gt3C; }
    return null;
  }
  function buildImg() {
    var src = sourceCanvas();
    if (!src) { imgC = null; return; }
    var iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height;
    var key = OPT.bgMode + "|" + (photoMeta ? photoMeta.at : gt3Key) + "|" + keyOf(IM_KEYS) + "|" + iw;
    if (imgC && imgKey === key) return;
    imgKey = key;
    var pad = Math.ceil(OPT.imBlur * 3) + 4;
    imgC = document.createElement("canvas");
    imgC.width = Math.max(2, iw + pad * 2);
    imgC.height = Math.max(2, ih + pad * 2);
    var c = imgC.getContext("2d");
    try {
      c.filter = "blur(" + OPT.imBlur.toFixed(1) + "px) brightness(" + OPT.imBright.toFixed(2) + ") contrast(" +
        OPT.imContrast.toFixed(2) + ") saturate(" + OPT.imSat.toFixed(2) + ") hue-rotate(" + Math.round(OPT.imHue) +
        "deg) grayscale(" + OPT.imGray.toFixed(2) + ") sepia(" + OPT.imSepia.toFixed(2) + ")";
    } catch (e) { }
    c.drawImage(src, pad, pad, iw, ih);
    try { c.filter = "none"; } catch (e2) { }
    if (OPT.imTintAmt > 0) {
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = rgba(OPT.imTint, clamp(OPT.imTintAmt, 0, 1));
      c.fillRect(0, 0, imgC.width, imgC.height);
      c.globalCompositeOperation = "source-over";
    }
  }
  function drawImage(c, w, h) {
    if (!imageMode()) return;
    buildImg();
    if (!imgC) return;
    var ken = 1, dx = 0, dy = 0, ph;
    if (OPT.imMotion && OPT.motion) {
      ph = t * OPT.imSpeed * 0.11;
      ken = 1 + OPT.imZoom * (0.5 + 0.5 * Math.sin(ph));
      dx = Math.sin(ph * 0.7) * w * 0.1 * OPT.imZoom;
      dy = Math.cos(ph * 0.53) * h * 0.08 * OPT.imZoom;
    }
    var iw = imgC.width, ih = imgC.height, s, dw, dh;
    c.save();
    c.globalAlpha = clamp(OPT.imAlpha, 0, 1);
    try { c.globalCompositeOperation = OPT.imBlend === "normal" ? "source-over" : OPT.imBlend; } catch (e) { }
    if (OPT.imFit === "tile") {
      var tw = Math.max(48, Math.round(Math.min(iw, 640) * OPT.imScale * ken));
      var th = Math.max(48, Math.round(tw * ih / iw));
      var tc = document.createElement("canvas"); tc.width = tw; tc.height = th;
      tc.getContext("2d").drawImage(imgC, 0, 0, tw, th);
      c.translate((OPT.imX - 0.5) * w + dx, (OPT.imY - 0.5) * h + dy);
      if (OPT.imFlip) c.scale(-1, 1);
      c.rotate(OPT.imRot * Math.PI / 180);
      c.fillStyle = c.createPattern(tc, "repeat");
      c.fillRect(-w * 1.6, -h * 1.6, w * 3.2, h * 3.2);
    } else {
      if (OPT.imFit === "stretch") { dw = w; dh = h; }
      else { s = OPT.imFit === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih); dw = iw * s; dh = ih * s; }
      dw *= OPT.imScale * ken; dh *= OPT.imScale * ken;
      c.translate(w * OPT.imX + dx, h * OPT.imY + dy);
      c.rotate(OPT.imRot * Math.PI / 180);
      c.scale(OPT.imFlip ? -1 : 1, 1);
      c.drawImage(imgC, -dw / 2, -dh / 2, dw, dh);
    }
    c.restore();
    if (OPT.imDim > 0) {
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(3,12,20," + (OPT.imDim * 0.78).toFixed(3) + ")");
      g.addColorStop(0.5, "rgba(3,12,20," + (OPT.imDim * 0.46).toFixed(3) + ")");
      g.addColorStop(1, "rgba(2,8,14," + Math.min(1, OPT.imDim * 1.05).toFixed(3) + ")");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
  }

  /* ══════════ persistance ══════════ */
  function saveOpts() {
    if (!window.Store) return;
    var o = {}, k;
    for (k in OPT) if (Object.prototype.hasOwnProperty.call(OPT, k) && /^(im|sc|bg|overlay)/.test(k)) o[k] = OPT[k];
    if (!isAdmin() && o.bgMode === "photo") o.bgMode = "gt3";
    Store.write(OPT_STORE, o);
  }
  function restoreOpts() {
    if (!window.Store) return;
    var o = Store.read(OPT_STORE, null), k;
    if (o && typeof o === "object") for (k in o) if (Object.prototype.hasOwnProperty.call(OPT, k)) OPT[k] = o[k];
    if (!isAdmin() && OPT.bgMode === "photo") OPT.bgMode = "gt3";
  }
  function persist(url, meta) {
    if (!isAdmin() || !url) return Promise.resolve(false);
    if (window.IDB && IDB.put) return IDB.put("kv", { k: IDB_KEY, v: { url: url, meta: meta } }).then(function () { return true; })
      .catch(function () { return !!(window.Store && Store.write(IDB_KEY, { url: url, meta: meta })); });
    return Promise.resolve(!!(window.Store && Store.write(IDB_KEY, { url: url, meta: meta })));
  }
  function applyRecord(rec) {
    if (!rec || !rec.url) return;
    var im = new Image();
    im.onload = function () {
      photoImg = im;
      photoMeta = rec.meta || { name: "photo", w: im.naturalWidth, h: im.naturalHeight, at: Date.now() };
      imgKey = ""; render();
    };
    im.onerror = function () { photoImg = null; if (OPT.bgMode === "photo") OPT.bgMode = "gt3"; render(); };
    im.src = rec.url;
  }
  function restore() {
    if (!isAdmin()) return;
    var fb = function () { applyRecord(window.Store ? Store.read(IDB_KEY, null) : null); };
    if (window.IDB && IDB.get) IDB.get("kv", IDB_KEY).then(function (r) { if (r && r.v) applyRecord(r.v); else fb(); }).catch(fb);
    else fb();
  }
  function clearPhoto() {
    if (!isAdmin()) { toast("🔒 Import photo réservé à l'administrateur", "bad"); return; }
    photoImg = null; photoMeta = null; imgKey = "";
    OPT.bgMode = "gt3";
    try { if (window.IDB && IDB.del) IDB.del("kv", IDB_KEY); } catch (e) { }
    try { if (window.Store) Store.del(IDB_KEY); } catch (e2) { }
    saveOpts(); render();
    toast("🗑 Photo retirée — scène GT3 RS rétablie", "ok");
  }
  function acceptFile(file) {
    if (!isAdmin()) { toast("🔒 Seul l'administrateur peut charger une photo de fond", "bad"); return; }
    if (!file) { toast("Aucun fichier reçu", "warn"); return; }
    if (!/^image\//.test(file.type || "")) { toast("Fichier non image : " + (file.name || "inconnu"), "bad"); return; }
    if (file.size > 24 * 1024 * 1024) { toast("Image trop lourde : 24 Mo maximum", "bad"); return; }
    photoBusy = true; render();
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      var s = Math.min(1, 1920 / Math.max(iw, ih));
      var c = document.createElement("canvas");
      c.width = Math.max(2, Math.round(iw * s)); c.height = Math.max(2, Math.round(ih * s));
      var cc = c.getContext("2d");
      cc.fillStyle = "#04121f"; cc.fillRect(0, 0, c.width, c.height);
      cc.drawImage(im, 0, 0, c.width, c.height);
      var out = null;
      try { out = c.toDataURL("image/jpeg", 0.84); } catch (e) { out = null; }
      var meta = { name: file.name || "photo", w: c.width, h: c.height, at: Date.now() };
      var fin = new Image();
      fin.onload = function () {
        photoImg = fin; photoMeta = meta; imgKey = ""; photoBusy = false; OPT.bgMode = "photo";
        if (out) URL.revokeObjectURL(url);
        persist(out, meta).then(function (ok) {
          saveOpts(); render();
          toast(ok && out ? "🖼 Photo originale appliquée au fond d'écran" : "🖼 Photo appliquée (mémoire seule)", ok && out ? "ok" : "warn");
        });
      };
      fin.onerror = function () { photoImg = im; photoMeta = meta; imgKey = ""; photoBusy = false; OPT.bgMode = "photo"; saveOpts(); render(); };
      fin.src = out || url;
    };
    im.onerror = function () { URL.revokeObjectURL(url); photoBusy = false; render(); toast("Format d'image non supporté", "bad"); };
    im.src = url;
  }
  function preset(name) {
    var all = {
      original: { imFit: "cover", imScale: 1.04, imX: 0.5, imY: 0.5, imBlur: 0, imBright: 1, imContrast: 1.04, imSat: 1.02, imHue: 0, imGray: 0, imSepia: 0, imBlend: "normal", imTint: "#0a2033", imTintAmt: 0, imDim: 0.22, imAlpha: 1 },
      vitrine: { imFit: "cover", imScale: 1.14, imX: 0.52, imY: 0.52, imBlur: 1.5, imBright: 1.04, imContrast: 1.12, imSat: 1.1, imHue: 0, imGray: 0, imSepia: 0, imBlend: "normal", imTint: "#0a2033", imTintAmt: 0.06, imDim: 0.34, imAlpha: 1 },
      nuit: { imFit: "cover", imScale: 1.1, imX: 0.5, imY: 0.48, imBlur: 4, imBright: 0.66, imContrast: 1.24, imSat: 0.86, imHue: 208, imGray: 0, imSepia: 0, imBlend: "normal", imTint: "#061a28", imTintAmt: 0.44, imDim: 0.5, imAlpha: 1 },
      atelier: { imFit: "cover", imScale: 1.08, imX: 0.5, imY: 0.5, imBlur: 2.5, imBright: 0.9, imContrast: 1.3, imSat: 0.72, imHue: 172, imGray: 0.18, imSepia: 0, imBlend: "normal", imTint: "#0d2c3d", imTintAmt: 0.3, imDim: 0.4, imAlpha: 1 },
      argentique: { imFit: "cover", imScale: 1.06, imX: 0.5, imY: 0.5, imBlur: 0.6, imBright: 1.02, imContrast: 1.16, imSat: 0.82, imHue: 0, imGray: 0, imSepia: 0.24, imBlend: "normal", imTint: "#3a2a18", imTintAmt: 0.14, imDim: 0.3, imAlpha: 1 },
      empreinte: { imFit: "cover", imScale: 1.24, imX: 0.5, imY: 0.5, imBlur: 1, imBright: 0.8, imContrast: 1.4, imSat: 0, imHue: 0, imGray: 1, imSepia: 0, imBlend: "luminosity", imTint: "#31d0ff", imTintAmt: 0.2, imDim: 0.46, imAlpha: 0.78 }
    };
    var p = all[name], k;
    if (!p) return;
    for (k in p) if (Object.prototype.hasOwnProperty.call(p, k)) OPT[k] = p[k];
    imgKey = ""; saveOpts(); render();
    toast("🎞 Préréglage « " + name + " » appliqué", "ok");
  }

  /* ══════════ véhicule 3/4 avant (vitrine + overlay optionnel) ══════════ */
  var LOCAL = {
    city: { tail: "hatch", roof: 0.78, hood: 0.46, belt: 0.52, wsB: 0.22, wsT: 0.36, rEnd: 0.74, gEnd: 0.88, wa: 0.21, wr: 0.8, ride: 0.13, doors: 4, rails: 0 },
    hatch: { tail: "hatch", roof: 0.74, hood: 0.44, belt: 0.5, wsB: 0.26, wsT: 0.4, rEnd: 0.76, gEnd: 0.9, wa: 0.22, wr: 0.8, ride: 0.12, doors: 4, rails: 0 },
    sedan: { tail: "notch", roof: 0.74, hood: 0.44, belt: 0.5, wsB: 0.28, wsT: 0.42, rEnd: 0.64, gEnd: 0.76, wa: 0.22, wr: 0.8, ride: 0.12, doors: 4, rails: 0 },
    aero: { tail: "fast", roof: 0.72, hood: 0.42, belt: 0.49, wsB: 0.24, wsT: 0.4, rEnd: 0.62, gEnd: 0.88, wa: 0.21, wr: 0.81, ride: 0.11, doors: 4, rails: 0 },
    coupe: { tail: "fast", roof: 0.62, hood: 0.4, belt: 0.46, wsB: 0.32, wsT: 0.46, rEnd: 0.56, gEnd: 0.86, wa: 0.22, wr: 0.8, ride: 0.08, doors: 2, rails: 0 },
    estate: { tail: "box", roof: 0.76, hood: 0.44, belt: 0.5, wsB: 0.27, wsT: 0.4, rEnd: 0.88, gEnd: 0.94, wa: 0.21, wr: 0.81, ride: 0.12, doors: 4, rails: 1 },
    suv: { tail: "hatch", roof: 0.84, hood: 0.52, belt: 0.58, wsB: 0.27, wsT: 0.4, rEnd: 0.8, gEnd: 0.92, wa: 0.21, wr: 0.81, ride: 0.17, doors: 4, rails: 1 },
    suvCoupe: { tail: "fast", roof: 0.82, hood: 0.52, belt: 0.58, wsB: 0.27, wsT: 0.41, rEnd: 0.6, gEnd: 0.9, wa: 0.21, wr: 0.81, ride: 0.17, doors: 4, rails: 0 },
    suvBig: { tail: "box", roof: 0.88, hood: 0.54, belt: 0.6, wsB: 0.27, wsT: 0.39, rEnd: 0.9, gEnd: 0.95, wa: 0.2, wr: 0.82, ride: 0.19, doors: 4, rails: 1 },
    van: { tail: "box", roof: 0.96, hood: 0.52, belt: 0.6, wsB: 0.18, wsT: 0.3, rEnd: 0.95, gEnd: 0.96, wa: 0.17, wr: 0.85, ride: 0.15, doors: 4, rails: 1 },
    lcv: { tail: "box", roof: 0.92, hood: 0.5, belt: 0.58, wsB: 0.2, wsT: 0.32, rEnd: 0.94, gEnd: 0.93, wa: 0.18, wr: 0.84, ride: 0.16, doors: 4, rails: 1 },
    pickup: { tail: "bed", roof: 0.88, hood: 0.56, belt: 0.6, wsB: 0.22, wsT: 0.33, rEnd: 0.52, gEnd: 0.56, bed: 0.58, wa: 0.19, wr: 0.84, ride: 0.22, doors: 4, rails: 1 }
  };
  function segKey(seg) {
    var s = String(seg || "").toLowerCase();
    if (/quadricycle/.test(s)) return "city";
    if (/pick-?up|tout-terrain/.test(s)) return "pickup";
    if (/utilitaire|fourgon|van|monospace|combi/.test(s)) return "van";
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
    if (!e) return null;
    if (window.Vehicle && Vehicle.resolve) {
      var r = Vehicle.resolve(e);
      if (r && r.prof) {
        var p = r.prof;
        return { tail: p.tail, roof: p.roof, hood: p.hood, belt: p.belt, wsB: p.wsBase, wsT: p.wsTop,
          rEnd: p.roofEnd, gEnd: p.glassEnd, bed: p.bedStart, wa: p.wa, wr: p.wr, ride: p.ride,
          doors: p.doors, rails: p.rails, gen: r.gen, sig: r.sig, key: r.key };
      }
    }
    var k = segKey(e.seg), b = LOCAL[k], o = {}, q;
    for (q in b) if (Object.prototype.hasOwnProperty.call(b, q)) o[q] = b[q];
    o.gen = e.seg || "—"; o.sig = "Signature constructeur"; o.key = k;
    return o;
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function camera(cx, cy, f) {
    var yaw = OPT.yaw * Math.PI / 180, pitch = OPT.pitch * Math.PI / 180, tg = [0, 0.78, 0], d = OPT.dist;
    var eye = [tg[0] + d * Math.cos(pitch) * Math.cos(yaw), tg[1] + d * Math.sin(pitch), tg[2] + d * Math.cos(pitch) * Math.sin(yaw)];
    var fwd = nrm(sub(tg, eye)), right = nrm(cross([0, 1, 0], fwd)), up = cross(fwd, right);
    return { eye: eye, f: f, project: function (p) {
      var v = sub(p, eye), z = dot(v, fwd);
      if (z < 0.25) return null;
      return { x: cx + f * dot(v, right) / z, y: cy - f * dot(v, up) / z, d: z };
    } };
  }
  function ringOf(s) {
    var w = s.w, b = s.b, sl = s.s, tp = s.t, tw = s.tw;
    return [[b, -w * 0.84], [b + 0.07, -w], [sl - 0.18, -w], [sl, -w * 0.97],
      [sl + 0.03, -tw * 1.03], [tp - 0.07, -tw], [tp, -tw * 0.6], [tp + 0.02, 0],
      [tp, tw * 0.6], [tp - 0.07, tw], [sl + 0.03, tw * 1.03], [sl, w * 0.97],
      [sl - 0.18, w], [b + 0.07, w], [b, w * 0.84], [b - 0.02, 0]];
  }
  function buildGeo(e) {
    var P2 = profileOf(e), key = e.key + "|" + OPT.wheel + "|" + OPT.ride;
    if (geoCache && geoKey === key) return geoCache;
    geoKey = key;
    var L = P2.key === "city" ? 1.95 : P2.key === "van" ? 2.62 : P2.key === "pickup" ? 2.72 : P2.key === "suvBig" ? 2.48 : 2.32;
    var hw = P2.key === "city" ? 0.8 : P2.key === "van" ? 0.94 : P2.key === "pickup" ? 0.96 : 0.92;
    var roofY = 1.06 + (P2.roof - 0.6) * 1.75, beltY = roofY * clamp(P2.belt / P2.roof, 0.55, 0.78);
    var hoodY = roofY * clamp(P2.hood / P2.roof, 0.42, 0.72);
    var ride = 0.2 + (P2.ride - 0.12) * 1.1 + OPT.ride / 1000;
    var wr = 0.315 + (OPT.wheel - 17) * 0.013, tw = hw * 0.755;
    function X(u) { return L * (1 - 2 * u); }
    var raw = [
      { u: 0.005, w: hw * 0.88, b: ride + 0.06, s: hoodY * 0.8, t: hoodY * 0.88, tw: hw * 0.8 },
      { u: 0.045, w: hw * 0.97, b: ride + 0.01, s: hoodY * 0.92, t: hoodY * 0.99, tw: hw * 0.88 },
      { u: 0.115, w: hw, b: ride, s: hoodY * 0.98, t: hoodY * 1.03, tw: hw * 0.9 },
      { u: 0.235, w: hw, b: ride, s: hoodY * 1.02, t: hoodY * 1.07, tw: hw * 0.9 },
      { u: P2.wsB, w: hw, b: ride, s: beltY * 0.97, t: hoodY * 1.1, tw: hw * 0.88 },
      { u: (P2.wsB + P2.wsT) / 2, w: hw, b: ride, s: beltY, t: (hoodY * 1.1 + roofY) / 2, tw: tw * 1.02 },
      { u: P2.wsT, w: hw, b: ride, s: beltY, t: roofY * 0.985, tw: tw },
      { u: (P2.wsT + P2.rEnd) / 2, w: hw * 0.995, b: ride, s: beltY, t: roofY, tw: tw },
      { u: P2.rEnd, w: hw * 0.98, b: ride + 0.01, s: beltY * 0.99, t: roofY * 0.975, tw: tw * 1.01 },
      { u: (P2.rEnd + P2.gEnd) / 2, w: hw * 0.96, b: ride + 0.02, s: beltY * 0.96, t: P2.tail === "box" ? roofY * 0.94 : P2.tail === "notch" ? beltY * 1.1 : roofY * 0.8, tw: tw * 1.04 },
      { u: 0.965, w: hw * 0.92, b: ride + 0.05, s: beltY * 0.92, t: P2.tail === "box" ? roofY * 0.86 : beltY * 1.06, tw: hw * 0.84 },
      { u: 0.999, w: hw * 0.84, b: ride + 0.1, s: beltY * 0.86, t: P2.tail === "box" ? roofY * 0.8 : beltY * 0.98, tw: hw * 0.76 }
    ];
    if (P2.tail === "bed") { raw[9].t = beltY * 1.02; raw[10].t = beltY * 1.02; raw[11].t = beltY; raw[9].tw = hw * 0.9; raw[10].tw = hw * 0.88; raw[11].tw = hw * 0.82; }
    var st = [], i, j, r, pts;
    for (i = 0; i < raw.length; i++) {
      r = ringOf(raw[i]); pts = [];
      for (j = 0; j < r.length; j++) pts.push([X(raw[i].u), r[j][0], r[j][1]]);
      st.push({ x: X(raw[i].u), pts: pts });
    }
    geoCache = { P: P2, L: L, hw: hw, roofY: roofY, beltY: beltY, hoodY: hoodY, ride: ride, st: st,
      wheels: [{ x: L * (1 - 2 * P2.wa), z: hw * 0.94, r: wr }, { x: L * (1 - 2 * P2.wa), z: -hw * 0.94, r: wr },
        { x: L * (1 - 2 * P2.wr), z: hw * 0.94, r: wr }, { x: L * (1 - 2 * P2.wr), z: -hw * 0.94, r: wr }],
      lamp: { x: X(0.075), y: hoodY * 0.96, z: hw * 0.7 },
      grille: { x: X(0.035), y0: ride + 0.1, y1: hoodY * 0.86, z: hw * 0.62 },
      mirror: { x: X(P2.wsB + 0.03), y: beltY + 0.06, z: hw * 1.06 } };
    return geoCache;
  }
  function matFor(i, k, P2) {
    var side = (k === 4 || k === 5 || k === 9 || k === 10), top = (k === 6 || k === 7 || k === 8);
    if (i >= 4 && i <= 5 && (top || side)) return "glass";
    if (i >= 6 && i <= 8 && side) return "glass";
    if (i === 9 && (top || side) && P2.tail !== "bed") return "glass";
    if (k === 15 || k === 0) return "under";
    if (k === 1 || k === 14) return "sill";
    return "paint";
  }
  function shade(n, view, base, mat) {
    var la = OPT.lightAngle * Math.PI / 180;
    var key = nrm([Math.cos(la), 0.72, Math.sin(la)]), fill = nrm([-Math.cos(la) * 0.8, 0.35, -Math.sin(la) * 0.8]);
    var lam = Math.max(0, dot(n, key)), fil = Math.max(0, dot(n, fill)) * 0.3;
    var sky = clamp(n[1] * 0.5 + 0.5, 0, 1), fres = Math.pow(1 - Math.max(0, dot(n, view)), 3);
    var hv = nrm([key[0] + view[0], key[1] + view[1], key[2] + view[2]]);
    var shin = OPT.finish === "mat" ? 8 : OPT.finish === "pearl" ? 60 : 34;
    var spec = Math.pow(Math.max(0, dot(n, hv)), shin) * (OPT.finish === "mat" ? 0.16 : OPT.finish === "pearl" ? 0.95 : 0.72);
    var c, lit;
    if (mat === "glass") { c = mixc([14, 22, 28], [150, 205, 235], clamp(sky * 0.55 + fres * 0.5, 0, 0.85)); return css(mixc(c, [255, 255, 255], spec * 0.9), 0.9); }
    if (mat === "under") return css(mixc(base, [6, 10, 14], 0.86), 1);
    if (mat === "sill") return css(mixc(base, [10, 16, 20], 0.62), 1);
    lit = 0.2 + lam * 0.8 * OPT.light + fil * OPT.light;
    c = [base[0] * lit, base[1] * lit, base[2] * lit];
    c = mixc(c, [126, 178, 214], sky * 0.26 * OPT.light);
    if (OPT.finish === "pearl") c = mixc(c, [200, 150, 235], fres * 0.22);
    c = mixc(c, [235, 246, 255], clamp(fres * (OPT.finish === "mat" ? 0.1 : 0.3), 0, 0.6));
    return css(mixc(c, [255, 255, 255], clamp(spec, 0, 0.92)), 1);
  }
  function drawCar(c, cam, geo, e, o) {
    var items = [], P2 = geo.P, base = rgb(paintOf(e)), i, k, k2;
    for (i = 0; i < geo.st.length - 1; i++) {
      var A = geo.st[i].pts, B = geo.st[i + 1].pts;
      for (k = 0; k < A.length; k++) {
        k2 = (k + 1) % A.length;
        var p0 = A[k], p1 = A[k2], p2 = B[k2], p3 = B[k];
        var q0 = cam.project(p0), q1 = cam.project(p1), q2 = cam.project(p2), q3 = cam.project(p3);
        if (!q0 || !q1 || !q2 || !q3) continue;
        var n = nrm(cross(sub(p1, p0), sub(p3, p0)));
        var ctr = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, (p0[2] + p2[2]) / 2];
        var view = nrm(sub(cam.eye, ctr));
        if (dot(n, view) < -0.06) continue;
        var mat = matFor(i, k, P2);
        items.push({ d: (q0.d + q1.d + q2.d + q3.d) / 4, poly: [q0, q1, q2, q3], fill: shade(n, view, base, mat), mat: mat,
          stroke: mat === "glass" ? "rgba(190,225,245,.22)" : "rgba(0,0,0,.2)" });
      }
    }
    geo.wheels.forEach(function (wh) {
      var out = [], inn = [], j, a, po, pi;
      for (j = 0; j < 30; j++) {
        a = j / 30 * Math.PI * 2;
        po = cam.project([wh.x + Math.cos(a) * wh.r, wh.r + Math.sin(a) * wh.r, wh.z]);
        pi = cam.project([wh.x + Math.cos(a) * wh.r * 0.62, wh.r + Math.sin(a) * wh.r * 0.62, wh.z]);
        if (!po || !pi) { out = null; break; }
        out.push(po); inn.push(pi);
      }
      if (!out) return;
      var ctr = cam.project([wh.x, wh.r, wh.z]);
      if (!ctr) return;
      items.push({ d: ctr.d + 0.02, poly: out, fill: "#0b0f12", stroke: "rgba(40,50,58,.9)", wheel: 1 });
      items.push({ d: ctr.d + 0.015, poly: inn, fill: "#1a2228", stroke: "rgba(150,165,178,.5)", wheel: 1 });
      var nsp = e.ev ? 7 : (e.hp >= 250 ? 10 : 5), s, w = e.ev ? 0.3 : 0.13;
      for (s = 0; s < nsp; s++) {
        a = s / nsp * Math.PI * 2 + 0.2;
        var sp = [cam.project([wh.x + Math.cos(a - w) * wh.r * 0.16, wh.r + Math.sin(a - w) * wh.r * 0.16, wh.z]),
          cam.project([wh.x + Math.cos(a - w * 0.6) * wh.r * 0.58, wh.r + Math.sin(a - w * 0.6) * wh.r * 0.58, wh.z]),
          cam.project([wh.x + Math.cos(a + w * 0.6) * wh.r * 0.58, wh.r + Math.sin(a + w * 0.6) * wh.r * 0.58, wh.z]),
          cam.project([wh.x + Math.cos(a + w) * wh.r * 0.16, wh.r + Math.sin(a + w) * wh.r * 0.16, wh.z])];
        if (sp[0] && sp[1] && sp[2] && sp[3]) items.push({ d: ctr.d + 0.01, poly: sp, fill: e.ev ? "#9aa6ae" : "#c3ccd3", stroke: "rgba(20,28,34,.6)", wheel: 1 });
      }
      items.push({ d: ctr.d + 0.005, disc: ctr, r: Math.abs(cam.f * wh.r * 0.15 / ctr.d), fill: "#d8e0e6", wheel: 1 });
    });
    function quad(a, b, cc, d, fill, stroke, glow) {
      var A = cam.project(a), B = cam.project(b), C = cam.project(cc), D = cam.project(d);
      if (!A || !B || !C || !D) return;
      items.push({ d: (A.d + B.d + C.d + D.d) / 4 - 0.03, poly: [A, B, C, D], fill: fill, stroke: stroke || "rgba(0,0,0,.35)", glow: glow });
    }
    var G = geo.grille, gx = G.x + 0.02, yy;
    quad([gx, G.y0, -G.z], [gx, G.y1, -G.z], [gx, G.y1, G.z], [gx, G.y0, G.z], e.ev ? sh(paintOf(e), -0.3) : "#12181c", "rgba(160,175,188,.35)");
    if (!e.ev) for (i = 0; i < 5; i++) { yy = G.y0 + (G.y1 - G.y0) * (0.14 + i * 0.17); quad([gx + 0.01, yy, -G.z * 0.92], [gx + 0.01, yy + 0.035, -G.z * 0.92], [gx + 0.01, yy + 0.035, G.z * 0.92], [gx + 0.01, yy, G.z * 0.92], "#2b343a", null); }
    var LB = geo.lamp, lh = 0.085;
    [-1, 1].forEach(function (sg) {
      quad([LB.x + 0.03, LB.y - lh, sg * LB.z * 0.42], [LB.x + 0.03, LB.y + lh * 0.2, sg * LB.z * 0.42],
        [LB.x + 0.03, LB.y + lh * 0.2, sg * LB.z * 1.02], [LB.x + 0.03, LB.y - lh, sg * LB.z * 1.02], "#0f171c", "rgba(180,215,240,.35)");
      quad([LB.x + 0.04, LB.y - lh * 0.55, sg * LB.z * 0.46], [LB.x + 0.04, LB.y - lh * 0.05, sg * LB.z * 0.46],
        [LB.x + 0.04, LB.y - lh * 0.05, sg * LB.z * 0.99], [LB.x + 0.04, LB.y - lh * 0.55, sg * LB.z * 0.99], e.ev ? "#9fe9ff" : "#e8f6ff", null, 1);
    });
    var M = geo.mirror;
    [-1, 1].forEach(function (sg) { quad([M.x, M.y, sg * M.z * 0.86], [M.x + 0.16, M.y + 0.05, sg * M.z], [M.x + 0.16, M.y - 0.06, sg * M.z], [M.x, M.y - 0.05, sg * M.z * 0.86], sh(paintOf(e), -0.24), null); });
    items.sort(function (a, b) { return b.d - a.d; });
    stats.quads = items.length; stats.wheels = geo.wheels.length;
    items.forEach(function (it) {
      var pp, q;
      c.save();
      if (o.ghost) c.globalAlpha = it.wheel ? 0.55 : 0.22;
      c.beginPath();
      if (it.disc) c.arc(it.disc.x, it.disc.y, Math.max(1.2, it.r), 0, 6.2832);
      else { pp = it.poly; c.moveTo(pp[0].x, pp[0].y); for (q = 1; q < pp.length; q++) c.lineTo(pp[q].x, pp[q].y); c.closePath(); }
      c.fillStyle = it.fill; c.fill();
      if (it.glow && OPT.bloom > 0) { c.shadowColor = it.fill; c.shadowBlur = 26 * OPT.bloom; c.fill(); c.shadowBlur = 0; }
      if (o.guides) { c.strokeStyle = "rgba(49,208,255,.55)"; c.lineWidth = 0.7; c.stroke(); }
      else if (it.stroke && !o.ghost) { c.strokeStyle = it.stroke; c.lineWidth = it.mat === "glass" ? 1 : 0.6; c.stroke(); }
      c.restore();
    });
  }
  function buildScene(e) {
    var key = e.key + "|" + keyOf(CAR_KEYS);
    if (sceneC && sceneKey === key) return;
    sceneKey = key;
    var t0 = now(), A = 1600, B = 900, i, a, p;
    sceneC = document.createElement("canvas"); sceneC.width = A; sceneC.height = B;
    var c = sceneC.getContext("2d"), geo = buildGeo(e), cam = camera(A * 0.5, B * 0.6, A * 0.78);
    var sp = [];
    for (i = 0; i < 40; i++) { a = i / 40 * Math.PI * 2; p = cam.project([Math.cos(a) * geo.L * 1.02, 0.01, Math.sin(a) * geo.hw * 1.22]); if (p) sp.push(p); }
    if (sp.length > 6) {
      c.save(); try { c.filter = "blur(26px)"; } catch (e1) { }
      c.fillStyle = "rgba(0,0,0,.6)"; c.beginPath(); c.moveTo(sp[0].x, sp[0].y);
      for (i = 1; i < sp.length; i++) c.lineTo(sp[i].x, sp[i].y);
      c.closePath(); c.fill(); c.restore();
    }
    drawCar(c, cam, geo, e, { ghost: OPT.ghost, guides: OPT.guides });
    if (OPT.refl) {
      reflC = document.createElement("canvas"); reflC.width = A; reflC.height = B;
      var rc = reflC.getContext("2d");
      rc.save(); rc.translate(0, B * 1.2); rc.scale(1, -1);
      try { rc.filter = "blur(" + (1.5 + OPT.blur * 0.8).toFixed(1) + "px)"; } catch (e2) { }
      rc.globalAlpha = 0.42; rc.drawImage(sceneC, 0, 0); rc.restore();
      rc.globalCompositeOperation = "destination-in";
      var f = rc.createLinearGradient(0, B * 0.6, 0, B);
      f.addColorStop(0, "rgba(0,0,0,.72)"); f.addColorStop(0.5, "rgba(0,0,0,.18)"); f.addColorStop(1, "rgba(0,0,0,0)");
      rc.fillStyle = f; rc.fillRect(0, 0, A, B); rc.globalCompositeOperation = "source-over";
    } else reflC = null;
    stats.ms = Math.round(now() - t0);
  }
  function nativeLogo(c, brand, S, accent) {
    var m = S / 2, R = S * 0.42, i, a, oy;
    var ch = c.createLinearGradient(0, m - R, 0, m + R);
    ch.addColorStop(0, "#f6fafc"); ch.addColorStop(0.42, "#b9c4cf"); ch.addColorStop(0.56, "#78838b"); ch.addColorStop(1, "#e4ebef");
    c.save(); c.translate(m, m);
    c.strokeStyle = ch; c.fillStyle = ch; c.lineJoin = "round"; c.lineCap = "round";
    if (brand === "porsche") {
      c.beginPath(); c.moveTo(-R * 0.72, -R * 0.84); c.lineTo(R * 0.72, -R * 0.84); c.lineTo(R * 0.6, R * 0.3);
      c.quadraticCurveTo(0, R * 1.02, -R * 0.6, R * 0.3); c.closePath(); c.fill();
      c.fillStyle = "#12181c";
      c.beginPath(); c.moveTo(-R * 0.54, -R * 0.66); c.lineTo(R * 0.54, -R * 0.66); c.lineTo(R * 0.44, R * 0.22);
      c.quadraticCurveTo(0, R * 0.8, -R * 0.44, R * 0.22); c.closePath(); c.fill();
      c.fillStyle = accent; c.fillRect(-R * 0.14, -R * 0.4, R * 0.28, R * 0.7);
    } else if (brand === "audi") { c.lineWidth = S * 0.035; for (i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * S * 0.19, 0, S * 0.155, 0, 6.2832); c.stroke(); } }
    else if (brand === "mercedes") {
      c.lineWidth = S * 0.035; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); c.lineWidth = S * 0.045;
      for (i = 0; i < 3; i++) { a = -Math.PI / 2 + i * 2.0944; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); c.stroke(); }
    } else if (brand === "bmw") {
      c.fillStyle = "#0d1114"; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill();
      c.fillStyle = "#e9eff3"; c.beginPath(); c.arc(0, 0, R * 0.74, 0, 6.2832); c.fill();
      c.fillStyle = accent;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 0.74, -Math.PI / 2, 0); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 0.74, Math.PI / 2, Math.PI); c.closePath(); c.fill();
      c.strokeStyle = ch; c.lineWidth = S * 0.03; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
    } else if (brand === "renault" || brand === "dacia") {
      c.lineWidth = S * 0.045; c.beginPath(); c.moveTo(0, -R); c.lineTo(R * 0.7, 0); c.lineTo(0, R); c.lineTo(-R * 0.7, 0); c.closePath(); c.stroke();
    } else if (brand === "volkswagen") {
      c.lineWidth = S * 0.035; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); c.lineWidth = S * 0.05;
      c.beginPath(); c.moveTo(-R * 0.42, -R * 0.52); c.lineTo(0, -R * 0.04); c.lineTo(R * 0.42, -R * 0.52); c.stroke();
      c.beginPath(); c.moveTo(-R * 0.58, R * 0.06); c.lineTo(-R * 0.26, R * 0.58); c.lineTo(0, R * 0.12); c.lineTo(R * 0.26, R * 0.58); c.lineTo(R * 0.58, R * 0.06); c.stroke();
    } else if (brand === "toyota") {
      c.lineWidth = S * 0.038;
      c.beginPath(); c.ellipse(0, 0, R, R * 0.66, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, -R * 0.18, R * 0.34, R * 0.5, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, R * 0.16, R * 0.62, R * 0.28, 0, 0, 6.2832); c.stroke();
    } else if (brand === "peugeot") {
      c.lineWidth = S * 0.032;
      c.beginPath(); c.moveTo(0, -R); c.lineTo(R * 0.78, -R * 0.52); c.lineTo(R * 0.66, R * 0.4);
      c.quadraticCurveTo(0, R * 1.02, -R * 0.66, R * 0.4); c.lineTo(-R * 0.78, -R * 0.52); c.closePath(); c.stroke();
    } else if (brand === "citroen") {
      c.lineWidth = S * 0.055;
      for (i = 0; i < 2; i++) { oy = -R * 0.28 + i * R * 0.6; c.beginPath(); c.moveTo(-R * 0.74, oy + R * 0.3); c.lineTo(0, oy - R * 0.22); c.lineTo(R * 0.74, oy + R * 0.3); c.stroke(); }
    } else {
      c.lineWidth = S * 0.032; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
      var nm = brand;
      if (window.DATA && DATA.BRANDS) { var b = DATA.BRANDS.find(function (x) { return x.id === brand; }); if (b) nm = b.name; }
      var w = String(nm || "?").split(/[\s-]+/).filter(Boolean);
      var txt = w.length > 1 ? (w[0].charAt(0) + w[1].charAt(0)).toUpperCase() : String(w[0] || "?").slice(0, 2).toUpperCase();
      c.font = "800 " + (S * 0.3) + "px Arial,Helvetica,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 0, S * 0.015);
    }
    c.restore();
  }
  function buildLogo(e) {
    var key = e.brand + "|" + OPT.logoStyle;
    if (logoC && logoKey === key) return;
    logoKey = key;
    var S = 640;
    logoC = document.createElement("canvas"); logoC.width = S; logoC.height = S;
    var c = logoC.getContext("2d"), accent = accentOf(e.brand);
    if (OPT.logoStyle === "neon") { c.shadowColor = accent; c.shadowBlur = 46; nativeLogo(c, e.brand, S, accent); c.shadowBlur = 22; nativeLogo(c, e.brand, S, accent); c.shadowBlur = 0; }
    else if (OPT.logoStyle === "wire") nativeLogo(c, e.brand, S, accent);
    else {
      c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
      nativeLogo(c, e.brand, S, accent); c.shadowBlur = 0; c.shadowOffsetY = 0;
      var g = c.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, "rgba(255,255,255,.3)"); g.addColorStop(0.45, "rgba(255,255,255,0)");
      g.addColorStop(0.55, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, 0, S, S); c.globalCompositeOperation = "source-over";
    }
  }

  /* ══════════ décor studio ══════════ */
  function buildBg() {
    var solid = !seaAlive() && !imageMode();
    var key = W + "x" + H + "|" + keyOf(BG_KEYS) + "|" + OPT.light.toFixed(2) + "|" + (solid ? 1 : 0) + "|" + OPT.bgMode;
    if (bgC && bgKey === key) return;
    bgKey = key;
    bgC = document.createElement("canvas");
    bgC.width = Math.max(1, Math.round(W * dpr)); bgC.height = Math.max(1, Math.round(H * dpr));
    var c = bgC.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (imageMode()) { c.fillStyle = "#04121f"; c.fillRect(0, 0, W, H); return; }
    var hu = OPT.bgHue;
    if (solid) {
      c.fillStyle = lg(c, 0, 0, W * 0.35, H, [[0, hsl(hu + 12, 62, 9)], [0.34, hsl(hu + 4, 58, 14)], [0.66, hsl(hu - 8, 54, 10)], [1, hsl(hu - 18, 60, 5)]]);
      c.fillRect(0, 0, W, H);
    }
    [[W * 0.16, H * 0.14, hu + 16, 0.55], [W * 0.86, H * 0.22, hu - 26, 0.5],
     [W * 0.6, H * 0.92, hu + 40, 0.44], [W * 0.04, H * 0.8, hu - 48, 0.4]].forEach(function (m) {
      var rg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], Math.max(W, H) * m[3]);
      rg.addColorStop(0, hsl(m[2], 82, 52, (solid ? 0.4 : 0.22) * OPT.bgGlow * OPT.light));
      rg.addColorStop(0.55, hsl(m[2], 78, 40, (solid ? 0.14 : 0.07) * OPT.bgGlow));
      rg.addColorStop(1, hsl(m[2], 70, 30, 0));
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    });
    if (OPT.bgVeil > 0) {
      c.fillStyle = lg(c, 0, 0, 0, H, [[0, "rgba(4,16,26," + (OPT.bgVeil * 0.55).toFixed(3) + ")"],
        [0.5, "rgba(3,12,20," + (OPT.bgVeil * 0.3).toFixed(3) + ")"], [1, "rgba(2,8,14," + (OPT.bgVeil * 0.8).toFixed(3) + ")"]]);
      c.fillRect(0, 0, W, H);
    }
  }
  function drawRings(c, w, h) {
    if (OPT.bgRings <= 0 || imageMode()) return;
    var cx = w * 0.5, cy = h * 0.62, n = 5, i;
    c.save(); c.lineWidth = 1.2;
    for (i = 0; i < n; i++) {
      var f = (i / n + (OPT.motion ? (t * 0.035) % 1 : 0)) % 1, r = Math.min(w, h) * (0.18 + f * 0.85);
      c.strokeStyle = hsl(OPT.bgHue + 20 + i * 12, 88, 66, (1 - f) * 0.16 * OPT.bgRings);
      c.beginPath(); c.ellipse(cx, cy, r, r * 0.34, 0, 0, 6.2832); c.stroke();
    }
    c.restore();
  }
  function drawVignette(c, w, h) {
    if (OPT.vignette <= 0) return;
    var key = w + "x" + h + "|" + OPT.vignette.toFixed(2);
    if (!vigC || vigKey !== key) {
      vigKey = key;
      vigC = document.createElement("canvas");
      vigC.width = Math.max(1, Math.round(w)); vigC.height = Math.max(1, Math.round(h));
      var vc = vigC.getContext("2d");
      var v = vc.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.82);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(1,5,10," + clamp(OPT.vignette, 0, 0.95).toFixed(2) + ")");
      vc.fillStyle = v; vc.fillRect(0, 0, w, h);
    }
    c.drawImage(vigC, 0, 0, w, h);
  }
  function buildGrain() {
    if (grainC) return;
    var S = 128, i;
    grainC = document.createElement("canvas"); grainC.width = S; grainC.height = S;
    var c = grainC.getContext("2d"), img = c.createImageData(S, S), d = img.data, v;
    for (i = 0; i < d.length; i += 4) { v = 120 + Math.random() * 135; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 24 + Math.random() * 40; }
    c.putImageData(img, 0, 0);
  }
  function seedDust() {
    var i; dust = [];
    for (i = 0; i < 52; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 2.6,
      vx: (Math.random() - 0.5) * 9, vy: -(4 + Math.random() * 18), a: 0.05 + Math.random() * 0.22,
      ph: Math.random() * 6.283, hu: OPT.bgHue + (Math.random() * 120 - 60) });
  }
  function compose(c, w, h, bob) {
    var e = engine();
    if (bgC) c.drawImage(bgC, 0, 0, w, h);
    drawImage(c, w, h);
    drawRings(c, w, h);
    if (!e) return;
    if (OPT.overlayLogo) {
      buildLogo(e);
      var accent = accentOf(e.brand), pulse = 0.5 + 0.5 * Math.sin(t * 0.55);
      var halo = c.createRadialGradient(w * OPT.logoX, h * OPT.logoY, 0, w * OPT.logoX, h * OPT.logoY, Math.max(w, h) * 0.38);
      halo.addColorStop(0, rgba(accent, (0.1 + 0.07 * pulse) * OPT.light * OPT.logoAlpha * 2));
      halo.addColorStop(1, rgba(accent, 0));
      c.fillStyle = halo; c.fillRect(0, 0, w, h);
      var ls = Math.min(w, h) * 0.62 * OPT.logoSize;
      c.save();
      c.globalAlpha = clamp(OPT.logoAlpha, 0, 1);
      c.translate(w * OPT.logoX, h * OPT.logoY);
      c.rotate(OPT.motion ? Math.sin(t * 0.18) * 0.022 : 0);
      try { if (OPT.blur > 0) c.filter = "blur(" + (OPT.blur * 0.5).toFixed(1) + "px)"; } catch (e1) { }
      if (logoC) c.drawImage(logoC, -ls / 2, -ls / 2, ls, ls);
      try { c.filter = "none"; } catch (e2) { }
      c.restore();
    }
    if (OPT.overlayCar) {
      buildScene(e);
      var cw = Math.min(w * 1.06, 1600) * OPT.scale, ch = cw * (900 / 1600);
      var x0 = w * 0.5 - cw / 2, y0 = h * OPT.carY - ch * 0.6 + bob;
      if (reflC) { c.save(); c.globalAlpha = clamp(OPT.carAlpha * 0.6, 0, 1); c.drawImage(reflC, x0, y0, cw, ch); c.restore(); }
      if (sceneC) { c.save(); c.globalAlpha = clamp(OPT.carAlpha, 0, 1); c.drawImage(sceneC, x0, y0, cw, ch); c.restore(); }
    }
  }
  function frame(ts) {
    if (!running) return;
    if (!last) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016), i, p;
    last = ts;
    if (OPT.motion) t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    buildBg();
    compose(ctx, W, H, OPT.motion ? Math.sin(t * 0.7) * 3 : 0);
    var amt = imageMode() ? OPT.bgDust * 0.4 : OPT.bgDust;
    for (i = 0; i < dust.length && amt > 0; i++) {
      p = dust[i];
      if (OPT.motion) {
        p.x += (p.vx + Math.sin(t * 0.6 + p.ph) * 6) * dt; p.y += p.vy * dt;
        if (p.y < -12) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 10;
        if (p.x > W + 12) p.x = -10;
      }
      ctx.fillStyle = hsl(p.hu, 90, 82, p.a * amt * (0.5 + 0.5 * Math.sin(t * 1.2 + p.ph)));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    drawVignette(ctx, W, H);
    if (OPT.grain > 0 && grainC) {
      ctx.save();
      ctx.globalAlpha = clamp(OPT.grain * 0.5, 0, 0.5);
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = ctx.createPattern(grainC, "repeat");
      ctx.translate((t * 13) % 128 - 128, (t * 7) % 128 - 128);
      ctx.fillRect(0, 0, W + 256, H + 256);
      ctx.restore();
    }
    if (stage && sctx) {
      var cw2 = stage.clientWidth | 0, ch2 = Math.round(cw2 * 0.56), gx, gy;
      if (cw2 > 0 && (SGW !== cw2 || SGH !== ch2)) {
        SGW = cw2; SGH = ch2;
        stage.width = Math.round(SGW * dpr); stage.height = Math.round(SGH * dpr);
        stage.style.height = SGH + "px"; vigKey = "";
      }
      if (SGW > 0) {
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sctx.fillStyle = "#04121f"; sctx.fillRect(0, 0, SGW, SGH);
        if (imageMode()) drawImage(sctx, SGW, SGH);
        else {
          if (bgC) sctx.drawImage(bgC, 0, 0, SGW, SGH);
          var sea = document.getElementById("sea");
          if (sea && sea.width > 0) { try { sctx.drawImage(sea, 0, 0, SGW, SGH); } catch (e3) { } }
          drawRings(sctx, SGW, SGH);
        }
        var e2 = engine();
        if (e2) {
          buildScene(e2);
          var cw3 = SGW * 1.02, ch3 = cw3 * (900 / 1600);
          var x3 = SGW * 0.5 - cw3 / 2, y3 = SGH * 0.74 - ch3 * 0.6;
          if (reflC) { sctx.save(); sctx.globalAlpha = 0.55; sctx.drawImage(reflC, x3, y3, cw3, ch3); sctx.restore(); }
          if (sceneC) sctx.drawImage(sceneC, x3, y3, cw3, ch3);
        }
        drawVignette(sctx, SGW, SGH);
        if (OPT.guides) {
          sctx.strokeStyle = "rgba(49,208,255,.18)"; sctx.lineWidth = 1;
          for (gx = 0; gx < SGW; gx += 40) { sctx.beginPath(); sctx.moveTo(gx, 0); sctx.lineTo(gx, SGH); sctx.stroke(); }
          for (gy = 0; gy < SGH; gy += 40) { sctx.beginPath(); sctx.moveTo(0, gy); sctx.lineTo(SGW, gy); sctx.stroke(); }
        }
        sctx.fillStyle = "rgba(4,14,22,.72)"; sctx.fillRect(0, SGH - 26, SGW, 26);
        sctx.fillStyle = "#a9cfe2"; sctx.font = "11px Arial,Helvetica,sans-serif"; sctx.textAlign = "left";
        sctx.fillText(sourceLabel() + " · lacet " + Math.round(OPT.yaw) + "° · " + OPT.dist.toFixed(1) + " m · " + stats.quads + " faces", 10, SGH - 9);
        sctx.textAlign = "right"; sctx.fillText("glisser : orbiter · molette : zoom", SGW - 10, SGH - 9); sctx.textAlign = "left";
      }
    }
    raf = requestAnimationFrame(frame);
  }
  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, OPT.quality >= 1 ? 1.75 : 1.15);
    W = window.innerWidth || document.documentElement.clientWidth || 360;
    H = window.innerHeight || document.documentElement.clientHeight || 640;
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgKey = ""; vigKey = ""; buildBg(); seedDust();
  }
  function applyLayers() {
    var st = document.getElementById("bd-style");
    if (!st) { st = document.createElement("style"); st.id = "bd-style"; document.head.appendChild(st); }
    var a = (1 - clamp(OPT.veil, 0, 0.62) * 0.72).toFixed(3);
    st.textContent =
      "html,body{background:#04121f!important}" +
      "#sea{position:fixed!important;top:0!important;left:0!important;width:100%!important;height:100%!important;z-index:0!important;pointer-events:none!important}" +
      "#bd{position:fixed!important;top:0!important;left:0!important;z-index:1!important;pointer-events:none!important;transition:opacity .3s}" +
      "#grain{position:fixed!important;top:0!important;left:0!important;width:100%!important;height:100%!important;z-index:3!important;pointer-events:none!important}" +
      "#app{position:relative!important;z-index:4!important}" +
      "#boot{z-index:200!important}#diag{z-index:200!important}" +
      "#scrim{z-index:150!important}.drawer{z-index:160!important}#toasts{z-index:300!important}" +
      "#app .card{background:rgba(8,26,38," + a + ")!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}" +
      "#app .card.hero{background:linear-gradient(135deg,rgba(10,36,52," + a + "),rgba(6,22,34," + a + "))!important}" +
      "#app .fiche{background:rgba(8,26,38," + a + ")!important}" +
      "#bd-panel .scroll::-webkit-scrollbar{width:10px;height:10px}" +
      "#bd-panel .scroll::-webkit-scrollbar-track{background:#07202c;border-radius:8px}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb{background:linear-gradient(#1b3f9c,#d81f26);border-radius:8px;border:2px solid #07202c}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#f2b01e,#d81f26)}" +
      "#bd-panel .scroll{scrollbar-color:#1b3f9c #07202c;scrollbar-width:thin}" +
      "#bd-stage{display:block;width:100%;border-radius:12px;border:1px solid #1d5573;cursor:grab;touch-action:none}" +
      "#bd-stage.drag{cursor:grabbing}" +
      "#bd-src{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.6rem}" +
      "#bd-src button{flex:1;min-width:140px}" +
      "#bd-case{display:flex;gap:.8rem;flex-wrap:wrap;align-items:flex-start;border:2px dashed #2a6f92;border-radius:16px;padding:.85rem;margin-top:.7rem;background:linear-gradient(135deg,rgba(10,36,52,.64),rgba(6,22,34,.64));transition:border-color .18s,box-shadow .18s}" +
      "#bd-case.over{border-color:#f2b01e;box-shadow:0 0 0 3px rgba(242,176,30,.2)}" +
      "#bd-case.busy{border-color:#d81f26}" +
      "#bd-case.flash{border-color:#d81f26;box-shadow:0 0 0 4px rgba(216,31,38,.22)}" +
      "#bd-slot{width:148px;height:94px;flex:0 0 auto;border-radius:12px;border:1px solid #1d5573;background:#08202c;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:1.8rem;color:#31d0ff}" +
      "#bd-slot img,#bd-slot canvas{width:100%;height:100%;object-fit:cover;display:block}" +
      "#bd-case label.file{display:block;font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:#8fb6c9;margin:.35rem 0 .2rem}" +
      "#bd-case input[type=file]{display:block;width:100%;max-width:340px;font-size:.78rem;color:#cfe4f0;background:#0b2b3b;border:1px solid #1d5573;border-radius:9px;padding:.35rem}" +
      "#bd-case input[type=file]::file-selector-button{background:linear-gradient(#31d0ff,#1a8fb8);color:#04121f;border:0;border-radius:7px;padding:.32rem .6rem;margin-right:.5rem;font-weight:700;cursor:pointer}" +
      "#bd-dz{position:fixed;top:0;left:0;width:100%;height:100%;z-index:290;pointer-events:none;display:none;align-items:center;justify-content:center;background:rgba(3,14,22,.76)}" +
      "#bd-dz.on{display:flex}" +
      "#bd-dz div{border:3px dashed #f2b01e;border-radius:22px;padding:2rem 2.6rem;text-align:center;color:#e6f4fb;font-size:1.05rem;background:rgba(8,32,44,.92)}";
  }
  function start() {
    if (ready) return;
    cv = document.getElementById("bd");
    if (!cv) { cv = document.createElement("canvas"); cv.id = "bd"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); }
    ctx = cv.getContext("2d");
    if (!ctx) return;
    ready = true;
    applyLayers(); buildGrain(); resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", function () { setTimeout(resize, 220); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; last = 0; resize(); raf = requestAnimationFrame(frame); }
    });
    running = true; last = 0; raf = requestAnimationFrame(frame);
  }

  /* ══════════ panneau ══════════ */
  function sourceLabel() { return OPT.bgMode === "gt3" ? "scène GT3 RS" : (photoActive() ? "photo admin" : "décor studio"); }
  function unitOf(k) {
    if (/yaw|pitch|lightAngle|imRot|imHue|bgHue/.test(k)) return "°";
    if (k === "ride") return " mm";
    if (k === "dist") return " m";
    if (k === "blur" || k === "imBlur") return " px";
    if (k === "wheel") return '"';
    if (/^(light|scale|logoSize|imScale|imBright|imContrast|imSat|imSpeed)$/.test(k)) return "×";
    return "";
  }
  function rng(k, label, min, max, step) {
    return '<div class="ctl"><label>' + label + ' <output id="bo-' + k + '">' + OPT[k] + unitOf(k) + '</output></label>' +
      '<input type="range" data-bd="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + OPT[k] + '"></div>';
  }
  function sel(k, label, list) {
    var h = '<div class="ctl"><label>' + label + '</label><select data-bd="' + k + '">', i;
    for (i = 0; i < list.length; i++) h += '<option value="' + list[i][0] + '" ' + (String(OPT[k]) === String(list[i][0]) ? "selected" : "") + '>' + esc(list[i][1]) + '</option>';
    return h + '</select></div>';
  }
  function chk(k, label) {
    return '<div class="ctl"><label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0;gap:.4rem">' +
      '<input type="checkbox" data-bd="' + k + '" ' + (OPT[k] ? "checked" : "") + '> ' + label + '</label></div>';
  }
  function caseHTML() {
    var adm = isAdmin(), h = [];
    h.push('<div id="bd-src">');
    h.push('<button class="btn sm ' + (OPT.bgMode === "gt3" ? "" : "ghost") + '" data-bd-m="gt3">🏁 Scène GT3 RS</button>');
    h.push('<button class="btn sm ' + (OPT.bgMode === "studio" ? "" : "ghost") + '" data-bd-m="studio">🌊 Décor studio</button>');
    h.push('<button class="btn sm ' + (photoActive() ? "" : "ghost") + '" data-bd-m="photo" ' + (adm && photoImg ? "" : "disabled") + '>🖼 Photo admin</button>');
    h.push('</div>');
    h.push('<div id="bd-case" class="' + (photoBusy ? "busy" : "") + '">');
    h.push('<div id="bd-slot"></div>');
    h.push('<div style="flex:1;min-width:230px">');
    h.push('<div class="row"><b style="font-size:.95rem">Case photo — fond d\'écran</b><div class="sp"></div>');
    if (!adm) h.push('<span class="pill off">administrateur requis</span>');
    else if (photoBusy) h.push('<span class="pill">import…</span>');
    else if (photoActive()) h.push('<span class="pill on">originale affichée</span>');
    else if (photoImg) h.push('<span class="pill">chargée, non affichée</span>');
    else h.push('<span class="pill">scène reconstituée</span>');
    h.push('</div>');
    if (!adm) {
      h.push('<p class="mut" style="margin-top:.35rem">La session consultation affiche la scène GT3 RS reconstituée ou le décor studio. Seul l\'administrateur peut charger la photo originale.</p>');
    } else {
      h.push('<label class="file" for="bd-file">Charger la photo originale</label>');
      h.push('<input type="file" id="bd-file" accept="image/*">');
      h.push('<label class="file" for="bd-cam">Ou prendre une photo</label>');
      h.push('<input type="file" id="bd-cam" accept="image/*" capture="environment">');
      h.push('<div class="row" style="margin-top:.5rem">');
      if (photoImg) {
        h.push('<button class="btn sm ' + (photoActive() ? "ok" : "") + '" data-bd-m="photo">✓ Afficher l\'originale</button>');
        h.push('<button class="btn sm bad" data-bd-a="drop">🗑 Retirer</button>');
      }
      h.push('<div class="sp"></div>');
      if (photoMeta) h.push('<span class="tiny">' + esc(photoMeta.name) + ' · ' + photoMeta.w + '×' + photoMeta.h + '</span>');
      h.push('</div>');
      h.push('<p class="tiny" style="margin-top:.4rem">Sans fichier, le fond utilise la <b>scène repeinte d\'après votre photo</b> : GT3 RS blanche, aileron Martini Racing, jantes noires à étriers ambre, plaque 3481 KLR, baies vitrées et bitume humide. Déposez le fichier original ici — ou n\'importe où dans la page — pour la photo exacte.</p>');
    }
    h.push('</div></div>');
    return h.join("");
  }
  function panelHTML() {
    var e = engine(), P2 = e ? profileOf(e) : null, h = [];
    h.push('<div class="card" id="bd-panel" style="border-color:#d81f26">');
    h.push('<div class="row"><h2>🏁 Fond d\'écran — GT3 RS</h2><div class="sp"></div>');
    h.push('<span class="pill ' + (photoActive() ? "admin" : "on") + '">' + esc(sourceLabel()) + '</span>');
    if (e) {
      h.push('<span class="tag c">' + esc(e.brandName + " " + e.modelName) + '</span>');
      h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
      h.push('<span class="tag g">' + esc(P2.gen) + '</span>');
    }
    h.push('<span class="pill" id="bd-state">scène</span></div>');
    h.push(caseHTML());
    h.push('<div class="row" style="margin-top:.6rem">');
    [["original", "Original"], ["vitrine", "Vitrine"], ["nuit", "Nuit"], ["atelier", "Atelier"], ["argentique", "Argentique"], ["empreinte", "Empreinte"]].forEach(function (p) {
      h.push('<button class="btn sm ghost" data-bd-p="' + p[0] + '">' + p[1] + '</button>');
    });
    h.push('</div>');
    if (imageMode()) {
      h.push('<h3 style="margin-top:.9rem">🖼 Cadrage &amp; lumière de l\'image</h3>');
      h.push('<div class="seadock" style="margin-top:.5rem">');
      h.push(sel("imFit", "Cadrage", [["cover", "Couvrir"], ["contain", "Contenir"], ["stretch", "Étirer"], ["tile", "Mosaïque"]]));
      h.push(rng("imScale", "Échelle", 0.4, 3, 0.02));
      h.push(rng("imX", "Position horizontale", 0, 1, 0.01));
      h.push(rng("imY", "Position verticale", 0, 1, 0.01));
      h.push(rng("imRot", "Rotation", -180, 180, 1));
      h.push(chk("imFlip", "Miroir horizontal"));
      h.push(rng("imAlpha", "Opacité", 0, 1, 0.02));
      h.push(rng("imBlur", "Flou", 0, 24, 0.5));
      h.push(rng("imBright", "Luminosité", 0.2, 2, 0.02));
      h.push(rng("imContrast", "Contraste", 0.3, 2.2, 0.02));
      h.push(rng("imSat", "Saturation", 0, 2.5, 0.05));
      h.push(rng("imHue", "Rotation de teinte", 0, 360, 2));
      h.push(rng("imGray", "Noir et blanc", 0, 1, 0.05));
      h.push(rng("imSepia", "Sépia", 0, 1, 0.05));
      h.push(sel("imBlend", "Fusion", [["normal", "Normale"], ["multiply", "Multiplier"], ["screen", "Écran"], ["overlay", "Incrustation"], ["soft-light", "Lumière douce"], ["luminosity", "Luminosité"], ["color", "Couleur"]]));
      h.push('<div class="ctl"><label>Voile coloré <output id="bo-imTint">' + esc(OPT.imTint) + '</output></label><input type="color" data-bd="imTint" value="' + OPT.imTint + '" style="height:34px;padding:2px"></div>');
      h.push(rng("imTintAmt", "Intensité du voile", 0, 1, 0.02));
      h.push(rng("imDim", "Assombrissement lisibilité", 0, 0.9, 0.02));
      h.push(chk("imMotion", "Mouvement Ken Burns"));
      h.push(rng("imSpeed", "Vitesse du mouvement", 0, 3, 0.05));
      h.push(rng("imZoom", "Amplitude du zoom", 0, 0.4, 0.01));
      h.push('</div>');
    }
    if (OPT.bgMode === "gt3") {
      h.push('<h3 style="margin-top:.9rem">🏁 Scène reconstituée</h3>');
      h.push('<div class="seadock" style="margin-top:.5rem">');
      h.push(rng("scHour", "Heure du crépuscule", 0, 1, 0.02));
      h.push(rng("scGlass", "Reflets des baies vitrées", 0, 1.4, 0.05));
      h.push(rng("scMist", "Buée d\'atmosphère", 0, 1.2, 0.05));
      h.push(rng("scWet", "Humidité du bitume", 0, 1.4, 0.05));
      h.push(rng("scLeaves", "Feuilles mortes", 0, 2, 0.1));
      h.push(rng("scWall", "Clarté du bardage", 0.4, 1.4, 0.05));
      h.push(rng("scSharp", "Contraste de la scène", 0, 1.6, 0.05));
      h.push(rng("scFlare", "Flare crépusculaire", 0, 1.6, 0.05));
      h.push('</div>');
    }
    if (OPT.bgMode === "studio") {
      h.push('<h3 style="margin-top:.9rem">🌊 Décor studio</h3>');
      h.push('<div class="seadock" style="margin-top:.5rem">');
      h.push(rng("bgHue", "Teinte du décor", 150, 260, 1));
      h.push(rng("bgGlow", "Halos", 0, 1.6, 0.05));
      h.push(rng("bgRings", "Anneaux d\'énergie", 0, 1.5, 0.05));
      h.push(rng("bgVeil", "Voile du décor", 0, 0.9, 0.02));
      h.push('</div>');
    }
    h.push('<h3 style="margin-top:.9rem">✨ Atmosphère &amp; superposition</h3>');
    h.push('<div class="seadock" style="margin-top:.5rem">');
    h.push(rng("bgDust", "Poussière lumineuse", 0, 1.5, 0.05));
    h.push(rng("grain", "Grain argentique", 0, 1, 0.05));
    h.push(rng("vignette", "Vignettage", 0, 0.95, 0.05));
    h.push(rng("veil", "Transparence des cartes", 0, 0.62, 0.02));
    h.push(sel("quality", "Qualité de rendu", [["1", "Haute"], ["0.6", "Éco"]]));
    h.push(chk("motion", "Animation générale"));
    h.push(chk("overlayLogo", "Emblème de la marque en superposition"));
    h.push(chk("overlayCar", "Véhicule 3/4 avant en superposition"));
    h.push('</div>');
    h.push('<h3 style="margin-top:.9rem">🚗 Vitrine — véhicule sélectionné</h3>');
    h.push('<div style="margin-top:.5rem"><canvas id="bd-stage"></canvas></div>');
    h.push('<div class="seadock" style="margin-top:.6rem">');
    h.push(rng("yaw", "Lacet caméra", -180, 180, 1));
    h.push(rng("pitch", "Site caméra", -4, 45, 1));
    h.push(rng("dist", "Distance / zoom", 4.5, 14, 0.1));
    h.push('<div class="ctl"><label>Teinte carrosserie <output id="bo-paint">' + esc(paintOf(e)) + '</output></label><input type="color" data-bd="paint" value="' + paintOf(e) + '" style="height:34px;padding:2px"></div>');
    h.push(sel("finish", "Finition", [["metal", "Métallisé"], ["pearl", "Nacré"], ["mat", "Mat"]]));
    h.push(rng("wheel", "Jantes", 16, 23, 1));
    h.push(rng("ride", "Garde au sol", -40, 90, 5));
    h.push(rng("lightAngle", "Direction lumière", 0, 360, 2));
    h.push(rng("light", "Intensité lumière", 0.3, 2, 0.05));
    h.push(rng("bloom", "Halo des feux", 0, 1.5, 0.05));
    h.push(rng("carAlpha", "Opacité véhicule", 0, 1, 0.02));
    h.push(rng("scale", "Échelle véhicule", 0.6, 1.6, 0.05));
    h.push(rng("carY", "Position verticale", 0.2, 1.1, 0.02));
    h.push(rng("logoAlpha", "Opacité emblème", 0, 1, 0.02));
    h.push(rng("logoSize", "Taille emblème", 0.3, 2.2, 0.05));
    h.push(rng("logoX", "Emblème horizontal", 0, 1, 0.02));
    h.push(rng("logoY", "Emblème vertical", 0, 1, 0.02));
    h.push(sel("logoStyle", "Rendu emblème", [["chrome", "Chrome"], ["neon", "Néon"], ["wire", "Filigrane"]]));
    h.push(rng("blur", "Profondeur de champ", 0, 12, 0.5));
    h.push(chk("refl", "Reflet au sol"));
    h.push(chk("guides", "Grille & arêtes"));
    h.push(chk("ghost", "Carrosserie fantôme"));
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.7rem">');
    h.push('<button class="btn sm ghost" data-bd-a="reset">↺ Défaut</button>');
    h.push('<button class="btn sm ghost" data-bd-a="random">🎲 Aléatoire</button>');
    h.push('<button class="btn sm ghost" data-bd-a="front">📐 3/4 avant</button>');
    if (isAdmin()) h.push('<button class="btn sm" data-bd-a="png">🖼 Exporter le fond</button>');
    h.push('<button class="btn sm ghost" data-bd-a="test">🧪 Tester le fond</button>');
    h.push('<div class="sp"></div><button class="btn sm bad" data-bd-a="hide">👁 Masquer</button>');
    h.push('</div>');
    h.push('<div id="bd-test" class="scroll" style="margin-top:.6rem;max-height:26vh"></div>');
    h.push('</div>');
    return h.join("");
  }
  function paintSlot() {
    var slot = document.getElementById("bd-slot");
    if (!slot) return;
    slot.innerHTML = "";
    if (photoImg) { var im = document.createElement("img"); im.alt = "aperçu photo"; im.src = photoImg.src; slot.appendChild(im); return; }
    if (OPT.bgMode === "gt3") {
      paintGT3();
      if (gt3C) { var tc = document.createElement("canvas"); tc.width = 296; tc.height = 188; tc.getContext("2d").drawImage(gt3C, 0, 0, 296, 188); slot.appendChild(tc); return; }
    }
    slot.textContent = "＋";
  }
  function syncOutputs() {
    var k, o, e = engine();
    for (k in OPT) {
      if (!Object.prototype.hasOwnProperty.call(OPT, k)) continue;
      o = document.getElementById("bo-" + k);
      if (o) o.textContent = (typeof OPT[k] === "number" ? Math.round(OPT[k] * 100) / 100 : OPT[k]) + unitOf(k);
    }
    o = document.getElementById("bo-paint"); if (o) o.textContent = paintOf(e);
    o = document.getElementById("bd-state");
    if (o) o.textContent = stats.quads + " faces · scène " + stats.ms + " ms · peinture " + stats.paintMs + " ms";
    paintSlot();
  }
  function syncControls() {
    var p = document.getElementById("bd-panel"), k, el, e = engine();
    if (!p) return;
    for (k in OPT) {
      if (!Object.prototype.hasOwnProperty.call(OPT, k)) continue;
      el = p.querySelector('[data-bd="' + k + '"]');
      if (!el) continue;
      if (el.type === "checkbox") el.checked = !!OPT[k]; else el.value = OPT[k];
    }
    el = p.querySelector('[data-bd="paint"]'); if (el) el.value = paintOf(e);
    syncOutputs();
  }
  function bindStage() {
    stage = document.getElementById("bd-stage");
    if (!stage) return;
    sctx = stage.getContext("2d"); SGW = 0; SGH = 0;
    var drag = null;
    stage.addEventListener("pointerdown", function (ev) {
      drag = { x: ev.clientX, y: ev.clientY, yaw: OPT.yaw, pitch: OPT.pitch };
      stage.classList.add("drag");
      try { stage.setPointerCapture(ev.pointerId); } catch (e) { }
      ev.preventDefault();
    });
    stage.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      OPT.yaw = clamp(drag.yaw + (ev.clientX - drag.x) * 0.42, -180, 180);
      OPT.pitch = clamp(drag.pitch - (ev.clientY - drag.y) * 0.24, -4, 45);
      syncControls();
    });
    function end() { drag = null; stage.classList.remove("drag"); }
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      OPT.dist = clamp(OPT.dist + (ev.deltaY > 0 ? 0.45 : -0.45), 4.5, 14);
      syncControls();
    }, { passive: false });
  }
  function bindCase() {
    var box = document.getElementById("bd-case"), f = document.getElementById("bd-file"), cm = document.getElementById("bd-cam");
    if (f) f.addEventListener("change", function () { if (f.files && f.files[0]) acceptFile(f.files[0]); f.value = ""; });
    if (cm) cm.addEventListener("change", function () { if (cm.files && cm.files[0]) acceptFile(cm.files[0]); cm.value = ""; });
    if (!box) return;
    ["dragenter", "dragover"].forEach(function (n) { box.addEventListener(n, function (ev) { ev.preventDefault(); ev.stopPropagation(); box.classList.add("over"); }); });
    ["dragleave", "dragend"].forEach(function (n) { box.addEventListener(n, function () { box.classList.remove("over"); }); });
    box.addEventListener("drop", function (ev) {
      ev.preventDefault(); ev.stopPropagation(); box.classList.remove("over"); hideDz();
      var file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (file) acceptFile(file);
    });
  }
  function dz() {
    var d = document.getElementById("bd-dz");
    if (!d) { d = document.createElement("div"); d.id = "bd-dz"; d.innerHTML = '<div>📁 Déposez la photo<br><span style="font-size:.82rem;color:#f2b01e">elle devient le fond d\'écran</span></div>'; document.body.appendChild(d); }
    return d;
  }
  function hideDz() { dragDepth = 0; var d = document.getElementById("bd-dz"); if (d) d.classList.remove("on"); }
  function bindGlobalDrop() {
    function hasFiles(ev) { var dt = ev.dataTransfer; return !!(dt && dt.types && Array.prototype.indexOf.call(dt.types, "Files") >= 0); }
    window.addEventListener("dragenter", function (ev) { if (isAdmin() && hasFiles(ev)) { dragDepth++; dz().classList.add("on"); } });
    window.addEventListener("dragover", function (ev) { if (isAdmin() && hasFiles(ev)) ev.preventDefault(); });
    window.addEventListener("dragleave", function () { if (dragDepth > 0) dragDepth--; if (dragDepth <= 0) hideDz(); });
    window.addEventListener("drop", function (ev) {
      if (!isAdmin()) { hideDz(); return; }
      var dt = ev.dataTransfer;
      if (!dt || !dt.files || !dt.files.length) { hideDz(); return; }
      if (ev.target && ev.target.closest && ev.target.closest("#drop")) { hideDz(); return; }
      ev.preventDefault(); hideDz(); acceptFile(dt.files[0]);
    });
  }
  function jumpPill() {
    var top = document.querySelector("#app .top");
    if (!top || top.querySelector("[data-bd-jump]")) return;
    var brand = top.querySelector(".brand");
    var html = '<button class="btn sm ghost" data-bd-jump title="Fond d\'écran" style="white-space:nowrap">🏁 Fond</button>';
    if (brand) brand.insertAdjacentHTML("afterend", html); else top.insertAdjacentHTML("afterbegin", html);
  }
  function render() {
    var main = document.querySelector("#app main");
    if (!main) return;
    var old = document.getElementById("bd-panel"), w = document.createElement("div");
    w.innerHTML = panelHTML();
    if (!w.firstChild) return;
    if (old && old.parentNode) old.parentNode.replaceChild(w.firstChild, old);
    else main.insertBefore(w.firstChild, main.firstChild);
    bindStage(); bindCase(); jumpPill(); syncOutputs();
  }
  function mount() {
    if (!window.App || !window.Session || !Session.get()) return;
    var main = document.querySelector("#app main");
    if (!main) return;
    if (!document.getElementById("bd-panel")) { render(); return; }
    var p = document.getElementById("bd-panel");
    if (main.firstChild !== p) main.insertBefore(p, main.firstChild);
    jumpPill(); syncOutputs();
  }
  function exportPNG() {
    if (!isAdmin()) { toast("🔒 Export réservé à l'administrateur", "bad"); return; }
    if (!cv) return;
    var e = engine(), name = "fond-" + OPT.bgMode + "-" + (e ? e.brand + "-" + String(e.modelName).replace(/\W+/g, "-") : "scene") + ".png";
    var out = document.createElement("canvas");
    out.width = cv.width; out.height = cv.height;
    var oc = out.getContext("2d");
    oc.fillStyle = "#04121f"; oc.fillRect(0, 0, out.width, out.height);
    if (!imageMode()) { var sea = document.getElementById("sea"); if (sea && sea.width > 0) { try { oc.drawImage(sea, 0, 0, out.width, out.height); } catch (er) { } } }
    oc.drawImage(cv, 0, 0);
    function save(href) {
      var a = document.createElement("a"); a.href = href; a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 700);
      toast("🖼 Fond exporté en PNG", "ok");
    }
    if (out.toBlob) out.toBlob(function (b) {
      if (!b) { save(out.toDataURL("image/png")); return; }
      var u = URL.createObjectURL(b); save(u); setTimeout(function () { URL.revokeObjectURL(u); }, 1400);
    }, "image/png"); else save(out.toDataURL("image/png"));
  }
  function selfTest() {
    var host = document.getElementById("bd-test"), e = engine(), out = [], bad = 0, ch = [];
    ch.push(["canvas de fond dimensionné", !!(cv && cv.width > 0 && cv.height > 0)]);
    ch.push(["canvas plein écran", !!(cv && Math.abs(cv.clientWidth - W) < 3 && Math.abs(cv.clientHeight - H) < 3)]);
    ch.push(["boucle unique active", running && raf > 0]);
    ch.push(["décor compilé", !!bgC]);
    ch.push(["grain compilé", !!grainC]);
    ch.push(["vignettage composé", OPT.vignette > 0 ? !!vigC : true]);
    ch.push(["poussière initialisée", dust.length > 0]);
    ch.push(["vitrine interactive", !!(stage && sctx && SGW > 0)]);
    ch.push(["panneau en tête d'écran", (function () { var m = document.querySelector("#app main"), p = document.getElementById("bd-panel"); return !!(m && p && m.firstChild === p); })()]);
    ch.push(["sélecteur de source présent", !!document.getElementById("bd-src")]);
    ch.push(["source cohérente", OPT.bgMode === "gt3" || OPT.bgMode === "studio" || (isAdmin() && !!photoImg)]);
    var bz = cv ? Number(getComputedStyle(cv).zIndex) : -99;
    var az = (function () { var a = document.getElementById("app"); return a ? Number(getComputedStyle(a).zIndex) : -99; })();
    ch.push(["couches ordonnées", bz >= 0 && az > bz]);
    if (OPT.bgMode === "gt3") {
      paintGT3();
      ch.push(["scène GT3 peinte", !!gt3C && gt3C.width === SW2]);
      ch.push(["aperçu de la scène", !!document.querySelector("#bd-slot canvas")]);
      var k0 = gt3Key, h0 = OPT.scHour;
      paintGT3(); ch.push(["cache scène stable", gt3Key === k0]);
      OPT.scHour = clamp(h0 + 0.1, 0, 1); paintGT3();
      ch.push(["repeinture au réglage", gt3Key !== k0]);
      OPT.scHour = h0; paintGT3();
    }
    buildImg();
    ch.push(["image filtrée prête", imageMode() ? (!!imgC && imgC.width > 2) : true]);
    if (isAdmin()) {
      ch.push(["champ fichier visible", !!document.getElementById("bd-file")]);
      ch.push(["champ appareil photo visible", !!document.getElementById("bd-cam")]);
    } else ch.push(["import verrouillé en consultation", !document.getElementById("bd-file")]);
    if (e) {
      var geo = buildGeo(e);
      ch.push(["carrosserie loftée", geo.st.length >= 10 && geo.st[0].pts.length === 16]);
      ch.push(["4 roues projetées", geo.wheels.length === 4]);
      buildScene(e);
      ch.push(["vitrine compilée", !!sceneC && sceneC.width === 1600]);
      ch.push(["faces sans NaN", stats.quads > 80]);
      var cam = camera(800, 540, 1250), pr = cam.project([geo.L, geo.roofY, geo.hw]);
      ch.push(["projection valide", !!pr && isFinite(pr.x) && isFinite(pr.y) && pr.d > 0]);
      var s0 = sceneKey; buildScene(e);
      ch.push(["cache vitrine stable", sceneKey === s0]);
    }
    ch.forEach(function (c) { if (!c[1]) bad++; out.push({ k: c[0], ok: c[1] }); });
    if (host) {
      host.innerHTML = '<div class="card" style="margin:0"><h3>🧪 Auto-test du fond — ' + (ch.length - bad) + '/' + ch.length + ' conformes</h3>' +
        out.map(function (o) { return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span><div class="dc"><div class="dm">' + esc(o.k) + '</div></div></div>'; }).join("") +
        '<p class="tiny" style="margin-top:.4rem">source ' + esc(sourceLabel()) + ' · ' + stats.quads + ' faces · vitrine ' + stats.ms + ' ms · peinture GT3 ' + stats.paintMs + ' ms</p></div>';
    }
    toast(bad ? "⚠ " + bad + " contrôle(s) en écart" : "✅ Fond conforme (" + ch.length + " contrôles)", bad ? "warn" : "ok");
  }
  function randomize() {
    var keys = Object.keys(PAINT);
    OPT.imScale = Math.round((1 + Math.random() * 0.3) * 50) / 50;
    OPT.imHue = Math.floor(Math.random() * 360);
    OPT.imSat = Math.round((0.6 + Math.random() * 1.2) * 20) / 20;
    OPT.imBlur = Math.round(Math.random() * 12) / 2;
    OPT.imTintAmt = Math.round(Math.random() * 12) / 20;
    OPT.scHour = Math.round(Math.random() * 50) / 50;
    OPT.scWet = Math.round(Math.random() * 28) / 20;
    OPT.scGlass = Math.round((0.4 + Math.random()) * 20) / 20;
    OPT.bgHue = 150 + Math.floor(Math.random() * 110);
    OPT.yaw = Math.round(10 + Math.random() * 60);
    OPT.pitch = Math.round(4 + Math.random() * 26);
    OPT.dist = Math.round((6 + Math.random() * 5) * 10) / 10;
    OPT.finish = ["metal", "pearl", "mat"][Math.floor(Math.random() * 3)];
    OPT.paint = PAINT[keys[Math.floor(Math.random() * keys.length)]];
    OPT.grain = Math.round(Math.random() * 14) / 20;
    OPT.vignette = Math.round(Math.random() * 14) / 20;
    imgKey = ""; gt3Key = ""; bgKey = ""; vigKey = ""; seedDust(); saveOpts(); render(); applyLayers();
    toast("🎬 Composition aléatoire appliquée", "ok");
  }
  function reset() {
    var k;
    for (k in DEF) if (Object.prototype.hasOwnProperty.call(DEF, k)) OPT[k] = DEF[k];
    if (!isAdmin() && OPT.bgMode === "photo") OPT.bgMode = "gt3";
    if (OPT.bgMode === "photo" && !photoImg) OPT.bgMode = "gt3";
    imgKey = ""; gt3Key = ""; bgKey = ""; vigKey = ""; seedDust(); saveOpts(); render(); applyLayers();
    toast("↺ Réglages par défaut", "ok");
  }
  function frontView() { OPT.yaw = 34; OPT.pitch = 13; OPT.dist = 8.2; syncControls(); toast("📐 Cadrage trois-quarts avant rétabli", "ok"); }
  function setMode(m) {
    if (m === "photo") {
      if (!isAdmin()) { toast("🔒 Photo réservée à l'administrateur", "bad"); return; }
      if (!photoImg) { toast("Chargez d'abord la photo originale dans la case", "warn"); return; }
      OPT.bgMode = "photo";
    } else OPT.bgMode = m;
    imgKey = ""; bgKey = ""; saveOpts(); render();
    toast(m === "gt3" ? "🏁 Scène GT3 RS active" : (m === "photo" ? "🖼 Photo originale active" : "🌊 Décor studio actif"), "ok");
  }
  function setOpt(k, el) {
    if (k.indexOf("im") === 0 && OPT.bgMode === "photo" && !isAdmin()) return false;
    if (k === "paint" || k === "imTint") OPT[k] = el.value;
    else if (el.type === "checkbox") OPT[k] = el.checked;
    else if (el.tagName === "SELECT") OPT[k] = isNaN(+el.value) ? el.value : +el.value;
    else OPT[k] = parseFloat(el.value);
    if (k === "veil") applyLayers();
    if (k === "quality") resize();
    if (k === "vignette") vigKey = "";
    if (k.indexOf("sc") === 0) gt3Key = "";
    if (k.indexOf("im") === 0) imgKey = "";
    if (k.indexOf("bg") === 0) { bgKey = ""; if (k === "bgDust" || k === "bgHue") seedDust(); }
    if (k === "overlayCar" || k === "overlayLogo") { /* recomposition immédiate au prochain rendu */ }
    saveOpts();
    return true;
  }
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    try { start(); } catch (e) { return; }
    bindGlobalDrop();
    var route = App.route.bind(App), repaint = App.repaint.bind(App);
    App.route = function () { route(); if (!photoTried) { photoTried = true; restoreOpts(); if (isAdmin()) restore(); } applyLayers(); mount(); };
    App.repaint = function () { repaint(); mount(); };
    document.addEventListener("input", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      if (!setOpt(el.getAttribute("data-bd"), el)) { toast("🔒 Réglage réservé à l'administrateur", "bad"); syncControls(); return; }
      syncOutputs();
    });
    document.addEventListener("change", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      var k = el.getAttribute("data-bd");
      if (!setOpt(k, el)) return;
      if (k === "overlayCar" || k === "overlayLogo") render(); else syncOutputs();
    });
    document.addEventListener("click", function (ev) {
      var md = ev.target.closest ? ev.target.closest("[data-bd-m]") : null;
      if (md) { setMode(md.getAttribute("data-bd-m")); return; }
      var jp = ev.target.closest ? ev.target.closest("[data-bd-jump]") : null;
      if (jp) {
        var box = document.getElementById("bd-case");
        if (!box) { render(); box = document.getElementById("bd-case"); }
        if (box) { box.scrollIntoView({ behavior: "smooth", block: "center" }); box.classList.add("flash"); setTimeout(function () { box.classList.remove("flash"); }, 1600); }
        return;
      }
      var pr = ev.target.closest ? ev.target.closest("[data-bd-p]") : null;
      if (pr) { preset(pr.getAttribute("data-bd-p")); return; }
      var el = ev.target.closest ? ev.target.closest("[data-bd-a]") : null;
      if (!el) return;
      var a = el.getAttribute("data-bd-a");
      if (a === "reset") reset();
      else if (a === "random") randomize();
      else if (a === "front") frontView();
      else if (a === "png") exportPNG();
      else if (a === "test") selfTest();
      else if (a === "drop") clearPhoto();
      else if (a === "hide") {
        hidden = !hidden;
        if (cv) cv.style.opacity = hidden ? "0" : "1";
        var sea = document.getElementById("sea"); if (sea) sea.style.opacity = hidden ? "0" : "1";
        el.textContent = hidden ? "👁 Afficher" : "👁 Masquer";
        toast(hidden ? "Fond masqué" : "Fond rétabli", "ok");
      }
    });
    if (!photoTried) { photoTried = true; restoreOpts(); if (isAdmin()) restore(); }
    mount();
  }
  (function wait() {
    if (window.App && window.DATA && window.Session && App.engines) { try { attach(); } catch (e) { } }
    else setTimeout(wait, 90);
  })();

  return {
    OPT: OPT, start: start, attach: attach, mount: mount, render: render,
    exportPNG: exportPNG, selfTest: selfTest, profileOf: profileOf,
    acceptFile: acceptFile, clearPhoto: clearPhoto, preset: preset, setMode: setMode,
    stats: function () {
      return { w: W, h: H, dpr: dpr, dust: dust.length, scene: !!sceneC, logo: !!logoC, running: running,
        quads: stats.quads, wheels: stats.wheels, ms: stats.ms, mode: OPT.bgMode, source: sourceLabel(),
        photo: photoActive(), gt3: !!gt3C, paintMs: stats.paintMs, yaw: OPT.yaw, pitch: OPT.pitch };
    }
  };
})();
