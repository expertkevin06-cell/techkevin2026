"use strict";
/* ══════════════════════════════════════════════════════════════════════
   SPÉCIFICATIONS CONSTRUCTEUR PAR MOTORISATION & PUISSANCE
   · Compression des cylindres : valeur théorique (neuve), valeur minimale
     admissible, et écart maximal entre cylindres, en bar, moteur chaud.
   · Pression d'huile moteur : minimale au ralenti à chaud et minimale à
     2 000 tr/min, en bar.
   Résolues par famille moteur (libellé + code + marque + énergie), avec
     replis génériques par architecture PUIS un repli ultime, afin que
     100 % des motorisations thermiques — y compris hybrides, PHEV, MHEV
     et architectures rares — aient toujours une référence affichable.
   Les véhicules électriques n'ont ni compression ni pression d'huile
     moteur : la référence devient celle du réducteur.
   ══════════════════════════════════════════════════════════════════════ */
var Specs = (function () {
  var norm = DATA.norm;

  /* comp = [théorique bar, mini bar, écart max bar] · oil = [ralenti mini bar, 2000 tr/min mini bar] */
  var SPECS = [
    { id: "psa-eb2", n: "PSA EB2 PureTech (turbo DI, courroie humide)", re: /puretech|eb2/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.5], src: "PSA / Stellantis RT", note: "Mesurer bougies déposées, moteur chaud, batterie > 12,4 V ; un écart > 1,5 bar signe une fuite interne." },
    { id: "psa-ep6", n: "PSA EP6 / THP (turbo DI)", re: /ep6|thp|prince/, comp: [12.0, 9.0, 1.5], oil: [1.0, 2.5], src: "PSA RT", note: "Sensible à la calamine soupapes : une compression basse isolée oriente vers une soupape d'admission encrassée." },
    { id: "psa-dv5", n: "PSA DV5 / DW10 BlueHDi (CR)", re: /bluehdi|dv5|dw10|hdi/, comp: [30, 24, 2.0], oil: [1.2, 3.0], src: "PSA RT", note: "Si compression basse, tester à l'huile : remontée franche = segments, sans remontée = soupapes/joint." },
    { id: "ren-tce", n: "Renault TCe / E-Tech essence (H4Dt, H5Ht, HR12)", re: /tce|e[ -]?tech|hr1|h5h|h4d|h4m|b4d/, comp: [12.5, 9.5, 1.5], oil: [0.9, 2.4], src: "Renault NT", note: "Contrôler la dilution d'huile avant lecture : un niveau haut fausse la pression à chaud." },
    { id: "ren-dci", n: "Renault dCi (K9K, M9R)", re: /dci|k9k|m9r/, comp: [29, 23, 2.0], oil: [1.2, 3.0], src: "Renault NT", note: "Injecteurs déposés, boucher les puits pour isoler une fuite de soupape d'un segment." },
    { id: "vag-tsi", n: "VAG TSI / TFSI (EA211, EA888)", re: /tsi|tfsi|ea888|ea211|dpc|dkz|dkr|chha|dnf/, comp: [13.0, 10.0, 1.5], oil: [1.2, 2.8], src: "VW / Audi RT", note: "Sur EA888, une compression basse multi-cylindres oriente vers la chaîne et le calage, pas les segments." },
    { id: "vag-tdi", n: "VAG TDI (EA288, EA897)", re: /tdi|ea288|ea897|dfg|dsu|dxr|den/, comp: [30, 24, 2.0], oil: [1.2, 3.0], src: "VW RT", note: "Vérifier le volet de départ à froid et le turbo avant de conclure à un défaut de compression." },
    { id: "bmw-b-ess", n: "BMW essence B38 / B48 / B58", re: /b38|b48|b58|n63/, comp: [13.0, 10.0, 1.5], oil: [1.0, 2.6], src: "BMW SI", note: "Mesurer avec le Valvetronic en position pleine : une valeur basse isolée = poussoir ou soupape." },
    { id: "bmw-b-die", n: "BMW diesel B47 / B57", re: /b47|b57|n47/, comp: [30, 24, 2.0], oil: [1.2, 3.0], src: "BMW SI", note: "Contrôler la chaîne côté boîte avant tout démontage culasse sur B47." },
    { id: "mb-ess", n: "Mercedes essence M254 / M264 / M282", re: /m254|m264|m282|m139/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.6], src: "Mercedes WIS", note: "Désactiver la coupure de cylindre (CAMTRONIC) pendant la mesure sur M254." },
    { id: "mb-die", n: "Mercedes diesel OM654 / OM651", re: /om65|om62/, comp: [31, 25, 2.0], oil: [1.2, 3.2], src: "Mercedes WIS", note: "Pression d'huile lue au manomètre mécanique, jamais au tableau : le capteur est filtré." },
    { id: "ford-eb", n: "Ford EcoBoost (1.0, 1.5, 2.3)", re: /ecoboost|fox|dragon|hpp/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.5], src: "Ford Workshop", note: "Sur 1.0 EcoBoost, contrôler la courroie humide avant la compression : des débris faussent la mesure." },
    { id: "ford-eblue", n: "Ford EcoBlue (2.0 CR)", re: /ecoblue|panther|lion/, comp: [30, 24, 2.0], oil: [1.2, 3.0], src: "Ford Workshop", note: "Un cliquetis + compression basse = vérifier la chaîne et la pompe HP dans le même diagnostic." },
    { id: "toy-dyn", n: "Toyota Dynamic Force (M15A, M20A, A25A)", re: /m15a|m20a|a25a|2zr|1kr|2nr/, comp: [14.0, 11.0, 1.5], oil: [0.9, 2.4], src: "Toyota RM", note: "Taux de compression élevé : une valeur < 11 bar impose le contrôle du calage VVT-i." },
    { id: "honda", n: "Honda L15 / K20 / i-VTEC", re: /l15|k20|vtec|lfb|leb/, comp: [13.0, 10.0, 1.5], oil: [0.9, 2.4], src: "Honda Service", note: "Sur L15 turbo, vérifier la dilution carburant avant lecture de pression d'huile." },
    { id: "mazda-g", n: "Mazda Skyactiv-G", re: /skyactiv|\bpe\b|\bpy\b|\bp5\b/, comp: [14.5, 11.5, 1.5], oil: [0.9, 2.4], src: "Mazda Workshop", note: "Compression très élevée : mesurer sur moteur à température stricte, sinon valeur faussement basse." },
    { id: "mazda-d", n: "Mazda Skyactiv-D", re: /\bs8\b|\bt3\b|skyactiv-?d/, comp: [31, 25, 2.0], oil: [1.2, 3.0], src: "Mazda Workshop", note: "Contrôler le turbo et la recirculation avant de conclure sur la compression." },
    { id: "hk-ess", n: "Hyundai / Kia essence T-GDi / Smartstream", re: /g3l|g4l|g4f|g4k|smartstream|t[ -]?gdi/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.5], src: "Hyundai / Kia GDS", note: "Sur Theta II, croiser avec le capteur KSDS : une limaille + compression basse = campagne moteur." },
    { id: "hk-die", n: "Hyundai / Kia CRDi", re: /crdi|d4f|d4h/, comp: [30, 24, 2.0], oil: [1.2, 3.0], src: "Hyundai GDS", note: "Vérifier le volet d'admission et le FAP avant démontage." },
    { id: "nissan-ess", n: "Nissan essence DIG-T / HR", re: /hr1|kr1|dig[ -]?t/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.4], src: "Nissan ESM", note: "Sur e-Power, mesurer moteur générateur à régime stabilisé, pas en cycle urbain." },
    { id: "nissan-die", n: "Nissan dCi / YS23", re: /ys2|rz4|4jj|dci/, comp: [29, 23, 2.0], oil: [1.2, 3.0], src: "Nissan ESM", note: "Contrôler la courroie / chaîne et la pompe HP dans le même temps." },
    { id: "subaru", n: "Subaru Boxer essence", re: /fb2|fa2|cb1|boxer/, comp: [12.0, 9.0, 1.5], oil: [0.9, 2.4], src: "Subaru MS", note: "Moteur à plat : une compression basse isolée côté banc impose le contrôle du joint de culasse de ce banc." },
    { id: "volvo", n: "Volvo Drive-E essence / diesel", re: /b420|b315|drive[ -]?e/, comp: [13.0, 10.0, 1.5], oil: [1.0, 2.6], src: "Volvo VIDA", note: "Sur diesel Drive-E, vérifier le catalyseur SCR et la température avant lecture." },
    { id: "jlr", n: "JLR Ingenium essence / diesel", re: /ingenium|aj133/, comp: [13.0, 10.0, 1.5], oil: [1.0, 2.8], src: "JLR TOPIx", note: "Ingenium diesel : contrôler l'allongement de chaîne avant tout test de compression approfondi." },
    { id: "fiat-ess", n: "Fiat FireFly / T-Jet", re: /firefly|t[ -]?jet|312a|169a/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.4], src: "Fiat eLearn", note: "Sur TwinAir/FireFly, mesurer avec le système MultiAir désactivé si prévu par la procédure." },
    { id: "fiat-die", n: "Fiat / Alfa MultiJet", re: /multijet|jtd|f1c/, comp: [29, 23, 2.0], oil: [1.2, 3.0], src: "Fiat eLearn", note: "Contrôler le régulateur de pression rail en parallèle de la compression." },
    { id: "alfa-gme", n: "Alfa / Maserati GME / V6", re: /gme|690t|940|netunno/, comp: [13.0, 10.0, 1.5], oil: [1.0, 2.8], src: "Alfa eLearn", note: "Quadrifoglio : mesurer cylindre par cylindre avec désactivation active coupée." },
    { id: "gm", n: "GM Ecotec / LT / dexos", re: /lt2|lsy|lgy|l87|lfv|ltg|b16|b20|ecotec/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.6], src: "GM SI", note: "Sur V8 LT, vérifier la gestion AFM/DFM : un cylindre désactivé fausse la mesure." },
    { id: "porsche", n: "Porsche Boxer / V6 / V8", re: /ma1|ma2|ma17|ma22|ma23|ea839|ea825/, comp: [13.5, 10.5, 1.5], oil: [1.2, 3.0], src: "Porsche PIWIS", note: "Mesurer avec le VarioCam Plus en position de repos, moteur à 90 °C." },
    { id: "cn-ess", n: "Constructeurs Chine essence turbo", re: /sqrf|sqre|sqrd|gw4|jlh|jlc|bhe|15t/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.5], src: "Manuel atelier constructeur", note: "Intervalles courts : croiser compression et état de l'huile à chaque révision." },
    { id: "cn-die", n: "Constructeurs Chine / Corée diesel", re: /d22|rz4|4jj|torres|rexton/, comp: [29, 23, 2.0], oil: [1.2, 3.0], src: "Manuel atelier constructeur", note: "Vérifier le FAP et l'EGR avant de conclure à un défaut mécanique." },
    { id: "fb-hybride", n: "Hybride / PHEV / MHEV essence (cycle Atkinson ou Miller)", re: /hybride|hybrid|phev|mhev|hev/, comp: [13.5, 10.5, 1.5], oil: [1.0, 2.5], src: "Référence constructeur type hybride", note: "Cycle Atkinson/Miller : compression géométrique élevée ; mesurer moteur thermique démarré et chaud, batterie HV chargée." },
    { id: "fb-ess-turbo", n: "Essence turbo générique", re: /turbo/, comp: [12.5, 9.5, 1.5], oil: [1.0, 2.5], src: "Référence constructeur type", note: "Valeur type pour injection directe suralimentée ; confirmer à la RT du modèle." },
    { id: "fb-ess", n: "Essence atmosphérique générique", re: /essence|atmo/, comp: [11.5, 8.5, 1.5], oil: [0.8, 2.2], src: "Référence constructeur type", note: "Valeur type pour injection indirecte ou directe atmosphérique." },
    { id: "fb-die", n: "Diesel générique", re: /diesel|cr\b/, comp: [29, 23, 2.0], oil: [1.2, 3.0], src: "Référence constructeur type", note: "Valeur type common-rail ; confirmer à la RT du modèle." },
    { id: "fb-any", n: "Thermique générique (repli ultime)", re: /.*/, comp: [12.0, 9.0, 1.5], oil: [0.9, 2.4], src: "Référence constructeur type", note: "Repli universel : confirmer les valeurs exactes à la revue technique du modèle avant toute conclusion de défaut." }
  ];

  function hay(e) {
    return norm(e.label + " " + e.code + " " + e.feed + " " + e.dist + " " + e.fuel + " " + e.brandName + " " + e.tech + " " + e.seg);
  }
  function pick(e) {
    var h = hay(e), brand = e.brand;
    var best = null;
    for (var i = 0; i < SPECS.length; i++) {
      var s = SPECS[i];
      if (!s.re.test(h)) continue;
      var brandOk = !s.brands || !s.brands.length || s.brands.indexOf(brand) >= 0;
      if (brandOk) return s;
      if (!best) best = s;
    }
    return best;
  }

  function resolve(e) {
    if (!e) return null;
    if (e.ev) {
      return {
        engine: e, ev: true, comp: null, oil: null,
        reducer: { oil: "Huile réducteur constructeur", interval: 120000 },
        src: "Référence véhicule électrique",
        note: "Pas de compression de cylindres ni de pression d'huile moteur : contrôler l'huile de réducteur et l'isolement HV."
      };
    }
    var s = pick(e);
    if (!s) return null;
    return {
      engine: e, ev: false,
      comp: { theo: s.comp[0], min: s.comp[1], gap: s.comp[2], unit: "bar" },
      oil: { idle: s.oil[0], min2000: s.oil[1], unit: "bar" },
      family: s.n, src: s.src, note: s.note
    };
  }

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

  function text(sp) {
    if (!sp) return "";
    var e = sp.engine, L = [];
    L.push("SPÉCIFICATIONS CONSTRUCTEUR — " + e.brandName + " " + e.modelName + " · " + e.label + " " + e.hp + " ch (" + e.code + ")");
    if (sp.ev) {
      L.push("Véhicule électrique : pas de compression cylindres ni de pression d'huile moteur.");
      L.push("Réducteur : " + sp.reducer.oil + " · intervalle " + nf(sp.reducer.interval) + " km");
      L.push(sp.note);
      return L.join("\n");
    }
    L.push("Compression cylindres : théorique " + sp.comp.theo + " bar · minimale admissible " + sp.comp.min + " bar · écart max entre cylindres " + sp.comp.gap + " bar");
    L.push("Pression d'huile moteur (chaud) : minimale au ralenti " + sp.oil.idle + " bar · minimale à 2 000 tr/min " + sp.oil.min2000 + " bar");
    L.push("Famille : " + sp.family);
    L.push("Source : " + sp.src);
    L.push(sp.note);
    return L.join("\n");
  }

  function block(sp) {
    if (!sp) return "";
    var e = sp.engine, h = [];
    h.push('<div class="card" id="sp-block" style="border-color:#9dff3d">');
    h.push('<div class="row"><h2>📐 Spécifications constructeur</h2><div class="sp"></div>');
    h.push('<span class="tag l">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
    h.push('<span class="tag a">' + esc(e.code) + '</span></div>');
    if (sp.ev) {
      h.push('<p class="mut" style="margin-top:.4rem">Véhicule électrique : pas de compression de cylindres ni de pression d\'huile moteur.</p>');
      h.push('<div class="grid g2" style="margin-top:.5rem"><div class="card stat" style="margin:0"><b>Réducteur</b><span>' + esc(sp.reducer.oil) + '</span></div>');
      h.push('<div class="card stat" style="margin:0"><b>' + nf(sp.reducer.interval) + ' km</b><span>Intervalle réducteur</span></div></div>');
      h.push('<p class="mut" style="margin-top:.4rem">' + esc(sp.note) + '</p>');
    } else {
      h.push('<div class="grid g2" style="margin-top:.6rem">');
      h.push('<div class="card" style="margin:0;border-color:#ffb020"><h3>🔩 Compression cylindres</h3>');
      h.push('<div class="grid g3" style="margin-top:.4rem">');
      h.push('<div class="card stat" style="margin:0"><b>' + sp.comp.theo + '</b><span>bar théorique</span></div>');
      h.push('<div class="card stat warn" style="margin:0"><b>' + sp.comp.min + '</b><span>bar minimal</span></div>');
      h.push('<div class="card stat" style="margin:0"><b>≤ ' + sp.comp.gap + '</b><span>bar écart max</span></div>');
      h.push('</div>');
      h.push('<p class="mut" style="margin-top:.4rem">Moteur chaud, bougies / injecteurs déposés, batterie pleine, papillon ouvert.</p></div>');
      h.push('<div class="card" style="margin:0;border-color:#ff4d5e"><h3>🛢 Pression d\'huile moteur</h3>');
      h.push('<div class="grid g2" style="margin-top:.4rem">');
      h.push('<div class="card stat" style="margin:0"><b>≥ ' + sp.oil.idle + '</b><span>bar au ralenti chaud</span></div>');
      h.push('<div class="card stat" style="margin:0"><b>≥ ' + sp.oil.min2000 + '</b><span>bar à 2 000 tr/min</span></div>');
      h.push('</div>');
      h.push('<p class="mut" style="margin-top:.4rem">Mesure au manomètre mécanique en lieu et place du capteur, huile à température de service.</p></div>');
      h.push('</div>');
      h.push('<p class="mut" style="margin-top:.5rem">Famille : ' + esc(sp.family) + ' · Source : ' + esc(sp.src) + '</p>');
      h.push('<p class="mut" style="margin-top:.25rem">' + esc(sp.note) + '</p>');
    }
    h.push('<div class="row" style="margin-top:.5rem">');
    if (!Session.tier()) h.push('<button class="btn sm ghost" data-sp="copy">📋 Copier les spécifications</button>');
    h.push('</div></div>');
    return h.join("");
  }

  function currentEngine() {
    if (!window.App || !App.engines) return null;
    return App.engines()[0] || null;
  }
  function current() {
    var e = currentEngine();
    return e ? resolve(e) : null;
  }

  function mount() {
    var main = document.querySelector("main");
    if (!main || !window.App) return;
    if (document.getElementById("sp-block")) return;
    if (App.view !== "care" && !(App.view === "bench" && App.ready && App.ready())) return;
    var sp = current();
    if (!sp) return;
    var wrap = document.createElement("div");
    wrap.innerHTML = block(sp);
    var first = main.querySelector(".card");
    if (first && first.nextSibling) main.insertBefore(wrap.firstChild, first.nextSibling);
    else main.appendChild(wrap.firstChild);
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var t = document.createElement("div");
    t.className = "toast" + (kind ? " " + kind : "");
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 300); }, 4200);
  }
  function copyText(txt) {
    function legacy() {
      var ta = document.createElement("textarea");
      ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { }
      ta.remove(); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).then(function () { return true; }).catch(function () { return legacy(); });
    }
    return Promise.resolve(legacy());
  }

  var attached = false;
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
      var sp = current();
      if (!sp) return;
      var w = document.createElement("div");
      w.innerHTML = block(sp);
      if (!w.firstChild) return;
      var anchor = dw.querySelector(".card");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(w.firstChild, anchor);
      else dw.appendChild(w.firstChild);
    };

    document.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-sp]") : null;
      if (!el) return;
      if (el.getAttribute("data-sp") === "copy") {
        if (Session.tier()) { toast("🔒 Mode consultation : copie désactivée", "bad"); return; }
        var sp = current();
        if (!sp) { toast("Sélectionnez un véhicule", "warn"); return; }
        copyText(text(sp)).then(function (ok) { toast(ok ? "📋 Spécifications copiées" : "Copie indisponible", ok ? "ok" : "bad"); });
      }
    });

    mount();
  }

  return {
    SPECS: SPECS,
    resolve: resolve,
    for: resolve,
    attach: attach, mount: mount, block: block, text: text,
    stats: function () { return { families: SPECS.length }; }
  };
})();
