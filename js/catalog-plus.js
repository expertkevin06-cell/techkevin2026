"use strict";
/* ══════════════════════════════════════════════════════════════════════
   EXTENSION MÉGA-BASE · modèles, motorisations et puissances réelles
   S'applique au chargement, avant tech.js et engine.js, de façon
   idempotente : les index de propriété et de corrélation voient la base
   complète. Aucune donnée existante n'est écrasée.
   ══════════════════════════════════════════════════════════════════════ */
var CatalogPlus = (function () {
  var norm = DATA.norm, slug = DATA.slug;
  var FC = { E: "Essence", D: "Diesel", H: "Hybride", P: "PHEV", V: "Électrique", G: "GPL" };
  var added = { brands: 0, models: 0, engines: 0 };

  function motor(s) {
    var p = s.split("|");
    return {
      l: p[0], f: FC[p[1]] || p[1], d: +p[2], hp: +p[3],
      kw: Math.round(+p[3] / 1.35962), nm: +p[4], code: p[5],
      y0: +p[6], y1: +p[7], dist: p[8], feed: p[9]
    };
  }

  var PLUS = [
    ["Renault", "fr", [
      ["Kadjar", 2018, 2022, "SUV compact", "1.3 TCe|E|1332|140|240|H5Ht|2018|2022|Chaîne|Turbo DI;1.3 TCe|E|1332|160|270|H5Ht|2018|2022|Chaîne|Turbo DI;1.5 Blue dCi|D|1461|115|260|K9K|2018|2022|Courroie|CR"],
      ["Talisman", 2018, 2022, "Berline", "1.3 TCe|E|1332|160|270|H5Ht|2018|2022|Chaîne|Turbo DI;1.6 TCe|E|1618|200|260|M5Mt|2018|2020|Chaîne|Turbo DI;2.0 Blue dCi|D|1997|160|360|M9R|2018|2022|Chaîne|CR"],
      ["Koleos II", 2018, 2024, "SUV familial", "2.0 Blue dCi|D|1997|150|340|M9R|2018|2024|Chaîne|CR;2.0 Blue dCi|D|1997|185|380|M9R|2019|2024|Chaîne|CR"],
      ["Twingo III", 2018, 2024, "Citadine", "1.0 SCe|E|999|75|95|B4D|2018|2024|Chaîne|Atmo;0.9 TCe|E|898|90|135|H4Bt|2018|2020|Chaîne|Turbo;Electric|V|22|82|160|5AQ|2020|2024|Réducteur|BEV"],
      ["Clio IV", 2018, 2020, "Citadine", "0.9 TCe|E|898|90|135|H4Bt|2018|2020|Chaîne|Turbo;1.5 dCi|D|1461|90|220|K9K|2018|2020|Courroie|CR;1.2 TCe RS|E|1197|120|190|H5Ft|2018|2019|Chaîne|Turbo DI"],
      ["Master III", 2018, 2027, "Utilitaire", "2.3 dCi|D|2299|135|340|M9T|2018|2027|Chaîne|CR;2.3 dCi|D|2299|165|380|M9T|2018|2027|Chaîne|CR;E-Tech|V|52|76|225|5AQ|2022|2027|Réducteur|BEV"]
    ]],
    ["Peugeot", "fr", [
      ["308 II", 2018, 2021, "Compacte", "1.2 PureTech|E|1199|130|230|EB2DTS|2018|2021|Courroie humide|Turbo DI;1.6 BlueHDi|D|1560|120|300|DV6FC|2018|2020|Courroie|CR;1.5 BlueHDi|D|1499|130|300|DV5R|2018|2021|Chaîne 7mm|CR;1.6 GTi|E|1598|270|330|EP6CDTX|2018|2020|Chaîne|Turbo DI"],
      ["2008 I", 2018, 2019, "SUV urbain", "1.2 PureTech|E|1199|110|205|EB2DT|2018|2019|Courroie humide|Turbo DI;1.6 BlueHDi|D|1560|100|254|DV6FC|2018|2019|Courroie|CR"],
      ["5008 I", 2018, 2024, "SUV 7 places", "1.2 PureTech|E|1199|130|230|EB2DTS|2018|2024|Courroie humide|Turbo DI;1.5 BlueHDi|D|1499|130|300|DV5R|2018|2024|Chaîne 7mm|CR"],
      ["Partner III", 2018, 2027, "Ludospace", "1.5 BlueHDi|D|1499|100|250|DV5R|2018|2025|Chaîne 7mm|CR;1.5 BlueHDi|D|1499|130|300|DV5R|2018|2025|Chaîne 7mm|CR;e-Partner|V|50|136|260|ZKX|2021|2027|Réducteur|BEV"],
      ["Expert III", 2018, 2027, "Utilitaire", "2.0 BlueHDi|D|1997|120|340|DW10FD|2018|2027|Courroie|CR;2.0 BlueHDi|D|1997|180|400|DW10FC|2018|2027|Courroie|CR;e-Expert|V|75|136|260|ZKX|2021|2027|Réducteur|BEV"]
    ]],
    ["Citroën", "fr", [
      ["C4 II", 2018, 2020, "Compacte", "1.2 PureTech|E|1199|130|230|EB2DTS|2018|2020|Courroie humide|Turbo DI;1.5 BlueHDi|D|1499|120|300|DV5R|2018|2020|Chaîne 7mm|CR"],
      ["C4 Cactus", 2018, 2020, "Crossover", "1.2 PureTech|E|1199|110|205|EB2DT|2018|2020|Courroie humide|Turbo DI;1.5 BlueHDi|D|1499|100|250|DV5R|2018|2020|Chaîne 7mm|CR"],
      ["SpaceTourer", 2018, 2027, "Van", "2.0 BlueHDi|D|1997|150|370|DW10FD|2018|2027|Courroie|CR;2.0 BlueHDi|D|1997|180|400|DW10FC|2018|2027|Courroie|CR;ë-SpaceTourer|V|75|136|260|ZKX|2021|2027|Réducteur|BEV"],
      ["Ami", 2020, 2027, "Quadricycle", "Electric 6|V|6|8|42|AMI|2020|2027|Réducteur|BEV"]
    ]],
    ["Dacia", "fr", [
      ["Sandero II", 2018, 2020, "Citadine", "0.9 TCe|E|898|90|135|H4Bt|2018|2020|Chaîne|Turbo;1.5 dCi|D|1461|90|220|K9K|2018|2020|Courroie|CR"],
      ["Lodgy", 2018, 2022, "Monospace", "1.5 Blue dCi|D|1461|115|260|K9K|2018|2022|Courroie|CR;1.0 TCe|E|999|100|160|H4Dt|2019|2022|Chaîne|Turbo DI"],
      ["Dokker", 2018, 2021, "Ludospace", "1.5 Blue dCi|D|1461|95|220|K9K|2018|2021|Courroie|CR;1.0 SCe|E|999|75|95|B4D|2018|2021|Chaîne|Atmo"]
    ]],
    ["Volkswagen", "eu", [
      ["Golf VII", 2018, 2020, "Compacte", "1.0 TSI|E|999|110|200|DKZ|2018|2020|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2018|2020|Courroie|Turbo DI;2.0 TDI|D|1968|150|340|DFGA|2018|2020|Courroie|CR;2.0 GTI|E|1984|245|370|CHHA|2018|2020|Chaîne|Turbo DI;2.0 R|E|1984|310|400|DJHA|2018|2020|Chaîne|Turbo DI;e-Golf|V|36|136|290|EAZA|2018|2020|Réducteur|BEV"],
      ["Passat B8", 2018, 2023, "Berline break", "1.5 TSI|E|1498|150|250|DPCA|2018|2023|Courroie|Turbo DI;2.0 TDI|D|1968|150|340|DFGA|2018|2023|Courroie|CR;2.0 TDI|D|1968|190|400|DFCA|2018|2023|Courroie|CR;1.4 GTE|P|1395|218|400|DGEB|2018|2023|Courroie|PHEV"],
      ["T-Cross", 2019, 2027, "SUV urbain", "1.0 TSI|E|999|95|175|DKR|2019|2027|Chaîne|Turbo DI;1.0 TSI|E|999|110|200|DKZ|2019|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2019|2027|Courroie|Turbo DI"],
      ["Taigo", 2021, 2027, "SUV coupé", "1.0 TSI|E|999|110|200|DKZ|2021|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2021|2027|Courroie|Turbo DI"],
      ["Touareg III", 2018, 2027, "SUV luxe", "3.0 V6 TDI|D|2967|231|500|DENB|2018|2027|Chaîne|CR V6;3.0 V6 TDI|D|2967|286|600|DENA|2018|2027|Chaîne|CR V6;3.0 eHybrid|P|2995|381|600|EA839|2020|2027|Chaîne|PHEV AWD"],
      ["Caddy V", 2020, 2027, "Ludospace", "1.5 TSI|E|1498|114|220|DPB|2020|2027|Courroie|Turbo DI;2.0 TDI|D|1968|122|320|DSUD|2020|2027|Courroie|CR"],
      ["Arteon", 2018, 2024, "Fastback", "2.0 TSI|E|1984|190|320|DKZA|2018|2024|Chaîne|Turbo DI;2.0 TSI|E|1984|280|350|DNFG|2018|2024|Chaîne|Turbo DI;2.0 TDI|D|1968|200|400|DFHA|2018|2024|Courroie|CR"]
    ]],
    ["Audi", "eu", [
      ["A4 B9", 2018, 2024, "Berline premium", "35 TFSI|E|1984|150|270|DKZA|2018|2024|Chaîne|Turbo DI;40 TDI|D|1968|190|400|DESA|2018|2024|Courroie|CR;45 TFSI|E|1984|245|370|DKNA|2018|2024|Chaîne|Turbo DI"],
      ["Q3 F3", 2018, 2027, "SUV compact", "35 TFSI|E|1498|150|250|DPCA|2018|2027|Courroie|Turbo DI;35 TDI|D|1968|150|340|DFGA|2018|2027|Courroie|CR;45 TFSI e|P|1395|245|400|DGEA|2021|2027|Courroie|PHEV"],
      ["Q5 FY", 2018, 2027, "SUV premium", "40 TDI|D|1968|204|400|DESA|2018|2027|Courroie|CR;45 TFSI|E|1984|265|370|DKNA|2018|2027|Chaîne|Turbo DI;50 TFSI e|P|1984|299|450|DKEA|2019|2027|Chaîne|PHEV"],
      ["Q8 e-tron", 2023, 2027, "SUV EV luxe", "50 quattro|V|95|340|664|EAS|2023|2027|Réducteur|BEV AWD;55 quattro|V|114|408|664|EAT|2023|2027|Réducteur|BEV AWD;SQ8|V|114|503|973|EAU|2023|2027|Réducteur|BEV AWD Tri"],
      ["TT 8S", 2018, 2023, "Coupé sport", "40 TFSI|E|1984|197|320|DKZA|2018|2023|Chaîne|Turbo DI;45 TFSI|E|1984|245|370|DKNA|2018|2023|Chaîne|Turbo DI;TTS|E|1984|320|400|DNFG|2018|2023|Chaîne|Turbo DI"]
    ]],
    ["BMW", "eu", [
      ["Série 5 G30", 2018, 2023, "Berline premium", "520i|E|1998|184|290|B48|2018|2023|Chaîne|Turbo DI;520d|D|1995|190|400|B47|2018|2023|Chaîne|CR;530e|P|1998|292|420|B48|2018|2023|Chaîne|PHEV;M550i|E|4395|530|750|N63|2018|2023|Chaîne|Turbo DI V8"],
      ["X1 U11", 2022, 2027, "SUV compact", "sDrive18i|E|1499|136|230|B38|2022|2027|Chaîne|Turbo DI;sDrive20d|D|1995|163|400|B47|2022|2027|Chaîne|CR;xDrive30e|P|1499|326|494|B38|2022|2027|Chaîne|PHEV AWD;iX1 eDrive20|V|65|204|250|GEN5|2023|2027|Réducteur|BEV"],
      ["X5 G05", 2018, 2027, "SUV luxe", "xDrive30d|D|2993|286|650|B57|2018|2027|Chaîne|CR I6;xDrive45e|P|2998|394|600|B58|2019|2023|Chaîne|PHEV AWD;xDrive50e|P|2998|489|700|B58|2023|2027|Chaîne|PHEV AWD;M60i|E|4395|530|750|S68|2023|2027|Chaîne|Turbo DI V8"],
      ["iX", 2021, 2027, "SUV EV luxe", "xDrive40|V|77|326|630|GEN5|2021|2027|Réducteur|BEV AWD;xDrive50|V|111|523|765|GEN5|2021|2027|Réducteur|BEV AWD;M60|V|111|619|1100|GEN5|2022|2027|Réducteur|BEV AWD"],
      ["i5", 2023, 2027, "Berline EV", "eDrive40|V|84|340|430|GEN6|2023|2027|Réducteur|BEV;M60 xDrive|V|84|601|820|GEN6|2023|2027|Réducteur|BEV AWD"]
    ]],
    ["Mercedes", "eu", [
      ["CLA C118", 2019, 2027, "Coupé compact", "180|E|1332|136|200|M282|2019|2027|Chaîne|Turbo DI;200|E|1332|163|250|M282|2019|2027|Chaîne|Turbo DI;220 d|D|1950|190|400|OM654q|2019|2027|Chaîne|CR;250 e|P|1332|218|350|M282|2020|2027|Chaîne|PHEV;AMG 45 S|E|1991|421|500|M139|2019|2027|Chaîne|Turbo DI"],
      ["GLB X247", 2019, 2027, "SUV 7 places", "200|E|1332|163|250|M282|2019|2027|Chaîne|Turbo DI;200 d|D|1950|150|320|OM654q|2019|2027|Chaîne|CR;250 e|P|1332|218|350|M282|2020|2027|Chaîne|PHEV;EQB 350|V|66|292|520|EATS|2021|2027|Réducteur|BEV AWD"],
      ["GLA H247", 2020, 2027, "SUV urbain", "200|E|1332|163|250|M282|2020|2027|Chaîne|Turbo DI;200 d|D|1950|150|320|OM654q|2020|2027|Chaîne|CR;250 e|P|1332|218|350|M282|2020|2027|Chaîne|PHEV"],
      ["EQS", 2021, 2027, "Berline EV luxe", "450+|V|108|360|568|EVA2|2021|2027|Réducteur|BEV;580 4MATIC|V|108|523|855|EVA2|2021|2027|Réducteur|BEV AWD;AMG 53|V|108|658|950|EVA2|2022|2027|Réducteur|BEV AWD"],
      ["Vito III", 2018, 2027, "Utilitaire", "111 CDI|D|1598|114|270|OM622|2018|2021|Chaîne|CR;116 CDI|D|1950|163|380|OM654|2019|2027|Chaîne|CR;eVito|V|41|116|360|EVS|2020|2027|Réducteur|BEV"]
    ]],
    ["Skoda", "eu", [
      ["Fabia IV", 2021, 2027, "Citadine", "1.0 MPI|E|999|80|93|CHYB|2021|2027|Chaîne|Atmo;1.0 TSI|E|999|95|175|DKRA|2021|2027|Chaîne|Turbo DI;1.0 TSI|E|999|110|200|DKZ|2021|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2021|2027|Courroie|Turbo DI"],
      ["Scala", 2019, 2027, "Compacte", "1.0 TSI|E|999|95|175|DKRA|2019|2027|Chaîne|Turbo DI;1.0 TSI|E|999|110|200|DKZ|2019|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2019|2027|Courroie|Turbo DI"],
      ["Kamiq", 2019, 2027, "SUV urbain", "1.0 TSI|E|999|95|175|DKRA|2019|2027|Chaîne|Turbo DI;1.0 TSI|E|999|110|200|DKZ|2019|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2019|2027|Courroie|Turbo DI"],
      ["Karoq", 2018, 2027, "SUV compact", "1.0 TSI|E|999|110|200|DKZ|2018|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2018|2027|Courroie|Turbo DI;2.0 TDI|D|1968|150|340|DFGA|2018|2027|Courroie|CR"],
      ["Enyaq Coupé", 2022, 2027, "SUV coupé EV", "60|V|58|179|310|APP310|2022|2027|Réducteur|BEV;80|V|77|204|310|APP310|2022|2027|Réducteur|BEV;RS|V|77|340|545|APP310|2023|2027|Réducteur|BEV AWD"]
    ]],
    ["Seat", "eu", [
      ["Ibiza V", 2018, 2027, "Citadine", "1.0 MPI|E|999|80|93|CHYB|2018|2027|Chaîne|Atmo;1.0 TSI|E|999|95|175|DKRA|2018|2027|Chaîne|Turbo DI;1.0 TSI|E|999|110|200|DKZ|2018|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2018|2027|Courroie|Turbo DI"],
      ["Arona", 2018, 2027, "SUV urbain", "1.0 TSI|E|999|95|175|DKRA|2018|2027|Chaîne|Turbo DI;1.0 TSI|E|999|110|200|DKZ|2018|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2018|2027|Courroie|Turbo DI"],
      ["Tarraco", 2019, 2027, "SUV 7 places", "1.5 TSI|E|1498|150|250|DPCA|2019|2027|Courroie|Turbo DI;2.0 TSI|E|1984|190|320|DKZA|2019|2027|Chaîne|Turbo DI;2.0 TDI|D|1968|150|340|DFGA|2019|2027|Courroie|CR;1.4 e-Hybrid|P|1395|245|400|DGEA|2021|2027|Courroie|PHEV"]
    ]],
    ["Cupra", "eu", [
      ["Leon VZ", 2020, 2027, "Compacte sport", "2.0 TSI|E|1984|300|400|DNFG|2020|2027|Chaîne|Turbo DI;2.0 TSI|E|1984|333|420|DNFG|2022|2027|Chaîne|Turbo DI;1.4 e-Hybrid|P|1395|245|400|DGEA|2020|2027|Courroie|PHEV;1.5 eTSI|H|1498|150|250|DPCA|2020|2027|Courroie|MHEV 48V"],
      ["Ateca VZ", 2020, 2027, "SUV sport", "2.0 TSI|E|1984|300|400|DNFG|2020|2027|Chaîne|Turbo DI;1.5 TSI|E|1498|150|250|DPCA|2020|2027|Courroie|Turbo DI;1.4 e-Hybrid|P|1395|245|400|DGEA|2021|2027|Courroie|PHEV"]
    ]],
    ["Opel", "eu", [
      ["Insignia B", 2018, 2022, "Berline", "1.5 Turbo|E|1490|165|250|LFV|2018|2020|Chaîne|Turbo DI;2.0 Turbo|E|1998|260|400|LTG|2018|2020|Chaîne|Turbo DI;1.6 Diesel|D|1598|136|320|B16DTH|2018|2020|Chaîne|CR;2.0 Diesel|D|1956|170|400|B20DTH|2018|2022|Chaîne|CR"],
      ["Crossland", 2020, 2024, "SUV urbain", "1.2 Turbo|E|1199|110|205|EB2DT|2020|2024|Courroie humide|Turbo DI;1.2 Turbo|E|1199|130|230|EB2DTS|2020|2024|Courroie humide|Turbo DI;1.5 Diesel|D|1499|120|300|DV5R|2020|2024|Chaîne 7mm|CR"],
      ["Zafira Life", 2019, 2027, "Van", "2.0 Diesel|D|1997|150|370|DW10FD|2019|2027|Courroie|CR;2.0 Diesel|D|1997|180|400|DW10FC|2019|2027|Courroie|CR;Zafira-e|V|75|136|260|ZKX|2021|2027|Réducteur|BEV"],
      ["Vivaro C", 2019, 2027, "Utilitaire", "2.0 Diesel|D|1997|120|340|DW10FD|2019|2027|Courroie|CR;2.0 Diesel|D|1997|180|400|DW10FC|2019|2027|Courroie|CR;Vivaro-e|V|75|136|260|ZKX|2020|2027|Réducteur|BEV"]
    ]],
    ["Fiat", "eu", [
      ["500 III", 2018, 2024, "Citadine", "1.0 Hybrid|H|999|70|92|FireFly|2020|2024|Courroie|MHEV 12V;1.2|E|1242|69|102|169A4|2018|2021|Courroie|Atmo;Abarth 595|E|1368|165|230|312A1|2018|2024|Courroie|Turbo"],
      ["Doblo III", 2022, 2027, "Ludospace", "1.5 BlueHDi|D|1499|100|250|DV5R|2022|2025|Chaîne 7mm|CR;1.5 BlueHDi|D|1499|130|300|DV5R|2022|2025|Chaîne 7mm|CR;E-Doblo|V|50|136|260|ZKX|2022|2027|Réducteur|BEV"],
      ["Scudo III", 2022, 2027, "Utilitaire", "2.0 BlueHDi|D|1997|145|340|DW10FD|2022|2027|Courroie|CR;2.0 BlueHDi|D|1997|180|400|DW10FC|2022|2027|Courroie|CR;E-Scudo|V|75|136|260|ZKX|2022|2027|Réducteur|BEV"]
    ]],
    ["Alfa Romeo", "eu", [
      ["Giulietta", 2018, 2020, "Compacte", "1.4 TB|E|1368|120|215|940B7|2018|2020|Courroie|Turbo;1.4 TB MultiAir|E|1368|170|250|940C2|2018|2020|Courroie|Turbo;1.6 JTDM|D|1598|120|320|940B4|2018|2020|Courroie|CR;1.75 TBi QV|E|1742|240|340|940B2|2018|2020|Courroie|Turbo DI"],
      ["Tonale PHEV Q4", 2022, 2027, "SUV PHEV", "1.3 PHEV Q4|P|1332|280|400|GSE|2022|2027|Chaîne|PHEV AWD;1.6 Diesel|D|1598|130|320|JTDM|2022|2025|Courroie|CR"]
    ]],
    ["Volvo", "eu", [
      ["XC90 II", 2018, 2027, "SUV 7 places luxe", "B5|H|1969|250|350|B420T|2020|2027|Courroie|MHEV 48V;B6|H|1969|300|420|B420T|2020|2027|Courroie|MHEV 48V;T8 Recharge|P|1969|455|709|B420T|2019|2027|Courroie|PHEV AWD"],
      ["S60 III", 2019, 2027, "Berline premium", "B4|H|1969|197|300|B420T|2020|2027|Courroie|MHEV 48V;B5|H|1969|250|350|B420T|2020|2027|Courroie|MHEV 48V;T8 Recharge|P|1969|455|709|B420T|2019|2027|Courroie|PHEV AWD"],
      ["V60 II", 2019, 2027, "Break premium", "B4|H|1969|197|300|B420T|2020|2027|Courroie|MHEV 48V;B5|H|1969|250|350|B420T|2020|2027|Courroie|MHEV 48V;T6 Recharge|P|1969|350|590|B420T|2019|2027|Courroie|PHEV AWD"],
      ["EX40", 2024, 2027, "SUV EV compact", "Single Motor|V|69|238|420|CMA|2024|2027|Réducteur|BEV;Twin Motor|V|82|408|670|CMA|2024|2027|Réducteur|BEV AWD"]
    ]],
    ["Porsche", "eu", [
      ["718 Cayman", 2018, 2025, "Coupé sport", "2.0 T|E|1988|300|380|MA22|2018|2025|Chaîne|Turbo Boxer4;2.5 GTS|E|2497|365|430|MA23|2018|2025|Chaîne|Turbo Boxer4;4.0 GT4|E|3995|420|420|MA17|2019|2025|Chaîne|Atmo Boxer6"],
      ["Panamera III", 2024, 2027, "Berline sport", "4 E-Hybrid|P|2894|470|650|EA839|2024|2027|Chaîne|PHEV AWD;Turbo S E-Hybrid|P|3996|782|1000|EA825|2024|2027|Chaîne|PHEV AWD V8"],
      ["Macan I", 2018, 2024, "SUV sport", "2.0 T|E|1984|265|400|EA888|2018|2024|Chaîne|Turbo DI;S|E|2995|354|480|EA839|2018|2024|Chaîne|Turbo DI V6;GTS|E|2894|440|550|EA839|2020|2024|Chaîne|Turbo DI V6"]
    ]],
    ["Land Rover", "eu", [
      ["Discovery Sport", 2019, 2027, "SUV 7 places", "D165|D|1997|163|380|Ingenium|2019|2027|Chaîne|CR;D200|D|1997|204|430|Ingenium|2019|2027|Chaîne|CR;P300e|P|1498|309|540|Ingenium|2020|2027|Chaîne|PHEV AWD"],
      ["Range Rover Velar", 2018, 2027, "SUV premium", "D200|D|1997|204|430|Ingenium|2018|2027|Chaîne|CR;P250|E|1997|250|365|Ingenium|2018|2027|Chaîne|Turbo DI;P400e|P|1997|404|640|Ingenium|2019|2027|Chaîne|PHEV AWD"],
      ["Discovery V", 2018, 2027, "SUV 7 places luxe", "D250|D|2996|249|600|Ingenium|2018|2027|Chaîne|CR I6;D300|D|2996|300|650|Ingenium|2018|2027|Chaîne|CR I6;P360|H|2996|360|500|Ingenium|2020|2027|Chaîne|MHEV 48V I6"]
    ]],
    ["Ford", "us", [
      ["Fiesta VII", 2018, 2023, "Citadine", "1.0 EcoBoost|E|999|100|170|Fox|2018|2023|Courroie humide|Turbo DI;1.0 EcoBoost|H|999|125|170|Fox|2020|2023|Courroie humide|MHEV 48V;1.5 EcoBlue|D|1499|120|300|Panther|2018|2023|Chaîne|CR;1.5 ST|E|1499|200|320|Dragon|2018|2023|Courroie humide|Turbo DI"],
      ["Mondeo IV", 2018, 2022, "Berline", "2.0 EcoBlue|D|1995|150|340|Panther|2018|2022|Chaîne|CR;2.0 EcoBlue|D|1995|190|400|Panther|2018|2022|Chaîne|CR;2.0 Hybrid|H|1999|187|300|Duratec|2018|2022|Chaîne|HEV"],
      ["Transit Custom", 2018, 2027, "Utilitaire", "2.0 EcoBlue|D|1995|130|360|Panther|2018|2027|Chaîne|CR;2.0 EcoBlue|D|1995|170|405|Panther|2018|2027|Chaîne|CR;PHEV|P|2488|232|415|Duratec|2020|2027|Chaîne|PHEV"],
      ["Mustang VI", 2018, 2024, "Coupé sport", "2.3 EcoBoost|E|2261|290|440|HPP|2018|2024|Chaîne|Turbo DI;5.0 V8 GT|E|5038|450|529|Coyote|2018|2024|Chaîne|Atmo V8"],
      ["F-150 Lightning", 2022, 2027, "Pick-up EV", "Standard|V|98|452|1050|F150E|2022|2027|Réducteur|BEV AWD;Extended|V|131|580|1050|F150E|2022|2027|Réducteur|BEV AWD"]
    ]],
    ["Jeep", "us", [
      ["Grand Cherokee WL", 2021, 2027, "SUV luxe", "2.0 4xe|P|1995|380|637|GME|2021|2027|Chaîne|PHEV AWD;3.6 V6|E|3604|293|348|Pentastar|2021|2027|Chaîne|Atmo V6"],
      ["Cherokee KL", 2018, 2023, "SUV compact", "2.0 MultiJet|D|1956|140|350|MultiJet|2018|2023|Courroie|CR;2.0 MultiJet|D|1956|170|380|MultiJet|2018|2023|Courroie|CR;2.4 Tigershark|E|2360|177|230|Tigershark|2018|2023|Chaîne|Atmo"],
      ["Gladiator JT", 2020, 2027, "Pick-up tout-terrain", "3.6 V6|E|3604|285|353|Pentastar|2020|2027|Chaîne|Atmo V6;3.0 V6 EcoDiesel|D|2987|260|599|VM|2020|2023|Chaîne|CR V6"]
    ]],
    ["Toyota", "as", [
      ["Aygo X", 2022, 2027, "Citadine", "1.0 VVT-i|E|998|72|93|1KR|2022|2027|Chaîne|Atmo"],
      ["Prius V", 2023, 2027, "Berline hybride", "2.0 PHEV|P|1987|223|188|M20A|2023|2027|Chaîne|PHEV"],
      ["Camry XV80", 2024, 2027, "Berline", "2.5 Hybrid|H|2487|230|221|A25A|2024|2027|Chaîne|HEV"],
      ["Highlander IV", 2021, 2027, "SUV 7 places", "2.5 Hybrid|H|2487|248|238|A25A|2021|2027|Chaîne|HEV AWD"],
      ["Yaris III", 2018, 2020, "Citadine", "1.5 Hybrid|H|1497|100|111|1NZ|2018|2020|Chaîne|HEV;1.5 VVT-i|E|1496|111|136|2NR|2018|2020|Chaîne|Atmo"],
      ["Proace City", 2020, 2027, "Utilitaire", "1.5 D-4D|D|1499|100|250|DV5R|2020|2025|Chaîne 7mm|CR;1.5 D-4D|D|1499|130|300|DV5R|2020|2025|Chaîne 7mm|CR;Electric|V|50|136|260|ZKX|2021|2027|Réducteur|BEV"]
    ]],
    ["Lexus", "as", [
      ["ES 300h", 2018, 2027, "Berline premium", "2.5 Hybrid|H|2487|218|221|A25A|2018|2027|Chaîne|HEV"],
      ["RX 450h+", 2022, 2027, "SUV premium", "2.5 PHEV|P|2487|309|227|A25A|2022|2027|Chaîne|PHEV AWD"],
      ["UX 300e", 2020, 2027, "SUV urbain EV", "Electric|V|72|204|300|UXE|2020|2027|Réducteur|BEV"]
    ]],
    ["Honda", "as", [
      ["Jazz IV", 2020, 2027, "Citadine", "1.5 e:HEV|H|1498|122|253|LEB|2020|2027|Chaîne|HEV"],
      ["CR-V V", 2018, 2023, "SUV compact", "1.5 VTEC Turbo|E|1498|193|243|L15BE|2018|2023|Chaîne|Turbo DI;2.0 Hybrid|H|1993|184|315|LFB|2019|2023|Chaîne|HEV"],
      ["Accord X", 2018, 2023, "Berline", "2.0 Hybrid|H|1993|215|315|LFB|2018|2023|Chaîne|HEV;1.5 VTEC Turbo|E|1498|192|260|L15BE|2018|2021|Chaîne|Turbo DI"]
    ]],
    ["Nissan", "as", [
      ["Note III", 2021, 2027, "Citadine", "1.2 e-Power|H|1198|116|280|HR12|2021|2027|Chaîne|e-Power série"],
      ["Navara NP300", 2018, 2027, "Pick-up", "2.3 dCi|D|2298|163|403|YS23|2018|2027|Chaîne|CR;2.3 dCi BiTurbo|D|2298|190|450|YS23|2018|2027|Chaîne|CR BiTurbo"],
      ["Townstar", 2021, 2027, "Utilitaire", "1.3 DIG-T|E|1332|130|240|HR13|2021|2027|Chaîne|Turbo DI;1.5 Blue dCi|D|1461|115|260|K9K|2021|2027|Courroie|CR;E-Tech|V|45|122|245|5AQ|2022|2027|Réducteur|BEV"]
    ]],
    ["Mazda", "as", [
      ["Mazda2 III", 2018, 2024, "Citadine", "1.5 Skyactiv-G|E|1496|90|148|P5|2018|2024|Chaîne|Atmo;1.5 Skyactiv-G|H|1496|115|150|P5|2020|2024|Chaîne|MHEV 24V"],
      ["CX-3", 2018, 2024, "SUV urbain", "2.0 Skyactiv-G|E|1998|121|206|PE|2018|2024|Chaîne|Atmo;1.8 Skyactiv-D|D|1759|115|270|S8|2018|2022|Chaîne|CR"],
      ["CX-80", 2024, 2027, "SUV 7 places", "3.3 e-Skyactiv D|D|3283|254|550|T3|2024|2027|Chaîne|CR I6 MHEV;2.5 PHEV|P|2488|327|500|PY|2024|2027|Chaîne|PHEV AWD"],
      ["MX-30", 2020, 2027, "SUV urbain EV", "Electric|V|35|143|271|MX30|2020|2024|Réducteur|BEV;e-Skyactiv R-EV|P|830|170|260|8C|2023|2027|Rotatif|EREV"]
    ]],
    ["Hyundai", "as", [
      ["Bayon", 2021, 2027, "SUV urbain", "1.0 T-GDi|H|998|100|172|G3LC|2021|2027|Chaîne|MHEV 48V;1.2 MPi|E|1197|84|118|G4LF|2021|2027|Chaîne|Atmo"],
      ["Inster", 2024, 2027, "Citadine EV", "Standard|V|42|97|147|INSTER|2024|2027|Réducteur|BEV;Long Range|V|49|115|147|INSTER|2024|2027|Réducteur|BEV"],
      ["Ioniq 9", 2025, 2027, "SUV EV 7 places", "Long Range RWD|V|110|218|350|E-GMP|2025|2027|Réducteur|BEV 800V;Long Range AWD|V|110|428|700|E-GMP|2025|2027|Réducteur|BEV AWD 800V"],
      ["Nexo", 2018, 2027, "SUV hydrogène", "Fuel Cell|V|2|163|395|NEXO|2018|2027|Réducteur|FCEV"]
    ]],
    ["Kia", "as", [
      ["Rio IV", 2018, 2023, "Citadine", "1.0 T-GDi|H|998|100|172|G3LC|2020|2023|Chaîne|MHEV 48V;1.2 MPi|E|1248|84|118|G4LA|2018|2023|Chaîne|Atmo;1.6 CRDi|D|1598|136|320|D4FE|2018|2023|Chaîne|CR"],
      ["Stonic", 2018, 2027, "SUV urbain", "1.0 T-GDi|H|998|100|172|G3LC|2020|2027|Chaîne|MHEV 48V;1.0 T-GDi|E|998|120|200|G3LC|2018|2027|Chaîne|Turbo DI;1.4 MPi|E|1368|100|132|G4LC|2018|2023|Chaîne|Atmo"],
      ["XCeed", 2019, 2027, "Crossover", "1.5 T-GDi|H|1482|160|253|G4LF|2022|2027|Chaîne|MHEV 48V;1.6 CRDi|D|1598|136|320|D4FE|2019|2024|Chaîne|CR;1.6 PHEV|P|1580|141|265|G4LE|2020|2027|Chaîne|PHEV"],
      ["Sorento IV", 2020, 2027, "SUV 7 places", "1.6 Hybrid|H|1598|215|350|G4FT|2020|2027|Chaîne|HEV;1.6 PHEV|P|1598|252|350|G4FT|2021|2027|Chaîne|PHEV AWD;2.2 CRDi|D|2151|202|440|D4HE|2020|2024|Chaîne|CR"],
      ["EV5", 2024, 2027, "SUV EV compact", "Standard|V|64|218|310|E-GMP|2024|2027|Réducteur|BEV;Long Range|V|88|218|310|E-GMP|2024|2027|Réducteur|BEV"]
    ]],
    ["Suzuki", "as", [
      ["Ignis", 2018, 2024, "Crossover urbain", "1.2 Dualjet|H|1242|90|120|K12C|2018|2024|Chaîne|MHEV 12V"],
      ["Across", 2020, 2027, "SUV PHEV", "2.5 PHEV|P|2487|306|227|A25A|2020|2027|Chaîne|PHEV AWD"],
      ["Swace", 2020, 2027, "Break hybride", "1.8 Hybrid|H|1798|122|142|2ZR|2020|2027|Chaîne|HEV"]
    ]],
    ["Subaru", "as", [
      ["XV II", 2018, 2023, "Crossover", "2.0 e-Boxer|H|1995|150|194|FB20|2019|2023|Chaîne|HEV Boxer;2.0i|E|1995|156|196|FB20|2018|2023|Chaîne|Atmo Boxer"],
      ["Levorg II", 2021, 2027, "Break sport", "1.8 Turbo|E|1795|177|300|CB18|2021|2027|Chaîne|Turbo DI Boxer"],
      ["WRX IV", 2022, 2027, "Berline sport", "2.4 Turbo|E|2387|275|350|FA24|2022|2027|Chaîne|Turbo DI Boxer"]
    ]],
    ["BYD", "cn", [
      ["Atto 2", 2025, 2027, "SUV urbain EV", "Blade 45|V|45|177|290|e-Platform 3|2025|2027|Réducteur|BEV LFP"],
      ["Tang", 2023, 2027, "SUV 7 places EV", "Blade 108 AWD|V|108|517|700|CTB|2023|2027|Réducteur|BEV AWD"],
      ["Seal 6 DM-i", 2025, 2027, "Berline PHEV", "DM-i|P|1498|212|300|DM-i|2025|2027|Chaîne|PHEV"]
    ]],
    ["MG", "cn", [
      ["MG5 EV", 2021, 2027, "Break EV", "50 kWh|V|50|156|280|MSP|2021|2027|Réducteur|BEV;61 kWh|V|61|177|280|MSP|2022|2027|Réducteur|BEV"],
      ["Marvel R", 2021, 2025, "SUV EV", "70 kWh|V|70|180|410|MSP|2021|2025|Réducteur|BEV;Performance|V|70|288|665|MSP|2021|2025|Réducteur|BEV AWD"]
    ]],
    ["Lancia", "eu", [
      ["Ypsilon IV", 2024, 2027, "Citadine", "1.2 Hybrid|H|1199|100|205|EB2LTEDH|2024|2027|Chaîne|MHEV 48V;Elettrica|V|51|156|260|ZKX|2024|2027|Réducteur|BEV"]
    ]],
    ["Abarth", "eu", [
      ["600e", 2024, 2027, "SUV sport EV", "Scorpionissima|V|54|281|345|EM0|2024|2027|Réducteur|BEV"],
      ["500e", 2023, 2027, "Citadine sport EV", "Turismo|V|42|155|235|EV-500A|2023|2027|Réducteur|BEV"]
    ]],
    ["Smart", "eu", [
      ["#1", 2022, 2027, "SUV urbain EV", "Pro|V|49|272|343|SEA-E|2022|2027|Réducteur|BEV;Brabus|V|66|428|543|SEA-E|2023|2027|Réducteur|BEV AWD"],
      ["#3", 2024, 2027, "SUV coupé EV", "Pro+|V|66|272|343|SEA-E|2024|2027|Réducteur|BEV;Brabus|V|66|428|543|SEA-E|2024|2027|Réducteur|BEV AWD"]
    ]],
    ["Cadillac", "us", [
      ["Lyriq", 2023, 2027, "SUV EV luxe", "Ultium 102|V|102|340|440|BEV3|2023|2027|Réducteur|BEV;AWD|V|102|500|610|BEV3|2023|2027|Réducteur|BEV AWD"],
      ["CT5", 2020, 2027, "Berline sport", "2.0 Turbo|E|1998|237|350|LSY|2020|2027|Chaîne|Turbo DI;3.0 V6 Blackwing|E|2997|360|550|LGY|2022|2027|Chaîne|Turbo DI V6"]
    ]],
    ["Infiniti", "as", [
      ["Q50", 2018, 2023, "Berline premium", "2.0t|E|1991|211|350|M274|2018|2021|Chaîne|Turbo DI;3.0t|E|2997|405|475|VR30|2018|2023|Chaîne|Turbo DI V6;3.5 Hybrid|H|3498|364|546|VQ35|2018|2021|Chaîne|HEV"],
      ["QX50", 2019, 2027, "SUV premium", "2.0 VC-Turbo|E|1997|268|380|KR20|2019|2027|Chaîne|Turbo DI VC"]
    ]],
    ["Acura", "as", [
      ["Integra V", 2023, 2027, "Compacte sport", "1.5 VTEC Turbo|E|1498|200|260|L15CA|2023|2027|Chaîne|Turbo DI;Type S|E|1996|320|420|K20C|2024|2027|Chaîne|Turbo DI"],
      ["ZDX", 2024, 2027, "SUV EV", "A-Spec|V|102|358|440|BEV3|2024|2027|Réducteur|BEV;Type S|V|102|500|650|BEV3|2024|2027|Réducteur|BEV AWD"]
    ]],
    ["Ssangyong", "as", [
      ["Torres", 2022, 2027, "SUV familial", "1.5 T-GDi|E|1497|163|280|15T|2022|2027|Chaîne|Turbo DI;EVX|V|73|207|339|TORRES-E|2024|2027|Réducteur|BEV"],
      ["Rexton IV", 2018, 2027, "SUV tout-terrain", "2.2 e-XDi|D|2157|202|441|D22|2018|2027|Chaîne|CR"]
    ]],
    ["Isuzu", "as", [
      ["D-Max III", 2020, 2027, "Pick-up", "1.9 DDi|D|1898|163|360|RZ4E|2020|2027|Chaîne|CR;3.0 DDi|D|2999|190|450|4JJ3|2020|2027|Chaîne|CR"]
    ]],
    ["Chery", "cn", [
      ["Tiggo 8 Pro", 2023, 2027, "SUV 7 places", "1.6 T-GDi|E|1598|186|275|SQRF4J16|2023|2027|Chaîne|Turbo DI;1.5 T-GDi PHEV|P|1499|204|340|SQRD4T15|2024|2027|Chaîne|PHEV"],
      ["Tiggo 7 Pro", 2023, 2027, "SUV compact", "1.6 T-GDi|E|1598|186|275|SQRF4J16|2023|2027|Chaîne|Turbo DI;1.5 T-CVT|E|1499|147|210|SQRE4T15|2023|2027|Chaîne|Turbo"]
    ]],
    ["GWM", "cn", [
      ["Haval Jolion", 2021, 2027, "SUV urbain", "1.5 T|E|1497|143|210|GW4B15|2021|2027|Chaîne|Turbo;1.5 Hybrid|H|1497|190|375|GW4B15D|2022|2027|Chaîne|HEV"],
      ["Haval H6", 2021, 2027, "SUV compact", "2.0 T|E|1967|204|325|GW4C20B|2021|2027|Chaîne|Turbo DI;1.5 PHEV|P|1497|240|530|GW4B15D|2023|2027|Chaîne|PHEV"],
      ["Ora 03", 2024, 2027, "Citadine EV", "48 kWh|V|48|171|250|ORA|2024|2027|Réducteur|BEV;63 kWh|V|63|171|250|ORA|2024|2027|Réducteur|BEV"]
    ]],
    ["Geely", "cn", [
      ["Coolray", 2023, 2027, "SUV urbain", "1.5 T|E|1477|172|255|JLH-3G15|2023|2027|Chaîne|Turbo DI"],
      ["Emgrand", 2023, 2027, "Berline", "1.5|E|1498|122|150|JLC-4G15|2023|2027|Chaîne|Atmo"],
      ["Starray EM-i", 2025, 2027, "SUV PHEV", "1.5 EM-i|P|1498|218|262|BHE15|2025|2027|Chaîne|PHEV"]
    ]]
  ];

  function famKey(e) { return slug(e.label + "-" + e.code); }

  function apply() {
    added = { brands: 0, models: 0, engines: 0 };
    PLUS.forEach(function (group) {
      var brandName = group[0], region = group[1], models = group[2];
      var bid = slug(brandName);
      var brand = null;
      for (var i = 0; i < DATA.BRANDS.length; i++) { if (DATA.BRANDS[i].id === bid) { brand = DATA.BRANDS[i]; break; } }
      if (!brand) {
        brand = { id: bid, name: brandName, region: region, models: [] };
        DATA.BRANDS.push(brand);
        added.brands++;
      }
      models.forEach(function (row) {
        var name = row[0], y0 = row[1], y1 = row[2], seg = row[3], spec = row[4];
        var mid = bid + "-" + slug(name);
        var exists = null;
        for (var j = 0; j < DATA.MODELS.length; j++) { if (DATA.MODELS[j].id === mid) { exists = DATA.MODELS[j]; break; } }
        var mm = exists || { id: mid, brand: bid, brandName: brandName, region: region, name: name, y0: y0, y1: y1, seg: seg, engines: [] };
        if (!exists) {
          DATA.MODELS.push(mm);
          brand.models.push(mm);
          added.models++;
        }
        spec.split(";").forEach(function (chunk) {
          if (!chunk.trim()) return;
          var e = motor(chunk);
          var key = mid + "+" + slug(e.l + "-" + e.code + "-" + e.hp);
          var dup = false;
          for (var k = 0; k < mm.engines.length; k++) { if (mm.engines[k].key === key) { dup = true; break; } }
          if (dup) return;
          var en = {
            key: key, id: key, brand: bid, brandName: brandName, region: region,
            model: mid, modelName: name, seg: seg,
            label: e.l, fuel: e.f, disp: e.d, hp: e.hp, kw: e.kw, nm: e.nm,
            code: e.code, y0: e.y0, y1: e.y1, dist: e.dist, feed: e.feed,
            famKey: famKey(e), ev: e.f === "Électrique" || e.f === "FCEV",
            hev: /Hybride|PHEV/.test(e.f)
          };
          en.tech = en.ev
            ? (e.d + " kWh · " + (/800/.test(e.feed) ? "800 V" : /900/.test(e.feed) ? "900 V" : "400 V"))
            : (e.d + " cm³ · " + e.feed);
          mm.engines.push(en);
          DATA.ENGINES.push(en);
          added.engines++;
        });
      });
    });
    if (window.Engine && typeof Engine.refreshStats === "function") Engine.refreshStats();
    return added;
  }

  apply();

  return {
    added: added,
    apply: apply,
    stats: function () {
      return {
        brands: DATA.BRANDS.length, models: DATA.MODELS.length, engines: DATA.ENGINES.length,
        added: added
      };
    }
  };
})();
