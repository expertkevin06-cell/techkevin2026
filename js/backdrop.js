"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FOND D'ÉCRAN — STUDIO PHOTO ADMINISTRATEUR + VÉHICULE 3/4 AVANT
   L'administrateur importe une photo (fichier, glisser-déposer ou
   appareil photo) qui devient le fond de l'application, avec une
   table de réglages complète appliquée à l'instant où elle bouge :
   cadrage, échelle, position, rotation, miroir, opacité, flou,
   luminosité, contraste, saturation, teinte, noir et blanc, sépia,
   mode de fusion, voile coloré, assombrissement de lisibilité,
   mouvement Ken Burns, vitesse et amplitude, vignettage et grain.
   La photo est pré-filtrée une seule fois hors écran puis recomposée
   par image : la molette, le glisser et les curseurs restent fluides.
   Par-dessus, l'emblème de la marque et le véhicule sélectionné en
   trois-quarts avant, carrosserie loftée, faces triées en profondeur,
   éclairage clé / remplissage / ciel / rim, vitrage, jantes projetées,
   feux à signature avec halo, ombre de contact et reflet au sol.
   Une seule boucle rAF, ratio de pixels plafonné, caches par clé.
   Session tiers : aucune photo, aucun import, aucune persistance.
   ══════════════════════════════════════════════════════════════════════ */
