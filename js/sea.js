"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FOND D'ÉCRAN — CASCADE D'EAU VIVE + BULLES COLORÉES ANIMÉES (canvas 2D)
   Scène composée en couches :
     · décor pré-rendu : falaises rocheuses stratifiées, lèvre de chute,
       halo lumineux, ciel de sous-bois (teinte réglable)
     · chute : nappe de filaments ondulants accélérés par la gravité
     · eau vive : traits de gouttes à vitesse croissante (v = g·t)
     · impact : mousse bouillonnante, ondes concentriques, éclaboussures
     · brume : embruns ascendants dérivant avec le vent
     · bassin : surface ondulée, reflet étiré de la chute, vaguelettes,
       rochers de premier plan cernés de mousse
     · BULLES COLORÉES : sphères lumineuses multicolores qui montent,
       oscillent et dérivent en arrière-plan ; leur densité suit
       « Densité des filaments », leur taille/abondance suit
       « Mousse & écume », leur éclat suit « Brume & lumière », leur
       palette suit « Teinte de l'eau », leur mouvement suit
       « Vitesse du courant » et « Dérive des embruns ».
     · vignette + grain (CSS) pour la profondeur
   Couleurs émises en syntaxe CSS classique à virgules (hsl / hsla),
   seule forme acceptée par addColorStop sur tous les navigateurs.
   API conservée : start / set / get / reset / random / exportPNG.
   ══════════════════════════════════════════════════════════════════════ */
