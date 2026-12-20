"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FRAPPE À FROID VIN + CONSIGNATION HT — RÉSOLUTION ROBUSTE PAR VÉHICULE
   La localisation est résolue dans cet ordre strict, du plus précis au
   plus générique, puis VÉRIFIÉE par Vin.verify() sur tout le catalogue :
     1. Règle MODÈLE  : marque + expression du modèle + plage d'années
                        (+ énergie si la position dépend du groupe motopropulseur)
     2. Règle MARQUE  : position constructeur par défaut
     3. Règle SEGMENT : utilitaire / pick-up / châssis / EV à frunk / EV monocoque
     4. Générique     : tablier droit, avec mention « à confirmer RT »
   Chaque résolution expose sa source (rule/brand/segment/generic) et sa
   référence plateforme, affichées dans l'interface et le rapport, afin
   qu'aucun emplacement ne soit présenté sans justification.
   Croquis SVG vue de dessus + zoom générés localement, hors ligne.
   ══════════════════════════════════════════════════════════════════════ */
var Vin = (function () {

  /* x/y normalisés vue de dessus : 0→1 gauche→droite, 0→1 avant→arrière. */
  var R = function (b, m, y0, y1, z, s, a, t, n, x, y, src, f) {
    return { b: b, m: m, y0: y0, y1: y1, z: z, s: s, a: a, t: t, n: n, x: x, y: y, src: src, f: f || null };
  };

  var VIN_RULES = [
    /* ── Stellantis / PSA : CMP & e-CMP ── */
    R("peugeot", /208|2008/, 2019, 2027, "Plancher passager AV, sous le tapis (CMP / e-CMP)", "droit", "Porte passager ouverte : soulever le tapis de pied, trappe feutrée clipsée", "Brosse + lampe", "Frappe à plat sur le plancher ; plaque constructeur pied de milieu droit.", .64, .40, "PSA CMP / e-CMP"),
    R("citroen", /c3|c4|c3 aircross/, 2019, 2027, "Plancher passager AV, sous le tapis (CMP)", "droit", "Trappe feutrée sous tapis de pied passager", "Brosse", "Plaque pied de milieu droit.", .64, .40, "PSA CMP"),
    R("opel", /corsa|mokka/, 2019, 2027, "Plancher passager AV, sous le tapis (CMP / e-CMP)", "droit", "Trappe sous tapis passager", "Brosse", "Frappe protégée par capot feutré.", .64, .40, "PSA CMP / e-CMP"),
    R("fiat", /600|grande panda/, 2023, 2027, "Plancher passager AV, sous le tapis (CMP)", "droit", "Trappe sous tapis passager", "Brosse", "Plateforme CMP Stellantis.", .64, .40, "PSA CMP"),
    R("lancia", /ypsilon/, 2024, 2027, "Plancher passager AV, sous le tapis (CMP)", "droit", "Trappe sous tapis passager", "Brosse", "Plateforme CMP Stellantis.", .64, .40, "PSA CMP"),
    R("abarth", /500e|600e/, 2023, 2027, "Plancher passager AV, sous le tapis (CMP)", "droit", "Trappe sous tapis passager", "Brosse", "Frappe CMP ; plaque tablier.", .64, .40, "PSA CMP"),
    R("ds", /ds 3/, 2019, 2027, "Plancher passager AV, sous le tapis (CMP)", "droit", "Trappe sous tapis passager", "Brosse", "Plaque pied de milieu droit.", .64, .40, "PSA CMP"),
    /* ── Stellantis / PSA : EMP1 / EMP2 ── */
    R("peugeot", /308|3008|5008|508|408/, 2018, 2027, "Plancher passager AV, sous le tapis (EMP2)", "droit", "Porte passager : tapis soulevé, trappe métallique ou feutrée", "Brosse + lampe", "Frappe dans le sens de la marche ; plaque pied de milieu droit.", .64, .42, "PSA EMP2"),
    R("citroen", /c5|berlingo/, 2018, 2027, "Plancher passager AV, sous le tapis (EMP2)", "droit", "Trappe sous tapis passager", "Brosse", "Plaque pied de milieu droit.", .64, .42, "PSA EMP2"),
    R("ds", /ds 4|ds 7|ds 9/, 2018, 2027, "Plancher passager AV, sous le tapis (EMP2)", "droit", "Trappe sous tapis passager", "Brosse", "Capot feutré de protection.", .64, .42, "PSA EMP2"),
    R("opel", /astra|grandland|insignia/, 2018, 2027, "Plancher passager AV ou tablier droit (EMP2 / GM)", "droit", "Sous tapis passager ; sinon capot, auvent droit", "Brosse + lampe", "Générations GM : tablier ; Stellantis : plancher.", .64, .36, "PSA EMP2 / GM"),
    R("peugeot", /partner|expert|traveller|boxer/, 2018, 2027, "Pied de milieu droit / plancher sous siège passager (K9 / SCss)", "droit", "Porte passager : sous le tapis de seuil ou au pied, trappe caoutchouc", "Brosse + miroir", "Utilitaire : frappe sur plancher renforcé, plaque sur pied de milieu.", .66, .50, "PSA K9 / SCss"),
    R("citroen", /berlingo|jumpy|spacetourer|jumper/, 2018, 2027, "Pied de milieu droit / plancher sous siège passager (K9 / SCss)", "droit", "Trappe caoutchouc sous tapis de seuil passager", "Brosse + miroir", "Frappe plancher renforcé.", .66, .50, "PSA K9 / SCss"),
    R("opel", /vivaro|zafira|movano/, 2018, 2027, "Pied de milieu droit / longeron AV droit (SCss / master)", "droit", "Seuil passager sous joint ; Movano : longeron droit sous capot", "Miroir + lampe", "Selon génération PSA ou Renault.", .66, .48, "PSA SCss / Renault"),
    R("fiat", /doblo|scudo|ulysses|ducato/, 2018, 2027, "Longeron AV droit / pied de milieu (SCss / Ducato)", "droit", "Capot ouvert : longeron droit ; ou seuil passager sous joint", "Lampe + brosse", "Ducato : frappe longeron droit AV.", .68, .22, "Fiat SCss / Ducato"),
    R("toyota", /proace/, 2018, 2027, "Pied de milieu droit / plancher sous siège passager (SCss)", "droit", "Trappe sous tapis de seuil passager", "Miroir", "Jumeau PSA SCss.", .66, .50, "PSA SCss"),
    /* ── Renault / Dacia : CMF-B, CMF-C/D, CMF-EV, AmpR ── */
    R("renault", /clio|captur/, 2018, 2027, "Tablier droit (pare-feu), sous capot (CMF-B)", "droit", "Capot ouvert : isolant d'auvent déposé, longeron droit", "Lampe + brosse", "Frappe 17 caractères ; plaque pied de milieu gauche.", .66, .18, "Renault CMF-B"),
    R("dacia", /sandero|logan|jogger/, 2018, 2027, "Tablier droit (pare-feu), sous capot (CMF-B)", "droit", "Capot ouvert, isolant d'auvent droit", "Lampe + brosse", "Plaque pied de milieu gauche ; VIN aussi sur hayon.", .66, .18, "Renault CMF-B"),
    R("renault", /megane|austral|arkana|espace|scenic|koleos|kadjar|talisman/, 2018, 2027, "Tablier droit / plancher passager selon génération (CMF-C/D, CMF-EV)", "droit", "Capot ouvert pare-feu droit ; Mégane E-Tech / Scénic : sous tapis passager", "Lampe + brosse", "CMF-EV : frappe plancher passager AV.", .65, .26, "Renault CMF-C/D · CMF-EV"),
    R("renault", /zoe|twingo/, 2018, 2027, "Plancher passager AV, sous le tapis (CMF-A EV)", "droit", "Porte passager : soulever le tapis, frappe à plat", "Brosse", "Zoé / Twingo EV : frappe plancher, plaque pied de milieu.", .64, .40, "Renault CMF-A EV"),
    R("renault", /r5|r4/, 2024, 2027, "Plancher passager AV, sous le tapis (AmpR small)", "droit", "Trappe sous tapis passager", "Brosse", "AmpR small : frappe plancher AV droit.", .64, .40, "Renault AmpR small"),
    R("renault", /kangoo|trafic|master/, 2018, 2027, "Tablier droit / longeron AV droit (utilitaire)", "droit", "Capot ouvert : pare-feu droit ; Master : longeron droit sous radiateur", "Lampe + brosse", "Utilitaire : frappe sur longeron ou tablier renforcé.", .68, .20, "Renault utilitaire"),
    R("dacia", /duster|bigster/, 2018, 2027, "Tablier droit (pare-feu), sous capot (CMF-B)", "droit", "Capot ouvert, isolant d'auvent droit", "Lampe + brosse", "Plaque pied de milieu gauche.", .66, .18, "Renault CMF-B"),
    R("dacia", /spring/, 2021, 2027, "Plancher passager AV, sous le tapis (CMF-A EV)", "droit", "Trappe sous tapis passager", "Brosse", "Spring : frappe plancher AV droit.", .64, .40, "Renault CMF-A EV"),
    R("alpine", /a110/, 2018, 2027, "Coffret AV / tablier droit (structure alu)", "droit", "Frunk ouvert : cuvette AV droite, sous le cache", "Lampe", "Structure alu : frappe sur traverse AV.", .66, .14, "Alpine A110"),
    R("alpine", /a290|a390/, 2024, 2027, "Plancher passager AV, sous le tapis (AmpR)", "droit", "Trappe sous tapis passager", "Brosse", "AmpR : frappe plancher AV.", .64, .40, "Renault AmpR"),
    R("mitsubishi", /asx|eclipse|outlander/, 2018, 2027, "Tablier droit / plancher passager (alliance)", "droit", "Pare-feu droit sous capot ; ou sous tapis passager", "Lampe", "Selon génération Renault ou Mitsubishi.", .65, .28, "Alliance Renault-Mitsubishi"),
    R("nissan", /townstar/, 2021, 2027, "Tablier droit / plancher passager (CMF)", "droit", "Pare-feu droit ; ou trappe sous tapis", "Lampe + brosse", "Jumeau Renault Kangoo.", .66, .24, "Renault CMF"),
    /* ── Groupe VW : MQB / MEB / MLB ── */
    R("volkswagen", /golf|polo|t-roc|t-cross|taigo|passat|tiguan|touran|arteon|caddy/, 2018, 2027, "Plancher passager AV, sous le tapis (MQB)", "droit", "Porte passager : tapis soulevé, trappe feutrée ou métallique", "Brosse", "Frappe VAG dans le sens de la marche ; plaque pied de milieu droit.", .64, .40, "VW MQB"),
    R("audi", /a1|a3|q2|q3|tt/, 2018, 2027, "Plancher passager AV, sous le tapis (MQB)", "droit", "Trappe sous tapis passager", "Brosse", "Plaque pied de milieu droit.", .64, .40, "VW MQB"),
    R("skoda", /fabia|scala|kamiq|octavia|karoq|kodiaq|superb/, 2018, 2027, "Plancher passager AV, sous le tapis (MQB)", "droit", "Trappe sous tapis passager", "Brosse", "Frappe MQB standard.", .64, .40, "VW MQB"),
    R("seat", /ibiza|arona|leon|ateca|tarraco/, 2018, 2027, "Plancher passager AV, sous le tapis (MQB)", "droit", "Trappe sous tapis passager", "Brosse", "Plaque pied de milieu droit.", .64, .40, "VW MQB"),
    R("cupra", /formentor|born|tavascan|terramar|leon|ateca/, 2020, 2027, "Plancher passager AV (MQB) / seuil (MEB)", "droit", "MQB : sous tapis passager ; MEB (Born/Tavascan) : seuil passager sous joint", "Brosse + miroir", "Selon plateforme.", .64, .42, "VW MQB / MEB"),
    R("volkswagen", /id\.|up!/, 2019, 2027, "Plancher passager AV, sous le tapis / seuil (MEB)", "droit", "Porte passager : tapis ou seuil sous joint selon finition", "Brosse + miroir", "MEB : frappe plancher AV droit.", .64, .42, "VW MEB"),
    R("audi", /q4|q6|e-tron/, 2019, 2027, "Plancher passager AV / seuil (MEB / PPE)", "droit", "MEB : sous tapis passager ; PPE (Q6 e-tron) : seuil droit sous joint", "Brosse + miroir", "PPE : frappe sur seuil renforcé.", .65, .44, "VW MEB / PPE"),
    R("skoda", /enyaq|elroq/, 2021, 2027, "Plancher passager AV, sous le tapis (MEB)", "droit", "Trappe sous tapis passager", "Brosse", "MEB standard.", .64, .42, "VW MEB"),
    R("cupra", /born|tavascan/, 2021, 2027, "Seuil passager sous joint (MEB)", "droit", "Écarter le joint de seuil passager", "Miroir", "MEB : frappe seuil.", .66, .46, "VW MEB"),
    R("volkswagen", /touareg|crafter|transporter|california/, 2018, 2027, "Pied de milieu droit / longeron AV (MLB / utilitaire)", "droit", "Seuil passager sous joint ; Crafter : longeron droit sous capot", "Miroir + lampe", "Utilitaire : frappe longeron.", .67, .34, "VW MLB / utilitaire"),
    R("audi", /a4|a5|a6|a7|a8|q5|q7|q8/, 2018, 2027, "Plancher passager AV / auvent droit (MLB)", "droit", "Sous tapis passager ; sinon capot auvent droit", "Brosse + lampe", "MLB : frappe plancher ou auvent.", .64, .34, "VW MLB"),
    R("porsche", /911|718|cayenne|panamera|macan/, 2018, 2027, "Cuvette du coffre AV (frunk)", "centre", "Frunk ouvert : soulever le tapis de cuvette, frappe sur le plancher de coffre", "Lampe", "Plaque pied de milieu ; frappe sous tapis de frunk.", .50, .14, "Porsche frunk"),
    R("porsche", /taycan|macan ii/, 2019, 2027, "Cuvette du coffre AV (frunk) / seuil (PPE)", "centre", "Frunk : tapis de cuvette ; PPE : seuil passager sous joint", "Lampe + miroir", "Selon génération J1 / PPE.", .52, .18, "Porsche J1 / PPE"),
    /* ── BMW / Mercedes ── */
    R("bmw", /serie 1|serie 2|serie 3|serie 4|serie 5|x1|x2|x3|x4|z4/, 2018, 2027, "Pied de milieu droit, seuil sous joint (FAAR / CLAR)", "droit", "Porte passager ouverte : écarter le joint de bas de caisse, frappe sur le seuil", "Miroir + lampe", "Frappe sur seuil ; plaque montant B droit.", .68, .50, "BMW FAAR / CLAR"),
    R("bmw", /i3|i4|i5|ix|i7|ix1|ix3/, 2018, 2027, "Pied de milieu droit, seuil sous joint (plateforme EV)", "droit", "Seuil passager sous joint", "Miroir + lampe", "EV BMW : frappe seuil droit.", .68, .50, "BMW EV"),
    R("bmw", /x5|x6|x7/, 2018, 2027, "Pied de milieu droit / plancher AR (CLAR)", "droit", "Seuil passager sous joint ; sinon plancher de coffre droit", "Miroir", "Grand SUV : seuil ou plancher AR.", .68, .54, "BMW CLAR"),
    R("mini", /cooper|countryman|clubman|paceman/, 2018, 2027, "Pied de milieu droit / plancher passager (UKL)", "droit", "Seuil passager sous joint ou sous tapis", "Miroir", "UKL : seuil droit.", .68, .48, "BMW UKL"),
    R("mercedes", /classe a|classe b|cla|gla|glb|classe c|classe e|glc|gle|vito|viano/, 2018, 2027, "Pied de milieu droit, seuil sous joint (MFA / MRA)", "droit", "Porte passager : écarter le joint de seuil, frappe gravée sur le plancher", "Miroir + lampe", "Plaque montant B ; frappe au sol côté passager.", .68, .50, "Mercedes MFA / MRA"),
    R("mercedes", /eqa|eqb|eqc|eqe|eqs|eqv/, 2019, 2027, "Pied de milieu droit, seuil sous joint (EVA / EVA2)", "droit", "Seuil passager sous joint", "Miroir + lampe", "EVA : frappe seuil droit renforcé.", .68, .50, "Mercedes EVA"),
    R("mercedes", /sprinter|citan|glc coupe/, 2018, 2027, "Longeron AV droit / pied de milieu (utilitaire)", "droit", "Capot ouvert longeron droit ; ou seuil passager", "Lampe + miroir", "Sprinter : frappe longeron droit AV.", .68, .22, "Mercedes utilitaire"),
    /* ── Ford ── */
    R("ford", /focus|fiesta|puma|kuga|mondeo|mustang|bronco|explorer|capri/, 2018, 2027, "Tablier droit, sous capot (C1 / C2)", "droit", "Capot ouvert : longeron / pare-feu droit, derrière le bac lave-glace", "Lampe + brosse", "Plaque radiateur de chauffage ou pied de milieu.", .66, .18, "Ford C1 / C2"),
    R("ford", /ranger|f-150|everest/, 2018, 2027, "Longeron droit châssis, vers l'AV (châssis échelle)", "droit", "Châssis : longeron droit sous le radiateur, nettoyer la zone", "Lampe + brosse métallique", "Pick-up : frappe sur longeron, souvent sous couche de protection.", .70, .16, "Ford châssis"),
    R("ford", /transit|tourneo|connect|courier/, 2018, 2027, "Longeron AV droit / pied de milieu (V363)", "droit", "Capot ouvert longeron droit ; ou seuil passager sous joint", "Lampe + miroir", "Utilitaire : frappe longeron ou seuil.", .68, .22, "Ford V363"),
    R("ford", /mach-e|explorer ev/, 2021, 2027, "Plancher passager AV / seuil (GE1 / MEB)", "droit", "Sous tapis passager (GE1) ; seuil sous joint (MEB)", "Brosse + miroir", "Selon plateforme Ford ou VW.", .65, .42, "Ford GE1 / VW MEB"),
    /* ── Toyota / Lexus / Suzuki / Subaru / Mazda ── */
    R("toyota", /yaris|corolla|c-hr|rav4|camry|prius|aygo|highlander|land cruiser|hilux/, 2018, 2027, "Tablier droit, pare-feu (TNGA) ; Hilux/LC : longeron châssis", "droit", "Capot ouvert : pare-feu droit près du maître-cylindre ; châssis : longeron droit", "Lampe + brosse", "TNGA : tablier ; IMV/LC : longeron châssis.", .66, .18, "Toyota TNGA / IMV"),
    R("toyota", /bz4x|proace city/, 2022, 2027, "Plancher passager AV, sous le tapis (e-TNGA / K9)", "droit", "Trappe sous tapis passager", "Brosse", "e-TNGA : frappe plancher AV droit.", .64, .40, "Toyota e-TNGA"),
    R("lexus", /ux|nx|rx|es|is|rz/, 2018, 2027, "Tablier droit, pare-feu (TNGA / e-TNGA)", "droit", "Pare-feu droit sous capot ; RZ : sous tapis passager", "Lampe + brosse", "Selon plateforme thermique ou e-TNGA.", .65, .24, "Lexus TNGA / e-TNGA"),
    R("suzuki", /swift|vitara|s-cross|jimny|ignis|swace|across/, 2018, 2027, "Tablier droit / plancher passager (HEARTECT)", "droit", "Pare-feu droit sous capot ; ou sous tapis passager", "Lampe", "Jimny : longeron châssis droit.", .66, .22, "Suzuki HEARTECT"),
    R("subaru", /forester|outback|xv|crosstrek|impreza|levorg|wrx|brz|solterra/, 2018, 2027, "Plancher passager AV / tablier droit", "droit", "Sous tapis passager ; sinon pare-feu droit", "Brosse + lampe", "Solterra : plancher passager (e-TNGA).", .64, .36, "Subaru SGP / e-TNGA"),
    R("mazda", /mazda2|mazda3|cx-3|cx-30|cx-5|cx-60|cx-80|mx-5|mx-30/, 2018, 2027, "Tablier droit, pare-feu (Skyactiv)", "droit", "Capot ouvert : pare-feu droit derrière le bac d'auvent", "Lampe", "MX-30 : plancher passager AV.", .66, .18, "Mazda Skyactiv"),
    /* ── Honda / Nissan / Hyundai / Kia ── */
    R("honda", /civic|accord|hr-v|zr-v|cr-v|jazz|e:ny1/, 2018, 2027, "Tablier droit / plancher passager", "droit", "Pare-feu droit sous capot ; e:Ny1 : sous tapis passager", "Lampe + brosse", "Frappe souvent côté droit AV.", .65, .24, "Honda"),
    R("nissan", /micra|juke|qashqai|x-trail|leaf|ariya|note|pulsar/, 2018, 2027, "Tablier droit / plancher passager (CMF)", "droit", "Pare-feu droit ; Leaf/Ariya : sous tapis passager", "Lampe + brosse", "CMF-EV : frappe plancher AV droit.", .65, .28, "Nissan CMF"),
    R("nissan", /navara|np300|patrol/, 2018, 2027, "Longeron droit châssis AV", "droit", "Châssis : longeron droit sous le radiateur", "Lampe + brosse métallique", "Frappe châssis, nettoyer la protection.", .70, .16, "Nissan châssis"),
    R("hyundai", /i10|i20|i30|kona|tucson|santa fe|bayon|inster|ioniq/, 2018, 2027, "Plancher passager AV, sous le tapis ; Ioniq/E-GMP : seuil", "droit", "Trappe feutrée sous tapis passager ; E-GMP : seuil passager sous joint", "Brosse + miroir", "Plaque pied de milieu droit.", .64, .42, "Hyundai / E-GMP"),
    R("kia", /picanto|rio|ceed|stonic|xcceed|sportage|sorento|niro|ev3|ev4|ev5|ev6|ev9|soul/, 2018, 2027, "Plancher passager AV, sous le tapis ; EV : seuil", "droit", "Trappe sous tapis passager ; E-GMP : seuil sous joint", "Brosse + miroir", "Plaque pied de milieu droit.", .64, .42, "Kia / E-GMP"),
    R("genesis", /gv60|gv70|gv80|g80/, 2020, 2027, "Seuil passager sous joint (E-GMP / plateforme)", "droit", "Écarter le joint de seuil passager", "Miroir", "Frappe seuil renforcé.", .68, .48, "Genesis E-GMP"),
    /* ── Volvo / Polestar / JLR ── */
    R("volvo", /xc40|xc60|xc90|s60|s90|v60|v90|ex30|ex40|ex90|ec40|c40/, 2018, 2027, "Pied de milieu droit, seuil sous joint (CMA / SPA / SEA)", "droit", "Porte passager : écarter le joint de seuil", "Miroir", "Frappe sur plancher de seuil ; plaque montant B.", .68, .50, "Volvo CMA / SPA / SEA"),
    R("polestar", /2|3|4/, 2020, 2027, "Pied de milieu droit, seuil sous joint (CMA / SEA)", "droit", "Seuil passager sous joint", "Miroir", "Plateforme CMA/SEA.", .68, .50, "Polestar CMA / SEA"),
    R("jaguar", /xe|xf|f-pace|e-pace|i-pace|f-type/, 2018, 2027, "Pied de milieu droit / plancher AR", "droit", "Seuil passager sous joint ; i-Pace : plancher AR gauche", "Miroir", "i-Pace : frappe plancher AR.", .68, .52, "JLR"),
    R("land-rover", /defender|discovery|range|evoque|velar/, 2018, 2027, "Pied de milieu droit ; Defender : longeron châssis", "droit", "Seuil passager sous joint ; Defender : longeron droit AV", "Miroir + lampe", "Defender D7x : frappe longeron.", .68, .40, "JLR D7x / MLA"),
    /* ── Tesla / Rivian / Lucid / GM / nouveaux énergie ── */
    R("tesla", /model 3|model y/, 2018, 2027, "Pied de milieu droit, sous le tapis de seuil", "droit", "Porte passager : soulever le tapis de seuil, frappe sur le plancher", "Brosse", "Plaque montant B ; frappe au sol côté passager.", .68, .50, "Tesla 3/Y"),
    R("tesla", /model s|model x|cybertruck/, 2018, 2027, "Coffret AV (frunk) / pied de milieu", "centre", "Frunk ouvert : cuvette AV, sous le panneau ; Cybertruck : seuil", "Lampe", "Frappe frunk sur S/X ; seuil sur Cybertruck.", .50, .16, "Tesla S/X/Cybertruck"),
    R("rivian", /r1t|r1s|r2/, 2022, 2027, "Longeron droit / seuil (skateboard)", "droit", "Châssis-skateboard : longeron droit AV sous panneau", "Lampe", "Frappe sur longeron de plateforme.", .70, .20, "Rivian skateboard"),
    R("lucid", /air|gravity/, 2022, 2027, "Pied de milieu droit, seuil", "droit", "Seuil passager sous joint", "Miroir", "Plaque montant B.", .68, .50, "Lucid LEAP"),
    R("chevrolet", /bolt|equinox|blazer|corvette|camaro|silverado|tahoe|suburban/, 2018, 2027, "Tablier droit / plancher passager (GM)", "droit", "Pare-feu droit sous capot ; ou sous tapis passager", "Lampe + brosse", "Silverado : longeron châssis droit.", .66, .24, "GM"),
    R("cadillac", /lyriq|ct4|ct5|escalade|xt4|xt5|xt6/, 2019, 2027, "Plancher passager AV / seuil (Ultium)", "droit", "Sous tapis passager ; seuil sous joint sur Ultium", "Brosse + miroir", "Ultium : frappe plancher AV droit.", .65, .42, "GM Ultium"),
    /* ── Chinois / coréens nouveaux / autres ── */
    R("byd", /atto|dolphin|seal|han|tang|song|yuan/, 2020, 2027, "Tablier droit / plancher passager (e-Platform 3 / CTB)", "droit", "Pare-feu droit sous capot ; CTB : sous tapis passager", "Lampe + brosse", "Frappe 17 caractères LGX/CLC.", .65, .28, "BYD e-Platform 3 / CTB"),
    R("mg", /mg3|mg4|mg5|zs|hs|marvel|cyberster/, 2019, 2027, "Tablier droit / plancher passager", "droit", "Pare-feu droit ; ou trappe sous tapis passager", "Lampe + brosse", "Plaque tablier.", .66, .26, "SAIC MG"),
    R("xiaomi", /su7|yu7/, 2024, 2027, "Pied de milieu droit / plancher passager", "droit", "Seuil passager sous joint ou sous tapis", "Miroir", "Frappe protégée par capot plastique.", .66, .44, "Xiaomi"),
    R("nio", /et5|et7|el6|el7|es6|es8/, 2021, 2027, "Pied de milieu droit / plancher", "droit", "Seuil sous joint", "Miroir", "Plaque montant B.", .68, .50, "NIO NT2"),
    R("xpeng", /p7|g9|g6|p5/, 2021, 2027, "Plancher passager AV", "droit", "Sous tapis passager", "Brosse", "Frappe à plat.", .64, .40, "XPeng"),
    R("zeekr", /001|007|009|x/, 2023, 2027, "Pied de milieu droit / plancher (SEA)", "droit", "Seuil sous joint ou sous tapis", "Miroir", "Plateforme SEA.", .68, .48, "Geely SEA"),
    R("geely", /coolray|emgrand|starray|monjaro/, 2021, 2027, "Plancher passager AV / seuil (CMA / BMA)", "droit", "Sous tapis passager ou seuil sous joint", "Brosse + miroir", "Plateformes CMA/BMA.", .66, .42, "Geely CMA / BMA"),
    R("lynk-co", /01|02|05|09/, 2021, 2027, "Pied de milieu droit / plancher (CMA)", "droit", "Seuil sous joint", "Miroir", "Plateforme CMA.", .68, .48, "Geely CMA"),
    R("leapmotor", /t03|c10|c11|c01/, 2021, 2027, "Plancher passager AV", "droit", "Sous tapis passager", "Brosse", "Frappe à plat.", .64, .40, "Leapmotor"),
    R("chery", /tiggo|arrizo|omoda|jaecoo/, 2021, 2027, "Tablier droit / plancher passager", "droit", "Pare-feu droit sous capot", "Lampe", "Plaque tablier.", .66, .24, "Chery"),
    R("gwm", /haval|ora|poer|tank|wey/, 2021, 2027, "Tablier droit / longeron (Poer/Tank)", "droit", "Pare-feu droit ; Poer/Tank : longeron châssis droit", "Lampe + brosse", "Pick-up/SUV châssis : longeron.", .68, .20, "GWM"),
    R("ssangyong", /torres|rexton|korando|tivoli|mussso/, 2018, 2027, "Tablier droit / longeron châssis (Rexton/Musso)", "droit", "Pare-feu droit ; châssis : longeron droit AV", "Lampe", "Rexton/Musso : frappe longeron.", .68, .20, "KGM/Ssangyong"),
    R("isuzu", /d-max|mu-x/, 2018, 2027, "Longeron droit châssis AV", "droit", "Châssis : longeron droit vers l'avant, sous le radiateur", "Lampe + brosse métallique", "Frappe châssis échelle.", .70, .16, "Isuzu châssis"),
    R("smart", /#1|#3|#5|fortwo|forfour/, 2019, 2027, "Plancher passager AV / seuil (SEA)", "droit", "Sous tapis passager ou seuil sous joint", "Brosse + miroir", "Plateforme SEA.", .66, .44, "Smart SEA"),
    R("aiways", /u5|u6/, 2020, 2027, "Plancher passager AV", "droit", "Sous tapis passager", "Brosse", "Frappe à plat.", .64, .40, "Aiways"),
    R("seres", /5|3|7/, 2021, 2027, "Plancher passager AV / seuil", "droit", "Sous tapis passager", "Brosse", "Plaque montant B.", .64, .42, "Seres"),
    R("infiniti", /q50|q60|qx50|qx60|qx80/, 2018, 2027, "Tablier droit / plancher passager", "droit", "Pare-feu droit sous capot", "Lampe", "Plaque tablier.", .66, .24, "Infiniti"),
    R("acura", /mdx|rdx|tlx|integra|zdx/, 2019, 2027, "Tablier droit / plancher passager", "droit", "Pare-feu droit ; ZDX : sous tapis passager (Ultium)", "Lampe + brosse", "ZDX = GM Ultium.", .65, .30, "Acura / Ultium"),
    R("jeep", /renegade|compass|avenger|wrangler|cherokee|grand cherokee|gladiator/, 2018, 2027, "Tablier droit ; Wrangler/Gladiator : longeron châssis", "droit", "Pare-feu droit ; châssis : longeron droit AV sous radiateur", "Lampe + brosse", "Wrangler JL / JT : frappe longeron.", .68, .20, "Jeep"),
    R("alfa-romeo", /giulia|stelvio|tonale|junior|giulietta/, 2018, 2027, "Plancher passager AV / tablier droit (Giorgio / STLA)", "droit", "Sous tapis passager (Giorgio) ; pare-feu droit (STLA)", "Brosse + lampe", "Junior = Stellantis STLA.", .65, .32, "Alfa Giorgio / STLA"),
    R("fiat", /500|panda|tipo|doblo|500e/, 2018, 2027, "Tablier droit / plancher passager", "droit", "Pare-feu droit sous capot ; 500e : sous tapis passager", "Lampe + brosse", "500e : frappe plancher AV.", .65, .30, "Fiat"),
    R("volkswagen", /amarok|crafter/, 2018, 2027, "Longeron droit châssis / AV", "droit", "Châssis : longeron droit AV", "Lampe + brosse métallique", "Frappe longeron.", .70, .18, "VW utilitaire/châssis")
  ];

  var VIN_BRAND = {
    renault: { z: "Tablier droit (pare-feu), sous capot", s: "droit", a: "Capot ouvert : isolant d'auvent, longeron droit", t: "Lampe + brosse", x: .66, y: .18 },
    dacia: { z: "Tablier droit (pare-feu), sous capot", s: "droit", a: "Capot ouvert : isolant d'auvent droit", t: "Lampe + brosse", x: .66, y: .18 },
    peugeot: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe feutrée sous tapis passager", t: "Brosse", x: .64, y: .40 },
    citroen: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe feutrée sous tapis passager", t: "Brosse", x: .64, y: .40 },
    ds: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    opel: { z: "Plancher passager AV ou tablier droit", s: "droit", a: "Sous tapis passager ; sinon auvent droit", t: "Brosse + lampe", x: .64, y: .36 },
    volkswagen: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    audi: { z: "Plancher passager AV / auvent droit", s: "droit", a: "Sous tapis passager ; sinon auvent droit", t: "Brosse + lampe", x: .64, y: .36 },
    skoda: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    seat: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    cupra: { z: "Plancher passager AV / seuil", s: "droit", a: "Sous tapis passager ou seuil sous joint", t: "Brosse + miroir", x: .65, y: .42 },
    porsche: { z: "Cuvette du coffre AV (frunk)", s: "centre", a: "Frunk ouvert, tapis de cuvette", t: "Lampe", x: .50, y: .14 },
    bmw: { z: "Pied de milieu droit, seuil sous joint", s: "droit", a: "Écarter le joint de bas de caisse passager", t: "Miroir + lampe", x: .68, y: .50 },
    mini: { z: "Pied de milieu droit / plancher passager", s: "droit", a: "Seuil sous joint ou sous tapis", t: "Miroir", x: .68, y: .48 },
    mercedes: { z: "Pied de milieu droit, seuil sous joint", s: "droit", a: "Écarter le joint de seuil passager", t: "Miroir + lampe", x: .68, y: .50 },
    ford: { z: "Tablier droit, sous capot", s: "droit", a: "Pare-feu droit derrière le bac lave-glace", t: "Lampe + brosse", x: .66, y: .18 },
    jeep: { z: "Tablier droit / longeron châssis", s: "droit", a: "Pare-feu droit ; châssis : longeron droit", t: "Lampe + brosse", x: .68, y: .20 },
    chevrolet: { z: "Tablier droit / plancher passager", s: "droit", a: "Auvent droit sous capot ou sous tapis", t: "Lampe + brosse", x: .66, y: .24 },
    cadillac: { z: "Plancher passager AV / seuil", s: "droit", a: "Sous tapis passager ou seuil sous joint", t: "Brosse + miroir", x: .65, y: .42 },
    tesla: { z: "Pied de milieu droit, sous tapis de seuil", s: "droit", a: "Soulever le tapis de seuil passager", t: "Brosse", x: .68, y: .50 },
    rivian: { z: "Longeron droit / seuil", s: "droit", a: "Longeron droit AV sous panneau", t: "Lampe", x: .70, y: .20 },
    lucid: { z: "Pied de milieu droit, seuil", s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .50 },
    toyota: { z: "Tablier droit, sous capot", s: "droit", a: "Pare-feu droit près du maître-cylindre", t: "Lampe + brosse", x: .66, y: .18 },
    lexus: { z: "Tablier droit / pied de milieu", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .20 },
    honda: { z: "Tablier droit / plancher", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .65, y: .22 },
    acura: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit ou sous tapis", t: "Lampe + brosse", x: .65, y: .28 },
    nissan: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit ; ou sous tapis passager", t: "Lampe + brosse", x: .65, y: .26 },
    infiniti: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    mazda: { z: "Tablier droit, sous capot", s: "droit", a: "Pare-feu droit derrière le bac d'auvent", t: "Lampe", x: .66, y: .18 },
    subaru: { z: "Plancher passager AV / tablier droit", s: "droit", a: "Sous tapis passager ; sinon pare-feu droit", t: "Brosse + lampe", x: .64, y: .36 },
    mitsubishi: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    suzuki: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit ; ou sous tapis passager", t: "Lampe", x: .66, y: .22 },
    hyundai: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe feutrée sous tapis passager", t: "Brosse", x: .64, y: .40 },
    kia: { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Trappe sous tapis passager", t: "Brosse", x: .64, y: .40 },
    genesis: { z: "Seuil passager sous joint", s: "droit", a: "Écarter le joint de seuil passager", t: "Miroir", x: .68, y: .48 },
    volvo: { z: "Pied de milieu droit, seuil sous joint", s: "droit", a: "Écarter le joint de seuil passager", t: "Miroir", x: .68, y: .50 },
    polestar: { z: "Pied de milieu droit / plancher", s: "droit", a: "Seuil sous joint ou sous tapis", t: "Miroir", x: .68, y: .48 },
    jaguar: { z: "Pied de milieu droit / tablier", s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .48 },
    "land-rover": { z: "Pied de milieu droit / plancher AR", s: "droit", a: "Seuil passager sous joint", t: "Miroir", x: .68, y: .50 },
    fiat: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe + brosse", x: .66, y: .22 },
    "alfa-romeo": { z: "Plancher passager AV / tablier", s: "droit", a: "Sous tapis passager ou pare-feu droit", t: "Brosse + lampe", x: .65, y: .30 },
    lancia: { z: "Plancher passager AV", s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    abarth: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    byd: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit ; ou sous tapis passager", t: "Lampe + brosse", x: .65, y: .26 },
    mg: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit ; ou trappe sous tapis", t: "Lampe", x: .66, y: .24 },
    xiaomi: { z: "Pied de milieu droit / plancher passager", s: "droit", a: "Seuil sous joint ou sous tapis", t: "Miroir", x: .66, y: .44 },
    nio: { z: "Pied de milieu droit / plancher", s: "droit", a: "Seuil sous joint", t: "Miroir", x: .68, y: .50 },
    xpeng: { z: "Plancher passager AV", s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    zeekr: { z: "Pied de milieu droit / plancher", s: "droit", a: "Seuil sous joint ou sous tapis", t: "Miroir", x: .68, y: .48 },
    leapmotor: { z: "Plancher passager AV", s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    "lynk-co": { z: "Pied de milieu droit / plancher", s: "droit", a: "Seuil sous joint", t: "Miroir", x: .68, y: .48 },
    omoda: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    jaecoo: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    chery: { z: "Tablier droit / plancher passager", s: "droit", a: "Pare-feu droit sous capot", t: "Lampe", x: .66, y: .22 },
    gwm: { z: "Tablier droit / longeron", s: "droit", a: "Pare-feu droit ; châssis : longeron droit", t: "Lampe + brosse", x: .68, y: .20 },
    geely: { z: "Plancher passager AV / seuil", s: "droit", a: "Sous tapis passager ou seuil sous joint", t: "Brosse + miroir", x: .66, y: .42 },
    ssangyong: { z: "Tablier droit / longeron châssis", s: "droit", a: "Pare-feu droit ; châssis : longeron droit", t: "Lampe + brosse", x: .68, y: .20 },
    isuzu: { z: "Longeron droit châssis AV", s: "droit", a: "Longeron droit sous le radiateur", t: "Lampe + brosse métallique", x: .70, y: .16 },
    aiways: { z: "Plancher passager AV", s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .40 },
    seres: { z: "Plancher passager AV / seuil", s: "droit", a: "Sous tapis passager", t: "Brosse", x: .64, y: .42 },
    smart: { z: "Plancher passager AV / seuil", s: "droit", a: "Sous tapis passager ou seuil sous joint", t: "Brosse + miroir", x: .66, y: .44 }
  };
  var VIN_GENERIC = { z: "Tablier droit (pare-feu) ou plancher passager AV", s: "droit", a: "Capot ouvert : longeron / pare-feu droit ; à défaut sous le tapis de pied passager", t: "Lampe + brosse + miroir", x: .65, y: .24 };

  var CONSIGN_RULES = [
    R("renault", /zoe|megane|scenic|r5|r4|twingo|kangoo/, 2018, 2027, "Sectionneur HT sous banquette AR + connecteur de service orange", "Assise de banquette AR déposée : levier de sectionnement orange puis fiche de maintenance", 5, "Gants isolants classe 0 + écran facial", .50, .74, "Renault CMF-A-EV / CMF-EV"),
    R("dacia", /spring/, 2021, 2027, "Sectionneur HT sous banquette AR", "Assise de banquette déposée, levier orange près du pack", 5, "Gants classe 0 + écran", .50, .74, "Dacia Spring"),
    R("peugeot", /e-208|e-2008|e-308|e-3008|e-5008|e-rifter|e-partner|e-expert|e-traveller/, 2019, 2027, "Service plug plancher AR / coupe-circuit sous banquette", "Trappe plancher AR sous tapis ou assise de banquette : connecteur orange", 5, "Gants classe 0 + écran facial", .50, .74, "PSA e-CMP / STLA"),
    R("citroen", /e-c3|e-c4|e-berlingo|e-jumpy|e-spacetourer|ami/, 2019, 2027, "Service plug plancher AR", "Trappe plancher AR sous tapis, connecteur orange", 5, "Gants classe 0", .50, .74, "PSA e-CMP / STLA"),
    R("opel", /corsa-e|mokka-e|astra-e|grandland e|vivaro-e|zafira-e|rocks/, 2019, 2027, "Service plug sous banquette AR", "Assise de banquette déposée, connecteur orange", 5, "Gants classe 0 + écran", .50, .74, "PSA e-CMP / STLA"),
    R("fiat", /500e|e-ducato|e-doblo|e-scudo|e-ulysses|600e/, 2020, 2027, "Service plug plancher AR / sous banquette", "Trappe plancher AR ou assise de banquette", 5, "Gants classe 0", .50, .74, "Stellantis EV"),
    R("volkswagen", /id\.|e-up|e-golf/, 2019, 2027, "Connecteur de service HV sous banquette AR (MEB)", "Assise de banquette AR déposée : fiche orange de maintenance + sectionneur", 5, "Gants classe 0 + écran facial", .50, .74, "VW MEB"),
    R("audi", /q4|q6|q8|e-tron/, 2019, 2027, "Sectionneur HT / service plug AR", "Sous banquette AR ou trappe plancher, connecteur orange", 5, "Gants classe 0", .50, .74, "VW MEB / PPE"),
    R("skoda", /enyaq|elroq/, 2021, 2027, "Connecteur de service HV sous banquette AR", "Assise de banquette déposée, fiche orange", 5, "Gants classe 0", .50, .74, "VW MEB"),
    R("cupra", /born|tavascan/, 2021, 2027, "Service plug AR (MEB)", "Sous banquette AR", 5, "Gants classe 0", .50, .74, "VW MEB"),
    R("porsche", /taycan|macan/, 2019, 2027, "Sectionneur HT dans le frunk + service plug AR", "Coffre AV : coupe-circuit orange ; ou sous banquette AR", 10, "Gants classe 0 + écran facial", .50, .16, "Porsche J1 / PPE"),
    R("bmw", /i3|i4|i5|ix|i7|ix1|ix3/, 2018, 2027, "Sectionneur de batterie HT sous banquette AR", "Assise de banquette déposée : poignée de sectionnement orange", 5, "Gants classe 0 + écran", .50, .74, "BMW EV"),
    R("mini", /cooper se|countryman e|aceman/, 2019, 2027, "Sectionneur HT sous banquette / plancher", "Assise de banquette ou trappe plancher", 5, "Gants classe 0", .50, .72, "Mini EV"),
    R("mercedes", /eqa|eqb|eqc|eqe|eqs|eqv/, 2019, 2027, "Sectionneur HT sous banquette AR / service plug", "Assise de banquette déposée, levier orange près du pack", 5, "Gants classe 0 + écran facial", .50, .74, "Mercedes EVA"),
    R("ford", /mach-e|f-150 lightning|explorer ev|e-transit/, 2021, 2027, "Coupe-circuit HT sous frunk + boucle de secours", "Coffre AV : sectionneur orange ; boucle de découpe secours repérée", 5, "Gants classe 0", .50, .16, "Ford EV"),
    R("tesla", /model|cybertruck/, 2018, 2027, "Coupe-circuit HT sous frunk + boucle premier secours", "Coffre AV : retirer le panneau, sectionneur rouge/orange ; boucle sous seuil", 10, "Gants classe 0 + écran facial", .50, .15, "Tesla"),
    R("hyundai", /ioniq|kona|inster|casper/, 2019, 2027, "Service plug plancher AR / sectionneur pack (E-GMP)", "Trappe plancher AR sous tapis : fiche orange de maintenance", 5, "Gants classe 0 + écran", .50, .76, "Hyundai E-GMP"),
    R("kia", /ev3|ev4|ev5|ev6|ev9|niro|soul|ray/, 2019, 2027, "Service plug plancher AR (E-GMP)", "Trappe plancher AR, fiche orange", 5, "Gants classe 0", .50, .76, "Kia E-GMP"),
    R("genesis", /gv60|g80|gv70|gv80/, 2021, 2027, "Service plug plancher AR (E-GMP)", "Trappe plancher AR", 5, "Gants classe 0", .50, .76, "Genesis E-GMP"),
    R("nissan", /leaf|ariya/, 2018, 2027, "Service plug sous banquette AR / connecteur orange pack", "Assise de banquette déposée, fiche de service orange", 5, "Gants classe 0 + écran", .50, .74, "Nissan EV"),
    R("toyota", /bz4x|proace|ux 300e/, 2020, 2027, "Service plug sous banquette AR / sectionneur pack", "Assise de banquette ou trappe plancher, connecteur orange", 5, "Gants classe 0", .50, .74, "Toyota e-TNGA"),
    R("lexus", /rz|ux 300e/, 2020, 2027, "Service plug sous banquette AR", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Lexus e-TNGA"),
    R("honda", /e:ny1|clarity|e\b/, 2019, 2027, "Sectionneur HT sous banquette / plancher", "Assise de banquette ou trappe plancher, levier orange", 5, "Gants classe 0", .50, .74, "Honda EV"),
    R("mazda", /mx-30/, 2020, 2027, "Service plug sous banquette AR", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Mazda EV"),
    R("subaru", /solterra/, 2022, 2027, "Service plug sous banquette AR", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Subaru e-TNGA"),
    R("volvo", /ex30|ex40|ex90|ec40|recharge/, 2019, 2027, "Sectionneur HT sous banquette AR / plancher", "Assise de banquette déposée, poignée orange", 5, "Gants classe 0 + écran", .50, .74, "Volvo EV"),
    R("polestar", /2|3|4/, 2020, 2027, "Sectionneur HT sous banquette AR", "Assise de banquette déposée", 5, "Gants classe 0", .50, .74, "Polestar"),
    R("byd", /atto|dolphin|seal|han|tang|song|yuan/, 2020, 2027, "MSD (manual service disconnect) sous banquette AR", "Assise de banquette déposée : poignée MSD orange à extraire", 10, "Gants classe 0 + écran facial", .50, .74, "BYD Blade"),
    R("mg", /mg4|mg5|zs ev|marvel|cyberster/, 2019, 2027, "MSD sous banquette AR / plancher", "Assise de banquette ou trappe plancher, poignée orange", 10, "Gants classe 0", .50, .74, "MG EV"),
    R("xiaomi", /su7|yu7/, 2024, 2027, "MSD / service plug plancher AR", "Trappe plancher AR, fiche orange", 10, "Gants classe 0 + écran", .50, .76, "Xiaomi"),
    R("nio", /et5|et7|el6|el7|es6|es8/, 2021, 2027, "Sectionneur HT pack (swap) / service plug", "Trappe plancher AR ou baie de pack, connecteur orange", 10, "Gants classe 0", .50, .76, "NIO"),
    R("xpeng", /p7|g9|g6|p5/, 2021, 2027, "Service plug plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "XPeng"),
    R("zeekr", /001|007|009|x/, 2023, 2027, "Sectionneur HT sous banquette AR", "Assise de banquette déposée", 10, "Gants classe 0", .50, .74, "Zeekr SEA"),
    R("leapmotor", /t03|c10|c11|c01/, 2021, 2027, "Service plug plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "Leapmotor"),
    R("smart", /#1|#3|#5/, 2022, 2027, "Service plug plancher AR", "Trappe plancher AR", 5, "Gants classe 0", .50, .74, "Smart SEA"),
    R("rivian", /r1t|r1s|r2/, 2022, 2027, "Sectionneur HT sous plancher AR / boucle secours", "Trappe plancher AR, levier orange ; boucle de découpe repérée", 10, "Gants classe 0 + écran", .50, .78, "Rivian"),
    R("lucid", /air|gravity/, 2022, 2027, "Sectionneur HT sous frunk / plancher AR", "Coffre AV ou trappe plancher AR, connecteur orange", 10, "Gants classe 0 + écran", .50, .18, "Lucid"),
    R("aiways", /u5|u6/, 2020, 2027, "Service plug plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "Aiways"),
    R("seres", /5|3|7/, 2021, 2027, "Service plug plancher AR", "Trappe plancher AR", 10, "Gants classe 0", .50, .76, "Seres")
  ];
  var CONSIGN_GENERIC = { z: "Sectionneur / service plug orange près du pack HT (sous banquette AR ou plancher)", a: "Repérer le connecteur orange de maintenance ; à défaut couper la batterie 12 V et attendre", w: 10, e: "Gants isolants classe 0 + écran facial", x: .50, y: .74, src: "Procédure HT générique" };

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

  function yearHit(rule, e) {
    var y0 = Math.max(rule.y0, e.y0), y1 = Math.min(rule.y1, e.y1);
    return y1 >= y0;
  }
  function fuelHit(rule, e) {
    if (!rule.f) return true;
    return rule.f === e.fuel || (rule.f === "EV" && e.ev) || (rule.f === "HEV" && (e.hev || e.fuel === "PHEV"));
  }

  function segFallback(e) {
    var seg = (e.seg || "").toLowerCase();
    if (/pick-up|tout-terrain|châssis|chassis/.test(seg) || /ranger|hilux|d-max|rexton|gladiator|navara|poer|tank|mussso/.test(e.modelName.toLowerCase()))
      return { z: "Longeron droit châssis, vers l'AV", s: "droit", a: "Châssis échelle : longeron droit sous le radiateur, nettoyer la protection", t: "Lampe + brosse métallique", x: .70, y: .16, src: "Règle segment châssis" };
    if (/utilitaire|van|ludospace/.test(seg))
      return { z: "Longeron AV droit / pied de milieu", s: "droit", a: "Capot ouvert longeron droit ; ou seuil passager sous joint", t: "Lampe + miroir", x: .68, y: .22, src: "Règle segment utilitaire" };
    if (e.ev && /frunk|coffre av/.test("") === false && /tesla|porsche|lucid|rivian|ford|f-150|cybertruck|taycan|mach-e/.test(e.brandName.toLowerCase() + " " + e.modelName.toLowerCase()))
      return { z: "Cuvette du coffre AV (frunk)", s: "centre", a: "Frunk ouvert : tapis de cuvette, frappe sur plancher de coffre", t: "Lampe", x: .50, y: .15, src: "Règle segment EV à frunk" };
    if (e.ev)
      return { z: "Plancher passager AV, sous le tapis", s: "droit", a: "Porte passager : soulever le tapis, trappe feutrée", t: "Brosse", x: .64, y: .40, src: "Règle segment EV monocoque" };
    return { z: "Tablier droit (pare-feu), sous capot", s: "droit", a: "Capot ouvert : isolant d'auvent, longeron droit", t: "Lampe + brosse", x: .66, y: .18, src: "Règle segment thermique" };
  }

  function resolve(e) {
    if (!e) return null;
    var spot = null, source = "", ref = "";
    for (var i = 0; i < VIN_RULES.length; i++) {
      var r = VIN_RULES[i];
      if (r.b !== e.brand) continue;
      if (!r.m.test(e.modelName)) continue;
      if (!yearHit(r, e)) continue;
      if (!fuelHit(r, e)) continue;
      spot = { zone: r.z, side: r.s, access: r.a, tool: r.t, note: r.n, x: r.x, y: r.y };
      source = "règle modèle"; ref = r.src; break;
    }
    if (!spot) {
      var b = VIN_BRAND[e.brand];
      if (b) { spot = { zone: b.z, side: b.s, access: b.a, tool: b.t, note: "Position constructeur par défaut pour la marque ; confirmer au modèle exact.", x: b.x, y: b.y }; source = "règle marque"; ref = "Référence marque"; }
    }
    if (!spot) {
      var sg = segFallback(e);
      spot = { zone: sg.z, side: sg.s, access: sg.a, tool: sg.t, note: "Position déduite du segment et de l'énergie ; confirmer à la revue technique.", x: sg.x, y: sg.y };
      source = "règle segment"; ref = sg.src;
    }
    var consign = null;
    if (e.ev || e.hev || e.fuel === "PHEV") {
      for (var j = 0; j < CONSIGN_RULES.length; j++) {
        var cr = CONSIGN_RULES[j];
        if (cr.b !== e.brand) continue;
        if (!cr.m.test(e.modelName)) continue;
        if (!yearHit(cr, e)) continue;
        consign = { zone: cr.z, access: cr.a, wait: cr.wait || cr.x2 || 5, epi: cr.epi || cr.t || "", x: cr.x, y: cr.y, src: cr.src };
        break;
      }
      if (!consign) {
        consign = { zone: CONSIGN_GENERIC.z, access: CONSIGN_GENERIC.a, wait: CONSIGN_GENERIC.w, epi: CONSIGN_GENERIC.e, x: CONSIGN_GENERIC.x, y: CONSIGN_GENERIC.y, src: CONSIGN_GENERIC.src };
      }
      if (!consign.epi) consign.epi = "Gants isolants classe 0 + écran facial";
    }
    return { engine: e, vin: spot, consign: consign, source: source, ref: ref };
  }

  /* ── Vérification robuste sur tout le catalogue ── */
  function verify() {
    var res = { total: 0, bySource: { "règle modèle": 0, "règle marque": 0, "règle segment": 0 }, anomalies: [], evNoConsign: 0, evTotal: 0, modelsCovered: {} };
    var EN = DATA.ENGINES;
    for (var i = 0; i < EN.length; i++) {
      var e = EN[i];
      var r = resolve(e);
      res.total++;
      if (!r.vin || !r.vin.zone) { res.anomalies.push(e.brandName + " " + e.modelName + " : aucun emplacement VIN"); continue; }
      if (!(r.vin.x >= 0 && r.vin.x <= 1) || !(r.vin.y >= 0 && r.vin.y <= 1)) res.anomalies.push(e.brandName + " " + e.modelName + " : coordonnées croquis hors bornes");
      res.bySource[r.source] = (res.bySource[r.source] || 0) + 1;
      if (r.source === "règle modèle") res.modelsCovered[e.model] = 1;
      if (e.ev || e.fuel === "PHEV") {
        res.evTotal++;
        if (!r.consign || !r.consign.zone || !(r.consign.wait > 0) || !r.consign.epi) { res.evNoConsign++; res.anomalies.push(e.brandName + " " + e.modelName + " : consignation HT incomplète"); }
      }
    }
    res.genericPct = Math.round((1 - (res.bySource["règle modèle"] / Math.max(1, res.total))) * 100);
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
    h.push('<span class="tag a">' + esc(e.label) + ' · ' + e.hp + ' ch</span></div>');
    h.push('<p class="mut" style="margin-top:.3rem">Résolution : <b style="color:var(--cyan)">' + esc(r.source) + '</b> · référence ' + esc(r.ref) + ' · millésimes ' + e.y0 + '–' + e.y1 + ' · énergie ' + esc(e.fuel) + '</p>');
    h.push('<div class="row" style="margin-top:.6rem;align-items:flex-start">');
    h.push('<div>' + svgTop(r.vin, "#31d0ff", "VIN") + '</div>');
    h.push('<div>' + svgZoom(r.vin, "#31d0ff", "frappe à froid") + '</div>');
    h.push('<div style="flex:1;min-width:200px">');
    h.push('<p style="font-size:.95rem"><b>Zone :</b> ' + esc(r.vin.zone) + '</p>');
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
    L.push("Résolution : " + r.source + " · référence " + r.ref);
    L.push("");
    L.push("FRAPPE À FROID VIN");
    L.push("Zone : " + r.vin.zone);
    L.push("Côté : " + r.vin.side);
    L.push("Accès : " + r.vin.access);
    L.push("Outil : " + r.vin.tool);
    L.push("Note : " + r.vin.note);
    if (r.consign) {
      L.push("");
      L.push("CONSIGNATION HAUTE TENSION");
      L.push("Point : " + r.consign.zone);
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
