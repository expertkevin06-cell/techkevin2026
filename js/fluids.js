"use strict";
/* ══════════════════════════════════════════════════════════════════════
   FLUIDES · NORMES CONSTRUCTEUR · MISES À JOUR OBLIGATOIRES
   Résout pour chaque motorisation réelle : huile moteur (grade + norme +
   capacité + intervalle), liquide de refroidissement (technologie + teinte),
   huile de boîte / réducteur, liquide de frein, puis injecte les campagnes
   logiciel obligatoires et les vérifications périodiques dans le plan
   d'entretien 0 → 200 000 km.
   NB : tous les motifs sont testés sur du texte NORMALISÉ (accents et
   ponctuation remplacés par des espaces) : les tirets des libellés sont
   donc écrits « e[ -]?tech », jamais « e-tech ».
   ══════════════════════════════════════════════════════════════════════ */
var Fluids = (function () {
  var norm = DATA.norm;

  var OILS = [
    { id: "psa-eb2", n: "Huile PSA EB2 / PureTech", spec: "PSA B71 2312", visco: "0W30", acea: "ACEA C2", hint: "TotalEnergies Quartz Ineo First", cap: 4.25, km: 15000, mo: 12, severe: 10000, re: /puretech|eb2/, brands: ["peugeot", "citroen", "ds", "opel", "fiat", "alfa-romeo", "jeep", "lancia", "toyota"], note: "Courroie immergée : ne jamais dépasser la norme ni l'intervalle, sous peine de délitage et colmatage de crépine." },
    { id: "psa-dv5", n: "Huile PSA DV5 / BlueHDi", spec: "PSA B71 2312", visco: "0W30", acea: "ACEA C2", hint: "Quartz Ineo First", cap: 4.5, km: 20000, mo: 12, severe: 12000, re: /bluehdi|dv5|d[ -]?4d/, brands: ["peugeot", "citroen", "ds", "opel", "toyota"], note: "Faible teneur en cendres indispensable au FAP ; contrôle de dilution si régénérations rapprochées." },
    { id: "psa-dv6", n: "Huile PSA DV6 / BlueHDi 1.6", spec: "PSA B71 2290", visco: "5W30", acea: "ACEA C2", hint: "Quartz Ineo ECS", cap: 3.9, km: 20000, mo: 12, severe: 12000, re: /dv6|1[.,]6 bluehdi|1[.,]6 hdi/, brands: ["peugeot", "citroen", "ds", "opel", "mini", "bmw"], note: "Contrôle crépine et turbo : sensible aux dépôts d'huile carbonisée." },
    { id: "psa-ep6", n: "Huile PSA EP6 / THP", spec: "PSA B71 2290", visco: "5W30", acea: "ACEA C2", hint: "Quartz Ineo ECS", cap: 4.25, km: 15000, mo: 12, severe: 10000, re: /ep6|thp|prince|gti/, brands: ["peugeot", "citroen", "ds", "mini", "bmw"], note: "Injection directe : dilution et calamine, vidange rapprochée en usage urbain froid." },
    { id: "ren-tce", n: "Huile Renault TCe / E-Tech", spec: "Renault RN17", visco: "0W20", acea: "ACEA C5", hint: "Elf Evolution R-Tech Elite", cap: 4.3, km: 20000, mo: 12, severe: 12000, re: /tce|e[ -]?tech|hr1|h5h|h5f|h4d|h4m|b4d/, brands: ["renault", "dacia", "alpine", "nissan"], note: "RN17 obligatoire sur TCe récents et E-Tech ; RN0700 5W30 admis sur générations antérieures." },
    { id: "ren-dci", n: "Huile Renault dCi FAP", spec: "Renault RN0720", visco: "5W30", acea: "ACEA C4", hint: "Elf Evolution Full-Tech FE", cap: 4.5, km: 20000, mo: 12, severe: 12000, re: /dci|k9k|m9r|m9t/, brands: ["renault", "dacia", "nissan", "mercedes", "suzuki"], note: "C4 low-SAPS obligatoire avec FAP ; RN0720 ne se substitue pas à RN17." },
    { id: "vag-tsi", n: "Huile VAG TSI / TFSI", spec: "VW 504 00", visco: "5W30", acea: "ACEA C3", hint: "Castrol Edge Professional LL III", cap: 4.0, km: 30000, mo: 24, severe: 15000, re: /tsi|tfsi|ea888|ea839|ea825|ma2|dpc|dkz|dkr|chy|chha|djha/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra", "porsche"], note: "VW 508 00 / 0W20 sur eTSI et moteurs récents : ne pas mélanger les deux normes." },
    { id: "vag-tdi", n: "Huile VAG TDI", spec: "VW 507 00", visco: "5W30", acea: "ACEA C3", hint: "Castrol Edge Professional LL III", cap: 4.3, km: 30000, mo: 24, severe: 15000, re: /tdi|ea288|dfga|dfca|dsu|dxr|den|desa|dfha/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra"], note: "507 00 impératif avec FAP ; intervalle long uniquement avec huile homologuée et trajets roulants." },
    { id: "bmw-ll", n: "Huile BMW Longlife", spec: "BMW LL-04", visco: "0W30", acea: "ACEA C3", hint: "BMW TwinPower Turbo LL-04", cap: 5.0, km: 30000, mo: 24, severe: 15000, re: /b38|b48|b58|b47|b57|n47|n63|s68|m139/, brands: ["bmw", "mini"], note: "LL-04 pour diesel avec FAP ; LL-17 FE+ 0W20 sur essence récents selon étiquette moteur." },
    { id: "mb-229", n: "Huile Mercedes", spec: "MB 229.52", visco: "5W30", acea: "ACEA C3", hint: "Mercedes-Benz Genuine Engine Oil", cap: 5.5, km: 25000, mo: 12, severe: 15000, re: /om65|om62|m254|m264|m282|m139|m274/, brands: ["mercedes", "infiniti"], note: "MB 229.71 0W20 sur M254/M264 récents ; 229.52 requis avec FAP diesel." },
    { id: "ford-eb", n: "Huile Ford EcoBoost", spec: "WSS-M2C948-B", visco: "5W20", acea: "ACEA C5", hint: "Castrol Magnatec Professional E", cap: 4.05, km: 20000, mo: 12, severe: 10000, re: /ecoboost|fox|dragon|hpp|coyote/, brands: ["ford"], note: "1.0 EcoBoost à courroie immergée : 5W20 WSS-M2C948-B exclusif, toute autre huile dégrade la courroie." },
    { id: "ford-eblue", n: "Huile Ford EcoBlue", spec: "WSS-M2C950-A", visco: "0W30", acea: "ACEA C1", hint: "Castrol Magnatec Professional D", cap: 5.5, km: 30000, mo: 24, severe: 15000, re: /ecoblue|panther|lion/, brands: ["ford"], note: "Norme propre Ford, non interchangeable avec une ACEA C3 générique." },
    { id: "toy-dyn", n: "Huile Toyota Dynamic Force", spec: "API SP / ILSAC GF-6B", visco: "0W16", acea: "—", hint: "Toyota Genuine Motor Oil 0W16", cap: 3.6, km: 15000, mo: 12, severe: 10000, re: /m15a|m20a|a25a|2zr|1kr|2nr|1nz/, brands: ["toyota", "lexus", "suzuki"], note: "0W16 sur Dynamic Force ; 0W20 admis en dépannage puis retour au grade d'origine à la vidange suivante." },
    { id: "honda-sp", n: "Huile Honda", spec: "API SP / ILSAC GF-6", visco: "0W20", acea: "—", hint: "Honda Genuine Oil 0W20", cap: 3.7, km: 15000, mo: 12, severe: 10000, re: /l15|k20c|lfb|leb|vtec/, brands: ["honda", "acura"], note: "1.5 VTEC Turbo : dilution carburant en trajets courts, vidange 10 000 km en usage sévère." },
    { id: "mazda-sky", n: "Huile Mazda Skyactiv", spec: "API SP / ACEA A5-B5", visco: "0W20", acea: "ACEA A5/B5", hint: "Mazda Original Oil Ultra", cap: 4.2, km: 20000, mo: 12, severe: 10000, re: /skyactiv|\bpe\b|\bpy\b|\bp5\b|\bs8\b|\bt3\b|cb18/, brands: ["mazda"], note: "Skyactiv-D : 0W20 ACEA C3 spécifique diesel avec FAP, jamais A5/B5." },
    { id: "hk-smart", n: "Huile Hyundai / Kia Smartstream", spec: "ACEA C3 / API SP", visco: "5W30", acea: "ACEA C3", hint: "Hyundai Genuine Oil", cap: 4.0, km: 15000, mo: 12, severe: 10000, re: /g3l|g4l|g4f|g4k|d4f|d4h|smartstream|t[ -]?gdi|crdi/, brands: ["hyundai", "kia", "genesis"], note: "Theta II / G4FJ : huile strictement conforme, MAJ anti-LSPI obligatoire avant remise en service." },
    { id: "nissan-ep", n: "Huile Nissan e-Power / DIG-T", spec: "ACEA C4 / API SP", visco: "5W30", acea: "ACEA C4", hint: "Nissan Motor Oil 5W30 C4", cap: 4.0, km: 20000, mo: 12, severe: 12000, re: /hr1|kr1|kr15|ys2|rz4|4jj|dig[ -]?t|e[ -]?power/, brands: ["nissan", "infiniti", "isuzu"], note: "e-Power : moteur générateur à régime constant, contrôle dilution et niveau à chaque révision." },
    { id: "subaru-box", n: "Huile Subaru Boxer", spec: "API SP / ILSAC GF-6", visco: "0W20", acea: "—", hint: "Subaru Genuine Oil 0W20", cap: 4.4, km: 15000, mo: 12, severe: 10000, re: /fb2|fa2|cb1|boxer/, brands: ["subaru", "toyota"], note: "Boxer à plat : consommation surveillée, appoint avec le grade exact uniquement." },
    { id: "volvo-vcc", n: "Huile Volvo Drive-E", spec: "VCC RBS0-2AE", visco: "0W20", acea: "ACEA C5", hint: "Volvo Genuine Engine Oil", cap: 5.6, km: 30000, mo: 24, severe: 15000, re: /b420|b315|drive[ -]?e/, brands: ["volvo", "polestar", "lynk-co"], note: "Norme Volvo exclusive ; toute huile hors RBS0-2AE annule la garantie chaîne et turbo." },
    { id: "jlr-ing", n: "Huile JLR Ingenium", spec: "STJLR.03.5006", visco: "0W20", acea: "ACEA C5", hint: "Castrol Edge Professional Exclusive", cap: 6.0, km: 26000, mo: 24, severe: 13000, re: /ingenium|aj133/, brands: ["jaguar", "land-rover"], note: "Ingenium diesel : dilution et allongement de chaîne, contrôle du niveau à chaque plein." },
    { id: "fiat-ff", n: "Huile Fiat FireFly / T-Jet", spec: "Fiat 9.55535-GS1", visco: "0W30", acea: "ACEA C2", hint: "Selenia WR Forward", cap: 3.2, km: 15000, mo: 12, severe: 10000, re: /firefly|t[ -]?jet|312a|169a|multijet|f1c|jtd/, brands: ["fiat", "alfa-romeo", "jeep", "opel", "abarth", "lancia"], note: "MultiJet : 9.55535-CR1 0W30 C2 selon code moteur, ne pas confondre avec GS1 essence." },
    { id: "alfa-gme", n: "Huile Alfa GME / V6", spec: "Fiat 9.55535-CR1", visco: "0W30", acea: "ACEA C3", hint: "Selenia Digitek Pure Energy", cap: 5.0, km: 15000, mo: 12, severe: 10000, re: /gme|690t|940|netunno/, brands: ["alfa-romeo", "jeep", "maserati"], note: "Quadrifoglio : contrôle niveau avant tout usage sportif, appoint grade identique." },
    { id: "porsche-a40", n: "Huile Porsche", spec: "Porsche A40", visco: "0W40", acea: "ACEA A3/B4", hint: "Mobil 1 FS 0W40", cap: 8.0, km: 20000, mo: 24, severe: 10000, re: /ma1|ma2|ma17|ma22|ma23|ea839|ea825/, brands: ["porsche"], note: "C40 sur moteurs récents selon étiquette ; A40 sur Boxer atmosphériques historiques." },
    { id: "gm-dex", n: "Huile GM dexos", spec: "dexos1 Gen3 / dexos2", visco: "0W20", acea: "ACEA C5", hint: "ACDelco dexos", cap: 5.7, km: 20000, mo: 12, severe: 12000, re: /lt2|lsy|lgy|l87|lfv|ltg|b16|b20|tigershark|pentastar|ecodiesel|vm/, brands: ["chevrolet", "cadillac", "jeep", "opel"], note: "dexos2 obligatoire sur diesel avec FAP ; dexos1 Gen3 anti-LSPI sur essence turbo." },
    { id: "cn-turbo", n: "Huile constructeurs Chine T-GDi", spec: "API SP / ACEA C3", visco: "5W30", acea: "ACEA C3", hint: "Huile homologuée constructeur", cap: 4.2, km: 10000, mo: 12, severe: 7500, re: /sqrf|sqre|sqrd|gw4|jlh|jlc|bhe|15t|d22|rz4|4jj|torres|rexton/, brands: ["chery", "gwm", "geely", "omoda", "jaecoo", "ssangyong", "isuzu", "mg", "byd", "seres", "leapmotor"], note: "Intervalles courts imposés : turbos à injection directe sensibles à la dilution et au calage variable." },
    { id: "fallback-die", n: "Huile diesel low-SAPS homologuée", spec: "ACEA C3 / C4 constructeur", visco: "5W30", acea: "ACEA C3", hint: "Huile d'origine ou équivalence constructeur", cap: 5.0, km: 20000, mo: 12, severe: 12000, re: /diesel|cr\b|tdi|dci|bluehdi|multijet/, brands: [], note: "Profil de repli : confirmer la norme exacte à l'étiquette moteur ou au carnet avant intervention." },
    { id: "fallback-ess", n: "Huile essence turbo homologuée", spec: "ACEA C2 / C5 · API SP", visco: "5W30", acea: "ACEA C2", hint: "Huile d'origine ou équivalence constructeur", cap: 4.2, km: 15000, mo: 12, severe: 10000, re: /essence|hybride|phev|gpl|turbo|atmo/, brands: [], note: "Profil de repli : confirmer la norme exacte à l'étiquette moteur ou au carnet avant intervention." }
  ];

  var COOLANTS = [
    { id: "psa", n: "LDR PSA", spec: "PSA B71 5110", tech: "OAT", color: "Bleu-vert", hint: "Glaceol RX Type D", cap: 6.5, km: 120000, mo: 60, re: /puretech|bluehdi|eb2|dv5|dv6|ep6|dw10/, brands: ["peugeot", "citroen", "ds", "opel", "lancia", "toyota"], note: "Ne jamais mélanger avec un LDR silicaté : gélification et colmatage du radiateur." },
    { id: "ren", n: "LDR Renault Type D", spec: "Renault 41-01-001 Type D", tech: "OAT", color: "Jaune-vert", hint: "Glaceol RX Type D", cap: 6.0, km: 120000, mo: 60, re: /tce|dci|e[ -]?tech|hr1|k9k|m9r|m9t|h4m|h5f|h5h/, brands: ["renault", "dacia", "alpine", "nissan"], note: "Type D exclusivement ; un appoint d'un autre type impose une vidange complète du circuit." },
    { id: "vag", n: "LDR VAG G12evo / G13", spec: "VW TL 774-L / TL 774-J", tech: "Si-OAT", color: "Violet", hint: "G12evo prêt à l'emploi", cap: 7.0, km: 150000, mo: 60, re: /tsi|tdi|tfsi|ea888|ea288|ea839|ea825|dpc|dfg/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra"], note: "G12evo remplace G13 ; le mélange G12++ / G13 est admis, jamais avec un bleu OAT sans silicates." },
    { id: "bmw", n: "LDR BMW HT-12", spec: "BMW GS 94000", tech: "Si-OAT", color: "Bleu-vert", hint: "BMW HT-12 Antifreeze", cap: 8.0, km: 150000, mo: 60, re: /b38|b48|b58|b47|b57|n47|n63|s68/, brands: ["bmw", "mini"], note: "Sans nitrites ni amines ; le HT-12 remplace le bleu historique, pas de mélange avec un OAT rouge." },
    { id: "mb", n: "LDR Mercedes", spec: "MB 325.6 / 326.6", tech: "Si-OAT", color: "Bleu", hint: "Mercedes-Benz Genuine Coolant", cap: 8.5, km: 150000, mo: 60, re: /om65|om62|m254|m264|m282|m139|m274/, brands: ["mercedes", "infiniti"], note: "326.6 pour les circuits haute tension hybrides : conductivité maîtrisée obligatoire." },
    { id: "ford", n: "LDR Ford", spec: "WSS-M97B44-D2", tech: "OAT", color: "Orange", hint: "Motorcraft Orange", cap: 6.5, km: 120000, mo: 60, re: /ecoboost|ecoblue|fox|dragon|panther|duratec|coyote|hpp/, brands: ["ford"], note: "1.0 EcoBoost : la perte de LDR signe souvent une intrusion par la courroie ou le refroidisseur EGR." },
    { id: "toy", n: "LDR Toyota SLLC", spec: "Toyota SLLC", tech: "P-OAT", color: "Rose", hint: "Toyota Super Long Life Coolant", cap: 6.0, km: 160000, mo: 120, re: /m15a|m20a|a25a|2zr|1kr|2nr|1nz/, brands: ["toyota", "lexus", "suzuki"], note: "Rose P-OAT ; le rouge LLC classique n'est pas interchangeable et réduit la durée de vie." },
    { id: "honda", n: "LDR Honda Type 2", spec: "Honda Type 2", tech: "P-OAT", color: "Bleu", hint: "Honda Long Life Coolant Type 2", cap: 6.0, km: 160000, mo: 120, re: /l15|k20c|lfb|leb/, brands: ["honda", "acura"], note: "Prêt à l'emploi, sans dilution ; un LDR silicaté attaque les joints de pompe." },
    { id: "mazda", n: "LDR Mazda FL22", spec: "Mazda FL22", tech: "P-OAT", color: "Vert foncé", hint: "Mazda FL22 Extended Life", cap: 6.5, km: 160000, mo: 120, re: /skyactiv|\bpe\b|\bpy\b|\bp5\b|\bs8\b|\bt3\b/, brands: ["mazda"], note: "FL22 obligatoire ; tout autre LDR impose un rinçage complet du bloc aluminium." },
    { id: "hk", n: "LDR Hyundai / Kia", spec: "Hyundai MS591-08", tech: "P-OAT", color: "Vert", hint: "Hyundai Genuine Coolant", cap: 6.5, km: 150000, mo: 120, re: /g3l|g4l|g4f|g4k|d4f|d4h/, brands: ["hyundai", "kia", "genesis"], note: "Circuit hybride distinct du circuit moteur : deux purges séparées, jamais de mélange." },
    { id: "nissan", n: "LDR Nissan L248 / L255", spec: "Nissan L248 / L255", tech: "P-OAT", color: "Vert", hint: "Nissan Long Life Coolant", cap: 6.5, km: 150000, mo: 120, re: /hr1|kr1|ys2|rz4|4jj/, brands: ["nissan", "infiniti", "isuzu"], note: "e-Power : circuit onduleur séparé, purge avec outil de remplissage sous vide." },
    { id: "subaru", n: "LDR Subaru Super", spec: "Subaru Super Coolant", tech: "P-OAT", color: "Bleu", hint: "Subaru Super Coolant", cap: 6.5, km: 160000, mo: 120, re: /fb2|fa2|cb1/, brands: ["subaru", "toyota"], note: "Boxer : purge complète avec dépose du bouchon de bloc, l'air piégé provoque des points chauds." },
    { id: "volvo", n: "LDR Volvo VCS", spec: "VCC 951000", tech: "OAT", color: "Jaune", hint: "Volvo Genuine Coolant", cap: 8.0, km: 150000, mo: 60, re: /b420|b315/, brands: ["volvo", "polestar", "lynk-co", "zeekr"], note: "Circuit PHEV à double boucle : remplir selon procédure constructeur, pas de mélange OAT tiers." },
    { id: "fiat", n: "LDR Paraflu UP", spec: "Fiat 9.55523", tech: "OAT", color: "Rouge", hint: "Paraflu UP prêt à l'emploi", cap: 6.0, km: 120000, mo: 60, re: /firefly|t[ -]?jet|multijet|312a|169a|f1c|jtd|gme|690t|940/, brands: ["fiat", "alfa-romeo", "jeep", "opel", "abarth", "lancia"], note: "Paraflu UP rouge ; le bleu Paraflu 11 historique n'est pas miscible." },
    { id: "jlr", n: "LDR JLR", spec: "STJLR.65.5101", tech: "OAT", color: "Bleu", hint: "Castrol SF Premium Organic", cap: 8.0, km: 150000, mo: 60, re: /ingenium|aj133/, brands: ["jaguar", "land-rover"], note: "Ingenium : la baisse de niveau sans fuite externe oriente vers le refroidisseur EGR." },
    { id: "porsche", n: "LDR Porsche G40", spec: "Porsche G40", tech: "Si-OAT", color: "Rose-violet", hint: "G40 prêt à l'emploi", cap: 9.0, km: 150000, mo: 60, re: /ma1|ma2|ma17|ma22|ma23|ea839|ea825/, brands: ["porsche"], note: "Boxer et V8 : volume important, purge sous vide indispensable après dépose radiateur." },
    { id: "gm", n: "LDR DEX-COOL", spec: "GM 6277M DEX-COOL", tech: "OAT", color: "Orange", hint: "ACDelco DEX-COOL", cap: 7.0, km: 150000, mo: 60, re: /lt2|lsy|lgy|l87|lfv|ltg|b16|b20|pentastar|tigershark/, brands: ["chevrolet", "cadillac", "jeep", "opel"], note: "Orange OAT ; un mélange avec un vert silicaté forme un gel abrasif pour la pompe." },
    { id: "cn", n: "LDR constructeurs Chine", spec: "Norme constructeur OAT", tech: "OAT", color: "Rose ou vert", hint: "LDR homologué constructeur", cap: 6.5, km: 100000, mo: 48, re: /sqrf|sqre|sqrd|gw4|jlh|jlc|bhe|15t|d22|rz4|4jj|torres|rexton/, brands: ["chery", "gwm", "geely", "omoda", "jaecoo", "ssangyong", "isuzu", "mg", "byd", "seres", "leapmotor", "xiaomi", "nio", "xpeng"], note: "Remplacement plus fréquent faute de spécification longue durée documentée." },
    { id: "fallback-th", n: "LDR thermique homologué", spec: "OAT G12++ / norme constructeur", tech: "Si-OAT", color: "Violet", hint: "LDR d'origine ou équivalence constructeur", cap: 7.0, km: 120000, mo: 60, re: /essence|diesel|hybride|phev|gpl/, brands: [], note: "Profil de repli : vérifier teinte et technologie au carnet avant tout appoint." },
    { id: "ev-pack", n: "LDR pack haute tension", spec: "LDR basse conductivité constructeur", tech: "OAT dédié HV", color: "Bleu ou rose", hint: "LDR pack HV homologué", cap: 10.0, km: 120000, mo: 60, re: /electrique|fcev|bev|ev\b/, brands: [], note: "Circuit pack et onduleur : conductivité contrôlée, jamais de LDR thermique standard." }
  ];

  var GEARBOX = [
    { id: "dsg7", n: "Huile DSG 7 sec DQ200", spec: "VW G 052 512 A2", cap: 1.7, km: 60000, re: /dsg|dq ?200|s[ -]?tronic/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra"] },
    { id: "dsg6", n: "Huile DSG 6/7 humide DQ250-DQ500", spec: "VW G 052 182 A2", cap: 5.5, km: 60000, re: /dsg|dq ?(250|381|500)/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra"] },
    { id: "eat", n: "Huile EAT6 / EAT8", spec: "Aisin AW-1 / Toyota WS", cap: 7.0, km: 100000, re: /eat ?[68]|aisin/, brands: ["peugeot", "citroen", "ds", "opel", "mini", "bmw", "volvo", "jeep"] },
    { id: "zf8", n: "Huile ZF 8HP", spec: "ZF Lifeguard 8", cap: 9.0, km: 100000, re: /zf ?8|8hp/, brands: ["bmw", "jaguar", "land-rover", "alfa-romeo", "jeep"] },
    { id: "cvt", n: "Huile CVT Xtronic", spec: "Nissan NS-3", cap: 7.0, km: 40000, re: /xtronic|cvt|ns[ -]?3/, brands: ["nissan", "mitsubishi", "infiniti", "subaru"] },
    { id: "ecvt", n: "Huile e-CVT Toyota", spec: "Toyota ATF WS", cap: 3.5, km: 100000, re: /e[ -]?cvt|hybrid|hybride|hev/, brands: ["toyota", "lexus", "suzuki", "honda"] },
    { id: "edc", n: "Huile EDC / DC4", spec: "Renault BOT 350 M3", cap: 5.0, km: 60000, re: /\bedc\b|dc4/, brands: ["renault", "dacia", "alpine", "nissan"] },
    { id: "ev-red", n: "Huile réducteur EV", spec: "Huile réducteur constructeur", cap: 1.2, km: 120000, re: /réducteur|reducteur|bev|electrique/, brands: [] }
  ];

  var BRAKE = { n: "Liquide de frein", spec: "DOT 4 LV · ISO 4925 classe 6", cap: 0.8, mo: 24, note: "Bas niveau de viscosité exigé par l'ESP et le freinage d'urgence automatique ; un DOT 4 classique dégrade la réponse." };

  var UPDATES = [
    { id: "vin-check", t: "Contrôle d'éligibilité aux campagnes et rappels au VIN", kind: "obligatoire", km: 0, every: 0, cost: 0, min: 20, re: /.*/, brands: [], src: "Procédure atelier · bases officielles", note: "Interroger Rappel Conso, Safety Gate, NHTSA et le portail constructeur avant toute intervention : certaines campagnes sont gratuites et impératives." },
    { id: "ecu-bulletin", t: "Vérification des bulletins de mise à jour calculateur moteur / BSI", kind: "verification", km: 0, every: 60000, cost: 0, min: 30, re: /essence|diesel|hybride|phev|gpl/, brands: [], src: "Bulletins techniques constructeurs", note: "Recherche de TSB/MAJ applicables au numéro de série calculateur ; application gratuite en concession lorsqu'une campagne est ouverte." },
    { id: "hv-isolation", t: "Contrôle isolation HV au mégohmmètre et connectique orange", kind: "verification", km: 60000, every: 60000, cost: 160, min: 60, re: /electrique|fcev|phev|hybride/, brands: [], src: "Procédure sécurité HT", note: "Mesure d'isolement pack, câblage et connecteurs ; consignation et EPI obligatoires avant ouverture." },
    { id: "psa-wetbelt", t: "Contrôle courroie immergée au gabarit constructeur", kind: "obligatoire", km: 0, every: 30000, cost: 120, min: 60, re: /puretech|eb2|ecoboost|courroie humide/, brands: ["peugeot", "citroen", "ds", "opel", "fiat", "alfa-romeo", "jeep", "ford", "lancia"], src: "Bulletin Stellantis EB2 / Ford EcoBoost", note: "Mesure de largeur et recherche de débris dans le carter : toute dérive impose le remplacement immédiat du kit et de la crépine." },
    { id: "psa-inj-ecu", t: "MAJ calculateur injection — stratégie anti-dilution", kind: "obligatoire", km: 0, every: 0, cost: 0, min: 60, re: /puretech|eb2|vtec|l15|skyactiv|tce|ecoboost|tsi|tfsi/, brands: [], src: "Campagne constructeur injection directe", note: "Reprogrammation gratuite en concession, à faire avant toute remise en service après un épisode de dilution." },
    { id: "psa-dv5-chain", t: "Contrôle allongement chaîne AAC 7 mm · kit 8 mm selon VIN", kind: "obligatoire", km: 0, every: 30000, cost: 140, min: 90, re: /bluehdi|dv5|chaine 7mm/, brands: ["peugeot", "citroen", "ds", "opel", "toyota"], src: "Campagne Stellantis DV5", note: "Passage en chaîne renforcée 8 mm avec galets et tendeur neufs dès que le gabarit est hors tolérance." },
    { id: "psa-scr", t: "MAJ calculateur SCR + contrôle dosage urée", kind: "obligatoire", km: 0, every: 30000, cost: 150, min: 60, re: /bluehdi|dv5|dw10|tdi|om65|dci|ecoblue|crdi|multijet|jtd/, brands: [], src: "Campagnes SCR multi-constructeurs", note: "Contrôle de la concentration au réfractomètre, du dosage injecteur et des capteurs NOx amont/aval." },
    { id: "vag-dsg", t: "MAJ TCU DSG + adaptation embrayages", kind: "obligatoire", km: 0, every: 60000, cost: 0, min: 90, re: /dsg|s[ -]?tronic|dq ?(200|250|381|500)/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra"], src: "TSB VAG DSG", note: "Reprogrammation mécatronique puis adaptation des points de léchage ; vidange d'huile DSG au même passage." },
    { id: "vag-chain", t: "Contrôle tension chaîne et déphaseurs EA888", kind: "verification", km: 60000, every: 60000, cost: 120, min: 60, re: /tsi|tfsi|ea888/, brands: ["volkswagen", "audi", "skoda", "seat", "cupra"], src: "TSB VAG EA888", note: "Écoute à froid et lecture de corrélation vilo/AAC ; remplacement tendeur et guides si dérive." },
    { id: "bmw-egr", t: "Rappel refroidisseur EGR — contrôle et remplacement", kind: "obligatoire", km: 0, every: 0, cost: 0, min: 360, re: /b47|b57|n47|tdi|diesel|cr\b/, brands: ["bmw", "mini"], src: "Rappel BMW · NHTSA · KBA", note: "Vérifier l'éligibilité au VIN : fuite de glycol dans l'admission avec risque d'incendie, remplacement gratuit." },
    { id: "ford-thermal", t: "MAJ gestion thermique + contrôle circuit LDR EcoBoost", kind: "obligatoire", km: 0, every: 30000, cost: 130, min: 90, re: /ecoboost|fox|dragon/, brands: ["ford"], src: "TSB Ford EcoBoost", note: "Mise sous pression à chaud et recherche d'intrusion de LDR ; reprogrammation de la stratégie de refroidissement." },
    { id: "hk-iccu", t: "Remplacement ICCU + MAJ logiciel de charge E-GMP", kind: "obligatoire", km: 0, every: 0, cost: 0, min: 480, re: /e[ -]?gmp|iccu/, brands: ["hyundai", "kia", "genesis"], src: "Rappel E-GMP · NHTSA", note: "Campagne gratuite : ICCU et fusible haute tension, puis essai de charge AC et DC instrumenté." },
    { id: "hk-lspi", t: "MAJ KSDS anti-LSPI + analyse huile Theta II", kind: "obligatoire", km: 0, every: 15000, cost: 180, min: 90, re: /g4f|theta|t[ -]?gdi/, brands: ["hyundai", "kia"], src: "Campagne Theta II KSDS", note: "Détection vibreur de cliquetis et analyse des limailles ; moteur échange sous conditions de campagne." },
    { id: "meb-sw", t: "MAJ ID.Software / ICAS + contrôle veille 12 V", kind: "obligatoire", km: 0, every: 30000, cost: 0, min: 120, re: /\bmeb\b|app ?(310|550)/, brands: ["volkswagen", "audi", "skoda", "cupra", "ford"], src: "Campagne MEB", note: "Mise à jour en concession puis mesure du courant de repos après endormissement complet des calculateurs." },
    { id: "ren-charger", t: "Contrôle chargeur Caméléon et broches Type 2", kind: "verification", km: 30000, every: 30000, cost: 110, min: 60, re: /cameleon/, brands: ["renault", "alpine"], src: "Campagne Renault Zoe", note: "Inspection des broches, mesure de température en charge AC 22 kW et contrôle du refroidissement du chargeur." },
    { id: "toy-hev-vent", t: "Nettoyage ventilation pack hybride + filtre", kind: "verification", km: 30000, every: 30000, cost: 130, min: 60, re: /hybrid|hybride|hev|e[ -]?cvt/, brands: ["toyota", "lexus", "suzuki", "honda"], src: "Retour terrain Toyota HEV", note: "Encrassement de la ventilation : perte de puissance hybride et cyclage anormal, nettoyage du filtre et des gaines." },
    { id: "nissan-soh", t: "MAJ BMS + lecture SOH et delta cellules", kind: "verification", km: 30000, every: 30000, cost: 140, min: 60, re: /leaf|ariya/, brands: ["nissan", "infiniti"], src: "Retour terrain Nissan EV", note: "Contrôle du bridage de charge rapide et de la dégradation des modules, mise à jour de la gestion batterie." },
    { id: "tesla-mcu", t: "Contrôle usure eMMC · upgrade MCU selon état", kind: "verification", km: 60000, every: 60000, cost: 1500, min: 300, re: /\bmcu|autopilot|\bfsd\b|plaid/, brands: ["tesla"], src: "Rappel Tesla MCU · NHTSA", note: "Lecture de l'usure mémoire puis remplacement ou passage MCU2 avec restauration de la configuration." },
    { id: "jlr-chain", t: "Contrôle allongement chaîne Ingenium côté boîte", kind: "verification", km: 60000, every: 60000, cost: 160, min: 120, re: /ingenium/, brands: ["jaguar", "land-rover"], src: "TSB JLR Ingenium", note: "Écoute à froid côté tablier et corrélation vilo/AAC ; accès par dépose de boîte selon version." },
    { id: "honda-dilution", t: "Vidange rapprochée anti-dilution 1.5 VTEC Turbo", kind: "obligatoire", km: 0, every: 10000, cost: 95, min: 40, re: /l15|vtec/, brands: ["honda", "acura"], src: "TSB Honda 1.5T", note: "Trajets courts à froid : niveau qui monte et odeur essence, vidange tous les 10 000 km et MAJ stratégie injection." },
    { id: "subaru-chain", t: "Contrôle tension chaîne Boxer", kind: "verification", km: 60000, every: 60000, cost: 130, min: 90, re: /fb2|fa2|cb1|boxer/, brands: ["subaru", "toyota"], src: "Protocole atelier Subaru", note: "Contrôle du tendeur et des guides, écoute à froid moteur horizontal." },
    { id: "mazda-carbon", t: "Contrôle calamine admission Skyactiv", kind: "verification", km: 60000, every: 60000, cost: 180, min: 120, re: /skyactiv/, brands: ["mazda"], src: "Protocole atelier Mazda", note: "Injection directe : décalaminage par walnut blasting si ralenti instable et ratés à froid." },
    { id: "ppe-ht", t: "Contrôle contacteurs HT et circuit de précharge 800 V", kind: "verification", km: 60000, every: 60000, cost: 190, min: 120, re: /\bppe\b|\bj1\b|800 ?v|e[ -]?gmp/, brands: ["audi", "porsche", "hyundai", "kia", "genesis", "xiaomi", "xpeng", "zeekr"], src: "TSB PPE / J1 / E-GMP", note: "Mesure d'isolement au mégohmmètre, contrôle du refroidissement du connecteur DC et essai de charge rapide." },
    { id: "ev-brake-corr", t: "Contrôle corrosion disques — faible sollicitation EV", kind: "verification", km: 30000, every: 30000, cost: 60, min: 45, re: /electrique|hybride|hev/, brands: [], src: "Protocole atelier EV", note: "Freinage régénératif : disques peu sollicités, contrôle de corrosion et de mobilité des étriers." },
    { id: "cn-turbo-verify", t: "Contrôle turbo, jeu et calage variable", kind: "verification", km: 30000, every: 30000, cost: 140, min: 90, re: /sqrf|sqre|sqrd|gw4|jlh|bhe|15t/, brands: ["chery", "gwm", "geely", "omoda", "jaecoo", "mg", "ssangyong"], src: "Protocole atelier turbos Chine", note: "Intervalles courts : contrôle du jeu axial, de la wastegate et de la propreté de la crépine." }
  ];

  function hay(e) {
    return norm(e.label + " " + e.code + " " + e.feed + " " + e.dist + " " + e.fuel + " " + e.brandName + " " + e.tech + " " + e.seg);
  }
  function pick(list, e) {
    var h = hay(e), brand = e.brand, best = null;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p.re.test(h)) continue;
      var brandOk = !p.brands || !p.brands.length || p.brands.indexOf(brand) >= 0;
      if (brandOk) return p;
      if (!best) best = p;
    }
    return best;
  }
  function thermal(e) { return !e.ev; }

  function spec(e) {
    var h = hay(e), isTh = thermal(e);
    var oil = isTh ? pick(OILS, e) : null;
    var cool = isTh ? pick(COOLANTS, e) : COOLANTS[COOLANTS.length - 1];
    var gb = pick(GEARBOX, e);
    if (!gb) {
      gb = e.ev
        ? { id: "ev-red", n: "Huile réducteur EV", spec: "Huile réducteur constructeur", cap: 1.2, km: 120000 }
        : { id: "manual", n: "Huile boîte manuelle", spec: "75W80 API GL-4 constructeur", cap: 2.0, km: 120000 };
    }
    var ups = [];
    UPDATES.forEach(function (u) {
      if (!u.re.test(h)) return;
      if (u.brands && u.brands.length && u.brands.indexOf(e.brand) < 0) return;
      if (u.id === "hk-iccu" && !e.ev) return;
      if (u.id === "meb-sw" && !e.ev) return;
      if (u.id === "tesla-mcu" && !e.ev) return;
      if (u.id === "ppe-ht" && !e.ev && !e.hev) return;
      if (u.id === "toy-hev-vent" && !e.hev) return;
      if (u.id === "nissan-soh" && !e.ev) return;
      if (u.id === "hv-isolation" && !e.ev && !e.hev) return;
      ups.push(u);
    });
    return {
      engine: e, thermal: isTh,
      oil: oil, coolant: cool, gearbox: gb, brake: BRAKE,
      updates: ups,
      mandatory: ups.filter(function (u) { return u.kind === "obligatoire"; }),
      checks: ups.filter(function (u) { return u.kind === "verification"; })
    };
  }

  function oilLabel(o) {
    if (!o) return "Huile réducteur constructeur";
    return o.visco + " · " + o.spec + (o.acea && o.acea !== "—" ? " · " + o.acea : "");
  }
  function coolLabel(c) { return c.spec + " · " + c.tech + " · " + c.color; }

  var basePlan = null;
  function wrapPlan() {
    if (!window.Engine || typeof Engine.plan !== "function" || Engine.__fluidPlan) return;
    basePlan = Engine.plan;
    Engine.plan = function (eng, use) {
      var p = basePlan(eng, use);
      var F = spec(eng);
      p.fluids = F;
      p.updates = F.updates;
      var factor = use && use.sev === "severe" ? 0.6 : use && use.sev === "mixte" ? 0.8 : 1;

      p.schedule.forEach(function (s) {
        s.ops.forEach(function (o) {
          if (o.code === "oil" && F.oil) {
            o.name = "Vidange huile moteur — " + oilLabel(F.oil) + " · " + F.oil.cap + " L";
            o.note = F.oil.hint + " · " + F.oil.note;
          }
          if (o.code === "oilf" && F.oil) o.note = "Filtre à huile d'origine ou équivalence " + F.oil.spec;
          if (o.code === "cool" && F.coolant) {
            o.name = "Liquide de refroidissement — " + coolLabel(F.coolant) + " · " + F.coolant.cap + " L";
            o.note = F.coolant.hint + " · " + F.coolant.note;
          }
          if (o.code === "packcool" && F.coolant) {
            o.name = "LDR circuit pack HV — " + F.coolant.spec + " basse conductivité · " + F.coolant.cap + " L";
            o.note = "Circuit haute tension distinct : purge sous vide, conductivité contrôlée.";
          }
          if (o.code === "brake") {
            o.name = "Liquide de frein — " + BRAKE.spec + " · " + BRAKE.cap + " L";
            o.note = BRAKE.note;
          }
          if (o.code === "gbox" || o.code === "reducer") {
            o.name = (o.code === "reducer" ? "Vidange réducteur" : "Vidange boîte") + " — " + F.gearbox.spec + " · " + F.gearbox.cap + " L";
            o.note = F.gearbox.n + " · intervalle préconisé " + nf(F.gearbox.km) + " km";
          }
          if (o.code === "fuel" && F.oil) o.note = "Filtre à carburant diesel : purge et amorçage selon procédure " + F.oil.spec;
          if (o.code === "spark" && F.oil) o.note = "Bougies d'origine, indice thermique constructeur · couple de serrage contrôlé";
        });
      });

      function nearest(km) {
        for (var i = 0; i < p.schedule.length; i++) { if (p.schedule[i].km >= km) return p.schedule[i]; }
        return p.schedule[p.schedule.length - 1];
      }
      function push(step, op) {
        for (var i = 0; i < step.ops.length; i++) { if (step.ops[i].code === op.code) return; }
        step.ops.push(op);
      }

      F.updates.forEach(function (u) {
        var due = Math.max(0, Math.round(u.km * factor / 5000) * 5000);
        var every = u.every ? Math.max(5000, Math.round(u.every * factor / 5000) * 5000) : 0;
        var targets = [];
        if (due === 0) {
          targets.push(p.schedule[0]);
          if (every) p.schedule.forEach(function (s) { if (s.km > p.schedule[0].km && s.km % every === 0) targets.push(s); });
        } else {
          targets.push(nearest(due));
          if (every) p.schedule.forEach(function (s) { if (s.km > due && (s.km - due) % every === 0) targets.push(s); });
        }
        targets.forEach(function (s) {
          if (!s) return;
          push(s, {
            code: "UP-" + u.id,
            name: (u.kind === "obligatoire" ? "MISE À JOUR OBLIGATOIRE — " : "Vérification préconisée — ") + u.t,
            cost: u.cost, min: u.min,
            crit: u.kind === "obligatoire", rev: u.kind === "obligatoire",
            note: u.src + " · " + u.note
          });
        });
      });

      if (F.oil && F.oil.severe && use && use.sev === "severe") {
        var sevStep = Math.max(5000, Math.round(F.oil.severe / 5000) * 5000);
        p.schedule.forEach(function (s) {
          if (s.km % sevStep !== 0) return;
          push(s, { code: "oil", name: "Vidange huile moteur — " + oilLabel(F.oil) + " · " + F.oil.cap + " L", cost: 85, min: 30, crit: false, rev: false, note: F.oil.hint + " · usage sévère : intervalle réduit" });
          push(s, { code: "oilf", name: "Filtre à huile", cost: 18, min: 10, crit: false, rev: false });
        });
      }

      p.schedule.forEach(function (s) {
        s.ops.sort(function (a, b) {
          var pa = String(a.code).indexOf("UP-") === 0 ? 0 : 1;
          var pb = String(b.code).indexOf("UP-") === 0 ? 0 : 1;
          return pa - pb;
        });
        s.cost = s.ops.reduce(function (t, o) { return t + o.cost; }, 0);
        s.min = s.ops.reduce(function (t, o) { return t + o.min; }, 0);
        s.crit = s.ops.some(function (o) { return o.crit; });
      });
      p.schedule.sort(function (a, b) { return a.km - b.km; });
      p.total = p.schedule.reduce(function (t, s) { return t + s.cost; }, 0);
      p.mins = p.schedule.reduce(function (t, s) { return t + s.min; }, 0);
      var kmY = Math.max(1000, (use && use.km) || 15000);
      p.perYear = Math.round(p.total / Math.max(1, 200000 / kmY));
      p.per1000 = Math.round(p.total / 200);
      p.mandatoryCount = F.mandatory.length;
      return p;
    };
    Engine.__fluidPlan = true;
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

  function report(p) {
    var F = p.fluids, e = p.engine, L = [];
    L.push("FLUIDES & NORMES — " + e.brandName + " " + e.modelName + " · " + e.label + " " + e.hp + " ch (" + e.code + ")");
    if (F.oil) {
      L.push("Huile moteur : " + oilLabel(F.oil) + " · " + F.oil.cap + " L · " + nf(F.oil.km) + " km / " + F.oil.mo + " mois (sévère " + nf(F.oil.severe) + " km)");
      L.push("  équivalence : " + F.oil.hint);
      L.push("  " + F.oil.note);
    } else {
      L.push("Pas d'huile moteur (véhicule électrique) — réducteur : " + F.gearbox.spec + " · " + F.gearbox.cap + " L");
    }
    L.push("Liquide de refroidissement : " + coolLabel(F.coolant) + " · " + F.coolant.cap + " L · " + nf(F.coolant.km) + " km / " + F.coolant.mo + " mois");
    L.push("  " + F.coolant.note);
    L.push("Boîte / transmission : " + F.gearbox.n + " · " + F.gearbox.spec + " · " + F.gearbox.cap + " L · " + nf(F.gearbox.km) + " km");
    L.push("Freinage : " + BRAKE.spec + " · " + BRAKE.cap + " L · " + BRAKE.mo + " mois");
    L.push("");
    L.push("MISES À JOUR OBLIGATOIRES (" + F.mandatory.length + ")");
    F.mandatory.forEach(function (u) {
      L.push("• " + u.t + " — " + (u.km ? "à " + nf(u.km) + " km" : "dès la prise en charge") + (u.every ? " puis tous les " + nf(u.every) + " km" : ""));
      L.push("    " + u.src + " · " + u.note);
    });
    L.push("");
    L.push("VÉRIFICATIONS PRÉCONISÉES (" + F.checks.length + ")");
    F.checks.forEach(function (u) {
      L.push("• " + u.t + " — " + nf(u.km) + " km puis tous les " + nf(u.every) + " km");
      L.push("    " + u.src + " · " + u.note);
    });
    return L.join("\n");
  }

  function fluidsCard(p) {
    var F = p.fluids, h = [];
    h.push('<div class="card" id="fl-fluids"><div class="row"><h2>🛢 Fluides & normes constructeur</h2><div class="sp"></div>');
    h.push('<span class="pill ' + (F.thermal ? "" : "on") + '">' + (F.thermal ? "Moteur thermique" : "Électrique") + '</span>');
    h.push('<button class="btn sm ghost" data-fl="copy">📋 Copier la fiche</button>');
    h.push('<button class="btn sm ghost" data-fl="txt">⬇️ .txt</button></div>');
    h.push('<div class="grid g2" style="margin-top:.7rem">');
    if (F.oil) {
      h.push('<div class="card" style="margin:0;border-color:#ffb020"><h3>🛢 Huile moteur</h3>');
      h.push('<p style="font-size:1.05rem;margin-top:.35rem"><b>' + esc(F.oil.visco) + '</b> · ' + esc(F.oil.spec) + '</p>');
      h.push('<div class="row" style="margin-top:.3rem"><span class="tag a">' + esc(F.oil.acea) + '</span><span class="tag">' + F.oil.cap + ' L</span><span class="tag c">' + nf(F.oil.km) + ' km / ' + F.oil.mo + ' mois</span><span class="tag r">sévère ' + nf(F.oil.severe) + ' km</span></div>');
      h.push('<p class="mut" style="margin-top:.4rem">Équivalence : ' + esc(F.oil.hint) + '</p>');
      h.push('<p class="mut" style="margin-top:.25rem">' + esc(F.oil.note) + '</p></div>');
    } else {
      h.push('<div class="card" style="margin:0;border-color:#12e3b2"><h3>⚡ Pas d\'huile moteur</h3>');
      h.push('<p class="mut" style="margin-top:.35rem">Véhicule électrique : réducteur à rapport fixe, huile dédiée constructeur.</p>');
      h.push('<p style="margin-top:.3rem"><b>' + esc(F.gearbox.spec) + '</b> · ' + F.gearbox.cap + ' L · ' + nf(F.gearbox.km) + ' km</p></div>');
    }
    h.push('<div class="card" style="margin:0;border-color:#31d0ff"><h3>❄ Liquide de refroidissement</h3>');
    h.push('<p style="font-size:1.05rem;margin-top:.35rem"><b>' + esc(F.coolant.spec) + '</b></p>');
    h.push('<div class="row" style="margin-top:.3rem"><span class="tag c">' + esc(F.coolant.tech) + '</span><span class="tag">' + esc(F.coolant.color) + '</span><span class="tag">' + F.coolant.cap + ' L</span><span class="tag c">' + nf(F.coolant.km) + ' km / ' + F.coolant.mo + ' mois</span></div>');
    h.push('<p class="mut" style="margin-top:.4rem">Référence : ' + esc(F.coolant.hint) + '</p>');
    h.push('<p class="mut" style="margin-top:.25rem">' + esc(F.coolant.note) + '</p></div>');
    h.push('<div class="card" style="margin:0;border-color:#a06bff"><h3>🔧 Boîte / transmission</h3>');
    h.push('<p style="margin-top:.35rem"><b>' + esc(F.gearbox.spec) + '</b></p>');
    h.push('<div class="row" style="margin-top:.3rem"><span class="tag v">' + esc(F.gearbox.n) + '</span><span class="tag">' + F.gearbox.cap + ' L</span><span class="tag c">' + nf(F.gearbox.km) + ' km</span></div>');
    h.push('<p class="mut" style="margin-top:.4rem">Vidange, filtre ou crépine et adaptation selon procédure constructeur.</p></div>');
    h.push('<div class="card" style="margin:0;border-color:#ff4d5e"><h3>🛑 Liquide de frein</h3>');
    h.push('<p style="margin-top:.35rem"><b>' + esc(BRAKE.spec) + '</b></p>');
    h.push('<div class="row" style="margin-top:.3rem"><span class="tag r">' + BRAKE.cap + ' L</span><span class="tag c">' + BRAKE.mo + ' mois</span></div>');
    h.push('<p class="mut" style="margin-top:.4rem">' + esc(BRAKE.note) + '</p></div>');
    h.push('</div></div>');
    return h.join("");
  }

  function updatesCard(p) {
    var F = p.fluids, h = [];
    h.push('<div class="card" id="fl-updates"><div class="row"><h2>📣 Mises à jour obligatoires & vérifications</h2><div class="sp"></div>');
    h.push('<span class="pill ' + (F.mandatory.length ? "off" : "on") + '">' + F.mandatory.length + ' obligatoire(s)</span>');
    h.push('<span class="pill">' + F.checks.length + ' vérification(s)</span></div>');
    h.push('<p class="mut">Campagnes logiciel, contrôles VIN et vérifications imposés par le constructeur pour cette motorisation exacte, intégrés aux échéances du plan ci-dessous.</p>');
    if (F.mandatory.length) {
      h.push('<div style="margin-top:.7rem">');
      F.mandatory.forEach(function (u) {
        h.push('<div class="step big"><div class="row" style="justify-content:space-between"><b>' + esc(u.t) + '</b>');
        h.push('<span class="tag r">' + (u.km ? nf(u.km) + ' km' : "dès la prise en charge") + '</span></div>');
        h.push('<div class="row" style="margin-top:.3rem"><span class="tag a">' + esc(u.src) + '</span>');
        if (u.every) h.push('<span class="tag c">puis tous les ' + nf(u.every) + ' km</span>');
        h.push('<span class="tag">' + (u.cost ? nf(u.cost) + ' €' : "campagne gratuite") + '</span><span class="tag">' + u.min + ' min</span></div>');
        h.push('<p class="mut" style="margin-top:.35rem">' + esc(u.note) + '</p></div>');
      });
      h.push('</div>');
    }
    if (F.checks.length) {
      h.push('<div style="margin-top:.7rem">');
      F.checks.forEach(function (u) {
        h.push('<div class="step mid"><div class="row" style="justify-content:space-between"><b>' + esc(u.t) + '</b>');
        h.push('<span class="tag a">' + nf(u.km) + ' km</span></div>');
        h.push('<div class="row" style="margin-top:.3rem"><span class="tag c">' + esc(u.src) + '</span><span class="tag">tous les ' + nf(u.every) + ' km</span><span class="tag">' + nf(u.cost) + ' €</span></div>');
        h.push('<p class="mut" style="margin-top:.35rem">' + esc(u.note) + '</p></div>');
      });
      h.push('</div>');
    }
    h.push('</div>');
    return h.join("");
  }

  function drawerCard(p) {
    var F = p.fluids, h = [];
    h.push('<div class="card" style="margin:.7rem 0;border-color:#ffb020"><h3>🛢 Fluides du véhicule sélectionné</h3>');
    if (F.oil) h.push('<p style="margin-top:.35rem"><b>Huile</b> — ' + esc(oilLabel(F.oil)) + ' · ' + F.oil.cap + ' L · ' + nf(F.oil.km) + ' km</p>');
    else h.push('<p style="margin-top:.35rem"><b>Réducteur</b> — ' + esc(F.gearbox.spec) + ' · ' + F.gearbox.cap + ' L</p>');
    h.push('<p style="margin-top:.25rem"><b>LDR</b> — ' + esc(coolLabel(F.coolant)) + ' · ' + F.coolant.cap + ' L</p>');
    h.push('<p style="margin-top:.25rem"><b>Boîte</b> — ' + esc(F.gearbox.spec) + ' · ' + nf(F.gearbox.km) + ' km</p>');
    h.push('<p style="margin-top:.25rem"><b>Frein</b> — ' + esc(BRAKE.spec) + ' · ' + BRAKE.mo + ' mois</p>');
    if (F.mandatory.length) {
      h.push('<h4 style="margin-top:.5rem">Mises à jour obligatoires</h4><ul style="padding-left:1.1rem;font-size:.84rem">');
      F.mandatory.forEach(function (u) { h.push('<li style="margin:.2rem 0">' + esc(u.t) + ' <span class="mut">· ' + esc(u.src) + '</span></li>'); });
      h.push('</ul>');
    }
    if (F.checks.length) {
      h.push('<h4 style="margin-top:.4rem">Vérifications préconisées</h4><ul style="padding-left:1.1rem;font-size:.84rem">');
      F.checks.forEach(function (u) { h.push('<li style="margin:.2rem 0">' + esc(u.t) + ' <span class="mut">· ' + nf(u.km) + ' km puis ' + nf(u.every) + ' km</span></li>'); });
      h.push('</ul>');
    }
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
  function download(name, txt) {
    var b = new Blob([txt], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function currentPlan() {
    if (!window.App || !App.engines) return null;
    var e = App.engines()[0];
    if (!e) return null;
    if (App.plan && App.plan.engine && App.plan.engine.key === e.key) return App.plan;
    return Engine.plan(e, App.use || { km: 15000, sev: "normale", clim: "tempere" });
  }

  function mount() {
    var main = document.querySelector("main");
    if (!main || !window.App) return;
    if (document.getElementById("fl-fluids")) return;
    if (App.view !== "care" && !(App.view === "bench" && App.ready && App.ready())) return;
    var p = currentPlan();
    if (!p) return;
    var wrap = document.createElement("div");
    wrap.innerHTML = fluidsCard(p) + updatesCard(p);
    var anchor = main.querySelector(".rail");
    var host = anchor ? anchor.closest(".card") : null;
    if (host && host.nextSibling) main.insertBefore(wrap, host.nextSibling);
    else if (main.firstChild && main.firstChild.nextSibling) main.insertBefore(wrap, main.firstChild.nextSibling);
    else main.appendChild(wrap);
  }

  var attached = false;
  function attach() {
    wrapPlan();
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
      var p = currentPlan();
      if (!p) return;
      var w = document.createElement("div");
      w.innerHTML = drawerCard(p);
      if (!w.firstChild) return;
      var anchor = dw.querySelector(".card");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(w.firstChild, anchor);
      else dw.appendChild(w.firstChild);
    };

    document.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest("[data-fl]") : null;
      if (!el) return;
      var k = el.getAttribute("data-fl");
      var p = currentPlan();
      if (!p) { toast("Sélectionnez un véhicule complet", "warn"); return; }
      if (k === "copy") {
        copyText(report(p)).then(function (ok) { toast(ok ? "📋 Fiche fluides & campagnes copiée" : "Copie indisponible", ok ? "ok" : "bad"); });
      } else if (k === "txt") {
        download("fluides-" + DATA.slug(p.engine.brandName + "-" + p.engine.modelName) + ".txt", report(p));
        toast("⬇️ Fiche fluides téléchargée", "ok");
      }
    });

    mount();
  }

  wrapPlan();

  return {
    OILS: OILS, COOLANTS: COOLANTS, GEARBOX: GEARBOX, BRAKE: BRAKE, UPDATES: UPDATES,
    spec: spec, attach: attach, mount: mount, report: report,
    oilLabel: oilLabel, coolLabel: coolLabel,
    stats: function () { return { oils: OILS.length, coolants: COOLANTS.length, gearbox: GEARBOX.length, updates: UPDATES.length }; }
  };
})();