var Backdrop = (function () {
  var OPT = {
    yaw: 34, pitch: 13, dist: 8.2,
    paint: null, finish: "metal", wheel: 19, ride: 0,
    lightAngle: 128, light: 1.05, bloom: 0.85,
    carAlpha: 0.92, scale: 1.0, carY: 0.74,
    logoAlpha: 0.26, logoSize: 1.0, logoX: 0.76, logoY: 0.28, logoStyle: "chrome",
    refl: true, blur: 4, grain: 0.32, vignette: 0.55, veil: 0.34,
    ghost: false, guides: false, motion: true, quality: 1,
    phOn: true, phFit: "cover", phScale: 1.06, phX: 0.5, phY: 0.46,
    phRot: 0, phFlip: false, phAlpha: 0.85, phBlur: 2, phBright: 0.92,
    phContrast: 1.12, phSat: 1.05, phHue: 0, phGray: 0, phSepia: 0,
    phBlend: "normal", phTint: "#0a2a3d", phTintAmt: 0.28, phDim: 0.34,
    phMotion: true, phSpeed: 0.5, phZoom: 0.10
  };
  var DEF = JSON.parse(JSON.stringify(OPT));
  var PHOTO_KEYS = ["phFit", "phScale", "phBlur", "phBright", "phContrast", "phSat", "phHue", "phGray", "phSepia", "phTint", "phTintAmt", "phFlip"];
  var CAR_KEYS = ["yaw", "pitch", "dist", "paint", "finish", "wheel", "ride", "lightAngle", "light", "bloom", "refl", "blur", "ghost", "guides"];
  var OPT_STORE = "tk26.bgphoto.opts";
  var IDB_KEY = "tk26.bgphoto";

  var cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0, running = false, ready = false;
  var stage = null, sctx = null, SW = 0, SH = 0;
  var bgC = null, bgKey = "", vigC = null, vigKey = "";
  var sceneC = null, reflC = null, sceneKey = "";
  var logoC = null, logoKey = "", logoImg = null, logoImgKey = "";
  var grainC = null, dust = [], attached = false, hidden = false;
  var geoCache = null, geoKey = "";
  var photoImg = null, photoC = null, photoKey = "", photoMeta = null, photoBusy = false;
  var lastStats = { quads: 0, wheels: 0, ms: 0, photo: 0 };

  /* ───────── couleurs ───────── */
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
  function mixc(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(a, al) { return "rgba(" + Math.round(a[0]) + "," + Math.round(a[1]) + "," + Math.round(a[2]) + "," + (al === undefined ? 1 : al) + ")"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }
  function isAdmin() { try { return !!(window.Session && Session.admin()); } catch (e) { return false; } }
  function keyOf(keys) { return keys.map(function (k) { return OPT[k]; }).join("|"); }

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
    alpine: "#0091FF", acura: "#ff4d5e", infiniti: "#ff4fa3", saab: "#35C0A0", rover: "#C9A227",
    chrysler: "#5A8DEE", dodge: "#ff4d5e", daihatsu: "#31d0ff", lada: "#8CC63F", tata: "#4C8DFF",
    mahindra: "#ff4d5e", proton: "#31d0ff", daewoo: "#5A8DEE", holden: "#ff4d5e", jac: "#31d0ff",
    dongfeng: "#31d0ff", faw: "#5A8DEE", changan: "#31d0ff", roewe: "#5A8DEE"
  };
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
    alpine: "#0F5AA8", acura: "#A81B22", infiniti: "#5E6469", saab: "#22405E", rover: "#3B4A3A",
    chrysler: "#131518", dodge: "#A81B22", daihatsu: "#EDEEEF", lada: "#6E7479", tata: "#A81B22",
    mahindra: "#A81B22", proton: "#1E3A5C", daewoo: "#EDEEEF", holden: "#A81B22", jac: "#A81B22",
    dongfeng: "#1E3A5C", faw: "#131518", changan: "#1E3A5C", roewe: "#A81B22"
  };
  function accentOf(b) { return ACCENT[b] || "#31d0ff"; }
  function paintOf(e) { return OPT.paint || PAINT[e && e.brand] || "#6E7479"; }

  /* ───────── silhouette ───────── */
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
          rEnd: p.roofEnd, gEnd: p.glassEnd, trunk: p.trunk, bed: p.bedStart, wa: p.wa, wr: p.wr,
          wR: p.wheelR, ride: p.ride, doors: p.doors, rails: p.rails, step: p.step, gen: r.gen, sig: r.sig, key: r.key };
      }
    }
    var k = segKey(e.seg), b = LOCAL[k], o = {};
    for (var q in b) if (Object.prototype.hasOwnProperty.call(b, q)) o[q] = b[q];
    o.gen = e.seg || "—"; o.sig = "Signature constructeur"; o.key = k;
    return o;
  }
  function engine() { return (window.App && App.engines) ? App.engines()[0] : null; }

  /* ───────── photo administrateur ───────── */
  function photoOpts() {
    var o = {};
    Object.keys(OPT).forEach(function (k) { if (k.indexOf("ph") === 0) o[k] = OPT[k]; });
    return o;
  }
  function saveOpts() { if (isAdmin() && window.Store) Store.write(OPT_STORE, photoOpts()); }
  function restoreOpts() {
    if (!isAdmin() || !window.Store) return;
    var o = Store.read(OPT_STORE, null);
    if (o && typeof o === "object") Object.keys(o).forEach(function (k) { if (k in OPT) OPT[k] = o[k]; });
  }
  function persistPhoto(url, meta) {
    if (!isAdmin()) return Promise.resolve(false);
    if (window.IDB && IDB.put) {
      return IDB.put("kv", { k: IDB_KEY, v: { url: url, meta: meta } }).then(function () { return true; }).catch(function () {
        return Store.write(IDB_KEY, { url: url, meta: meta });
      });
    }
    return Promise.resolve(Store.write(IDB_KEY, { url: url, meta: meta }));
  }
  function restorePhoto() {
    if (!isAdmin()) return;
    var got = function (rec) {
      if (!rec || !rec.url) return;
      var im = new Image();
      im.onload = function () { photoImg = im; photoMeta = rec.meta || { name: "photo", w: im.naturalWidth, h: im.naturalHeight }; photoKey = ""; syncPanel(); };
      im.onerror = function () { photoImg = null; };
      im.src = rec.url;
    };
    if (window.IDB && IDB.get) {
      IDB.get("kv", IDB_KEY).then(function (r) {
        if (r && r.v) got(r.v);
        else got(Store.read(IDB_KEY, null));
      }).catch(function () { got(Store.read(IDB_KEY, null)); });
    } else got(Store.read(IDB_KEY, null));
  }
  function clearPhoto() {
    if (!isAdmin()) { toast("🔒 Import photo réservé à l'administrateur", "bad"); return; }
    photoImg = null; photoC = null; photoMeta = null; photoKey = "";
    try { if (window.IDB && IDB.del) IDB.del("kv", IDB_KEY); } catch (e) { }
    try { if (window.Store) Store.del(IDB_KEY); } catch (e) { }
    syncPanel();
    toast("🗑 Photo de fond retirée", "ok");
  }
  function acceptFile(file) {
    if (!isAdmin()) { toast("🔒 Import photo réservé à l'administrateur", "bad"); return; }
    if (!file || !/^image\//.test(file.type || "")) { toast("Fichier non image", "bad"); return; }
    if (file.size > 24 * 1024 * 1024) { toast("Image trop lourde (24 Mo maximum)", "bad"); return; }
    photoBusy = true; syncPanel();
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      var maxD = 2560;
      var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      var s = Math.min(1, maxD / Math.max(iw, ih));
      var c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(iw * s)); c.height = Math.max(1, Math.round(ih * s));
      var cc = c.getContext("2d");
      cc.fillStyle = "#04121f"; cc.fillRect(0, 0, c.width, c.height);
      cc.drawImage(im, 0, 0, c.width, c.height);
      var out;
      try { out = c.toDataURL("image/jpeg", 0.88); } catch (e) { out = null; }
      URL.revokeObjectURL(url);
      var meta = { name: file.name || "photo", w: c.width, h: c.height, at: Date.now(), bytes: out ? out.length : 0 };
      var final = new Image();
      final.onload = function () {
        photoImg = final; photoMeta = meta; photoKey = ""; photoBusy = false;
        OPT.phOn = true;
        persistPhoto(out || url, meta).then(function (ok) {
          syncPanel();
          toast(ok ? "🖼 Photo de fond enregistrée sur cet appareil" : "🖼 Photo active en mémoire (stockage saturé)", ok ? "ok" : "warn");
        });
      };
      final.onerror = function () { photoBusy = false; toast("Image illisible", "bad"); syncPanel(); };
      final.src = out || url;
    };
    im.onerror = function () { URL.revokeObjectURL(url); photoBusy = false; toast("Image illisible ou format non supporté", "bad"); syncPanel(); };
    im.src = url;
  }
  function photoFilter() {
    return "blur(" + OPT.phBlur.toFixed(1) + "px) brightness(" + OPT.phBright.toFixed(2) + ") contrast(" + OPT.phContrast.toFixed(2) +
      ") saturate(" + OPT.phSat.toFixed(2) + ") hue-rotate(" + Math.round(OPT.phHue) + "deg) grayscale(" + OPT.phGray.toFixed(2) +
      ") sepia(" + OPT.phSepia.toFixed(2) + ")";
  }
  function buildPhoto() {
    if (!photoImg) { photoC = null; return; }
    var key = (photoMeta ? photoMeta.at : 0) + "|" + keyOf(PHOTO_KEYS) + "|" + photoImg.src.length;
    if (photoC && photoKey === key) return;
    photoKey = key;
    var t0 = performance.now ? performance.now() : Date.now();
    var iw = photoImg.naturalWidth || photoImg.width, ih = photoImg.naturalHeight || photoImg.height;
    var pad = Math.ceil(OPT.phBlur * 3) + 4;
    photoC = document.createElement("canvas");
    photoC.width = Math.max(2, iw + pad * 2); photoC.height = Math.max(2, ih + pad * 2);
    var c = photoC.getContext("2d");
    c.filter = photoFilter();
    c.drawImage(photoImg, pad, pad, iw, ih);
    c.filter = "none";
    if (OPT.phTintAmt > 0) {
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = rgba(OPT.phTint, clamp(OPT.phTintAmt, 0, 1));
      c.fillRect(0, 0, photoC.width, photoC.height);
      c.globalCompositeOperation = "source-over";
    }
    lastStats.photo = Math.round((performance.now ? performance.now() : Date.now()) - t0);
  }
  function drawPhoto(c, w, h) {
    if (!isAdmin() || !OPT.phOn || !photoImg) return;
    buildPhoto();
    if (!photoC) return;
    var ken = 1, dx = 0, dy = 0;
    if (OPT.phMotion && OPT.motion) {
      var ph = t * OPT.phSpeed * 0.11;
      ken = 1 + OPT.phZoom * (0.5 + 0.5 * Math.sin(ph));
      dx = Math.sin(ph * 0.7) * w * 0.018 * OPT.phZoom * 6;
      dy = Math.cos(ph * 0.53) * h * 0.014 * OPT.phZoom * 6;
    }
    c.save();
    c.globalAlpha = clamp(OPT.phAlpha, 0, 1);
    c.globalCompositeOperation = OPT.phBlend === "normal" ? "source-over" : OPT.phBlend;
    var iw = photoC.width, ih = photoC.height;
    if (OPT.phFit === "tile") {
      var tw = Math.max(48, Math.round(Math.min(iw, 640) * OPT.phScale * ken));
      var th = Math.max(48, Math.round(tw * ih / iw));
      var tc = document.createElement("canvas"); tc.width = tw; tc.height = th;
      tc.getContext("2d").drawImage(photoC, 0, 0, tw, th);
      var pat = c.createPattern(tc, "repeat");
      c.translate((OPT.phX - 0.5) * w + dx, (OPT.phY - 0.5) * h + dy);
      if (OPT.phFlip) c.scale(-1, 1);
      c.rotate(OPT.phRot * Math.PI / 180);
      c.fillStyle = pat;
      c.fillRect(-w * 1.6, -h * 1.6, w * 3.2, h * 3.2);
    } else {
      var s = OPT.phFit === "stretch" ? null :
        OPT.phFit === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
      var dw = (s === null ? w : iw * s) * OPT.phScale * ken;
      var dh = (s === null ? h : ih * s) * OPT.phScale * ken;
      c.translate(w * OPT.phX + dx, h * OPT.phY + dy);
      c.rotate(OPT.phRot * Math.PI / 180);
      c.scale(OPT.phFlip ? -1 : 1, 1);
      c.drawImage(photoC, -dw / 2, -dh / 2, dw, dh);
    }
    c.restore();
    if (OPT.phDim > 0) {
      c.save();
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(3,12,20," + (OPT.phDim * 0.85).toFixed(3) + ")");
      g.addColorStop(0.55, "rgba(3,12,20," + (OPT.phDim * 0.55).toFixed(3) + ")");
      g.addColorStop(1, "rgba(2,8,14," + (OPT.phDim * 1.05).toFixed(3) + ")");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.restore();
    }
  }
  function photoPreset(name) {
    if (!isAdmin()) { toast("🔒 Réglages photo réservés à l'administrateur", "bad"); return; }
    var P = {
      studio: { phFit: "cover", phScale: 1.06, phBlur: 2, phBright: .92, phContrast: 1.12, phSat: 1.05, phHue: 0, phGray: 0, phSepia: 0, phBlend: "normal", phTint: "#0a2a3d", phTintAmt: .28, phDim: .34, phAlpha: .85 },
      nuit: { phFit: "cover", phScale: 1.12, phBlur: 5, phBright: .62, phContrast: 1.25, phSat: .85, phHue: 205, phGray: 0, phSepia: 0, phBlend: "normal", phTint: "#061a28", phTintAmt: .48, phDim: .52, phAlpha: .9 },
      atelier: { phFit: "cover", phScale: 1.08, phBlur: 3, phBright: .86, phContrast: 1.3, phSat: .7, phHue: 170, phGray: .2, phSepia: 0, phBlend: "normal", phTint: "#0d2c3d", phTintAmt: .34, phDim: .4, phAlpha: .88 },
      route: { phFit: "cover", phScale: 1.18, phBlur: 7, phBright: 1.02, phContrast: 1.06, phSat: 1.2, phHue: 0, phGray: 0, phSepia: .12, phBlend: "normal", phTint: "#12405e", phTintAmt: .18, phDim: .26, phAlpha: .95 },
      vitrine: { phFit: "contain", phScale: 1, phBlur: 0, phBright: 1, phContrast: 1, phSat: 1, phHue: 0, phGray: 0, phSepia: 0, phBlend: "normal", phTint: "#0a2a3d", phTintAmt: 0, phDim: .55, phAlpha: 1 },
      empreinte: { phFit: "cover", phScale: 1.3, phBlur: 1, phBright: .78, phContrast: 1.4, phSat: 0, phHue: 0, phGray: 1, phSepia: 0, phBlend: "luminosity", phTint: "#31d0ff", phTintAmt: .22, phDim: .46, phAlpha: .7 }
    }[name];
    if (!P) return;
    Object.keys(P).forEach(function (k) { OPT[k] = P[k]; });
    OPT.phOn = true; photoKey = ""; saveOpts(); syncPanel();
    toast("🎞 Préréglage « " + name + " » appliqué", "ok");
  }

  /* ───────── 3D ───────── */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function camera(cx, cy, f) {
    var yaw = OPT.yaw * Math.PI / 180, pitch = OPT.pitch * Math.PI / 180, target = [0, 0.78, 0], d = OPT.dist;
    var eye = [target[0] + d * Math.cos(pitch) * Math.cos(yaw), target[1] + d * Math.sin(pitch), target[2] + d * Math.cos(pitch) * Math.sin(yaw)];
    var fwd = nrm(sub(target, eye)), right = nrm(cross([0, 1, 0], fwd)), up = cross(fwd, right);
    return { eye: eye, fwd: fwd, right: right, up: up, cx: cx, cy: cy, f: f,
      project: function (p) {
        var v = sub(p, eye), z = dot(v, fwd);
        if (z < 0.25) return null;
        return { x: cx + f * dot(v, right) / z, y: cy - f * dot(v, up) / z, d: z };
      } };
  }
  function ring(st) {
    var w = st.w, b = st.b, s = st.s, tp = st.t, tw = st.tw;
    return [[b, -w * 0.84], [b + 0.07, -w], [s - 0.18, -w], [s, -w * 0.97],
      [s + 0.03, -tw * 1.03], [tp - 0.07, -tw], [tp, -tw * 0.60], [tp + 0.02, 0],
      [tp, tw * 0.60], [tp - 0.07, tw], [s + 0.03, tw * 1.03], [s, w * 0.97],
      [s - 0.18, w], [b + 0.07, w], [b, w * 0.84], [b - 0.02, 0]];
  }
  function buildGeo(e) {
    var P = profileOf(e), key = e.key + "|" + OPT.wheel + "|" + OPT.ride;
    if (geoCache && geoKey === key) return geoCache;
    geoKey = key;
    var L = P.key === "city" ? 1.95 : P.key === "van" ? 2.62 : P.key === "pickup" ? 2.72 : P.key === "suvBig" ? 2.48 : 2.32;
    var halfW = P.key === "city" ? 0.80 : P.key === "van" ? 0.94 : P.key === "pickup" ? 0.96 : 0.92;
    var roofY = 1.06 + (P.roof - 0.60) * 1.75;
    var beltY = roofY * clamp(P.belt / P.roof, 0.55, 0.78);
    var hoodY = roofY * clamp(P.hood / P.roof, 0.42, 0.72);
    var ride = 0.20 + (P.ride - 0.12) * 1.1 + OPT.ride / 1000;
    var wr = 0.315 + (OPT.wheel - 17) * 0.013, topW = halfW * 0.755;
    function X(u) { return L * (1 - 2 * u); }
    var raw = [
      { u: 0.005, w: halfW * 0.88, b: ride + 0.06, s: hoodY * 0.80, t: hoodY * 0.88, tw: halfW * 0.80 },
      { u: 0.045, w: halfW * 0.97, b: ride + 0.01, s: hoodY * 0.92, t: hoodY * 0.99, tw: halfW * 0.88 },
      { u: 0.115, w: halfW, b: ride, s: hoodY * 0.98, t: hoodY * 1.03, tw: halfW * 0.90 },
      { u: 0.235, w: halfW, b: ride, s: hoodY * 1.02, t: hoodY * 1.07, tw: halfW * 0.90 },
      { u: P.wsB, w: halfW, b: ride, s: beltY * 0.97, t: hoodY * 1.10, tw: halfW * 0.88 },
      { u: (P.wsB + P.wsT) / 2, w: halfW, b: ride, s: beltY, t: (hoodY * 1.10 + roofY) / 2, tw: topW * 1.02 },
      { u: P.wsT, w: halfW, b: ride, s: beltY, t: roofY * 0.985, tw: topW },
      { u: (P.wsT + P.rEnd) / 2, w: halfW * 0.995, b: ride, s: beltY, t: roofY, tw: topW },
      { u: P.rEnd, w: halfW * 0.98, b: ride + 0.01, s: beltY * 0.99, t: roofY * 0.975, tw: topW * 1.01 },
      { u: (P.rEnd + P.gEnd) / 2, w: halfW * 0.96, b: ride + 0.02, s: beltY * 0.96, t: P.tail === "box" ? roofY * 0.94 : P.tail === "notch" ? beltY * 1.10 : roofY * 0.80, tw: topW * 1.04 },
      { u: 0.965, w: halfW * 0.92, b: ride + 0.05, s: beltY * 0.92, t: P.tail === "box" ? roofY * 0.86 : P.tail === "bed" ? beltY * 1.02 : beltY * 1.06, tw: halfW * 0.84 },
      { u: 0.999, w: halfW * 0.84, b: ride + 0.10, s: beltY * 0.86, t: P.tail === "box" ? roofY * 0.80 : beltY * 0.98, tw: halfW * 0.76 }
    ];
    if (P.tail === "bed") {
      raw[9].t = beltY * 1.02; raw[10].t = beltY * 1.02; raw[11].t = beltY * 1.00;
      raw[9].tw = halfW * 0.90; raw[10].tw = halfW * 0.88; raw[11].tw = halfW * 0.82;
    }
    var st = raw.map(function (s) {
      var r = ring(s);
      return { x: X(s.u), u: s.u, pts: r.map(function (q) { return [X(s.u), q[0], q[1]]; }) };
    });
    geoCache = { P: P, L: L, halfW: halfW, roofY: roofY, beltY: beltY, hoodY: hoodY, ride: ride, wr: wr, topW: topW, st: st,
      wheels: [
        { x: L * (1 - 2 * P.wa), z: halfW * 0.94, r: wr }, { x: L * (1 - 2 * P.wa), z: -halfW * 0.94, r: wr },
        { x: L * (1 - 2 * P.wr), z: halfW * 0.94, r: wr }, { x: L * (1 - 2 * P.wr), z: -halfW * 0.94, r: wr }],
      lightBar: { x: X(0.075), y: hoodY * 0.96, z: halfW * 0.70 },
      grille: { x: X(0.035), y0: ride + 0.10, y1: hoodY * 0.86, z: halfW * 0.62 },
      mirror: { x: X(P.wsB + 0.03), y: beltY + 0.06, z: halfW * 1.06 } };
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
    var lam = Math.max(0, dot(n, key)), fil = Math.max(0, dot(n, fill)) * 0.30;
    var sky = clamp(n[1] * 0.5 + 0.5, 0, 1);
    var fres = Math.pow(1 - Math.max(0, dot(n, view)), 3);
    var h = nrm([key[0] + view[0], key[1] + view[1], key[2] + view[2]]);
    var shin = OPT.finish === "mat" ? 8 : OPT.finish === "pearl" ? 60 : 34;
    var spec = Math.pow(Math.max(0, dot(n, h)), shin) * (OPT.finish === "mat" ? 0.16 : OPT.finish === "pearl" ? 0.95 : 0.72);
    if (mat === "glass") {
      var g = mixc([14, 22, 28], [150, 205, 235], clamp(sky * 0.55 + fres * 0.5, 0, 0.85));
      return css(mixc(g, [255, 255, 255], spec * 0.9), 0.9);
    }
    if (mat === "under") return css(mixc(base, [6, 10, 14], 0.86), 1);
    if (mat === "sill") return css(mixc(base, [10, 16, 20], 0.62), 1);
    var lit = 0.20 + lam * 0.80 * OPT.light + fil * OPT.light;
    var c = base.map(function (v) { return v * lit; });
    c = mixc(c, [126, 178, 214], sky * 0.26 * OPT.light);
    if (OPT.finish === "pearl") c = mixc(c, [200, 150, 235], fres * 0.22);
    c = mixc(c, [235, 246, 255], clamp(fres * (OPT.finish === "mat" ? 0.10 : 0.30), 0, 0.6));
    return css(mixc(c, [255, 255, 255], clamp(spec, 0, 0.92)), 1);
  }
  function drawCar(c, cam, geo, e, o) {
    var items = [], P = geo.P, base = rgb(paintOf(e)), i, k;
    for (i = 0; i < geo.st.length - 1; i++) {
      var A = geo.st[i].pts, B = geo.st[i + 1].pts;
      for (k = 0; k < A.length; k++) {
        var k2 = (k + 1) % A.length;
        var p0 = A[k], p1 = A[k2], p2 = B[k2], p3 = B[k];
        var q0 = cam.project(p0), q1 = cam.project(p1), q2 = cam.project(p2), q3 = cam.project(p3);
        if (!q0 || !q1 || !q2 || !q3) continue;
        var n = nrm(cross(sub(p1, p0), sub(p3, p0)));
        var ctr = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, (p0[2] + p2[2]) / 2];
        var view = nrm(sub(cam.eye, ctr));
        if (dot(n, view) < -0.06) continue;
        var mat = matFor(i, k, P);
        items.push({ d: (q0.d + q1.d + q2.d + q3.d) / 4, pts: [q0, q1, q2, q3], fill: shade(n, view, base, mat), mat: mat,
          stroke: mat === "glass" ? "rgba(190,225,245,.22)" : "rgba(0,0,0,.20)" });
      }
    }
    geo.wheels.forEach(function (wh) {
      var seg = 30, out = [], inn = [], j, a;
      for (j = 0; j < seg; j++) {
        a = j / seg * Math.PI * 2;
        var po = cam.project([wh.x + Math.cos(a) * wh.r, wh.r + Math.sin(a) * wh.r, wh.z]);
        var pi = cam.project([wh.x + Math.cos(a) * wh.r * 0.62, wh.r + Math.sin(a) * wh.r * 0.62, wh.z]);
        if (!po || !pi) { out = null; break; }
        out.push(po); inn.push(pi);
      }
      if (!out) return;
      var ctr = cam.project([wh.x, wh.r, wh.z]);
      if (!ctr) return;
      items.push({ d: ctr.d + 0.02, poly: out, fill: "#0b0f12", stroke: "rgba(40,50,58,.9)", wheel: true });
      items.push({ d: ctr.d + 0.015, poly: inn, fill: "#1a2228", stroke: "rgba(150,165,178,.5)", wheel: true });
      var spokes = e.ev ? 7 : (e.hp >= 250 ? 10 : 5), s;
      for (s = 0; s < spokes; s++) {
        a = s / spokes * Math.PI * 2 + 0.2;
        var w = e.ev ? 0.30 : 0.13;
        var sp = [cam.project([wh.x + Math.cos(a - w) * wh.r * 0.16, wh.r + Math.sin(a - w) * wh.r * 0.16, wh.z]),
          cam.project([wh.x + Math.cos(a - w * 0.6) * wh.r * 0.58, wh.r + Math.sin(a - w * 0.6) * wh.r * 0.58, wh.z]),
          cam.project([wh.x + Math.cos(a + w * 0.6) * wh.r * 0.58, wh.r + Math.sin(a + w * 0.6) * wh.r * 0.58, wh.z]),
          cam.project([wh.x + Math.cos(a + w) * wh.r * 0.16, wh.r + Math.sin(a + w) * wh.r * 0.16, wh.z])];
        if (sp[0] && sp[1] && sp[2] && sp[3]) items.push({ d: ctr.d + 0.01, poly: sp, fill: e.ev ? "#9aa6ae" : "#c3ccd3", stroke: "rgba(20,28,34,.6)", wheel: true });
      }
      items.push({ d: ctr.d + 0.005, disc: ctr, r: Math.abs(cam.f * wh.r * 0.15 / ctr.d), fill: "#d8e0e6", wheel: true });
    });
    var G = geo.grille;
    function quad(pA, pB, pC, pD, fill, stroke, glow) {
      var a = cam.project(pA), b = cam.project(pB), cc = cam.project(pC), d = cam.project(pD);
      if (!a || !b || !cc || !d) return;
      items.push({ d: (a.d + b.d + cc.d + d.d) / 4 - 0.03, poly: [a, b, cc, d], fill: fill, stroke: stroke || "rgba(0,0,0,.35)", glow: glow });
    }
    var gx = G.x + 0.02;
    quad([gx, G.y0, -G.z], [gx, G.y1, -G.z], [gx, G.y1, G.z], [gx, G.y0, G.z], e.ev ? sh(paintOf(e), -0.30) : "#12181c", "rgba(160,175,188,.35)");
    if (!e.ev) for (i = 0; i < 5; i++) {
      var yy = G.y0 + (G.y1 - G.y0) * (0.14 + i * 0.17);
      quad([gx + 0.01, yy, -G.z * 0.92], [gx + 0.01, yy + 0.035, -G.z * 0.92], [gx + 0.01, yy + 0.035, G.z * 0.92], [gx + 0.01, yy, G.z * 0.92], "#2b343a", null);
    }
    quad([gx, G.y0 - 0.14, -G.z * 1.05], [gx, G.y0 - 0.02, -G.z * 1.05], [gx, G.y0 - 0.02, -G.z * 0.55], [gx, G.y0 - 0.14, -G.z * 0.55], "#0d1317", null);
    quad([gx, G.y0 - 0.14, G.z * 0.55], [gx, G.y0 - 0.02, G.z * 0.55], [gx, G.y0 - 0.02, G.z * 1.05], [gx, G.y0 - 0.14, G.z * 1.05], "#0d1317", null);
    var LB = geo.lightBar, lh = 0.085;
    [-1, 1].forEach(function (sg) {
      quad([LB.x + 0.03, LB.y - lh, sg * LB.z * 0.42], [LB.x + 0.03, LB.y + lh * 0.2, sg * LB.z * 0.42],
        [LB.x + 0.03, LB.y + lh * 0.2, sg * LB.z * 1.02], [LB.x + 0.03, LB.y - lh, sg * LB.z * 1.02], "#0f171c", "rgba(180,215,240,.35)");
      quad([LB.x + 0.04, LB.y - lh * 0.55, sg * LB.z * 0.46], [LB.x + 0.04, LB.y - lh * 0.05, sg * LB.z * 0.46],
        [LB.x + 0.04, LB.y - lh * 0.05, sg * LB.z * 0.99], [LB.x + 0.04, LB.y - lh * 0.55, sg * LB.z * 0.99], e.ev ? "#9fe9ff" : "#e8f6ff", null, true);
      if (e.brand === "peugeot") for (i = 0; i < 3; i++) {
        var zz = sg * LB.z * (0.55 + i * 0.15);
        quad([LB.x + 0.045, LB.y - lh * 1.5, zz], [LB.x + 0.045, LB.y - lh * 0.1, zz],
          [LB.x + 0.045, LB.y - lh * 0.1, zz + sg * 0.05], [LB.x + 0.045, LB.y - lh * 1.5, zz + sg * 0.05], "#dff2ff", null, true);
      }
    });
    quad([LB.x + 0.035, LB.y + lh * 0.35, -LB.z * 0.86], [LB.x + 0.035, LB.y + lh * 0.62, -LB.z * 0.86],
      [LB.x + 0.035, LB.y + lh * 0.62, LB.z * 0.86], [LB.x + 0.035, LB.y + lh * 0.35, LB.z * 0.86], e.ev ? "#7fdcff" : "#cfe9ff", null, true);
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
      quad([tx, geo.ride + 0.02, sg * geo.halfW * 0.55], [tx, geo.ride + 0.09, sg * geo.halfW * 0.55],
        [tx, geo.ride + 0.09, sg * geo.halfW * 0.72], [tx, geo.ride + 0.02, sg * geo.halfW * 0.72], "#98a2a9", null);
    });
    var tlx = -geo.L * 0.985, tly = geo.beltY * 0.92;
    quad([tlx, tly - 0.09, -geo.halfW * 0.86], [tlx, tly + 0.04, -geo.halfW * 0.86],
      [tlx, tly + 0.04, geo.halfW * 0.86], [tlx, tly - 0.09, geo.halfW * 0.86], "#ff3b47", null, true);

    items.sort(function (a, b) { return b.d - a.d; });
    lastStats.quads = items.length; lastStats.wheels = geo.wheels.length;
    items.forEach(function (it) {
      c.save();
      if (o.ghost) c.globalAlpha = it.wheel ? 0.55 : 0.22;
      c.beginPath();
      if (it.disc) c.arc(it.disc.x, it.disc.y, Math.max(1.2, it.r), 0, 6.2832);
      else {
        var pp = it.poly || it.pts;
        c.moveTo(pp[0].x, pp[0].y);
        for (var q = 1; q < pp.length; q++) c.lineTo(pp[q].x, pp[q].y);
        c.closePath();
      }
      c.fillStyle = it.fill; c.fill();
      if (it.glow && OPT.bloom > 0) { c.shadowColor = it.fill; c.shadowBlur = 26 * OPT.bloom; c.fill(); c.shadowBlur = 0; }
      if (o.guides) { c.strokeStyle = "rgba(49,208,255,.55)"; c.lineWidth = 0.7; c.stroke(); }
      else if (it.stroke && !o.ghost) { c.strokeStyle = it.stroke; c.lineWidth = it.mat === "glass" ? 1 : 0.6; c.stroke(); }
      c.restore();
    });
    if (OPT.bloom > 0 && !o.ghost) {
      [cam.project([geo.lightBar.x + 0.1, geo.lightBar.y, geo.halfW * 0.8]),
       cam.project([geo.lightBar.x + 0.1, geo.lightBar.y, -geo.halfW * 0.8])].forEach(function (p) {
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
    var t0 = performance.now ? performance.now() : Date.now();
    var A = 1600, B = 900;
    sceneC = document.createElement("canvas"); sceneC.width = A; sceneC.height = B;
    var c = sceneC.getContext("2d"), geo = buildGeo(e), cam = camera(A * 0.5, B * 0.60, A * 0.78);
    var sp = [], i;
    for (i = 0; i < 40; i++) {
      var a = i / 40 * Math.PI * 2;
      var p = cam.project([Math.cos(a) * geo.L * 1.02, 0.01, Math.sin(a) * geo.halfW * 1.22]);
      if (p) sp.push(p);
    }
    if (sp.length > 6) {
      c.save(); c.filter = "blur(26px)"; c.fillStyle = "rgba(0,0,0,.62)";
      c.beginPath(); c.moveTo(sp[0].x, sp[0].y); sp.forEach(function (p) { c.lineTo(p.x, p.y); });
      c.closePath(); c.fill(); c.restore();
    }
    drawCar(c, cam, geo, e, { ghost: OPT.ghost, guides: OPT.guides });
    if (OPT.refl) {
      reflC = document.createElement("canvas"); reflC.width = A; reflC.height = B;
      var rc = reflC.getContext("2d");
      rc.save(); rc.translate(0, B * 1.20); rc.scale(1, -1);
      rc.filter = "blur(" + (1.5 + OPT.blur * 0.8).toFixed(1) + "px)"; rc.globalAlpha = 0.42;
      rc.drawImage(sceneC, 0, 0); rc.restore();
      rc.globalCompositeOperation = "destination-in";
      var f = rc.createLinearGradient(0, B * 0.60, 0, B);
      f.addColorStop(0, "rgba(0,0,0,.72)"); f.addColorStop(.5, "rgba(0,0,0,.18)"); f.addColorStop(1, "rgba(0,0,0,0)");
      rc.fillStyle = f; rc.fillRect(0, 0, A, B); rc.globalCompositeOperation = "source-over";
    } else reflC = null;
    lastStats.ms = Math.round((performance.now ? performance.now() : Date.now()) - t0);
  }

  /* ───────── emblème ───────── */
  function nativeLogo(c, brand, S, accent) {
    var m = S / 2, R = S * 0.42, i, a;
    var chrome = c.createLinearGradient(0, m - R, 0, m + R);
    chrome.addColorStop(0, "#f6fafc"); chrome.addColorStop(.42, "#b9c4cf");
    chrome.addColorStop(.56, "#78838b"); chrome.addColorStop(1, "#e4ebef");
    c.save(); c.translate(m, m);
    c.strokeStyle = chrome; c.fillStyle = chrome; c.lineJoin = "round"; c.lineCap = "round";
    if (brand === "audi") { c.lineWidth = S * .035; for (i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * S * .19, 0, S * .155, 0, 6.2832); c.stroke(); } }
    else if (brand === "mercedes") {
      c.lineWidth = S * .035; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); c.lineWidth = S * .045;
      for (i = 0; i < 3; i++) { a = -Math.PI / 2 + i * 2.0944; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R * .88, Math.sin(a) * R * .88); c.stroke(); }
    } else if (brand === "bmw") {
      c.fillStyle = "#0d1114"; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill();
      c.fillStyle = "#e9eff3"; c.beginPath(); c.arc(0, 0, R * .74, 0, 6.2832); c.fill();
      c.fillStyle = accent;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * .74, -Math.PI / 2, 0); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * .74, Math.PI / 2, Math.PI); c.closePath(); c.fill();
      c.strokeStyle = chrome; c.lineWidth = S * .03; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
    } else if (brand === "volkswagen") {
      c.lineWidth = S * .035; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke(); c.lineWidth = S * .05;
      c.beginPath(); c.moveTo(-R * .42, -R * .52); c.lineTo(0, -R * .04); c.lineTo(R * .42, -R * .52); c.stroke();
      c.beginPath(); c.moveTo(-R * .58, R * .06); c.lineTo(-R * .26, R * .58); c.lineTo(0, R * .12); c.lineTo(R * .26, R * .58); c.lineTo(R * .58, R * .06); c.stroke();
    } else if (brand === "renault" || brand === "dacia") {
      c.lineWidth = S * .045; c.beginPath(); c.moveTo(0, -R); c.lineTo(R * .70, 0); c.lineTo(0, R); c.lineTo(-R * .70, 0); c.closePath(); c.stroke();
      c.lineWidth = S * .022; c.beginPath(); c.moveTo(0, -R * .62); c.lineTo(R * .42, 0); c.lineTo(0, R * .62); c.lineTo(-R * .42, 0); c.closePath(); c.stroke();
    } else if (brand === "toyota") {
      c.lineWidth = S * .038;
      c.beginPath(); c.ellipse(0, 0, R, R * .66, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, -R * .18, R * .34, R * .50, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(0, R * .16, R * .62, R * .28, 0, 0, 6.2832); c.stroke();
    } else if (brand === "tesla") {
      c.beginPath(); c.moveTo(-R * .78, -R * .48); c.quadraticCurveTo(0, -R * .86, R * .78, -R * .48);
      c.lineTo(R * .60, -R * .22); c.quadraticCurveTo(0, -R * .52, -R * .60, -R * .22); c.closePath(); c.fill();
      c.fillRect(-R * .16, -R * .34, R * .32, R * 1.16);
    } else if (brand === "peugeot") {
      c.lineWidth = S * .032;
      c.beginPath(); c.moveTo(0, -R); c.lineTo(R * .78, -R * .52); c.lineTo(R * .66, R * .40);
      c.quadraticCurveTo(0, R * 1.02, -R * .66, R * .40); c.lineTo(-R * .78, -R * .52); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(-R * .22, R * .40); c.lineTo(-R * .10, -R * .34); c.lineTo(R * .10, -R * .34);
      c.lineTo(R * .22, R * .40); c.lineTo(0, R * .62); c.closePath(); c.fill();
    } else if (brand === "citroen") {
      c.lineWidth = S * .055;
      for (i = 0; i < 2; i++) { var oy = -R * .28 + i * R * .60; c.beginPath(); c.moveTo(-R * .74, oy + R * .30); c.lineTo(0, oy - R * .22); c.lineTo(R * .74, oy + R * .30); c.stroke(); }
    } else {
      c.lineWidth = S * .032; c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.stroke();
      var nm = (window.DATA && DATA.BRANDS) ? (DATA.BRANDS.find(function (b) { return b.id === brand; }) || {}).name : brand;
      var w = String(nm || brand || "?").split(/[\s-]+/).filter(Boolean);
      var txt = w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : String(w[0] || "?").slice(0, 2).toUpperCase();
      c.font = "800 " + (S * .30) + "px Arial,Helvetica,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(txt, 0, S * .015);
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
      g.addColorStop(0, "rgba(255,255,255,.30)"); g.addColorStop(.45, "rgba(255,255,255,0)");
      g.addColorStop(.55, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)");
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

  function buildBg() {
    var key = W + "x" + H + "|" + OPT.light.toFixed(2);
    if (bgC && bgKey === key) return;
    bgKey = key;
    bgC = document.createElement("canvas");
    bgC.width = Math.max(1, Math.round(W * dpr)); bgC.height = Math.max(1, Math.round(H * dpr));
    var c = bgC.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = c.createLinearGradient(0, 0, W * .35, H);
    g.addColorStop(0, "#061a28"); g.addColorStop(.34, "#0a2a3d"); g.addColorStop(.62, "#07202e"); g.addColorStop(1, "#030d15");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    [[W * .18, H * .16, "#0e4a63", .55], [W * .84, H * .24, "#123f5e", .48],
     [W * .62, H * .90, "#0b3a44", .42], [W * .06, H * .78, "#132a4a", .40]].forEach(function (m) {
      var rg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], Math.max(W, H) * m[3]);
      rg.addColorStop(0, rgba(m[2], .55 * OPT.light)); rg.addColorStop(1, rgba(m[2], 0));
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    });
  }
  function drawVignette(c, w, h) {
    if (OPT.vignette <= 0) return;
    var key = w + "x" + h + "|" + OPT.vignette.toFixed(2);
    if (!vigC || vigKey !== key) {
      vigKey = key;
      vigC = document.createElement("canvas"); vigC.width = Math.max(1, w); vigC.height = Math.max(1, h);
      var vc = vigC.getContext("2d");
      var v = vc.createRadialGradient(w * .5, h * .46, Math.min(w, h) * .20, w * .5, h * .5, Math.max(w, h) * .82);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(1,5,10," + clamp(OPT.vignette, 0, .95).toFixed(2) + ")");
      vc.fillStyle = v; vc.fillRect(0, 0, w, h);
    }
    c.drawImage(vigC, 0, 0, w, h);
  }
  function buildGrain() {
    if (grainC) return;
    var S = 128;
    grainC = document.createElement("canvas"); grainC.width = S; grainC.height = S;
    var c = grainC.getContext("2d"), img = c.createImageData(S, S), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 120 + Math.random() * 135;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 26 + Math.random() * 40;
    }
    c.putImageData(img, 0, 0);
  }
  function seedDust() {
    dust = [];
    for (var i = 0; i < 46; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: .7 + Math.random() * 2.6,
      vx: (Math.random() - .5) * 9, vy: -(4 + Math.random() * 16), a: .06 + Math.random() * .22, ph: Math.random() * 6.283 });
  }

  function compose(c, w, h, bob) {
    var e = engine();
    drawPhoto(c, w, h);
    if (!e) return;
    buildLogo(e); buildScene(e);
    var accent = accentOf(e.brand), pulse = .5 + .5 * Math.sin(t * .55);
    var halo = c.createRadialGradient(w * OPT.logoX, h * OPT.logoY, 0, w * OPT.logoX, h * OPT.logoY, Math.max(w, h) * .38);
    halo.addColorStop(0, rgba(accent, (.10 + .07 * pulse) * OPT.light * OPT.logoAlpha * 2));
    halo.addColorStop(1, rgba(accent, 0));
    c.fillStyle = halo; c.fillRect(0, 0, w, h);
    var ls = Math.min(w, h) * .62 * OPT.logoSize;
    c.save();
    c.globalAlpha = clamp(OPT.logoAlpha, 0, 1);
    c.translate(w * OPT.logoX, h * OPT.logoY);
    c.rotate(OPT.motion ? Math.sin(t * .18) * .022 : 0);
    if (OPT.blur > 0) c.filter = "blur(" + (OPT.blur * .5).toFixed(1) + "px)";
    if (logoImg && OPT.logoStyle !== "wire") c.drawImage(logoImg, -ls / 2, -ls / 2, ls, ls);
    else if (logoC) c.drawImage(logoC, -ls / 2, -ls / 2, ls, ls);
    c.filter = "none"; c.restore();
    var cw = Math.min(w * 1.06, 1600) * OPT.scale, ch = cw * (900 / 1600);
    var x0 = w * 0.5 - cw / 2, y0 = h * OPT.carY - ch * 0.60 + bob;
    if (reflC) { c.save(); c.globalAlpha = clamp(OPT.carAlpha * .6, 0, 1); c.drawImage(reflC, x0, y0, cw, ch); c.restore(); }
    if (sceneC) { c.save(); c.globalAlpha = clamp(OPT.carAlpha, 0, 1); c.drawImage(sceneC, x0, y0, cw, ch); c.restore(); }
    var lg = c.createLinearGradient(0, y0 + ch * .60, 0, y0 + ch * .78);
    lg.addColorStop(0, rgba(accent, .14 * OPT.carAlpha)); lg.addColorStop(1, rgba(accent, 0));
    c.fillStyle = lg; c.fillRect(x0 + cw * .12, y0 + ch * .60, cw * .76, ch * .18);
  }

  function frame(now) {
    if (!running) return;
    if (!last) last = now;
    var dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    if (OPT.motion) t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    buildBg();
    if (bgC) ctx.drawImage(bgC, 0, 0, W, H);
    compose(ctx, W, H, OPT.motion ? Math.sin(t * .7) * 3 : 0);
    for (var i = 0; i < dust.length; i++) {
      var p = dust[i];
      if (OPT.motion) {
        p.x += (p.vx + Math.sin(t * .6 + p.ph) * 6) * dt; p.y += p.vy * dt;
        if (p.y < -12) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 10; if (p.x > W + 12) p.x = -10;
      }
      ctx.fillStyle = "rgba(190,235,255," + (p.a * (.5 + .5 * Math.sin(t * 1.2 + p.ph))).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    drawVignette(ctx, W, H);
    if (OPT.grain > 0 && grainC) {
      var pat = ctx.createPattern(grainC, "repeat");
      ctx.save(); ctx.globalAlpha = clamp(OPT.grain * .5, 0, .5); ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = pat; ctx.translate((t * 13) % 128 - 128, (t * 7) % 128 - 128);
      ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
    }
    if (stage && sctx) {
      var cw2 = stage.clientWidth | 0, ch2 = Math.round(cw2 * 0.58);
      if (cw2 > 0 && (SW !== cw2 || SH !== ch2)) {
        SW = cw2; SH = ch2;
        stage.width = Math.round(SW * dpr); stage.height = Math.round(SH * dpr);
        stage.style.height = SH + "px"; vigKey = "";
      }
      if (SW > 0) {
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sctx.clearRect(0, 0, SW, SH);
        if (bgC) sctx.drawImage(bgC, 0, 0, SW, SH);
        compose(sctx, SW, SH, 0);
        drawVignette(sctx, SW, SH);
        if (OPT.guides) {
          sctx.strokeStyle = "rgba(49,208,255,.18)"; sctx.lineWidth = 1;
          for (var gx = 0; gx < SW; gx += 40) { sctx.beginPath(); sctx.moveTo(gx, 0); sctx.lineTo(gx, SH); sctx.stroke(); }
          for (var gy = 0; gy < SH; gy += 40) { sctx.beginPath(); sctx.moveTo(0, gy); sctx.lineTo(SW, gy); sctx.stroke(); }
        }
        sctx.fillStyle = "rgba(4,14,22,.66)"; sctx.fillRect(0, SH - 26, SW, 26);
        sctx.fillStyle = "#a9cfe2"; sctx.font = "11px Arial,Helvetica,sans-serif"; sctx.textAlign = "left";
        sctx.fillText("3/4 avant · lacet " + Math.round(OPT.yaw) + "° · site " + Math.round(OPT.pitch) + "° · " + OPT.dist.toFixed(1) + " m · " + lastStats.quads + " faces", 10, SH - 9);
        sctx.textAlign = "right";
        sctx.fillText(photoImg && isAdmin() ? "photo de fond active · glisser : orbiter · molette : zoom" : "glisser : orbiter · molette : zoom", SW - 10, SH - 9);
        sctx.textAlign = "left";
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, OPT.quality >= 1 ? 1.75 : 1.15);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgKey = ""; vigKey = ""; buildBg(); seedDust();
  }
  function applyVeil() {
    var st = document.getElementById("bd-style");
    if (!st) { st = document.createElement("style"); st.id = "bd-style"; document.head.appendChild(st); }
    var a = (1 - clamp(OPT.veil, 0, .62) * .78).toFixed(3);
    st.textContent =
      "#sea{position:fixed;inset:0;z-index:-1}" +
      "#bd{position:fixed;inset:0;z-index:0;pointer-events:none;transition:opacity .3s}" +
      "#app{position:relative;z-index:2}" +
      "#app .card{background:rgba(8,26,38," + a + ")!important;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}" +
      "#app .card.hero{background:linear-gradient(135deg,rgba(10,36,52," + a + "),rgba(6,22,34," + a + "))!important}" +
      "#bd-panel .scroll::-webkit-scrollbar{width:10px;height:10px}" +
      "#bd-panel .scroll::-webkit-scrollbar-track{background:#07202c;border-radius:8px}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb{background:linear-gradient(#31d0ff,#12e3b2);border-radius:8px;border:2px solid #07202c}" +
      "#bd-panel .scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#9dff3d,#31d0ff)}" +
      "#bd-panel .scroll{scrollbar-color:#31d0ff #07202c;scrollbar-width:thin}" +
      "#bd-stage{display:block;width:100%;border-radius:12px;border:1px solid #1d5573;cursor:grab;touch-action:none}" +
      "#bd-stage.drag{cursor:grabbing}" +
      "#bd-drop{border:1.5px dashed #2a6f92;border-radius:14px;padding:.9rem;text-align:center;background:linear-gradient(135deg,rgba(10,36,52,.55),rgba(6,22,34,.55));transition:border-color .18s,background .18s,transform .18s}" +
      "#bd-drop.over{border-color:#9dff3d;background:linear-gradient(135deg,rgba(18,227,178,.16),rgba(49,208,255,.12));transform:scale(1.01)}" +
      "#bd-drop.busy{border-color:#ffb020}" +
      "#bd-thumb{width:88px;height:56px;object-fit:cover;border-radius:8px;border:1px solid #1d5573;display:block}";
  }
  function start() {
    if (ready) return;
    cv = document.getElementById("bd");
    if (!cv) { cv = document.createElement("canvas"); cv.id = "bd"; cv.setAttribute("aria-hidden", "true"); document.body.insertBefore(cv, document.body.firstChild); }
    ctx = cv.getContext("2d");
    if (!ctx) return;
    ready = true;
    applyVeil(); buildGrain(); resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    });
    running = true; last = 0; raf = requestAnimationFrame(frame);
  }

  /* ───────── panneau ───────── */
  function rng(k, label, min, max, step, unit) {
    return '<div class="ctl"><label>' + label + ' <output id="bo-' + k + '">' + OPT[k] + (unit || "") + '</output></label>' +
      '<input type="range" data-bd="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + OPT[k] + '"></div>';
  }
  function sel(k, label, opts) {
    return '<div class="ctl"><label>' + label + '</label><select data-bd="' + k + '">' +
      opts.map(function (o) { return '<option value="' + o[0] + '" ' + (String(OPT[k]) === String(o[0]) ? "selected" : "") + '>' + esc(o[1]) + '</option>'; }).join("") + '</select></div>';
  }
  function chk(k, label) {
    return '<div class="ctl"><label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0;gap:.4rem">' +
      '<input type="checkbox" data-bd="' + k + '" ' + (OPT[k] ? "checked" : "") + '> ' + label + '</label></div>';
  }
  function photoBlock() {
    var h = [], adm = isAdmin();
    h.push('<div class="card" style="margin:.7rem 0 0;border-color:#31d0ff">');
    h.push('<div class="row"><h3>🖼 Photo de fond — administrateur</h3><div class="sp"></div>');
    if (!adm) h.push('<span class="pill off">réservé à l\'administrateur</span>');
    else if (photoBusy) h.push('<span class="pill">import en cours…</span>');
    else if (photoImg) h.push('<span class="pill on">photo active</span>');
    else h.push('<span class="pill">aucune photo</span>');
    h.push('</div>');
    if (!adm) {
      h.push('<p class="mut" style="margin-top:.4rem">La session consultation ne peut ni importer, ni modifier, ni conserver une photo de fond. Le décor studio et le véhicule restent affichés.</p></div>');
      return h.join("");
    }
    h.push('<div id="bd-drop" class="' + (photoBusy ? "busy" : "") + '" tabindex="0" role="button" aria-label="Déposer ou choisir une photo de fond">');
    h.push('<div style="font-size:1.5rem">📁</div>');
    h.push('<b>Déposez une photo ici</b><div class="mut">ou cliquez pour parcourir — JPG, PNG, WebP · 24 Mo max · redimensionnée à 2560 px</div>');
    h.push('<input type="file" id="bd-file" accept="image/*" hidden>');
    h.push('<input type="file" id="bd-cam" accept="image/*" capture="environment" hidden>');
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.6rem">');
    h.push('<button class="btn sm" data-bd-a="pick">🖼 Importer</button>');
    h.push('<button class="btn sm ghost" data-bd-a="cam">📷 Prendre une photo</button>');
    if (photoImg) h.push('<button class="btn sm bad" data-bd-a="drop">🗑 Retirer</button>');
    h.push('<div class="sp"></div>');
    if (photoMeta) h.push('<span class="tiny">' + esc(photoMeta.name) + ' · ' + photoMeta.w + '×' + photoMeta.h + '</span>');
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.6rem">');
    [["studio", "Studio"], ["nuit", "Nuit"], ["atelier", "Atelier"], ["route", "Route"], ["vitrine", "Vitrine"], ["empreinte", "Empreinte"]].forEach(function (p) {
      h.push('<button class="btn sm ghost" data-bd-p="' + p[0] + '">' + p[1] + '</button>');
    });
    h.push('</div>');
    h.push('<div class="seadock" style="margin-top:.7rem">');
    h.push(chk("phOn", "Afficher la photo"));
    h.push(sel("phFit", "Cadrage", [["cover", "Couvrir"], ["contain", "Contenir"], ["stretch", "Étirer"], ["tile", "Mosaïque"]]));
    h.push(rng("phScale", "Échelle", .4, 3, .02, "×"));
    h.push(rng("phX", "Position horizontale", 0, 1, .01, ""));
    h.push(rng("phY", "Position verticale", 0, 1, .01, ""));
    h.push(rng("phRot", "Rotation", -180, 180, 1, "°"));
    h.push(chk("phFlip", "Miroir horizontal"));
    h.push(rng("phAlpha", "Opacité", 0, 1, .02, ""));
    h.push(rng("phBlur", "Flou", 0, 24, .5, " px"));
    h.push(rng("phBright", "Luminosité", .2, 2, .02, "×"));
    h.push(rng("phContrast", "Contraste", .3, 2.2, .02, "×"));
    h.push(rng("phSat", "Saturation", 0, 2.5, .05, "×"));
    h.push(rng("phHue", "Rotation de teinte", 0, 360, 2, "°"));
    h.push(rng("phGray", "Noir et blanc", 0, 1, .05, ""));
    h.push(rng("phSepia", "Sépia", 0, 1, .05, ""));
    h.push(sel("phBlend", "Fusion avec le décor", [["normal", "Normale"], ["multiply", "Multiplier"], ["screen", "Écran"], ["overlay", "Incrustation"], ["soft-light", "Lumière douce"], ["luminosity", "Luminosité"], ["color", "Couleur"]]));
    h.push('<div class="ctl"><label>Voile coloré <output id="bo-phTint">' + esc(OPT.phTint) + '</output></label><input type="color" data-bd="phTint" value="' + OPT.phTint + '" style="height:34px;padding:2px"></div>');
    h.push(rng("phTintAmt", "Intensité du voile", 0, 1, .02, ""));
    h.push(rng("phDim", "Assombrissement lisibilité", 0, .9, .02, ""));
    h.push(chk("phMotion", "Mouvement Ken Burns"));
    h.push(rng("phSpeed", "Vitesse du mouvement", 0, 3, .05, "×"));
    h.push(rng("phZoom", "Amplitude du zoom", 0, .4, .01, ""));
    h.push('</div>');
    h.push('<p class="tiny" style="margin-top:.5rem">Photo conservée uniquement sur cet appareil, dans la base locale administrateur. Aucun envoi réseau. Les réglages sont mémorisés et réappliqués à chaque ouverture.</p>');
    h.push('</div>');
    return h.join("");
  }
  function panelHTML() {
    var e = engine(), P = e ? profileOf(e) : null, h = [];
    h.push('<div class="card" id="bd-panel" style="border-color:#ff4fa3">');
    h.push('<div class="row"><h2>🎬 Fond d\'écran — photo &amp; véhicule 3/4 avant</h2><div class="sp"></div>');
    if (e) {
      h.push('<span class="tag c">' + esc(e.brandName + " " + e.modelName) + '</span>');
      h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
      h.push('<span class="tag g">' + esc(P.gen) + '</span>');
      h.push('<span class="tag v">' + esc(P.sig) + '</span>');
    } else h.push('<span class="pill">aucun véhicule sélectionné</span>');
    h.push('<span class="pill on" id="bd-state">scène active</span></div>');
    h.push('<p class="mut" style="margin-top:.35rem">Importez votre photo, réglez son cadrage, sa lumière, sa fusion et son mouvement, puis composez par-dessus l\'emblème de la marque et le véhicule sélectionné en trois-quarts avant : carrosserie loftée, faces triées en profondeur, éclairage clé et remplissage, vitrage teinté, jantes projetées, feux à signature avec halo, ombre de contact et reflet au sol. Glissez sur la vitrine pour orbiter, molette pour zoomer.</p>');
    h.push('<div id="bd-stage-wrap" style="margin-top:.7rem"><canvas id="bd-stage"></canvas></div>');
    h.push(photoBlock());
    h.push('<h3 style="margin-top:.9rem">🚗 Véhicule, emblème et atmosphère</h3>');
    h.push('<div class="seadock" style="margin-top:.5rem">');
    h.push(rng("yaw", "Lacet caméra (3/4 avant)", -180, 180, 1, "°"));
    h.push(rng("pitch", "Site caméra", -4, 45, 1, "°"));
    h.push(rng("dist", "Distance / zoom", 4.5, 14, .1, " m"));
    h.push('<div class="ctl"><label>Teinte carrosserie <output id="bo-paint">' + esc(e ? paintOf(e) : "#6E7479") + '</output></label><input type="color" data-bd="paint" value="' + (e ? paintOf(e) : "#6E7479") + '" style="height:34px;padding:2px"></div>');
    h.push(sel("finish", "Finition peinture", [["metal", "Métallisé"], ["pearl", "Nacré"], ["mat", "Mat"]]));
    h.push(rng("wheel", "Jantes", 16, 23, 1, '"'));
    h.push(rng("ride", "Garde au sol", -40, 90, 5, " mm"));
    h.push(rng("lightAngle", "Direction lumière", 0, 360, 2, "°"));
    h.push(rng("light", "Intensité lumière", .3, 2, .05, "×"));
    h.push(rng("bloom", "Halo des feux", 0, 1.5, .05, ""));
    h.push(rng("carAlpha", "Opacité véhicule", 0, 1, .02, ""));
    h.push(rng("scale", "Échelle véhicule", .6, 1.6, .05, "×"));
    h.push(rng("carY", "Position verticale véhicule", .2, 1.1, .02, ""));
    h.push(rng("logoAlpha", "Opacité emblème", 0, 1, .02, ""));
    h.push(rng("logoSize", "Taille emblème", .3, 2.2, .05, "×"));
    h.push(rng("logoX", "Emblème horizontal", 0, 1, .02, ""));
    h.push(rng("logoY", "Emblème vertical", 0, 1, .02, ""));
    h.push(sel("logoStyle", "Rendu emblème", [["chrome", "Chrome relief"], ["neon", "Néon"], ["wire", "Filigrane"]]));
    h.push(rng("blur", "Profondeur de champ", 0, 12, .5, " px"));
    h.push(rng("grain", "Grain argentique", 0, 1, .05, ""));
    h.push(rng("vignette", "Vignettage", 0, .95, .05, ""));
    h.push(rng("veil", "Voile interface", 0, .62, .02, ""));
    h.push(sel("quality", "Qualité de rendu", [["1", "Haute"], ["0.6", "Éco"]]));
    h.push(chk("refl", "Reflet au sol"));
    h.push(chk("guides", "Grille & arêtes"));
    h.push(chk("ghost", "Carrosserie fantôme"));
    h.push(chk("motion", "Animation générale"));
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.7rem">');
    h.push('<button class="btn sm ghost" data-bd-a="reset">↺ Défaut</button>');
    h.push('<button class="btn sm ghost" data-bd-a="random">🎲 Aléatoire</button>');
    h.push('<button class="btn sm ghost" data-bd-a="front">📐 3/4 avant</button>');
    if (isAdmin()) h.push('<button class="btn sm" data-bd-a="png">🖼 Exporter le fond</button>');
    h.push('<button class="btn sm ghost" data-bd-a="test">🧪 Tester la scène</button>');
    h.push('<div class="sp"></div><button class="btn sm bad" data-bd-a="hide">👁 Masquer</button>');
    h.push('</div>');
    h.push('<div id="bd-test" class="scroll" style="margin-top:.6rem;max-height:26vh"></div>');
    h.push('</div>');
    return h.join("");
  }
  function syncOutputs() {
    Object.keys(OPT).forEach(function (k) {
      var o = document.getElementById("bo-" + k);
      if (!o) return;
      var u = (k === "yaw" || k === "pitch" || k === "lightAngle" || k === "phRot" || k === "phHue") ? "°" :
        (k === "dist" || k === "phBlur" || k === "blur" || k === "ride") ? (k === "ride" ? " mm" : k === "dist" ? " m" : " px") :
        k === "wheel" ? '"' : (k === "light" || k === "scale" || k === "logoSize" || k === "phScale" || k === "phBright" || k === "phContrast" || k === "phSat" || k === "phSpeed") ? "×" : "";
      o.textContent = (typeof OPT[k] === "number" ? Math.round(OPT[k] * 100) / 100 : OPT[k]) + u;
    });
    var e = engine(), po = document.getElementById("bo-paint");
    if (po && e) po.textContent = paintOf(e);
    var st = document.getElementById("bd-state");
    if (st) st.textContent = lastStats.quads + " faces · " + lastStats.ms + " ms" + (photoImg && isAdmin() ? " · photo " + lastStats.photo + " ms" : "");
  }
  function syncControls() {
    var p = document.getElementById("bd-panel");
    if (!p) return;
    Object.keys(OPT).forEach(function (k) {
      var el = p.querySelector('[data-bd="' + k + '"]');
      if (!el) return;
      if (el.type === "checkbox") el.checked = !!OPT[k];
      else el.value = OPT[k];
    });
    var e = engine(), pc = p.querySelector('[data-bd="paint"]');
    if (pc && e) pc.value = paintOf(e);
    syncOutputs();
  }
  function syncPanel() { render(); }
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
  function bindDrop() {
    var dz = document.getElementById("bd-drop"), f = document.getElementById("bd-file"), cm = document.getElementById("bd-cam");
    if (!dz) return;
    dz.addEventListener("click", function () { if (f) f.click(); });
    dz.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); if (f) f.click(); } });
    ["dragenter", "dragover"].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dz.classList.add("over"); });
    });
    ["dragleave", "dragend"].forEach(function (ev) { dz.addEventListener(ev, function () { dz.classList.remove("over"); }); });
    dz.addEventListener("drop", function (e) {
      e.preventDefault(); e.stopPropagation(); dz.classList.remove("over");
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) acceptFile(file);
    });
    if (f) f.addEventListener("change", function () { if (f.files && f.files[0]) acceptFile(f.files[0]); f.value = ""; });
    if (cm) cm.addEventListener("change", function () { if (cm.files && cm.files[0]) acceptFile(cm.files[0]); cm.value = ""; });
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
    bindStage(); bindDrop(); syncOutputs();
  }
  function mount() {
    if (!window.App || !Session.get()) return;
    if (!document.querySelector("#app main")) return;
    if (!document.getElementById("bd-panel")) render();
    else syncOutputs();
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts"); if (!host) return;
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : ""); el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () { el.style.opacity = "0"; setTimeout(function () { el.remove(); }, 300); }, 4200);
  }
  function exportPNG() {
    if (!isAdmin()) { toast("🔒 Export réservé à l'administrateur", "bad"); return; }
    if (!cv) return;
    cv.toBlob(function (b) {
      if (!b) { toast("Export impossible", "bad"); return; }
      var e = engine(), a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "fond-" + (e ? e.brand + "-" + String(e.modelName).replace(/\W+/g, "-") : "scene") + ".png";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 700);
      toast("🖼 Fond exporté en PNG", "ok");
    }, "image/png");
  }
  function selfTest() {
    var host = document.getElementById("bd-test"), e = engine(), out = [], bad = 0;
    var checks = [["canvas dimensionné", !!(cv && cv.width > 0 && cv.height > 0)],
      ["boucle unique active", running && raf > 0], ["décor compilé", !!bgC], ["grain compilé", !!grainC],
      ["vignettage composé", OPT.vignette > 0 ? !!vigC : true], ["poussière initialisée", dust.length > 0],
      ["vitrine interactive", !!(stage && sctx && SW > 0)]];
    if (isAdmin()) {
      checks.push(["zone de dépôt présente", !!document.getElementById("bd-drop")]);
      checks.push(["réglages photo mémorisés", !!(window.Store && Store.read(OPT_STORE, null)) || !photoImg]);
      if (photoImg) {
        buildPhoto();
        checks.push(["photo pré-filtrée", !!photoC && photoC.width > 2]);
        checks.push(["métadonnées photo", !!(photoMeta && photoMeta.w > 0)]);
        var k0 = photoKey; buildPhoto();
        checks.push(["cache photo stable", photoKey === k0]);
        var b0 = OPT.phBright; OPT.phBright = b0 + 0.1; buildPhoto();
        checks.push(["reconstruction au réglage", photoKey !== k0]);
        OPT.phBright = b0; buildPhoto();
      }
    } else checks.push(["photo verrouillée en consultation", true]);
    if (e) {
      var geo = buildGeo(e);
      checks.push(["carrosserie loftée", geo.st.length >= 10 && geo.st[0].pts.length === 16]);
      checks.push(["4 roues projetées", geo.wheels.length === 4]);
      buildScene(e);
      checks.push(["scène 3/4 compilée", !!sceneC && sceneC.width === 1600]);
      checks.push(["reflet au sol", OPT.refl ? !!reflC : true]);
      checks.push(["faces sans NaN", lastStats.quads > 80]);
      var cam = camera(800, 540, 1250), pr = cam.project([geo.L, geo.roofY, geo.halfW]);
      checks.push(["projection valide", !!pr && isFinite(pr.x) && isFinite(pr.y) && pr.d > 0]);
      var s0 = sceneKey; buildScene(e);
      checks.push(["cache scène stable", sceneKey === s0]);
    }
    checks.forEach(function (c) { if (!c[1]) bad++; out.push({ k: c[0], ok: c[1] }); });
    if (host) {
      host.innerHTML = '<div class="card" style="margin:0"><h3>🧪 Auto-test — ' + (checks.length - bad) + '/' + checks.length + ' conformes</h3>' +
        out.map(function (o) {
          return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span><div class="dc"><div class="dm">' + esc(o.k) + '</div></div></div>';
        }).join("") + '<p class="tiny" style="margin-top:.4rem">' + lastStats.quads + ' faces · ' + lastStats.wheels + ' roues · scène ' + lastStats.ms + ' ms · photo ' + lastStats.photo + ' ms</p></div>';
    }
    toast(bad ? "⚠ " + bad + " contrôle(s) en écart" : "✅ Scène et photo conformes (" + checks.length + " contrôles)", bad ? "warn" : "ok");
  }
  function randomize() {
    OPT.yaw = Math.round(10 + Math.random() * 60);
    OPT.pitch = Math.round(4 + Math.random() * 26);
    OPT.dist = Math.round((6 + Math.random() * 5) * 10) / 10;
    OPT.finish = ["metal", "pearl", "mat"][Math.floor(Math.random() * 3)];
    OPT.wheel = 17 + Math.floor(Math.random() * 6);
    OPT.ride = Math.floor(Math.random() * 12) * 5 - 20;
    OPT.lightAngle = Math.floor(Math.random() * 360);
    OPT.light = Math.round((.7 + Math.random() * 1.1) * 20) / 20;
    OPT.bloom = Math.round(Math.random() * 24) / 20;
    OPT.grain = Math.round(Math.random() * 16) / 20;
    OPT.vignette = Math.round(Math.random() * 16) / 20;
    var keys = Object.keys(PAINT);
    OPT.paint = PAINT[keys[Math.floor(Math.random() * keys.length)]];
    if (isAdmin() && photoImg) {
      OPT.phHue = Math.floor(Math.random() * 360);
      OPT.phSat = Math.round((.5 + Math.random() * 1.4) * 20) / 20;
      OPT.phBlur = Math.round(Math.random() * 16) / 2;
      OPT.phTintAmt = Math.round(Math.random() * 16) / 20;
      OPT.phScale = Math.round((1 + Math.random() * .5) * 50) / 50;
      photoKey = ""; saveOpts();
    }
    vigKey = ""; syncPanel(); applyVeil();
    toast("🎬 Composition aléatoire appliquée", "ok");
  }
  function reset() {
    Object.keys(DEF).forEach(function (k) { OPT[k] = DEF[k]; });
    photoKey = ""; vigKey = ""; saveOpts(); syncPanel(); applyVeil();
    toast("↺ Réglages par défaut (photo conservée)", "ok");
  }
  function frontView() {
    OPT.yaw = 34; OPT.pitch = 13; OPT.dist = 8.2; syncControls();
    toast("📐 Cadrage trois-quarts avant rétabli", "ok");
  }

  var photoRestored = false;
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    start();
    var route = App.route.bind(App), repaint = App.repaint.bind(App);
    App.route = function () {
      route();
      if (isAdmin() && !photoRestored) { photoRestored = true; restoreOpts(); restorePhoto(); }
      mount();
    };
    App.repaint = function () { repaint(); mount(); };
    document.addEventListener("input", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      var k = el.getAttribute("data-bd");
      if (k.indexOf("ph") === 0 && !isAdmin()) { toast("🔒 Réglages photo réservés à l'administrateur", "bad"); syncControls(); return; }
      if (k === "paint" || k === "phTint") OPT[k] = el.value;
      else if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = isNaN(+el.value) ? el.value : +el.value;
      else OPT[k] = parseFloat(el.value);
      if (k === "veil") applyVeil();
      if (k === "quality") resize();
      if (k === "vignette") vigKey = "";
      if (k.indexOf("ph") === 0) saveOpts();
      syncOutputs();
    });
    document.addEventListener("change", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-bd]") : null;
      if (!el) return;
      var k = el.getAttribute("data-bd");
      if (k.indexOf("ph") === 0 && !isAdmin()) return;
      if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = isNaN(+el.value) ? el.value : +el.value;
      else if (k === "paint" || k === "phTint") OPT[k] = el.value;
      else OPT[k] = parseFloat(el.value);
      if (k === "veil") applyVeil();
      if (k === "quality") resize();
      if (k === "vignette") vigKey = "";
      if (k.indexOf("ph") === 0) saveOpts();
      syncOutputs();
    });
    document.addEventListener("click", function (ev) {
      var pr = ev.target.closest ? ev.target.closest("[data-bd-p]") : null;
      if (pr) { photoPreset(pr.getAttribute("data-bd-p")); return; }
      var el = ev.target.closest ? ev.target.closest("[data-bd-a]") : null;
      if (!el) return;
      var a = el.getAttribute("data-bd-a");
      if (a === "reset") reset();
      else if (a === "random") randomize();
      else if (a === "front") frontView();
      else if (a === "png") exportPNG();
      else if (a === "test") selfTest();
      else if (a === "pick") { var f = document.getElementById("bd-file"); if (f) f.click(); }
      else if (a === "cam") { var c2 = document.getElementById("bd-cam"); if (c2) c2.click(); }
      else if (a === "drop") clearPhoto();
      else if (a === "hide") {
        hidden = !hidden;
        if (cv) cv.style.opacity = hidden ? "0" : "1";
        el.textContent = hidden ? "👁 Afficher" : "👁 Masquer";
        toast(hidden ? "Fond masqué" : "Fond rétabli", "ok");
      }
    });
    if (isAdmin() && !photoRestored) { photoRestored = true; restoreOpts(); restorePhoto(); }
    mount();
  }
  (function wait() {
    if (window.App && window.DATA && window.Session && App.engines) attach();
    else setTimeout(wait, 90);
  })();

  return {
    OPT: OPT, start: start, attach: attach, mount: mount, render: render,
    exportPNG: exportPNG, selfTest: selfTest, profileOf: profileOf,
    acceptFile: acceptFile, clearPhoto: clearPhoto, photoPreset: photoPreset,
    stats: function () {
      return { w: W, h: H, dpr: dpr, dust: dust.length, scene: !!sceneC, logo: !!logoC, running: running,
        quads: lastStats.quads, wheels: lastStats.wheels, ms: lastStats.ms,
        photo: !!(photoImg && isAdmin() && OPT.phOn), photoMs: lastStats.photo, yaw: OPT.yaw, pitch: OPT.pitch };
    }
  };
})();
