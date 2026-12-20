"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FRAPPE À FROID VIN + CONSIGNATION HT — CROQUIS PAR VÉHICULE
   · Pour chaque marque / modèle / motorisation sélectionné : emplacement
     exact de la frappe à froid du VIN (zone, côté, accès, outil), avec un
     croquis schématique vue de dessus + zoom sur la zone.
   · Pour chaque véhicule électrique ou hybride rechargeable :
     localisation du point de consignation HT (sectionneur / service plug /
     coupe-circuit), avec croquis, procédure de consignation en étapes,
     temps d'attente et EPI exigés.
   · 100 % local, aucun réseau. Croquis SVG générés à la volée.
   ══════════════════════════════════════════════════════════════════════ */
var Vin = (function () {

  /* x / y = position normalisée sur la vue de dessus (0→1 gauche→droite,
     0→1 avant→arrière). AV = haut du croquis. */
  var VIN_SPOTS = [
    { brand: "renault", zone: "Tablier droit (pare-feu), sous capot", side: "droit", access: "Capot ouvert : derrière l'isolant d'auvent, au-dessus du longeron droit", tool: "Lampe + brosse", note: "Frappe 17 caractères ; plaque constructeur sur pied de milieu gauche.", x: .66, y: .18 },
    { brand: "dacia", zone: "Tablier droit (pare-feu), sous capot", side: "droit", access: "Capot ouvert : isolant d'auvent déposé, longeron droit", tool: "Lampe + brosse", note: "Plaque constructeur sur pied de milieu gauche ; VIN aussi sur le hayon.", x: .66, y: .18 },
    { brand: "alpine", zone: "Tablier droit, sous capot AV", side: "droit", access: "Capot (frunk) ouvert, derrière le bac de rangement AV", tool: "Lampe", note: "Frappe sur le pare-feu ; ne pas gratter l'isolant thermique.", x: .66, y: .18 },
    { brand: "peugeot", zone: "Plancher côté passager, sous le tapis", side: "droit", access: "Porte passager ouverte : soulever le tapis au pied, trappe feutrée", tool: "Aspirateur / brosse", note: "Frappe à plat sur le plancher ; plaque sur pied de milieu droit.", x: .64, y: .40 },
    { brand: "citroen", zone: "Plancher côté passager, sous le tapis", side: "droit", access: "Soulever le tapis de pied passager, trappe feutrée", tool: "Brosse", note: "Plaque constructeur pied de milieu droit.", x: .64, y: .40 },
    { brand: "ds", zone: "Plancher côté passager, sous le tapis", side: "droit", access: "Trappe feutrée sous tapis passager", tool: "Brosse", note: "Frappe protégée par un capot plastique clipsé.", x: .64, y: .40 },
    { brand: "opel", zone: "Plancher passager AV ou tablier droit selon génération", side: "droit", access: "Sous tapis passager ; sinon capot, isolant d'auvent droit", tool: "Brosse + lampe", note: "Générations GM : frappe plancher passager ; Stellantis récentes : tablier.", x: .64, y: .40 },
    { brand: "volkswagen", zone: "Plancher passager AV, sous le tapis", side: "droit", access: "Porte passager : tapis soulevé, trappe métallique ou feutrée", tool: "Brosse", note: "Frappe dans le sens de la marche ; plaque sur pied de milieu droit.", x: .64, y: .40 },
    { brand: "audi", zone: "Plancher passager AV / auvent droit", side: "droit", access: "Sous tapis passager ; sinon capot, auvent droit", tool: "Brosse + lampe", note: "Plaque dans le coffre AV sur certaines plateformes.", x: .64, y: .40 },
    { brand: "skoda", zone: "Plancher passager AV, sous le tapis", side: "droit", access: "Trappe sous tapis passager", tool: "Brosse", note: "Frappe VAG standard 17 caractères.", x: .64, y: .40 },
    { brand: "seat", zone: "Plancher passager AV, sous le tapis", side: "droit", access: "Trappe sous tapis passager", tool: "Brosse", note: "Plaque pied de milieu droit.", x: .64, y: .40 },
    { brand: "cupra", zone: "Plancher passager AV, sous le tapis", side: "droit", access: "Trappe sous tapis passager", tool: "Brosse", note: "Frappe VAG ; contrôle cohérence avec le coffre AV.", x: .64, y: .40 },
    { brand: "porsche", zone: "Coque du coffre AV, cuvette centrale", side: "centre", access: "Frunk ouvert : soulever le tapis de cuvette, frappe sur le plancher de coffre", tool: "Lampe", note: "Plaque sur pied de milieu ; frappe souvent sous le tapis de frunk.", x: .50, y: .14 },
    { brand: "bmw", zone: "Pied de milieu droit (montant B), sous joint", side: "droit", access: "Porte passager ouverte : écarter le joint de bas de caisse, frappe sur le seuil", tool: "Miroir + lampe", note: "Frappe sur le seuil ; plaque sur montant B droit.", x: .68, y: .50 },
    { brand: "mini", zone: "Pied de milieu droit / plancher passager", side: "droit", access: "Seuil de porte passager sous joint, ou sous tapis", tool: "Miroir", note: "Selon génération F56/J01 : seuil ou plancher.", x: .68, y: .50 },
    { brand: "mercedes", zone: "Pied de milieu droit, seuil sous joint", side: "droit", access: "Porte passager : écarter le joint de seuil, frappe gravée sur le plancher", tool: "Miroir + lampe", note: "Plaque sur montant B ; frappe au sol côté passager.", x: .68, y: .50 },
    { brand: "ford", zone: "Tablier droit, sous capot", side: "droit", access: "Capot ouvert : longeron / pare-feu droit, derrière le bac lave-glace", tool: "Lampe + brosse", note: "Plaque sur le radiateur de chauffage ou pied de milieu.", x: .66, y: .18 },
    { brand: "jeep", zone: "Tablier droit / pied de milieu", side: "droit", access: "Capot ouvert pare-feu droit ; sinon seuil passager sous joint", tool: "Lampe", note: "Wrangler : frappe sur le tablier, plaque sous capot.", x: .66, y: .18 },
    { brand: "chevrolet", zone: "Tablier droit / plancher passager", side: "droit", access: "Capot ouvert auvent droit ; ou sous tapis passager", tool: "Lampe + brosse", note: "Selon plateforme GM : auvent ou plancher.", x: .66, y: .22 },
    { brand: "cadillac", zone: "Tablier droit / plancher passager", side: "droit", access: "Auvent droit sous capot ou sous tapis passager", tool: "Lampe", note: "Plateformes Ultium : frappe plancher passager AV.", x: .64, y: .30 },
    { brand: "tesla", zone: "Pied de milieu droit, sous le tapis de seuil", side: "droit", access: "Porte passager : soulever le tapis de seuil, frappe sur le plancher", tool: "Brosse", note: "Plaque sur montant B ; frappe au sol côté passager.", x: .68, y: .50 },
    { brand: "rivian", zone: "Pied de milieu droit / plancher passager", side: "droit", access: "Seuil passager sous joint ou sous tapis", tool: "Miroir", note: "Frappe protégée par un capot plastique.", x: .68, y: .50 },
    { brand: "lucid", zone: "Pied de milieu droit, seuil", side: "droit", access: "Écarter le joint de seuil passager", tool: "Miroir + lampe", note: "Plaque montant B droit.", x: .68, y: .50 },
    { brand: "toyota", zone: "Tablier droit, sous capot", side: "droit", access: "Capot ouvert : pare-feu droit près du maître-cylindre", tool: "Lampe + brosse", note: "Plaque sur le tablier ; frappe juste derrière.", x: .66, y: .18 },
    { brand: "lexus", zone: "Tablier droit / pied de milieu", side: "droit", access: "Pare-feu droit sous capot ; sinon seuil passager", tool: "Lampe", note: "Selon plateforme : tablier ou seuil.", x: .66, y: .20 },
    { brand: "honda", zone: "Tablier gauche (côté conducteur) ou plancher", side: "gauche", access: "Capot ouvert : pare-feu gauche ; ou sous tapis conducteur", tool: "Lampe", note: "Frappe souvent côté conducteur sur Honda.", x: .34, y: .20 },
    { brand: "acura", zone: "Tablier gauche / plancher conducteur", side: "gauche", access: "Pare-feu gauche sous capot", tool: "Lampe", note: "Plaque sur le tablier.", x: .34, y: .20 },
    { brand: "nissan", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot ; ou sous tapis passager", tool: "Lampe + brosse", note: "Leaf : frappe plancher passager AV.", x: .64, y: .26 },
    { brand: "mazda", zone: "Tablier droit, sous capot", side: "droit", access: "Pare-feu droit derrière le bac d'auvent", tool: "Lampe", note: "Plaque sur le tablier côté droit.", x: .66, y: .18 },
    { brand: "subaru", zone: "Plancher passager AV / tablier droit", side: "droit", access: "Sous tapis passager ; sinon pare-feu droit", tool: "Brosse", note: "Frappe au plancher sur beaucoup de plateformes.", x: .64, y: .36 },
    { brand: "mitsubishi", zone: "Tablier droit / pied de milieu", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Plaque pied de milieu droit.", x: .66, y: .20 },
    { brand: "suzuki", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit ; ou sous tapis passager", tool: "Lampe", note: "Frappe courte 17 caractères.", x: .66, y: .22 },
    { brand: "hyundai", zone: "Plancher passager AV, sous le tapis", side: "droit", access: "Trappe feutrée sous tapis passager", tool: "Brosse", note: "Plaque sur pied de milieu droit.", x: .64, y: .40 },
    { brand: "kia", zone: "Plancher passager AV, sous le tapis", side: "droit", access: "Trappe sous tapis passager", tool: "Brosse", note: "Frappe H/KMBL selon marché.", x: .64, y: .40 },
    { brand: "genesis", zone: "Plancher passager AV / seuil", side: "droit", access: "Sous tapis passager ou seuil sous joint", tool: "Brosse + miroir", note: "Plaque montant B.", x: .64, y: .44 },
    { brand: "volvo", zone: "Pied de milieu droit, seuil sous joint", side: "droit", access: "Porte passager : écarter le joint de seuil", tool: "Miroir", note: "Frappe sur le plancher de seuil ; plaque montant B.", x: .68, y: .50 },
    { brand: "polestar", zone: "Pied de milieu droit / plancher passager", side: "droit", access: "Seuil sous joint ou sous tapis", tool: "Miroir", note: "Plateformes CMA/SEA : seuil droit.", x: .68, y: .50 },
    { brand: "jaguar", zone: "Pied de milieu droit / tablier", side: "droit", access: "Seuil passager sous joint ; sinon pare-feu droit", tool: "Miroir + lampe", note: "Plaque montant B droit.", x: .68, y: .48 },
    { brand: "land-rover", zone: "Pied de milieu droit / plancher AR", side: "droit", access: "Seuil passager sous joint ; Defender : plancher AR gauche", tool: "Miroir", note: "Selon modèle : seuil droit ou plancher de coffre.", x: .68, y: .50 },
    { brand: "fiat", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot ; ou sous tapis passager", tool: "Lampe + brosse", note: "Plaque sur le tablier ou pied de milieu.", x: .66, y: .22 },
    { brand: "alfa-romeo", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit ; ou trappe sous tapis passager", tool: "Lampe", note: "Giulia/Stelvio : plancher passager AV.", x: .64, y: .30 },
    { brand: "lancia", zone: "Plancher passager AV / tablier", side: "droit", access: "Sous tapis passager", tool: "Brosse", note: "Plateformes Stellantis : plancher passager.", x: .64, y: .40 },
    { brand: "abarth", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Frappe proche du maître-cylindre.", x: .66, y: .20 },
    { brand: "byd", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot ; ou sous tapis passager", tool: "Lampe + brosse", note: "Frappe 17 caractères LGX/CLC selon usine.", x: .64, y: .26 },
    { brand: "mg", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit ; ou trappe sous tapis", tool: "Lampe", note: "Plaque sur le tablier.", x: .66, y: .22 },
    { brand: "xiaomi", zone: "Pied de milieu droit / plancher passager", side: "droit", access: "Seuil passager sous joint ou sous tapis", tool: "Miroir", note: "Frappe protégée par capot plastique.", x: .66, y: .44 },
    { brand: "nio", zone: "Pied de milieu droit / plancher", side: "droit", access: "Seuil sous joint", tool: "Miroir", note: "Plaque montant B.", x: .68, y: .50 },
    { brand: "xpeng", zone: "Plancher passager AV", side: "droit", access: "Sous tapis passager", tool: "Brosse", note: "Frappe à plat.", x: .64, y: .40 },
    { brand: "zeekr", zone: "Pied de milieu droit / plancher", side: "droit", access: "Seuil sous joint ou sous tapis", tool: "Miroir", note: "Plateforme SEA : seuil droit.", x: .68, y: .48 },
    { brand: "leapmotor", zone: "Plancher passager AV", side: "droit", access: "Sous tapis passager", tool: "Brosse", note: "Frappe 17 caractères.", x: .64, y: .40 },
    { brand: "lynk-co", zone: "Pied de milieu droit / plancher", side: "droit", access: "Seuil sous joint", tool: "Miroir", note: "Plateforme CMA.", x: .68, y: .48 },
    { brand: "omoda", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Plaque tablier.", x: .66, y: .22 },
    { brand: "jaecoo", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Frappe Chery standard.", x: .66, y: .22 },
    { brand: "chery", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Frappe LVT/Chery.", x: .66, y: .22 },
    { brand: "gwm", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Plaque tablier droit.", x: .66, y: .22 },
    { brand: "geely", zone: "Plancher passager AV / seuil", side: "droit", access: "Sous tapis passager ou seuil sous joint", tool: "Brosse + miroir", note: "Plateformes CMA/BMA.", x: .66, y: .42 },
    { brand: "ssangyong", zone: "Tablier droit / cadre châssis", side: "droit", access: "Pare-feu droit ; châssis sur Rexton/Torres", tool: "Lampe", note: "Sur châssis échelle : frappe longeron droit AV.", x: .66, y: .20 },
    { brand: "isuzu", zone: "Longeron droit châssis / tablier", side: "droit", access: "Châssis : longeron droit vers l'avant, sous le radiateur", tool: "Lampe + brosse", note: "Frappe sur châssis pour D-Max.", x: .70, y: .16 },
    { brand: "aiways", zone: "Plancher passager AV", side: "droit", access: "Sous tapis passager", tool: "Brosse", note: "Frappe à plat.", x: .64, y: .40 },
    { brand: "seres", zone: "Plancher passager AV / seuil", side: "droit", access: "Sous tapis passager", tool: "Brosse", note: "Plaque montant B.", x: .64, y: .42 },
    { brand: "smart", zone: "Plancher passager AV / seuil", side: "droit", access: "Sous tapis passager ou seuil sous joint", tool: "Brosse + miroir", note: "Plateforme SEA : seuil droit.", x: .66, y: .44 },
    { brand: "infiniti", zone: "Tablier droit / plancher passager", side: "droit", access: "Pare-feu droit sous capot", tool: "Lampe", note: "Plaque tablier.", x: .66, y: .22 }
  ];
  var VIN_GENERIC = { brand: "*", zone: "Tablier droit (pare-feu) ou plancher passager AV", side: "droit", access: "Capot ouvert : longeron / pare-feu droit ; à défaut sous le tapis de pied passager", tool: "Lampe + brosse + miroir", note: "Emplacement générique : confirmer sur la revue technique du modèle avant gravage ou expertise.", x: .65, y: .24 };

  var CONSIGN = [
    { brand: "renault", zone: "Sectionneur HT sous banquette AR / connecteur de service orange", access: "Déposer l'assise de banquette AR : levier de sectionnement orange + connecteur de maintenance", wait: 5, epi: "Gants isolants classe 0 + écran facial", x: .50, y: .74 },
    { brand: "dacia", zone: "Sectionneur HT sous banquette AR", access: "Assise de banchette AR déposée, levier orange près du pack", wait: 5, epi: "Gants classe 0 + écran", x: .50, y: .74 },
    { brand: "peugeot", zone: "Service plug plancher AR / coupe-circuit sous banquette", access: "Trappe plancher AR ou assise de banquette : connecteur orange de consignation", wait: 5, epi: "Gants classe 0 + écran facial", x: .50, y: .74 },
    { brand: "citroen", zone: "Service plug plancher AR", access: "Trappe plancher AR sous tapis, connecteur orange", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "ds", zone: "Service plug plancher AR", access: "Trappe plancher AR, connecteur orange", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "opel", zone: "Service plug sous banquette AR", access: "Assise de banquette déposée, connecteur orange près du pack", wait: 5, epi: "Gants classe 0 + écran", x: .50, y: .74 },
    { brand: "volkswagen", zone: "Connecteur de service HV sous banquette AR (MEB)", access: "Assise de banquette AR déposée : fiche orange de maintenance + sectionneur", wait: 5, epi: "Gants classe 0 + écran facial", x: .50, y: .74 },
    { brand: "audi", zone: "Sectionneur HT / service plug AR", access: "Sous banquette AR ou trappe plancher, connecteur orange", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "skoda", zone: "Connecteur de service HV sous banquette AR", access: "Assise de banquette déposée, fiche orange", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "seat", zone: "Service plug AR", access: "Sous banquette AR", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "cupra", zone: "Service plug AR", access: "Sous banquette AR", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "porsche", zone: "Sectionneur HT dans le frunk / service plug AR", access: "Coffre AV : coupe-circuit orange ; ou sous banquette AR", wait: 10, epi: "Gants classe 0 + écran facial", x: .50, y: .16 },
    { brand: "bmw", zone: "Sectionneur de batterie HT sous banquette AR", access: "Assise de banquette déposée : poignée de sectionnement orange", wait: 5, epi: "Gants classe 0 + écran", x: .50, y: .74 },
    { brand: "mini", zone: "Sectionneur HT sous banquette / plancher", access: "Assise de banquette ou trappe plancher, connecteur orange", wait: 5, epi: "Gants classe 0", x: .50, y: .72 },
    { brand: "mercedes", zone: "Sectionneur HT sous banquette AR / service plug", access: "Assise de banquette déposée, levier orange près du pack", wait: 5, epi: "Gants classe 0 + écran facial", x: .50, y: .74 },
    { brand: "ford", zone: "Coupe-circuit HT sous frunk + boucle de secours", access: "Coffre AV : sectionneur orange ; boucle de découpe secours repérée", wait: 5, epi: "Gants classe 0", x: .50, y: .16 },
    { brand: "tesla", zone: "Coupe-circuit HT sous frunk + boucle premier secours", access: "Coffre AV : retirer le panneau, sectionneur rouge/orange ; boucle de découpe sous seuil", wait: 10, epi: "Gants classe 0 + écran facial", x: .50, y: .15 },
    { brand: "hyundai", zone: "Service plug plancher AR / sectionneur pack (E-GMP)", access: "Trappe plancher AR sous tapis : fiche orange de maintenance", wait: 5, epi: "Gants classe 0 + écran", x: .50, y: .76 },
    { brand: "kia", zone: "Service plug plancher AR (E-GMP)", access: "Trappe plancher AR, fiche orange", wait: 5, epi: "Gants classe 0", x: .50, y: .76 },
    { brand: "genesis", zone: "Service plug plancher AR", access: "Trappe plancher AR, fiche orange", wait: 5, epi: "Gants classe 0", x: .50, y: .76 },
    { brand: "nissan", zone: "Service plug sous banquette AR / connecteur orange pack", access: "Assise de banquette déposée, fiche de service orange", wait: 5, epi: "Gants classe 0 + écran", x: .50, y: .74 },
    { brand: "toyota", zone: "Service plug sous banquette AR / sectionneur pack", access: "Assise de banquette ou trappe plancher, connecteur orange", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "lexus", zone: "Service plug sous banquette AR", access: "Assise de banquette déposée", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "honda", zone: "Sectionneur HT sous banquette / plancher", access: "Assise de banquette ou trappe plancher, levier orange", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "mazda", zone: "Service plug sous banquette AR", access: "Assise de banquette déposée", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "subaru", zone: "Service plug sous banquette AR", access: "Assise de banquette déposée", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "volvo", zone: "Sectionneur HT sous banquette AR / plancher", access: "Assise de banquette déposée, poignée orange", wait: 5, epi: "Gants classe 0 + écran", x: .50, y: .74 },
    { brand: "polestar", zone: "Sectionneur HT sous banquette AR", access: "Assise de banquette déposée", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "byd", zone: "MSD (manual service disconnect) sous banquette AR", access: "Assise de banquette déposée : poignée MSD orange à extraire", wait: 10, epi: "Gants classe 0 + écran facial", x: .50, y: .74 },
    { brand: "mg", zone: "MSD sous banquette AR / plancher", access: "Assise de banquette ou trappe plancher, poignée orange", wait: 10, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "xiaomi", zone: "MSD / service plug plancher AR", access: "Trappe plancher AR, fiche orange", wait: 10, epi: "Gants classe 0 + écran", x: .50, y: .76 },
    { brand: "nio", zone: "Sectionneur HT pack (swap) / service plug", access: "Trappe plancher AR ou baie de pack, connecteur orange", wait: 10, epi: "Gants classe 0", x: .50, y: .76 },
    { brand: "xpeng", zone: "Service plug plancher AR", access: "Trappe plancher AR", wait: 10, epi: "Gants classe 0", x: .50, y: .76 },
    { brand: "zeekr", zone: "Sectionneur HT sous banquette AR", access: "Assise de banquette déposée", wait: 10, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "leapmotor", zone: "Service plug plancher AR", access: "Trappe plancher AR", wait: 10, epi: "Gants classe 0", x: .50, y: .76 },
    { brand: "lynk-co", zone: "Sectionneur HT sous banquette AR", access: "Assise de banquette déposée", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "smart", zone: "Service plug plancher AR", access: "Trappe plancher AR", wait: 5, epi: "Gants classe 0", x: .50, y: .74 },
    { brand: "rivian", zone: "Sectionneur HT sous plancher AR / boucle secours", access: "Trappe plancher AR, levier orange ; boucle de découpe repérée", wait: 10, epi: "Gants classe 0 + écran", x: .50, y: .78 },
    { brand: "lucid", zone: "Sectionneur HT sous frunk / plancher AR", access: "Coffre AV ou trappe plancher AR, connecteur orange", wait: 10, epi: "Gants classe 0 + écran", x: .50, y: .18 },
    { brand: "aiways", zone: "Service plug plancher AR", access: "Trappe plancher AR", wait: 10, epi: "Gants classe 0", x: .50, y: .76 },
    { brand: "seres", zone: "Service plug plancher AR", access: "Trappe plancher AR", wait: 10, epi: "Gants classe 0", x: .50, y: .76 }
  ];
  var CONSIGN_GENERIC = { brand: "*", zone: "Sectionneur / service plug orange près du pack HT (sous banquette AR ou plancher)", access: "Repérer le connecteur orange de maintenance ; à défaut couper la batterie 12 V et attendre", wait: 10, epi: "Gants isolants classe 0 + écran facial", x: .50, y: .74 };

  var CONSIGN_PROC = [
    "Couper le contact, retirer la clé / éloigner le téléphone-clé, caler le véhicule.",
    "Débrancher la batterie 12 V (borne négative) pour verrouiller les contacteurs HT.",
    "Attendre le temps de décharge des condensateurs avant toute mesure (voir valeur ci-dessous).",
    "Localiser le sectionneur / service plug au croquis, déposer la trappe ou l'assise.",
    "Enfiler les EPI : gants isolants classe 0 vérifiés, écran facial, chaussures isolantes.",
    "Ouvrir ou extraire le sectionneur HT, puis verrouiller et condamner (cadenas + étiquette).",
    "Vérifier l'absence de tension (VAT) aux bornes du pack avec un multimètre CAT III/IV 1000 V.",
    "Consigner : poser l'panneau « condamné », journaliser l'heure de VAT et l'opérateur."
  ];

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

  function pick(list, e, generic) {
    var byBrand = list.filter(function (s) { return s.brand === e.brand; });
    if (!byBrand.length) return generic;
    var byModel = byBrand.filter(function (s) { return s.model && s.model.test && s.model.test(e.modelName); });
    return byModel.length ? byModel[0] : byBrand[0];
  }

  function resolve(e) {
    if (!e) return null;
    var vin = pick(VIN_SPOTS, e, VIN_GENERIC);
    var consign = (e.ev || e.hev || e.fuel === "PHEV") ? pick(CONSIGN, e, CONSIGN_GENERIC) : null;
    return { engine: e, vin: vin, consign: consign };
  }

  /* ── Croquis SVG vue de dessus + zoom sur la zone ── */
  function svgTop(spot, color, tag) {
    var cx = 22 + spot.x * 76, cy = 8 + spot.y * 194;
    var s = [];
    s.push('<svg viewBox="0 0 120 210" width="150" height="262" role="img" aria-label="croquis emplacement ' + esc(tag) + '" style="background:#06202e;border:1px solid var(--line);border-radius:12px">');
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
    s.push('<path d="M' + (spot.x > .5 ? 116 : 4) + ' ' + cy + ' L' + (cx + (spot.x > .5 ? 12 : -12)) + ' ' + cy + '" stroke="' + color + '" stroke-width="1" stroke-dasharray="3 2" marker-end="url(#arr)"/>');
    s.push('<defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="' + color + '"/></marker></defs>');
    s.push('</svg>');
    return s.join("");
  }
  function svgZoom(spot, color, tag) {
    var s = [];
    s.push('<svg viewBox="0 0 140 90" width="200" height="128" role="img" aria-label="zoom zone ' + esc(tag) + '" style="background:#06202e;border:1px solid var(--line);border-radius:12px">');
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
    var r = resolve(e);
    var wrap = document.createElement("div");
    wrap.innerHTML = block(r);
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
    VIN_SPOTS: VIN_SPOTS, CONSIGN: CONSIGN, PROC: CONSIGN_PROC,
    resolve: resolve, for: resolve, sketch: svgTop, block: block, text: text,
    attach: attach, mount: mount,
    stats: function () { return { vin: VIN_SPOTS.length, consign: CONSIGN.length }; }
  };
})();
