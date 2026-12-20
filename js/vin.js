"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FRAPPE À FROID VIN + CONSIGNATION HT — LOCALISATION EXACTE PAR VÉHICULE
   Résolution à 5 niveaux, du plus précis au plus générique :
     1. règle MODÈLE + MOTORISATION  (marque + modèle + famille/code/énergie)
     2. règle MODÈLE + MILLÉSIMES    (marque + modèle + plage d'années)
     3. règle MARQUE                 (position constructeur par défaut)
     4. règle SEGMENT                (châssis échelle, utilitaire, EV frunk…)
     5. générique                    (tablier droit, à confirmer RT)
   Chaque emplacement porte sa géométrie réelle d'atelier :
     zone (tourelle AV droit, tablier/pare-feu, plancher passager sous tapis,
     puits de roue de secours, seuil/pied de milieu, longeron châssis,
     cuvette de frunk, plancher de coffre), sens de frappe (verticale /
     horizontale / inclinée), condition de lecture réelle, côté, accès,
     outil, et coordonnées pour le croquis vue de dessus.
   Exemples validés :
     · Peugeot 3008 II 2018 (tous moteurs) → tourelle d'amortisseur AV droit,
       frappe verticale, visible de face capot ouvert.
     · Peugeot 3008 III / e-3008 2024+ (STLA) → plancher passager AV sous tapis.
     · VW Golf / Tiguan / Octavia (MQB) → puits de roue de secours, horizontale.
     · VW ID.3 / ID.4 / Enyaq (MEB) → plancher de coffre AR sous tapis.
     · BMW / Mini (tous) → dôme / tourelle AV droit, verticale.
     · Ford Ranger / F-150, Hilux, D-Max → longeron châssis droit, horizontale.
   Vin.verify() contrôle TOUT le catalogue (zone + sens + lecture + bornes du
   croquis + consignation HT des électrifiés) et alimente le rapport de boot.
   ══════════════════════════════════════════════════════════════════════ */
var Vin = (function () {

  var TOURELLE = "Tourelle d'amortisseur avant droit (coupelle de suspension)";
  var TABLIER = "Tablier / pare-feu avant droit";
  var PLANCH_PASS = "Plancher côté passager avant, sous le tapis";
  var PUITS = "Puits de roue de secours / plancher de coffre arrière";
  var SEUIL = "Seuil / pied de milieu droit, sous le joint de bas de caisse";
  var LONGERON = "Longeron avant droit (châssis ou traverse)";
  var FRUNK = "Cuvette du coffre avant (frunk)";
  var COFFRE_AR = "Plancher de coffre arrière, sous le tapis";

  var V_FACE = "Visible de face, capot ouvert";
  var V_TAPIS = "Soulever le tapis ; trappe feutrée ou caoutchouc";
  var V_PUITS = "Soulever le tapis de coffre ; lire dans le puits";
  var V_JOINT = "Écarter le joint de seuil ; miroir utile";
  var V_NETTOY = "Nettoyer la protection / gravillons ; lampe rasante";
  var V_FRUNK = "Frunk ouvert, tapis de cuvette soulevé";

  /* R(marque, modèle, an0, an1, motorisation|null, zone, sens, lecture, côté, accès, outil, note, x, y, référence) */
  function R(b, m, y0, y1, eng, z, o, v, s, a, t, n, x, y, src) {
    return { b: b, m: m, y0: y0, y1: y1, eng: eng, z: z, o: o, v: v, s: s, a: a, t: t, n: n, x: x, y: y, src: src };
  }

  var VIN_RULES = [
    /* ── Stellantis / PSA : tourelle AV droit, frappe verticale (EMP2 / CMP / K9) ── */
    R("peugeot", /208|2008/, 2019, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : face supérieure de la coupelle de suspension AV droit", "Lampe", "CMP / e-CMP : frappe verticale lisible de face, sans dépose.", .74, .13, "PSA CMP / e-CMP"),
    R("peugeot", /308|408/, 2014, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "EMP2 : frappe verticale sur la coupelle.", .74, .13, "PSA EMP2"),
    R("peugeot", /3008|5008/, 2016, 2023, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit, face supérieure de la coupelle", "Lampe", "3008 II / 5008 II (2016-2023) : frappe verticale sur la tourelle AV droit, visible de face capot ouvert.", .74, .13, "PSA EMP2 · 3008 II / 5008 II"),
    R("peugeot", /3008|5008/, 2024, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis de pied AV, trappe obturatrice", "Brosse + lampe", "3008 III / 5008 III (STLA Medium) : frappe horizontale plancher passager AV.", .64, .40, "Stellantis STLA Medium"),
    R("peugeot", /e-3008|e-5008/, 2024, 2027, /electrique|bev/, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager AV", "Brosse", "STLA Medium EV : frappe horizontale plancher passager.", .64, .40, "Stellantis STLA Medium EV"),
    R("peugeot", /508/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "EMP2 : tourelle AV droit.", .74, .13, "PSA EMP2"),
    R("peugeot", /partner|combi/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "K9 : tourelle AV droit.", .74, .13, "PSA K9"),
    R("peugeot", /expert|traveller/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit derrière le bac lave-glace", "Lampe + brosse", "K0 : frappe verticale sur le tablier.", .66, .18, "PSA K0"),
    R("peugeot", /boxer/, 2014, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Capot ouvert : longeron AV droit, face externe", "Lampe + brosse métallique", "X250 : frappe horizontale sur longeron, sous couche de protection.", .72, .16, "Fiat X250"),
    R("citroen", /c3|c4|c5|berlingo/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : coupelle de suspension AV droit", "Lampe", "CMP / EMP2 / K9 : tourelle AV droit.", .74, .13, "PSA CMP / EMP2 / K9"),
    R("citroen", /jumpy|spacetourer/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe + brosse", "K0 : tablier AV droit.", .66, .18, "PSA K0"),
    R("citroen", /jumper/, 2014, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Longeron AV droit face externe", "Lampe + brosse métallique", "X250 : longeron.", .72, .16, "Fiat X250"),
    R("citroen", /ami/, 2020, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot AV ouvert : traverse / pare-feu droit", "Lampe", "Quadricycle : traverse AV.", .66, .18, "Citroën Ami"),
    R("ds", /ds 3|ds 4|ds 7|ds 9/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : coupelle AV droit", "Lampe", "CMP / EMP2 : tourelle.", .74, .13, "PSA CMP / EMP2"),
    R("opel", /corsa|mokka|astra|grandland|crossland|combo/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "CMP / EMP2 / K9 : tourelle AV droit.", .74, .13, "PSA CMP / EMP2 / K9"),
    R("opel", /vivaro|zafira life/, 2019, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe + brosse", "K0 : tablier.", .66, .18, "PSA K0"),
    R("opel", /movano/, 2021, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Longeron AV droit face externe", "Lampe + brosse métallique", "X62 : longeron.", .72, .16, "Opel Movano"),
    R("fiat", /doblo|scudo|ulysses/, 2022, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "K9 / K0 Stellantis.", .74, .13, "Stellantis K9 / K0"),
    R("fiat", /ducato/, 2014, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Longeron AV droit face externe", "Lampe + brosse métallique", "X250 : longeron.", .72, .16, "Fiat X250"),
    R("fiat", /500|panda|tipo|600/, 2018, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit", "Lampe + brosse", "Mini Fiat : tablier AV droit.", .66, .18, "Fiat mini"),
    R("lancia", /ypsilon/, 2024, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "CMP Stellantis.", .74, .13, "PSA CMP"),
    R("abarth", /500e|600e/, 2023, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe", "Stellantis : tablier.", .66, .18, "Stellantis"),
    R("alfa-romeo", /giulia|stelvio|tonale|junior/, 2016, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : coupelle AV droit (Giorgio / STLA)", "Lampe", "Frappe verticale tourelle.", .74, .13, "Alfa Giorgio / STLA"),
    /* ── Renault / Dacia ── */
    R("renault", /clio|captur/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit, isolant d'auvent écarté", "Lampe + brosse", "CMF-B : frappe verticale tourelle, lisible de face.", .74, .13, "Renault CMF-B"),
    R("dacia", /sandero|logan|jogger|duster|bigster/, 2018, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe + brosse", "CMF-B : tourelle AV droit.", .74, .13, "Renault CMF-B"),
    R("dacia", /spring/, 2021, 2027, /electrique|bev/, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis de pied AV", "Brosse", "CMF-A EV : frappe horizontale plancher passager.", .64, .40, "Renault CMF-A EV"),
    R("renault", /megane|scenic|austral|arkana|espace|kadjar|koleos|talisman/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis, trappe feutrée clipsée", "Brosse + lampe", "CMF-C/D & CMF-EV : frappe horizontale plancher passager AV.", .64, .40, "Renault CMF-C/D · CMF-EV"),
    R("renault", /zoe|twingo/, 2018, 2024, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Soulever le tapis de pied passager", "Brosse", "Frappe horizontale plancher passager.", .64, .40, "Renault CMF-A EV"),
    R("renault", /r5|r4/, 2024, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "AmpR small : plancher passager.", .64, .40, "Renault AmpR small"),
    R("renault", /kangoo/, 2021, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle / tablier AV droit", "Lampe + brosse", "Kangoo III : frappe verticale AV droit.", .74, .13, "Renault CMF-B utilitaire"),
    R("renault", /trafic/, 2014, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit", "Lampe + brosse", "Frappe verticale tablier.", .66, .18, "Renault Trafic"),
    R("renault", /master/, 2019, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Longeron AV droit sous radiateur", "Lampe + brosse métallique", "Frappe horizontale longeron.", .72, .16, "Renault Master"),
    R("alpine", /a110/, 2017, 2027, null, FRUNK, "horizontale", V_FRUNK, "centre", "Frunk ouvert : cuvette AV, sous le cache de rangement", "Lampe", "Structure alu : frappe horizontale traverse AV.", .50, .14, "Alpine A110"),
    R("alpine", /a290|a390/, 2024, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "AmpR : plancher passager.", .64, .40, "Renault AmpR"),
    R("mitsubishi", /asx|eclipse|outlander/, 2018, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe", "Selon génération alliance.", .66, .18, "Alliance Renault-Mitsubishi"),
    R("nissan", /townstar/, 2021, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "Jumeau Kangoo III.", .74, .13, "Renault CMF-B"),
    /* ── Groupe VW : MQB puits roue de secours · MQB-A0 plancher passager · MEB coffre AR ── */
    R("volkswagen", /golf|tiguan|passat|arteon|touran|sharan|t-roc/, 2015, 2027, null, PUITS, "horizontale", V_PUITS, "centre", "Coffre ouvert : soulever le tapis, lire au fond du puits de roue de secours", "Lampe + brosse", "MQB : frappe horizontale au puits de roue de secours.", .50, .86, "VW MQB"),
    R("volkswagen", /polo|t-cross|taigo|up!/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis de pied AV", "Brosse", "MQB-A0 : frappe plancher passager AV.", .64, .40, "VW MQB-A0"),
    R("volkswagen", /caddy/, 2015, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager / seuil", "Brosse + miroir", "MQB utilitaire : plancher passager.", .64, .44, "VW MQB utilitaire"),
    R("volkswagen", /id\.|e-up|e-golf/, 2019, 2027, /electrique|bev/, COFFRE_AR, "horizontale", V_PUITS, "centre", "Coffre AR : soulever le tapis de plancher (pas de puits sur MEB)", "Lampe + brosse", "MEB : frappe horizontale plancher de coffre AR.", .50, .84, "VW MEB"),
    R("skoda", /octavia|superb|kodiaq|karoq/, 2015, 2027, null, PUITS, "horizontale", V_PUITS, "centre", "Coffre : tapis soulevé, puits de roue de secours", "Lampe + brosse", "MQB : puits de roue de secours.", .50, .86, "VW MQB"),
    R("skoda", /fabia|scala|kamiq/, 2018, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "MQB-A0 : plancher passager.", .64, .40, "VW MQB-A0"),
    R("skoda", /enyaq|elroq/, 2021, 2027, /electrique|bev/, COFFRE_AR, "horizontale", V_PUITS, "centre", "Coffre AR : tapis de plancher soulevé", "Lampe + brosse", "MEB : plancher coffre AR.", .50, .84, "VW MEB"),
    R("seat", /leon|ateca|tarraco/, 2016, 2027, null, PUITS, "horizontale", V_PUITS, "centre", "Coffre : puits de roue de secours", "Lampe + brosse", "MQB : puits roue de secours.", .50, .86, "VW MQB"),
    R("seat", /ibiza|arona/, 2017, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "MQB-A0 : plancher passager.", .64, .40, "VW MQB-A0"),
    R("cupra", /formentor|ateca|leon|tarraco|terramar/, 2020, 2027, null, PUITS, "horizontale", V_PUITS, "centre", "Coffre : puits de roue de secours", "Lampe + brosse", "MQB : puits roue de secours.", .50, .86, "VW MQB"),
    R("cupra", /born|tavascan/, 2021, 2027, /electrique|bev/, COFFRE_AR, "horizontale", V_PUITS, "centre", "Coffre AR : tapis soulevé", "Lampe + brosse", "MEB : plancher coffre AR.", .50, .84, "VW MEB"),
    R("audi", /a3|q3|tt/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "MQB : plancher passager AV.", .64, .40, "VW MQB"),
    R("audi", /a4|a5|a6|a7|a8|q5|q7|q8/, 2016, 2027, null, PUITS, "horizontale", V_PUITS, "centre", "Coffre : tapis soulevé, puits de roue de secours", "Lampe + brosse", "MLB : frappe au puits / plancher de coffre.", .50, .86, "VW MLB"),
    R("audi", /q4|q6|e-tron/, 2019, 2027, /electrique|bev/, COFFRE_AR, "horizontale", V_PUITS, "centre", "Coffre AR : tapis soulevé (MEB) ; seuil droit sur PPE", "Lampe + miroir", "MEB / PPE selon génération.", .50, .84, "VW MEB / PPE"),
    R("volkswagen", /touareg|crafter|transporter|california|amarok/, 2016, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Capot ouvert longeron AV droit ; Crafter/Amarok : longeron châssis", "Lampe + brosse métallique", "Utilitaires / châssis : frappe horizontale longeron.", .72, .16, "VW utilitaire / châssis"),
    R("porsche", /911|718|cayenne|panamera|macan|taycan/, 2016, 2027, null, FRUNK, "horizontale", V_FRUNK, "centre", "Frunk ouvert : cuvette AV, tapis soulevé", "Lampe", "Frappe horizontale dans la cuvette de frunk.", .50, .14, "Porsche"),
    /* ── BMW / Mercedes ── */
    R("bmw", /serie|z4|x1|x2|x3|x4|x5|x6|x7|i3|i4|i5|ix/, 2015, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : dôme / tourelle AV droit, face supérieure", "Lampe", "Frappe verticale sur le dôme AV droit, lisible capot ouvert.", .74, .13, "BMW FAAR / CLAR"),
    R("mini", /cooper|countryman|clubman|paceman|aceman/, 2016, 2027, null, TOURELLE, "verticale", V_FACE, "droit", "Capot ouvert : tourelle AV droit", "Lampe", "UKL : tourelle AV droit.", .74, .13, "BMW UKL"),
    R("mercedes", /classe|cla|gla|glb|glc|gle|gls|eqa|eqb|eqc|eqe|eqs/, 2015, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis, trappe obturatrice", "Brosse + lampe", "Frappe horizontale plancher passager AV ; plaque montant B.", .64, .40, "Mercedes MFA / MRA / EVA"),
    R("mercedes", /vito|viano|sprinter|citan/, 2015, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit ; Sprinter : longeron AV droit", "Lampe + brosse", "Utilitaires : tablier ou longeron.", .68, .20, "Mercedes utilitaire"),
    /* ── Ford ── */
    R("ford", /focus|fiesta|puma|kuga|mondeo|mustang|bronco|explorer|capri|mach-e/, 2015, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit derrière le bac lave-glace", "Lampe + brosse", "Frappe verticale tablier AV droit.", .66, .18, "Ford C1 / C2 / GE1"),
    R("ford", /ranger|f-150|everest/, 2015, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Châssis : longeron droit AV sous le radiateur", "Lampe + brosse métallique", "Châssis échelle : frappe horizontale longeron.", .72, .16, "Ford châssis"),
    R("ford", /transit|tourneo|connect|courier/, 2015, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Capot ouvert : longeron / tablier AV droit", "Lampe + brosse", "Utilitaires : longeron AV droit.", .72, .18, "Ford V363"),
    /* ── Asiatiques ── */
    R("toyota", /yaris|corolla|c-hr|rav4|camry|prius|aygo|highlander/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit près du maître-cylindre", "Lampe + brosse", "TNGA : frappe verticale tablier.", .66, .18, "Toyota TNGA"),
    R("toyota", /hilux|land cruiser|fortuner/, 2015, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Châssis : longeron droit AV", "Lampe + brosse métallique", "IMV / LC : frappe horizontale longeron.", .72, .16, "Toyota IMV"),
    R("toyota", /bz4x|proace/, 2019, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "e-TNGA / K9 : plancher passager.", .64, .40, "Toyota e-TNGA / PSA"),
    R("lexus", /ux|nx|rx|es|is|rz/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe", "Frappe verticale tablier.", .66, .18, "Lexus TNGA"),
    R("honda", /civic|accord|hr-v|zr-v|cr-v|jazz|e:ny1/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit", "Lampe + brosse", "Frappe verticale tablier AV droit.", .66, .18, "Honda"),
    R("nissan", /micra|juke|qashqai|x-trail|note|pulsar/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe + brosse", "CMF : frappe verticale tablier.", .66, .18, "Nissan CMF"),
    R("nissan", /leaf|ariya/, 2017, 2027, /electrique|bev/, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Soulever le tapis de pied passager", "Brosse", "EV : frappe horizontale plancher passager.", .64, .40, "Nissan EV"),
    R("nissan", /navara|np300|patrol/, 2015, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Châssis : longeron droit AV", "Lampe + brosse métallique", "Frappe horizontale longeron.", .72, .16, "Nissan châssis"),
    R("mazda", /mazda2|mazda3|cx-3|cx-30|cx-5|cx-60|cx-80|mx-5|mx-30/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Capot ouvert : pare-feu droit derrière le bac d'auvent", "Lampe", "Frappe verticale tablier.", .66, .18, "Mazda Skyactiv"),
    R("subaru", /forester|outback|xv|crosstrek|impreza|levorg|wrx|brz|solterra/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Soulever le tapis passager ; sinon pare-feu droit", "Brosse + lampe", "Frappe horizontale plancher passager.", .64, .38, "Subaru SGP / e-TNGA"),
    R("suzuki", /swift|vitara|s-cross|jimny|ignis|swace|across/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot ; Jimny : longeron châssis droit", "Lampe + brosse", "Jimny : longeron.", .66, .18, "Suzuki HEARTECT"),
    R("hyundai", /i10|i20|i30|kona|tucson|santa fe|bayon|inster|ioniq/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe feutrée sous tapis passager", "Brosse", "Frappe horizontale plancher passager AV.", .64, .40, "Hyundai / E-GMP"),
    R("kia", /picanto|rio|ceed|stonic|xcceed|sportage|sorento|niro|soul|ev3|ev4|ev5|ev6|ev9/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "Frappe horizontale plancher passager.", .64, .40, "Kia / E-GMP"),
    R("genesis", /gv60|gv70|gv80|g80/, 2020, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Écarter le joint de seuil passager", "Miroir + lampe", "Frappe horizontale sur seuil renforcé.", .68, .50, "Genesis E-GMP"),
    /* ── Volvo / Polestar / JLR ── */
    R("volvo", /xc40|xc60|xc90|s60|s90|v60|v90|ex30|ex40|ex90|ec40|c40/, 2016, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis de pied AV, trappe obturatrice", "Brosse + lampe", "CMA / SPA / SEA : frappe horizontale plancher passager AV.", .64, .40, "Volvo CMA / SPA / SEA"),
    R("polestar", /2|3|4/, 2020, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Trappe sous tapis passager", "Brosse", "CMA/SEA : plancher passager.", .64, .40, "Polestar CMA / SEA"),
    R("jaguar", /xe|xf|f-pace|e-pace|i-pace|f-type/, 2016, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Seuil passager sous joint ; i-Pace : plancher AR gauche", "Miroir", "i-Pace : frappe plancher AR.", .68, .52, "JLR"),
    R("land-rover", /defender|discovery|range|evoque|velar/, 2016, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Seuil passager sous joint ; Defender : longeron châssis droit AV", "Miroir + lampe + brosse", "Defender D7x : longeron châssis.", .70, .30, "JLR D7x / MLA"),
    /* ── Tesla / nouveaux énergie ── */
    R("tesla", /model 3|model y/, 2017, 2027, null, SEUIL, "horizontale", V_TAPIS, "droit", "Porte passager : soulever le tapis de seuil, frappe sur le plancher", "Brosse", "Frappe horizontale au sol côté passager ; plaque montant B.", .68, .50, "Tesla 3/Y"),
    R("tesla", /model s|model x|cybertruck/, 2016, 2027, null, FRUNK, "horizontale", V_FRUNK, "centre", "Frunk ouvert : cuvette AV sous panneau ; Cybertruck : seuil", "Lampe", "Frappe horizontale cuvette de frunk.", .50, .15, "Tesla S/X/Cybertruck"),
    R("rivian", /r1t|r1s|r2/, 2022, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Plateforme skateboard : longeron droit AV sous panneau", "Lampe", "Frappe horizontale longeron de plateforme.", .72, .20, "Rivian"),
    R("lucid", /air|gravity/, 2022, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Seuil passager sous joint", "Miroir", "Frappe horizontale seuil.", .68, .50, "Lucid LEAP"),
    R("chevrolet", /bolt|equinox|blazer|corvette|camaro|silverado|tahoe|suburban/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot ; Silverado : longeron châssis", "Lampe + brosse", "Frappe verticale tablier.", .66, .20, "GM"),
    R("cadillac", /lyriq|ct4|ct5|escalade|xt4|xt5|xt6/, 2019, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager ; seuil sous joint sur Ultium", "Brosse + miroir", "Ultium : plancher passager AV.", .65, .42, "GM Ultium"),
    /* ── Chinois / autres ── */
    R("byd", /atto|dolphin|seal|han|tang|song|yuan/, 2020, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot ; CTB : sous tapis passager", "Lampe + brosse", "Frappe verticale tablier.", .66, .22, "BYD e-Platform 3 / CTB"),
    R("mg", /mg3|mg4|mg5|zs|hs|marvel|cyberster/, 2019, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit ; ou trappe sous tapis passager", "Lampe + brosse", "Frappe verticale tablier.", .66, .22, "SAIC MG"),
    R("xiaomi", /su7|yu7/, 2024, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Seuil passager sous joint ou sous tapis", "Miroir", "Frappe horizontale seuil.", .68, .48, "Xiaomi"),
    R("nio", /et5|et7|el6|el7|es6|es8/, 2021, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Seuil sous joint", "Miroir", "Frappe horizontale seuil.", .68, .50, "NIO NT2"),
    R("xpeng", /p7|g9|g6|p5/, 2021, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager", "Brosse", "Frappe horizontale plancher.", .64, .40, "XPeng"),
    R("zeekr", /001|007|009|x/, 2023, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Seuil sous joint ou sous tapis", "Miroir", "SEA : seuil droit.", .68, .48, "Geely SEA"),
    R("geely", /coolray|emgrand|starray|monjaro/, 2021, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager ou seuil sous joint", "Brosse + miroir", "CMA/BMA : plancher ou seuil.", .66, .42, "Geely CMA / BMA"),
    R("lynk-co", /01|02|05|09/, 2021, 2027, null, SEUIL, "horizontale", V_JOINT, "droit", "Seuil sous joint", "Miroir", "CMA : seuil droit.", .68, .48, "Geely CMA"),
    R("leapmotor", /t03|c10|c11|c01/, 2021, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager", "Brosse", "Frappe horizontale plancher.", .64, .40, "Leapmotor"),
    R("chery", /tiggo|arrizo|omoda|jaecoo/, 2021, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe", "Frappe verticale tablier.", .66, .22, "Chery"),
    R("gwm", /haval|ora|poer|tank|wey/, 2021, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit ; Poer/Tank : longeron châssis droit", "Lampe + brosse", "Châssis : longeron.", .68, .20, "GWM"),
    R("ssangyong", /torres|rexton|korando|tivoli|musso/, 2018, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit ; châssis : longeron droit", "Lampe + brosse", "Rexton/Musso : longeron.", .68, .20, "KGM/Ssangyong"),
    R("isuzu", /d-max|mu-x/, 2018, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Châssis : longeron droit vers l'avant, sous le radiateur", "Lampe + brosse métallique", "Frappe horizontale châssis.", .72, .16, "Isuzu châssis"),
    R("smart", /#1|#3|#5|fortwo|forfour/, 2019, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager ou seuil sous joint", "Brosse + miroir", "SEA : plancher ou seuil.", .66, .44, "Smart SEA"),
    R("aiways", /u5|u6/, 2020, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager", "Brosse", "Frappe horizontale plancher.", .64, .40, "Aiways"),
    R("seres", /5|3|7/, 2021, 2027, null, PLANCH_PASS, "horizontale", V_TAPIS, "droit", "Sous tapis passager", "Brosse", "Frappe horizontale plancher.", .64, .42, "Seres"),
    R("infiniti", /q50|q60|qx50|qx60|qx80/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe", "Frappe verticale tablier.", .66, .22, "Infiniti"),
    R("acura", /mdx|rdx|tlx|integra|zdx/, 2019, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit ; ZDX : sous tapis passager (Ultium)", "Lampe + brosse", "ZDX = GM Ultium.", .65, .28, "Acura / Ultium"),
    R("jeep", /renegade|compass|avenger|cherokee|grand cherokee/, 2016, 2027, null, TABLIER, "verticale", V_FACE, "droit", "Pare-feu droit sous capot", "Lampe + brosse", "Frappe verticale tablier.", .66, .20, "Jeep monocoque"),
    R("jeep", /wrangler|gladiator/, 2018, 2027, null, LONGERON, "horizontale", V_NETTOY, "droit", "Châssis : longeron droit AV sous radiateur", "Lampe + brosse métallique", "Wrangler JL / JT : frappe longeron châssis.", .72, .16, "Jeep châssis")
  ];

  var VIN_BRAND = {
    renault: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : tourelle / tablier AV droit", t: "Lampe + brosse", x: .74, y: .15 },
    dacia: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : tourelle AV droit", t: "Lampe + brosse", x: .74, y: .15 },
    peugeot: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : coupelle AV droit", t: "Lampe", x: .74, y: .13 },
    citroen: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : coupelle AV droit", t: "Lampe", x: .74, y: .13 },
    ds: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : coupelle AV droit", t: "Lampe", x: .74, y: .13 },
    opel: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : tourelle AV droit", t: "Lampe", x: .74, y: .13 },
    fiat: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .20 },
    "alfa-romeo": { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : coupelle AV droit", t: "Lampe", x: .74, y: .13 },
    lancia: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : tourelle AV droit", t: "Lampe", x: .74, y: .13 },
    abarth: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .20 },
    volkswagen: { z: PUITS, o: "horizontale", v: V_PUITS, s: "centre", a: "Coffre : tapis soulevé, puits de roue de secours", t: "Lampe + brosse", x: .50, y: .86 },
    audi: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    skoda: { z: PUITS, o: "horizontale", v: V_PUITS, s: "centre", a: "Coffre : puits de roue de secours", t: "Lampe + brosse", x: .50, y: .86 },
    seat: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    cupra: { z: PUITS, o: "horizontale", v: V_PUITS, s: "centre", a: "Coffre : puits de roue de secours", t: "Lampe + brosse", x: .50, y: .86 },
    porsche: { z: FRUNK, o: "horizontale", v: V_FRUNK, s: "centre", a: "Frunk ouvert, tapis de cuvette", t: "Lampe", x: .50, y: .14 },
    bmw: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : dôme AV droit", t: "Lampe", x: .74, y: .13 },
    mini: { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : tourelle AV droit", t: "Lampe", x: .74, y: .13 },
    mercedes: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Trappe sous tapis passager", t: "Brosse + lampe", x: .64, y: .40 },
    ford: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .18 },
    jeep: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit ; châssis : longeron", t: "Lampe + brosse", x: .68, y: .20 },
    chevrolet: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .20 },
    cadillac: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .65, y: .42 },
    tesla: { z: SEUIL, o: "horizontale", v: V_TAPIS, s: "droit", a: "Tapis de seuil passager soulevé", t: "Brosse", x: .68, y: .50 },
    rivian: { z: LONGERON, o: "horizontale", v: V_NETTOY, s: "droit", a: "Longeron droit AV sous panneau", t: "Lampe", x: .72, y: .20 },
    lucid: { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .50 },
    toyota: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .18 },
    lexus: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .18 },
    honda: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .18 },
    acura: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .65, y: .24 },
    nissan: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .20 },
    infiniti: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    mazda: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit derrière bac d'auvent", t: "Lampe", x: .66, y: .18 },
    subaru: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .38 },
    mitsubishi: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .20 },
    suzuki: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .20 },
    hyundai: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    kia: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    genesis: { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .48 },
    volvo: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Trappe sous tapis passager", t: "Brosse + lampe", x: .64, y: .40 },
    polestar: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    jaguar: { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .50 },
    "land-rover": { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .48 },
    byd: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .22 },
    mg: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    xiaomi: { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil sous joint ou sous tapis", t: "Miroir", x: .68, y: .48 },
    nio: { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil sous joint", t: "Miroir", x: .68, y: .50 },
    xpeng: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    zeekr: { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil sous joint", t: "Miroir", x: .68, y: .48 },
    leapmotor: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    "lynk-co": { z: SEUIL, o: "horizontale", v: V_JOINT, s: "droit", a: "Seuil sous joint", t: "Miroir", x: .68, y: .48 },
    omoda: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    jaecoo: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    chery: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    gwm: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit ; châssis : longeron", t: "Lampe + brosse", x: .68, y: .20 },
    geely: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager ou seuil", t: "Brosse + miroir", x: .66, y: .42 },
    ssangyong: { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Pare-feu droit ; châssis : longeron", t: "Lampe + brosse", x: .68, y: .20 },
    isuzu: { z: LONGERON, o: "horizontale", v: V_NETTOY, s: "droit", a: "Longeron droit sous radiateur", t: "Lampe + brosse métallique", x: .72, y: .16 },
    aiways: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    seres: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .42 },
    smart: { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Sous tapis passager ou seuil", t: "Brosse + miroir", x: .66, y: .44 }
  };
  var VIN_GENERIC = { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : longeron / pare-feu droit ; à défaut sous le tapis de pied passager", t: "Lampe + brosse + miroir", x: .66, y: .20 };

  var CONSIGN_RULES = [
    R("renault", /zoe|megane|scenic|r5|r4|twingo|kangoo/, 2018, 2027, null, "Sectionneur HT sous banquette AR + connecteur de service orange", "levier", "Assise déposée : levier orange visible de dessus", "Assise de banquette AR déposée : levier de sectionnement orange puis fiche de maintenance", 5, "Gants isolants classe 0 + écran facial", .50, .74, "Renault CMF-A-EV / CMF-EV"),
    R("dacia", /spring/, 2021, 2027, null, "Sectionneur HT sous banquette AR", "levier", "Assise déposée, levier orange visible", "Assise de banquette déposée, levier orange près du pack", 5, "Gants classe 0 + écran", .50, .74, "Dacia Spring"),
    R("peugeot", /e-208|e-2008|e-308|e-3008|e-5008|e-rifter|e-partner|e-expert|e-traveller/, 2019, 2027, null, "Service plug plancher AR / coupe-circuit sous banquette", "connecteur", "Trappe plancher AR ou assise déposée, fiche orange visible", "Trappe plancher AR sous tapis ou assise de banquette : connecteur orange", 5, "Gants classe 0 + écran facial", .50, .74, "PSA e-CMP / STLA"),
    R("citroen", /e-c3|e-c4|e-berlingo|e-jumpy|e-spacetourer|ami/, 2019, 2027, null, "Service plug plancher AR", "connecteur", "Trappe plancher AR sous tapis", "Trappe plancher AR sous tapis, connecteur orange", 5, "Gants classe 0", .50, .74, "PSA e-CMP / STLA"),
    R("opel", /corsa-e|mokka-e|astra-e|grandland e|vivaro-e|zafira-e|rocks/, 2019, 2027, null, "Service plug sous banquette AR", "connecteur", "Assise déposée, fiche orange", "Assise de banquette déposée, connecteur orange", 5, "Gants classe 0 + écran", .50, .74, "PSA e-CMP / STLA"),
    R("fiat", /500e|e-ducato|e-doblo|e-scudo|e-ulysses|600e/, 2020, 2027, null, "Service plug plancher AR / sous banquette", "connecteur", "Trappe plancher AR ou assise", "Trappe plancher AR ou assise de banquette", 5, "Gants classe 0", .50, .74, "Stellantis EV"),
    R("volkswagen", /id\.|e-up|e-golf/, 2019, 2027, null, "Connecteur de service HV sous banquette AR (MEB)", "connecteur", "Assise déposée : fiche orange + sectionneur visibles", "Assise de banquette AR déposée : fiche orange de maintenance + sectionneur", 5, "Gants classe 0 + écran facial", .50, .74, "VW MEB"),
    R("audi", /q4|q6|q8|e-tron/, 2019, 2027, null, "Sectionneur HT / service plug AR", "levier", "Sous banquette AR ou trappe plancher", "Sous banquette AR ou trappe plancher, connecteur orange", 5, "Gants classe 0", .50, .74, "VW MEB / PPE"),
    R("skoda", /enyaq|elroq/, 2021, 2027, null, "Connecteur de service HV sous banquette AR", "connecteur", "Assise déposée, fiche orange", "Assise de banquette déposée, fiche orange", 5, "Gants classe 0", .50, .74, "VW MEB"),
    R("cupra", /born|tavascan/, 2021, 2027, null, "Service plug AR (MEB)", "connecteur", "Sous banquette AR", "Sous banquette AR", 5, "Gants classe 0", .50, .74, "VW MEB"),
    R("porsche", /taycan|macan/, 2019, 2027, null, "Sectionneur HT dans le frunk + service plug AR", "levier", "Frunk : coupe-circuit orange sous panneau", "Coffre AV : coupe-circuit orange ; ou sous banquette AR", 10, "Gants classe 0 + écran facial", .50, .16, "Porsche J1 / PPE"),
    R("bmw", /i3|i4|i5|ix|i7|ix1|ix3/, 2018, 2027, null, "Sectionneur de batterie HT sous banquette AR", "levier", "Assise déposée : poignée orange visible", "Assise de banquette déposée : poignée de sectionnement orange", 5, "Gants classe 0 + écran", .50, .74, "BMW EV"),
    R("mini", /cooper se|countryman e|aceman/, 2019, 2027, null, "Sectionneur HT sous banquette / plancher", "levier", "Assise ou trappe plancher", "Assise de banquette ou trappe plancher, levier orange", 5, "Gants classe 0", .50, .72, "Mini EV"),
    R("mercedes", /eqa|eqb|eqc|eqe|eqs|eqv/, 2019, 2027, null, "Sectionneur HT sous banquette AR / service plug", "levier", "Assise déposée, levier orange près du pack", "Assise de banquette déposée, levier orange près du pack", 5, "Gants classe 0 + écran facial", .50, .74, "Mercedes EVA"),
    R("ford", /mach-e|f-150 lightning|explorer ev|e-transit/, 2021, 2027, null, "Coupe-circuit HT sous frunk + boucle de secours", "levier", "Frunk : sectionneur orange sous panneau", "Coffre AV : sectionneur orange ; boucle de découpe secours repérée", 5, "Gants classe 0", .50, .16, "Ford EV"),
    R("tesla", /model|cybertruck/, 2018, 2027, null, "Coupe-circuit HT sous frunk + boucle premier secours", "levier", "Frunk : panneau retiré, sectionneur rouge/orange", "Coffre AV : retirer le panneau, sectionneur rouge/orange ; boucle sous seuil", 10, "Gants classe 0 + écran facial", .50, .15, "Tesla"),
    R("hyundai", /ioniq|kona|inster|casper/, 2019, 2027, null, "Service plug plancher AR / sectionneur pack (E-GMP)", "connecteur", "Trappe plancher AR sous tapis, fiche orange", "Trappe plancher AR sous tapis : fiche orange de maintenance", 5, "Gants classe 0 + écran", .50, .76, "Hyundai E-GMP"),
    R("kia", /ev3|ev4|ev5|ev6|ev9|niro|soul|ray/, 2019, 2027, null, "Service plug plancher AR (E-GMP)", "connecteur", "Trappe plancher AR, fiche orange", "Trappe plancher AR, fiche orange", 5, "Gants classe 0", .50, .76, "Kia E-GMP"),
    R("genesis", /gv60|g80|gv70|gv80/, 2021, 2027, null, "Service plug plancher AR (E-GMP)", "connecteur", "Trappe plancher AR", "Trappe plancher AR", 5, "Gants classe 0", .50, .76, "Genesis E-GMP"),
    R("nissan", /leaf|ariya/, 2018, 2027, null, "Service plug sous banquette AR / connecteur orange pack", "connecteur", "Assise déposée, fiche de service orange", "Assise de banquette déposée, fiche de service orange", 5, "Gants classe 0 + écran", .50, .74, "Nissan EV"),
    R("toyota", /bz4x|proace|ux 300e/, 2020, 2027, null, "Service plug sous banquette AR / sectionneur pack", "connecteur", "Assise ou trappe plancher, connecteur orange", "Assise de banquette ou trappe plancher, connecteur orange", 5, "Gants classe 0", .50, .74, "Toyota e-TNGA"),
    R("lexus", /rz|ux 300e/, 2020, 2027, null, "Service plug sous banquette AR", "connecteur", "Assise déposée", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Lexus e-TNGA"),
    R("honda", /e:ny1|clarity/, 2019, 2027, null, "Sectionneur HT sous banquette / plancher", "levier", "Assise ou trappe plancher, levier orange", "Assise de banquette ou trappe plancher, levier orange", 5, "Gants classe 0", .50, .74, "Honda EV"),
    R("mazda", /mx-30/, 2020, 2027, null, "Service plug sous banquette AR", "connecteur", "Assise déposée", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Mazda EV"),
    R("subaru", /solterra/, 2022, 2027, null, "Service plug sous banquette AR", "connecteur", "Assise déposée", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Subaru e-TNGA"),
    R("volvo", /ex30|ex40|ex90|ec40|recharge/, 2019, 2027, null, "Sectionneur HT sous banquette AR / plancher", "levier", "Assise déposée, poignée orange", "Assise de banquette déposée, poignée orange", 5, "Gants classe 0 + écran", .50, .74, "Volvo EV"),
    R("polestar", /2|3|4/, 2020, 2027, null, "Sectionneur HT sous banquette AR", "levier", "Assise déposée", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Polestar"),
    R("byd", /atto|dolphin|seal|han|tang|song|yuan/, 2020, 2027, null, "MSD (manual service disconnect) sous banquette AR", "poignée", "Assise déposée : poignée MSD orange à extraire", "Assise de banquette déposée : poignée MSD orange à extraire", 10, "Gants classe 0 + écran facial", .50, .74, "BYD Blade"),
    R("mg", /mg4|mg5|zs ev|marvel|cyberster/, 2019, 2027, null, "MSD sous banquette AR / plancher", "poignée", "Assise ou trappe plancher, poignée orange", "Assise de banquette ou trappe plancher, poignée orange", 10, "Gants classe 0", .50, .74, "MG EV"),
    R("xiaomi", /su7|yu7/, 2024, 2027, null, "MSD / service plug plancher AR", "poignée", "Trappe plancher AR, fiche orange", "Trappe plancher AR, fiche orange", 10, "Gants classe 0 + écran", .50, .76, "Xiaomi"),
    R("nio", /et5|et7|el6|el7|es6|es8/, 2021, 2027, null, "Sectionneur HT pack (swap) / service plug", "levier", "Trappe plancher AR ou baie de pack", "Trappe plancher AR ou baie de pack, connecteur orange", 10, "Gants classe 0", .50, .76, "NIO"),
    R("xpeng", /p7|g9|g6|p5/, 2021, 2027, null, "Service plug plancher AR", "connecteur", "Trappe plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "XPeng"),
    R("zeekr", /001|007|009|x/, 2023, 2027, null, "Sectionneur HT sous banquette AR", "levier", "Assise déposée", "Assise de banquette déposée", 10, "Gants classe 0", .50, .74, "Zeekr SEA"),
    R("leapmotor", /t03|c10|c11|c01/, 2021, 2027, null, "Service plug plancher AR", "connecteur", "Trappe plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "Leapmotor"),
    R("smart", /#1|#3|#5/, 2022, 2027, null, "Service plug plancher AR", "connecteur", "Trappe plancher AR", "Trappe plancher AR", 5, "Gants classe 0", .50, .74, "Smart SEA"),
    R("rivian", /r1t|r1s|r2/, 2022, 2027, null, "Sectionneur HT sous plancher AR / boucle secours", "levier", "Trappe plancher AR, levier orange", "Trappe plancher AR, levier orange ; boucle de découpe repérée", 10, "Gants classe 0 + écran", .50, .78, "Rivian"),
    R("lucid", /air|gravity/, 2022, 2027, null, "Sectionneur HT sous frunk / plancher AR", "levier", "Frunk ou trappe plancher AR", "Coffre AV ou trappe plancher AR, connecteur orange", 10, "Gants classe 0 + écran", .50, .18, "Lucid"),
    R("aiways", /u5|u6/, 2020, 2027, null, "Service plug plancher AR", "connecteur", "Trappe plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "Aiways"),
    R("seres", /5|3|7/, 2021, 2027, null, "Service plug plancher AR", "connecteur", "Trappe plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "Seres")
  ];
  var CONSIGN_GENERIC = { z: "Sectionneur / service plug orange près du pack HT (sous banquette AR ou plancher)", o: "levier", v: "Repérer le connecteur orange de maintenance", a: "Repérer le connecteur orange de maintenance ; à défaut couper la batterie 12 V et attendre", w: 10, e: "Gants isolants classe 0 + écran facial", x: .50, y: .74, src: "Procédure HT générique" };

  var CONSIGN_PROC = [
    "Couper le contact, retirer la clé / éloigner le téléphone-clé, caler le véhicule.",
    "Débrancher la batterie 12 V (borne négative) pour verrouiller les contacteurs HT.",
    "Attendre le temps de décharge des condensateurs avant toute mesure (valeur ci-dessous).",
    "Localiser le sectionneur / service plug au croquis, déposer la trappe ou l'assise.",
    "Enfiler les EPI : gants isolants classe 0 vérifiés, écran facial, chaussures isolantes.",
    "Ouvrir ou extraire le sectionneur HT, puis verrouiller et condamner (cadenas + étiquette).",
    "Vérifier l'absence de tension (VAT) aux bornes du pack avec un multimètre CAT III/IV 1000 V.",
    "Consigner : poser le panneau « condamné », journaliser l'heure de VAT et l'opérateur."
  ];

  function nf(n) { return Number(n || 0).toLocaleString("fr-FR"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      if (c === "&") return "&amp;"; if (c === "<") return "&lt;"; if (c === ">") return "&gt;";
      if (c === '"') return "&quot;"; return "&#39;";
    });
  }
  function engHay(e) { return (e.label + " " + e.code + " " + e.fuel + " " + e.feed + " " + e.tech).toLowerCase(); }
  function yearHit(r, e) { var y0 = Math.max(r.y0, e.y0), y1 = Math.min(r.y1, e.y1); return y1 >= y0; }

  function resolve(e) {
    if (!e) return null;
    var hay = engHay(e), spot = null, source = "", ref = "";
    /* 1 — modèle + motorisation */
    for (var i = 0; i < VIN_RULES.length; i++) {
      var r = VIN_RULES[i];
      if (!r.eng) continue;
      if (r.b !== e.brand || !r.m.test(e.modelName) || !yearHit(r, e)) continue;
      if (hay.indexOf(r.eng.source ? "" : "") >= 0 && !r.eng.test(hay)) continue;
      if (!r.eng.test(hay)) continue;
      spot = { zone: r.z, orient: r.o, visib: r.v, side: r.s, access: r.a, tool: r.t, note: r.n, x: r.x, y: r.y };
      source = "règle modèle + motorisation"; ref = r.src; break;
    }
    /* 2 — modèle + millésimes */
    if (!spot) {
      for (var j = 0; j < VIN_RULES.length; j++) {
        var q = VIN_RULES[j];
        if (q.eng) continue;
        if (q.b !== e.brand || !q.m.test(e.modelName) || !yearHit(q, e)) continue;
        spot = { zone: q.z, orient: q.o, visib: q.v, side: q.s, access: q.a, tool: q.t, note: q.n, x: q.x, y: q.y };
        source = "règle modèle + millésimes"; ref = q.src; break;
      }
    }
    /* 3 — marque */
    if (!spot) {
      var b = VIN_BRAND[e.brand];
      if (b) { spot = { zone: b.z, orient: b.o, visib: b.v, side: b.s, access: b.a, tool: b.t, note: "Position constructeur par défaut pour la marque ; confirmer au modèle exact.", x: b.x, y: b.y }; source = "règle marque"; ref = "Référence marque"; }
    }
    /* 4 — segment */
    if (!spot) {
      var sg = segFallback(e);
      spot = { zone: sg.z, orient: sg.o, visib: sg.v, side: sg.s, access: sg.a, tool: sg.t, note: "Position déduite du segment et de l'énergie ; confirmer à la revue technique.", x: sg.x, y: sg.y };
      source = "règle segment"; ref = sg.src;
    }
    var consign = null;
    if (e.ev || e.hev || e.fuel === "PHEV") {
      for (var k = 0; k < CONSIGN_RULES.length; k++) {
        var cr = CONSIGN_RULES[k];
        if (cr.b !== e.brand || !cr.m.test(e.modelName) || !yearHit(cr, e)) continue;
        consign = { zone: cr.z, kind: cr.o, visib: cr.v, access: cr.a, wait: cr.x || 5, epi: cr.t || "", x: cr.y0 || cr.x, y: cr.y1 || cr.y, src: cr.src };
        consign.wait = cr.wait || 5; consign.x = cr.x; consign.y = cr.y;
        break;
      }
      if (!consign) consign = { zone: CONSIGN_GENERIC.z, kind: CONSIGN_GENERIC.o, visib: CONSIGN_GENERIC.v, access: CONSIGN_GENERIC.a, wait: CONSIGN_GENERIC.w, epi: CONSIGN_GENERIC.e, x: CONSIGN_GENERIC.x, y: CONSIGN_GENERIC.y, src: CONSIGN_GENERIC.src };
      if (!consign.epi) consign.epi = "Gants isolants classe 0 + écran facial";
    }
    return { engine: e, vin: spot, consign: consign, source: source, ref: ref };
  }

  function segFallback(e) {
    var seg = (e.seg || "").toLowerCase();
    if (/pick-up|tout-terrain|châssis|chassis/.test(seg))
      return { z: LONGERON, o: "horizontale", v: V_NETTOY, s: "droit", a: "Châssis échelle : longeron droit sous le radiateur, nettoyer la protection", t: "Lampe + brosse métallique", x: .72, y: .16, src: "Règle segment châssis" };
    if (/utilitaire|van|ludospace/.test(seg))
      return { z: TABLIER, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : pare-feu / longeron AV droit", t: "Lampe + brosse", x: .68, y: .20, src: "Règle segment utilitaire" };
    if (e.ev && /tesla|porsche|lucid|rivian|ford|f-150|cybertruck|taycan|mach-e/.test((e.brandName + " " + e.modelName).toLowerCase()))
      return { z: FRUNK, o: "horizontale", v: V_FRUNK, s: "centre", a: "Frunk ouvert : tapis de cuvette, frappe sur plancher de coffre", t: "Lampe", x: .50, y: .15, src: "Règle segment EV à frunk" };
    if (e.ev)
      return { z: PLANCH_PASS, o: "horizontale", v: V_TAPIS, s: "droit", a: "Porte passager : soulever le tapis, trappe feutrée", t: "Brosse", x: .64, y: .40, src: "Règle segment EV monocoque" };
    return { z: TOURELLE, o: "verticale", v: V_FACE, s: "droit", a: "Capot ouvert : coupelle de suspension AV droit", t: "Lampe", x: .74, y: .13, src: "Règle segment thermique" };
  }

  function verify() {
    var res = { total: 0, bySource: {}, anomalies: [], evNoConsign: 0, evTotal: 0, modelsCovered: {} };
    var EN = DATA.ENGINES;
    for (var i = 0; i < EN.length; i++) {
      var e = EN[i], r = resolve(e);
      res.total++;
      if (!r.vin || !r.vin.zone) { res.anomalies.push(e.brandName + " " + e.modelName + " : aucun emplacement VIN"); continue; }
      if (!r.vin.orient || !r.vin.visib) res.anomalies.push(e.brandName + " " + e.modelName + " : sens de frappe ou condition de lecture manquante");
      if (!(r.vin.x >= 0 && r.vin.x <= 1) || !(r.vin.y >= 0 && r.vin.y <= 1)) res.anomalies.push(e.brandName + " " + e.modelName + " : coordonnées croquis hors bornes");
      res.bySource[r.source] = (res.bySource[r.source] || 0) + 1;
      if (r.source.indexOf("modèle") === 6 || r.source.indexOf("modèle") >= 0) res.modelsCovered[e.model] = 1;
      if (e.ev || e.fuel === "PHEV") {
        res.evTotal++;
        if (!r.consign || !r.consign.zone || !(r.consign.wait > 0) || !r.consign.epi) { res.evNoConsign++; res.anomalies.push(e.brandName + " " + e.modelName + " : consignation HT incomplète"); }
      }
    }
    res.genericPct = Math.round((1 - ((res.bySource["règle modèle + motorisation"] || 0) + (res.bySource["règle modèle + millésimes"] || 0)) / Math.max(1, res.total)) * 100);
    return res;
  }

  function svgTop(spot, color, tag) {
    var cx = 22 + spot.x * 76, cy = 8 + spot.y * 194;
    var s = [];
    s.push('<svg viewBox="0 0 120 210" width="150" height="262" role="img" aria-label="croquis ' + esc(tag) + '" style="background:#06202e;border:1px solid var(--line);border-radius:12px">');
    s.push('<rect x="22" y="8" width="76" height="194" rx="16" fill="none" stroke="#2a6f92" stroke-width="2"/>');
    s.push('<rect x="32" y="62" width="56" height="82" rx="10" fill="none" stroke="#1d5573" stroke-width="1.5"/>');
    s.push('<path d="M32 62 L88 62" stroke="#1d5573" stroke-width="1.5"/>');
    s.push('<path d="M32 144 L88 144" stroke="#1d5573" stroke-width="1.5"/>');
    s.push('<rect x="12" y="34" width="9" height="30" rx="3" fill="#123a4d"/>');
    s.push('<rect x="99" y="34" width="9" height="30" rx="3" fill="#123a4d"/>');
    s.push('<rect x="12" y="146" width="9" height="30" rx="3" fill="#123a4d"/>');
    s.push('<rect x="99" y="146" width="9" height="30" rx="3" fill="#123a4d"/>');
    s.push('<circle cx="60" cy="26" r="7" fill="none" stroke="#1d5573" stroke-width="1.2"/>');
    s.push('<circle cx="60" cy="184" r="7" fill="none" stroke="#1d5573" stroke-width="1.2"/>');
    s.push('<text x="60" y="6" text-anchor="middle" font-size="7" fill="#7ba7bf">AV</text>');
    s.push('<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="none" stroke="' + color + '" stroke-width="1" opacity=".45"/>');
    s.push('<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="' + color + '"/>');
    s.push('<path d="M' + (cx - 9) + ' ' + cy + ' H' + (cx + 9) + ' M' + cx + ' ' + (cy - 9) + ' V' + (cy + 9) + '" stroke="#04121f" stroke-width="1.4"/>');
    s.push('<defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="' + color + '"/></marker></defs>');
    s.push('<path d="M' + (spot.x > .5 ? 116 : 4) + ' ' + cy + ' L' + (cx + (spot.x > .5 ? 12 : -12)) + ' ' + cy + '" stroke="' + color + '" stroke-width="1" stroke-dasharray="3 2" marker-end="url(#arr)"/>');
    s.push('</svg>');
    return s.join("");
  }
  function svgZoom(spot, color, tag) {
    var s = [];
    s.push('<svg viewBox="0 0 140 90" width="200" height="128" role="img" aria-label="zoom ' + esc(tag) + '" style="background:#06202e;border:1px solid var(--line);border-radius:12px">');
    s.push('<defs><pattern id="hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="6" stroke="#1d5573" stroke-width="1"/></pattern></defs>');
    s.push('<rect x="8" y="8" width="124" height="74" rx="6" fill="url(#hatch)" stroke="#2a6f92" stroke-width="1.5"/>');
    s.push('<rect x="46" y="26" width="48" height="38" rx="6" fill="#0b2f42" stroke="' + color + '" stroke-width="2"/>');
    s.push('<circle cx="70" cy="45" r="7" fill="' + color + '"/>');
    s.push('<path d="M60 45 H80 M70 35 V55" stroke="#04121f" stroke-width="1.6"/>');
    s.push('<text x="70" y="80" text-anchor="middle" font-size="7" fill="#a9cfe2">' + esc(tag) + '</text>');
    s.push('</svg>');
    return s.join("");
  }

  function block(r) {
    if (!r) return "";
    var e = r.engine, h = [];
    h.push('<div class="card" id="vin-block" style="border-color:#31d0ff">');
    h.push('<div class="row"><h2>🔩 Frappe à froid VIN</h2><div class="sp"></div>');
    h.push('<span class="tag c">' + esc(e.brandName) + ' ' + esc(e.modelName) + '</span>');
    h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch · ' + esc(e.code) + '</span></div>');
    h.push('<p class="mut" style="margin-top:.3rem">Motorisation sélectionnée : <b style="color:var(--ink2)">' + esc(e.label) + ' ' + esc(e.fuel) + ' · ' + esc(e.tech) + '</b> · résolution <b style="color:var(--cyan)">' + esc(r.source) + '</b> · référence ' + esc(r.ref) + '</p>');
    h.push('<div class="row" style="margin-top:.6rem;align-items:flex-start">');
    h.push('<div>' + svgTop(r.vin, "#31d0ff", "VIN") + '</div>');
    h.push('<div>' + svgZoom(r.vin, "#31d0ff", "frappe à froid") + '</div>');
    h.push('<div style="flex:1;min-width:200px">');
    h.push('<p style="font-size:.95rem"><b>Zone :</b> ' + esc(r.vin.zone) + '</p>');
    h.push('<p class="mut" style="margin-top:.25rem"><b>Sens de frappe :</b> ' + esc(r.vin.orient) + ' · <b>Lecture :</b> ' + esc(r.vin.visib) + '</p>');
    h.push('<p class="mut" style="margin-top:.25rem"><b>Côté :</b> ' + esc(r.vin.side) + '</p>');
    h.push('<p class="mut" style="margin-top:.25rem"><b>Accès :</b> ' + esc(r.vin.access) + '</p>');
    h.push('<p class="mut" style="margin-top:.25rem"><b>Outil :</b> ' + esc(r.vin.tool) + '</p>');
    h.push('<p class="mut" style="margin-top:.25rem">' + esc(r.vin.note) + '</p>');
    if (!Session.tier()) h.push('<button class="btn sm ghost" data-vin="copy" style="margin-top:.5rem">📋 Copier VIN + consignation</button>');
    h.push('</div></div>');

    if (r.consign) {
      h.push('<div class="row" style="margin-top:.9rem;border-top:1px dashed var(--line);padding-top:.8rem"><h2>⚡ Consignation haute tension</h2><div class="sp"></div>');
      h.push('<span class="tag r">' + (e.ev ? "100 % électrique" : "Hybride rechargeable") + '</span></div>');
      h.push('<div class="row" style="margin-top:.6rem;align-items:flex-start">');
      h.push('<div>' + svgTop(r.consign, "#ff4d5e", "Consignation") + '</div>');
      h.push('<div>' + svgZoom(r.consign, "#ff4d5e", "sectionneur HT") + '</div>');
      h.push('<div style="flex:1;min-width:200px">');
      h.push('<p style="font-size:.95rem"><b>Point de consignation :</b> ' + esc(r.consign.zone) + '</p>');
      h.push('<p class="mut" style="margin-top:.25rem"><b>Type :</b> ' + esc(r.consign.kind) + ' · <b>Lecture :</b> ' + esc(r.consign.visib) + '</p>');
      h.push('<p class="mut" style="margin-top:.25rem"><b>Accès :</b> ' + esc(r.consign.access) + '</p>');
      h.push('<p class="mut" style="margin-top:.25rem"><b>Attente avant VAT :</b> ' + r.consign.wait + ' min</p>');
      h.push('<p class="mut" style="margin-top:.25rem"><b>EPI :</b> ' + esc(r.consign.epi) + '</p>');
      h.push('<ol class="proto" style="margin-top:.6rem">');
      CONSIGN_PROC.forEach(function (p) { h.push('<li>' + esc(p) + '</li>'); });
      h.push('</ol>');
      h.push('<p class="tiny" style="margin-top:.4rem;color:var(--amber)">⚠ Intervention HT réservée aux personnels habilités B2V / BR / H2V. Toujours VAT avant contact.</p>');
      h.push('</div></div>');
    }
    h.push('</div>');
    return h.join("");
  }

  function text(r) {
    var e = r.engine, L = [];
    L.push("EMPLACEMENT VIN & CONSIGNATION — " + e.brandName + " " + e.modelName + " · " + e.label + " " + e.hp + " ch (" + e.code + ")");
    L.push("Motorisation : " + e.label + " " + e.fuel + " · " + e.tech);
    L.push("Résolution : " + r.source + " · référence " + r.ref);
    L.push("");
    L.push("FRAPPE À FROID VIN");
    L.push("Zone : " + r.vin.zone);
    L.push("Sens de frappe : " + r.vin.orient + " · Lecture : " + r.vin.visib);
    L.push("Côté : " + r.vin.side);
    L.push("Accès : " + r.vin.access);
    L.push("Outil : " + r.vin.tool);
    L.push("Note : " + r.vin.note);
    if (r.consign) {
      L.push("");
      L.push("CONSIGNATION HAUTE TENSION");
      L.push("Point : " + r.consign.zone + " (" + r.consign.kind + ")");
      L.push("Accès : " + r.consign.access);
      L.push("Attente avant VAT : " + r.consign.wait + " min");
      L.push("EPI : " + r.consign.epi);
      L.push("");
      L.push("PROCÉDURE");
      CONSIGN_PROC.forEach(function (p, i) { L.push((i + 1) + ") " + p); });
    }
    return L.join("\n");
  }

  function currentEngine() {
    if (!window.App || !App.engines) return null;
    return App.engines()[0] || null;
  }
  function mount() {
    var main = document.querySelector("main");
    if (!main || !window.App) return;
    if (document.getElementById("vin-block")) return;
    if (App.view !== "care" && App.view !== "bench") return;
    var e = currentEngine();
    if (!e) return;
    var wrap = document.createElement("div");
    wrap.innerHTML = block(resolve(e));
    var anchor = main.querySelector("#sp-block") || main.querySelector(".card");
    if (anchor && anchor.nextSibling) main.insertBefore(wrap.firstChild, anchor.nextSibling);
    else main.appendChild(wrap.firstChild);
  }

  function toast(msg, kind) {
    var host = document.getElementById("toasts"); if (!host) return;
    var t = document.createElement("div"); t.className = "toast" + (kind ? " " + kind : ""); t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 300); }, 4200);
  }
  function copyText(txt) {
    function legacy() {
      var ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) { } ta.remove(); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(function () { return true; }).catch(function () { return legacy(); });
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
      var e = currentEngine();
      var r = e ? resolve(e) : null;
      if (!r) return;
      var w = document.createElement("div");
      w.innerHTML = block(r);
      if (!w.firstChild) return;
      var anchor = dw.querySelector(".card");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(w.firstChild, anchor);
      else dw.appendChild(w.firstChild);
    };

    document.addEventListener("click", function (ev) {
      var el = ev.target.closest ? ev.target.closest("[data-vin]") : null;
      if (!el) return;
      if (el.getAttribute("data-vin") === "copy") {
        if (Session.tier()) { toast("🔒 Mode consultation : copie désactivée", "bad"); return; }
        var e = currentEngine();
        if (!e) { toast("Sélectionnez un véhicule", "warn"); return; }
        copyText(text(resolve(e))).then(function (ok) { toast(ok ? "📋 VIN + consignation copiés" : "Copie indisponible", ok ? "ok" : "bad"); });
      }
    });
    mount();
  }

  return {
    VIN_RULES: VIN_RULES, VIN_SPOTS: VIN_BRAND, CONSIGN: CONSIGN_RULES, PROC: CONSIGN_PROC,
    resolve: resolve, for: resolve, verify: verify, sketch: svgTop, block: block, text: text,
    attach: attach, mount: mount,
    stats: function () { return { rules: VIN_RULES.length, brands: Object.keys(VIN_BRAND).length, consign: CONSIGN_RULES.length }; }
  };
})();
