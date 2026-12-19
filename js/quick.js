"use strict";
/* ══════════════════════════════════════════════════════════════════════
   MÉTHODOLOGIE DE DIAGNOSTIC RAPIDE — CONFIRMER AVANT DE DÉMONTER
   Pour chaque organe, et pour chaque panne connue récurrente, une
   séquence courte de gestes terrain (écoute, mesure, comparaison,
   provocation) avec :
     · l'outil nécessaire et la durée réaliste,
     · le SIGNE qui confirme la panne,
     · le SIGNE qui l'infirme et oriente ailleurs,
     · une astuce pro et le piège classique à éviter.
   Dans le tiroir de fiche, chaque geste est pointable : confirmé /
   infirmé / à faire, et un verdict live conclut avant toute intervention.
   ══════════════════════════════════════════════════════════════════════ */
var Quick = (function () {

  var QUICK = {
    meca: { min: 25, tools: ["Stéthoscope", "Manomètre huile", "Compression-mètre", "Thermomètre IR"], steps: [
      { t: "Localiser le bruit au stéthoscope", how: "Moteur tournant, sonder culasse, carters et accessoires ; comparer gauche/droite.", confirm: "Bruit maximal sur un point précis, amplifié à charge", deny: "Bruit diffus identique partout" },
      { t: "Mesurer la pression d'huile à chaud", how: "Manomètre mécanique en lieu et place du capteur, ralenti puis 2500 tr/min.", confirm: "Pression sous la mini constructeur à chaud", deny: "Pression dans la plage nominale" },
      { t: "Test de compression cylindre par cylindre", how: "Moteur à température, bougies déposées, comparer les écarts puis refaire avec un filet d'huile.", confirm: "Écart > 15 % ou remontée franche à l'huile (segments)", deny: "Compressions homogènes" },
      { t: "Inspecter fumées et dépôts", how: "Accélérations franches devant un fond clair ; observer couleur et persistance.", confirm: "Bleue continue (huile) ou blanche sucrée (LDR)", deny: "Fumée noire brève de suie normale diesel" } ],
      tip: "Astuce pro : noter la pression d'huile froide ET chaude ; une chute > 30 % à chaud signe l'usure interne avant tout bruit.", trap: "Piège : un claquement qui disparaît à chaud est souvent un tendeur accessoire, pas le bas-moteur." },
    dist: { min: 20, tools: ["Stéthoscope", "Gabarit chaîne/courroie", "Valise diag", "Endoscope"], steps: [
      { t: "Écoute du premier démarrage à froid", how: "Capot ouvert, stéthoscope sur le carter de distribution ; chronométrer la durée du claquement.", confirm: "Claquement 2-5 s qui s'estompe (tendeur/chaîne) ou continu (galets)", deny: "Silence ou sifflement uniforme" },
      { t: "Lire la corrélation vilo/AAC à la valise", how: "Relever avance AAC réelle vs consigne au ralenti puis 2500 tr/min, moteur chaud.", confirm: "Écart > 3° CA ou dérive croissante", deny: "Écart < 1° CA stable" },
      { t: "Contrôle visuel par l'orifice de remplissage / endoscope", how: "Chercher débris de courroie, brillance des maillons, fuite du tendeur.", confirm: "Débris noirs, maillons marqués, tendeur en butée", deny: "Intérieur propre, tendeur à mi-course" },
      { t: "Vérifier l'historique de vidange", how: "Croiser kilométrage réel, intervalles pratiqués et norme d'huile utilisée.", confirm: "Intervalles allongés ou huile hors norme", deny: "Entretien strictement conforme" } ],
      tip: "Astuce pro : comparer le bruit au démarrage à froid entre deux matinées consécutives ; une aggravation rapide impose le remplacement immédiat.", trap: "Piège : un claquement seulement à chaud oriente vers la pression d'huile, pas vers la distribution." },
    inj: { min: 30, tools: ["Valise diag", "Éprouvettes de retour", "Manomètre rail", "Stéthoscope"], steps: [
      { t: "Comparer pression rail consigne/réel", how: "Relever les deux courbes au ralenti, en charge et en décélération.", confirm: "Réel s'effondre en charge ou ne monte pas au démarrage", deny: "Courbes superposées" },
      { t: "Test des débits de retour injecteurs", how: "Éprouvettes sur chaque retour, moteur tournant 60 s au ralenti.", confirm: "Un débit > 2× les autres (injecteur interne)", deny: "Débits homogènes" },
      { t: "Écouter chaque injecteur au stéthoscope", how: "Comparer le claquement de combustion cylindre par cylindre.", confirm: "Injecteur muet ou double claquement", deny: "Claquements réguliers identiques" },
      { t: "Contrôler le filtre et la basse pression", how: "Déposer le filtre, chercher particules métalliques ou eau ; mesurer le débit pompe basse.", confirm: "Filtre colmaté, eau ou limaille", deny: "Filtre propre, débit nominal" } ],
      tip: "Astuce pro : un défaut qui disparaît filtre débranché neuf confirme une pollution du circuit, pas une pompe usée.", trap: "Piège : remplacer la pompe HP sans tester les retours fait revenir la panne en 500 km." },
    allu: { min: 15, tools: ["Valise diag", "Multimètre", "Testeur d'étincelle", "Kit permutation"], steps: [
      { t: "Identifier le ou les cylindres en raté", how: "Lire les compteurs de ratés par cylindre à chaud et en charge.", confirm: "Compteur concentré sur un cylindre", deny: "Ratés aléatoires multi-cylindres" },
      { t: "Permuter bobine puis bougie avec un cylindre sain", how: "Effacer les compteurs, reproduire la charge, relire.", confirm: "Le raté suit la pièce permutée", deny: "Le raté reste sur le même cylindre" },
      { t: "Mesurer primaire bobine et alimentation", how: "Résistance primaire vs spécification, 12 V au connecteur contact mis.", confirm: "Circuit ouvert ou alimentation absente", deny: "Valeurs nominales" },
      { t: "Inspecter l'état de la bougie déposée", how: "Lire la couleur de l'électrode et l'écartement.", confirm: "Électrode fondue, huile ou calamine localisée", deny: "Bougie saine et sèche" } ],
      tip: "Astuce pro : toujours permuter AVANT de commander une pièce : c'est le test le moins cher et le plus décisif.", trap: "Piège : des ratés sous pluie signent une fuite d'allumage, pas une bobine fatiguée." },
    turbo: { min: 25, tools: ["Valise diag", "Fumigène", "Manomètre suralimentation", "Lampe"], steps: [
      { t: "Comparer suralimentation consigne/réel", how: "Montée en charge franche 1500-3500 tr/min, relever l'écart et le temps de réponse.", confirm: "Réel plafonne ou répond lentement", deny: "Courbes superposées" },
      { t: "Test d'étanchéité au fumigène", how: "Circuit admission pressé, chercher fuites durites, échangeur, colliers.", confirm: "Fumée visible ou sifflement localisé", deny: "Circuit étanche" },
      { t: "Contrôler le jeu et l'état de la roue", how: "Moteur arrêté, jeu axial/radial au doigt, inspection des aubes.", confirm: "Jeu franc, aubes touchées, huile dans l'admission", deny: "Jeu minimal, aubes propres" },
      { t: "Tester l'actionneur / géométrie variable", how: "Commander l'actionneur à la valise, observer la course et le retour.", confirm: "Course incomplète ou point dur", deny: "Course complète et souple" } ],
      tip: "Astuce pro : une perte de puissance qui revient après nettoyage de la vanne EGR n'était pas un turbo.", trap: "Piège : un sifflement aigu nouveau = fuite avant turbo, pas turbo mort." },
    depol: { min: 30, tools: ["Valise diag", "Réfractomètre urée", "Manomètre ΔP", "Thermomètre IR"], steps: [
      { t: "Lire charge suie/cendres et ΔP FAP", how: "Relever la charge calculée, la différence de pression au ralenti et à 2500 tr/min.", confirm: "ΔP anormal ou charge > seuil de régénération", deny: "ΔP et charge nominaux" },
      { t: "Forcer une régénération et suivre les températures", how: "Lancer la régénération à la valise, contrôler montée amont/aval et durée.", confirm: "Températures qui ne montent pas ou régén interrompue", deny: "Cycle complet avec décrue de charge" },
      { t: "Contrôler l'EGR consigne/réel", how: "Commander l'ouverture par paliers, mesurer le débit et la réponse.", confirm: "Vanne grippée ou débit nul", deny: "Suivi correct de la consigne" },
      { t: "Analyser l'urée et le dosage SCR", how: "Réfractomètre sur le réservoir, test de dosage injecteur, lecture NOx amont/aval.", confirm: "Concentration hors spec ou cristaux à l'injecteur", deny: "Urée conforme et dosage correct" } ],
      tip: "Astuce pro : trois régénérations rapprochées = chercher la cause amont (injecteurs, thermostat), pas remplacer le FAP.", trap: "Piège : un FAP rempli de cendres ne se régénère jamais : seul le nettoyage/retrait le règle." },
    bva: { min: 35, tools: ["Valise diag", "Thermomètre huile boîte", "Manomètres hydrauliques", "Rampe de soulèvement"], steps: [
      { t: "Reproduire le symptôme à température cible", how: "Rouler jusqu'à 60-80 °C d'huile puis enchaîner démarrages/arrêts et montées en rapports.", confirm: "À-coups ou patinage reproductibles à chaud", deny: "Symptôme absent à température nominale" },
      { t: "Lire défauts TCU et pressions accumulateur", how: "Relever les valeurs hydrauliques réelles vs consignes au ralenti et en charge.", confirm: "Pression d'accumulateur effondrée ou pompe bruyante", deny: "Pressions stables dans la plage" },
      { t: "Contrôler niveau, couleur et odeur de l'huile", how: "Jauge ou trop-plein à température ; chercher vernis, odeur de brûlé, particules.", confirm: "Huile brune/brûlée ou particules métalliques", deny: "Huile rouge claire sans dépôt" },
      { t: "Tester convertisseur et électrovannes", how: "Mesurer le glissement en maintien de couple, commander les électrovannes une à une.", confirm: "Glissement anormal ou électrovanne muette", deny: "Glissement et commandes nominaux" } ],
      tip: "Astuce pro : vidanger et adapter AVANT de conclure à une mécatronique : 30 % des à-coups disparaissent.", trap: "Piège : un à-coup à froid seulement est souvent un support moteur, pas la boîte." },
    vibr: { min: 20, tools: ["Rampe de soulèvement", "Barre à jeu", "Équilibreuse", "Stéthoscope"], steps: [
      { t: "Situer la vibration en fonction du régime ou de la vitesse", how: "Monter progressivement : liée au régime moteur = amont ; liée à la vitesse route = aval.", confirm: "Bascule nette à un seuil de vitesse (roues/cardans)", deny: "Vibration constante quel que soit le seuil" },
      { t: "Contrôler supports moteur/boîte", how: "Moteur au couple en D freiné, observer la bascule ; inspecter fissures et affaissement.", confirm: "Support affaissé ou fissuré, bascule excessive", deny: "Supports sains et hauteur correcte" },
      { t: "Inspecter cardans et soufflets", how: "Braquer à fond sur place et en roulant lentement, chercher claquements et graisse projetée.", confirm: "Claquement en braquant ou soufflet percé", deny: "Silence et soufflets étanches" },
      { t: "Vérifier équilibrage et voilage", how: "Contrôler masses collées, voilage disque/roue après passage au banc si possible.", confirm: "Masse manquante ou voilage mesurable", deny: "Roues équilibrées et voiles nuls" } ],
      tip: "Astuce pro : filmer la vibration avec un compte-tours visible permet de trancher régime/vitesse sans essai prolongé.", trap: "Piège : une vibration qui disparaît en décélérant signe un cardans, pas un équilibrage." },
    frein: { min: 25, tools: ["Pédalomètre / feeling", "Micromètre disque", "Testeur de liquide", "Rampe"], steps: [
      { t: "Qualifier la pédale", how: "Moteur tournant : pédale dure = assistance ; pédale spongieuse = air/liquide ; pédale qui descend = fuite interne.", confirm: "Pédale dure avec distance allongée (servo/dépression)", deny: "Pédale normale et distance conforme" },
      { t: "Tester l'assistance répétitivement", how: "Pomper 5 fois moteur arrêté puis démarrer : la pédale doit s'abaisser nettement.", confirm: "Aucun abaissement au démarrage (assistance HS)", deny: "Abaissement franc et immédiat" },
      { t: "Mesurer épaisseurs et voilage", how: "Micromètre sur 4 points par disque, comparaison aux mini gravés ; contrôle voilage au comparateur.", confirm: "Épaisseur sous mini ou voilage > spec", deny: "Épaisseurs et voiles conformes" },
      { t: "Contrôler liquide et témoins", how: "Teneur en eau au testeur, niveau, recherche de suintements aux étriers et au maître-cylindre.", confirm: "Eau > 3 % ou suintement actif", deny: "Liquide sec et circuit étanche" } ],
      tip: "Astuce pro : sur servo électrique, lire le courant du moteur d'assistance à la valise : un courant saturé signe la panne avant le démontage.", trap: "Piège : une vibration au freinage à haute vitesse seulement peut venir d'un déséquilibre roue, pas du disque." },
    abs: { min: 20, tools: ["Valise diag", "Multimètre", "Broche de couronne", "Testeur pression"], steps: [
      { t: "Lire les vitesses de roue en roulant lent", how: "Comparer les 4 canaux à 20 km/h en ligne droite.", confirm: "Un canal décroche ou saute", deny: "4 canaux cohérents" },
      { t: "Inspecter capteur, entrefer et couronne", how: "Déposer le capteur, chercher limaille, contrôler la denture de la couronne et le jeu.", confirm: "Limaille collée ou dent cassée", deny: "Capteur propre et couronne intacte" },
      { t: "Mesurer continuité et isolement du faisceau", how: "Résistance de la ligne capteur, isolement à la masse, tension d'alimentation.", confirm: "Coupure ou court-circuit intermittent", deny: "Ligne saine" },
      { t: "Commander la pompe et les électrovannes", how: "Activation au banc diag, écouter la pompe et sentir la modulation en essai.", confirm: "Pompe muette ou relais collé", deny: "Activation nette et modulée" } ],
      tip: "Astuce pro : un défaut qui apparaît seulement sous pluie = faisceau ou connecteur, rarement le capteur.", trap: "Piège : remplacer le capteur sans nettoyer la couronne fait revenir le défaut en 100 km." },
    airbag: { min: 20, tools: ["Valise diag", "Multimètre haute impédance", "Kit sécurité pyrotechnie", "Broches de court-circuit"], steps: [
      { t: "Consigner avant toute mesure", how: "Batterie 12 V débranchée, attendre 10 min, outillage isolé.", confirm: "Procédure respectée (sécurité)", deny: "—" },
      { t: "Lire le code et sa localisation", how: "Identifier le squib/nappe concerné et la résistance mesurée par le calculateur.", confirm: "Résistance hors plage sur une ligne précise", deny: "Aucun code actif, défaut mémorisé ancien" },
      { t: "Contrôler connecteurs sous siège et volant", how: "Chercher oxydation, broches reculées, verrous non clipsés.", confirm: "Oxydation ou verrou ouvert", deny: "Connectique saine et verrouillée" },
      { t: "Mesurer la ligne hors calculateur", how: "Résistance de la ligne seule avec broches de court-circuit retirées.", confirm: "Ligne ouverte ou en court-circuit", deny: "Ligne conforme → suspecter calculateur/occupancy" } ],
      tip: "Astuce pro : après réparation, toujours effacer puis vérifier l'extinction du témoin sur 3 cycles de contact.", trap: "Piège : ne jamais tester un squib à la lampe ou à la pile : risque de déploiement." },
    ceint: { min: 15, tools: ["Valise diag", "Lampe", "Contrôle visuel ancrages"], steps: [
      { t: "Vérifier le verrouillage et l'enroulement", how: "Boucler/déboucler 5 fois, observer le retour et le clic de verrou.", confirm: "Enrouleur paresseux ou verrou incertain", deny: "Fonctionnement franc" },
      { t: "Inspecter sangle et ancrages", how: "Chercher coupures, brûlures, torsions, corrosion des ancrages.", confirm: "Sangle endommagée ou ancrage corrodé", deny: "Sangle et ancrages intègres" },
      { t: "Lire le code prétensionneur", how: "Comparer résistance mesurée vs plage au calculateur.", confirm: "Hors plage → prétensionneur à remplacer", deny: "Dans la plage → chercher connectique" } ],
      tip: "Astuce pro : un prétensionneur remplacé impose le contrôle du câblage et du calculateur avant remise en service.", trap: "Piège : une sangle qui ne s'enroule qu'à chaud est un enrouleur fatigué, pas un guidage sale." },
    siege: { min: 15, tools: ["Valise diag", "Masse étalonnée", "Lampe"], steps: [
      { t: "Tester la détection de présence", how: "Poser une masse étalonnée, lire l'état occupancy au diag.", confirm: "État incohérent avec la masse posée", deny: "Détection correcte" },
      { t: "Inspecter la nappe sous l'assise", how: "Chercher pliure, coupure, connecteur pincé par le rail.", confirm: "Nappe pincée ou coupée", deny: "Nappe libre et connectée" },
      { t: "Calibrer si prévu", how: "Lancer la calibration capteur de poids selon procédure constructeur.", confirm: "Calibration impossible → capteur HS", deny: "Calibration réussie, défaut intermittent connectique" } ],
      tip: "Astuce pro : après déplacement du siège, toujours revérifier le cheminement de nappe avant de conclure.", trap: "Piège : un objet coincé sous l'assise fausse la mesure sans casser la nappe." },
    train: { min: 25, tools: ["Rampe", "Barre à jeu", "Pied à coulisse", "Maillet"], steps: [
      { t: "Roues suspendues, jeu vertical et horizontal", how: "Saisir la roue à 12 h/6 h puis 3 h/9 h et quantifier le jeu.", confirm: "Jeu franc = roulement ou rotule selon l'axe", deny: "Aucun jeu anormal" },
      { t: "Inspecter ressorts et coupelles", how: "Pied à coulisse sur le fil du ressort, recherche fissures et corrosion, comparaison gauche/droite.", confirm: "Diamètre de fil hors spec ou fissure", deny: "Ressorts symétriques et sains" },
      { t: "Contrôler amortisseurs", how: "Recherche de suintement, test de rebond, écoute au roulage sur bosses.", confirm: "Suintement actif ou rebond multiple", deny: "Amortisseurs secs et fermes" },
      { t: "Silentblocs et butées", how: "Levier entre berceau et bras, observation des déformations.", confirm: "Déchirure ou déplacement permanent", deny: "Silentblocs élastiques et centrés" } ],
      tip: "Astuce pro : mesurer le diamètre de fil du ressort neuf AVANT pose pour comparer à l'ancien : c'est la preuve chiffrée de la casse annoncée.", trap: "Piège : un claquement au freinage vient souvent des silentblocs de barre, pas des plaquettes." },
    dir: { min: 20, tools: ["Volant témoin", "Barre à jeu", "Valise diag", "Géomètre"], steps: [
      { t: "Quantifier le jeu volant moteur tournant", how: "Mesurer le secteur mort à l'arrêt moteur tournant puis moteur arrêté.", confirm: "Jeu réduit moteur tournant = crémaillère/rotules", deny: "Jeu identique = colonne ou accouplement" },
      { t: "Tester l'assistance et son capteur de couple", how: "Braquer sur place à froid/chaud, lire le courant d'assistance au diag.", confirm: "Courant saturé, assistance coupée par paliers", deny: "Assistance progressive et symétrique" },
      { t: "Inspecter biellettes et soufflets", how: "Barre à jeu sur les embouts, recherche de soufflets percés et de fuite.", confirm: "Embouts avec jeu ou fuite d'assistance", deny: "Embouts serrés et secs" },
      { t: "Géométrie complète", how: "Mesurer chasse/parallélisme avant et après correction.", confirm: "Valeurs hors tolérance expliquant la tire", deny: "Géométrie nominale" } ],
      tip: "Astuce pro : une direction qui durcit par intermittence en ville signe le capteur de couple, pas la pompe.", trap: "Piège : ne jamais recalibrer l'angle sans contrôler les silentblocs de berceau d'abord." },
    ouvr: { min: 15, tools: ["Valise diag", "Lampe", "Multimètre"], steps: [
      { t: "Tester commande locale et à distance", how: "Comparer bouton intérieur, clé et application ; noter lequel échoue.", confirm: "Un seul canal mort = module/antenne de ce canal", deny: "Tous les canaux morts = alimentation/verrou" },
      { t: "Inspecter verrou et actionneur", how: "Observer la course du pêne, chercher point dur, eau dans le mécanisme.", confirm: "Pêne grippé ou eau stagnante", deny: "Course libre et sèche" },
      { t: "Mesurer alimentation et masse du module de porte", how: "12 V permanent et après contact, chute de tension sous charge.", confirm: "Chute de tension > 0,5 V sous charge", deny: "Alimentation stable" } ],
      tip: "Astuce pro : sur poignées affleurantes, un double clic audible sans mouvement = actionneur fatigué, pas capteur.", trap: "Piège : une porte qui ne s'ouvre qu'à chaud est un dilatation de tringle, pas un module." },
    cle: { min: 10, tools: ["Clé de secours", "Lecteur de pile", "Valise diag"], steps: [
      { t: "Comparer avec la clé de secours", how: "Démarrer avec chaque clé et noter la reconnaissance.", confirm: "Une seule clé morte = pile/transpondeur de cette clé", deny: "Aucune clé reconnue = antenne/calculateur" },
      { t: "Mesurer la pile et tester les boutons", how: "Tension pile, observation de la LED et du signal RF si possible.", confirm: "Pile < 2,7 V ou LED absente", deny: "Pile neuve et signal présent" },
      { t: "Lire l'antidémarrage au diag", how: "Vérifier l'état de reconnaissance transpondeur et les codes immo.", confirm: "Transpondeur non lu → antenne de contact", deny: "Reconnaissance OK → chercher alimentation calculateur" } ],
      tip: "Astuce pro : poser la clé sur le point de secours prévu au tableau avant de conclure à une panne.", trap: "Piège : un champ magnétique (support téléphone) perturbe la lecture sans casser l'antenne." },
    b12: { min: 20, tools: "Testeur de batterie", "Multimètre", "Pince ampèremétrique", steps: [
      { t: "Test charge/capacité à froid", how: "Mesurer CCA et tension au repos après nuit ; comparer à la plaque.", confirm: "CCA < 70 % de la spec ou tension < 12,4 V", deny: "Batterie dans les clous" },
      { t: "Mesurer le courant de repos après endormissement", how: "Pince en série, attendre 30-45 min, portes fermées, veille désactivée.", confirm: "Repos > 50 mA persistant", deny: "Repos < 20 mA" },
      { t: "Chasser le module qui ne dort pas", how: "Tirer les fusibles un à un en observant la chute de courant.", confirm: "Chute franche sur un fusible précis", deny: "Aucune chute → fuite par masse" },
      { t: "Contrôler charge alternateur/DC-DC", how: "Tension moteur tournant 13,8-14,8 V, ondulation faible ; test sous charge phares/lunette.", confirm: "Tension basse ou ondulation élevée", deny: "Charge stable" } ],
      tip: "Astuce pro : noter l'heure du dernier verrouillage : beaucoup de « fuites » sont un module réveillé par une appli.", trap: "Piège : une batterie neuve qui meurt en 48 h = repos anormal, pas batterie défectueuse." },
    b48: { min: 25, tools: ["Valise diag", "Multimètre isolé", "Pinces HV légères"], steps: [
      { t: "Lire l'état du réseau 48 V au diag", how: "Tension batterie 48 V, état ISG/DC-DC, codes gestion énergie.", confirm: "Tension 48 V effondrée ou ISG muet", deny: "Réseau 48 V nominal" },
      { t: "Tester la fonction stop & start en conditions", how: "Reproduire les conditions d'activation et observer les refus.", confirm: "Refus répétés avec réseau 48 V faible", deny: "Stop & start actif normalement" },
      { t: "Contrôler DC-DC 48→12", how: "Mesurer le courant de transfert sous charge 12 V.", confirm: "Transfert absent ou intermittent", deny: "Transfert stable" } ],
      tip: "Astuce pro : un à-coup au redémarrage stop & start signe la batterie 48 V avant l'ISG.", trap: "Piège : ne pas confondre défaut 48 V et défaut 12 V : mesurer les deux réseaux séparément." },
    bhv: { min: 40, tools: ["Mégohmmètre", "Valise diag HV", "EPI classe 0", "Thermomètre IR"], steps: [
      { t: "Consigner et sécuriser", how: "Procédure HT : coupure, attente, vérification d'absence de tension, EPI.", confirm: "Consignation effective (sécurité)", deny: "—" },
      { t: "Lire SOH, delta cellules et températures", how: "Relever tension min/max, écart, et carte thermique au diag.", confirm: "Delta > seuil constructeur ou SOH dégradé", deny: "Cellules équilibrées" },
      { t: "Mesurer l'isolement au mégohmmètre", how: "Test pack→châssis et câblage orange→châssis selon procédure.", confirm: "Isolement sous le seuil", deny: "Isolement conforme" },
      { t: "Contrôler contacteurs et précharge", how: "Écouter la séquence de fermeture, mesurer la montée en tension.", confirm: "Claquement absent ou précharge incomplète", deny: "Séquence nominale" } ],
      tip: "Astuce pro : comparer le delta cellules à froid et après charge rapide : un écart qui explose à chaud signe une cellule, pas le BMS.", trap: "Piège : une alerte isolement après lavage haute pression est souvent de l'humidité dans un connecteur, pas un pack mort." },
    charge: { min: 30, tools: ["Borne de test", "Câble de référence", "Valise diag", "Thermomètre IR"], steps: [
      { t: "Croiser borne et câble", how: "Tester sur une autre borne AC/DC et avec un autre câble homologué.", confirm: "Panne reproduite sur plusieurs bornes = véhicule", deny: "Charge OK ailleurs = borne/câble" },
      { t: "Lire la séquence de charge au diag", how: "Observer handshake PLC, verrouillage, montée en courant et motif d'arrêt.", confirm: "Arrêt sur défaut verrou/PLC/OBC", deny: "Séquence complète nominale" },
      { t: "Inspecter prise et verrou", how: "Broches noircies, jeu du verrou, eau, température en charge.", confirm: "Broches marquées ou verrou incomplet", deny: "Prise propre et verrou franc" },
      { t: "Contrôler OBC/ICCU et refroidissement", how: "Mesurer rendement AC→DC, température OBC, débit pompe de refroidissement.", confirm: "Rendement effondré ou surchauffe OBC", deny: "Rendement et températures nominaux" } ],
      tip: "Astuce pro : noter l'heure et la température ambiante des échecs : un échec seulement à chaud signe la thermique, pas l'électronique.", trap: "Piège : une charge lente n'est pas une panne OBC si la borne limite déjà le courant." },
    auto: { min: 25, tools: ["Valise diag", "Journal de charge", "Pressiomètre pneus"], steps: [
      { t: "Comparer autonomie réelle et prédite", how: "Relever consommation moyenne, température extérieure et style de conduite sur 100 km.", confirm: "Écart > 20 % à conditions égales", deny: "Écart expliqué par climat/autoroute" },
      { t: "Lire l'historique de bridage", how: "Chercher les limitations de puissance/charge et leurs motifs (température, SOC).", confirm: "Bridages répétés sans cause thermique externe", deny: "Aucun bridage anormal" },
      { t: "Contrôler pneus et traînée", how: "Pressions à froid vs plaque, recherche de frein qui traîne après roulage.", confirm: "Sous-gonflage ou disque tiède anormal", deny: "Pressions et températures roues normales" } ],
      tip: "Astuce pro : refaire le même parcours à deux températures différentes isole l'effet climat de la dégradation réelle.", trap: "Piège : une baisse d'autonomie hivernale de 20-30 % est normale, pas une panne." },
    refr: { min: 25, tools: ["Pressiomètre circuit", "Thermomètre IR", "Réfractomètre LDR", "Manomètre clim"], steps: [
      { t: "Mise sous pression du circuit LDR", how: "Presser à la valeur de tarage, observer la chute et chercher suintements.", confirm: "Chute de pression ou trace de fuite", deny: "Circuit étanche 10 min" },
      { t: "Suivre la montée en température", how: "IR sur thermostat, radiateur et durites pendant la montée en régime.", confirm: "Radiateur froid en haut = thermostat ouvert", deny: "Gradient normal et ventilateur cyclant" },
      { t: "Tester ventilateur et résistance", how: "Commande forcée au diag, mesure tension et courant.", confirm: "Ventilateur muet ou courant anormal", deny: "Commande et rotation nominales" },
      { t: "Contrôler la clim", how: "Pressions HP/BP au manifold, température au souffle central.", confirm: "BP basse + HP basse = manque de gaz ; souffle tiède", deny: "Pressions et souffle conformes" } ],
      tip: "Astuce pro : un chauffage habitacle faible avec moteur chaud signe une purge ratée ou un radiateur de chauffage bouché.", trap: "Piège : ne pas compléter un LDR manquant sans chercher la fuite : le niveau ne baisse pas seul." },
    adas: { min: 30, tools: ["Cibles de calibration", "Mètre/laser", "Valise diag", "Niveau"], steps: [
      { t: "Reproduire le déclenchement fantôme", how: "Rouler sur le scénario décrit (ombre, plaque, véhicule latéral) et journaliser.", confirm: "Déclenchements répétés sur un même capteur", deny: "Aucun déclenchement en condition réelle" },
      { t: "Inspecter supports, calandre et pare-brise", how: "Chercher choc, support tordu, bulle ou zone de teinture devant la caméra.", confirm: "Support désaligné ou vitrage non conforme", deny: "Supports et vitrage d'origine intacts" },
      { t: "Calibration statique puis dynamique", how: "Exécuter la procédure constructeur avec cibles et distances mesurées.", confirm: "Calibration impossible = capteur/support HS", deny: "Calibration réussie → surveiller journal" } ],
      tip: "Astuce pro : après tout remplacement de pare-brise, exiger le ticket de calibration : c'est la cause n°1 des freinages fantômes.", trap: "Piège : une caméra recalibrée sur un véhicule non à plat donnera un résultat faux mais « réussi »." },
    cam: { min: 15, tools: ["Écran de contrôle", "Multimètre", "Lampe"], steps: [
      { t: "Qualifier l'image", how: "Noir total, lignes, image figée ou inversée : chaque symptôme a une cause différente.", confirm: "Noir total = alimentation/signal ; figée = logiciel", deny: "Image correcte intermittente = connectique" },
      { t: "Tester sur plusieurs fonctions vidéo", how: "Comparer recul, 360° et rétroviseurs流 vidéo si équipés.", confirm: "Une seule caméra morte = caméra ; toutes = module/écran", deny: "Tout fonctionne parfois = faisceau pincé" },
      { t: "Contrôler alimentation et masse de la caméra", how: "12 V au connecteur en marche arrière, masse < 0,1 Ω.", confirm: "Alimentation absente en marche arrière", deny: "Alimentation présente → caméra HS" } ],
      tip: "Astuce pro : inverser deux caméras identiques confirme la panne en 2 minutes sans multimètre.", trap: "Piège : une image voilée après lavage = eau dans l'objectif, pas un module mort." },
    ota: { min: 15, tools: ["Compte constructeur", "Valise diag", "Chargeur 12 V"], steps: [
      { t: "Vérifier versions et journal de MAJ", how: "Comparer version affichée, version serveur et code d'échec du journal.", confirm: "Échec répété sur le même module", deny: "MAJ appliquée mais fonctions absentes = activation" },
      { t: "Contrôler la santé 12 V pendant la MAJ", how: "Tension 12 V sous téléchargement/installation ; un creux fait échouer.", confirm: "Creux < 11 V pendant l'installation", deny: "Tension stable" },
      { t: "Refaire la MAJ en filaire/atelier", how: "Lancer l'installation via l'outil constructeur sur liaison stable.", confirm: "Succès en atelier = réseau/veille du véhicule", deny: "Échec identique = module à reprogrammer/remplacer" } ],
      tip: "Astuce pro : brancher un chargeur 12 V avant toute MAJ longue évite 80 % des échecs.", trap: "Piège : couper le contact pendant une MAJ peut briquer le module : toujours laisser le cycle finir." },
    ecran: { min: 20, tools: ["Valise diag", "Clé USB de test", "Thermomètre IR"], steps: [
      { t: "Qualifier le défaut", how: "Écran noir, tactile mort, reboots, applications figées : isoler le sous-système.", confirm: "Reboots cycliques = mémoire/usure ; noir = alimentation", deny: "Défaut seulement à froid = soudure" },
      { t: "Tester avec média externe et fonctions clés", how: "USB, Bluetooth, caméra : un sous-système mort oriente le diagnostic.", confirm: "Un sous-système isolé en panne", deny: "Tout tombe ensemble = module complet" },
      { t: "Lire journaux et usure mémoire", how: "Relever compteurs d'écriture/usure eMMC et journaux kernel.", confirm: "Usure mémoire haute ou erreurs FS répétées", deny: "Journaux propres → suspecter alimentation" } ],
      tip: "Astuce pro : noter la température habitacle au moment des reboots : beaucoup cèdent à > 45 °C au soleil.", trap: "Piège : un écran remplacé sans MAJ du module reprendra le même défaut logiciel." },
    ecl: { min: 15, tools: ["Valise diag", "Multimètre", "Lampe"], steps: [
      { t: "Cartographier les segments morts", how: "Allumer chaque fonction et noter quels segments/LED s'éteignent.", confirm: "Segment précis mort = barre LED/module", deny: "Tout clignote = alimentation/relais" },
      { t: "Mesurer alimentation et commande", how: "Tension au connecteur en commande active, recherche de PWM absent.", confirm: "Commande absente = module de contrôle", deny: "Commande présente = optique" },
      { t: "Chercher infiltration", how: "Inspecter joint d'optique, buée interne, connecteur vert-de-gris.", confirm: "Buée ou corrosion interne", deny: "Optique sèche" } ],
      tip: "Astuce pro : permuter deux optiques identiques gauche/droite confirme l'optique vs le module en 3 minutes.", trap: "Piège : une LED qui faiblit seulement à chaud est en fin de vie, pas sous-alimentée." },
    carb: { min: 20, tools: ["Lampe UV", "Arrosoir/test eau", "Endoscope", "Humidimètre"], steps: [
      { t: "Localiser l'entrée d'eau", how: "Arroser zone par zone pendant qu'un second observe l'intérieur ; UV si trace ancienne.", confirm: "Goutte active localisée", deny: "Aucune entrée reproduite" },
      { t: "Contrôler évacuations et joints", how: "Ouvrir/toile : évacuations de toit, d'auvent, de bas de caisse ; joints poreux.", confirm: "Évacuation bouchée ou joint décollé", deny: "Évacuations libres" },
      { t: "Mesurer l'humidité et chercher la corrosion", how: "Humidimètre sur moquette/panneaux ; inspection connecteurs sous tapis.", confirm: "Humidité > 20 % ou vert-de-gris", deny: "Supports secs" } ],
      tip: "Astuce pro : une buée persistante sans fuite active = moquette saturée : séchage forcé avant tout joint neuf.", trap: "Piège : refaire un joint de pare-brise sans traiter la moquette laisse l'odeur et la corrosion." }
  };

  /* Cas de pannes connues récurrentes : protocole de confirmation ciblé. */
  var CASES = [
    { id: "eb2-wetbelt", re: /courroie humide|eb2|puretech/, min: 25, tools: ["Gabarit de largeur", "Endoscope", "Kit dépose carter", "Lampe"], steps: [
      { t: "Mesurer la largeur de courroie au gabarit", how: "Accès par l'orifice de remplissage ou cache supérieur ; comparer à la largeur neuve gravée.", confirm: "Largeur réduite > 0,5 mm ou effilochage visible", deny: "Largeur neuve et bords nets" },
      { t: "Chercher les débris dans le carter", how: "Endoscope par le puits de jauge ou dépose du carter ; inspecter crépine pompe à huile.", confirm: "Débris caoutchouc ou crépine colmatée", deny: "Carter propre" },
      { t: "Croiser historique huile et trajets", how: "Vérifier norme PSA B71 2312, intervalles réels et proportion de trajets courts.", confirm: "Huile hors norme ou intervalles dépassés", deny: "Entretien strict et longs trajets" },
      { t: "Surveiller pression huile et voyant", how: "Manomètre au ralenti chaud et à 3000 tr/min ; journal des alertes.", confirm: "Pression basse intermittente", deny: "Pression stable" } ],
      tip: "Astuce pro : une courroie humide hors gabarit impose kit + pompe à vide + crépine dans la même intervention.", trap: "Piège : remplacer la courroie sans nettoyer la crépine fait chuter la pression sous 3 000 km." },
    { id: "dv5-chain", re: /dv5|bluehdi|chaîne 7 ?mm/, min: 30, tools: ["Gabarit d'allongement", "Stéthoscope", "Valise diag", "Kit dépose couvre-culasse"], steps: [
      { t: "Écoute du premier démarrage à froid", how: "Chronométrer le claquement côté distribution ; noter s'il s'estompe.", confirm: "Claquement 2-6 s à froid, aggravation semaine après semaine", deny: "Aucun claquement à froid" },
      { t: "Lire la corrélation AAC/vilo", how: "Valeurs réelles vs consignes au ralenti chaud et à 2500 tr/min.", confirm: "Dérive > 2° CA ou code P0016/P0017", deny: "Corrélation stable" },
      { t: "Contrôler l'allongement au gabarit", how: "Dépose du tendeur, mesure d'un tronçon de chaîne tendu vs gabarit constructeur.", confirm: "Allongement hors tolérance", deny: "Chaîne dans la tolérance" },
      { t: "Vérifier le type de chaîne posée", how: "Identifier 7 mm d'origine vs 8 mm renforcée et la date de pose.", confirm: "7 mm d'origine à fort kilométrage = remplacement préventif", deny: "8 mm déjà posée récemment" } ],
      tip: "Astuce pro : passer directement au kit 8 mm complet (chaîne, galets, tendeur, pignon si marqué) évite le retour.", trap: "Piège : attendre le code P0016 pour agir risque le décalage de calage et la casse soupapes." },
    { id: "dsg-mecha", re: /dsg|s-tronic|dq ?(200|250|381|500)/, min: 30, tools: ["Valise diag TCU", "Thermomètre huile", "Kit vidange DSG", "Rampe"], steps: [
      { t: "Reproduire à chaud en urbain", how: "Enchaîner démarrages/arrêts et manœuvres lentes jusqu'à 70 °C d'huile.", confirm: "À-coups ou hésitation reproductibles à chaud", deny: "Comportement lisse à chaud" },
      { t: "Lire pressions accumulateur et pompe", how: "Valeurs hydrauliques réelles au ralenti moteur tournant, comparaison consignes.", confirm: "Pression d'accumulateur effondrée ou pompe qui cycle", deny: "Pressions stables" },
      { t: "Vidanger et adapter avant conclusion", how: "Huile DSG normée + filtre, puis adaptation embrayages à la valise.", confirm: "Amélioration nette = usure huile/adaptation", deny: "Aucun changement = mécatronique" },
      { t: "Journaliser les codes mécatronique", how: "Relever P1750/P189C et leurs conditions d'apparition.", confirm: "Codes mécatronique actifs répétés", deny: "Aucun code hydraulique" } ],
      tip: "Astuce pro : une vidange DSG à jour + adaptation règle un à-coup sur trois : toujours la faire avant de commander une mécatronique.", trap: "Piège : confondre un à-coup de support moteur au rétrogradage avec un défaut d'embrayage." },
    { id: "egmp-iccu", re: /iccu|e-gmp/, min: 25, tools: ["Borne AC de test", "Multimètre 12 V", "Valise diag", "Chargeur 12 V"], steps: [
      { t: "Vérifier la charge 12 V moteur/charge en cours", how: "Tension 12 V pendant une charge AC : elle doit remonter au-dessus de 13,5 V.", confirm: "12 V qui s'effondre pendant la charge = DC-DC/ICCU", deny: "12 V maintenu" },
      { t: "Tester sur deux bornes et deux câbles", how: "Écarter la borne et le câble comme cause unique.", confirm: "Panne reproduite partout = véhicule", deny: "Charge OK ailleurs" },
      { t: "Lire le code ICCU et l'état du fusible HT", how: "Relever P1B77 et contrôler le fusible de protection ICCU.", confirm: "Code ICCU actif ou fusible ouvert", deny: "Aucun code, fusible sain" },
      { t: "Contrôler la campagne de remplacement", how: "Vérifier l'éligibilité VIN au rappel ICCU et la date de pose du module.", confirm: "Module hors campagne déjà remplacé → chercher câblage", deny: "Module d'origine sous campagne = remplacement gratuit" } ],
      tip: "Astuce pro : un 12 V à plat répété sur E-GMP est un ICCU dans 8 cas sur 10 : ne pas changer la batterie 12 V d'abord.", trap: "Piège : remplacer la batterie 12 V sans l'ICCU donne 3 semaines de répit puis immobilisation." },
    { id: "spring-brake", re: /servofrein|assistance frein|ibooster|spring/, min: 20, tools: ["Pédalomètre feeling", "Valise diag", "Multimètre 12 V", "Purge DOT4"], steps: [
      { t: "Qualifier la pédale moteur éteint puis tournant", how: "Comparer dureté et course : une pédale identique moteur tournant signe l'assistance.", confirm: "Aucune différence éteint/tournant = assistance absente", deny: "Assistance perceptible nette" },
      { t: "Test des 5 pompages puis démarrage", how: "Pomper 5 fois contact coupé, maintenir, puis démarrer : la pédale doit s'enfoncer.", confirm: "Pédale immobile au démarrage", deny: "Enfoncement franc" },
      { t: "Lire codes et alimentation du servo", how: "C1365/P0562, tension 12 V et masse au connecteur du servo électrique.", confirm: "Alimentation présente mais servo muet = servo HS", deny: "Alimentation absente = câblage/12 V" },
      { t: "Vérifier la campagne VIN", how: "Contrôler l'éligibilité au rappel servofrein et la version logiciel de blending.", confirm: "Véhicule dans la campagne = remplacement gratuit", deny: "Hors campagne = diagnostic complet" } ],
      tip: "Astuce pro : mesurer la distance d'arrêt à 50 km/h avant/après réparation et la joindre au dossier de campagne.", trap: "Piège : purger le circuit ne restaure jamais une assistance électrique défaillante." },
    { id: "honda-dilution", re: /dilution|vtec turbo|l15/, min: 15, tools: ["Jauge", "Reniflard d'huile", "Thermomètre", "Valise diag"], steps: [
      { t: "Contrôler le niveau et l'odeur à froid", how: "Jauge après nuit : niveau au-dessus du maxi et odeur d'essence = dilution.", confirm: "Niveau haut + odeur carburant", deny: "Niveau stable et odeur neutre" },
      { t: "Reproduire un cycle court à froid", how: "3 trajets de 5 km en hiver, puis recontrôle du niveau.", confirm: "Montée du niveau après cycles courts", deny: "Niveau inchangé" },
      { t: "Vérifier la version calculateur", how: "Comparer la version ECU à la dernière campagne anti-dilution.", confirm: "Version antérieure = MAJ obligatoire", deny: "Version à jour = chercher thermostat" },
      { t: "Contrôler montée en température", how: "Temps pour atteindre 80 °C : un thermostat ouvert allonge et aggrave la dilution.", confirm: "Montée anormalement lente", deny: "Montée nominale" } ],
      tip: "Astuce pro : vidanger à 10 000 km en usage urbain froid plutôt que 15 000 protège le turbo de ce moteur.", trap: "Piège : compléter le niveau sans vidanger concentre l'essence dans l'huile." },
    { id: "ev-12v", re: /12 ?v|décharge 12|dc-dc|veille/, min: 25, tools: ["Pince ampèremétrique", "Chargeur 12 V", "Valise diag", "Journal de veille"], steps: [
      { t: "Mesurer le repos après endormissement complet", how: "45 min après verrouillage, portes fermées, relevé toutes les 5 min.", confirm: "Repos > 40 mA persistant", deny: "Repos < 15 mA" },
      { t: "Chasser le module réveillé par fusible", how: "Tirer les fusibles un à un en observant la chute.", confirm: "Chute franche sur un circuit (télématique/écran)", deny: "Aucune chute = fuite par masse" },
      { t: "Contrôler le DC-DC en charge", how: "Tension 12 V pendant charge HV : doit être maintenue par le DC-DC.", confirm: "12 V non soutenu pendant la charge", deny: "Soutien nominal" },
      { t: "Journaliser les réveils réseau", how: "Relever les réveils CAN/OTA nocturnes dans le journal véhicule.", confirm: "Réveils répétés sans action utilisateur", deny: "Aucun réveil anormal" } ],
      tip: "Astuce pro : désactiver la préconditionnement à distance et les mises à jour auto pendant le test isole la cause en une nuit.", trap: "Piège : changer la batterie 12 V sans traiter le réveil réseau reproduit la panne en 10 jours." },
    { id: "fap-soot", re: /fap|gpf|suie|p2002|p2463/, min: 25, tools: ["Manomètre ΔP", "Valise diag", "Thermomètre IR", "Route dégagée"], steps: [
      { t: "Lire charge suie et cendres séparément", how: "Distinguer la suie (régénérable) des cendres (non régénérables) au diag.", confirm: "Cendres > seuil = nettoyage/retrait obligatoire", deny: "Seulement suie = régénération possible" },
      { t: "Mesurer le ΔP au ralenti et 2500 tr/min", how: "Comparer aux courbes de référence du filtre sain.", confirm: "ΔP anormalement haut = colmatage", deny: "ΔP nominal" },
      { t: "Tenter une régénération forcée surveillée", how: "Lancer au diag, suivre températures amont/aval et décrue de charge.", confirm: "Décrue franche = filtre récupérable", deny: "Aucune décrue ou températures plates" },
      { t: "Chercher la cause amont", how: "Injecteurs, thermostat, trajets courts, huile : traiter la source de suie.", confirm: "Cause amont identifiée", deny: "Usage autoroutier normal = vieillissement" } ],
      tip: "Astuce pro : un FAP rempli de cendres se pèse : la masse hors spec est la preuve chiffrée du nettoyage nécessaire.", trap: "Piège : remplacer le FAP sans corriger la cause amont le re-colmate en 20 000 km." }
  ];

  var progress = {};
  var attached = false;

  function resolve(ref) {
    var text = ((ref && ref.title) || "") + " " + ((ref && ref.sym) || "");
    for (var i = 0; i < CASES.length; i++) {
      if (CASES[i].re.test(text)) {
        var c = CASES[i];
        return { source: "Panne connue récurrente", id: c.id, min: c.min, tools: c.tools, steps: c.steps, tip: c.tip, trap: c.trap };
      }
    }
    var organs = (ref && ref.organs) || [];
    for (var j = 0; j < organs.length; j++) {
      if (QUICK[organs[j]]) {
        var q = QUICK[organs[j]];
        return { source: "Organe : " + (DATA.ORGMAP[organs[j]] ? DATA.ORGMAP[organs[j]].n : organs[j]), id: organs[j], min: q.min, tools: q.tools, steps: q.steps, tip: q.tip, trap: q.trap };
      }
    }
    return null;
  }
  function has(organ) { return !!QUICK[organ]; }
  function cases() { return CASES; }

  function states(id, n) {
    if (!progress[id]) progress[id] = [];
    while (progress[id].length < n) progress[id].push(0);
    return progress[id];
  }
  function verdict(st) {
    var conf = 0, deny = 0;
    st.forEach(function (v) { if (v === 1) conf++; if (v === 2) deny++; });
    if (conf && !deny) return { label: "Panne confirmée", cls: "on", txt: conf + " signe(s) confirmatif(s), aucun signe contraire" };
    if (deny && !conf) return { label: "Panne à écarter", cls: "off", txt: deny + " signe(s) contraire(s) : orienter vers une autre cause" };
    if (conf && deny) return { label: "Signaux mixtes", cls: "", txt: conf + " confirmé(s) / " + deny + " infirmé(s) : poursuivre les contrôles" };
    return { label: "Contrôles à réaliser", cls: "", txt: "Pointer chaque geste : confirmé ou infirmé" };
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

  function text(card, m, st) {
    var L = [];
    L.push("DIAGNOSTIC RAPIDE — " + card.title);
    L.push("Méthode : " + m.source + " · durée estimée " + m.min + " min");
    L.push("Outils : " + m.tools.join(", "));
    L.push("");
    m.steps.forEach(function (s, i) {
      var mark = st[i] === 1 ? "[CONFIRMÉ]" : st[i] === 2 ? "[INFIRMÉ]" : "[À FAIRE]";
      L.push(i + 1 + ") " + mark + " " + s.t);
      L.push("   geste : " + s.how);
      L.push("   confirme : " + s.confirm);
      L.push("   infirme : " + s.deny);
    });
    L.push("");
    L.push("ASTUCE PRO : " + m.tip);
    L.push("PIÈGE : " + m.trap);
    L.push("");
    L.push("VERDICT : " + verdict(st).label + " — " + verdict(st).txt);
    return L.join("\n");
  }

  function block(card) {
    var m = resolve(card);
    if (!m) return "";
    var st = states(card.id, m.steps.length);
    var v = verdict(st);
    var h = [];
    h.push('<div class="card" id="qk-block" style="margin:.7rem 0;border-color:#31d0ff">');
    h.push('<div class="row"><h3>🔎 Diagnostic rapide — confirmer avant démontage</h3><div class="sp"></div>');
    h.push('<span class="tag c">' + m.min + ' min</span>');
    h.push('<span class="pill ' + v.cls + '">' + esc(v.label) + '</span></div>');
    h.push('<p class="mut" style="margin-top:.3rem">' + esc(m.source) + ' · ' + esc(v.txt) + '</p>');
    h.push('<div class="row" style="margin-top:.4rem">');
    m.tools.forEach(function (t) { h.push('<span class="tag">' + esc(t) + '</span>'); });
    h.push('</div>');
    h.push('<ol class="proto" style="margin-top:.6rem">');
    m.steps.forEach(function (s, i) {
      var mark = st[i] === 1 ? "✅" : st[i] === 2 ? "⛔" : "○";
      var col = st[i] === 1 ? "#12e3b2" : st[i] === 2 ? "#ff4d5e" : "var(--mut)";
      h.push('<li style="cursor:pointer" data-qk="step" data-id="' + esc(card.id) + '" data-i="' + i + '">');
      h.push('<span style="position:absolute;left:0;top:.42rem;width:1.45rem;height:1.45rem;border-radius:8px;display:grid;place-items:center;font-size:.72rem;font-weight:800;background:' + col + '22;color:' + col + ';border:1px solid ' + col + '">' + mark + '</span>');
      h.push('<b>' + esc(s.t) + '</b>');
      h.push('<div class="mut" style="margin-top:.2rem">' + esc(s.how) + '</div>');
      h.push('<div class="tiny" style="color:#12e3b2">confirme : ' + esc(s.confirm) + '</div>');
      h.push('<div class="tiny" style="color:#ff4d5e">infirme : ' + esc(s.deny) + '</div>');
      h.push('</li>');
    });
    h.push('</ol>');
    h.push('<div class="row" style="margin-top:.5rem">');
    h.push('<button class="btn sm ghost" data-qk="reset" data-id="' + esc(card.id) + '">↺ Réinitialiser</button>');
    if (!Session.tier()) h.push('<button class="btn sm ghost" data-qk="copy" data-id="' + esc(card.id) + '">📋 Copier la méthode</button>');
    h.push('</div>');
    h.push('<p class="mut" style="margin-top:.5rem;color:var(--acid)">💡 ' + esc(m.tip) + '</p>');
    h.push('<p class="mut" style="color:var(--amber)">⚠ ' + esc(m.trap) + '</p>');
    h.push('<p class="tiny" style="margin-top:.4rem">Cliquez un geste pour le pointer : à faire → confirmé → infirmé. Le verdict se met à jour immédiatement.</p>');
    h.push('</div>');
    return h.join("");
  }

  function redraw(card) {
    var old = document.getElementById("qk-block");
    if (!old || !old.parentNode) return;
    var w = document.createElement("div");
    w.innerHTML = block(card);
    if (w.firstChild) old.parentNode.replaceChild(w.firstChild, old);
  }

  function attach() {
    if (attached || !window.App) return;
    attached = true;
    var openCard = App.openCard.bind(App);
    App.openCard = function (id) {
      openCard(id);
      var dw = document.getElementById("dw");
      if (!dw) return;
      var c = Engine.cards().find(function (x) { return x.id === id; });
      if (!c) return;
      var html = block(c);
      if (!html) return;
      var w = document.createElement("div");
      w.innerHTML = html;
      if (!w.firstChild) return;
      var anchor = dw.querySelector(".card");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(w.firstChild, anchor);
      else dw.appendChild(w.firstChild);
    };

    document.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-qk]") : null;
      if (!el) return;
      var a = el.getAttribute("data-qk");
      var id = el.getAttribute("data-id");
      var c = Engine.cards().find(function (x) { return x.id === id; });
      if (!c) return;
      var m = resolve(c);
      if (!m) return;
      if (a === "step") {
        var i = +el.getAttribute("data-i");
        var st = states(id, m.steps.length);
        st[i] = (st[i] + 1) % 3;
        redraw(c);
        var v = verdict(st);
        if (st[i] === 1) toast("✅ " + m.steps[i].t + " — confirmé · " + v.label, "ok");
        else if (st[i] === 2) toast("⛔ " + m.steps[i].t + " — infirmé · " + v.label, "warn");
      } else if (a === "reset") {
        progress[id] = [];
        redraw(c);
        toast("↺ Contrôles réinitialisés");
      } else if (a === "copy") {
        if (Session.tier()) { toast("🔒 Mode consultation : copie désactivée", "bad"); return; }
        copyText(text(c, m, states(id, m.steps.length))).then(function (ok) {
          toast(ok ? "📋 Méthode de diagnostic copiée" : "Copie indisponible", ok ? "ok" : "bad");
        });
      }
    });
  }

  return {
    QUICK: QUICK, CASES: CASES,
    resolve: resolve, has: has, cases: cases, verdict: verdict,
    block: block, text: text, attach: attach,
    stats: function () { return { organs: Object.keys(QUICK).length, cases: CASES.length }; }
  };
})();
