"use strict";
/* ══════════════════════════════════════════════════════════════════════
   COMPLÉMENT DU DICTIONNAIRE DTC
   Ajoute, sans jamais écraser une entrée existante, tous les codes
   constructeur, châssis et carrosserie référencés par les pannes,
   rappels, TSB et bulletins du catalogue 2006-2027, afin que chaque
   référence d'une fiche documentée se résolve dans le dictionnaire.
   Chargé avant tech.js et engine.js : l'index de corrélation et la
   résolution DTC → fiches voient le dictionnaire complet.
   ══════════════════════════════════════════════════════════════════════ */
var DtcPlus = (function () {
  var added = 0, kept = 0;

  function D(code, label, causes, check) {
    if (DATA.DTC[code]) { kept++; return; }
    DATA.DTC[code] = { label: label, causes: causes, check: check };
    added++;
  }

  /* ── transmission / mécatronique ── */
  D("P17BF", "Boîte double embrayage — pression hydraulique d'accumulateur hors plage",
    "Huile de mécatronique dégradée ou minérale, pompe hydraulique fatiguée, accumulateur fissuré, électrovanne de pression grippée, fuite interne du bloc hydraulique.",
    "Relever pression d'accumulateur réelle vs consigne au ralenti moteur tournant puis en charge ; contrôler la référence d'huile et la campagne de passage minérale → synthétique ; vidanger, adapter les embrayages, puis remplacer la mécatronique si la pression s'effondre encore.");
  D("P189C", "Boîte double embrayage — pression hydraulique insuffisante, limitation de couple",
    "Niveau d'huile bas, pompe hydraulique usée, accumulateur déchargé, colmatage du filtre de mécatronique, connecteur d'électrovanne oxydé.",
    "Lire le journal TCU : pression, température d'huile et nombre de cycles de pompe ; contrôler le niveau à température, vidanger avec l'huile homologuée puis retester avant toute dépose de mécatronique.");
  D("P1750", "Mécatronique de boîte — défaut interne de commande hydraulique",
    "Bloc hydraulique fissuré, électrovanne hors tolérance, calculateur TCU dégradé, alimentation ou masse du TCU instable.",
    "Contrôler alimentation et masse du TCU, lire les valeurs d'adaptation d'embrayage et les courses de fourchette ; remplacer la mécatronique puis reprogrammer et adapter.");
  D("P0810", "Embrayage — contrôle de position, apprentissage du point de contact invalide",
    "Embrayage usé, fourchette ou butée grippée, actionneur hors course, adaptation non réalisée après intervention, huile de boîte dégradée.",
    "Lire les courses d'actionneur et les points de contact appris ; réaliser la procédure d'adaptation au diag, contrôler le jeu et le broutage en côte à chaud, remplacer embrayage et actionneurs si hors tolérance.");
  D("P0700", "Boîte de vitesses — demande d'allumage du témoin par le calculateur de transmission",
    "Code informationnel : un défaut précis est mémorisé dans le TCU (hydraulique, capteur de régime, embrayage, température).",
    "Interroger le TCU et non seulement le moteur : relever les codes spécifiques, les conditions d'apparition et le journal de température, puis traiter le défaut source.");

  /* ── dépollution / FAP / additif ── */
  D("P1445", "FAP à additif — niveau de réservoir d'additif insuffisant ou dosage invalide",
    "Réservoir d'additif Eolys épuisé, pompe de dosage grippée, capteur de niveau défaillant, compteur d'additif non réinitialisé après recharge.",
    "Lire la charge d'additif et le compteur au calculateur ; contrôler le niveau réel du réservoir et le dosage à la pompe ; recharger, réinitialiser le compteur puis forcer une régénération surveillée.");
  D("P2463", "Filtre à particules — accumulation de suie supérieure au seuil",
    "Trajets courts répétés, régénérations interrompues, injecteurs défaillants, thermostat ouvert, capteur de pression différentielle encrassé, cendres accumulées.",
    "Distinguer suie et cendres au diag, mesurer le ΔP au ralenti puis 2500 tr/min, tenter une régénération surveillée avec suivi des températures ; peser le filtre si les cendres dépassent le seuil.");
  D("P2002", "Filtre à particules — rendement de filtration inférieur au seuil",
    "Filtre fissuré ou fondu, régénérations excessives, dépose du filtre, capteur ΔP ou de température hors plage, fuite amont.",
    "Contrôler le ΔP et la cohérence des températures amont/aval ; endoscoper le filtre, rechercher une fissure ou une fonte, remplacer puis réinitialiser les compteurs de suie et de cendres.");
  D("P2015", "Volet d'admission — signal de position hors plage ou performance insuffisante",
    "Volet encrassé ou grippé, moteur de volet fatigué, piste du capteur de position usée, tringlerie cassée, admission calaminée.",
    "Commander le volet par paliers au diag et comparer position réelle et consigne ; contrôler la tringlerie et l'encrassement, nettoyer ou remplacer le volet puis réinitialiser les adaptations.");
  D("P0401", "Recirculation des gaz d'échappement — débit insuffisant détecté",
    "Vanne EGR encrassée ou grippée fermée, refroidisseur colmaté, conduits obstrués par la calamine, capteur de débit ou de pression dégradé.",
    "Commander l'EGR par paliers et lire le débit réel vs consigne ; déposer et inspecter vanne, refroidisseur et conduits, nettoyer ou remplacer puis réinitialiser les adaptations.");
  D("P0402", "Recirculation des gaz d'échappement — débit excessif détecté",
    "Vanne EGR bloquée ouverte, ressort de rappel cassé, commande électrique en court-circuit, capteur de débit d'air dérivant.",
    "Lire le débit EGR au ralenti puis en charge ; contrôler la fermeture complète vanne coupée, tester l'étanchéité et la commande, remplacer la vanne puis réadapter.");

  /* ── alimentation / injection ── */
  D("P0087", "Rampe d'injection — pression carburant trop basse",
    "Filtre colmaté, pompe basse pression fatiguée, pompe haute pression usée, régulateur ou limiteur de pression fuyard, retours d'injecteurs excessifs, prise d'air.",
    "Comparer consigne et réel au démarrage, au ralenti et en charge ; tester les débits de retour aux éprouvettes, contrôler le débit basse pression et l'état du filtre avant de remplacer la pompe HP.");
  D("P0201", "Injecteur cylindre 1 — circuit de commande ouvert ou hors plage",
    "Connecteur d'injecteur oxydé, faisceau coupé ou en court-circuit, bobinage d'injecteur dégradé, étage de puissance du calculateur défaillant.",
    "Mesurer la résistance et l'isolement de la ligne, contrôler l'alimentation et la commande au connecteur, permuter l'injecteur avec un cylindre sain pour localiser le défaut.");
  D("P0172", "Mélange air/carburant trop riche, banc 1",
    "Injecteur fuyard, pression rail excessive, débitmètre dérivant, filtre à air colmaté, sonde lambda paresseuse, dilution d'huile par le carburant.",
    "Lire les corrections de carburant court et long terme, contrôler la pression rail et les retours d'injecteurs, vérifier le débitmètre et l'état de l'huile, nettoyer ou remplacer selon le constat.");
  D("P0299", "Suralimentation — pression inférieure à la consigne",
    "Fuite d'admission ou d'échangeur, durite fendue, géométrie variable grippée, actionneur de wastegate hors course, turbo usé, catalyseur/FAP colmaté.",
    "Comparer suralimentation consigne/réel en charge franche, tester l'étanchéité au fumigène, commander l'actionneur et observer la course, contrôler le jeu du turbo et la contre-pression aval.");
  D("P0234", "Suralimentation — pression supérieure à la consigne",
    "Wastegate bloquée fermée, géométrie variable grippée, actionneur ou électrovanne de commande défaillante, capteur de pression dérivant, reprogrammation inadaptée.",
    "Lire la pression réelle en charge et la position d'actionneur, commander la wastegate par paliers, contrôler la liberté de la tringlerie et la cohérence du capteur.");

  /* ── mécanique / lubrification / thermique ── */
  D("P0521", "Pression d'huile moteur — plage ou performance hors limite",
    "Niveau insuffisant ou huile diluée, crépine colmatée, pompe à huile usée, coussinets de bielle usés, capteur de pression dérivant, soupape de décharge bloquée.",
    "Mesurer au manomètre mécanique en lieu et place du capteur, ralenti à chaud puis 2000 tr/min, comparer aux minima constructeur ; analyser l'huile et le filtre pour la limaille avant tout démontage.");
  D("P0217", "Moteur — température excessive, surchauffe détectée",
    "Fuite ou niveau de LDR bas, thermostat bloqué fermé, ventilateur inopérant, pompe à eau usée, joint de culasse défaillant, air dans le circuit.",
    "Mettre le circuit sous pression, suivre la montée en température au thermomètre IR, contrôler thermostat, ventilateur et débit de pompe ; rechercher des gaz de combustion dans le vase d'expansion.");
  D("P0128", "Liquide de refroidissement — température inférieure au seuil de régulation",
    "Thermostat bloqué ouvert, sonde de température dérivante, ventilateur en fonctionnement permanent, trajet trop court pour atteindre la température.",
    "Chronométrer la montée à 80 °C et suivre thermostat, radiateur et durites au thermomètre IR ; remplacer le thermostat si la montée est anormalement lente, contrôler la sonde.");
  D("P0011", "Arbre à cames admission — calage trop avancé, banc 1",
    "Tendeur de chaîne fatigué, chaîne allongée, déphaseur grippé, électrovanne de déphaseur encrassée, pression d'huile insuffisante, huile hors norme.",
    "Lire la corrélation vilebrequin/arbre à cames à chaud puis 2500 tr/min, contrôler l'allongement au gabarit et la propreté du déphaseur, mesurer la pression d'huile avant remplacement.");
  D("P0016", "Corrélation vilebrequin / arbre à cames admission, banc 1 capteur A",
    "Chaîne allongée ou courroie décalée, tendeur ou guides usés, déphaseur grippé, capteur de position dégradé, calage incorrect après intervention.",
    "Comparer avance réelle et consigne au ralenti puis 2500 tr/min, contrôler l'allongement au gabarit et le calage au PMH, vérifier pression d'huile et propreté du déphaseur.");
  D("P0017", "Corrélation vilebrequin / arbre à cames échappement, banc 1 capteur B",
    "Chaîne allongée côté échappement, tendeur usé, déphaseur échappement grippé, capteur hors plage, décalage de calage.",
    "Lire la corrélation échappement à chaud et en régime, contrôler le gabarit d'allongement et le calage, vérifier l'alimentation du capteur et la pression d'huile.");
  D("P0340", "Capteur de position d'arbre à cames — circuit, banc 1",
    "Capteur dégradé, entrefer incorrect, couronne ou cible endommagée, faisceau coupé ou en court-circuit, alimentation absente.",
    "Contrôler alimentation, masse et signal au connecteur, mesurer l'entrefer et inspecter la cible ; comparer le signal à l'oscilloscope avec le vilebrequin.");
  D("P0300", "Ratés d'allumage aléatoires ou multiples détectés",
    "Bougies ou bobines fatiguées, injecteurs encrassés, compression basse, prise d'air, pression carburant insuffisante, calage décalé, calamine admission.",
    "Lire les compteurs de ratés par cylindre à chaud et en charge, permuter bobine puis bougie, tester compression et étanchéité, contrôler pression rail et prises d'air.");
  D("P0301", "Ratés d'allumage détectés, cylindre 1",
    "Bougie ou bobine du cylindre 1, injecteur encrassé ou fuyard, compression basse sur ce cylindre, soupape encrassée ou matée.",
    "Permuter bobine et bougie avec un cylindre sain puis relire les compteurs ; tester compression et étanchéité, contrôler l'injecteur et l'état de la soupape.");
  D("P0302", "Ratés d'allumage détectés, cylindre 2",
    "Bougie ou bobine du cylindre 2, injecteur défaillant, compression basse, fuite d'admission localisée sur ce conduit.",
    "Permuter bobine et bougie, relire les compteurs, tester compression et étanchéité, contrôler l'injecteur et rechercher une prise d'air sur le conduit du cylindre 2.");
  D("P0420", "Catalyseur — rendement inférieur au seuil, banc 1",
    "Catalyseur vieilli ou empoisonné par l'huile ou le carburant, sonde lambda aval paresseuse, fuite d'échappement amont, ratés prolongés, consommation d'huile.",
    "Comparer les signaux des sondes amont et aval à chaud, rechercher une fuite amont, contrôler la consommation d'huile et les ratés ; remplacer le catalyseur après traitement de la cause.");

  /* ── pédale / accélérateur / alimentation électrique ── */
  D("P2120", "Capteur de position de pédale d'accélérateur D — circuit hors plage",
    "Piste du capteur usée, connecteur oxydé, faisceau coupé, alimentation 5 V absente, pédale mécanique grippée ou tapis interférant.",
    "Lire les deux pistes de pédale et leur cohérence, contrôler l'alimentation 5 V et la masse, vérifier la course mécanique tapis déposé, remplacer la pédale si les pistes divergent.");
  D("P2138", "Corrélation des capteurs de pédale d'accélérateur D / E invalide",
    "Une des deux pistes dérive, connecteur intermittent, masse commune dégradée, infiltration d'eau dans le connecteur de pédale.",
    "Comparer les deux pistes en balayage lent au diag, contrôler la masse commune et l'étanchéité du connecteur, remplacer le bloc pédale puis réapprendre le ralenti.");
  D("P0562", "Tension du système électrique trop basse",
    "Batterie 12 V fatiguée, alternateur ou DC-DC défaillant, consommation de repos excessive, cosse oxydée, masse moteur dégradée.",
    "Mesurer la tension au repos après nuit puis moteur tournant, contrôler l'ondulation et la chute de tension sous charge, mesurer le courant de repos après endormissement complet.");

  /* ── châssis : ABS, frein de parking, direction ── */
  D("C1102", "Module ABS — alimentation de pompe ou défaut interne",
    "Relais de pompe collé ou fondu, fusible dégradé, connecteur oxydé, moteur de pompe grippé, traces de chauffe sur le module.",
    "Inspecter connecteur et fusible pour traces de chauffe, commander la pompe au diag et écouter l'activation, mesurer alimentation et masse ; traiter la campagne constructeur si le VIN est éligible.");
  D("C1260", "Capteur d'angle de volant — signal absent ou incohérent",
    "Capteur non calibré après intervention, nappe ou contacteur tournant dégradé, alimentation absente, géométrie modifiée sans recalibration.",
    "Lire l'angle volant au diag roues droites, contrôler l'alimentation et la nappe, recalibrer après contrôle de la géométrie et des silentblocs de berceau.");
  D("C1000", "Frein de parking électrique — défaut du calculateur de commande",
    "Calculateur dégradé, alimentation ou masse instable, actionneur en court-circuit, calibration de course perdue.",
    "Lire les codes du calculateur FSE, contrôler alimentation et masse, mesurer la résistance des actionneurs, recalibrer la course au diag puis remplacer selon le constat.");
  D("C1145", "Frein de parking électrique — course d'actionneur hors plage",
    "Câble grippé ou détendu, actionneur fatigué, mécanisme d'étrier grippé, calibration non réalisée, infiltration d'eau.",
    "Observer la course des câbles et la mobilité des étriers, contrôler l'étanchéité des actionneurs, recalibrer au diag et remplacer l'actionneur si la course reste hors tolérance.");
  D("C1512", "Direction assistée électrique — capteur de couple hors plage",
    "Capteur de couple dégradé, nappe du contacteur tournant usée, alimentation instable, colonne grippée, calibration d'angle perdue.",
    "Lire le couple et le courant d'assistance en braquant à froid puis à chaud, contrôler alimentation et masse, recalibrer l'angle après contrôle de la géométrie.");
  D("C1513", "Direction assistée électrique — moteur ou étage de puissance défaillant",
    "Moteur d'assistance fatigué, calculateur en surchauffe, alimentation insuffisante, crémaillère grippée, campagne constructeur non appliquée.",
    "Mesurer le courant d'assistance et la tension sous braquage, contrôler la liberté de la crémaillère et l'éligibilité du VIN à la campagne colonne, remplacer puis recalibrer.");

  /* ── carrosserie : airbag et sécurité ── */
  D("B1000", "Calculateur d'airbag — défaut interne ou configuration invalide",
    "Calculateur dégradé après choc ou infiltration, configuration non programmée, alimentation instable, mémoire de défaut verrouillée.",
    "Consigner le système (batterie débranchée, attente 10 min), lire le code et sa localisation, contrôler alimentation et masse, reprogrammer ou remplacer le calculateur selon la procédure constructeur.");
  D("B1001", "Airbag conducteur — résistance du générateur hors plage",
    "Connecteur sous volant oxydé ou verrou ouvert, contacteur tournant dégradé, nappe pincée, générateur hors tolérance, campagne gonfleur non appliquée.",
    "Consigner, mesurer la ligne hors calculateur avec broches de court-circuit, contrôler le contacteur tournant et les verrous ; vérifier l'éligibilité du VIN à la campagne gonfleur avant toute repose.");

  /* ── hybride / électrique ── */
  D("P0A7F", "Batterie haute tension — dégradation de l'état de santé du pack",
    "Cellules déséquilibrées, vieillissement calendaire et cyclique, refroidissement de pack insuffisant, contacteurs ou précharge fatigués.",
    "Lire SOH, tension min/max et delta cellules à froid puis après charge rapide, contrôler le circuit de refroidissement et l'isolement au mégohmmètre, remplacer les modules hors seuil.");
  D("P0AA6", "Isolement du circuit haute tension — résistance insuffisante",
    "Humidité dans un connecteur HT, câble orange endommagé, compresseur de clim ou chauffage HT fuyard, pack interne en défaut.",
    "Consigner puis mesurer l'isolement pack→châssis et câble→châssis au mégohmmètre, isoler les consommateurs HT un à un, sécher ou remplacer le connecteur fautif.");
  D("P1B77", "Chargeur embarqué / ICCU — défaut de conversion ou de protection",
    "Convertisseur DC-DC défaillant, fusible HT de protection ouvert, étage de puissance dégradé, refroidissement insuffisant, campagne constructeur non appliquée.",
    "Contrôler la tension 12 V pendant une charge AC (doit remonter au-dessus de 13,5 V), lire le code et l'état du fusible HT, vérifier l'éligibilité du VIN à la campagne ICCU.");
  D("P0C73", "Refroidissement du pack haute tension — performance insuffisante",
    "Pompe électrique de refroidissement fatiguée, circuit colmaté, échangeur de pack encrassé, niveau de LDR bas, sonde de température dérivante.",
    "Commander la pompe au diag et mesurer le débit, contrôler le niveau et la purge du circuit pack, suivre la carte thermique des cellules en charge rapide.");

  return {
    added: function () { return added; },
    kept: function () { return kept; },
    apply: function () { return added; },
    stats: function () { return { added: added, kept: kept, total: Object.keys(DATA.DTC).length }; },
    check: function () {
      var miss = {};
      function scan(list) { (list || []).forEach(function (c) { if (!DATA.DTC[c]) miss[c] = 1; }); }
      Object.keys(DATA.MODES || {}).forEach(function (o) { DATA.MODES[o].forEach(function (m) { scan(m[2]); }); });
      (DATA.SEED || []).forEach(function (s) { scan(s.d); });
      return { missing: Object.keys(miss), total: Object.keys(DATA.DTC).length };
    }
  };
})();