var Sea = (function () {
  var DEF = { speed: 1, amp: 1, density: 1, glow: .8, depth: .55, hue: 196, foam: .7, drift: .4, quality: 1 };
  var cfg = Object.assign({}, DEF, Store.read(CONFIG.K.sea, {}) || {});
  var cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0, running = false;
  var reduce = false;
  var bg = null;
  var strands = [], drops = [], sprays = [], ripples = [], foams = [], rocks = [], bubbles = [];
  var lipY = 0, basinY = 0, cx1 = 0, cx2 = 0;

  function srnd(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  function hsl(h, s, l) { return "hsl(" + Math.round(h) + ", " + Math.round(s) + "%, " + Math.round(l) + "%)"; }
  function hsla(h, s, l, a) { return "hsla(" + Math.round(h) + ", " + Math.round(s) + "%, " + Math.round(l) + "%, " + a + ")"; }

  function geom() {
    lipY = Math.round(H * 0.20);
    basinY = Math.round(H * (0.68 + cfg.depth * 0.14));
    cx1 = Math.round(W * 0.30);
    cx2 = Math.round(W * 0.72);
  }

  function rockFace(c, x0, x1, topY, botY, hue, r, mirror) {
    var pts = [], n = 14, i;
    for (i = 0; i <= n; i++) {
      var f = i / n;
      var base = x0 + (x1 - x0) * f;
      var jag = (r() - .5) * Math.max(18, W * 0.05) * (1 - Math.abs(f - .5) * 1.1);
      pts.push([mirror ? base - Math.abs(jag) : base + Math.abs(jag), topY + (botY - topY) * f]);
    }
    c.beginPath();
    c.moveTo(mirror ? -20 : W + 20, topY - 30);
    for (i = 0; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.lineTo(mirror ? -20 : W + 20, botY + 40);
    c.closePath();
    var g = c.createLinearGradient(mirror ? x1 : x0, topY, mirror ? x0 : x1, botY);
    g.addColorStop(0, hsl(hue + 24, 14, 12 + cfg.glow * 4));
    g.addColorStop(.55, hsl(hue + 12, 16, 8 + cfg.depth * 3));
    g.addColorStop(1, hsl(hue, 20, 5 + cfg.depth * 2));
    c.fillStyle = g; c.fill();
    c.strokeStyle = hsla(hue + 30, 30, 40, .18);
    c.lineWidth = 1;
    for (i = 1; i < pts.length; i += 2) {
      c.beginPath();
      c.moveTo(pts[i][0], pts[i][1]);
      c.lineTo(pts[i][0] + (mirror ? -18 : 18), pts[i][1] + 26 + r() * 30);
      c.stroke();
    }
  }

  function ledge(c, hue, r) {
    c.beginPath();
    c.moveTo(cx1 - 30, lipY - 46);
    c.lineTo(cx1 + 10 + r() * 20, lipY - 6);
    c.lineTo(cx2 - 10 - r() * 20, lipY - 4);
    c.lineTo(cx2 + 30, lipY - 48);
    c.lineTo(cx2 + 60, -10);
    c.lineTo(cx1 - 60, -10);
    c.closePath();
    var g = c.createLinearGradient(0, -10, 0, lipY);
    g.addColorStop(0, hsl(hue + 20, 16, 14 + cfg.glow * 4));
    g.addColorStop(1, hsl(hue + 8, 18, 7 + cfg.depth * 3));
    c.fillStyle = g; c.fill();
    c.fillStyle = hsla(hue + 40, 60, 80, .18);
    c.fillRect(cx1, lipY - 6, cx2 - cx1, 4);
  }

  function buildBg() {
    if (!W || !H) return;
    bg = document.createElement("canvas");
    bg.width = Math.max(1, Math.round(W * dpr));
    bg.height = Math.max(1, Math.round(H * dpr));
    var c = bg.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var h = cfg.hue, r = srnd(20261219);
    var g = c.createLinearGradient(0, 0, W * .3, H);
    g.addColorStop(0, hsl(h + 24, 28, 9 + cfg.glow * 4));
    g.addColorStop(.5, hsl(h + 10, 24, 11 + cfg.depth * 4));
    g.addColorStop(1, hsl(h - 8, 30, 6 + cfg.depth * 3));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var rg = c.createRadialGradient((cx1 + cx2) / 2, lipY, 8, (cx1 + cx2) / 2, lipY, Math.max(W, H) * .62);
    rg.addColorStop(0, hsla(h + 12, 85, 72, (0.10 + cfg.glow * 0.10).toFixed(3)));
    rg.addColorStop(.5, hsla(h + 6, 70, 60, (0.04 + cfg.glow * 0.05).toFixed(3)));
    rg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    rockFace(c, -20, cx1 + 14, -10, H * .82, h, r, true);
    rockFace(c, cx2 - 14, W + 20, -10, H * .82, h, r, false);
    ledge(c, h, r);
    rocks = [];
    var rn = srnd(77);
    for (var i = 0; i < 3; i++) {
      var rw = W * (0.10 + rn() * 0.10);
      rocks.push({ x: W * (0.12 + i * 0.34) + (rn() - .5) * W * 0.06, y: basinY + H * (0.04 + rn() * 0.08), w: rw, h: rw * (0.42 + rn() * 0.22) });
    }
  }

  function makeBubble(seedAnywhere) {
    var off = (Math.random() * 160) - 80;
    return {
      x: Math.random() * W,
      y: seedAnywhere ? Math.random() * H : H + 20 + Math.random() * 60,
      r: 4 + Math.random() * 22 * (0.6 + cfg.foam * 0.5),
      vy: -(12 + Math.random() * 46),
      vx: (Math.random() - .5) * 26,
      hue: ((cfg.hue + off) % 360 + 360) % 360,
      a: 0.12 + Math.random() * 0.30,
      ph: Math.random() * 6.28,
      sp: 0.5 + Math.random() * 1.6
    };
  }
  function populateBubbles() {
    var n = Math.round((16 + 30 * cfg.density) * (0.5 + cfg.foam * 0.6));
    bubbles = [];
    for (var i = 0; i < n; i++) bubbles.push(makeBubble(true));
  }

  function populate() {
    var r = srnd(4242);
    var ns = Math.max(18, Math.round(70 * cfg.density));
    strands = [];
    for (var i = 0; i < ns; i++) strands.push({ f: r(), w: 4 + r() * 20, ph: r() * 6.28, sp: .6 + r() * 1.6, a: .18 + r() * .38 });
    var nd = Math.max(60, Math.round(260 * cfg.density));
    drops = [];
    for (var j = 0; j < nd; j++) drops.push({ x: cx1 + r() * (cx2 - cx1), y: lipY + r() * (basinY - lipY), v: 60 + r() * 260, len: 8 + r() * 34, a: .2 + r() * .55 });
    var np = Math.max(14, Math.round(70 * cfg.foam * cfg.density));
    sprays = [];
    for (var k = 0; k < np; k++) sprays.push({ x: cx1 + r() * (cx2 - cx1), y: basinY - r() * H * .22, r: 12 + r() * 46, vy: -(14 + r() * 46), vx: (r() - .5) * 30, a: .05 + r() * .12 });
    var nf2 = Math.max(24, Math.round(150 * cfg.foam));
    foams = [];
    for (var m = 0; m < nf2; m++) foams.push({ x: cx1 - 20 + r() * (cx2 - cx1 + 40), y: basinY - 4 + r() * 26, r: 2 + r() * 9, ph: r() * 6.28, sp: 2 + r() * 5 });
    ripples = [];
    populateBubbles();
  }

  function drawBasin() {
    var h = cfg.hue;
    var g = ctx.createLinearGradient(0, basinY, 0, H);
    g.addColorStop(0, hsl(h + 6, 48, 20 + cfg.glow * 6));
    g.addColorStop(.35, hsl(h, 52, 13 + cfg.depth * 4));
    g.addColorStop(1, hsl(h - 12, 56, 6 + cfg.depth * 3));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, basinY);
    for (var x = 0; x <= W; x += 12) {
      var y = basinY + Math.sin(x * 0.021 + t * 2.1) * (1.6 + cfg.amp * 1.6) + Math.sin(x * 0.007 - t * 1.3) * (1.2 + cfg.amp);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    var rg = ctx.createLinearGradient(0, basinY, 0, H);
    rg.addColorStop(0, hsla(h + 14, 90, 84, (0.22 + cfg.glow * 0.14).toFixed(3)));
    rg.addColorStop(.6, hsla(h + 8, 85, 76, (0.06 + cfg.glow * 0.05).toFixed(3)));
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(cx1 - 10, basinY, (cx2 - cx1) + 20, H - basinY);

    ctx.strokeStyle = hsla(h + 20, 90, 88, (0.10 + cfg.glow * 0.06).toFixed(3));
    ctx.lineWidth = 1;
    for (var i = 0; i < 26; i++) {
      var yy = basinY + 6 + i * ((H - basinY) / 26);
      var xx = ((i * 137 + t * 40 * cfg.speed) % (W + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(xx, yy + Math.sin(xx * .03 + t * 2) * 1.5);
      ctx.lineTo(xx + 26 + (i % 5) * 9, yy + Math.sin(xx * .03 + t * 2 + 1) * 1.5);
      ctx.stroke();
    }
  }

  function drawFall() {
    var h = cfg.hue, span = basinY - lipY, i;
    for (i = 0; i < strands.length; i++) {
      var s = strands[i];
      var x = cx1 + s.f * (cx2 - cx1) + Math.sin(t * s.sp * cfg.speed + s.ph) * (2 + cfg.amp * 3) * cfg.drift;
      var w = s.w * (0.7 + cfg.amp * 0.55);
      var g = ctx.createLinearGradient(0, lipY, 0, basinY);
      g.addColorStop(0, hsla(h + 26, 95, 92, (s.a * 0.45).toFixed(3)));
      g.addColorStop(.35, hsla(h + 16, 92, 88, (s.a * 0.85).toFixed(3)));
      g.addColorStop(1, hsla(h + 8, 96, 96, s.a.toFixed(3)));
      ctx.strokeStyle = g;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, lipY - 2);
      for (var y = lipY; y <= basinY; y += 14) {
        var f = (y - lipY) / Math.max(1, span);
        var wob = Math.sin(y * 0.035 + t * (3 + s.sp) * cfg.speed + s.ph) * (1.5 + f * 5) * cfg.amp;
        var spread = (s.f - .5) * f * (cx2 - cx1) * 0.10;
        ctx.lineTo(x + wob + spread, y);
      }
      ctx.stroke();
    }
    var veil = ctx.createLinearGradient(0, lipY, 0, basinY);
    veil.addColorStop(0, hsla(h + 18, 90, 90, (0.10 + cfg.glow * 0.06).toFixed(3)));
    veil.addColorStop(1, hsla(h + 10, 95, 96, (0.22 + cfg.glow * 0.10).toFixed(3)));
    ctx.fillStyle = veil;
    ctx.fillRect(cx1, lipY, cx2 - cx1, span);
  }

  function drawDrops(dt) {
    var h = cfg.hue, g = 900 * (0.6 + cfg.amp * 0.8);
    ctx.lineWidth = 1.6;
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      d.v += g * dt * cfg.speed;
      d.y += d.v * dt * cfg.speed;
      d.x += cfg.drift * 12 * dt * Math.sin(t * 2 + i);
      if (d.y > basinY) {
        d.y = lipY + Math.random() * 20;
        d.v = 60 + Math.random() * 240;
        d.x = cx1 + Math.random() * (cx2 - cx1);
        if (ripples.length < 90) ripples.push({ x: d.x, y: basinY + Math.random() * 10, r: 2, a: .35 + Math.random() * .3 });
        if (Math.random() < 0.35 && sprays.length < 260) sprays.push({ x: d.x, y: basinY - 4, r: 6 + Math.random() * 22, vy: -(40 + Math.random() * 110), vx: (Math.random() - .5) * 60, a: .06 + Math.random() * .12 });
        continue;
      }
      var len = d.len * (0.5 + d.v / 620);
      ctx.strokeStyle = hsla(h + 22, 96, 94, (d.a * (0.5 + cfg.glow * 0.4)).toFixed(3));
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + cfg.drift * 2, d.y - len);
      ctx.stroke();
    }
  }

  function drawImpact(dt) {
    var h = cfg.hue, i;
    for (i = 0; i < foams.length; i++) {
      var f = foams[i];
      var a = (0.30 + 0.30 * Math.abs(Math.sin(t * f.sp + f.ph))) * (0.5 + cfg.foam * 0.6);
      ctx.fillStyle = hsla(h + 26, 96, 96, Math.min(.85, a).toFixed(3));
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(t * f.sp * .7 + f.ph) * 3, f.y + Math.cos(t * f.sp * .5 + f.ph) * 2, f.r * (0.8 + cfg.amp * 0.35), 0, 6.283);
      ctx.fill();
    }
    ctx.strokeStyle = hsla(h + 20, 95, 92, .55);
    ctx.lineWidth = 1.2;
    for (i = ripples.length - 1; i >= 0; i--) {
      var rp = ripples[i];
      rp.r += (34 + cfg.amp * 30) * dt * cfg.speed;
      rp.a -= 0.55 * dt;
      if (rp.a <= 0) { ripples.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, rp.a);
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.32, 0, 0, 6.283);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    var band = ctx.createLinearGradient(0, basinY - 16, 0, basinY + 22);
    band.addColorStop(0, hsla(h + 24, 96, 96, 0));
    band.addColorStop(.5, hsla(h + 24, 96, 96, (0.35 + cfg.foam * 0.3).toFixed(3)));
    band.addColorStop(1, hsla(h + 24, 96, 96, 0));
    ctx.fillStyle = band;
    ctx.fillRect(cx1 - 26, basinY - 16, (cx2 - cx1) + 52, 38);
  }

  function drawSpray(dt) {
    var h = cfg.hue;
    for (var i = sprays.length - 1; i >= 0; i--) {
      var s = sprays[i];
      s.y += s.vy * dt * cfg.speed;
      s.x += (s.vx + cfg.drift * 46) * dt;
      s.r += 8 * dt;
      s.a -= 0.10 * dt;
      if (s.a <= 0 || s.y < lipY - 40) {
        if (i < Math.round(70 * cfg.foam * cfg.density)) {
          s.x = cx1 + Math.random() * (cx2 - cx1);
          s.y = basinY - Math.random() * 12;
          s.r = 8 + Math.random() * 26;
          s.vy = -(30 + Math.random() * 90);
          s.vx = (Math.random() - .5) * 50;
          s.a = .05 + Math.random() * .13;
        } else { sprays.splice(i, 1); }
        continue;
      }
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, hsla(h + 22, 96, 96, (s.a * (0.6 + cfg.glow)).toFixed(3)));
      g.addColorStop(1, hsla(h + 22, 96, 96, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.283);
      ctx.fill();
    }
  }

  function drawBubbles(dt) {
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      var spd = cfg.speed * (reduce ? 0.3 : 1);
      b.y += b.vy * dt * spd;
      b.x += (b.vx + Math.sin(t * b.sp + b.ph) * 20 + cfg.drift * 34) * dt * spd;
      if (b.y < -40 || b.x < -50 || b.x > W + 50) {
        var nb = makeBubble(false);
        bubbles[i] = nb;
        continue;
      }
      var alpha = b.a * (0.55 + cfg.glow * 0.5);
      var hx = b.x - b.r * 0.35, hy = b.y - b.r * 0.35;
      var g = ctx.createRadialGradient(hx, hy, b.r * 0.1, b.x, b.y, b.r);
      g.addColorStop(0, hsla(b.hue, 90, 86, Math.min(.9, alpha * 1.4).toFixed(3)));
      g.addColorStop(.55, hsla(b.hue, 85, 66, (alpha * 0.5).toFixed(3)));
      g.addColorStop(1, hsla(b.hue, 80, 55, (alpha * 0.85).toFixed(3)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = hsla(b.hue, 90, 80, Math.min(.85, alpha * 1.2).toFixed(3));
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = hsla(b.hue, 100, 92, Math.min(.9, alpha * 1.6).toFixed(3));
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(1.2, b.r * 0.18), 0, 6.283);
      ctx.fill();
    }
  }

  function drawForeground() {
    var h = cfg.hue;
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i];
      var g = ctx.createLinearGradient(r.x, r.y - r.h, r.x, r.y + r.h * .4);
      g.addColorStop(0, hsl(h + 26, 14, 16 + cfg.glow * 4));
      g.addColorStop(1, hsl(h + 6, 18, 5));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(r.x - r.w / 2, r.y + r.h * .4);
      ctx.quadraticCurveTo(r.x - r.w * .3, r.y - r.h, r.x, r.y - r.h * .8);
      ctx.quadraticCurveTo(r.x + r.w * .34, r.y - r.h * .9, r.x + r.w / 2, r.y + r.h * .4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hsla(h + 26, 95, 95, (0.30 + cfg.foam * 0.3).toFixed(3));
      for (var k = 0; k < 12; k++) {
        var bx = r.x - r.w / 2 + (k / 11) * r.w;
        var by = r.y + r.h * .34 + Math.sin(t * 3 + k) * 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + Math.abs(Math.sin(t * 4 + k)) * 3.5, 0, 6.283);
        ctx.fill();
      }
    }
  }

  function drawVignette() {
    var v = ctx.createRadialGradient(W * .5, H * .46, Math.min(W, H) * .18, W * .5, H * .5, Math.max(W, H) * .80);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(2,8,16," + (0.42 + cfg.depth * 0.30).toFixed(3) + ")");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  function frame(now) {
    if (!running) return;
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    t += dt * (reduce ? 0.25 : 1) * (0.5 + cfg.speed * 0.7);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    else { ctx.fillStyle = "#04121f"; ctx.fillRect(0, 0, W, H); }
    drawBasin();
    drawFall();
    drawDrops(dt);
    drawImpact(dt);
    drawSpray(dt);
    drawForeground();
    drawBubbles(dt);
    drawVignette();
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, cfg.quality >= 1 ? 2 : 1.25);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    geom();
    buildBg();
    populate();
  }

  function start() {
    cv = document.getElementById("sea");
    if (!cv) return;
    ctx = cv.getContext("2d", { alpha: false });
    if (!ctx) return;
    try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { reduce = false; }
    resize();
    if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    });
  }

  function set(k, v) {
    cfg[k] = v;
    Store.write(CONFIG.K.sea, cfg);
    if (k === "density" || k === "foam") populate();
    if (k === "hue") populateBubbles();
    if (k === "depth" || k === "glow" || k === "quality") resize();
  }
  function reset() { cfg = Object.assign({}, DEF); Store.write(CONFIG.K.sea, cfg); resize(); }
  function random() {
    cfg = {
      speed: .6 + Math.random() * 1.6,
      amp: .6 + Math.random() * 1.6,
      density: .6 + Math.random() * 1.4,
      glow: .45 + Math.random() * .9,
      depth: .25 + Math.random() * .75,
      hue: 160 + Math.random() * 70,
      foam: .35 + Math.random() * 1.1,
      drift: Math.random() * 1.4,
      quality: Math.random() < .7 ? 1 : 0.6
    };
    Store.write(CONFIG.K.sea, cfg);
    resize();
  }
  function exportPNG() {
    if (!cv) return false;
    var a = document.createElement("a");
    a.href = cv.toDataURL("image/png");
    a.download = "techkevin2026-cascade-eau-vive.png";
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); }, 400);
    return true;
  }

  return { start: start, set: set, get: function () { return Object.assign({}, cfg); }, reset: reset, random: random, exportPNG: exportPNG, DEF: DEF };
})();
