"use strict";
/* ══════════════════════════════════════════════════════════════════════
   MINIATURE RÉALISTE DU VÉHICULE COMMERCIALISÉ
   Illustration vectorielle générée localement, fidèle au modèle sélectionné :
   silhouette par génération, proportions réelles (longueur, empattement,
   hauteur, garde au sol), signature lumineuse et calandre de la marque,
   jantes selon motorisation et puissance, échappement ou trappe de charge,
   barres de toit, marchepieds, benne, teintes de catalogue commercialisées.
   Deux vues : profil latéral coté + face avant.
   Le panneau de réglages est permanent et n'est JAMAIS reconstruit pendant
   le réglage : seuls les rendus SVG sont repeints, ce qui garde le curseur
   sous le doigt pendant tout le glissement.
   ══════════════════════════════════════════════════════════════════════ */
var Vehicle = (function () {
  var UID = 0;
  var OPT = { paint: null, finish: "metal", wheel: 0, ride: 0, tint: 0.55, bg: "studio", shadow: 0.55, refl: true, annot: true, scale: 1, view: "both" };
  var DEF = { paint: null, finish: "metal", wheel: 0, ride: 0, tint: 0.55, bg: "studio", shadow: 0.55, refl: true, annot: true, scale: 1, view: "both" };
  var lastKey = "";

  var TINTS = {
    renault: [["Jaune Sirius", "#E8B71C"], ["Blanc Glacier", "#EDEFF0"], ["Gris Rafale", "#6C7175"], ["Rouge Flamme", "#A81B22"], ["Bleu Iron", "#2E4A63"]],
    dacia: [["Kaki Lichen", "#6E7A58"], ["Blanc Glacier", "#ECEEEF"], ["Gris Highland", "#5E6469"], ["Bleu Iron", "#33465C"], ["Orange Arizona", "#C4622A"]],
    peugeot: [["Gris Artense", "#6E7377"], ["Blanc Banquise", "#EDEEEF"], ["Bleu Vertigo", "#22384F"], ["Rouge Elixir", "#8E1B21"], ["Noir Perla Nera", "#15171A"]],
    citroen: [["Blanc Banquise", "#EDEEEF"], ["Gris Platinium", "#7A8085"], ["Rouge Elixir", "#8E1B21"], ["Bleu Eclipse", "#26364A"], ["Vert Olive", "#4E5A46"]],
    ds: [["Noir Perla Nera", "#14161A"], ["Gris Platinium", "#7A8085"], ["Bleu Encre", "#1E2C42"], ["Blanc Nacré", "#F0F1F2"], ["Bronze Gold", "#6B5A42"]],
    opel: [["Jaune Volta", "#D9C21A"], ["Blanc Summit", "#EDEEEF"], ["Gris Graphite", "#5C6266"], ["Rouge Carmine", "#96181F"], ["Bleu Navium", "#26405C"]],
    volkswagen: [["Bleu Lapiz", "#1D4E8C"], ["Gris Urano", "#6B7075"], ["Blanc Pur", "#EFF1F2"], ["Noir Intense", "#141619"], ["Rouge Kings", "#8E1B22"]],
    audi: [["Gris Nardo", "#B7BCC0"], ["Vert District", "#46584A"], ["Noir Mythos", "#131518"], ["Bleu Navarra", "#1E3A5C"], ["Blanc Ibis", "#EFF1F2"]],
    skoda: [["Vert Velvet", "#2E5C4A"], ["Bleu Race", "#1F4C86"], ["Gris Quartz", "#767C81"], ["Blanc Moon", "#EEEFF0"], ["Rouge Velvet", "#8A1A20"]],
    seat: [["Rouge Desire", "#A31B26"], ["Gris Magnetic", "#6A7075"], ["Blanc Nevada", "#EDEEEF"], ["Bleu Mystery", "#22405E"], ["Noir Midnight", "#141619"]],
    cupra: [["Bronze Cupra", "#7A5A38"], ["Gris Magnetic", "#6A7075"], ["Bleu Petrol", "#1F4650"], ["Noir Midnight", "#141619"], ["Blanc Nevada", "#EDEEEF"]],
    bmw: [["Bleu Portimao", "#1F4E9C"], ["Blanc Alpin", "#EFF1F2"], ["Noir Saphir", "#15181C"], ["Gris Brooklyn", "#6B7176"], ["Vert Isle of Man", "#2C4438"]],
    mini: [["Rouge Chili", "#AF1F24"], ["Vert British", "#2C4436"], ["Blanc Pepper", "#EEEFF0"], ["Bleu Island", "#2A4A66"], ["Jaune Volcanic", "#D8B21C"]],
    mercedes: [["Argent Iridium", "#C2C6C9"], ["Noir Obsidienne", "#131518"], ["Blanc Polaire", "#EFF1F2"], ["Bleu Cavansite", "#1E4258"], ["Gris Sélénite", "#767C81"]],
    porsche: [["Rouge Guards", "#C4121B"], ["Blanc Carrara", "#EFF1F2"], ["Jaune Racing", "#E0B41A"], ["Gris GT", "#7C8287"], ["Bleu Shark", "#2A5A72"]],
    volvo: [["Bleu Denim", "#2C4A6E"], ["Argent Silver", "#C0C4C7"], ["Blanc Crystal", "#EFF1F2"], ["Gris Osmium", "#6E7479"], ["Rouge Fusion", "#8E1B21"]],
    polestar: [["Blanc Snow", "#E9ECED"], ["Gris Thunder", "#6E7479"], ["Noir Void", "#131518"], ["Bleu Jupiter", "#2E4A62"], ["Or Swedish", "#9A8452"]],
    "land-rover": [["Vert Gondwana", "#3B4A3A"], ["Gris Silicon", "#767C81"], ["Blanc Fuji", "#EEEFF0"], ["Noir Santorini", "#131518"], ["Bleu Portofino", "#22405E"]],
    jaguar: [["Rouge Firenze", "#8E1B21"], ["Bleu Loire", "#22405E"], ["Gris Eiger", "#6E7479"], ["Blanc Fuji", "#EEEFF0"], ["Vert British", "#2C4436"]],
    tesla: [["Blanc Pearl", "#E9ECED"], ["Rouge Multi-Coat", "#A11B22"], ["Bleu Deep", "#1E3A5C"], ["Gris Midnight", "#4E5459"], ["Noir Solid", "#131518"]],
    ford: [["Bleu Performance", "#1F5FA8"], ["Orange Cyber", "#D9641E"], ["Blanc Frozen", "#EFF1F2"], ["Gris Magnetic", "#6A7075"], ["Noir Shadow", "#141619"]],
    jeep: [["Vert Sarge", "#4A5A3A"], ["Rouge Firecracker", "#A81B22"], ["Blanc Bright", "#EFF1F2"], ["Gris Granite", "#6A7075"], ["Bleu Hydro", "#1F5A72"]],
    chevrolet: [["Rouge Rally", "#A81B22"], ["Jaune Accelerate", "#DDB41A"], ["Blanc Summit", "#EFF1F2"], ["Gris Satin", "#767C81"], ["Noir Mosaic", "#131518"]],
    toyota: [["Rouge Emotional", "#C4121B"], ["Blanc Pearl", "#EEEFF0"], ["Gris Celestial", "#6E7479"], ["Bleu Nebula", "#22405E"], ["Bronze Oxide", "#6B5A42"]],
    lexus: [["Blanc Sonic Quartz", "#EEEFF0"], ["Bleu Structural", "#1E4A6E"], ["Gris Sonic Titanium", "#767C81"], ["Noir Graphite", "#131518"], ["Rouge Infrared", "#A81B22"]],
    honda: [["Blanc Championship", "#EFF1F2"], ["Rouge Rallye", "#B01F24"], ["Gris Modern Steel", "#6E7479"], ["Bleu Aegean", "#22405E"], ["Noir Crystal", "#131518"]],
    nissan: [["Jaune Solar", "#DDB41A"], ["Gris Gun Metallic", "#5E6469"], ["Blanc Pearl", "#EEEFF0"], ["Bleu Vivid", "#1F4E8C"], ["Rouge Fuji", "#8E1B21"]],
    mazda: [["Rouge Soul Crystal", "#A1121B"], ["Gris Machine", "#6E7479"], ["Blanc Snowflake", "#EFF1F2"], ["Bleu Deep Crystal", "#1E3A5C"], ["Noir Jet Black", "#131518"]],
    hyundai: [["Bleu Performance", "#1F5A9C"], ["Gris Cyber", "#6E7479"], ["Blanc Creamy", "#EEEFF0"], ["Vert Amazon", "#3B4A3A"], ["Rouge Engine", "#A81B22"]],
    kia: [["Rouge Runway", "#A81B22"], ["Vert Aura", "#3E4E42"], ["Blanc Snow", "#EFF1F2"], ["Gris Gravity", "#6E7479"], ["Bleu Aurora", "#1E3A5C"]],
    genesis: [["Noir Vik", "#131518"], ["Bleu Cardiff", "#22405E"], ["Argent Savile", "#C0C4C7"], ["Vert Brunswick", "#2C4436"], ["Blanc Uyuni", "#EEEFF0"]],
    suzuki: [["Jaune Champion", "#DDB41A"], ["Bleu Speedy", "#1F4E8C"], ["Blanc Pure", "#EFF1F2"], ["Gris Mineral", "#6E7479"], ["Rouge Burning", "#A81B22"]],
    subaru: [["Bleu WR", "#1F4E9C"], ["Blanc Crystal", "#EFF1F2"], ["Gris Magnetite", "#5E6469"], ["Vert Autumn", "#3B4A3A"], ["Rouge Pure", "#A81B22"]],
    mitsubishi: [["Rouge Rally", "#A81B22"], ["Blanc White", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Mica", "#131518"], ["Bleu Lightning", "#1F4E8C"]],
    byd: [["Bleu Aurora", "#22405E"], ["Gris Atlantis", "#6E7479"], ["Blanc Crystal", "#EFF1F2"], ["Noir Cosmos", "#131518"], ["Vert Emerald", "#2C4436"]],
    mg: [["Rouge Hunter", "#A81B22"], ["Bleu Cosmic", "#1E3A5C"], ["Blanc Arctic", "#EFF1F2"], ["Gris Metal", "#6E7479"], ["Noir Black", "#131518"]],
    fiat: [["Rouge Passione", "#B0121B"], ["Blanc Gelato", "#EFF1F2"], ["Gris Gelato", "#6E7479"], ["Bleu Italia", "#1F4E8C"], ["Vert Rugiada", "#3E4E42"]],
    "alfa-romeo": [["Rouge Competizione", "#8E1B22"], ["Vert Montreal", "#2C4436"], ["Blanc Trofeo", "#EFF1F2"], ["Grigio Vesuvio", "#5E6469"], ["Blu Misano", "#1E3A5C"]],
    lancia: [["Bleu Lancia", "#22405E"], ["Blanc Neve", "#EFF1F2"], ["Grigio Ferro", "#6E7479"], ["Nero Notte", "#131518"], ["Oro Chiaro", "#9A8452"]],
    abarth: [["Rouge Adrenaline", "#B0121B"], ["Jaune Modena", "#DDB41A"], ["Blanc Gara", "#EFF1F2"], ["Grigio Campovolo", "#6E7479"], ["Nero Scorpione", "#131518"]],
    alpine: [["Bleu Alpine", "#0F5AA8"], ["Blanc Solaire", "#EFF1F2"], ["Gris Tonnerre", "#6E7479"], ["Noir Profond", "#131518"], ["Orange Sanguine", "#D9641E"]],
    smart: [["Jaune Sun", "#DDB41A"], ["Blanc Crystal", "#EFF1F2"], ["Gris Cyber", "#6E7479"], ["Noir Deep", "#131518"], ["Bleu Aqua", "#1F6A8C"]],
    xiaomi: [["Bleu Aqua", "#1F7A9C"], ["Vert Olive", "#4E5A46"], ["Blanc Pearl", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Violet Aurora", "#4A3A62"]],
    nio: [["Bleu Sky", "#2A5A8C"], ["Gris Star", "#6E7479"], ["Blanc Cloud", "#EFF1F2"], ["Noir Deep", "#131518"], ["Vert Aurora", "#2C4436"]],
    xpeng: [["Blanc Nebula", "#EFF1F2"], ["Vert Aurora", "#2C5A4A"], ["Gris Titanium", "#6E7479"], ["Noir Cosmos", "#131518"], ["Bleu Sky", "#2A5A8C"]],
    zeekr: [["Bleu Crystal", "#1F5A8C"], ["Gris Photon", "#6E7479"], ["Blanc Aurora", "#EFF1F2"], ["Noir Void", "#131518"], ["Vert Forest", "#2C4436"]],
    leapmotor: [["Bleu Sky", "#2A5A8C"], ["Blanc Crystal", "#EFF1F2"], ["Gris Metal", "#6E7479"], ["Noir Deep", "#131518"], ["Vert Aurora", "#2C4436"]],
    "lynk-co": [["Bleu Nordic", "#22405E"], ["Noir Night", "#131518"], ["Blanc Snow", "#EFF1F2"], ["Gris Steel", "#6E7479"], ["Rouge Ember", "#A81B22"]],
    omoda: [["Bleu Cosmic", "#1E3A5C"], ["Blanc Pearl", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Cosmos", "#131518"], ["Vert Aurora", "#2C4436"]],
    jaecoo: [["Vert Wilderness", "#3B4A3A"], ["Blanc Pearl", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Cosmos", "#131518"], ["Bleu Sky", "#2A5A8C"]],
    chery: [["Rouge Passion", "#A81B22"], ["Blanc Pearl", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Cosmos", "#131518"], ["Bleu Sky", "#2A5A8C"]],
    gwm: [["Rouge Passion", "#A81B22"], ["Blanc Crystal", "#EFF1F2"], ["Gris Metal", "#6E7479"], ["Noir Deep", "#131518"], ["Bleu Ocean", "#1E3A5C"]],
    geely: [["Bleu Ocean", "#1E3A5C"], ["Blanc Crystal", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Cosmos", "#131518"], ["Vert Aurora", "#2C4436"]],
    ssangyong: [["Rouge Passion", "#A81B22"], ["Blanc Grand", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Space", "#131518"], ["Bleu Ocean", "#1E3A5C"]],
    isuzu: [["Rouge Passion", "#A81B22"], ["Blanc Splash", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Mica", "#131518"], ["Bleu Ocean", "#1E3A5C"]],
    rivian: [["Vert Forest", "#2C4436"], ["Jaune Compass", "#DDB41A"], ["Blanc Glacier", "#EFF1F2"], ["Gris Limestone", "#767C81"], ["Bleu Ocean", "#1E3A5C"]],
    lucid: [["Blanc Stellar", "#EFF1F2"], ["Bleu Zenith", "#22405E"], ["Gris Quantum", "#6E7479"], ["Noir Cosmos", "#131518"], ["Rouge Aurora", "#8E1B21"]],
    cadillac: [["Noir Raven", "#131518"], ["Blanc Crystal", "#EFF1F2"], ["Argent Radiant", "#C0C4C7"], ["Rouge Radiant", "#8E1B21"], ["Bleu Opulent", "#22405E"]],
    infiniti: [["Gris Hagane", "#5E6469"], ["Blanc Pure", "#EFF1F2"], ["Noir Obsidian", "#131518"], ["Bleu Majestic", "#22405E"], ["Rouge Dynamic", "#8E1B21"]],
    acura: [["Rouge Performance", "#A81B22"], ["Blanc Platinum", "#EFF1F2"], ["Gris Modern", "#6E7479"], ["Noir Crystal", "#131518"], ["Bleu Apex", "#1E3A5C"]],
    aiways: [["Bleu Sky", "#2A5A8C"], ["Blanc Crystal", "#EFF1F2"], ["Gris Metal", "#6E7479"], ["Noir Deep", "#131518"], ["Vert Aurora", "#2C4436"]],
    seres: [["Bleu Ocean", "#1E3A5C"], ["Blanc Crystal", "#EFF1F2"], ["Gris Titanium", "#6E7479"], ["Noir Deep", "#131518"], ["Vert Forest", "#2C4436"]]
  };
  var TINT_FALLBACK = [["Blanc nacré", "#EEEFF0"], ["Gris métallisé", "#6E7479"], ["Noir profond", "#131518"], ["Bleu nuit", "#22405E"], ["Rouge intense", "#A81B22"], ["Vert british", "#2C4436"]];

  function P(o) { return o; }
  var PROFILES = {
    city: P({ tail: "hatch", nose: "short", roof: .78, hood: .46, belt: .52, wsBase: .22, wsTop: .36, roofEnd: .74, glassEnd: .88, wa: .21, wr: .80, wheelR: .19, ride: .13, doors: 4, rails: 0, step: 0, len: 3620, wb: 2420, hgt: 1470, gc: 145 }),
    hatch: P({ tail: "hatch", nose: "std", roof: .74, hood: .44, belt: .50, wsBase: .26, wsTop: .40, roofEnd: .76, glassEnd: .90, wa: .22, wr: .80, wheelR: .19, ride: .12, doors: 4, rails: 0, step: 0, len: 4060, wb: 2560, hgt: 1450, gc: 145 }),
    hatchSport: P({ tail: "hatch", nose: "std", roof: .70, hood: .43, belt: .48, wsBase: .27, wsTop: .41, roofEnd: .75, glassEnd: .89, wa: .21, wr: .81, wheelR: .21, ride: .10, doors: 4, rails: 0, step: 0, len: 4290, wb: 2630, hgt: 1420, gc: 120 }),
    sedan: P({ tail: "notch", nose: "std", roof: .74, hood: .44, belt: .50, wsBase: .28, wsTop: .42, roofEnd: .64, glassEnd: .76, trunk: .86, wa: .22, wr: .80, wheelR: .19, ride: .12, doors: 4, rails: 0, step: 0, len: 4630, wb: 2700, hgt: 1450, gc: 140 }),
    sedanAero: P({ tail: "fast", nose: "flat", roof: .72, hood: .42, belt: .49, wsBase: .24, wsTop: .40, roofEnd: .62, glassEnd: .88, wa: .21, wr: .81, wheelR: .20, ride: .11, doors: 4, rails: 0, step: 0, len: 4720, wb: 2875, hgt: 1440, gc: 140 }),
    fast: P({ tail: "fast", nose: "long", roof: .66, hood: .42, belt: .47, wsBase: .30, wsTop: .44, roofEnd: .56, glassEnd: .90, wa: .21, wr: .81, wheelR: .21, ride: .09, doors: 2, rails: 0, step: 0, len: 4520, wb: 2450, hgt: 1300, gc: 110 }),
    coupe: P({ tail: "fast", nose: "long", roof: .64, hood: .42, belt: .47, wsBase: .32, wsTop: .46, roofEnd: .58, glassEnd: .86, wa: .22, wr: .80, wheelR: .21, ride: .09, doors: 2, rails: 0, step: 0, len: 4400, wb: 2500, hgt: 1290, gc: 110 }),
    roadster: P({ tail: "open", nose: "long", roof: .56, hood: .40, belt: .45, wsBase: .36, wsTop: .44, roofEnd: .52, glassEnd: .58, wa: .22, wr: .80, wheelR: .20, ride: .09, doors: 2, rails: 0, step: 0, len: 3915, wb: 2310, hgt: 1230, gc: 110 }),
    estate: P({ tail: "box", nose: "std", roof: .76, hood: .44, belt: .50, wsBase: .27, wsTop: .40, roofEnd: .88, glassEnd: .94, wa: .21, wr: .81, wheelR: .19, ride: .12, doors: 4, rails: 1, step: 0, len: 4700, wb: 2760, hgt: 1480, gc: 145 }),
    suv: P({ tail: "hatch", nose: "std", roof: .84, hood: .52, belt: .58, wsBase: .27, wsTop: .40, roofEnd: .80, glassEnd: .92, wa: .21, wr: .81, wheelR: .22, ride: .17, doors: 4, rails: 1, step: 0, len: 4460, wb: 2680, hgt: 1620, gc: 190 }),
    suvCoupe: P({ tail: "fast", nose: "std", roof: .82, hood: .52, belt: .58, wsBase: .27, wsTop: .41, roofEnd: .60, glassEnd: .90, wa: .21, wr: .81, wheelR: .23, ride: .17, doors: 4, rails: 0, step: 0, len: 4600, wb: 2740, hgt: 1590, gc: 185 }),
    suvBig: P({ tail: "box", nose: "std", roof: .88, hood: .54, belt: .60, wsBase: .27, wsTop: .39, roofEnd: .90, glassEnd: .95, wa: .20, wr: .82, wheelR: .23, ride: .19, doors: 4, rails: 1, step: 1, len: 4950, wb: 2860, hgt: 1780, gc: 215 }),
    suvBox: P({ tail: "box", nose: "flat", roof: .92, hood: .58, belt: .62, wsBase: .24, wsTop: .34, roofEnd: .93, glassEnd: .96, wa: .19, wr: .84, wheelR: .24, ride: .22, doors: 4, rails: 1, step: 1, len: 4760, wb: 2590, hgt: 1970, gc: 240 }),
    van: P({ tail: "box", nose: "short", roof: .96, hood: .52, belt: .60, wsBase: .18, wsTop: .30, roofEnd: .95, glassEnd: .96, wa: .17, wr: .85, wheelR: .19, ride: .15, doors: 4, rails: 1, step: 1, len: 4750, wb: 2980, hgt: 1880, gc: 165 }),
    vanHigh: P({ tail: "box", nose: "short", roof: 1.0, hood: .54, belt: .62, wsBase: .16, wsTop: .27, roofEnd: .96, glassEnd: .90, wa: .16, wr: .86, wheelR: .18, ride: .16, doors: 4, rails: 1, step: 1, len: 5500, wb: 3400, hgt: 2350, gc: 175 }),
    lcv: P({ tail: "box", nose: "short", roof: .92, hood: .50, belt: .58, wsBase: .20, wsTop: .32, roofEnd: .94, glassEnd: .93, wa: .18, wr: .84, wheelR: .19, ride: .16, doors: 4, rails: 1, step: 1, len: 4400, wb: 2790, hgt: 1840, gc: 170 }),
    pickup: P({ tail: "bed", nose: "std", roof: .88, hood: .56, belt: .60, wsBase: .22, wsTop: .33, roofEnd: .52, glassEnd: .56, bedStart: .58, wa: .19, wr: .84, wheelR: .24, ride: .22, doors: 4, rails: 1, step: 1, len: 5330, wb: 3220, hgt: 1850, gc: 235 }),
    pickupAng: P({ tail: "bed", nose: "flat", roof: .84, hood: .62, belt: .64, wsBase: .20, wsTop: .34, roofEnd: .50, glassEnd: .54, bedStart: .55, wa: .19, wr: .84, wheelR: .26, ride: .26, doors: 4, rails: 0, step: 1, len: 5680, wb: 3560, hgt: 1790, gc: 300 }),
    quad: P({ tail: "box", nose: "flat", roof: .96, hood: .58, belt: .60, wsBase: .14, wsTop: .22, roofEnd: .92, glassEnd: .94, wa: .17, wr: .83, wheelR: .17, ride: .16, doors: 2, rails: 0, step: 0, len: 2410, wb: 1730, hgt: 1470, gc: 160 }),
    kei: P({ tail: "box", nose: "short", roof: .94, hood: .54, belt: .60, wsBase: .18, wsTop: .28, roofEnd: .92, glassEnd: .94, wa: .18, wr: .84, wheelR: .17, ride: .15, doors: 4, rails: 0, step: 0, len: 3395, wb: 2460, hgt: 1650, gc: 155 })
  };

  var MODEL = [
    { b: "peugeot", m: /208|e-208/, p: "hatch", g: "II · CMP", sig: "3 griffes LED" },
    { b: "peugeot", m: /2008|e-2008/, p: "suv", g: "II · e-CMP", sig: "3 griffes LED" },
    { b: "peugeot", m: /3008/, y: [2016, 2023], p: "suv", g: "II · EMP2", sig: "3 griffes LED" },
    { b: "peugeot", m: /3008|5008/, y: [2024, 2027], p: "suvCoupe", g: "III · STLA Medium", sig: "Fastback LED" },
    { b: "peugeot", m: /5008/, y: [2017, 2023], p: "suvBig", g: "II · EMP2", sig: "3 griffes LED" },
    { b: "peugeot", m: /308/, p: "hatch", g: "III · EMP2", sig: "3 griffes LED" },
    { b: "peugeot", m: /508/, p: "fast", g: "II · EMP2", sig: "3 griffes LED" },
    { b: "peugeot", m: /partner|combi/, p: "lcv", g: "III · K9", sig: "Vertical LED" },
    { b: "peugeot", m: /expert|traveller/, p: "van", g: "III · K0", sig: "Vertical LED" },
    { b: "peugeot", m: /boxer/, p: "vanHigh", g: "X250", sig: "Vertical" },
    { b: "citroen", m: /c3/, p: "hatch", g: "III / IV", sig: "Double chevron" },
    { b: "citroen", m: /c4/, p: "suvCoupe", g: "III · CMP", sig: "Double chevron" },
    { b: "citroen", m: /c5/, p: "suv", g: "Aircross · EMP2", sig: "Double chevron" },
    { b: "citroen", m: /berlingo/, p: "lcv", g: "III · K9", sig: "Double chevron" },
    { b: "citroen", m: /jumpy|spacetourer/, p: "van", g: "III · K0", sig: "Double chevron" },
    { b: "citroen", m: /jumper/, p: "vanHigh", g: "X250", sig: "Chevron" },
    { b: "citroen", m: /ami/, p: "quad", g: "Quadricycle L6e", sig: "Bloc LED" },
    { b: "renault", m: /clio/, p: "hatch", g: "V · CMF-B", sig: "C-Shape LED" },
    { b: "renault", m: /captur/, p: "suv", g: "II · CMF-B", sig: "C-Shape LED" },
    { b: "renault", m: /megane/, y: [2016, 2021], p: "hatch", g: "IV · CMF-C", sig: "C-Shape LED" },
    { b: "renault", m: /megane/, y: [2022, 2027], p: "suv", g: "E-Tech · CMF-EV", sig: "Nouvel R LED" },
    { b: "renault", m: /scenic/, p: "suv", g: "E-Tech · CMF-EV", sig: "Nouvel R LED" },
    { b: "renault", m: /austral|arkana|espace/, p: "suvCoupe", g: "CMF-CD", sig: "C-Shape LED" },
    { b: "renault", m: /zoe/, p: "hatch", g: "ZE50 · CMF-A EV", sig: "C-Shape LED" },
    { b: "renault", m: /twingo/, p: "city", g: "III", sig: "Rond LED" },
    { b: "renault", m: /r5/, p: "hatch", g: "AmpR Small", sig: "R5 pixel LED" },
    { b: "renault", m: /kangoo/, p: "lcv", g: "III · CMF-B", sig: "C-Shape LED" },
    { b: "renault", m: /trafic/, p: "van", g: "III", sig: "C-Shape" },
    { b: "renault", m: /master/, p: "vanHigh", g: "III", sig: "C-Shape" },
    { b: "dacia", m: /sandero|logan/, p: "hatch", g: "III · CMF-B", sig: "D-Link LED" },
    { b: "dacia", m: /duster/, p: "suv", g: "III · CMF-B", sig: "D-Link LED" },
    { b: "dacia", m: /jogger/, p: "estate", g: "CMF-B", sig: "D-Link LED" },
    { b: "dacia", m: /spring/, p: "city", g: "CMF-A EV", sig: "D-Link LED" },
    { b: "dacia", m: /bigster/, p: "suv", g: "CMF-B", sig: "D-Link LED" },
    { b: "volkswagen", m: /golf/, p: "hatch", g: "VII / VIII · MQB", sig: "Barre LED IQ" },
    { b: "volkswagen", m: /polo/, p: "hatch", g: "VI · MQB-A0", sig: "Barre LED" },
    { b: "volkswagen", m: /tiguan/, p: "suv", g: "II / III · MQB", sig: "Barre LED IQ" },
    { b: "volkswagen", m: /passat/, p: "estate", g: "B8 / B9 · MQB", sig: "Barre LED IQ" },
    { b: "volkswagen", m: /id\.3/, p: "hatch", g: "MEB", sig: "Barre LED full" },
    { b: "volkswagen", m: /id\.4|id\.5/, p: "suvCoupe", g: "MEB", sig: "Barre LED full" },
    { b: "volkswagen", m: /id\.7/, p: "sedanAero", g: "MEB", sig: "Barre LED full" },
    { b: "volkswagen", m: /id\.buzz/, p: "van", g: "MEB", sig: "Barre LED full" },
    { b: "volkswagen", m: /touareg/, p: "suvBig", g: "III · MLB", sig: "Barre LED IQ" },
    { b: "volkswagen", m: /caddy/, p: "lcv", g: "V · MQB", sig: "Barre LED" },
    { b: "volkswagen", m: /transporter|california|crafter/, p: "vanHigh", g: "T6 / Crafter", sig: "Barre" },
    { b: "volkswagen", m: /amarok/, p: "pickup", g: "II", sig: "Barre LED" },
    { b: "audi", m: /a3|q3/, p: "hatch", g: "MQB", sig: "Matrix segmenté" },
    { b: "audi", m: /a4|a5/, p: "estate", g: "B9 · MLB", sig: "Matrix segmenté" },
    { b: "audi", m: /a6|a7|a8/, p: "sedan", g: "C8 · MLB", sig: "Matrix OLED" },
    { b: "audi", m: /q5|q7|q8/, p: "suvBig", g: "MLB", sig: "Matrix OLED" },
    { b: "audi", m: /q4|q6/, p: "suvCoupe", g: "MEB / PPE", sig: "Matrix pixel" },
    { b: "audi", m: /e-tron/, p: "suvCoupe", g: "PPE / GT", sig: "Matrix pixel" },
    { b: "bmw", m: /serie 1|serie 2/, p: "hatch", g: "F40 / U06", sig: "Double L LED" },
    { b: "bmw", m: /serie 3|serie 4|i4/, p: "sedan", g: "G20 / G26", sig: "Double L LED" },
    { b: "bmw", m: /serie 5|i5/, p: "sedan", g: "G30 / G60", sig: "Double L LED" },
    { b: "bmw", m: /x1|x2|ix1/, p: "suv", g: "U11", sig: "Double L LED" },
    { b: "bmw", m: /x3|ix3/, p: "suv", g: "G01 / G45", sig: "Double L LED" },
    { b: "bmw", m: /x5|x6|x7/, p: "suvBig", g: "G05 / G07", sig: "Iconic Glow" },
    { b: "bmw", m: /ix/, p: "suvCoupe", g: "i20", sig: "Slim LED" },
    { b: "bmw", m: /i3/, p: "kei", g: "i3 / Neue Klasse", sig: "Slim LED" },
    { b: "mercedes", m: /classe a|cla|gla|glb/, p: "hatch", g: "MFA2", sig: "Étoile pixel" },
    { b: "mercedes", m: /classe c|glc/, p: "sedan", g: "MRA2", sig: "Étoile pixel" },
    { b: "mercedes", m: /classe e|gle|gls/, p: "sedan", g: "MRA2", sig: "Étoile Digital" },
    { b: "mercedes", m: /eqa|eqb/, p: "suv", g: "EVA-lite", sig: "Barre EQ" },
    { b: "mercedes", m: /eqe|eqs/, p: "sedanAero", g: "EVA2", sig: "Barre EQ full" },
    { b: "mercedes", m: /vito|viano|eqv/, p: "van", g: "V-Class", sig: "Barre LED" },
    { b: "mercedes", m: /sprinter|citan/, p: "vanHigh", g: "Sprinter", sig: "Barre" },
    { b: "porsche", m: /911/, p: "fast", g: "992", sig: "4 points LED" },
    { b: "porsche", m: /718/, p: "coupe", g: "982", sig: "4 points LED" },
    { b: "porsche", m: /taycan/, p: "sedanAero", g: "J1", sig: "4 points Matrix" },
    { b: "porsche", m: /macan/, p: "suvCoupe", g: "PPE", sig: "4 points Matrix" },
    { b: "porsche", m: /cayenne|panamera/, p: "suvBig", g: "MLB", sig: "4 points Matrix" },
    { b: "tesla", m: /model 3/, p: "sedanAero", g: "Highland", sig: "Barre fine LED" },
    { b: "tesla", m: /model y/, p: "suvCoupe", g: "Juniper", sig: "Barre fine LED" },
    { b: "tesla", m: /model s/, p: "sedanAero", g: "Palladium", sig: "Barre fine LED" },
    { b: "tesla", m: /model x/, p: "suvCoupe", g: "Palladium", sig: "Barre fine LED" },
    { b: "tesla", m: /cybertruck/, p: "pickupAng", g: "Exosquelette inox", sig: "Barre full-width" },
    { b: "ford", m: /fiesta/, p: "hatch", g: "VII", sig: "C-Shape" },
    { b: "ford", m: /focus/, p: "hatch", g: "IV · C2", sig: "C-Shape" },
    { b: "ford", m: /puma/, p: "suv", g: "C2", sig: "C-Shape" },
    { b: "ford", m: /kuga/, p: "suv", g: "C2", sig: "C-Shape" },
    { b: "ford", m: /mustang/, y: [2015, 2023], p: "coupe", g: "VI", sig: "3 barres LED" },
    { b: "ford", m: /mach-e/, p: "suvCoupe", g: "GE1", sig: "3 barres LED" },
    { b: "ford", m: /ranger/, p: "pickup", g: "T6.2", sig: "C-Shape" },
    { b: "ford", m: /f-150/, p: "pickup", g: "Lightning", sig: "Barre full-width" },
    { b: "ford", m: /transit|tourneo/, p: "vanHigh", g: "V363", sig: "C-Shape" },
    { b: "toyota", m: /aygo/, p: "city", g: "X · TNGA-B", sig: "Rond LED" },
    { b: "toyota", m: /yaris/, p: "hatch", g: "IV · TNGA-B", sig: "C-Shape LED" },
    { b: "toyota", m: /corolla/, p: "hatch", g: "XII · TNGA-C", sig: "C-Shape LED" },
    { b: "toyota", m: /c-hr/, p: "suvCoupe", g: "TNGA-C", sig: "C-Shape LED" },
    { b: "toyota", m: /rav4/, p: "suv", g: "V · TNGA-K", sig: "C-Shape LED" },
    { b: "toyota", m: /bz4x/, p: "suvCoupe", g: "e-TNGA", sig: "Barre LED" },
    { b: "toyota", m: /hilux/, p: "pickup", g: "IMV", sig: "C-Shape" },
    { b: "toyota", m: /land cruiser/, p: "suvBox", g: "300 / 250", sig: "Bloc LED" },
    { b: "toyota", m: /proace/, p: "van", g: "K0 rebadgé", sig: "Vertical" },
    { b: "honda", m: /jazz/, p: "kei", g: "IV · e:HEV", sig: "Barre LED" },
    { b: "honda", m: /civic/, p: "hatch", g: "XI · e:HEV", sig: "Barre LED" },
    { b: "honda", m: /cr-v|zr-v|hr-v/, p: "suv", g: "VI", sig: "Barre LED" },
    { b: "nissan", m: /micra/, p: "city", g: "V", sig: "Boomerang LED" },
    { b: "nissan", m: /juke/, p: "suv", g: "II · CMF-B", sig: "Boomerang LED" },
    { b: "nissan", m: /qashqai/, p: "suv", g: "III · CMF-C", sig: "Boomerang LED" },
    { b: "nissan", m: /leaf/, p: "hatch", g: "ZE1", sig: "Boomerang LED" },
    { b: "nissan", m: /ariya/, p: "suvCoupe", g: "CMF-EV", sig: "Barre pixel" },
    { b: "nissan", m: /navara/, p: "pickup", g: "NP300", sig: "Boomerang" },
    { b: "mazda", m: /mazda2/, p: "city", g: "III", sig: "Signature wing" },
    { b: "mazda", m: /mazda3/, p: "hatch", g: "IV", sig: "Signature wing" },
    { b: "mazda", m: /cx-3|cx-30|cx-5|cx-60|cx-80/, p: "suv", g: "Skyactiv", sig: "Signature wing" },
    { b: "mazda", m: /mx-5/, p: "roadster", g: "ND", sig: "Rond LED" },
    { b: "mazda", m: /mx-30/, p: "suvCoupe", g: "EV / R-EV", sig: "Signature wing" },
    { b: "hyundai", m: /i10|i20|i30/, p: "hatch", g: "III", sig: "Parametric pixel" },
    { b: "hyundai", m: /kona/, p: "suv", g: "SX2", sig: "Seamless horizon" },
    { b: "hyundai", m: /tucson/, p: "suv", g: "NX4", sig: "Parametric pixel" },
    { b: "hyundai", m: /ioniq 5/, p: "suvCoupe", g: "E-GMP", sig: "Parametric pixel" },
    { b: "hyundai", m: /ioniq 6/, p: "sedanAero", g: "E-GMP", sig: "Parametric pixel" },
    { b: "hyundai", m: /ioniq 9/, p: "suvBig", g: "E-GMP", sig: "Parametric pixel" },
    { b: "hyundai", m: /inster/, p: "city", g: "E-GMP lite", sig: "Pixel rond" },
    { b: "kia", m: /picanto|rio/, p: "city", g: "III / IV", sig: "Star-map LED" },
    { b: "kia", m: /ceed|xcceed|stonic/, p: "hatch", g: "CD", sig: "Star-map LED" },
    { b: "kia", m: /sportage|sorento/, p: "suv", g: "NQ5 / MQ4", sig: "Star-map LED" },
    { b: "kia", m: /niro/, p: "suv", g: "SG2", sig: "Star-map LED" },
    { b: "kia", m: /ev6|ev9/, p: "suvCoupe", g: "E-GMP", sig: "Star-map LED" },
    { b: "kia", m: /ev3|ev4|ev5/, p: "suv", g: "E-GMP lite", sig: "Star-map LED" },
    { b: "volvo", m: /xc40|ex40|ec40|c40/, p: "suvCoupe", g: "CMA", sig: "Marteau de Thor" },
    { b: "volvo", m: /ex30/, p: "suv", g: "SEA", sig: "Marteau pixel" },
    { b: "volvo", m: /xc60|s60|v60/, p: "suv", g: "SPA", sig: "Marteau de Thor" },
    { b: "volvo", m: /xc90|ex90|s90|v90/, p: "suvBig", g: "SPA2", sig: "Marteau pixel" },
    { b: "land-rover", m: /defender/, p: "suvBox", g: "L663 · D7x", sig: "Bloc carré LED" },
    { b: "land-rover", m: /discovery/, p: "suvBig", g: "L462", sig: "Bloc LED" },
    { b: "land-rover", m: /evoque|velar/, p: "suvCoupe", g: "PTA / MLA", sig: "Slim LED" },
    { b: "land-rover", m: /range/, p: "suvBig", g: "L460 · MLA", sig: "Slim LED" },
    { b: "jeep", m: /wrangler|gladiator/, p: "suvBox", g: "JL / JT", sig: "Rond 7 fentes" },
    { b: "jeep", m: /renegade|avenger|compass/, p: "suv", g: "CMP / STLA", sig: "Rond LED" },
    { b: "jeep", m: /cherokee/, p: "suvBig", g: "WL", sig: "Slim LED" },
    { b: "fiat", m: /500/, y: [2018, 2023], p: "city", g: "III · hybride", sig: "Rond rétro" },
    { b: "fiat", m: /500e|600e/, p: "city", g: "EV · CMP", sig: "Rond LED" },
    { b: "fiat", m: /panda/, p: "city", g: "III / Grande", sig: "Carré LED" },
    { b: "fiat", m: /tipo/, p: "hatch", g: "II", sig: "C-Shape" },
    { b: "fiat", m: /doblo|scudo|ulysses/, p: "lcv", g: "K9 / K0", sig: "Vertical" },
    { b: "fiat", m: /ducato/, p: "vanHigh", g: "X250", sig: "Vertical" },
    { b: "alfa-romeo", m: /giulia/, p: "sedan", g: "Giorgio", sig: "Trilobo LED" },
    { b: "alfa-romeo", m: /stelvio/, p: "suv", g: "Giorgio", sig: "Trilobo LED" },
    { b: "alfa-romeo", m: /tonale|junior/, p: "suvCoupe", g: "STLA / CMP", sig: "Trilobo 3+3" },
    { b: "mini", m: /cooper/, p: "city", g: "F56 / J01", sig: "Rond Union Jack" },
    { b: "mini", m: /countryman|aceman/, p: "suv", g: "U25 / J05", sig: "Rond Matrix" },
    { b: "mini", m: /clubman|paceman/, p: "estate", g: "F54", sig: "Rond Union Jack" },
    { b: "suzuki", m: /jimny/, p: "suvBox", g: "JB74", sig: "Rond LED" },
    { b: "suzuki", m: /swift|ignis|baleno/, p: "city", g: "HEARTECT", sig: "C-Shape" },
    { b: "suzuki", m: /vitara|s-cross/, p: "suv", g: "HEARTECT", sig: "C-Shape" },
    { b: "subaru", m: /wrx|levorg|impreza/, p: "sedan", g: "SGP", sig: "C-Shape LED" },
    { b: "subaru", m: /forester|outback|xv|crosstrek|solterra/, p: "suv", g: "SGP / e-TNGA", sig: "C-Shape LED" },
    { b: "subaru", m: /brz/, p: "coupe", g: "ZD8", sig: "C-Shape LED" },
    { b: "byd", m: /dolphin|atto 2/, p: "hatch", g: "e-Platform 3", sig: "Barre Ocean" },
    { b: "byd", m: /atto 3|seal|han|song/, p: "sedanAero", g: "CTB", sig: "Barre Dragon" },
    { b: "byd", m: /tang/, p: "suvBig", g: "CTB", sig: "Barre Dragon" },
    { b: "mg", m: /mg3|mg4/, p: "hatch", g: "MSP", sig: "Barre Cyber" },
    { b: "mg", m: /zs|hs/, p: "suv", g: "MSP", sig: "Barre Cyber" },
    { b: "mg", m: /mg5/, p: "estate", g: "MSP", sig: "Barre Cyber" },
    { b: "mg", m: /cyberster/, p: "roadster", g: "MSP", sig: "Barre Cyber" },
    { b: "isuzu", m: /d-max|mu-x/, p: "pickup", g: "RG", sig: "Bloc LED" },
    { b: "ssangyong", m: /rexton|musso/, p: "pickup", g: "Q200", sig: "Bloc LED" },
    { b: "ssangyong", m: /torres|korando|tivoli/, p: "suv", g: "J100", sig: "Bloc LED" },
    { b: "xiaomi", m: /su7/, p: "sedanAero", g: "Modena", sig: "Barre pixel" },
    { b: "xiaomi", m: /yu7/, p: "suvCoupe", g: "Modena SUV", sig: "Barre pixel" },
    { b: "rivian", m: /r1t/, p: "pickup", g: "Skateboard", sig: "Barre ovale" },
    { b: "rivian", m: /r1s|r2/, p: "suvBig", g: "Skateboard", sig: "Barre ovale" },
    { b: "lucid", m: /air/, p: "sedanAero", g: "LEAP", sig: "Barre micro-LED" },
    { b: "lucid", m: /gravity/, p: "suvCoupe", g: "LEAP SUV", sig: "Barre micro-LED" },
    { b: "polestar", m: /2/, p: "fast", g: "CMA", sig: "Marteau pixel" },
    { b: "polestar", m: /3|4/, p: "suvCoupe", g: "SEA", sig: "Marteau pixel" },
    { b: "cadillac", m: /lyriq|xt4|xt5|xt6/, p: "suvCoupe", g: "Ultium", sig: "Vertical slim" },
    { b: "cadillac", m: /ct4|ct5|escalade/, p: "sedan", g: "Alpha / T1", sig: "Vertical slim" },
    { b: "chevrolet", m: /silverado/, p: "pickup", g: "T1", sig: "Double C" },
    { b: "chevrolet", m: /corvette|camaro/, p: "coupe", g: "C8 / Alpha", sig: "Slim LED" },
    { b: "chevrolet", m: /bolt|equinox|blazer|tahoe|suburban/, p: "suv", g: "BEV3 / T1", sig: "Double C" },
    { b: "alpine", m: /a110/, p: "coupe", g: "A110 · alu", sig: "4 ronds LED" },
    { b: "alpine", m: /a290|a390/, p: "hatch", g: "AmpR", sig: "4 ronds LED" },
    { b: "smart", m: /#1|#3|#5/, p: "suv", g: "SEA", sig: "Barre pixel" },
    { b: "smart", m: /fortwo|forfour/, p: "city", g: "453", sig: "Rond LED" },
    { b: "opel", m: /corsa|grandland|crossland|mokka/, p: "suv", g: "CMP / STLA", sig: "Vizor LED" },
    { b: "opel", m: /astra/, p: "hatch", g: "L · EMP2", sig: "Vizor LED" },
    { b: "opel", m: /vivaro|zafira/, p: "van", g: "K0", sig: "Vizor" },
    { b: "opel", m: /movano/, p: "vanHigh", g: "X62", sig: "Vertical" },
    { b: "skoda", m: /fabia|scala|kamiq/, p: "hatch", g: "MQB-A0", sig: "Barre segmentée" },
    { b: "skoda", m: /octavia|superb/, p: "estate", g: "MQB", sig: "Barre segmentée" },
    { b: "skoda", m: /karoq|kodiaq/, p: "suv", g: "MQB", sig: "Barre segmentée" },
    { b: "skoda", m: /enyaq|elroq/, p: "suvCoupe", g: "MEB", sig: "Crystal LED" },
    { b: "seat", m: /ibiza|arona/, p: "hatch", g: "MQB-A0", sig: "Triangulaire LED" },
    { b: "seat", m: /leon|ateca|tarraco/, p: "suv", g: "MQB", sig: "Triangulaire LED" },
    { b: "cupra", m: /formentor|terramar|ateca/, p: "suvCoupe", g: "MQB", sig: "Triangulaire LED" },
    { b: "cupra", m: /born|tavascan/, p: "suvCoupe", g: "MEB", sig: "Triangulaire LED" },
    { b: "cupra", m: /leon/, p: "hatchSport", g: "MQB", sig: "Triangulaire LED" },
    { b: "ds", m: /ds 3|ds 4|ds 7|ds 9/, p: "suvCoupe", g: "CMP / EMP2", sig: "Écaille LED" },
    { b: "lancia", m: /ypsilon/, p: "city", g: "IV · CMP", sig: "Calice LED" },
    { b: "abarth", m: /500e|600e/, p: "city", g: "EV · CMP", sig: "Rond LED" },
    { b: "jaguar", m: /i-pace/, p: "suvCoupe", g: "J1", sig: "Slim J-blade" },
    { b: "jaguar", m: /xe|xf|f-pace|e-pace/, p: "sedan", g: "JLR", sig: "J-blade" },
    { b: "jaguar", m: /f-type/, p: "coupe", g: "X152", sig: "J-blade" },
    { b: "genesis", m: /gv60|gv70|gv80/, p: "suvCoupe", g: "E-GMP / MRA", sig: "2 lignes Quad" },
    { b: "genesis", m: /g80/, p: "sedan", g: "MRA", sig: "2 lignes Quad" },
    { b: "lexus", m: /ux|nx|rx/, p: "suvCoupe", g: "TNGA", sig: "L-finesse" },
    { b: "lexus", m: /rz|es|is/, p: "sedanAero", g: "e-TNGA / TNGA", sig: "L-finesse" },
    { b: "infiniti", m: /q50|q60|qx50|qx60|qx80/, p: "sedan", g: "FM / D", sig: "Double arche" },
    { b: "acura", m: /integra|tlx|mdx|rdx|zdx/, p: "suv", g: "Acura / Ultium", sig: "Chicane LED" },
    { b: "zeekr", m: /001|007|009|x/, p: "sedanAero", g: "SEA", sig: "Barre cristal" },
    { b: "nio", m: /et5|et7/, p: "sedanAero", g: "NT2", sig: "Barre horizon" },
    { b: "nio", m: /el6|el7|es6|es8/, p: "suvCoupe", g: "NT2", sig: "Barre horizon" },
    { b: "xpeng", m: /p7|p5/, p: "sedanAero", g: "Edward", sig: "Barre X-Robot" },
    { b: "xpeng", m: /g9|g6/, p: "suvCoupe", g: "Edward", sig: "Barre X-Robot" },
    { b: "leapmotor", m: /t03/, p: "city", g: "T platform", sig: "Barre LED" },
    { b: "leapmotor", m: /c10|c11|c01/, p: "suvCoupe", g: "LEAP 3", sig: "Barre LED" },
    { b: "lynk-co", m: /01|02|05|09/, p: "suv", g: "CMA", sig: "Barre segmentée" },
    { b: "omoda", m: /5|7/, p: "suvCoupe", g: "T1X", sig: "Barre diamant" },
    { b: "jaecoo", m: /7|8/, p: "suvBox", g: "T1X", sig: "Barre diamant" },
    { b: "chery", m: /tiggo|arrizo/, p: "suv", g: "T1X", sig: "Barre diamant" },
    { b: "gwm", m: /poer|tank/, p: "pickup", g: "P71 / TANK", sig: "Bloc LED" },
    { b: "gwm", m: /haval|ora|wey/, p: "suv", g: "Lemon", sig: "Barre LED" },
    { b: "geely", m: /coolray|emgrand|starray|monjaro/, p: "suv", g: "BMA / CMA", sig: "Barre LED" },
    { b: "seres", m: /3|5|7/, p: "suvBig", g: "DE-i", sig: "Barre LED" },
    { b: "aiways", m: /u5|u6/, p: "suv", g: "MAS", sig: "Barre LED" }
  ];

  function segProfile(seg) {
    var s = String(seg || "").toLowerCase();
    if (/quadricycle/.test(s)) return "quad";
    if (/pick-?up/.test(s)) return "pickup";
    if (/tout-terrain/.test(s)) return "suvBox";
    if (/utilitaire|fourgon/.test(s)) return "vanHigh";
    if (/van|monospace|combi/.test(s)) return "van";
    if (/ludospace/.test(s)) return "lcv";
    if (/break/.test(s)) return "estate";
    if (/fastback|berline sport/.test(s)) return "fast";
    if (/coupé|coupe|cabriolet|roadster/.test(s)) return "coupe";
    if (/suv.*coupé|suv.*coupe/.test(s)) return "suvCoupe";
    if (/suv.*(7 places|luxe|familial)/.test(s)) return "suvBig";
    if (/suv/.test(s)) return "suv";
    if (/berline/.test(s)) return "sedan";
    if (/compacte/.test(s)) return "hatch";
    if (/citadine|micro|kei/.test(s)) return "city";
    return "hatch";
  }

  function resolve(e) {
    if (!e) return null;
    var hit = null, i;
    for (i = 0; i < MODEL.length; i++) {
      var r = MODEL[i];
      if (r.b !== e.brand) continue;
      if (!r.m.test(String(e.modelName).toLowerCase())) continue;
      if (r.y && (e.y1 < r.y[0] || e.y0 > r.y[1])) continue;
      hit = r; break;
    }
    var pk = hit ? hit.p : segProfile(e.seg);
    var base = PROFILES[pk] || PROFILES.hatch;
    var p = {};
    for (var k in base) if (Object.prototype.hasOwnProperty.call(base, k)) p[k] = base[k];
    if (e.ev) p.ride = Math.max(p.ride, 0.12);
    if (/sport|rs|gti|amg|type r|quadrifoglio|gt|performance|plaid|brabus|abarth/i.test(e.label + " " + e.code) && pk !== "quad") {
      p.wheelR = Math.min(0.27, p.wheelR + 0.02);
      p.ride = Math.max(0.07, p.ride - 0.02);
    }
    return {
      key: pk, prof: p, gen: hit ? hit.g : (e.seg || "—"),
      sig: hit ? hit.sig : "Signature constructeur",
      brand: e.brand, brandName: e.brandName, model: e.modelName, engine: e
    };
  }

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
  function sh(c, t) {
    var a = rgb(c);
    return hx(t >= 0 ? a.map(function (v) { return v + (255 - v) * t; }) : a.map(function (v) { return v * (1 + t); }));
  }
  function lum(c) { var a = rgb(c); return (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }
  function nf(n) { return Number(n || 0).toLocaleString("fr-FR"); }
  function tintsFor(b) { return TINTS[b] || TINT_FALLBACK; }
  function paintOf(e) { return OPT.paint || tintsFor(e.brand)[0][1]; }
  function paintName(e) {
    var c = String(paintOf(e)).toLowerCase(), t = tintsFor(e.brand), i;
    for (i = 0; i < t.length; i++) if (t[i][1].toLowerCase() === c) return t[i][0];
    for (i = 0; i < TINT_FALLBACK.length; i++) if (TINT_FALLBACK[i][1].toLowerCase() === c) return TINT_FALLBACK[i][0];
    return "Teinte personnalisée";
  }

  function wheelStyle(e) {
    if (e.ev) return "aero";
    if (/pick|tout-terrain|châssis/i.test(e.seg || "")) return "offroad";
    if (/utilitaire|van|ludospace/i.test(e.seg || "")) return "steel";
    if (e.hp >= 250) return "multi";
    if (e.hp >= 150) return "sport";
    return "twin";
  }
  function wheelSVG(cx, cy, r, style, brake, uid) {
    var s = [], i, a, ri = r * 0.62, hub = r * 0.17;
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#0d1114"/>');
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r * 0.97).toFixed(1) + '" fill="none" stroke="#1c2429" stroke-width="' + (r * 0.10).toFixed(1) + '"/>');
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r * 0.80).toFixed(1) + '" fill="#151b20"/>');
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (ri * 1.02).toFixed(1) + '" fill="#2b3339"/>');
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (ri * 0.94).toFixed(1) + '" fill="#8d979e"/>');
    for (i = 0; i < 12; i++) {
      a = i / 12 * Math.PI * 2;
      s.push('<circle cx="' + (cx + Math.cos(a) * ri * 0.80).toFixed(1) + '" cy="' + (cy + Math.sin(a) * ri * 0.80).toFixed(1) + '" r="' + (r * 0.035).toFixed(1) + '" fill="#4a545b"/>');
    }
    s.push('<path d="M' + (cx + ri * 0.55).toFixed(1) + ' ' + (cy - ri * 0.62).toFixed(1) + ' q' + (ri * 0.42).toFixed(1) + ' ' + (ri * 0.30).toFixed(1) + ' ' + (ri * 0.10).toFixed(1) + ' ' + (ri * 0.95).toFixed(1) + ' l' + (-ri * 0.26).toFixed(1) + ' 0 q' + (ri * 0.16).toFixed(1) + ' ' + (-ri * 0.55).toFixed(1) + ' ' + (-ri * 0.16).toFixed(1) + ' ' + (-ri * 0.78).toFixed(1) + ' z" fill="' + brake + '"/>');
    var g = "url(#rim" + uid + ")";
    if (style === "aero") {
      s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + ri.toFixed(1) + '" fill="' + g + '"/>');
      for (i = 0; i < 7; i++) {
        a = i / 7 * Math.PI * 2;
        s.push('<path d="M' + (cx + Math.cos(a) * hub * 1.3).toFixed(1) + ' ' + (cy + Math.sin(a) * hub * 1.3).toFixed(1) +
          ' L' + (cx + Math.cos(a + 0.55) * ri * 0.94).toFixed(1) + ' ' + (cy + Math.sin(a + 0.55) * ri * 0.94).toFixed(1) +
          ' L' + (cx + Math.cos(a + 0.16) * ri * 0.94).toFixed(1) + ' ' + (cy + Math.sin(a + 0.16) * ri * 0.94).toFixed(1) + ' Z" fill="#0f1519" opacity=".55"/>');
      }
    } else if (style === "steel") {
      s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + ri.toFixed(1) + '" fill="' + g + '"/>');
      for (i = 0; i < 5; i++) {
        a = i / 5 * Math.PI * 2;
        s.push('<circle cx="' + (cx + Math.cos(a) * ri * 0.62).toFixed(1) + '" cy="' + (cy + Math.sin(a) * ri * 0.62).toFixed(1) + '" r="' + (ri * 0.19).toFixed(1) + '" fill="#0f1519" opacity=".6"/>');
      }
    } else if (style === "offroad") {
      s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + ri.toFixed(1) + '" fill="' + g + '"/>');
      for (i = 0; i < 6; i++) {
        a = i / 6 * Math.PI * 2;
        s.push('<path d="M' + (cx + Math.cos(a - 0.16) * hub).toFixed(1) + ' ' + (cy + Math.sin(a - 0.16) * hub).toFixed(1) +
          ' L' + (cx + Math.cos(a - 0.11) * ri * 0.95).toFixed(1) + ' ' + (cy + Math.sin(a - 0.11) * ri * 0.95).toFixed(1) +
          ' L' + (cx + Math.cos(a + 0.11) * ri * 0.95).toFixed(1) + ' ' + (cy + Math.sin(a + 0.11) * ri * 0.95).toFixed(1) +
          ' L' + (cx + Math.cos(a + 0.16) * hub).toFixed(1) + ' ' + (cy + Math.sin(a + 0.16) * hub).toFixed(1) + ' Z" fill="#151b20" opacity=".62"/>');
      }
      for (i = 0; i < 20; i++) {
        a = i / 20 * Math.PI * 2;
        var bx = cx + Math.cos(a) * r * 0.90, by = cy + Math.sin(a) * r * 0.90;
        s.push('<rect x="' + (bx - r * 0.045).toFixed(1) + '" y="' + (by - r * 0.055).toFixed(1) + '" width="' + (r * 0.09).toFixed(1) + '" height="' + (r * 0.11).toFixed(1) + '" rx="1" fill="#20282d" transform="rotate(' + (a * 180 / Math.PI).toFixed(0) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + ')"/>');
      }
    } else {
      var spokes = style === "multi" ? 10 : 5;
      s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + ri.toFixed(1) + '" fill="#101619"/>');
      for (i = 0; i < spokes; i++) {
        a = i / spokes * Math.PI * 2;
        var w = style === "multi" ? 0.055 : style === "sport" ? 0.13 : 0.10;
        if (style === "twin") {
          [-0.10, 0.10].forEach(function (off) {
            var aa = a + off;
            s.push('<path d="M' + (cx + Math.cos(aa - w * 0.5) * hub).toFixed(1) + ' ' + (cy + Math.sin(aa - w * 0.5) * hub).toFixed(1) +
              ' L' + (cx + Math.cos(aa - w * 0.34) * ri * 0.96).toFixed(1) + ' ' + (cy + Math.sin(aa - w * 0.34) * ri * 0.96).toFixed(1) +
              ' L' + (cx + Math.cos(aa + w * 0.34) * ri * 0.96).toFixed(1) + ' ' + (cy + Math.sin(aa + w * 0.34) * ri * 0.96).toFixed(1) +
              ' L' + (cx + Math.cos(aa + w * 0.5) * hub).toFixed(1) + ' ' + (cy + Math.sin(aa + w * 0.5) * hub).toFixed(1) + ' Z" fill="' + g + '"/>');
          });
        } else {
          s.push('<path d="M' + (cx + Math.cos(a - w) * hub).toFixed(1) + ' ' + (cy + Math.sin(a - w) * hub).toFixed(1) +
            ' L' + (cx + Math.cos(a - w * 0.62) * ri * 0.96).toFixed(1) + ' ' + (cy + Math.sin(a - w * 0.62) * ri * 0.96).toFixed(1) +
            ' L' + (cx + Math.cos(a + w * 0.62) * ri * 0.96).toFixed(1) + ' ' + (cy + Math.sin(a + w * 0.62) * ri * 0.96).toFixed(1) +
            ' L' + (cx + Math.cos(a + w) * hub).toFixed(1) + ' ' + (cy + Math.sin(a + w) * hub).toFixed(1) + ' Z" fill="' + g + '"/>');
        }
      }
    }
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + hub.toFixed(1) + '" fill="' + g + '" stroke="#0f1519" stroke-width="1"/>');
    for (i = 0; i < 5; i++) {
      a = i / 5 * Math.PI * 2 + 0.3;
      s.push('<circle cx="' + (cx + Math.cos(a) * hub * 0.60).toFixed(1) + '" cy="' + (cy + Math.sin(a) * hub * 0.60).toFixed(1) + '" r="' + (hub * 0.15).toFixed(1) + '" fill="#39434a"/>');
    }
    s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + ri.toFixed(1) + '" fill="none" stroke="#79838a" stroke-width="1.2" opacity=".8"/>');
    return s.join("");
  }

  function headSignature(brand, x, y, w, h, ev) {
    var s = [], i, led = ev ? "#8fe9ff" : "#dff2ff";
    if (brand === "peugeot") {
      for (i = 0; i < 3; i++) s.push('<rect x="' + (x + i * w * 0.26).toFixed(1) + '" y="' + (y + h * 0.10).toFixed(1) + '" width="' + (w * 0.13).toFixed(1) + '" height="' + (h * 0.80).toFixed(1) + '" rx="' + (h * 0.06).toFixed(1) + '" fill="' + led + '"/>');
    } else if (brand === "citroen") {
      s.push('<path d="M' + x.toFixed(1) + ' ' + (y + h * 0.55).toFixed(1) + ' L' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.12).toFixed(1) + ' L' + (x + w).toFixed(1) + ' ' + (y + h * 0.55).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.16).toFixed(1) + '"/>');
      s.push('<path d="M' + x.toFixed(1) + ' ' + (y + h * 0.92).toFixed(1) + ' L' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.50).toFixed(1) + ' L' + (x + w).toFixed(1) + ' ' + (y + h * 0.92).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.14).toFixed(1) + '" opacity=".8"/>');
    } else if (brand === "renault" || brand === "dacia" || brand === "alpine") {
      s.push('<path d="M' + (x + w * 0.86).toFixed(1) + ' ' + (y + h * 0.12).toFixed(1) + ' L' + (x + w * 0.20).toFixed(1) + ' ' + (y + h * 0.12).toFixed(1) + ' L' + (x + w * 0.20).toFixed(1) + ' ' + (y + h * 0.88).toFixed(1) + ' L' + (x + w * 0.86).toFixed(1) + ' ' + (y + h * 0.88).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.15).toFixed(1) + '"/>');
    } else if (brand === "bmw" || brand === "mini") {
      s.push('<path d="M' + x.toFixed(1) + ' ' + (y + h * 0.30).toFixed(1) + ' L' + (x + w * 0.55).toFixed(1) + ' ' + (y + h * 0.30).toFixed(1) + ' L' + (x + w * 0.55).toFixed(1) + ' ' + (y + h * 0.80).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.16).toFixed(1) + '"/>');
      s.push('<path d="M' + (x + w * 0.45).toFixed(1) + ' ' + (y + h * 0.20).toFixed(1) + ' L' + (x + w).toFixed(1) + ' ' + (y + h * 0.20).toFixed(1) + ' L' + (x + w).toFixed(1) + ' ' + (y + h * 0.70).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.14).toFixed(1) + '" opacity=".85"/>');
    } else if (brand === "volvo" || brand === "polestar") {
      s.push('<rect x="' + x.toFixed(1) + '" y="' + (y + h * 0.34).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (h * 0.18).toFixed(1) + '" rx="' + (h * 0.09).toFixed(1) + '" fill="' + led + '"/>');
      s.push('<rect x="' + (x + w * 0.36).toFixed(1) + '" y="' + (y + h * 0.06).toFixed(1) + '" width="' + (w * 0.20).toFixed(1) + '" height="' + (h * 0.86).toFixed(1) + '" rx="' + (h * 0.09).toFixed(1) + '" fill="' + led + '" opacity=".9"/>');
    } else if (brand === "hyundai" || brand === "kia" || brand === "genesis") {
      for (i = 0; i < 6; i++) s.push('<rect x="' + (x + i * w * 0.17).toFixed(1) + '" y="' + (y + h * 0.30).toFixed(1) + '" width="' + (w * 0.11).toFixed(1) + '" height="' + (h * 0.40).toFixed(1) + '" rx="1" fill="' + led + '"/>');
    } else if (brand === "porsche") {
      for (i = 0; i < 4; i++) s.push('<circle cx="' + (x + w * (0.16 + i * 0.23)).toFixed(1) + '" cy="' + (y + h * 0.5).toFixed(1) + '" r="' + (h * 0.15).toFixed(1) + '" fill="' + led + '"/>');
    } else if (brand === "ford") {
      s.push('<path d="M' + (x + w * 0.82).toFixed(1) + ' ' + (y + h * 0.10).toFixed(1) + ' L' + (x + w * 0.22).toFixed(1) + ' ' + (y + h * 0.10).toFixed(1) + ' L' + (x + w * 0.22).toFixed(1) + ' ' + (y + h * 0.90).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.16).toFixed(1) + '"/>');
    } else if (brand === "nissan" || brand === "infiniti") {
      s.push('<path d="M' + x.toFixed(1) + ' ' + (y + h * 0.86).toFixed(1) + ' L' + (x + w * 0.62).toFixed(1) + ' ' + (y + h * 0.14).toFixed(1) + ' L' + (x + w).toFixed(1) + ' ' + (y + h * 0.40).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.17).toFixed(1) + '"/>');
    } else if (brand === "mercedes") {
      s.push('<rect x="' + x.toFixed(1) + '" y="' + (y + h * 0.30).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (h * 0.16).toFixed(1) + '" rx="' + (h * 0.08).toFixed(1) + '" fill="' + led + '"/>');
      for (i = 0; i < 3; i++) s.push('<circle cx="' + (x + w * (0.22 + i * 0.28)).toFixed(1) + '" cy="' + (y + h * 0.68).toFixed(1) + '" r="' + (h * 0.11).toFixed(1) + '" fill="' + led + '" opacity=".85"/>');
    } else if (brand === "audi") {
      for (i = 0; i < 5; i++) s.push('<rect x="' + (x + i * w * 0.20).toFixed(1) + '" y="' + (y + h * (0.18 + i * 0.05)).toFixed(1) + '" width="' + (w * 0.13).toFixed(1) + '" height="' + (h * 0.30).toFixed(1) + '" rx="1" fill="' + led + '"/>');
    } else if (brand === "jeep") {
      s.push('<circle cx="' + (x + w * 0.30).toFixed(1) + '" cy="' + (y + h * 0.5).toFixed(1) + '" r="' + (h * 0.30).toFixed(1) + '" fill="none" stroke="' + led + '" stroke-width="' + (h * 0.14).toFixed(1) + '"/>');
      s.push('<rect x="' + (x + w * 0.62).toFixed(1) + '" y="' + (y + h * 0.30).toFixed(1) + '" width="' + (w * 0.34).toFixed(1) + '" height="' + (h * 0.40).toFixed(1) + '" rx="2" fill="' + led + '" opacity=".8"/>');
    } else {
      s.push('<rect x="' + x.toFixed(1) + '" y="' + (y + h * 0.30).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (h * 0.22).toFixed(1) + '" rx="' + (h * 0.11).toFixed(1) + '" fill="' + led + '"/>');
      s.push('<rect x="' + (x + w * 0.10).toFixed(1) + '" y="' + (y + h * 0.66).toFixed(1) + '" width="' + (w * 0.80).toFixed(1) + '" height="' + (h * 0.14).toFixed(1) + '" rx="' + (h * 0.07).toFixed(1) + '" fill="' + led + '" opacity=".7"/>');
    }
    return s.join("");
  }

  function grilleSVG(brand, ev, x, y, w, h) {
    var s = [], i, j;
    if (ev) {
      s.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + (h * 0.22).toFixed(1) + '" fill="#1a2228"/>');
      s.push('<rect x="' + (x + w * 0.04).toFixed(1) + '" y="' + (y + h * 0.10).toFixed(1) + '" width="' + (w * 0.92).toFixed(1) + '" height="' + (h * 0.80).toFixed(1) + '" rx="' + (h * 0.18).toFixed(1) + '" fill="#222c33"/>');
      s.push('<rect x="' + (x + w * 0.10).toFixed(1) + '" y="' + (y + h * 0.44).toFixed(1) + '" width="' + (w * 0.80).toFixed(1) + '" height="' + (h * 0.06).toFixed(1) + '" rx="2" fill="#3a4750"/>');
      return s.join("");
    }
    s.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + (h * 0.16).toFixed(1) + '" fill="#12181c"/>');
    if (brand === "bmw") {
      s.push('<rect x="' + (x + w * 0.20).toFixed(1) + '" y="' + (y + h * 0.08).toFixed(1) + '" width="' + (w * 0.26).toFixed(1) + '" height="' + (h * 0.84).toFixed(1) + '" rx="' + (h * 0.18).toFixed(1) + '" fill="#2b343a" stroke="#9aa4ab" stroke-width="1.4"/>');
      s.push('<rect x="' + (x + w * 0.54).toFixed(1) + '" y="' + (y + h * 0.08).toFixed(1) + '" width="' + (w * 0.26).toFixed(1) + '" height="' + (h * 0.84).toFixed(1) + '" rx="' + (h * 0.18).toFixed(1) + '" fill="#2b343a" stroke="#9aa4ab" stroke-width="1.4"/>');
      for (i = 0; i < 5; i++) {
        s.push('<rect x="' + (x + w * 0.24).toFixed(1) + '" y="' + (y + h * (0.16 + i * 0.15)).toFixed(1) + '" width="' + (w * 0.18).toFixed(1) + '" height="' + (h * 0.06).toFixed(1) + '" fill="#0f1418"/>');
        s.push('<rect x="' + (x + w * 0.58).toFixed(1) + '" y="' + (y + h * (0.16 + i * 0.15)).toFixed(1) + '" width="' + (w * 0.18).toFixed(1) + '" height="' + (h * 0.06).toFixed(1) + '" fill="#0f1418"/>');
      }
    } else if (brand === "audi") {
      s.push('<path d="M' + (x + w * 0.14).toFixed(1) + ' ' + (y + h * 0.06).toFixed(1) + ' L' + (x + w * 0.86).toFixed(1) + ' ' + (y + h * 0.06).toFixed(1) + ' L' + (x + w * 0.96).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' L' + (x + w * 0.86).toFixed(1) + ' ' + (y + h * 0.94).toFixed(1) + ' L' + (x + w * 0.14).toFixed(1) + ' ' + (y + h * 0.94).toFixed(1) + ' L' + (x + w * 0.04).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' Z" fill="#242c32" stroke="#9aa4ab" stroke-width="1.4"/>');
      for (i = 0; i < 6; i++) s.push('<rect x="' + (x + w * 0.14).toFixed(1) + '" y="' + (y + h * (0.16 + i * 0.13)).toFixed(1) + '" width="' + (w * 0.72).toFixed(1) + '" height="' + (h * 0.05).toFixed(1) + '" fill="#0f1418"/>');
    } else if (brand === "jeep") {
      for (i = 0; i < 7; i++) s.push('<rect x="' + (x + w * (0.10 + i * 0.115)).toFixed(1) + '" y="' + (y + h * 0.10).toFixed(1) + '" width="' + (w * 0.075).toFixed(1) + '" height="' + (h * 0.80).toFixed(1) + '" rx="' + (h * 0.10).toFixed(1) + '" fill="#2b343a" stroke="#8d979e" stroke-width="1"/>');
    } else if (brand === "mercedes") {
      for (i = 0; i < 4; i++) s.push('<rect x="' + (x + w * 0.06).toFixed(1) + '" y="' + (y + h * (0.14 + i * 0.20)).toFixed(1) + '" width="' + (w * 0.88).toFixed(1) + '" height="' + (h * 0.09).toFixed(1) + '" rx="2" fill="#8d979e" opacity=".85"/>');
      s.push('<circle cx="' + (x + w * 0.5).toFixed(1) + '" cy="' + (y + h * 0.5).toFixed(1) + '" r="' + (h * 0.26).toFixed(1) + '" fill="#c9d2d8"/>');
      s.push('<path d="M' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.28).toFixed(1) + ' L' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' M' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' L' + (x + w * 0.36).toFixed(1) + ' ' + (y + h * 0.66).toFixed(1) + ' M' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' L' + (x + w * 0.64).toFixed(1) + ' ' + (y + h * 0.66).toFixed(1) + '" stroke="#2b343a" stroke-width="1.6"/>');
    } else if (brand === "peugeot") {
      for (i = 0; i < 8; i++) for (j = 0; j < 3; j++)
        s.push('<rect x="' + (x + w * (0.08 + i * 0.11)).toFixed(1) + '" y="' + (y + h * (0.16 + j * 0.26)).toFixed(1) + '" width="' + (w * 0.07).toFixed(1) + '" height="' + (h * 0.16).toFixed(1) + '" rx="1" fill="#39434a"/>');
    } else if (brand === "renault" || brand === "dacia" || brand === "alpine") {
      s.push('<path d="M' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.10).toFixed(1) + ' L' + (x + w * 0.68).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' L' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.90).toFixed(1) + ' L' + (x + w * 0.32).toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' Z" fill="none" stroke="#c9d2d8" stroke-width="2"/>');
      for (i = 0; i < 4; i++) s.push('<rect x="' + (x + w * 0.08).toFixed(1) + '" y="' + (y + h * (0.20 + i * 0.18)).toFixed(1) + '" width="' + (w * 0.84).toFixed(1) + '" height="' + (h * 0.05).toFixed(1) + '" fill="#242c32"/>');
    } else if (brand === "toyota" || brand === "lexus") {
      s.push('<path d="M' + (x + w * 0.06).toFixed(1) + ' ' + (y + h * 0.16).toFixed(1) + ' L' + (x + w * 0.94).toFixed(1) + ' ' + (y + h * 0.16).toFixed(1) + ' L' + (x + w * 0.80).toFixed(1) + ' ' + (y + h * 0.92).toFixed(1) + ' L' + (x + w * 0.20).toFixed(1) + ' ' + (y + h * 0.92).toFixed(1) + ' Z" fill="#242c32" stroke="#8d979e" stroke-width="1.2"/>');
      for (i = 0; i < 5; i++) s.push('<rect x="' + (x + w * 0.16).toFixed(1) + '" y="' + (y + h * (0.26 + i * 0.13)).toFixed(1) + '" width="' + (w * 0.68).toFixed(1) + '" height="' + (h * 0.05).toFixed(1) + '" fill="#0f1418"/>');
    } else if (brand === "kia" || brand === "hyundai") {
      s.push('<path d="M' + (x + w * 0.06).toFixed(1) + ' ' + (y + h * 0.22).toFixed(1) + ' Q' + (x + w * 0.5).toFixed(1) + ' ' + (y + h * 0.02).toFixed(1) + ' ' + (x + w * 0.94).toFixed(1) + ' ' + (y + h * 0.22).toFixed(1) + ' L' + (x + w * 0.86).toFixed(1) + ' ' + (y + h * 0.90).toFixed(1) + ' L' + (x + w * 0.14).toFixed(1) + ' ' + (y + h * 0.90).toFixed(1) + ' Z" fill="#242c32" stroke="#8d979e" stroke-width="1.2"/>');
      for (i = 0; i < 9; i++) s.push('<rect x="' + (x + w * (0.12 + i * 0.086)).toFixed(1) + '" y="' + (y + h * 0.30).toFixed(1) + '" width="' + (w * 0.05).toFixed(1) + '" height="' + (h * 0.52).toFixed(1) + '" rx="1" fill="#0f1418"/>');
    } else {
      for (i = 0; i < 5; i++) s.push('<rect x="' + (x + w * 0.06).toFixed(1) + '" y="' + (y + h * (0.14 + i * 0.17)).toFixed(1) + '" width="' + (w * 0.88).toFixed(1) + '" height="' + (h * 0.08).toFixed(1) + '" rx="2" fill="#39434a"/>');
    }
    return s.join("");
  }

  function bgSVG(uid, W, H) {
    var s = [], g, i;
    if (OPT.bg === "night") {
      g = '<linearGradient id="bg' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a12"/><stop offset=".62" stop-color="#0a1420"/><stop offset="1" stop-color="#04080e"/></linearGradient>';
      s.push('<defs>' + g + '</defs><rect width="' + W + '" height="' + H + '" fill="url(#bg' + uid + ')"/>');
      s.push('<circle cx="' + (W * 0.80) + '" cy="' + (H * 0.18) + '" r="' + (H * 0.10) + '" fill="#cfe4ff" opacity=".16"/>');
      s.push('<circle cx="' + (W * 0.80) + '" cy="' + (H * 0.18) + '" r="' + (H * 0.05) + '" fill="#e8f2ff" opacity=".35"/>');
    } else if (OPT.bg === "workshop") {
      g = '<linearGradient id="bg' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2130"/><stop offset=".55" stop-color="#0d2c3d"/><stop offset="1" stop-color="#061620"/></linearGradient>';
      s.push('<defs>' + g + '</defs><rect width="' + W + '" height="' + H + '" fill="url(#bg' + uid + ')"/>');
      for (i = 0; i < 6; i++) s.push('<rect x="' + (i * W / 6) + '" y="0" width="2" height="' + (H * 0.72) + '" fill="#12455e" opacity=".5"/>');
      s.push('<rect x="0" y="' + (H * 0.70) + '" width="' + W + '" height="3" fill="#31d0ff" opacity=".35"/>');
    } else if (OPT.bg === "outdoor") {
      g = '<linearGradient id="bg' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12405e"/><stop offset=".55" stop-color="#2a6a86"/><stop offset=".72" stop-color="#8fb6c4"/><stop offset="1" stop-color="#3a4a42"/></linearGradient>';
      s.push('<defs>' + g + '</defs><rect width="' + W + '" height="' + H + '" fill="url(#bg' + uid + ')"/>');
      s.push('<path d="M0 ' + (H * 0.62) + ' Q' + (W * 0.25) + ' ' + (H * 0.50) + ' ' + (W * 0.5) + ' ' + (H * 0.60) + ' T' + W + ' ' + (H * 0.56) + ' L' + W + ' ' + (H * 0.72) + ' L0 ' + (H * 0.72) + ' Z" fill="#2f4a44" opacity=".7"/>');
    } else {
      g = '<radialGradient id="bg' + uid + '" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="#1b3d52"/><stop offset=".55" stop-color="#0d2433"/><stop offset="1" stop-color="#05101a"/></radialGradient>';
      s.push('<defs>' + g + '</defs><rect width="' + W + '" height="' + H + '" fill="url(#bg' + uid + ')"/>');
      s.push('<ellipse cx="' + (W * 0.5) + '" cy="' + (H * 0.16) + '" rx="' + (W * 0.34) + '" ry="' + (H * 0.10) + '" fill="#8fd8ff" opacity=".07"/>');
    }
    return s.join("");
  }

  function profileSVG(res, w, h) {
    var uid = ++UID;
    var W = w || 760, H = h || 320;
    var P = res.prof, e = res.engine;
    var sc = OPT.scale;
    var bw = (W - 90) * sc, bh = (H - 92) * sc;
    var x0 = (W - bw) / 2, ground = H - 44;
    var ride = Math.max(6, (P.ride * bh) + OPT.ride * 0.5);
    var sill = ground - ride;
    var roof = ground - P.roof * bh;
    var hood = ground - P.hood * bh;
    var belt = ground - P.belt * bh;
    function u(f) { return x0 + f * bw; }
    var inches = Math.max(14, 16 + OPT.wheel + (e.hp >= 250 ? 2 : 0) + (e.ev ? 1 : 0));
    var r = Math.min(bh * 0.30, P.wheelR * bh * (1 + OPT.wheel * 0.035));
    var wa = u(P.wa), wr = u(P.wr), cy = ground - r;
    var paint = paintOf(e);
    var light = lum(paint) > 0.62;
    var brake = e.hp >= 300 ? "#e0342c" : e.hp >= 200 ? "#d8a12a" : "#7d878e";
    var style = wheelStyle(e);
    var s = [], i;

    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="profil ' + esc(e.brandName + " " + e.modelName) + '" style="display:block;border-radius:14px">');
    s.push('<defs><linearGradient id="pt' + uid + '" x1="0" y1="0" x2="0" y2="1">');
    if (OPT.finish === "mat") {
      s.push('<stop offset="0" stop-color="' + sh(paint, 0.10) + '"/><stop offset=".55" stop-color="' + paint + '"/><stop offset="1" stop-color="' + sh(paint, -0.28) + '"/>');
    } else if (OPT.finish === "pearl") {
      s.push('<stop offset="0" stop-color="' + sh(paint, 0.55) + '"/><stop offset=".30" stop-color="' + sh(paint, 0.18) + '"/><stop offset=".58" stop-color="' + paint + '"/><stop offset=".80" stop-color="' + sh(paint, -0.20) + '"/><stop offset="1" stop-color="' + sh(paint, -0.42) + '"/>');
    } else {
      s.push('<stop offset="0" stop-color="' + sh(paint, 0.42) + '"/><stop offset=".34" stop-color="' + sh(paint, 0.06) + '"/><stop offset=".60" stop-color="' + sh(paint, -0.16) + '"/><stop offset=".82" stop-color="' + sh(paint, -0.34) + '"/><stop offset="1" stop-color="' + sh(paint, -0.50) + '"/>');
    }
    s.push('</linearGradient>');
    s.push('<linearGradient id="gl' + uid + '" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#9fd4e8" stop-opacity="' + (0.55 - OPT.tint * 0.42).toFixed(2) + '"/><stop offset=".5" stop-color="#20323c" stop-opacity="' + (0.72 + OPT.tint * 0.24).toFixed(2) + '"/><stop offset="1" stop-color="#0b1418" stop-opacity=".96"/></linearGradient>');
    s.push('<linearGradient id="rim' + uid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3f6"/><stop offset=".45" stop-color="#aab4bb"/><stop offset=".55" stop-color="#79838a"/><stop offset="1" stop-color="#d5dde2"/></linearGradient>');
    s.push('<linearGradient id="sh' + uid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000000" stop-opacity="0"/><stop offset=".5" stop-color="#000000" stop-opacity="' + OPT.shadow.toFixed(2) + '"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></linearGradient></defs>');
    s.push(bgSVG(uid, W, H));
    if (OPT.refl) s.push('<ellipse cx="' + (W / 2) + '" cy="' + (ground + 16) + '" rx="' + (bw * 0.46).toFixed(1) + '" ry="' + (10 * sc).toFixed(1) + '" fill="#7fd8ff" opacity=".07"/>');
    s.push('<ellipse cx="' + (W / 2) + '" cy="' + (ground + 7) + '" rx="' + (bw * 0.47).toFixed(1) + '" ry="' + (11 * sc).toFixed(1) + '" fill="url(#sh' + uid + ')"/>');

    var d = "M" + u(0.020).toFixed(1) + " " + sill.toFixed(1);
    d += " L" + u(0.008).toFixed(1) + " " + (sill - bh * 0.10).toFixed(1);
    if (P.nose === "flat") d += " L" + u(0.012).toFixed(1) + " " + (hood + bh * 0.02).toFixed(1) + " L" + u(0.055).toFixed(1) + " " + hood.toFixed(1);
    else if (P.nose === "short") d += " Q" + u(0.004).toFixed(1) + " " + (hood + bh * 0.05).toFixed(1) + " " + u(0.055).toFixed(1) + " " + hood.toFixed(1);
    else d += " Q" + u(0.0).toFixed(1) + " " + (hood + bh * 0.08).toFixed(1) + " " + u(0.075).toFixed(1) + " " + hood.toFixed(1);
    d += " L" + u(P.wsBase).toFixed(1) + " " + (hood - bh * 0.012).toFixed(1);
    d += " L" + u(P.wsTop).toFixed(1) + " " + roof.toFixed(1);
    d += " L" + u(P.roofEnd).toFixed(1) + " " + roof.toFixed(1);
    if (P.tail === "notch") {
      d += " L" + u(P.trunk || 0.86).toFixed(1) + " " + (belt - bh * 0.06).toFixed(1);
      d += " L" + u(0.965).toFixed(1) + " " + (belt - bh * 0.05).toFixed(1);
      d += " Q" + u(0.995).toFixed(1) + " " + (belt - bh * 0.02).toFixed(1) + " " + u(0.988).toFixed(1) + " " + (sill - bh * 0.09).toFixed(1);
    } else if (P.tail === "fast") {
      d += " Q" + u(P.roofEnd + 0.16).toFixed(1) + " " + (roof + bh * 0.06).toFixed(1) + " " + u(0.955).toFixed(1) + " " + (belt - bh * 0.02).toFixed(1);
      d += " Q" + u(0.995).toFixed(1) + " " + (belt + bh * 0.02).toFixed(1) + " " + u(0.985).toFixed(1) + " " + (sill - bh * 0.09).toFixed(1);
    } else if (P.tail === "bed") {
      d += " L" + u(P.roofEnd + 0.03).toFixed(1) + " " + belt.toFixed(1);
      d += " L" + u(P.bedStart || 0.58).toFixed(1) + " " + belt.toFixed(1);
      d += " L" + u(P.bedStart || 0.58).toFixed(1) + " " + (belt - bh * 0.10).toFixed(1);
      d += " L" + u(0.985).toFixed(1) + " " + (belt - bh * 0.10).toFixed(1);
      d += " L" + u(0.99).toFixed(1) + " " + (sill - bh * 0.08).toFixed(1);
    } else if (P.tail === "open") {
      d += " L" + u(P.roofEnd + 0.06).toFixed(1) + " " + (belt - bh * 0.02).toFixed(1);
      d += " L" + u(0.94).toFixed(1) + " " + (belt - bh * 0.01).toFixed(1);
      d += " Q" + u(0.99).toFixed(1) + " " + (belt + bh * 0.02).toFixed(1) + " " + u(0.985).toFixed(1) + " " + (sill - bh * 0.09).toFixed(1);
    } else if (P.tail === "box") {
      d += " L" + u(0.972).toFixed(1) + " " + (belt - bh * 0.02).toFixed(1);
      d += " Q" + u(0.995).toFixed(1) + " " + (belt + bh * 0.02).toFixed(1) + " " + u(0.985).toFixed(1) + " " + (sill - bh * 0.09).toFixed(1);
    } else {
      d += " L" + u(0.955).toFixed(1) + " " + (belt + bh * 0.01).toFixed(1);
      d += " Q" + u(0.995).toFixed(1) + " " + (belt + bh * 0.05).toFixed(1) + " " + u(0.985).toFixed(1) + " " + (sill - bh * 0.09).toFixed(1);
    }
    d += " L" + u(0.978).toFixed(1) + " " + sill.toFixed(1) + " Z";
    s.push('<path d="' + d + '" fill="url(#pt' + uid + ')" stroke="' + sh(paint, light ? -0.45 : -0.55) + '" stroke-width="1.4"/>');
    s.push('<path d="M' + u(0.06).toFixed(1) + ' ' + (sill - bh * 0.035).toFixed(1) + ' L' + u(0.94).toFixed(1) + ' ' + (sill - bh * 0.035).toFixed(1) + ' L' + u(0.94).toFixed(1) + ' ' + sill.toFixed(1) + ' L' + u(0.06).toFixed(1) + ' ' + sill.toFixed(1) + ' Z" fill="#0e1418" opacity=".62"/>');
    if (P.step) s.push('<rect x="' + u(0.16).toFixed(1) + '" y="' + (sill + 2).toFixed(1) + '" width="' + (bw * 0.66).toFixed(1) + '" height="' + (5 * sc).toFixed(1) + '" rx="2" fill="#2b343a"/>');

    var gd = "M" + u(P.wsBase + 0.035).toFixed(1) + " " + (belt - bh * 0.012).toFixed(1) +
      " L" + u(P.wsTop + 0.035).toFixed(1) + " " + (roof + bh * 0.035).toFixed(1) +
      " L" + u(Math.min(P.roofEnd - 0.02, P.glassEnd - 0.03)).toFixed(1) + " " + (roof + bh * 0.035).toFixed(1) +
      " L" + u(P.glassEnd).toFixed(1) + " " + (belt - bh * 0.02).toFixed(1) + " Z";
    s.push('<path d="' + gd + '" fill="url(#gl' + uid + ')" stroke="' + sh(paint, -0.55) + '" stroke-width="1.2"/>');
    s.push('<path d="' + gd + '" fill="none" stroke="#cfe8f5" stroke-width="1" opacity=".22"/>');
    var pillars = P.doors >= 4 ? [P.wsTop + (P.glassEnd - P.wsTop) * 0.42, P.wsTop + (P.glassEnd - P.wsTop) * 0.74] : [P.wsTop + (P.glassEnd - P.wsTop) * 0.55];
    pillars.forEach(function (pf) {
      s.push('<path d="M' + u(pf).toFixed(1) + ' ' + (roof + bh * 0.04).toFixed(1) + ' L' + u(pf + 0.012).toFixed(1) + ' ' + (belt - bh * 0.02).toFixed(1) + '" stroke="' + sh(paint, -0.5) + '" stroke-width="' + (4 * sc).toFixed(1) + '"/>');
    });
    s.push('<path d="M' + u(P.wsBase + 0.02).toFixed(1) + ' ' + (belt - bh * 0.005).toFixed(1) + ' L' + u(P.glassEnd + 0.01).toFixed(1) + ' ' + (belt - bh * 0.005).toFixed(1) + '" stroke="' + sh(paint, 0.55) + '" stroke-width="1.6" opacity=".55"/>');
    s.push('<path d="M' + u(0.09).toFixed(1) + ' ' + (belt + bh * 0.075).toFixed(1) + ' L' + u(0.93).toFixed(1) + ' ' + (belt + bh * 0.065).toFixed(1) + '" stroke="' + sh(paint, 0.62) + '" stroke-width="2" opacity="' + (OPT.finish === "mat" ? 0.18 : 0.42) + '"/>');
    if (OPT.finish !== "mat") {
      s.push('<path d="M' + u(0.10).toFixed(1) + ' ' + (hood + bh * 0.02).toFixed(1) + ' L' + u(P.wsBase).toFixed(1) + ' ' + (hood + bh * 0.008).toFixed(1) + ' L' + u(P.wsBase).toFixed(1) + ' ' + (hood + bh * 0.05).toFixed(1) + ' L' + u(0.10).toFixed(1) + ' ' + (hood + bh * 0.06).toFixed(1) + ' Z" fill="#ffffff" opacity=".10"/>');
      s.push('<path d="M' + u(P.wsTop + 0.02).toFixed(1) + ' ' + (roof + bh * 0.012).toFixed(1) + ' L' + u(P.roofEnd - 0.02).toFixed(1) + ' ' + (roof + bh * 0.012).toFixed(1) + '" stroke="#ffffff" stroke-width="2.4" opacity=".18"/>');
    }
    var dl = P.doors >= 4 ? [P.wsBase + 0.10, (P.wsBase + P.glassEnd) / 2 + 0.02, P.glassEnd - 0.04] : [(P.wsBase + P.glassEnd) / 2 + 0.04];
    dl.forEach(function (df) {
      s.push('<path d="M' + u(df).toFixed(1) + ' ' + (belt - bh * 0.01).toFixed(1) + ' L' + u(df + 0.006).toFixed(1) + ' ' + (sill - bh * 0.04).toFixed(1) + '" stroke="' + sh(paint, -0.42) + '" stroke-width="1.2" opacity=".8"/>');
    });
    var handles = P.doors >= 4 ? [P.wsBase + 0.16, P.glassEnd - 0.14] : [P.wsBase + 0.20];
    handles.forEach(function (hf) {
      s.push('<rect x="' + u(hf).toFixed(1) + '" y="' + (belt + bh * 0.045).toFixed(1) + '" width="' + (bw * 0.045).toFixed(1) + '" height="' + (4.5 * sc).toFixed(1) + '" rx="' + (2.2 * sc).toFixed(1) + '" fill="' + (e.ev ? sh(paint, -0.3) : "#cdd6dc") + '"/>');
    });
    s.push('<path d="M' + u(P.wsBase + 0.015).toFixed(1) + ' ' + (belt - bh * 0.01).toFixed(1) + ' l' + (-bw * 0.035).toFixed(1) + ' ' + (-bh * 0.035).toFixed(1) + ' l' + (-bw * 0.022).toFixed(1) + ' ' + (bh * 0.012).toFixed(1) + ' l' + (bw * 0.030).toFixed(1) + ' ' + (bh * 0.036).toFixed(1) + ' z" fill="' + sh(paint, -0.25) + '"/>');
    [wa, wr].forEach(function (cx) {
      s.push('<path d="M' + (cx - r * 1.22).toFixed(1) + ' ' + sill.toFixed(1) + ' a' + (r * 1.22).toFixed(1) + ' ' + (r * 1.22).toFixed(1) + ' 0 0 1 ' + (r * 2.44).toFixed(1) + ' 0 z" fill="#0b1014"/>');
    });
    [wa, wr].forEach(function (cx) { s.push(wheelSVG(cx, cy, r, style, brake, uid)); });

    var hlY = hood + bh * 0.02, hlH = Math.max(8, bh * 0.075);
    s.push('<path d="M' + u(0.012).toFixed(1) + ' ' + hlY.toFixed(1) + ' L' + u(0.085).toFixed(1) + ' ' + (hlY - bh * 0.008).toFixed(1) + ' L' + u(0.085).toFixed(1) + ' ' + (hlY + hlH).toFixed(1) + ' L' + u(0.014).toFixed(1) + ' ' + (hlY + hlH * 0.9).toFixed(1) + ' Z" fill="#0f171c"/>');
    s.push(headSignature(res.brand, u(0.018), hlY + hlH * 0.08, bw * 0.062, hlH * 0.84, e.ev));
    var tlY = (P.tail === "bed" ? belt - bh * 0.09 : belt + bh * 0.01);
    s.push('<rect x="' + u(0.955).toFixed(1) + '" y="' + tlY.toFixed(1) + '" width="' + (bw * 0.035).toFixed(1) + '" height="' + (bh * 0.10).toFixed(1) + '" rx="' + (2 * sc).toFixed(1) + '" fill="#3a1114"/>');
    s.push('<rect x="' + u(0.958).toFixed(1) + '" y="' + (tlY + bh * 0.012).toFixed(1) + '" width="' + (bw * 0.028).toFixed(1) + '" height="' + (bh * 0.028).toFixed(1) + '" rx="1" fill="#ff4d5e"/>');
    s.push('<rect x="' + u(0.958).toFixed(1) + '" y="' + (tlY + bh * 0.055).toFixed(1) + '" width="' + (bw * 0.028).toFixed(1) + '" height="' + (bh * 0.022).toFixed(1) + '" rx="1" fill="#ff8a3c" opacity=".85"/>');
    s.push('<path d="M' + u(0.008).toFixed(1) + ' ' + (sill - bh * 0.10).toFixed(1) + ' L' + u(0.055).toFixed(1) + ' ' + (sill - bh * 0.09).toFixed(1) + ' L' + u(0.055).toFixed(1) + ' ' + (sill - bh * 0.02).toFixed(1) + ' L' + u(0.010).toFixed(1) + ' ' + (sill - bh * 0.015).toFixed(1) + ' Z" fill="#151d22"/>');
    s.push('<path d="M' + u(0.945).toFixed(1) + ' ' + (sill - bh * 0.09).toFixed(1) + ' L' + u(0.99).toFixed(1) + ' ' + (sill - bh * 0.085).toFixed(1) + ' L' + u(0.988).toFixed(1) + ' ' + (sill - bh * 0.015).toFixed(1) + ' L' + u(0.945).toFixed(1) + ' ' + (sill - bh * 0.02).toFixed(1) + ' Z" fill="#151d22"/>');
    if (e.ev) {
      s.push('<rect x="' + u(0.80).toFixed(1) + '" y="' + (belt + bh * 0.03).toFixed(1) + '" width="' + (bw * 0.055).toFixed(1) + '" height="' + (bh * 0.055).toFixed(1) + '" rx="' + (3 * sc).toFixed(1) + '" fill="' + sh(paint, -0.32) + '" stroke="#31d0ff" stroke-width="1.2"/>');
      s.push('<circle cx="' + u(0.8275).toFixed(1) + '" cy="' + (belt + bh * 0.058).toFixed(1) + '" r="' + (3.2 * sc).toFixed(1) + '" fill="#31d0ff"/>');
    } else {
      var pipes = e.hp >= 200 ? 2 : 1;
      for (i = 0; i < pipes; i++) {
        s.push('<rect x="' + u(0.90 + i * 0.045).toFixed(1) + '" y="' + (sill - bh * 0.012).toFixed(1) + '" width="' + (bw * 0.032).toFixed(1) + '" height="' + (6 * sc).toFixed(1) + '" rx="' + (3 * sc).toFixed(1) + '" fill="#8d979e"/>');
        s.push('<rect x="' + u(0.903 + i * 0.045).toFixed(1) + '" y="' + (sill - bh * 0.008).toFixed(1) + '" width="' + (bw * 0.026).toFixed(1) + '" height="' + (3 * sc).toFixed(1) + '" rx="' + (1.5 * sc).toFixed(1) + '" fill="#0b1014"/>');
      }
    }
    if (e.hev || e.fuel === "PHEV") s.push('<rect x="' + u(0.14).toFixed(1) + '" y="' + (belt + bh * 0.03).toFixed(1) + '" width="' + (bw * 0.05).toFixed(1) + '" height="' + (bh * 0.05).toFixed(1) + '" rx="' + (3 * sc).toFixed(1) + '" fill="' + sh(paint, -0.3) + '" stroke="#9dff3d" stroke-width="1.1"/>');
    if (P.rails) {
      s.push('<rect x="' + u(P.wsTop + 0.03).toFixed(1) + '" y="' + (roof - 5 * sc).toFixed(1) + '" width="' + (bw * Math.max(0.05, P.roofEnd - P.wsTop - 0.06)).toFixed(1) + '" height="' + (3.4 * sc).toFixed(1) + '" rx="' + (1.7 * sc).toFixed(1) + '" fill="#39434a"/>');
      s.push('<rect x="' + u(P.wsTop + 0.06).toFixed(1) + '" y="' + (roof - 2 * sc).toFixed(1) + '" width="' + (4 * sc).toFixed(1) + '" height="' + (3 * sc).toFixed(1) + '" fill="#2b343a"/>');
      s.push('<rect x="' + u(P.roofEnd - 0.08).toFixed(1) + '" y="' + (roof - 2 * sc).toFixed(1) + '" width="' + (4 * sc).toFixed(1) + '" height="' + (3 * sc).toFixed(1) + '" fill="#2b343a"/>');
    }
    if (P.tail === "bed") for (i = 0; i < 5; i++) s.push('<rect x="' + u((P.bedStart || 0.58) + 0.04 + i * 0.075).toFixed(1) + '" y="' + (belt - bh * 0.095).toFixed(1) + '" width="' + (2 * sc).toFixed(1) + '" height="' + (bh * 0.085).toFixed(1) + '" fill="#0f1418" opacity=".5"/>');
    s.push('<path d="M' + u(P.roofEnd - 0.06).toFixed(1) + ' ' + roof.toFixed(1) + ' l' + (bw * 0.028).toFixed(1) + ' ' + (-bh * 0.03).toFixed(1) + ' l' + (bw * 0.012).toFixed(1) + ' ' + (bh * 0.03).toFixed(1) + ' z" fill="' + sh(paint, -0.3) + '"/>');
    s.push('<rect x="' + u(0.44).toFixed(1) + '" y="' + (sill - bh * 0.075).toFixed(1) + '" width="' + (bw * 0.10).toFixed(1) + '" height="' + (bh * 0.045).toFixed(1) + '" rx="2" fill="#e8eef2" opacity=".9"/>');
    s.push('<rect x="' + u(0.44).toFixed(1) + '" y="' + (sill - bh * 0.075).toFixed(1) + '" width="' + (bw * 0.014).toFixed(1) + '" height="' + (bh * 0.045).toFixed(1) + '" fill="#1f4e9c"/>');
    if (OPT.annot) {
      var dimY = ground + 26;
      s.push('<path d="M' + u(0.008).toFixed(1) + ' ' + dimY + ' L' + u(0.99).toFixed(1) + ' ' + dimY + '" stroke="#7ba7bf" stroke-width="1"/>');
      s.push('<path d="M' + u(0.008).toFixed(1) + ' ' + (dimY - 4) + ' L' + u(0.008).toFixed(1) + ' ' + (dimY + 4) + ' M' + u(0.99).toFixed(1) + ' ' + (dimY - 4) + ' L' + u(0.99).toFixed(1) + ' ' + (dimY + 4) + '" stroke="#7ba7bf" stroke-width="1"/>');
      s.push('<text x="' + (W / 2) + '" y="' + (dimY + 14) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="11" fill="#a9cfe2">L ' + nf(P.len) + ' mm · empattement ' + nf(P.wb) + ' mm · H ' + nf(P.hgt) + ' mm · garde ' + nf(Math.max(80, P.gc + OPT.ride)) + ' mm</text>');
      s.push('<path d="M' + wa.toFixed(1) + ' ' + (ground + 10) + ' L' + wr.toFixed(1) + ' ' + (ground + 10) + '" stroke="#12e3b2" stroke-width="1" opacity=".7"/>');
      s.push('<text x="' + ((wa + wr) / 2).toFixed(1) + '" y="' + (ground + 21) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="9.5" fill="#12e3b2">empattement</text>');
      s.push('<text x="14" y="20" font-family="Arial,Helvetica,sans-serif" font-size="11.5" font-weight="700" fill="#e6f4fb">' + esc(e.brandName + " " + e.modelName) + '</text>');
      s.push('<text x="14" y="36" font-family="Arial,Helvetica,sans-serif" font-size="10" fill="#8fb6c9">' + esc(res.gen) + ' · ' + esc(e.label) + ' ' + e.hp + ' ch · ' + esc(e.fuel) + ' · jantes ' + inches + '"</text>');
      s.push('<text x="' + (W - 14) + '" y="20" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="10" fill="#8fb6c9">' + esc(paintName(e)) + ' · ' + esc(OPT.finish === "mat" ? "mat" : OPT.finish === "pearl" ? "nacré" : "métallisé") + '</text>');
      s.push('<text x="' + (W - 14) + '" y="36" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="10" fill="#8fb6c9">' + esc(res.sig) + '</text>');
    }
    s.push('</svg>');
    return s.join("");
  }

  function faceSVG(res, w, h) {
    var uid = ++UID;
    var W = w || 300, H = h || 250;
    var P = res.prof, e = res.engine;
    var paint = paintOf(e);
    var bw = W * 0.78, bh = H * 0.62;
    var x0 = (W - bw) / 2, ground = H - 34;
    var roof = ground - P.roof * bh * 1.05;
    var belt = ground - P.belt * bh * 1.05;
    var hood = ground - P.hood * bh * 1.05;
    var sill = ground - Math.max(8, P.ride * bh);
    var r = bh * 0.17;
    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="face avant ' + esc(e.brandName) + '" style="display:block;border-radius:14px">');
    s.push('<defs><linearGradient id="fp' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sh(paint, 0.40) + '"/><stop offset=".42" stop-color="' + paint + '"/><stop offset="1" stop-color="' + sh(paint, -0.42) + '"/></linearGradient>');
    s.push('<linearGradient id="fg' + uid + '" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#9fd4e8" stop-opacity="' + (0.5 - OPT.tint * 0.4).toFixed(2) + '"/><stop offset="1" stop-color="#0b1418" stop-opacity=".95"/></linearGradient>');
    s.push('<linearGradient id="fr' + uid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3f6"/><stop offset=".5" stop-color="#8d979e"/><stop offset="1" stop-color="#d5dde2"/></linearGradient></defs>');
    s.push(bgSVG(uid, W, H));
    s.push('<ellipse cx="' + (W / 2) + '" cy="' + (ground + 6) + '" rx="' + (bw * 0.52).toFixed(1) + '" ry="9" fill="#000000" opacity="' + OPT.shadow.toFixed(2) + '"/>');
    s.push('<path d="M' + (x0 + bw * 0.10).toFixed(1) + ' ' + roof.toFixed(1) + ' Q' + (W / 2) + ' ' + (roof - bh * 0.05).toFixed(1) + ' ' + (x0 + bw * 0.90).toFixed(1) + ' ' + roof.toFixed(1) +
      ' L' + (x0 + bw * 0.97).toFixed(1) + ' ' + belt.toFixed(1) + ' L' + (x0 + bw).toFixed(1) + ' ' + (sill - bh * 0.10).toFixed(1) + ' L' + (x0 + bw).toFixed(1) + ' ' + sill.toFixed(1) +
      ' L' + x0.toFixed(1) + ' ' + sill.toFixed(1) + ' L' + x0.toFixed(1) + ' ' + (sill - bh * 0.10).toFixed(1) + ' L' + (x0 + bw * 0.03).toFixed(1) + ' ' + belt.toFixed(1) + ' Z" fill="url(#fp' + uid + ')" stroke="' + sh(paint, -0.5) + '" stroke-width="1.3"/>');
    s.push('<path d="M' + (x0 + bw * 0.16).toFixed(1) + ' ' + (roof + bh * 0.04).toFixed(1) + ' Q' + (W / 2) + ' ' + (roof - bh * 0.01).toFixed(1) + ' ' + (x0 + bw * 0.84).toFixed(1) + ' ' + (roof + bh * 0.04).toFixed(1) +
      ' L' + (x0 + bw * 0.88).toFixed(1) + ' ' + (belt - bh * 0.02).toFixed(1) + ' L' + (x0 + bw * 0.12).toFixed(1) + ' ' + (belt - bh * 0.02).toFixed(1) + ' Z" fill="url(#fg' + uid + ')" stroke="' + sh(paint, -0.5) + '" stroke-width="1.1"/>');
    s.push('<path d="M' + (x0 + bw * 0.06).toFixed(1) + ' ' + hood.toFixed(1) + ' Q' + (W / 2) + ' ' + (hood - bh * 0.03).toFixed(1) + ' ' + (x0 + bw * 0.94).toFixed(1) + ' ' + hood.toFixed(1) + '" fill="none" stroke="' + sh(paint, 0.6) + '" stroke-width="1.6" opacity=".45"/>');
    var hlW = bw * 0.24, hlH = bh * 0.10, hlY = hood + bh * 0.02;
    s.push('<rect x="' + (x0 + bw * 0.04).toFixed(1) + '" y="' + hlY.toFixed(1) + '" width="' + hlW.toFixed(1) + '" height="' + hlH.toFixed(1) + '" rx="' + (hlH * 0.3).toFixed(1) + '" fill="#0f171c"/>');
    s.push('<rect x="' + (x0 + bw * 0.72).toFixed(1) + '" y="' + hlY.toFixed(1) + '" width="' + hlW.toFixed(1) + '" height="' + hlH.toFixed(1) + '" rx="' + (hlH * 0.3).toFixed(1) + '" fill="#0f171c"/>');
    s.push(headSignature(res.brand, x0 + bw * 0.055, hlY + hlH * 0.10, hlW * 0.86, hlH * 0.80, e.ev));
    s.push(headSignature(res.brand, x0 + bw * 0.735, hlY + hlH * 0.10, hlW * 0.86, hlH * 0.80, e.ev));
    var gY = hlY + hlH * 1.25, gH = Math.max(16, bh * 0.20);
    s.push(grilleSVG(res.brand, e.ev, x0 + bw * 0.22, gY, bw * 0.56, gH));
    s.push('<rect x="' + (x0 + bw * 0.02).toFixed(1) + '" y="' + (gY + gH * 1.10).toFixed(1) + '" width="' + (bw * 0.96).toFixed(1) + '" height="' + (bh * 0.10).toFixed(1) + '" rx="' + (bh * 0.03).toFixed(1) + '" fill="#151d22"/>');
    s.push('<rect x="' + (x0 + bw * 0.36).toFixed(1) + '" y="' + (gY + gH * 1.18).toFixed(1) + '" width="' + (bw * 0.28).toFixed(1) + '" height="' + (bh * 0.055).toFixed(1) + '" rx="2" fill="#e8eef2" opacity=".92"/>');
    s.push('<rect x="' + (x0 + bw * 0.36).toFixed(1) + '" y="' + (gY + gH * 1.18).toFixed(1) + '" width="' + (bw * 0.035).toFixed(1) + '" height="' + (bh * 0.055).toFixed(1) + '" fill="#1f4e9c"/>');
    [x0 + bw * 0.055, x0 + bw * 0.945].forEach(function (cx) {
      s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + (sill - r * 0.15).toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#0d1114"/>');
      s.push('<circle cx="' + cx.toFixed(1) + '" cy="' + (sill - r * 0.15).toFixed(1) + '" r="' + (r * 0.55).toFixed(1) + '" fill="url(#fr' + uid + ')"/>');
    });
    if (P.rails) s.push('<rect x="' + (x0 + bw * 0.14).toFixed(1) + '" y="' + (roof - 5).toFixed(1) + '" width="' + (bw * 0.72).toFixed(1) + '" height="3.4" rx="1.7" fill="#39434a"/>');
    s.push('<path d="M' + (x0 + bw * 0.02).toFixed(1) + ' ' + (belt + bh * 0.02).toFixed(1) + ' l' + (-bw * 0.07).toFixed(1) + ' ' + (-bh * 0.03).toFixed(1) + ' l' + (-bw * 0.02).toFixed(1) + ' ' + (bh * 0.045).toFixed(1) + ' l' + (bw * 0.07).toFixed(1) + ' ' + (bh * 0.02).toFixed(1) + ' z" fill="' + sh(paint, -0.25) + '"/>');
    s.push('<path d="M' + (x0 + bw * 0.98).toFixed(1) + ' ' + (belt + bh * 0.02).toFixed(1) + ' l' + (bw * 0.07).toFixed(1) + ' ' + (-bh * 0.03).toFixed(1) + ' l' + (bw * 0.02).toFixed(1) + ' ' + (bh * 0.045).toFixed(1) + ' l' + (-bw * 0.07).toFixed(1) + ' ' + (bh * 0.02).toFixed(1) + ' z" fill="' + sh(paint, -0.25) + '"/>');
    if (OPT.annot) {
      s.push('<text x="' + (W / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10.5" fill="#a9cfe2">' + esc(res.sig) + ' · ' + esc(e.ev ? "calandre pleine EV" : "calandre thermique") + '</text>');
      s.push('<text x="12" y="18" font-family="Arial,Helvetica,sans-serif" font-size="10.5" font-weight="700" fill="#e6f4fb">Face avant</text>');
    }
    s.push('</svg>');
    return s.join("");
  }

  function svg(res) {
    if (OPT.view === "face") return faceSVG(res, 420, 340);
    return profileSVG(res, 760, 320);
  }

  function ctlRange(k, label, min, max, step, unit) {
    return '<div class="ctl"><label>' + label + ' <output id="vo-' + k + '">' + OPT[k] + (unit || "") + '</output></label>' +
      '<input type="range" data-veh="' + k + '" min="' + min+'" max="' + max + '" step="' + step + '" value="' + OPT[k] + '"></div>';
  }
  function ctlSelect(k, label, opts) {
    return '<div class="ctl"><label>' + label + '</label><select data-veh="' + k + '">' +
      opts.map(function (o) { return '<option value="' + o[0] + '" ' + (String(OPT[k]) === String(o[0]) ? "selected" : "") + '>' + esc(o[1]) + '</option>'; }).join("") + '</select></div>';
  }
  function ctlCheck(k, label) {
    return '<div class="ctl"><label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0;gap:.4rem">' +
      '<input type="checkbox" data-veh="' + k + '" ' + (OPT[k] ? "checked" : "") + '> ' + label + '</label></div>';
  }
  function infoLine(res) {
    var e = res.engine;
    return 'Silhouette <b>' + esc(res.key) + '</b> · signature <b>' + esc(res.sig) + '</b> · ' +
      nf(res.prof.len) + ' × ' + nf(res.prof.hgt) + ' mm, empattement ' + nf(res.prof.wb) + ' mm, garde ' + nf(Math.max(80, res.prof.gc + OPT.ride)) + ' mm. ' +
      (e.ev ? "Calandre pleine, aucune sortie d'échappement, trappe de charge et jantes aéro." : (e.hev || e.fuel === "PHEV") ? "Trappe de charge + échappement, jantes hybrides." : "Calandre à lames, sorties d'échappement selon puissance.");
  }
  function viewsHTML(res) {
    var h = [];
    h.push('<div class="row" style="align-items:flex-start;gap:.7rem">');
    h.push('<div id="veh-profile" style="flex:2;min-width:300px">' + (OPT.view === "face" ? "" : profileSVG(res, 760, 320)) + '</div>');
    h.push('<div id="veh-face" style="flex:1;min-width:220px;' + (OPT.view === "profile" ? "display:none" : "") + '">' + (OPT.view === "profile" ? "" : faceSVG(res, OPT.view === "face" ? 420 : 300, OPT.view === "face" ? 340 : 250)) + '</div>');
    h.push('</div>');
    return h.join("");
  }

  function block(res) {
    var e = res.engine, t = tintsFor(e.brand), h = [];
    h.push('<style>#veh-panel .scroll::-webkit-scrollbar{width:10px;height:10px}' +
      '#veh-panel .scroll::-webkit-scrollbar-track{background:#08202c;border-radius:8px}' +
      '#veh-panel .scroll::-webkit-scrollbar-thumb{background:linear-gradient(#31d0ff,#12e3b2);border-radius:8px;border:2px solid #08202c}' +
      '#veh-panel .scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#9dff3d,#31d0ff)}' +
      '#veh-panel .scroll{scrollbar-color:#31d0ff #08202c;scrollbar-width:thin}</style>');
    h.push('<div class="card" id="veh-panel" style="border-color:#9dff3d">');
    h.push('<div class="row"><h2>🚗 Miniature du véhicule commercialisé</h2><div class="sp"></div>');
    h.push('<span class="tag c">' + esc(e.brandName) + ' ' + esc(e.modelName) + '</span>');
    h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span>');
    h.push('<span class="tag g">' + esc(res.gen) + '</span>');
    h.push('<span class="tag v" id="veh-tintname">' + esc(paintName(e)) + '</span></div>');
    h.push('<p class="mut" id="veh-info" style="margin-top:.35rem">' + infoLine(res) + '</p>');
    h.push('<div id="veh-views" style="margin-top:.7rem">' + viewsHTML(res) + '</div>');
    h.push('<div class="seadock" style="margin-top:.8rem">');
    h.push('<div class="ctl"><label>Teinte commercialisée</label><select data-veh="tint">');
    h.push('<option value="">Teinte libre</option>');
    t.forEach(function (x) { h.push('<option value="' + x[1] + '" ' + (paintOf(e).toLowerCase() === x[1].toLowerCase() ? "selected" : "") + '>' + esc(x[0]) + '</option>'); });
    h.push('</select></div>');
    h.push('<div class="ctl"><label>Teinte libre <output id="vo-paint">' + esc(paintOf(e)) + '</output></label><input type="color" data-veh="paint" value="' + paintOf(e) + '" style="height:34px;padding:2px"></div>');
    h.push(ctlSelect("finish", "Finition peinture", [["metal", "Métallisé"], ["pearl", "Nacré"], ["mat", "Mat"]]));
    h.push(ctlRange("wheel", "Jantes (pouces +)", -2, 5, 1, '"'));
    h.push(ctlRange("ride", "Garde au sol (mm)", -30, 60, 5, " mm"));
    h.push(ctlRange("tint", "Teintage vitrage", 0, 1, .05, ""));
    h.push(ctlSelect("bg", "Fond de scène", [["studio", "Studio"], ["workshop", "Atelier"], ["night", "Nuit"], ["outdoor", "Extérieur"]]));
    h.push(ctlRange("shadow", "Ombre portée", 0, 1, .05, ""));
    h.push(ctlRange("scale", "Échelle", .7, 1.25, .05, "×"));
    h.push(ctlSelect("view", "Vues", [["both", "Profil + face"], ["profile", "Profil seul"], ["face", "Face seule"]]));
    h.push(ctlCheck("refl", "Reflet au sol"));
    h.push(ctlCheck("annot", "Cotes techniques"));
    h.push('</div>');
    h.push('<div class="row" style="margin-top:.7rem">');
    h.push('<button class="btn sm ghost" data-veh-a="reset">↺ Défaut</button>');
    h.push('<button class="btn sm ghost" data-veh-a="random">🎲 Aléatoire</button>');
    if (!Session.tier()) {
      h.push('<button class="btn sm" data-veh-a="png">🖼 Export PNG</button>');
      h.push('<button class="btn sm ghost" data-veh-a="svg">⬇️ Export SVG</button>');
    }
    h.push('<button class="btn sm ghost" data-veh-a="test">🧪 Tester le rendu</button>');
    h.push('<div class="sp"></div><span class="pill on" id="veh-state">rendu prêt</span></div>');
    h.push('<div id="veh-test" class="scroll" style="margin-top:.6rem;max-height:30vh"></div>');
    h.push('</div>');
    return h.join("");
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var t = document.createElement("div");
    t.className = "toast" + (kind ? " " + kind : "");
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 300); }, 4000);
  }
  function currentEngine() {
    if (!window.App || !App.engines) return null;
    return App.engines()[0] || null;
  }
  function currentRes() {
    var e = currentEngine();
    return e ? resolve(e) : null;
  }

  /* Repeint uniquement les rendus : les contrôles restent en place et
     le curseur continue de suivre le doigt pendant tout le glissement. */
  function paint() {
    var res = currentRes();
    if (!res) return;
    var views = document.getElementById("veh-views");
    if (views) views.innerHTML = viewsHTML(res);
    var info = document.getElementById("veh-info");
    if (info) info.innerHTML = infoLine(res);
    var tn = document.getElementById("veh-tintname");
    if (tn) tn.textContent = paintName(res.engine);
    var st = document.getElementById("veh-state");
    if (st) st.textContent = "rendu " + res.key + " · " + paintName(res.engine);
    var po = document.getElementById("vo-paint");
    if (po) po.textContent = paintOf(res.engine);
    ["wheel", "ride", "tint", "shadow", "scale"].forEach(function (k) {
      var o = document.getElementById("vo-" + k);
      if (o) o.textContent = OPT[k] + (k === "wheel" ? '"' : k === "ride" ? " mm" : k === "scale" ? "×" : "");
    });
    var pc = document.querySelector('#veh-panel [data-veh="paint"]');
    if (pc && document.activeElement !== pc) pc.value = paintOf(res.engine);
  }
  function syncControls() {
    var res = currentRes();
    if (!res) return;
    var map = { finish: OPT.finish, bg: OPT.bg, view: OPT.view };
    Object.keys(map).forEach(function (k) {
      var el = document.querySelector('#veh-panel [data-veh="' + k + '"]');
      if (el) el.value = map[k];
    });
    ["wheel", "ride", "tint", "shadow", "scale"].forEach(function (k) {
      var el = document.querySelector('#veh-panel [data-veh="' + k + '"]');
      if (el) el.value = OPT[k];
    });
    ["refl", "annot"].forEach(function (k) {
      var el = document.querySelector('#veh-panel [data-veh="' + k + '"]');
      if (el) el.checked = !!OPT[k];
    });
    var ts = document.querySelector('#veh-panel [data-veh="tint"]');
    if (ts) {
      var c = paintOf(res.engine).toLowerCase(), found = false;
      Array.prototype.forEach.call(ts.options, function (o) { if (o.value && o.value.toLowerCase() === c) found = true; });
      ts.value = found ? paintOf(res.engine) : "";
    }
    paint();
  }
  function render() {
    var res = currentRes();
    var panel = document.getElementById("veh-panel");
    if (!res) { if (panel) panel.remove(); lastKey = ""; return; }
    var main = document.querySelector("#app main");
    if (!main) return;
    var w = document.createElement("div");
    w.innerHTML = block(res);
    if (!w.firstChild) return;
    if (panel) panel.parentNode.replaceChild(w.firstChild, panel);
    else {
      var hero = main.querySelector(".card");
      if (hero && hero.nextSibling) main.insertBefore(w.firstChild, hero.nextSibling);
      else main.insertBefore(w.firstChild, main.firstChild);
    }
    lastKey = res.engine.key;
    syncControls();
  }
  function mount() {
    if (!window.App) return;
    if (App.view !== "bench" && App.view !== "care") {
      var p0 = document.getElementById("veh-panel");
      if (p0) p0.remove();
      lastKey = "";
      return;
    }
    var res = currentRes();
    if (!res) {
      var p1 = document.getElementById("veh-panel");
      if (p1) p1.remove();
      lastKey = "";
      return;
    }
    if (document.getElementById("veh-panel") && lastKey === res.engine.key) { paint(); return; }
    render();
  }

  function download(name, blob) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 700);
  }
  function fileBase(res) { return "vehicule-" + res.brand + "-" + String(res.model).replace(/\W+/g, "-"); }
  function exportSVG() {
    if (Session.tier()) { toast("🔒 Mode consultation : export désactivé", "bad"); return; }
    var res = currentRes();
    if (!res) { toast("Sélectionnez un véhicule complet", "warn"); return; }
    download(fileBase(res) + ".svg", new Blob([svg(res)], { type: "image/svg+xml;charset=utf-8" }));
    toast("⬇️ SVG exporté", "ok");
  }
  function exportPNG() {
    if (Session.tier()) { toast("🔒 Mode consultation : export désactivé", "bad"); return; }
    var res = currentRes();
    if (!res) { toast("Sélectionnez un véhicule complet", "warn"); return; }
    var face = OPT.view === "face";
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement("canvas");
      cv.width = face ? 840 : 1520;
      cv.height = face ? 680 : 640;
      var cx = cv.getContext("2d");
      cx.fillStyle = "#05101a";
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(function (b) {
        if (!b) { toast("Export PNG impossible", "bad"); return; }
        download(fileBase(res) + ".png", b);
        toast("🖼 PNG exporté", "ok");
      }, "image/png");
    };
    img.onerror = function () { toast("Rastérisation impossible", "bad"); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(res));
  }

  function selfTest() {
    var host = document.getElementById("veh-test");
    var keys = ["city", "hatch", "hatchSport", "sedan", "sedanAero", "fast", "coupe", "roadster", "estate", "suv", "suvCoupe", "suvBig", "suvBox", "van", "vanHigh", "lcv", "pickup", "pickupAng", "quad", "kei"];
    var e = currentEngine(), out = [], bad = 0;
    keys.forEach(function (k) {
      if (!e) { out.push({ k: k, ok: false, msg: "aucun véhicule sélectionné" }); bad++; return; }
      var res = { key: k, prof: PROFILES[k], gen: "test", sig: "test", brand: e.brand, brandName: e.brandName, model: e.modelName, engine: e };
      var s1 = profileSVG(res, 760, 320), s2 = faceSVG(res, 300, 250);
      var ok = s1.indexOf("<svg") === 0 && s1.indexOf("</svg>") > 0 && (s1.match(/<circle/g) || []).length >= 8 &&
        s1.indexOf("NaN") < 0 && s2.indexOf("NaN") < 0 && s1.length > 3000;
      if (!ok) bad++;
      out.push({ k: k, ok: ok, msg: ok ? "profil + face valides · " + s1.length + " octets" : "rendu invalide" });
    });
    if (host) {
      host.innerHTML = '<div class="card" style="margin:0"><h3>🧪 Auto-test du rendu — ' + (keys.length - bad) + '/' + keys.length + ' conformes</h3>' +
        out.map(function (o) {
          return '<div class="dr ' + (o.ok ? "ok" : "fail") + '"><span class="di">' + (o.ok ? "✓" : "✕") + '</span>' +
            '<div class="dc"><div class="dm"><b>' + esc(o.k) + '</b> — ' + esc(o.msg) + '</div></div></div>';
        }).join("") + '</div>';
    }
    toast(bad ? "⚠ " + bad + " profil(s) en écart" : "✅ " + keys.length + " profils de carrosserie rendus correctement", bad ? "warn" : "ok");
  }

  function randomize() {
    var e = currentEngine();
    var t = e ? tintsFor(e.brand) : TINT_FALLBACK;
    OPT.paint = t[Math.floor(Math.random() * t.length)][1];
    OPT.finish = ["metal", "pearl", "mat"][Math.floor(Math.random() * 3)];
    OPT.wheel = Math.floor(Math.random() * 6) - 1;
    OPT.ride = Math.floor(Math.random() * 12) * 5 - 10;
    OPT.tint = Math.round(Math.random() * 20) / 20;
    OPT.bg = ["studio", "workshop", "night", "outdoor"][Math.floor(Math.random() * 4)];
    OPT.shadow = Math.round((0.25 + Math.random() * 0.6) * 20) / 20;
    OPT.scale = Math.round((0.85 + Math.random() * 0.35) * 20) / 20;
    OPT.refl = Math.random() < 0.75;
    syncControls();
    toast("🎲 Configuration aléatoire appliquée", "ok");
  }
  function reset() {
    Object.keys(DEF).forEach(function (k) { OPT[k] = DEF[k]; });
    syncControls();
    toast("↺ Réglages par défaut", "ok");
  }

  var attached = false;
  function attach() {
    if (attached || !window.App) return;
    attached = true;
    var route = App.route.bind(App);
    var repaint = App.repaint.bind(App);
    App.route = function () { route(); mount(); };
    App.repaint = function () { repaint(); mount(); };

    document.addEventListener("input", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-veh]") : null;
      if (!el) return;
      var k = el.getAttribute("data-veh");
      if (k === "tint") { OPT.paint = el.value || null; paint(); return; }
      if (k === "paint") { OPT.paint = el.value; paint(); return; }
      if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = el.value;
      else OPT[k] = parseFloat(el.value);
      paint();
    });
    document.addEventListener("change", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-veh]") : null;
      if (!el) return;
      var k = el.getAttribute("data-veh");
      if (k === "tint") OPT.paint = el.value || null;
      else if (el.type === "checkbox") OPT[k] = el.checked;
      else if (el.tagName === "SELECT") OPT[k] = el.value;
      else OPT[k] = parseFloat(el.value);
      paint();
    });
    document.addEventListener("click", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-veh-a]") : null;
      if (!el) return;
      var a = el.getAttribute("data-veh-a");
      if (a === "reset") reset();
      else if (a === "random") randomize();
      else if (a === "png") exportPNG();
      else if (a === "svg") exportSVG();
      else if (a === "test") selfTest();
    });
    mount();
  }

  function verify() {
    var res = { total: 0, bad: [], profiles: Object.keys(PROFILES).length, models: MODEL.length };
    if (!window.DATA || !DATA.ENGINES) return res;
    DATA.ENGINES.forEach(function (e) {
      var r = resolve(e);
      res.total++;
      if (!r || !r.prof || !PROFILES[r.key]) res.bad.push(e.brandName + " " + e.modelName);
    });
    return res;
  }

  (function wait() {
    if (window.App && window.DATA && App.engines) attach();
    else setTimeout(wait, 90);
  })();

  return {
    PROFILES: PROFILES, MODEL: MODEL, TINTS: TINTS, OPT: OPT,
    resolve: resolve, svg: svg, profile: profileSVG, face: faceSVG,
    render: render, paint: paint, mount: mount, attach: attach, verify: verify,
    exportPNG: exportPNG, exportSVG: exportSVG, selfTest: selfTest,
    stats: function () { return { profiles: Object.keys(PROFILES).length, models: MODEL.length, brands: Object.keys(TINTS).length }; }
  };
})();
