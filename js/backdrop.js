"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FOND D'ÉCRAN — DEUX SOURCES EXCLUSIVES, PILOTÉES PAR UNE SEULE ÉTAT
   « Défaut » : décor studio animé (mesh, halos, anneaux, poussière)
   composé avec la cascade d'eau vive du noyau, emblème de marque et
   véhicule sélectionné en trois-quarts avant.
   « Photo admin » : photo importée par l'administrateur, cadrée,
   filtrée, fondue et animée, avec les mêmes calques par-dessus.
   Les couches sont posées explicitement (top/left/width/height, jamais
   `inset`, z-index nommés pour chaque élément du noyau) afin que le
   fond reste visible dans une WebView d'APK ancienne comme dans un
   navigateur récent, et que boot, diagnostic, connexion, tiroir et
   notifications restent toujours au-dessus.
   Une seule boucle rAF pour ce module, ratio de pixels plafonné,
   calques pré-rendus et mis en cache par clé.
   ══════════════════════════════════════════════════════════════════════ */
var Backdrop = (function () {
  var OPT = {
    bgMode: "defaut",
    bgHue: 196, bgGlow: 0.85, bgRings: 0.5, bgDust: 0.7, bgVeil: 0.34,
    phFit: "cover", phScale: 1.06, phX: 0.5, phY: 0.46,
    phRot: 0, phFlip: false, phAlpha: 0.9, phBlur: 2, phBright: 0.95,
    phContrast: 1.1, phSat: 1.05, phHue: 0, phGray: 0, phSepia: 0,
    phBlend: "normal", phTint: "#0a2a3d", phTintAmt: 0.24, phDim: 0.3,
    phMotion: true, phSpeed: 0.5, phZoom: 0.1,
    yaw: 34, pitch: 13, dist: 8.2,
    paint: null, finish: "metal", wheel: 19, ride: 0,
    lightAngle: 128, light: 1.05, bloom: 0.85,
    carAlpha: 0.94, scale: 1, carY: 0.74,
    logoAlpha: 0.28, logoSize: 1, logoX: 0.76, logoY: 0.28, logoStyle: "chrome",
    refl: true, blur: 4, grain: 0.3, vignette: 0.5, veil: 0.42,
    ghost: false, guides: false, motion: true, quality: 1
  };
  var DEF = {};
  (function () { var k; for (k in OPT) if (Object.prototype.hasOwnProperty.call(OPT, k)) DEF[k] = OPT[k]; })();

  var CAR_KEYS = ["yaw", "pitch", "dist", "paint", "finish", "wheel", "ride", "lightAngle", "light", "bloom", "refl", "blur", "ghost", "guides"];
  var PH_KEYS = ["phBlur", "phBright", "phContrast", "phSat", "phHue", "phGray", "phSepia", "phTint", "phTintAmt"];
  var BG_KEYS = ["bgHue", "bgGlow", "bgVeil"];
  var OPT_STORE = "tk26.bg.opts";
  var IDB_KEY = "tk26.bgphoto";

  var cv = null, ctx = null, W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0;
  var running = false, ready = false, attached = false, hidden = false;
  var stage = null, sctx = null, SW = 0, SH = 0;
  var bgC = null, bgKey = "", vigC = null, vigKey = "";
  var sceneC = null, reflC = null, sceneKey = "";
  var logoC = null, logoKey = "", logoImg = null, logoImgKey = "";
  var grainC = null, dust = [], rings = [], geoCache = null, geoKey = "";
  var photoImg = null, photoC = null, photoKey = "", photoMeta = null, photoBusy = false, photoTried = false;
  var dragDepth = 0, stats = { quads: 0, wheels: 0, ms: 0, photoMs: 0 };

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
  function keyOf(list) { var a = [], i; for (i = 0; i < list.length; i++) a.push(OPT[list[i]]); return a.join("|"); }
  function rgb(h) {
    h = String(h || "#888888").replace("#", "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  }
  function hx(a) {
    var o = "#", i, n;
    for (i = 0; i < 3; i++) { n = Math.max(0, Math.min(255, Math.round(a[i]))).toString(16); o += n.length < 2 ? "0" + n : n; }
    return o;
  }
  function sh(c, k) {
    var a = rgb(c), o = [], i;
    for (i = 0; i < 3; i++) o.push(k >= 0 ? a[i] + (255 - a[i]) * k : a[i] * (1 + k));
    return hx(o);
  }
  function hsl(h, s, l, a) { return "hsla(" + Math.round(h) + "," + Math.round(s) + "%," + Math.round(l) + "%," + (a === undefined ? 1 : a) + ")"; }
  function rgba(c, al) { var v = rgb(c); return "rgba(" + v[0] + "," + v[1] + "," + v[2] + "," + al + ")"; }
  function mixc(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(a, al) { return "rgba(" + Math.round(a[0]) + "," + Math.round(a[1]) + "," + Math.round(a[2]) + "," + (al === undefined ? 1 : al) + ")"; }
  function toast(m, k) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var e = document.createElement("div");
    e.className = "toast" + (k ? " " + k : "");
    e.textContent = m;
    host.appendChild(e);
    setTimeout(function () { e.style.opacity = "0"; setTimeout(function () { e.remove(); }, 300); }, 4200);
  }
  function engine() { return (window.App && App.engines) ? App.engines()[0] : null; }
  function seaAlive() {
    var s = document.getElementById("sea");
    return !!(window.Sea && s && s.width > 0 && s.height > 0);
  }
  function photoActive() { return isAdmin() && OPT.bgMode === "photo" && !!photoImg; }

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
  var PAINT = { renault: "#E8B71C", dacia: "#6E7A58", peugeot: "#6E7377", citroen: "#EDEEEF", ds: "#14161A", opel: "#D9C21A",
    fiat: "#B0121B", "alfa-romeo": "#8E1B22", lancia: "#22405E", abarth: "#B0121B", volkswagen: "#1D4E8C", audi: "#B7BCC0",
    skoda: "#2E5C4A", seat: "#A31B26", cupra: "#7A5A38", bmw: "#1F4E9C", mini: "#AF1F24", mercedes: "#C2C6C9",
    porsche: "#C4121B", smart: "#DDB41A", volvo: "#2C4A6E", polestar: "#E9ECED", "land-rover": "#3B4A3A", jaguar: "#8E1B21",
    tesla: "#E9ECED", ford: "#1F5FA8", jeep: "#4A5A3A", chevrolet: "#A81B22", cadillac: "#131518", rivian: "#2C4436",
    lucid: "#EFF1F2", toyota: "#C4121B", lexus: "#EEEFF0", honda: "#EFF1F2", nissan: "#5E6469", mazda: "#A1121B",
    hyundai: "#1F5A9C", kia: "#A81B22", genesis: "#131518", suzuki: "#DDB41A", subaru: "#1F4E9C", mitsubishi: "#A81B22",
    byd: "#22405E", mg: "#A81B22", xiaomi: "#1F7A9C", nio: "#2A5A8C", xpeng: "#EFF1F2", zeekr: "#1F5A8C",
    leapmotor: "#2A5A8C", "lynk-co": "#22405E", omoda: "#1E3A5C", jaecoo: "#3B4A3A", chery: "#A81B22", gwm: "#A81B22",
    geely: "#1E3A5C", ssangyong: "#A81B22", isuzu: "#A81B22", aiways: "#2A5A8C", seres: "#1E3A5C", alpine: "#0F5AA8",
    acura: "#A81B22", infiniti: "#5E6469" };
  function accentOf(b) { return ACCENT[b] || "#31d0ff"; }
  function paintOf(e) { return OPT.paint || (e && PAINT[e.brand]) || "#6E7479"; }

  /* ── silhouette ── */
  var LOCAL = {
    city: { tail: "hatch", roof: 0.78, hood: 0.46, belt: 0.52, wsB: 0.22, wsT: 0.36, rEnd: 0.74, gEnd: 0.88, wa: 0.21, wr: 0.8, ride: 0.13, doors: 4, rails: 0 },
    hatch: { tail: "hatch", roof: 0.74, hood: 0.44, belt: 0.5, wsB: 0.26, wsT: 0.4, rEnd: 0.76, gEnd: 0.9, wa: 0.22, wr: 0.8, ride: 0.12, doors: 4, rails: 0 },
    sedan: { tail: "notch", roof: 0.74, hood: 0.44, belt: 0.5, wsB: 0.28, wsT: 0.42, rEnd: 0.64, gEnd: 0.76, wa: 0.22, wr: 0.8, ride: 0.12, doors: 4, rails: 0 },
    aero: { tail: "fast", roof: 0.72, hood: 0.42, belt: 0.49, wsB: 0.24, wsT: 0.4, rEnd: 0.62, gEnd: 0.88, wa: 0.21, wr: 0.81, ride: 0.11, doors: 4, rails: 0 },
    coupe: { tail: "fast", roof: 0.64, hood: 0.42, belt: 0.47, wsB: 0.32, wsT: 0.46, rEnd: 0.58, gEnd: 0.86, wa: 0.22, wr: 0.8, ride: 0.09, doors: 2, rails: 0 },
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

  /* ── état persistant ── */
  function saveOpts() {
    if (!window.Store) return;
    var o = {}, k;
    for (k in OPT) if (Object.prototype.hasOwnProperty.call(OPT, k) && (k.indexOf("ph") === 0 || k.indexOf("bg") === 0)) o[k] = OPT[k];
    if (!isAdmin()) o.bgMode = "defaut";
    Store.write(OPT_STORE, o);
  }
  function restoreOpts() {
    if (!window.Store) return;
    var o = Store.read(OPT_STORE, null), k;
    if (o && typeof o === "object") for (k in o) if (Object.prototype.hasOwnProperty.call(OPT, k)) OPT[k] = o[k];
    if (!isAdmin()) OPT.bgMode = "defaut";
    if (OPT.bgMode === "photo" && !photoImg) OPT.bgMode = "defaut";
  }
  function persist(url, meta) {
    if (!isAdmin() || !url) return Promise.resolve(false);
    if (window.IDB && IDB.put) {
      return IDB.put("kv", { k: IDB_KEY, v: { url: url, meta: meta } })
        .then(function () { return true; })
        .catch(function () { return !!(window.Store && Store.write(IDB_KEY, { url: url, meta: meta })); });
    }
    return Promise.resolve(!!(window.Store && Store.write(IDB_KEY, { url: url, meta: meta })));
  }
  function applyRecord(rec) {
    if (!rec || !rec.url) return;
    var im = new Image();
    im.onload = function () {
      photoImg = im;
      photoMeta = rec.meta || { name: "photo", w: im.naturalWidth, h: im.naturalHeight, at: Date.now() };
      photoKey = "";
      if (isAdmin()) OPT.bgMode = "photo";
      render();
    };
    im.onerror = function () { photoImg = null; if (OPT.bgMode === "photo") OPT.bgMode = "defaut"; render(); };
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
    photoImg = null; photoC = null; photoMeta = null; photoKey = "";
    OPT.bgMode = "defaut";
    try { if (window.IDB && IDB.del) IDB.del("kv", IDB_KEY); } catch (e) { }
    try { if (window.Store) Store.del(IDB_KEY); } catch (e2) { }
    saveOpts(); render();
    toast("🗑 Photo retirée — fond par défaut rétabli", "ok");
  }
  function acceptFile(file) {
    if (!isAdmin()) { toast("🔒 Seuls l'administrateur peut charger une photo de fond", "bad"); return; }
    if (!file) { toast("Aucun fichier reçu", "warn"); return; }
    if (!/^image\//.test(file.type || "")) { toast("Fichier non image : " + (file.name || file.type || "inconnu"), "bad"); return; }
    if (file.size > 24 * 1024 * 1024) { toast("Image trop lourde : 24 Mo maximum", "bad"); return; }
    photoBusy = true; render();
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      var s = Math.min(1, 1920 / Math.max(iw, ih));
      var c = document.createElement("canvas");
      c.width = Math.max(2, Math.round(iw * s));
      c.height = Math.max(2, Math.round(ih * s));
      var cc = c.getContext("2d");
      cc.fillStyle = "#04121f"; cc.fillRect(0, 0, c.width, c.height);
      cc.drawImage(im, 0, 0, c.width, c.height);
      var out = null;
      try { out = c.toDataURL("image/jpeg", 0.82); } catch (e) { out = null; }
      var meta = { name: file.name || "photo", w: c.width, h: c.height, at: Date.now() };
      var fin = new Image();
      fin.onload = function () {
        photoImg = fin; photoMeta = meta; photoKey = ""; photoBusy = false;
        OPT.bgMode = "photo";
        if (out) URL.revokeObjectURL(url);
        persist(out, meta).then(function (ok) {
          saveOpts(); render();
          toast(out ? (ok ? "🖼 Photo appliquée au fond d'écran et enregistrée" : "🖼 Photo appliquée (mémoire seule, stockage saturé)")
            : "🖼 Photo appliquée (conversion indisponible)", ok && out ? "ok" : "warn");
        });
      };
      fin.onerror = function () {
        photoImg = im; photoMeta = meta; photoKey = ""; photoBusy = false; OPT.bgMode = "photo";
        saveOpts(); render(); toast("🖼 Photo appliquée en aperçu direct", "warn");
      };
      fin.src = out || url;
    };
    im.onerror = function () { URL.revokeObjectURL(url); photoBusy = false; render(); toast("Format d'image non supporté", "bad"); };
    im.src = url;
  }
  function buildPhoto() {
    if (!photoImg) { photoC = null; return; }
    var key = (photoMeta ? photoMeta.at : 0) + "|" + keyOf(PH_KEYS) + "|" + photoImg.width;
    if (photoC && photoKey === key) return;
    photoKey = key;
    var t0 = now();
    var iw = photoImg.naturalWidth || photoImg.width, ih = photoImg.naturalHeight || photoImg.height;
    var pad = Math.ceil(OPT.phBlur * 3) + 4;
    photoC = document.createElement("canvas");
    photoC.width = Math.max(2, iw + pad * 2);
    photoC.height = Math.max(2, ih + pad * 2);
    var c = photoC.getContext("2d");
    try {
      c.filter = "blur(" + OPT.phBlur.toFixed(1) + "px) brightness(" + OPT.phBright.toFixed(2) + ") contrast(" +
        OPT.phContrast.toFixed(2) + ") saturate(" + OPT.phSat.toFixed(2) + ") hue-rotate(" + Math.round(OPT.phHue) +
        "deg) grayscale(" + OPT.phGray.toFixed(2) + ") sepia(" + OPT.phSepia.toFixed(2) + ")";
    } catch (e) { }
    c.drawImage(photoImg, pad, pad, iw, ih);
    try { c.filter = "none"; } catch (e2) { }
    if (OPT.phTintAmt > 0) {
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = rgba(OPT.phTint, clamp(OPT.phTintAmt, 0, 1));
      c.fillRect(0, 0, photoC.width, photoC.height);
      c.globalCompositeOperation = "source-over";
    }
    stats.photoMs = Math.round(now() - t0);
  }
  function drawPhoto(c, w, h) {
    if (!photoActive()) return;
    buildPhoto();
    if (!photoC) return;
    var ken = 1, dx = 0, dy = 0, ph;
    if (OPT.phMotion && OPT.motion) {
      ph = t * OPT.phSpeed * 0.11;
      ken = 1 + OPT.phZoom * (0.5 + 0.5 * Math.sin(ph));
      dx = Math.sin(ph * 0.7) * w * 0.1 * OPT.phZoom;
      dy = Math.cos(ph * 0.53) * h * 0.08 * OPT.phZoom;
    }
    var iw = photoC.width, ih = photoC.height, s, dw, dh;
    c.save();
    c.globalAlpha = clamp(OPT.phAlpha, 0, 1);
    try { c.globalCompositeOperation = OPT.phBlend === "normal" ? "source-over" : OPT.phBlend; } catch (e) { }
    if (OPT.phFit === "tile") {
      var tw = Math.max(48, Math.round(Math.min(iw, 640) * OPT.phScale * ken));
      var th = Math.max(48, Math.round(tw * ih / iw));
      var tc = document.createElement("canvas");
      tc.width = tw; tc.height = th;
      tc.getContext("2d").drawImage(photoC, 0, 0, tw, th);
      c.translate((OPT.phX - 0.5) * w + dx, (OPT.phY - 0.5) * h + dy);
      if (OPT.phFlip) c.scale(-1, 1);
      c.rotate(OPT.phRot * Math.PI / 180);
      c.fillStyle = c.createPattern(tc, "repeat");
      c.fillRect(-w * 1.6, -h * 1.6, w * 3.2, h * 3.2);
    } else {
      if (OPT.phFit === "stretch") { dw = w; dh = h; }
      else {
        s = OPT.phFit === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
        dw = iw * s; dh = ih * s;
      }
      dw *= OPT.phScale * ken; dh *= OPT.phScale * ken;
      c.translate(w * OPT.phX + dx, h * OPT.phY + dy);
      c.rotate(OPT.phRot * Math.PI / 180);
      c.scale(OPT.phFlip ? -1 : 1, 1);
      c.drawImage(photoC, -dw / 2, -dh / 2, dw, dh);
    }
    c.restore();
    if (OPT.phDim > 0) {
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(3,12,20," + (OPT.phDim * 0.8).toFixed(3) + ")");
      g.addColorStop(0.55, "rgba(3,12,20," + (OPT.phDim * 0.5).toFixed(3) + ")");
      g.addColorStop(1, "rgba(2,8,14," + Math.min(1, OPT.phDim * 1.05).toFixed(3) + ")");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
  }
  function preset(name) {
    if (!isAdmin()) { toast("🔒 Réglages photo réservés à l'administrateur", "bad"); return; }
    var all = {
      studio: { phFit: "cover", phScale: 1.06, phBlur: 2, phBright: 0.95, phContrast: 1.1, phSat: 1.05, phHue: 0, phGray: 0, phSepia: 0, phBlend: "normal", phTint: "#0a2a3d", phTintAmt: 0.24, phDim: 0.3, phAlpha: 0.9 },
      nuit: { phFit: "cover", phScale: 1.12, phBlur: 5, phBright: 0.6, phContrast: 1.25, phSat: 0.85, phHue: 205, phGray: 0, phSepia: 0, phBlend: "normal", phTint: "#061a28", phTintAmt: 0.46, phDim: 0.5, phAlpha: 0.92 },
      atelier: { phFit: "cover", phScale: 1.08, phBlur: 3, phBright: 0.88, phContrast: 1.3, phSat: 0.7, phHue: 170, phGray: 0.2, phSepia: 0, phBlend: "normal", phTint: "#0d2c3d", phTintAmt: 0.32, phDim: 0.38, phAlpha: 0.9 },
      route: { phFit: "cover", phScale: 1.18, phBlur: 7, phBright: 1.02, phContrast: 1.06, phSat: 1.2, phHue: 0, phGray: 0, phSepia: 0.12, phBlend: "normal", phTint: "#12405e", phTintAmt: 0.16, phDim: 0.24, phAlpha: 0.96 },
      vitrine: { phFit: "contain", phScale: 1, phBlur: 0, phBright: 1, phContrast: 1, phSat: 1, phHue: 0, phGray: 0, phSepia: 0, phBlend: "normal", phTint: "#0a2a3d", phTintAmt: 0, phDim: 0.54, phAlpha: 1 },
      empreinte: { phFit: "cover", phScale: 1.3, phBlur: 1, phBright: 0.8, phContrast: 1.4, phSat: 0, phHue: 0, phGray: 1, phSepia: 0, phBlend: "luminosity", phTint: "#31d0ff", phTintAmt: 0.2, phDim: 0.44, phAlpha: 0.72 }
    };
    var p = all[name], k;
    if (!p) return;
    for (k in p) if (Object.prototype.hasOwnProperty.call(p, k)) OPT[k] = p[k];
    if (photoImg) OPT.bgMode = "photo";
    photoKey = ""; saveOpts(); render();
    toast("🎞 Préréglage « " + name + " » appliqué", "ok");
  }

  /* ── 3D ── */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function camera(cx, cy, f) {
    var yaw = OPT.yaw * Math.PI / 180, pitch = OPT.pitch * Math.PI / 180;
    var tg = [0, 0.78, 0], d = OPT.dist;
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
    var P = profileOf(e), key = e.key + "|" + OPT.wheel + "|" + OPT.ride;
    if (geoCache && geoKey === key) return geoCache;
    geoKey = key;
    var L = P.key === "city" ? 1.95 : P.key === "van" ? 2.62 : P.key === "pickup" ? 2.72 : P.key === "suvBig" ? 2.48 : 2.32;
    var hw = P.key === "city" ? 0.8 : P.key === "van" ? 0.94 : P.key === "pickup" ? 0.96 : 0.92;
    var roofY = 1.06 + (P.roof - 0.6) * 1.75;
    var beltY = roofY * clamp(P.belt / P.roof, 0.55, 0.78);
    var hoodY = roofY * clamp(P.hood / P.roof, 0.42, 0.72);
    var ride = 0.2 + (P.ride - 0.12) * 1.1 + OPT.ride / 1000;
    var wr = 0.315 + (OPT.wheel - 17) * 0.013, tw = hw * 0.755;
    function X(u) { return L * (1 - 2 * u); }
    var raw = [
      { u: 0.005, w: hw * 0.88, b: ride + 0.06, s: hoodY * 0.8, t: hoodY * 0.88, tw: hw * 0.8 },
      { u: 0.045, w: hw * 0.97, b: ride + 0.01, s: hoodY * 0.92, t: hoodY * 0.99, tw: hw * 0.88 },
      { u: 0.115, w: hw, b: ride, s: hoodY * 0.98, t: hoodY * 1.03, tw: hw * 0.9 },
      { u: 0.235, w: hw, b: ride, s: hoodY * 1.02, t: hoodY * 1.07, tw: hw * 0.9 },
      { u: P.wsB, w: hw, b: ride, s: beltY * 0.97, t: hoodY * 1.1, tw: hw * 0.88 },
      { u: (P.wsB + P.wsT) / 2, w: hw, b: ride, s: beltY, t: (hoodY * 1.1 + roofY) / 2, tw: tw * 1.02 },
      { u: P.wsT, w: hw, b: ride, s: beltY, t: roofY * 0.985, tw: tw },
      { u: (P.wsT + P.rEnd) / 2, w: hw * 0.995, b: ride, s: beltY, t: roofY, tw: tw },
      { u: P.rEnd, w: hw * 0.98, b: ride + 0.01, s: beltY * 0.99, t: roofY * 0.975, tw: tw * 1.01 },
      { u: (P.rEnd + P.gEnd) / 2, w: hw * 0.96, b: ride + 0.02, s: beltY * 0.96, t: P.tail === "box" ? roofY * 0.94 : P.tail === "notch" ? beltY * 1.1 : roofY * 0.8, tw: tw * 1.04 },
      { u: 0.965, w: hw * 0.92, b: ride + 0.05, s: beltY * 0.92, t: P.tail === "box" ? roofY * 0.86 : beltY * 1.06, tw: hw * 0.84 },
      { u: 0.999, w: hw * 0.84, b: ride + 0.1, s: beltY * 0.86, t: P.tail === "box" ? roofY * 0.8 : beltY * 0.98, tw: hw * 0.76 }
    ];
    if (P.tail === "bed") {
      raw[9].t = beltY * 1.02; raw[10].t = beltY * 1.02; raw[11].t = beltY;
      raw[9].tw = hw * 0.9; raw[10].tw = hw * 0.88; raw[11].tw = hw * 0.82;
    }
    var st = [], i, j, r, pts;
    for (i = 0; i < raw.length; i++) {
      r = ringOf(raw[i]); pts = [];
      for (j = 0; j < r.length; j++) pts.push([X(raw[i].u), r[j][0], r[j][1]]);
      st.push({ x: X(raw[i].u), pts: pts });
    }
    geoCache = { P: P, L: L, hw: hw, roofY: roofY, beltY: beltY, hoodY: hoodY, ride: ride, st: st,
      wheels: [{ x: L * (1 - 2 * P.wa), z: hw * 0.94, r: wr }, { x: L * (1 - 2 * P.wa), z: -hw * 0.94, r: wr },
        { x: L * (1 - 2 * P.wr), z: hw * 0.94, r: wr }, { x: L * (1 - 2 * P.wr), z: -hw * 0.94, r: wr }],
      lamp: { x: X(0.075), y: hoodY * 0.96, z: hw * 0.7 },
      grille: { x: X(0.035), y0: ride + 0.1, y1: hoodY * 0.86, z: hw * 0.62 },
      mirror: { x: X(P.wsB + 0.03), y: beltY + 0.06, z: hw * 1.06 } };
    return geoCache;
  }
  function matFor(i, k, P) {
    var side = (k === 4 || k === 5 || k === 9 || k === 10), top = (k === 6 || k === 7 || k === 8);
    if (i >= 4 && i <= 5 && (top || side)) return "glass";
    if (i >= 6 && i <= 8 && side) return "glass";
    if (i === 9 && (top || side) && P.tail !== "bed") return "glass";
    if (k === 15 || k === 0) return "under";
    if (k === 1 || k === 14) return "sill";
    return "paint";
  }
  function shade(n, view, base, mat) {
    var la = OPT.lightAngle * Math.PI / 180;
    var key = nrm([Math.cos(la), 0.72, Math.sin(la)]);
    var fill = nrm([-Math.cos(la) * 0.8, 0.35, -Math.sin(la) * 0.8]);
    var lam = Math.max(0, dot(n, key)), fil = Math.max(0, dot(n, fill)) * 0.3;
    var sky = clamp(n[1] * 0.5 + 0.5, 0, 1);
    var fres = Math.pow(1 - Math.max(0, dot(n, view)), 3);
    var hv = nrm([key[0] + view[0], key[1] + view[1], key[2] + view[2]]);
    var shin = OPT.finish === "mat" ? 8 : OPT.finish === "pearl" ? 60 : 34;
    var spec = Math.pow(Math.max(0, dot(n, hv)), shin) * (OPT.finish === "mat" ? 0.16 : OPT.finish === "pearl" ? 0.95 : 0.72);
    var c, lit;
    if (mat === "glass") {
      c = mixc([14, 22, 28], [150, 205, 235], clamp(sky * 0.55 + fres * 0.5, 0, 0.85));
      return css(mixc(c, [255, 255, 255], spec * 0.9), 0.9);
    }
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
    var items = [], P = geo.P, base = rgb(paintOf(e)), i, k, k2;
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
        var mat = matFor(i, k, P);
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
    if (!e.ev) for (i = 0; i < 5; i++) {
      yy = G.y0 + (G.y1 - G.y0) * (0.14 + i * 0.17);
      quad([gx + 0.01, yy, -G.z * 0.92], [gx + 0.01, yy + 0.035, -G.z * 0.92], [gx + 0.01, yy + 0.035, G.z * 0.92], [gx + 0.01, yy, G.z * 0.92], "#2b343a", null);
    }
    quad([gx, G.y0 - 0.14, -G.z * 1.05], [gx, G.y0 - 0.02, -G.z * 1.05], [gx, G.y0 - 0.02, -G.z * 0.55], [gx, G.y0 - 0.14, -G.z * 0.55], "#0d1317", null);
    quad([gx, G.y0 - 0.14, G.z * 0.55], [gx, G.y0 - 0.02, G.z * 0.55], [gx, G.y0 - 0.02, G.z * 1.05], [gx, G.y0 - 0.14, G.z * 1.05], "#0d1317", null);
    var LB = geo.lamp, lh = 0.085;
    [-1, 1].forEach(function (sg) {
      quad([LB.x + 0.03, LB.y - lh, sg * LB.z * 0.42], [LB.x + 0.03, LB.y + lh * 0.2, sg * LB.z * 0.42],
        [LB.x + 0.03, LB.y + lh * 0.2, sg * LB.z * 1.02], [LB.x + 0.03, LB.y - lh, sg * LB.z * 1.02], "#0f171c", "rgba(180,215,240,.35)");
      quad([LB.x + 0.04, LB.y - lh * 0.55, sg * LB.z * 0.46], [LB.x + 0.04, LB.y - lh * 0.05, sg * LB.z * 0.46],
        [LB.x + 0.04, LB.y - lh * 0.05, sg * LB.z * 0.99], [LB.x + 0.04, LB.y - lh * 0.55, sg * LB.z * 0.99], e.ev ? "#9fe9ff" : "#e8f6ff", null, 1);
      if (e.brand === "peugeot") for (i = 0; i < 3; i++) {
        var zz = sg * LB.z * (0.55 + i * 0.15);
        quad([LB.x + 0.045, LB.y - lh * 1.5, zz], [LB.x + 0.045, LB.y - lh * 0.1, zz],
          [LB.x + 0.045, LB.y - lh * 0.1, zz + sg * 0.05], [LB.x + 0.045, LB.y - lh * 1.5, zz + sg * 0.05], "#dff2ff", null, 1);
      }
    });
    quad([LB.x + 0.035, LB.y + lh * 0.35, -LB.z * 0.86], [LB.x + 0.035, LB.y + lh * 0.62, -LB.z * 0.86],
      [LB.x + 0.035, LB.y + lh * 0.62, LB.z * 0.86], [LB.x + 0.035, LB.y + lh * 0.35, LB.z * 0.86], e.ev ? "#7fdcff" : "#cfe9ff", null, 1);
    var M = geo.mirror;
    [-1, 1].forEach(function (sg) {
      quad([M.x, M.y, sg * M.z * 0.86], [M.x + 0.16, M.y + 0.05, sg * M.z], [M.x + 0.16, M.y - 0.06, sg * M.z], [M.x, M.y - 0.05, sg * M.z * 0.86], sh(paintOf(e), -0.24), null);
    });
    if (P.rails) [-1, 1].forEach(function (sg) {
      var a = geo.st[6].pts[sg > 0 ? 9 : 6], b = geo.st[8].pts[sg > 0 ? 9 : 6];
      quad([a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]], [b[0], b[1] + 0.01, b[2]], [a[0], a[1] + 0.01, a[2]], "#39434a", null);
    });
    if (!e.ev) [-1, 1].forEach(function (sg) {
      var tx = -geo.L * 0.97;
      quad([tx, geo.ride + 0.02, sg * geo.hw * 0.55], [tx, geo.ride + 0.09, sg * geo.hw * 0.55],
        [tx, geo.ride + 0.09, sg * geo.hw * 0.72], [tx, geo.ride + 0.02, sg * geo.hw * 0.72], "#98a2a9", null);
    });
    var tlx = -geo.L * 0.985, tly = geo.beltY * 0.92;
    quad([tlx, tly - 0.09, -geo.hw * 0.86], [tlx, tly + 0.04, -geo.hw * 0.86],
      [tlx, tly + 0.04, geo.hw * 0.86], [tlx, tly - 0.09, geo.hw * 0.86], "#ff3b47", null, 1);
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
    if (OPT.bloom > 0 && !o.ghost) {
      [cam.project([geo.lamp.x + 0.1, geo.lamp.y, geo.hw * 0.8]), cam.project([geo.lamp.x + 0.1, geo.lamp.y, -geo.hw * 0.8])].forEach(function (p) {
        if (!p) return;
        var r = Math.max(18, cam.f * 0.55 / p.d) * OPT.bloom;
        var g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, e.ev ? "rgba(159,233,255,.55)" : "rgba(232,246,255,.55)");
        g.addColorStop(1, "rgba(232,246,255,0)");
        c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = g;
        c.beginPath(); c.arc(p.x, p.y, r, 0, 6.2832); c.fill(); c.restore();
      });
    }
  }
  function buildScene(e) {
    var key = e.key + "|" + keyOf(CAR_KEYS);
    if (sceneC && sceneKey === key) return;
    sceneKey = key;
    var t0 = now(), A = 1600, B = 900, i, a, p;
    sceneC = document.createElement("canvas"); sceneC.width = A; sceneC.height = B;
    var c = sceneC.getContext("2d"), geo = buildGeo(e), cam = camera(A * 0.5, B * 0.6, A * 0.78);
    var sp = [];
    for (i = 0; i < 40; i++) {
      a = i / 40 * Math.PI * 2;
      p = cam.project([Math.cos(a) * geo.L * 1.02, 0.01, Math.sin(a) * geo.hw * 1.22]);
      if (p) sp.push(p);
    }
    if (sp.length > 6) {
      c.save(); try { c.filter = "blur(26px)"; } catch (e1) { }
      c.fillStyle = "rgba(0,0,0,.62)";
      c.beginPath(); c.moveTo(sp[0].x, sp[0].y);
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
      rc.fillStyle = f; rc.fillRect(0, 0, A, B);
      rc.globalCompositeOperation = "source-over";
    } else reflC = null;
    stats.ms = Math.round(now() - t0);
  }
  function nativeLogo(c, brand, S, accent) {
    var m = S / 2, R = S * 0.42, i, a, oy;
    var ch = c.createLinearGradient(0, m - R, 0, m + R);
    ch.addColorStop(0, "#f6fafc"); ch.addColorStop(0.42, "#b9c4cf");
    ch.addColorStop(0.56, "#78838b"); ch.addColorStop(1, "#e4ebef");
    c.save(); c.translate(m, m);
    c.strokeStyle = ch; c.fillStyle = ch; c.lineJoin = "round"; c.lineCap = "round";
    if (brand === "audi") { c.lineWidth = S * 0.035; for (i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * S * 0.19, 0, S * 0.155, 0, 6.2832); c.stroke(); } }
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
    } else if (brand === "volkswagen") {
      c.lineWidth = S * 0.035; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); c.lineWidth = S * 0.05;
      c.beginPath(); c.moveTo(-R * 0.42, -R * 0.52); c.lineTo(0, -R * 0.04); c.lineTo(R * 0.42, -R * 0.52); c.stroke();
      c.beginPath(); c.moveTo(-R * 0.58, R * 0.06); c.lineTo(-R * 0.26, R * 0.58); c.lineTo(0, R * 0.12); c.lineTo(R * 0.26, R * 0.58); c.lineTo(R * 0.58, R * 0.06); c.stroke();
    } else if (brand === "renault" || brand === "dacia") {
      c.lineWidth = S * 0.045; c.beginPath(); c.moveTo(0, -R); c.lineTo(R * 0.7, 0); c.lineTo(0, R); c.lineTo(-R * 0.7, 0); c.closePath(); c.stroke();
      c.lineWidth = S * 0.022; c.beginPath(); c.moveTo(0, -R * 0.62); c.lineTo(R * 0.42, 0); c.lineTo(0, R * 0.62); c.lineTo(-R * 0.42, 0); c.closePath(); c.stroke();
    } else if (brand === "toyota") {
      c.lineWidth = S * 0.038;
      c.beginPath(); c.ellipse(0, 0, R, R * 0.66, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, -R * 0.18, R * 0.34, R * 0.5, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, R * 0.16, R * 0.62, R * 0.28, 0, 0, 6.2832); c.stroke();
    } else if (brand === "tesla") {
      c.beginPath(); c.moveTo(-R * 0.78, -R * 0.48); c.quadraticCurveTo(0, -R * 0.86, R * 0.78, -R * 0.48);
      c.lineTo(R * 0.6, -R * 0.22); c.quadraticCurveTo(0, -R * 0.52, -R * 0.6, -R * 0.22); c.closePath(); c.fill();
      c.fillRect(-R * 0.16, -R * 0.34, R * 0.32, R * 1.16);
    } else if (brand === "peugeot") {
      c.lineWidth = S * 0.032;
      c.beginPath(); c.moveTo(0, -R); c.lineTo(R * 0.78, -R * 0.52); c.lineTo(R * 0.66, R * 0.4);
      c.quadraticCurveTo(0, R * 1.02, -R * 0.66, R * 0.4); c.lineTo(-R * 0.78, -R * 0.52); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(-R * 0.22, R * 0.4); c.lineTo(-R * 0.1, -R * 0.34); c.lineTo(R * 0.1, -R * 0.34);
      c.lineTo(R * 0.22, R * 0.4); c.lineTo(0, R * 0.62); c.closePath(); c.fill();
    } else if (brand === "citroen") {
      c.lineWidth = S * 0.055;
      for (i = 0; i < 2; i++) { oy = -R * 0.28 + i * R * 0.6; c.beginPath(); c.moveTo(-R * 0.74, oy + R * 0.3); c.lineTo(0, oy - R * 0.22); c.lineTo(R * 0.74, oy + R * 0.3); c.stroke(); }
    } else {
      c.lineWidth = S * 0.032; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
      var nm = brand;
      if (window.DATA && DATA.BRANDS) { var b = DATA.BRANDS.find(function (x) { return x.id === brand; }); if (b) nm = b.name; }
      var w = String(nm || "?").split(/[\s-]+/).filter(Boolean);
      var txt = w.length > 1 ? (w[0].charAt(0) + w[1].charAt(0)).toUpperCase() : String(w[0] || "?").slice(0, 2).toUpperCase();
      c.font = "800 " + (S * 0.3) + "px Arial,Helvetica,sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 0, S * 0.015);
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
    if (OPT.logoStyle === "neon") {
      c.shadowColor = accent; c.shadowBlur = 46; nativeLogo(c, e.brand, S, accent);
      c.shadowBlur = 22; nativeLogo(c, e.brand, S, accent); c.shadowBlur = 0;
    } else if (OPT.logoStyle === "wire") nativeLogo(c, e.brand, S, accent);
    else {
      c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
      nativeLogo(c, e.brand, S, accent); c.shadowBlur = 0; c.shadowOffsetY = 0;
      var g = c.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, "rgba(255,255,255,.3)"); g.addColorStop(0.45, "rgba(255,255,255,0)");
      g.addColorStop(0.55, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, 0, S, S);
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

  /* ── décor par défaut ── */
  function buildBg() {
    var solid = !seaAlive();
    var key = W + "x" + H + "|" + keyOf(BG_KEYS) + "|" + OPT.light.toFixed(2) + "|" + (solid ? 1 : 0) + "|" + OPT.bgMode;
    if (bgC && bgKey === key) return;
    bgKey = key;
    bgC = document.createElement("canvas");
    bgC.width = Math.max(1, Math.round(W * dpr)); bgC.height = Math.max(1, Math.round(H * dpr));
    var c = bgC.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var hu = OPT.bgHue;
    if (solid) {
      var g = c.createLinearGradient(0, 0, W * 0.35, H);
      g.addColorStop(0, hsl(hu + 12, 62, 9));
      g.addColorStop(0.34, hsl(hu + 4, 58, 14));
      g.addColorStop(0.66, hsl(hu - 8, 54, 10));
      g.addColorStop(1, hsl(hu - 18, 60, 5));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    var mesh = [[W * 0.16, H * 0.14, hu + 16, 0.55], [W * 0.86, H * 0.22, hu - 26, 0.5],
      [W * 0.6, H * 0.92, hu + 40, 0.44], [W * 0.04, H * 0.8, hu - 48, 0.4]];
    mesh.forEach(function (m) {
      var rg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], Math.max(W, H) * m[3]);
      rg.addColorStop(0, hsl(m[2], 82, 52, (solid ? 0.4 : 0.22) * OPT.bgGlow * OPT.light));
      rg.addColorStop(0.55, hsl(m[2], 78, 40, (solid ? 0.14 : 0.07) * OPT.bgGlow));
      rg.addColorStop(1, hsl(m[2], 70, 30, 0));
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    });
    var veil = OPT.bgMode === "photo" ? OPT.bgVeil * 0.5 : OPT.bgVeil;
    if (veil > 0) {
      var vg = c.createLinearGradient(0, 0, 0, H);
      vg.addColorStop(0, "rgba(4,16,26," + (veil * 0.55).toFixed(3) + ")");
      vg.addColorStop(0.5, "rgba(3,12,20," + (veil * 0.3).toFixed(3) + ")");
      vg.addColorStop(1, "rgba(2,8,14," + (veil * 0.8).toFixed(3) + ")");
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
    }
  }
  function drawRings(c, w, h) {
    if (OPT.bgRings <= 0 || OPT.bgMode === "photo") return;
    var cx = w * 0.5, cy = h * 0.62, n = 5, i;
    c.save();
    c.lineWidth = 1.2;
    for (i = 0; i < n; i++) {
      var f = (i / n + (OPT.motion ? (t * 0.035) % 1 : 0)) % 1;
      var r = Math.min(w, h) * (0.18 + f * 0.85);
      c.strokeStyle = hsl(OPT.bgHue + 20 + i * 12, 88, 66, (1 - f) * 0.16 * OPT.bgRings);
      c.beginPath();
      c.ellipse(cx, cy, r, r * 0.34, 0, 0, 6.2832);
      c.stroke();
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
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(1,5,10," + clamp(OPT.vignette, 0, 0.95).toFixed(2) + ")");
      vc.fillStyle = v; vc.fillRect(0, 0, w, h);
    }
    c.drawImage(vigC, 0, 0, w, h);
  }
  function buildGrain() {
    if (grainC) return;
    var S = 128, i;
    grainC = document.createElement("canvas"); grainC.width = S; grainC.height = S;
    var c = grainC.getContext("2d"), img = c.createImageData(S, S), d = img.data, v;
    for (i = 0; i < d.length; i += 4) { v = 120 + Math.random() * 135; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 26 + Math.random() * 40; }
    c.putImageData(img, 0, 0);
  }
  function seedDust() {
    var i; dust = [];
    for (i = 0; i < 52; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: 0.7 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 9, vy: -(4 + Math.random() * 18), a: 0.06 + Math.random() * 0.24,
      ph: Math.random() * 6.283, hu: OPT.bgHue + (Math.random() * 120 - 60) });
  }
  function compose(c, w, h, bob) {
    var e = engine();
    if (bgC) c.drawImage(bgC, 0, 0, w, h);
    drawPhoto(c, w, h);
    drawRings(c, w, h);
    if (!e) return;
    buildLogo(e); buildScene(e);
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
    if (logoImg && OPT.logoStyle !== "wire") c.drawImage(logoImg, -ls / 2, -ls / 2, ls, ls);
    else if (logoC) c.drawImage(logoC, -ls / 2, -ls / 2, ls, ls);
    try { c.filter = "none"; } catch (e2) { }
    c.restore();
    var cw = Math.min(w * 1.06, 1600) * OPT.scale, ch = cw * (900 / 1600);
    var x0 = w * 0.5 - cw / 2, y0 = h * OPT.carY - ch * 0.6 + bob;
    if (reflC) { c.save(); c.globalAlpha = clamp(OPT.carAlpha * 0.6, 0, 1); c.drawImage(reflC, x0, y0, cw, ch); c.restore(); }
    if (sceneC) { c.save(); c.globalAlpha = clamp(OPT.carAlpha, 0, 1); c.drawImage(sceneC, x0, y0, cw, ch); c.restore(); }
    var lg = c.createLinearGradient(0, y0 + ch * 0.6, 0, y0 + ch * 0.78);
    lg.addColorStop(0, rgba(accent, 0.14 * OPT.carAlpha)); lg.addColorStop(1, rgba(accent, 0));
    c.fillStyle = lg; c.fillRect(x0 + cw * 0.12, y0 + ch * 0.6, cw * 0.76, ch * 0.18);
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
    var amt = OPT.bgMode === "photo" ? OPT.bgDust * 0.5 : OPT.bgDust;
    for (i = 0; i < dust.length; i++) {
      p = dust[i];
      if (amt <= 0) break;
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
      if (cw2 > 0 && (SW !== cw2 || SH !== ch2)) {
        SW = cw2; SH = ch2;
        stage.width = Math.round(SW * dpr); stage.height = Math.round(SH * dpr);
        stage.style.height = SH + "px"; vigKey = "";
      }
      if (SW > 0) {
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sctx.fillStyle = "#04121f"; sctx.fillRect(0, 0, SW, SH);
        var sea = document.getElementById("sea");
        if (sea && sea.width > 0 && OPT.bgMode !== "photo") { try { sctx.drawImage(sea, 0, 0, SW, SH); } catch (e3) { } }
        compose(sctx, SW, SH, 0);
        drawVignette(sctx, SW, SH);
        if (OPT.guides) {
          sctx.strokeStyle = "rgba(49,208,255,.18)"; sctx.lineWidth = 1;
          for (gx = 0; gx < SW; gx += 40) { sctx.beginPath(); sctx.moveTo(gx, 0); sctx.lineTo(gx, SH); sctx.stroke(); }
          for (gy = 0; gy < SH; gy += 40) { sctx.beginPath(); sctx.moveTo(0, gy); sctx.lineTo(SW, gy); sctx.stroke(); }
        }
        sctx.fillStyle = "rgba(4,14,22,.7)"; sctx.fillRect(0, SH - 26, SW, 26);
        sctx.fillStyle = "#a9cfe2"; sctx.font = "11px Arial,Helvetica,sans-serif"; sctx.textAlign = "left";
        sctx.fillText((OPT.bgMode === "photo" ? "photo admin" : "décor défaut") + " · lacet " + Math.round(OPT.yaw) + "° · " + OPT.dist.toFixed(1) + " m · " + stats.quads + " faces", 10, SH - 9);
        sctx.textAlign = "right";
        sctx.fillText("glisser : orbiter · molette : zoom", SW - 10, SH - 9);
        sctx.textAlign = "left";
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
      "#app .card{background:rgba(8,26,38," + a + ")!important;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}" +
      "#app .card.hero{background:linear-gradient(135deg,rgba(10,36,52," + a + "),rgba(6,22,34," + a + "))!important}" +
      "#app .fiche{background:rgba(8,26,38," + a + ")!important}" +
      "#bd-panel .scroll::-webkit-scrollbar{width:10px;height:10px}" +
      "#bd-panel .scroll::-webkit-scrollbar-track{background:#07202c;border-radius:8px}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb{background:linear-gradient(#31d0ff,#12e3b2);border-radius:8px;border:2px solid #07202c}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#9dff3d,#31d0ff)}" +
      "#bd-panel .scroll{scrollbar-color:#31d0ff #07202c;scrollbar-width:thin}" +
      "#bd-stage{display:block;width:100%;border-radius:12px;border:1px solid #1d5573;cursor:grab;touch-action:none}" +
      "#bd-stage.drag{cursor:grabbing}" +
      "#bd-src{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.6rem}" +
      "#bd-src button{flex:1;min-width:150px}" +
      "#bd-case{display:flex;gap:.8rem;flex-wrap:wrap;align-items:flex-start;border:2px dashed #2a6f92;border-radius:16px;padding:.85rem;margin-top:.7rem;background:linear-gradient(135deg,rgba(10,36,52,.62),rgba(6,22,34,.62));transition:border-color .18s,background .18s,box-shadow .18s}" +
      "#bd-case.over{border-color:#9dff3d;background:linear-gradient(135deg,rgba(18,227,178,.18),rgba(49,208,255,.14));box-shadow:0 0 0 3px rgba(157,255,61,.18)}" +
      "#bd-case.busy{border-color:#ffb020}" +
      "#bd-case.flash{border-color:#ff4fa3;box-shadow:0 0 0 4px rgba(255,79,163,.22)}" +
      "#bd-slot{width:132px;height:88px;flex:0 0 auto;border-radius:12px;border:1px solid #1d5573;background:#08202c;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:1.9rem;color:#31d0ff}" +
      "#bd-slot img{width:100%;height:100%;object-fit:cover;display:block}" +
      "#bd-case label.file{display:block;font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:#8fb6c9;margin:.35rem 0 .2rem}" +
      "#bd-case input[type=file]{display:block;width:100%;max-width:340px;font-size:.78rem;color:#cfe4f0;background:#0b2b3b;border:1px solid #1d5573;border-radius:9px;padding:.35rem}" +
      "#bd-case input[type=file]::file-selector-button{background:linear-gradient(#31d0ff,#1a8fb8);color:#04121f;border:0;border-radius:7px;padding:.32rem .6rem;margin-right:.5rem;font-weight:700;cursor:pointer}" +
      "#bd-dz{position:fixed;top:0;left:0;width:100%;height:100%;z-index:290;pointer-events:none;display:none;align-items:center;justify-content:center;background:rgba(3,14,22,.74)}" +
      "#bd-dz.on{display:flex}" +
      "#bd-dz div{border:3px dashed #9dff3d;border-radius:22px;padding:2rem 2.6rem;text-align:center;color:#e6f4fb;font-size:1.05rem;background:rgba(8,32,44,.9)}";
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

  /* ── panneau ── */
  function unitOf(k) {
    if (k === "yaw" || k === "pitch" || k === "lightAngle" || k === "phRot" || k === "phHue" || k === "bgHue") return "°";
    if (k === "ride") return " mm";
    if (k === "dist") return " m";
    if (k === "blur" || k === "phBlur") return " px";
    if (k === "wheel") return '"';
    if (k === "light" || k === "scale" || k === "logoSize" || k === "phScale" || k === "phBright" || k === "phContrast" || k === "phSat" || k === "phSpeed") return "×";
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
    h.push('<button class="btn sm ' + (OPT.bgMode === "defaut" ? "" : "ghost") + '" data-bd-m="defaut">🌊 Fond par défaut</button>');
    h.push('<button class="btn sm ' + (OPT.bgMode === "photo" ? "" : "ghost") + '" data-bd-m="photo" ' + (adm && photoImg ? "" : "disabled") + '>🖼 Photo administrateur</button>');
    h.push('</div>');
    h.push('<div id="bd-case" class="' + (photoBusy ? "busy" : "") + '">');
    h.push('<div id="bd-slot">' + (photoImg ? '<img id="bd-thumb" alt="aperçu de la photo de fond" src="' + photoImg.src + '">' : "＋") + '</div>');
    h.push('<div style="flex:1;min-width:230px">');
    h.push('<div class="row"><b style="font-size:.95rem">Case photo — fond d\'écran</b><div class="sp"></div>');
    if (!adm) h.push('<span class="pill off">administrateur requis</span>');
    else if (photoBusy) h.push('<span class="pill">import…</span>');
    else if (photoActive()) h.push('<span class="pill on">affichée</span>');
    else if (photoImg) h.push('<span class="pill">chargée, non affichée</span>');
    else h.push('<span class="pill">vide</span>');
    h.push('</div>');
    if (!adm) {
      h.push('<p class="mut" style="margin-top:.35rem">La session consultation utilise le fond par défaut. Seul l\'administrateur peut charger, modifier ou conserver une photo de fond.</p>');
    } else {
      h.push('<label class="file" for="bd-file">Choisir une photo sur l\'appareil</label>');
      h.push('<input type="file" id="bd-file" accept="image/*">');
      h.push('<label class="file" for="bd-cam">Ou prendre une photo</label>');
      h.push('<input type="file" id="bd-cam" accept="image/*" capture="environment">');
      h.push('<div class="row" style="margin-top:.5rem">');
      if (photoImg) {
        h.push('<button class="btn sm ' + (OPT.bgMode === "photo" ? "ok" : "") + '" data-bd-m="photo">✓ Utiliser cette photo</button>');
        h.push('<button class="btn sm bad" data-bd-a="drop">🗑 Retirer</button>');
      }
      h.push('<div class="sp"></div>');
      if (photoMeta) h.push('<span class="tiny">' + esc(photoMeta.name) + ' · ' + photoMeta.w + '×' + photoMeta.h + '</span>');
      h.push('</div>');
      h.push('<p class="tiny" style="margin-top:.4rem">Glissez-déposez une image sur cette case, ou n\'importe où dans la page. JPG, PNG, WebP · 24 Mo max · ramenée à 1920 px, conservée uniquement sur cet appareil.</p>');
      if (!photoImg) h.push('<p class="tiny" style="color:#ffb020;margin-top:.3rem">Aucune photo chargée : le fond par défaut reste actif.</p>');
    }
    h.push('</div></div>');
    return h.join("");
  }
  function panelHTML() {
    var e = engine(), P = e ? profileOf(e) : null, h = [];
    h.push('<div class="card" id="bd-panel" style="border-color:#ff4fa3">');
    h.push('<div class="row"><h2>🎬 Fond d\'écran</h2><div class="sp"></div>');
    h.push('<span class="pill ' + (OPT.bgMode === "photo" ? "admin" : "on") + '">' + (OPT.bgMode === "photo" ? "photo administrateur" : "décor par défaut") + '</span>');
    if (e) {
      h.push('<span class="tag c">' + esc(e.brandName + " " + e.modelName) + '</span>');
      h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
      h.push('<span class="tag g">' + esc(P.gen) + '</span>');
    }
    h.push('<span class="pill" id="bd-state">scène</span></div>');
    h.push(caseHTML());
    if (isAdmin() && photoImg) {
      h.push('<div class="row" style="margin-top:.6rem">');
      [["studio", "Studio"], ["nuit", "Nuit"], ["atelier", "Atelier"], ["route", "Route"], ["vitrine", "Vitrine"], ["empreinte", "Empreinte"]].forEach(function (p) {
        h.push('<button class="btn sm ghost" data-bd-p="' + p[0] + '">' + p[1] + '</button>');
      });
      h.push('</div>');
      h.push('<div class="seadock" style="margin-top:.6rem">');
      h.push(sel("phFit", "Cadrage photo", [["cover", "Couvrir"], ["contain", "Contenir"], ["stretch", "Étirer"], ["tile", "Mosaïque"]]));
      h.push(rng("phScale", "Échelle photo", 0.4, 3, 0.02));
      h.push(rng("phX", "Photo horizontale", 0, 1, 0.01));
      h.push(rng("phY", "Photo verticale", 0, 1, 0.01));
      h.push(rng("phRot", "Rotation photo", -180, 180, 1));
      h.push(chk("phFlip", "Miroir horizontal"));
      h.push(rng("phAlpha", "Opacité photo", 0, 1, 0.02));
      h.push(rng("phBlur", "Flou photo", 0, 24, 0.5));
      h.push(rng("phBright", "Luminosité photo", 0.2, 2, 0.02));
      h.push(rng("phContrast", "Contraste photo", 0.3, 2.2, 0.02));
      h.push(rng("phSat", "Saturation photo", 0, 2.5, 0.05));
      h.push(rng("phHue", "Teinte photo", 0, 360, 2));
      h.push(rng("phGray", "Noir et blanc", 0, 1, 0.05));
      h.push(rng("phSepia", "Sépia", 0, 1, 0.05));
      h.push(sel("phBlend", "Fusion avec le décor", [["normal", "Normale"], ["multiply", "Multiplier"], ["screen", "Écran"], ["overlay", "Incrustation"], ["soft-light", "Lumière douce"], ["luminosity", "Luminosité"], ["color", "Couleur"]]));
      h.push('<div class="ctl"><label>Voile coloré <output id="bo-phTint">' + esc(OPT.phTint) + '</output></label><input type="color" data-bd="phTint" value="' + OPT.phTint + '" style="height:34px;padding:2px"></div>');
      h.push(rng("phTintAmt", "Intensité du voile", 0, 1, 0.02));
      h.push(rng("phDim", "Assombrissement lisibilité", 0, 0.9, 0.02));
      h.push(chk("phMotion", "Mouvement Ken Burns"));
      h.push(rng("phSpeed", "Vitesse du mouvement", 0, 3, 0.05));
      h.push(rng("phZoom", "Amplitude du zoom", 0, 0.4, 0.01));
      h.push('</div>');
    }
    h.push('<h3 style="margin-top:.9rem">🌊 Décor par défaut &amp; atmosphère</h3>');
    h.push('<div class="seadock" style="margin-top:.5rem">');
    h.push(rng("bgHue", "Teinte du décor", 150, 260, 1));
    h.push(rng("bgGlow", "Halos du décor", 0, 1.6, 0.05));
    h.push(rng("bgRings", "Anneaux d'énergie", 0, 1.5, 0.05));
    h.push(rng("bgDust", "Poussière lumineuse", 0, 1.5, 0.05));
    h.push(rng("bgVeil", "Voile du décor", 0, 0.9, 0.02));
    h.push(rng("veil", "Transparence des cartes", 0, 0.62, 0.02));
    h.push(rng("grain", "Grain argentique", 0, 1, 0.05));
    h.push(rng("vignette", "Vignettage", 0, 0.95, 0.05));
    h.push(sel("quality", "Qualité de rendu", [["1", "Haute"], ["0.6", "Éco"]]));
    h.push(chk("motion", "Animation générale"));
    h.push('</div>');
    h.push('<h3 style="margin-top:.9rem">🚗 Véhicule en trois-quarts avant</h3>');
    h.push('<div style="margin-top:.5rem"><canvas id="bd-stage"></canvas></div>');
    h.push('<div class="seadock" style="margin-top:.6rem">');
    h.push(rng("yaw", "Lacet caméra", -180, 180, 1));
    h.push(rng("pitch", "Site caméra", -4, 45, 1));
    h.push(rng("dist", "Distance / zoom", 4.5, 14, 0.1));
    h.push('<div class="ctl"><label>Teinte carrosserie <output id="bo-paint">' + esc(paintOf(e)) + '</output></label><input type="color" data-bd="paint" value="' + paintOf(e) + '" style="height:34px;padding:2px"></div>');
    h.push(sel("finish", "Finition peinture", [["metal", "Métallisé"], ["pearl", "Nacré"], ["mat", "Mat"]]));
    h.push(rng("wheel", "Jantes", 16, 23, 1));
    h.push(rng("ride", "Garde au sol", -40, 90, 5));
    h.push(rng("lightAngle", "Direction lumière", 0, 360, 2));
    h.push(rng("light", "Intensité lumière", 0.3, 2, 0.05));
    h.push(rng("bloom", "Halo des feux", 0, 1.5, 0.05));
    h.push(rng("carAlpha", "Opacité véhicule", 0, 1, 0.02));
    h.push(rng("scale", "Échelle véhicule", 0.6, 1.6, 0.05));
    h.push(rng("carY", "Position verticale véhicule", 0.2, 1.1, 0.02));
    h.push(rng("logoAlpha", "Opacité emblème", 0, 1, 0.02));
    h.push(rng("logoSize", "Taille emblème", 0.3, 2.2, 0.05));
    h.push(rng("logoX", "Emblème horizontal", 0, 1, 0.02));
    h.push(rng("logoY", "Emblème vertical", 0, 1, 0.02));
    h.push(sel("logoStyle", "Rendu emblème", [["chrome", "Chrome relief"], ["neon", "Néon"], ["wire", "Filigrane"]]));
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
  function syncOutputs() {
    var k, o, e = engine();
    for (k in OPT) {
      if (!Object.prototype.hasOwnProperty.call(OPT, k)) continue;
      o = document.getElementById("bo-" + k);
      if (o) o.textContent = (typeof OPT[k] === "number" ? Math.round(OPT[k] * 100) / 100 : OPT[k]) + unitOf(k);
    }
    o = document.getElementById("bo-paint"); if (o) o.textContent = paintOf(e);
    o = document.getElementById("bd-state");
    if (o) o.textContent = stats.quads + " faces · " + stats.ms + " ms" + (photoActive() ? " · photo " + stats.photoMs + " ms" : "");
    var th = document.getElementById("bd-thumb");
    if (th && photoImg && th.getAttribute("src") !== photoImg.src) th.setAttribute("src", photoImg.src);
  }
  function syncControls() {
    var p = document.getElementById("bd-panel"), k, el, e = engine();
    if (!p) return;
    for (k in OPT) {
      if (!Object.prototype.hasOwnProperty.call(OPT, k)) continue;
      el = p.querySelector('[data-bd="' + k + '"]');
      if (!el) continue;
      if (el.type === "checkbox") el.checked = !!OPT[k];
      else el.value = OPT[k];
    }
    el = p.querySelector('[data-bd="paint"]'); if (el) el.value = paintOf(e);
    syncOutputs();
  }
  function bindStage() {
    stage = document.getElementById("bd-stage");
    if (!stage) return;
    sctx = stage.getContext("2d"); SW = 0; SH = 0;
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
    var box = document.getElementById("bd-case");
    var f = document.getElementById("bd-file");
    var cm = document.getElementById("bd-cam");
    if (f) f.addEventListener("change", function () { if (f.files && f.files[0]) acceptFile(f.files[0]); f.value = ""; });
    if (cm) cm.addEventListener("change", function () { if (cm.files && cm.files[0]) acceptFile(cm.files[0]); cm.value = ""; });
    if (!box) return;
    ["dragenter", "dragover"].forEach(function (n) {
      box.addEventListener(n, function (ev) { ev.preventDefault(); ev.stopPropagation(); box.classList.add("over"); });
    });
    ["dragleave", "dragend"].forEach(function (n) { box.addEventListener(n, function () { box.classList.remove("over"); }); });
    box.addEventListener("drop", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      box.classList.remove("over"); hideDz();
      var file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (file) acceptFile(file);
    });
  }
  function dz() {
    var d = document.getElementById("bd-dz");
    if (!d) {
      d = document.createElement("div");
      d.id = "bd-dz";
      d.innerHTML = '<div>📁 Déposez la photo<br><span style="font-size:.82rem;color:#9dff3d">elle devient le fond d\'écran</span></div>';
      document.body.appendChild(d);
    }
    return d;
  }
  function hideDz() { dragDepth = 0; var d = document.getElementById("bd-dz"); if (d) d.classList.remove("on"); }
  function bindGlobalDrop() {
    function hasFiles(ev) {
      var dt = ev.dataTransfer;
      if (!dt || !dt.types) return false;
      return Array.prototype.indexOf.call(dt.types, "Files") >= 0;
    }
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
    var html = '<button class="btn sm ghost" data-bd-jump title="Fond d\'écran" style="white-space:nowrap">🎬 Fond</button>';
    if (brand) brand.insertAdjacentHTML("afterend", html);
    else top.insertAdjacentHTML("afterbegin", html);
  }
  function render() {
    var main = document.querySelector("#app main");
    if (!main) return;
    var old = document.getElementById("bd-panel");
    var w = document.createElement("div");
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
    var e = engine(), name = "fond-" + (OPT.bgMode === "photo" ? "photo-" : "defaut-") + (e ? e.brand + "-" + String(e.modelName).replace(/\W+/g, "-") : "scene") + ".png";
    var out = document.createElement("canvas");
    out.width = cv.width; out.height = cv.height;
    var oc = out.getContext("2d");
    oc.fillStyle = "#04121f"; oc.fillRect(0, 0, out.width, out.height);
    var sea = document.getElementById("sea");
    if (sea && sea.width > 0 && OPT.bgMode !== "photo") { try { oc.drawImage(sea, 0, 0, out.width, out.height); } catch (er) { } }
    oc.drawImage(cv, 0, 0);
    function save(href) {
      var a = document.createElement("a");
      a.href = href; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); }, 700);
      toast("🖼 Fond exporté en PNG", "ok");
    }
    if (out.toBlob) out.toBlob(function (b) {
      if (!b) { save(out.toDataURL("image/png")); return; }
      var u = URL.createObjectURL(b); save(u);
      setTimeout(function () { URL.revokeObjectURL(u); }, 1400);
    }, "image/png");
    else save(out.toDataURL("image/png"));
  }
  function selfTest() {
    var host = document.getElementById("bd-test"), e = engine(), out = [], bad = 0, checks = [];
    checks.push(["canvas de fond dimensionné", !!(cv && cv.width > 0 && cv.height > 0)]);
    checks.push(["canvas plein écran", !!(cv && Math.abs(cv.clientWidth - W) < 3 && Math.abs(cv.clientHeight - H) < 3)]);
    checks.push(["boucle unique active", running && raf > 0]);
    checks.push(["décor compilé", !!bgC]);
    checks.push(["grain compilé", !!grainC]);
    checks.push(["vignettage composé", OPT.vignette > 0 ? !!vigC : true]);
    checks.push(["poussière initialisée", dust.length > 0]);
    checks.push(["vitrine interactive", !!(stage && sctx && SW > 0)]);
    checks.push(["panneau en tête d'écran", (function () {
      var m = document.querySelector("#app main"), p = document.getElementById("bd-panel");
      return !!(m && p && m.firstChild === p);
    })()]);
    checks.push(["sélecteur de source présent", !!document.getElementById("bd-src")]);
    checks.push(["source cohérente", OPT.bgMode === "defaut" || (isAdmin() && !!photoImg)]);
    var bdz = cv ? getComputedStyle(cv).zIndex : "";
    var appz = (function () { var a = document.getElementById("app"); return a ? getComputedStyle(a).zIndex : ""; })();
    checks.push(["couches ordonnées (fond sous l'interface)", Number(bdz) >= 0 && Number(appz) > Number(bdz)]);
    if (isAdmin()) {
      checks.push(["champ fichier visible", !!document.getElementById("bd-file")]);
      checks.push(["champ appareil photo visible", !!document.getElementById("bd-cam")]);
      if (photoImg) {
        buildPhoto();
        checks.push(["photo pré-filtrée", !!photoC && photoC.width > 2]);
        checks.push(["aperçu affiché", !!document.getElementById("bd-thumb")]);
        var k0 = photoKey; buildPhoto();
        checks.push(["cache photo stable", photoKey === k0]);
        var b0 = OPT.phBright; OPT.phBright = b0 + 0.1; buildPhoto();
        checks.push(["reconstruction au réglage", photoKey !== k0]);
        OPT.phBright = b0; buildPhoto();
      }
    } else {
      checks.push(["photo verrouillée en consultation", !document.getElementById("bd-file") && OPT.bgMode === "defaut"]);
    }
    if (e) {
      var geo = buildGeo(e);
      checks.push(["carrosserie loftée", geo.st.length >= 10 && geo.st[0].pts.length === 16]);
      checks.push(["4 roues projetées", geo.wheels.length === 4]);
      buildScene(e);
      checks.push(["scène 3/4 compilée", !!sceneC && sceneC.width === 1600]);
      checks.push(["reflet au sol", OPT.refl ? !!reflC : true]);
      checks.push(["faces sans NaN", stats.quads > 80]);
      var cam = camera(800, 540, 1250), pr = cam.project([geo.L, geo.roofY, geo.hw]);
      checks.push(["projection valide", !!pr && isFinite(pr.x) && isFinite(pr.y) && pr.d > 0]);
      var s0 = sceneKey; buildScene(e);
      checks.push(["cache scène stable", sceneKey === s0]);
    }
    checks.forEach(function (c) { if (!c[1]) bad++; out.push({ k: c[0], ok: c[1] }); });
    if (host) {
      host.innerHTML = '<div class="card" style="margin:0"><h3>🧪 Auto-test du fond — ' + (checks.length - bad) + '/' + checks.length + ' conformes</h3>' +
        out.map(function (o) {
          return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span><div class="dc"><div class="dm">' + esc(o.k) + '</div></div></div>';
        }).join("") +
        '<p class="tiny" style="margin-top:.4rem">source ' + esc(OPT.bgMode) + ' · ' + stats.quads + ' faces · scène ' + stats.ms + ' ms · photo ' + stats.photoMs + ' ms · cascade ' + (seaAlive() ? "active" : "absente (décor opaque de secours)") + '</p></div>';
    }
    toast(bad ? "⚠ " + bad + " contrôle(s) en écart" : "✅ Fond conforme (" + checks.length + " contrôles)", bad ? "warn" : "ok");
  }
  function randomize() {
    var keys = Object.keys(PAINT);
    OPT.bgHue = 150 + Math.floor(Math.random() * 110);
    OPT.bgGlow = Math.round((0.4 + Math.random() * 1.1) * 20) / 20;
    OPT.bgRings = Math.round(Math.random() * 24) / 20;
    OPT.bgDust = Math.round(Math.random() * 24) / 20;
    OPT.yaw = Math.round(10 + Math.random() * 60);
    OPT.pitch = Math.round(4 + Math.random() * 26);
    OPT.dist = Math.round((6 + Math.random() * 5) * 10) / 10;
    OPT.finish = ["metal", "pearl", "mat"][Math.floor(Math.random() * 3)];
    OPT.wheel = 17 + Math.floor(Math.random() * 6);
    OPT.ride = Math.floor(Math.random() * 12) * 5 - 20;
    OPT.lightAngle = Math.floor(Math.random() * 360);
    OPT.light = Math.round((0.7 + Math.random() * 1.1) * 20) / 20;
    OPT.bloom = Math.round(Math.random() * 24) / 20;
    OPT.grain = Math.round(Math.random() * 16) / 20;
    OPT.vignette = Math.round(Math.random() * 16) / 20;
    OPT.paint = PAINT[keys[Math.floor(Math.random() * keys.length)]];
    if (photoActive()) {
      OPT.phHue = Math.floor(Math.random() * 360);
      OPT.phSat = Math.round((0.5 + Math.random() * 1.4) * 20) / 20;
      OPT.phBlur = Math.round(Math.random() * 16) / 2;
      OPT.phTintAmt = Math.round(Math.random() * 16) / 20;
      OPT.phScale = Math.round((1 + Math.random() * 0.5) * 50) / 50;
      photoKey = "";
    }
    bgKey = ""; vigKey = ""; seedDust(); saveOpts(); render(); applyLayers();
    toast("🎬 Composition aléatoire appliquée", "ok");
  }
  function reset() {
    var k, had = photoImg;
    for (k in DEF) if (Object.prototype.hasOwnProperty.call(DEF, k)) OPT[k] = DEF[k];
    OPT.bgMode = had && isAdmin() ? "photo" : "defaut";
    photoKey = ""; bgKey = ""; vigKey = ""; seedDust(); saveOpts(); render(); applyLayers();
    toast("↺ Réglages par défaut (photo conservée)", "ok");
  }
  function frontView() { OPT.yaw = 34; OPT.pitch = 13; OPT.dist = 8.2; syncControls(); toast("📐 Cadrage trois-quarts avant rétabli", "ok"); }
  function setMode(m) {
    if (m === "photo") {
      if (!isAdmin()) { toast("🔒 Photo de fond réservée à l'administrateur", "bad"); return; }
      if (!photoImg) { toast("Chargez d'abord une photo dans la case", "warn"); return; }
      OPT.bgMode = "photo";
    } else OPT.bgMode = "defaut";
    bgKey = ""; saveOpts(); render();
    toast(m === "photo" ? "🖼 Fond photo administrateur actif" : "🌊 Fond par défaut actif", "ok");
  }
  function setOpt(k, el) {
    if (k.indexOf("ph") === 0 && !isAdmin()) return false;
    if (k === "paint" || k === "phTint") OPT[k] = el.value;
    else if (el.type === "checkbox") OPT[k] = el.checked;
    else if (el.tagName === "SELECT") OPT[k] = isNaN(+el.value) ? el.value : +el.value;
    else OPT[k] = parseFloat(el.value);
    if (k === "veil") applyLayers();
    if (k === "quality") resize();
    if (k === "vignette") vigKey = "";
    if (k.indexOf("bg") === 0) { bgKey = ""; if (k === "bgDust" || k === "bgHue") seedDust(); }
    saveOpts();
    return true;
  }
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    try { start(); } catch (e) { return; }
    bindGlobalDrop();
    var route = App.route.bind(App), repaint = App.repaint.bind(App);
    App.route = function () {
      route();
      if (!photoTried) { photoTried = true; restoreOpts(); if (isAdmin()) restore(); }
      applyLayers(); mount();
    };
    App.repaint = function () { repaint(); mount(); };
    document.addEventListener("input", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      if (!setOpt(el.getAttribute("data-bd"), el)) { toast("🔒 Réglages photo réservés à l'administrateur", "bad"); syncControls(); return; }
      syncOutputs();
    });
    document.addEventListener("change", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      if (!setOpt(el.getAttribute("data-bd"), el)) return;
      syncOutputs();
    });
    document.addEventListener("click", function (ev) {
      var md = ev.target.closest ? ev.target.closest("[data-bd-m]") : null;
      if (md) { setMode(md.getAttribute("data-bd-m")); return; }
      var jp = ev.target.closest ? ev.target.closest("[data-bd-jump]") : null;
      if (jp) {
        var box = document.getElementById("bd-case");
        if (!box) { render(); box = document.getElementById("bd-case"); }
        if (box) {
          box.scrollIntoView({ behavior: "smooth", block: "center" });
          box.classList.add("flash");
          setTimeout(function () { box.classList.remove("flash"); }, 1600);
        }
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
        var sea = document.getElementById("sea");
        if (sea) sea.style.opacity = hidden ? "0" : "1";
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
    acceptFile: acceptFile, clearPhoto: clearPhoto, photoPreset: preset, setMode: setMode,
    stats: function () {
      return { w: W, h: H, dpr: dpr, dust: dust.length, scene: !!sceneC, logo: !!logoC, running: running,
        quads: stats.quads, wheels: stats.wheels, ms: stats.ms, mode: OPT.bgMode,
        photo: photoActive(), photoMs: stats.photoMs, yaw: OPT.yaw, pitch: OPT.pitch };
    }
  };
})();
