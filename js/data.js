"use strict";
var DATA=(function(){
var REGIONS={fr:{n:"Française",flag:"🇫🇷",c:"#2e8fff"},eu:{n:"Européenne",flag:"🇪🇺",c:"#12e3b2"},
  as:{n:"Asiatique",flag:"🌏",c:"#ffb020"},us:{n:"Américaine",flag:"🇺🇸",c:"#ff4fa3"},cn:{n:"Chinoise",flag:"🇨🇳",c:"#ff4d5e"}};
/* moteur compact : label|énergie|disp|ch|Nm|code|y0|y1|distribution|alimentation */
var FC={E:"Essence",D:"Diesel",H:"Hybride",P:"PHEV",V:"Électrique",G:"GPL"};
function M(n,y0,y1,seg,list){
  return {n:n,y0:y0,y1:y1,seg:seg,e:list.map(function(s){
    var p=s.split("|");
    return {l:p[0],f:FC[p[1]]||p[1],d:+p[2],hp:+p[3],kw:Math.round(+p[3]/1.35962),nm:+p[4],
      code:p[5],y0:+p[6],y1:+p[7],dist:p[8],feed:p[9]};
  })};
}
var BRANDS=[
{n:"Renault",r:"fr",models:[
 M("Clio V",2019,2027,"Citadine",["1.0 SCe|E|999|65|95|B4D|2019|2027|Chaîne|Atmo","1.0 TCe|E|999|90|160|H4Dt|2019|2027|Chaîne|Turbo DI","1.0 ECO-G|G|999|100|170|H4Dt|2020|2027|Chaîne|Turbo GPL","1.6 E-Tech|H|1598|145|205|H4M|2020|2027|Chaîne|HEV","1.5 Blue dCi|D|1461|115|260|K9K|2019|2024|Courroie|CR"]),
 M("Captur II",2019,2027,"SUV urbain",["1.0 TCe|E|999|90|160|H4Dt|2019|2027|Chaîne|Turbo DI","1.3 TCe|E|1332|140|260|H5Ht|2019|2027|Chaîne|Turbo DI","1.3 TCe|E|1332|155|270|H5Ht|2019|2024|Chaîne|Turbo DI","1.6 E-Tech PHEV|P|1598|160|205|H4M|2020|2027|Chaîne|PHEV"]),
 M("Mégane IV",2018,2024,"Compacte",["1.3 TCe|E|1332|140|260|H5Ht|2018|2024|Chaîne|Turbo DI","1.5 Blue dCi|D|1461|115|260|K9K|2018|2024|Courroie|CR","1.8 TCe RS|E|1798|300|400|M5Pt|2018|2023|Chaîne|Turbo DI"]),
 M("Mégane E-Tech",2022,2027,"Compacte EV",["EV60 130|V|60|130|250|6AM|2022|2027|Réducteur|BEV","EV60 220|V|60|220|300|6AM|2022|2027|Réducteur|BEV"]),
 M("Austral",2022,2027,"SUV compact",["1.2 E-Tech|H|1199|130|205|HR12|2022|2027|Chaîne|MHEV","1.2 E-Tech|H|1199|200|280|HR12|2022|2027|Chaîne|HEV"]),
 M("Arkana",2021,2027,"SUV coupé",["1.3 TCe MHEV|H|1332|140|260|H5Ht|2021|2027|Chaîne|MHEV","1.6 E-Tech|H|1598|145|205|H4M|2021|2027|Chaîne|HEV"]),
 M("R5 E-Tech",2024,2027,"Citadine EV",["EV40 95|V|40|95|215|5AS|2024|2027|Réducteur|BEV","EV52 150|V|52|150|245|5AS|2024|2027|Réducteur|BEV"]),
 M("R4 E-Tech",2024,2027,"Crossover EV",["EV52 150|V|52|150|245|5AS|2024|2027|Réducteur|BEV"]),
 M("Scénic E-Tech",2024,2027,"SUV EV",["EV60 170|V|60|170|280|6AM|2024|2027|Réducteur|BEV","EV87 220|V|87|220|300|6AM|2024|2027|Réducteur|BEV"]),
 M("Zoé",2018,2024,"Citadine EV",["R110|V|41|108|225|5AQ|2018|2024|Réducteur|BEV","R135|V|52|135|245|5AQ|2019|2024|Réducteur|BEV"]),
 M("Twingo E-Tech",2026,2027,"Citadine EV",["EV27 82|V|27|82|175|5AS|2026|2027|Réducteur|BEV"]),
 M("Kangoo III",2021,2027,"Ludospace",["1.3 TCe|E|1332|130|240|H5Ht|2021|2027|Chaîne|Turbo DI","1.5 Blue dCi|D|1461|95|260|K9K|2021|2027|Courroie|CR","E-Tech|V|45|122|245|5AQ|2022|2027|Réducteur|BEV"]),
 M("Trafic III",2018,2027,"Utilitaire",["2.0 Blue dCi|D|1997|110|300|M9R|2018|2027|Chaîne|CR","2.0 Blue dCi|D|1997|150|360|M9R|2018|2027|Chaîne|CR","2.0 Blue dCi|D|1997|170|380|M9R|2019|2027|Chaîne|CR"]),
 M("Espace VI",2023,2027,"SUV 7 places",["1.2 E-Tech|H|1199|200|280|HR12|2023|2027|Chaîne|HEV"])]},
{n:"Peugeot",r:"fr",models:[
 M("208 II",2019,2027,"Citadine",["1.2 PureTech|E|1199|75|145|EB2|2019|2024|Courroie humide|Atmo","1.2 PureTech|E|1199|100|205|EB2DT|2019|2027|Courroie humide|Turbo DI","1.2 PureTech|E|1199|130|230|EB2DTS|2019|2024|Courroie humide|Turbo DI","1.2 Hybrid|H|1199|100|205|EB2LTEDH|2023|2027|Chaîne|MHEV 48V","1.2 Hybrid|H|1199|136|230|EB2LTEDH|2023|2027|Chaîne|MHEV 48V","1.5 BlueHDi|D|1499|100|250|DV5R|2019|2024|Chaîne 7mm|CR","e-208|V|50|136|260|ZKX|2019|2027|Réducteur|BEV","e-208 GT|V|51|156|300|ZKX|2023|2027|Réducteur|BEV"]),
 M("2008 II",2019,2027,"SUV urbain",["1.2 PureTech|E|1199|100|205|EB2DT|2019|2024|Courroie humide|Turbo DI","1.2 PureTech|E|1199|130|230|EB2DTS|2019|2024|Courroie humide|Turbo DI","1.2 Hybrid|H|1199|136|230|EB2LTEDH|2023|2027|Chaîne|MHEV 48V","1.5 BlueHDi|D|1499|130|300|DV5R|2019|2024|Chaîne 7mm|CR","e-2008|V|50|136|260|ZKX|2019|2027|Réducteur|BEV"]),
 M("308 III",2021,2027,"Compacte",["1.2 PureTech|E|1199|130|230|EB2DTS|2021|2024|Courroie humide|Turbo DI","1.2 Hybrid|H|1199|136|230|EB2LTEDH|2023|2027|Chaîne|MHEV 48V","1.5 BlueHDi|D|1499|130|300|DV5R|2021|2025|Chaîne 7mm|CR","1.6 PHEV|P|1598|180|360|EP6FDTX|2021|2027|Chaîne|PHEV","1.6 PHEV|P|1598|225|360|EP6FDTX|2021|2027|Chaîne|PHEV","E-308|V|54|156|260|ZKX|2023|2027|Réducteur|BEV"]),
 M("3008 II",2018,2024,"SUV compact",["1.2 PureTech|E|1199|130|230|EB2DTS|2018|2024|Courroie humide|Turbo DI","1.6 PureTech|E|1598|180|250|EP6FDTM|2018|2024|Chaîne|Turbo DI","1.5 BlueHDi|D|1499|130|300|DV5R|2018|2024|Chaîne 7mm|CR","2.0 BlueHDi|D|1997|180|400|DW10FC|2018|2024|Courroie|CR","1.6 Hybrid|P|1598|225|360|EP6FDTX|2019|2024|Chaîne|PHEV","1.6 Hybrid4|P|1598|300|520|EP6FDTX|2019|2024|Chaîne|PHEV AWD"]),
 M("3008 III",2024,2027,"SUV fastback",["1.2 Hybrid|H|1199|136|230|EB2LTEDH|2024|2027|Chaîne|MHEV 48V","E-3008 73|V|73|210|345|STLA|2024|2027|Réducteur|BEV","E-3008 97|V|97|230|345|STLA|2024|2027|Réducteur|BEV","E-3008 Dual|V|97|320|510|STLA|2024|2027|Réducteur|BEV AWD"]),
 M("5008 II",2018,2024,"SUV 7 places",["1.5 BlueHDi|D|1499|130|300|DV5R|2018|2024|Chaîne 7mm|CR","2.0 BlueHDi|D|1997|180|400|DW10FC|2018|2024|Courroie|CR"]),
 M("508 II",2018,2027,"Berline",["1.6 PureTech|E|1598|180|250|EP6FDTM|2018|2024|Chaîne|Turbo DI","1.5 BlueHDi|D|1499|130|300|DV5R|2018|2025|Chaîne 7mm|CR","2.0 BlueHDi|D|1997|180|400|DW10FC|2018|2024|Courroie|CR","1.6 PHEV|P|1598|225|360|EP6FDTX|2019|2027|Chaîne|PHEV","508 PSE|P|1598|360|520|EP6FDTX|2021|2027|Chaîne|PHEV AWD"]),
 M("Rifter",2018,2027,"Ludospace",["1.2 PureTech|E|1199|110|205|EB2DT|2018|2024|Courroie humide|Turbo DI","1.5 BlueHDi|D|1499|100|250|DV5R|2018|2025|Chaîne 7mm|CR","ë-Rifter|V|50|136|260|ZKX|2021|2027|Réducteur|BEV"])]},
{n:"Citroën",r:"fr",models:[
 M("C3 III",2018,2024,"Citadine",["1.2 PureTech|E|1199|83|160|EB2|2018|2024|Courroie humide|Atmo","1.2 PureTech|E|1199|110|205|EB2DT|2018|2024|Courroie humide|Turbo DI","1.5 BlueHDi|D|1499|100|250|DV5R|2018|2024|Chaîne 7mm|CR"]),
 M("C3 IV",2024,2027,"Citadine",["1.2 Hybrid|H|1199|100|205|EB2LTEDH|2024|2027|Chaîne|MHEV 48V","ë-C3|V|44|113|120|STLA|2024|2027|Réducteur|BEV"]),
 M("C3 Aircross",
