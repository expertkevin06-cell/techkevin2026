"use strict";
/* ══════════════ SOCLE DOCUMENTAIRE ══════════════
   Régions · marques · modèles · motorisations réelles · organes · DTC · pannes
   ═══════════════════════════════════════════════ */
const DATA = (() => {

const REGIONS = {
  fr:{n:"Française",  flag:"🇫🇷", c:"#2e8fff"},
  eu:{n:"Européenne", flag:"🇪🇺", c:"#12e3b2"},
  as:{n:"Asiatique",  flag:"🌏", c:"#ffb020"},
  us:{n:"Américaine", flag:"🇺🇸", c:"#ff4fa3"},
  cn:{n:"Chinoise",   flag:"🇨🇳", c:"#ff4d5e"}
};

/* motorisation : [label, énergie, cm³|kWh, ch, kW, Nm, code, y0, y1, distribution, alimentation] */
const E = (l,f,d,hp,nm,code,y0,y1,dist,feed)=>({l,f,d,hp,kw:Math.round(hp/1.35962),nm,code,y0,y1,dist,feed});

const BRANDS = [
/* ───────── FRANÇAISES ───────── */
{n:"Renault",r:"fr",models:[
 {n:"Clio V",y0:2019,y1:2027,seg:"Citadine",e:[
  E("1.0 SCe","Essence",999,65,145,"B4D",2019,2027,"Chaîne","Atmo"),
  E("1.0 TCe","Essence",999,90,160,"H4Dt",2019,2027,"Chaîne","Turbo DI"),
  E("1.0 TCe GPL","GPL",999,100,160,"H4Dt",2020,2027,"Chaîne","Turbo GPL"),
  E("1.6 E-Tech","Hybride",1598,145,205,"H4M",2020,2027,"Chaîne","HEV"),
  E("1.5 Blue dCi","Diesel",1461,115,260,"K9K",2019,2024,"Courroie","CR")]},
 {n:"Captur II",y0:2019,y1:2027,seg:"SUV urbain",e:[
  E("1.0 TCe","Essence",999,90,160,"H4Dt",2019,2027,"Chaîne","Turbo DI"),
  E("1.3 TCe","Essence",1332,140,260,"H5Ht",2019,2027,"Chaîne","Turbo DI"),
  E("1.3 TCe","Essence",1332,155,270,"H5Ht",2019,2024,"Chaîne","Turbo DI"),
  E("1.6 E-Tech PHEV","PHEV",1598,160,205,"H4M",2020,2027,"Chaîne","PHEV")]},
 {n:"Mégane IV",y0:2018,y1:2024,seg:"Compacte",e:[
  E("1.3 TCe","Essence",1332,140,260,"H5Ht",2018,2024,"Chaîne","Turbo DI"),
  E("1.5 Blue dCi","Diesel",1461,115,260,"K9K",2018,2024,"Courroie","CR"),
  E("1.8 TCe RS","Essence",1798,300,400,"M5Pt",2018,2023,"Chaîne","Turbo DI")]},
 {n:"Mégane E-Tech",y0:2022,y1:2027,seg:"Compacte EV",e:[
  E("EV60 130","Électrique",60,130,250,"6AM",2022,2027,"Réducteur","BEV"),
  E("EV60 220","Électrique",60,220,300,"6AM",2022,2027,"Réducteur","BEV")]},
 {n:"Austral",y0:2022,y1:2027,seg:"SUV compact",e:[
  E("1.2 E-Tech","Hybride",1199,130,205,"HR12",2022,2027,"Chaîne","MHEV"),
  E("1.2 E-Tech","Hybride",1199,200,280,"HR12",2022,2027,"Chaîne","HEV")]},
 {n:"Arkana",y0:2021,y1:2027,seg:"SUV coupé",e:[
  E("1.3 TCe MHEV","Hybride",1332,140,260,"H5Ht",2021,2027,"Chaîne","MHEV 12V"),
  E("1.6 E-Tech","Hybride",1598,145,205,"H4M",2021,2027,"Chaîne","HEV")]},
 {n:"R5 E-Tech",y0:2024,y1:2027,seg:"Citadine EV",e:[
  E("EV40 95","Électrique",40,95,215,"5AS",2024,2027,"Réducteur","BEV"),
  E("EV52 150","Électrique",52,150,245,"5AS",2024,2027,"Réducteur","BEV")]},
 {n:"R4 E-Tech",y0:2024,y1:2027,seg:"Crossover EV",e:[E("EV52 150","Électrique",52,150,245,"5AS",2024,2027,"Réducteur","BEV")]},
 {n:"Scénic E-Tech",y0:2024,y1:2027,seg:"SUV EV",e:[
  E("EV60 170","Électrique",60,170,280,"6AM",2024,2027,"Réducteur","BEV"),
  E("EV87 220","Électrique",87,220,300,"6AM",2024,2027,"Réducteur","BEV")]},
 {n:"Zoé",y0:2018,y1:2024,seg:"Citadine EV",e:[
  E("R110","Électrique",41,108,225,"5AQ",2018,2024,"Réducteur","BEV"),
  E("R135","Électrique",52,135,245,"5AQ",2019,2024,"Réducteur","BEV")]},
 {n:"Twingo E-Tech",y0:2026,y1:2027,seg:"Citadine EV",e:[E("EV27 82","Électrique",27,82,175,"5AS",2026,2027,"Réducteur","BEV")]},
 {n:"Kangoo III",y0:2021,y1:2027,seg:"Ludospace",e:[
  E("1.3 TCe","Essence",1332,130,240,"H5Ht",2021,2027,"Chaîne","Turbo DI"),
  E("1.5 Blue dCi","Diesel",1461,95,260,"K9K",2021,2027,"Courroie","CR"),
  E("E-Tech","Électrique",45,122,245,"5AQ",2022,2027,"Réducteur","BEV")]},
 {n:"Trafic III",y0:2018,y1:2027,seg:"Utilitaire",e:[
  E("2.0 Blue dCi","Diesel",1997,110,300,"M9R",2018,2027,"Chaîne","CR"),
  E("2.0 Blue dCi","Diesel",1997,150,360,"M9R",2018,2027,"Chaîne","CR"),
  E("2.0 Blue dCi","Diesel",1997,170,380,"M9R",2019,2027,"Chaîne","CR")]},
 {n:"Espace VI",y0:2023,y1:2027,seg:"SUV 7 places",e:[E("1.2 E-Tech","Hybride",1199,200,280,"HR12",2023,2027,"Chaîne","HEV")]}
]},
{n:"Peugeot",r:"fr",models:[
 {n:"208 II",y0:2019,y1:2027,seg:"Citadine",e:[
  E("1.2 PureTech","Essence",1199,75,145,"EB2",2019,2024,"Courroie humide","Atmo"),
  E("1.2 PureTech","Essence",1199,100,205,"EB2DT",2019,2027,"Courroie humide","Turbo DI"),
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2019,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,100,205,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.5 BlueHDi","Diesel",1499,100,250,"DV5R",2019,2024,"Chaîne 7mm","CR"),
  E("e-208","Électrique",50,136,260,"ZKX",2019,2027,"Réducteur","BEV"),
  E("e-208 GT","Électrique",51,156,300,"ZKX",2023,2027,"Réducteur","BEV")]},
 {n:"2008 II",y0:2019,y1:2027,seg:"SUV urbain",e:[
  E("1.2 PureTech","Essence",1199,100,205,"EB2DT",2019,2024,"Courroie humide","Turbo DI"),
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2019,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2019,2024,"Chaîne 7mm","CR"),
  E("e-2008","Électrique",50,136,260,"ZKX",2019,2027,"Réducteur","BEV")]},
 {n:"308 III",y0:2021,y1:2027,seg:"Compacte",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2021,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2021,2025,"Chaîne 7mm","CR"),
  E("1.6 PHEV","PHEV",1598,180,360,"EP6FDTX",2021,2027,"Chaîne","PHEV"),
  E("1.6 PHEV","PHEV",1598,225,360,"EP6FDTX",2021,2027,"Chaîne","PHEV"),
  E("E-308","Électrique",54,156,260,"ZKX",2023,2027,"Réducteur","BEV")]},
 {n:"3008 II",y0:2018,y1:2024,seg:"SUV compact",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2018,2024,"Courroie humide","Turbo DI"),
  E("1.6 PureTech","Essence",1598,180,250,"EP6FDTM",2018,2024,"Chaîne","Turbo DI"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2018,2024,"Chaîne 7mm","CR"),
  E("2.0 BlueHDi","Diesel",1997,180,400,"DW10FC",2018,2024,"Courroie","CR"),
  E("1.6 Hybrid","PHEV",1598,225,360,"EP6FDTX",2019,2024,"Chaîne","PHEV"),
  E("1.6 Hybrid4","PHEV",1598,300,520,"EP6FDTX",2019,2024,"Chaîne","PHEV AWD")]},
 {n:"3008 III",y0:2024,y1:2027,seg:"SUV fastback",e:[
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("E-3008 73","Électrique",73,210,345,"STLA",2024,2027,"Réducteur","BEV"),
  E("E-3008 97","Électrique",97,230,345,"STLA",2024,2027,"Réducteur","BEV"),
  E("E-3008 Dual","Électrique",97,320,510,"STLA",2024,2027,"Réducteur","BEV AWD")]},
 {n:"5008 II",y0:2018,y1:2024,seg:"SUV 7 places",e:[
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2018,2024,"Chaîne 7mm","CR"),
  E("2.0 BlueHDi","Diesel",1997,180,400,"DW10FC",2018,2024,"Courroie","CR")]},
 {n:"508 II",y0:2018,y1:2027,seg:"Berline",e:[
  E("1.6 PureTech","Essence",1598,180,250,"EP6FDTM",2018,2024,"Chaîne","Turbo DI"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2018,2025,"Chaîne 7mm","CR"),
  E("2.0 BlueHDi","Diesel",1997,180,400,"DW10FC",2018,2024,"Courroie","CR"),
  E("1.6 PHEV","PHEV",1598,225,360,"EP6FDTX",2019,2027,"Chaîne","PHEV"),
  E("508 PSE","PHEV",1598,360,520,"EP6FDTX",2021,2027,"Chaîne","PHEV AWD")]},
 {n:"Rifter",y0:2018,y1:2027,seg:"Ludospace",e:[
  E("1.2 PureTech","Essence",1199,110,205,"EB2DT",2018,2024,"Courroie humide","Turbo DI"),
  E("1.5 BlueHDi","Diesel",1499,100,250,"DV5R",2018,2025,"Chaîne 7mm","CR"),
  E("ë-Rifter","Électrique",50,136,260,"ZKX",2021,2027,"Réducteur","BEV")]}
]},
{n:"Citroën",r:"fr",models:[
 {n:"C3 III",y0:2018,y1:2024,seg:"Citadine",e:[
  E("1.2 PureTech","Essence",1199,83,160,"EB2",2018,2024,"Courroie humide","Atmo"),
  E("1.2 PureTech","Essence",1199,110,205,"EB2DT",2018,2024,"Courroie humide","Turbo DI"),
  E("1.5 BlueHDi","Diesel",1499,100,250,"DV5R",2018,2024,"Chaîne 7mm","CR")]},
 {n:"C3 IV",y0:2024,y1:2027,seg:"Citadine",e:[
  E("1.2 Hybrid","Hybride",1199,100,205,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("ë-C3","Électrique",44,113,120,"STLA",2024,2027,"Réducteur","BEV")]},
 {n:"C3 Aircross",y0:2024,y1:2027,seg:"SUV urbain",e:[
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("ë-C3 Aircross","Électrique",54,113,120,"STLA",2024,2027,"Réducteur","BEV")]},
 {n:"C4 III",y0:2020,y1:2027,seg:"Compacte",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2020,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2020,2025,"Chaîne 7mm","CR"),
  E("ë-C4","Électrique",50,136,260,"ZKX",2020,2027,"Réducteur","BEV")]},
 {n:"C5 Aircross",y0:2018,y1:2027,seg:"SUV compact",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2018,2024,"Courroie humide","Turbo DI"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2018,2025,"Chaîne 7mm","CR"),
  E("2.0 BlueHDi","Diesel",1997,180,400,"DW10FC",2018,2024,"Courroie","CR"),
  E("1.6 PHEV","PHEV",1598,225,360,"EP6FDTX",2020,2027,"Chaîne","PHEV"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V")]},
 {n:"C5 X",y0:2022,y1:2027,seg:"Berline crossover",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2022,2024,"Courroie humide","Turbo DI"),
  E("1.6 PHEV","PHEV",1598,225,360,"EP6FDTX",2022,2027,"Chaîne","PHEV")]},
 {n:"Berlingo III",y0:2018,y1:2027,seg:"Ludospace",e:[
  E("1.5 BlueHDi","Diesel",1499,100,250,"DV5R",2018,2025,"Chaîne 7mm","CR"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2018,2025,"Chaîne 7mm","CR"),
  E("ë-Berlingo","Électrique",50,136,260,"ZKX",2021,2027,"Réducteur","BEV")]}
]},
{n:"DS",r:"fr",models:[
 {n:"DS 3 Crossback",y0:2019,y1:2027,seg:"SUV premium urbain",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2019,2024,"Courroie humide","Turbo DI"),
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2019,2024,"Chaîne 7mm","CR"),
  E("E-Tense","Électrique",50,136,260,"ZKX",2019,2027,"Réducteur","BEV")]},
 {n:"DS 4 II",y0:2021,y1:2027,seg:"Compacte premium",e:[
  E("1.2 PureTech","Essence",1199,130,230,"EB2DTS",2021,2024,"Courroie humide","Turbo DI"),
  E("1.6 E-Tense","PHEV",1598,225,360,"EP6FDTX",2021,2027,"Chaîne","PHEV")]},
 {n:"DS 7",y0:2018,y1:2027,seg:"SUV premium",e:[
  E("1.5 BlueHDi","Diesel",1499,130,300,"DV5R",2018,2025,"Chaîne 7mm","CR"),
  E("2.0 BlueHDi","Diesel",1997,180,400,"DW10FC",2018,2024,"Courroie","CR"),
  E("E-Tense 4x4","PHEV",1598,300,520,"EP6FDTX",2019,2027,"Chaîne","PHEV AWD")]},
 {n:"DS 9",y0:2021,y1:2027,seg:"Berline premium",e:[E("E-Tense","PHEV",1598,225,360,"EP6FDTX",2021,2027,"Chaîne","PHEV")]}
]},
{n:"Dacia",r:"fr",models:[
 {n:"Sandero III",y0:2020,y1:2027,seg:"Citadine",e:[
  E("1.0 SCe","Essence",999,65,95,"B4D",2020,2027,"Chaîne","Atmo"),
  E("1.0 TCe","Essence",999,90,160,"H4Dt",2020,2027,"Chaîne","Turbo DI"),
  E("1.0 ECO-G","GPL",999,100,170,"H4Dt",2020,2027,"Chaîne","Turbo GPL")]},
 {n:"Duster II",y0:2018,y1:2024,seg:"SUV",e:[
  E("1.0 TCe","Essence",999,100,160,"H4Dt",2019,2024,"Chaîne","Turbo DI"),
  E("1.3 TCe","Essence",1332,150,250,"H5Ht",2019,2024,"Chaîne","Turbo DI"),
  E("1.5 Blue dCi","Diesel",1461,115,260,"K9K",2018,2024,"Courroie","CR")]},
 {n:"Duster III",y0:2024,y1:2027,seg:"SUV",e:[
  E("1.0 ECO-G","GPL",999,100,170,"H4Dt",2024,2027,"Chaîne","Turbo GPL"),
  E("1.2 TCe MHEV","Hybride",1199,130,230,"HR12",2024,2027,"Chaîne","MHEV 48V"),
  E("1.6 Hybrid","Hybride",1598,140,205,"H4M",2024,2027,"Chaîne","HEV")]},
 {n:"Jogger",y0:2022,y1:2027,seg:"Break 7 places",e:[
  E("1.0 TCe","Essence",999,110,200,"H4Dt",2022,2027,"Chaîne","Turbo DI"),
  E("1.6 Hybrid","Hybride",1598,140,205,"H4M",2023,2027,"Chaîne","HEV")]},
 {n:"Spring",y0:2021,y1:2027,seg:"Citadine EV",e:[
  E("EV26 45","Électrique",26,45,125,"4DB",2021,2024,"Réducteur","BEV"),
  E("EV26 65","Électrique",26,65,113,"4DB",2022,2027,"Réducteur","BEV")]},
 {n:"Bigster",y0:2025,y1:2027,seg:"SUV compact",e:[
  E("1.2 TCe MHEV","Hybride",1199,130,230,"HR12",2025,2027,"Chaîne","MHEV 48V"),
  E("1.2 TCe 4x4","Hybride",1199,140,240,"HR12",2025,2027,"Chaîne","MHEV 48V"),
  E("1.8 Hybrid","Hybride",1798,155,230,"H5F",2025,2027,"Chaîne","HEV")]},
 {n:"Logan III",y0:2020,y1:2027,seg:"Berline",e:[
  E("1.0 SCe","Essence",999,65,95,"B4D",2020,2027,"Chaîne","Atmo"),
  E("1.0 ECO-G","GPL",999,100,170,"H4Dt",2020,2027,"Chaîne","Turbo GPL")]}
]},
{n:"Alpine",r:"fr",models:[
 {n:"A110",y0:2018,y1:2027,seg:"Coupé sport",e:[
  E("1.8 Turbo","Essence",1798,252,320,"M5Pt",2018,2027,"Chaîne","Turbo DI"),
  E("1.8 Turbo S","Essence",1798,300,340,"M5Pt",2019,2027,"Chaîne","Turbo DI"),
  E("1.8 GT","Essence",1798,340,420,"M5Pt",2022,2027,"Chaîne","Turbo DI")]},
 {n:"A290",y0:2024,y1:2027,seg:"Citadine sport EV",e:[
  E("EV52 180","Électrique",52,180,285,"5AS",2024,2027,"Réducteur","BEV"),
  E("EV52 220","Électrique",52,220,300,"5AS",2024,2027,"Réducteur","BEV")]},
 {n:"A390",y0:2025,y1:2027,seg:"SUV sport EV",e:[E("EV89 400","Électrique",89,400,650,"AMP",2025,2027,"Réducteur","BEV AWD")]}
]},
/* ───────── EUROPÉENNES ───────── */
{n:"Volkswagen",r:"eu",models:[
 {n:"Polo VI",y0:2018,y1:2027,seg:"Citadine",e:[
  E("1.0 MPI","Essence",999,80,95,"CHY",2018,2024,"Chaîne","Atmo"),
  E("1.0 TSI","Essence",999,95,175,"DKR",2018,2027,"Chaîne","Turbo DI"),
  E("1.0 TSI","Essence",999,110,200,"DKZ",2018,2027,"Chaîne","Turbo DI"),
  E("2.0 GTI","Essence",1984,200,320,"CZP",2018,2024,"Chaîne","Turbo DI")]},
 {n:"Golf VIII",y0:2019,y1:2027,seg:"Compacte",e:[
  E("1.0 TSI","Essence",999,110,200,"DKZ",2019,2027,"Chaîne","Turbo DI"),
  E("1.5 TSI","Essence",1498,130,200,"DPC",2019,2027,"Courroie","Turbo DI"),
  E("1.5 eTSI","Hybride",1498,150,250,"DPCA",2019,2027,"Courroie","MHEV 48V"),
  E("2.0 TDI","Diesel",1968,115,300,"DSU",2019,2027,"Courroie","CR"),
  E("2.0 TDI","Diesel",1968,150,360,"DFGA",2019,2027,"Courroie","CR"),
  E("1.4 eHybrid","PHEV",1395,204,350,"DGEA",2020,2027,"Courroie","PHEV"),
  E("2.0 GTI","Essence",1984,245,370,"DNPA",2020,2027,"Chaîne","Turbo DI"),
  E("2.0 R","Essence",1984,320,420,"DNFG",2021,2027,"Chaîne","Turbo DI")]},
 {n:"T-Roc",y0:2018,y1:2027,seg:"SUV urbain",e:[
  E("1.0 TSI","Essence",999,110,200,"DKZ",2018,2027,"Chaîne","Turbo DI"),
  E("1.5 TSI","Essence",1498,150,250,"DPCA",2018,2027,"Courroie","Turbo DI"),
  E("2.0 TDI","Diesel",1968,150,340,"DFGA",2018,2024,"Courroie","CR")]},
 {n:"Tiguan III",y0:2024,y1:2027,seg:"SUV compact",e:[
  E("1.5 eTSI","Hybride",1498,150,250,"DPCA",2024,2027,"Courroie","MHEV 48V"),
  E("2.0 TDI","Diesel",1968,150,360,"DXR",2024,2027,"Courroie","CR"),
  E("1.5 eHybrid","PHEV",1498,204,350,"DGEA",2024,2027,"Courroie","PHEV"),
  E("1.5 eHybrid","PHEV",1498,272,400,"DGEA",2024,2027,"Courroie","PHEV")]},
 {n:"Passat IX",y0:2024,y1:2027,seg:"Berline break",e:[
  E("1.5 eTSI","Hybride",1498,150,250,"DPCA",2024,2027,"Courroie","MHEV 48V"),
  E("2.0 TDI","Diesel",1968,150,360,"DXR",2024,2027,"Courroie","CR"),
  E("1.5 eHybrid","PHEV",1498,272,400,"DGEA",2024,2027,"Courroie","PHEV")]},
 {n:"ID.3",y0:2020,y1:2027,seg:"Compacte EV",e:[
  E("Pro 58","Électrique",58,204,310,"APP310",2020,2027,"Réducteur","BEV"),
  E("Pro S 77","Électrique",77,204,310,"APP310",2022,2027,"Réducteur","BEV"),
  E("GTX","Électrique",79,326,545,"APP310",2024,2027,"Réducteur","BEV AWD")]},
 {n:"ID.4",y0:2021,y1:2027,seg:"SUV EV",e:[
  E("Pro 77","Électrique",77,204,310,"APP310",2021,2027,"Réducteur","BEV"),
  E("GTX","Électrique",77,299,460,"APP310",2021,2027,"Réducteur","BEV AWD")]},
 {n:"ID.7",y0:2023,y1:2027,seg:"Berline EV",e:[
  E("Pro 77","Électrique",77,286,545,"APP550",2023,2027,"Réducteur","BEV"),
  E("Pro S 86","Électrique",86,286,545,"APP550",2023,2027,"Réducteur","BEV")]},
 {n:"ID.Buzz",y0:2022,y1:2027,seg:"Van EV",e:[
  E("Pro 77","Électrique",77,204,310,"APP310",2022,2027,"Réducteur","BEV"),
  E("GTX","Électrique",86,340,560,"APP550",2024,2027,"Réducteur","BEV AWD")]}
]},
{n:"Audi",r:"eu",models:[
 {n:"A3 8Y",y0:2020,y1:2027,seg:"Compacte premium",e:[
  E("30 TFSI","Essence",999,110,200,"DKZ",2020,2027,"Chaîne","Turbo DI"),
  E("35 TFSI","Essence",1498,150,250,"DPCA",2020,2027,"Courroie","Turbo DI"),
  E("35 TDI","Diesel",1968,150,360,"DFGA",2020,2027,"Courroie","CR"),
  E("40 TFSI e","PHEV",1395,204,350,"DGEA",2020,2027,"Courroie","PHEV"),
  E("S3","Essence",1984,333,420,"DNFG",2020,2027,"Chaîne","Turbo DI")]},
 {n:"Q4 e-tron",y0:2021,y1:2027,seg:"SUV EV",e:[
  E("40 e-tron","Électrique",77,204,310,"APP310",2021,2027,"Réducteur","BEV"),
  E("50 e-tron quattro","Électrique",77,299,460,"APP310",2021,2027,"Réducteur","BEV AWD")]},
 {n:"Q6 e-tron",y0:2024,y1:2027,seg:"SUV EV 800V",e:[
  E("quattro","Électrique",94,388,680,"PPE",2024,2027,"Réducteur","BEV AWD 800V"),
  E("SQ6","Électrique",94,490,855,"PPE",2024,2027,"Réducteur","BEV AWD 800V")]},
 {n:"A6 e-tron",y0:2024,y1:2027,seg:"Berline EV",e:[
  E("performance","Électrique",94,381,565,"PPE",2024,2027,"Réducteur","BEV 800V"),
  E("S6","Électrique",94,503,855,"PPE",2024,2027,"Réducteur","BEV AWD 800V")]},
 {n:"e-tron GT",y0:2021,y1:2027,seg:"GT EV",e:[
  E("quattro","Électrique",93,476,630,"J1",2021,2027,"Réducteur","BEV AWD 800V"),
  E("RS","Électrique",93,646,830,"J1",2021,2027,"Réducteur","BEV AWD 800V")]}
]},
{n:"BMW",r:"eu",models:[
 {n:"Série 1 F40",y0:2019,y1:2027,seg:"Compacte premium",e:[
  E("118i","Essence",1499,136,220,"B38",2019,2027,"Chaîne","Turbo DI"),
  E("120i","Essence",1998,178,280,"B48",2019,2027,"Chaîne","Turbo DI"),
  E("118d","Diesel",1995,150,320,"B47",2019,2027,"Chaîne","CR"),
  E("M135i","Essence",1998,306,450,"B48",2019,2027,"Chaîne","Turbo DI")]},
 {n:"Série 3 G20",y0:2019,y1:2027,seg:"Berline premium",e:[
  E("320i","Essence",1998,184,300,"B48",2019,2027,"Chaîne","Turbo DI"),
  E("320d","Diesel",1995,190,400,"B47",2019,2027,"Chaîne","CR"),
  E("330e","PHEV",1998,292,420,"B48",2019,2027,"Chaîne","PHEV"),
  E("M340i","Essence",2998,374,500,"B58",2019,2027,"Chaîne","Turbo DI")]},
 {n:"i4",y0:2021,y1:2027,seg:"Berline EV",e:[
  E("eDrive35","Électrique",70,286,400,"GEN5",2021,2027,"Réducteur","BEV"),
  E("eDrive40","Électrique",83,340,430,"GEN5",2021,2027,"Réducteur","BEV"),
  E("M50","Électrique",83,544,795,"GEN5",2021,2027,"Réducteur","BEV AWD")]},
 {n:"iX3",y0:2021,y1:2027,seg:"SUV EV",e:[E("50","Électrique",80,286,415,"GEN5",2021,2027,"Réducteur","BEV")]},
 {n:"X3 G45",y0:2024,y1:2027,seg:"SUV premium",e:[
  E("20 xDrive","Hybride",1998,208,330,"B48",2024,2027,"Chaîne","MHEV 48V"),
  E("30e xDrive","PHEV",1998,299,450,"B48",2024,2027,"Chaîne","PHEV"),
  E("M50 xDrive","Essence",2998,398,580,"B58",2024,2027,"Chaîne","Turbo DI")]}
]},
{n:"Mercedes",r:"eu",models:[
 {n:"Classe A W177",y0:2018,y1:2027,seg:"Compacte premium",e:[
  E("A 180","Essence",1332,136,200,"M282",2018,2027,"Chaîne","Turbo DI"),
  E("A 200","Essence",1332,163,250,"M282",2018,2027,"Chaîne","Turbo DI"),
  E("A 200 d","Diesel",1950,150,320,"OM654q",2018,2027,"Chaîne","CR"),
  E("A 250 e","PHEV",1332,218,350,"M282",2020,2027,"Chaîne","PHEV"),
  E("AMG A 45 S","Essence",1991,421,500,"M139",2019,2027,"Chaîne","Turbo DI")]},
 {n:"Classe C W206",y0:2021,y1:2027,seg:"Berline premium",e:[
  E("C 200","Hybride",1496,204,300,"M254",2021,2027,"Chaîne","MHEV 48V"),
  E("C 220 d","Diesel",1993,197,440,"OM654",2021,2027,"Chaîne","CR"),
  E("C 300 e","PHEV",1999,313,550,"M254",2021,2027,"Chaîne","PHEV")]},
 {n:"EQA",y0:2021,y1:2027,seg:"SUV EV",e:[
  E("250","Électrique",66,190,385,"EATS",2021,2027,"Réducteur","BEV"),
  E("350 4MATIC","Électrique",66,292,520,"EATS",2021,2027,"Réducteur","BEV AWD")]},
 {n:"EQE",y0:2022,y1:2027,seg:"Berline EV",e:[
  E("350+","Électrique",90,292,565,"EVA2",2022,2027,"Réducteur","BEV"),
  E("500 4MATIC","Électrique",90,408,858,"EVA2",2022,2027,"Réducteur","BEV AWD")]},
 {n:"GLC X254",y0:2022,y1:2027,seg:"SUV premium",e:[
  E("220 d","Diesel",1993,197,440,"OM654",2022,2027,"Chaîne","CR"),
  E("300 e","PHEV",1999,313,550,"M254",2022,2027,"Chaîne","PHEV")]}
]},
{n:"Skoda",r:"eu",models:[
 {n:"Octavia IV",y0:2020,y1:2027,seg:"Compacte",e:[
  E("1.0 TSI","Essence",999,110,200,"DKZ",2020,2027,"Chaîne","Turbo DI"),
  E("1.5 TSI","Essence",1498,150,250,"DPCA",2020,2027,"Courroie","Turbo DI"),
  E("2.0 TDI","Diesel",1968,150,360,"DFGA",2020,2027,"Courroie","CR"),
  E("1.4 iV","PHEV",1395,204,350,"DGEA",2020,2027,"Courroie","PHEV"),
  E("2.0 RS","Essence",1984,265,370,"DNPA",2020,2027,"Chaîne","Turbo DI")]},
 {n:"Enyaq iV",y0:2021,y1:2027,seg:"SUV EV",e:[
  E("60","Électrique",58,179,310,"APP310",2021,2027,"Réducteur","BEV"),
  E("80","Électrique",77,204,310,"APP310",2021,2027,"Réducteur","BEV"),
  E("85x","Électrique",77,286,545,"APP310",2024,2027,"Réducteur","BEV AWD")]},
 {n:"Elroq",y0:2025,y1:2027,seg:"SUV EV compact",e:[
  E("50","Électrique",52,170,310,"APP310",2025,2027,"Réducteur","BEV"),
  E("60","Électrique",59,204,310,"APP310",2025,2027,"Réducteur","BEV"),
  E("85","Électrique",77,286,545,"APP310",2025,2027,"Réducteur","BEV")]},
 {n:"Kodiaq II",y0:2024,y1:2027,seg:"SUV 7 places",e:[
  E("1.5 TSI mHEV","Hybride",1498,150,250,"DPCA",2024,2027,"Courroie","MHEV 48V"),
  E("2.0 TDI","Diesel",1968,193,400,"DXR",2024,2027,"Courroie","CR"),
  E("1.5 TSI iV","PHEV",1498,204,350,"DGEA",2024,2027,"Courroie","PHEV")]},
 {n:"Superb IV",y0:2024,y1:2027,seg:"Berline break",e:[
  E("1.5 TSI mHEV","Hybride",1498,150,250,"DPCA",2024,2027,"Courroie","MHEV 48V"),
  E("2.0 TDI","Diesel",1968,193,400,"DXR",2024,2027,"Courroie","CR")]}
]},
{n:"Seat",r:"eu",models:[
 {n:"Leon IV",y0:2020,y1:2027,seg:"Compacte",e:[
  E("1.0 TSI","Essence",999,110,200,"DKZ",2020,2027,"Chaîne","Turbo DI"),
  E("1.5 TSI","Essence",1498,150,250,"DPCA",2020,2027,"Courroie","Turbo DI"),
  E("2.0 TDI","Diesel",1968,150,360,"DFGA",2020,2027,"Courroie","CR"),
  E("1.4 e-Hybrid","PHEV",1395,204,350,"DGEA",2020,2027,"Courroie","PHEV")]},
 {n:"Ateca",y0:2018,y1:2027,seg:"SUV compact",e:[
  E("1.5 TSI","Essence",1498,150,250,"DPCA",2018,2027,"Courroie","Turbo DI"),
  E("2.0 TDI","Diesel",1968,150,340,"DFGA",2018,2024,"Courroie","CR")]}
]},
{n:"Cupra",r:"eu",models:[
 {n:"Formentor",y0:2020,y1:2027,seg:"SUV coupé sport",e:[
  E("1.5 TSI","Essence",1498,150,250,"DPCA",2020,2027,"Courroie","Turbo DI"),
  E("2.0 TSI","Essence",1984,310,400,"DNFG",2020,2027,"Chaîne","Turbo DI"),
  E("VZ5","Essence",2480,390,480,"DNWA",2021,2027,"Chaîne","Turbo DI 5cyl"),
  E("1.4 e-Hybrid","PHEV",1395,245,400,"DGEA",2021,2027,"Courroie","PHEV")]},
 {n:"Born",y0:2021,y1:2027,seg:"Compacte EV",e:[
  E("58","Électrique",58,204,310,"APP310",2021,2027,"Réducteur","BEV"),
  E("77","Électrique",77,231,310,"APP310",2022,2027,"Réducteur","BEV")]},
 {n:"Tavascan",y0:2024,y1:2027,seg:"SUV coupé EV",e:[
  E("V1","Électrique",77,286,545,"APP310",2024,2027,"Réducteur","BEV"),
  E("VZ","Électrique",77,340,545,"APP310",2024,2027,"Réducteur","BEV AWD")]},
 {n:"Terramar",y0:2024,y1:2027,seg:"SUV compact",e:[
  E("1.5 eTSI","Hybride",1498,150,250,"DPCA",2024,2027,"Courroie","MHEV 48V"),
  E("1.5 e-Hybrid","PHEV",1498,272,400,"DGEA",2024,2027,"Courroie","PHEV")]}
]},
{n:"Opel",r:"eu",models:[
 {n:"Corsa F",y0:2019,y1:2027,seg:"Citadine",e:[
  E("1.2 Turbo","Essence",1199,100,205,"EB2DT",2019,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,100,205,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("Corsa-e","Électrique",50,136,260,"ZKX",2019,2027,"Réducteur","BEV")]},
 {n:"Astra L",y0:2021,y1:2027,seg:"Compacte",e:[
  E("1.2 Turbo","Essence",1199,130,230,"EB2DTS",2021,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("1.5 Diesel","Diesel",1499,130,300,"DV5R",2021,2025,"Chaîne 7mm","CR"),
  E("1.6 PHEV","PHEV",1598,180,360,"EP6FDTX",2022,2027,"Chaîne","PHEV")]},
 {n:"Mokka B",y0:2021,y1:2027,seg:"SUV urbain",e:[
  E("1.2 Turbo","Essence",1199,130,230,"EB2DTS",2021,2024,"Courroie humide","Turbo DI"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("Mokka-e","Électrique",50,136,260,"ZKX",2021,2027,"Réducteur","BEV")]},
 {n:"Grandland II",y0:2024,y1:2027,seg:"SUV compact",e:[
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("Electric 73","Électrique",73,210,345,"STLA",2024,2027,"Réducteur","BEV")]}
]},
{n:"Fiat",r:"eu",models:[
 {n:"500e",y0:2020,y1:2027,seg:"Citadine EV",e:[
  E("24 kWh","Électrique",24,95,220,"EV-500",2020,2027,"Réducteur","BEV"),
  E("42 kWh","Électrique",42,118,220,"EV-500",2020,2027,"Réducteur","BEV")]},
 {n:"Panda III",y0:2018,y1:2027,seg:"Citadine",e:[E("1.0 Hybrid","Hybride",999,70,92,"FireFly",2020,2027,"Courroie","MHEV 12V")]},
 {n:"600",y0:2023,y1:2027,seg:"SUV urbain",e:[
  E("1.2 Hybrid","Hybride",1199,100,205,"EB2LTEDH",2023,2027,"Chaîne","MHEV 48V"),
  E("600e","Électrique",54,156,260,"ZKX",2023,2027,"Réducteur","BEV")]},
 {n:"Grande Panda",y0:2024,y1:2027,seg:"Citadine",e:[
  E("1.2 Hybrid","Hybride",1199,100,205,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("Electric","Électrique",44,113,120,"STLA",2024,2027,"Réducteur","BEV")]},
 {n:"Tipo",y0:2018,y1:2027,seg:"Compacte",e:[
  E("1.0 FireFly","Essence",999,100,190,"FireFly",2018,2024,"Courroie","Turbo DI"),
  E("1.6 MultiJet","Diesel",1598,120,320,"MultiJet",2018,2024,"Courroie","CR")]},
 {n:"Ducato III",y0:2018,y1:2027,seg:"Utilitaire",e:[
  E("2.2 MultiJet","Diesel",2287,140,350,"F1C",2018,2027,"Courroie","CR"),
  E("2.2 MultiJet","Diesel",2287,180,400,"F1C",2018,2027,"Courroie","CR")]}
]},
{n:"Alfa Romeo",r:"eu",models:[
 {n:"Giulia",y0:2018,y1:2027,seg:"Berline sport",e:[
  E("2.0 Turbo","Essence",1995,200,330,"GME",2018,2027,"Chaîne","Turbo DI"),
  E("2.0 Turbo QV","Essence",1995,280,400,"GME",2018,2027,"Chaîne","Turbo DI"),
  E("2.2 JTDM","Diesel",2143,190,450,"JTDM",2018,2024,"Courroie","CR"),
  E("2.9 V6 Quadrifoglio","Essence",2891,520,600,"690T",2018,2027,"Chaîne","Turbo DI")]},
 {n:"Stelvio",y0:2018,y1:2027,seg:"SUV sport",e:[
  E("2.0 Turbo","Essence",1995,280,400,"GME",2018,2027,"Chaîne","Turbo DI"),
  E("2.2 JTDM","Diesel",2143,210,470,"JTDM",2018,2024,"Courroie","CR")]},
 {n:"Tonale",y0:2022,y1:2027,seg:"SUV compact",e:[
  E("1.5 Hybrid","Hybride",1469,130,240,"GSE",2022,2027,"Chaîne","MHEV 48V"),
  E("1.5 Hybrid","Hybride",1469,160,240,"GSE",2022,2027,"Chaîne","MHEV 48V"),
  E("1.3 PHEV Q4","PHEV",1332,280,400,"GSE",2022,2027,"Chaîne","PHEV AWD")]},
 {n:"Junior",y0:2024,y1:2027,seg:"SUV urbain",e:[
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("Elettrica","Électrique",54,156,260,"ZKX",2024,2027,"Réducteur","BEV"),
  E("Veloce","Électrique",54,240,345,"ZKX",2024,2027,"Réducteur","BEV")]}
]},
{n:"Volvo",r:"eu",models:[
 {n:"XC40",y0:2018,y1:2027,seg:"SUV compact premium",e:[
  E("B3","Hybride",1969,163,265,"B420T",2020,2027,"Courroie","MHEV 48V"),
  E("B4","Hybride",1969,197,300,"B420T",2020,2027,"Courroie","MHEV 48V"),
  E("T5 Recharge","PHEV",1498,262,425,"B315T",2020,2027,"Courroie","PHEV"),
  E("Recharge Twin","Électrique",78,408,660,"SPA",2021,2027,"Réducteur","BEV AWD")]},
 {n:"EX30",y0:2024,y1:2027,seg:"SUV EV compact",e:[
  E("Single 51","Électrique",51,272,343,"SEA",2024,2027,"Réducteur","BEV"),
  E("Twin 69","Électrique",69,428,543,"SEA",2024,2027,"Réducteur","BEV AWD")]},
 {n:"EX90",y0:2024,y1:2027,seg:"SUV EV 7 places",e:[
  E("Twin","Électrique",111,449,770,"SPA2",2024,2027,"Réducteur","BEV AWD"),
  E("Twin Performance","Électrique",111,517,910,"SPA2",2024,2027,"Réducteur","BEV AWD")]},
 {n:"XC60 II",y0:2018,y1:2027,seg:"SUV premium",e:[
  E("B5","Hybride",1969,250,350,"B420T",2019,2027,"Courroie","MHEV 48V"),
  E("T8 Recharge","PHEV",1969,455,709,"B420T",2019,2027,"Courroie","PHEV AWD")]}
]},
{n:"Polestar",r:"eu",models:[
 {n:"2",y0:2020,y1:2027,seg:"Berline EV",e:[
  E("Standard","Électrique",69,272,340,"CMA",2020,2027,"Réducteur","BEV"),
  E("Long Range Dual","Électrique",82,421,740,"CMA",2023,2027,"Réducteur","BEV AWD")]},
 {n:"3",y0:2024,y1:2027,seg:"SUV EV",e:[E("Long Range Dual","Électrique",111,517,910,"SPA2",2024,2027,"Réducteur","BEV AWD")]},
 {n:"4",y0:2024,y1:2027,seg:"SUV coupé EV",e:[E("Long Range Dual","Électrique",100,544,868,"SEA",2024,2027,"Réducteur","BEV AWD")]}
]},
{n:"Mini",r:"eu",models:[
 {n:"Cooper III",y0:2018,y1:2024,seg:"Citadine premium",e:[
  E("Cooper","Essence",1499,136,220,"B38",2018,2024,"Chaîne","Turbo DI"),
  E("Cooper S","Essence",1998,192,280,"B48",2018,2024,"Chaîne","Turbo DI"),
  E("Cooper SE","Électrique",32,184,270,"F56",2019,2024,"Réducteur","BEV")]},
 {n:"Cooper IV",y0:2024,y1:2027,seg:"Citadine premium",e:[
  E("C","Essence",1499,163,250,"B38",2024,2027,"Chaîne","Turbo DI"),
  E("E","Électrique",40,184,290,"J01",2024,2027,"Réducteur","BEV"),
  E("SE","Électrique",54,218,330,"J01",2024,2027,"Réducteur","BEV")]},
 {n:"Countryman III",y0:2024,y1:2027,seg:"SUV compact premium",e:[
  E("SE ALL4","Électrique",66,313,494,"U25",2024,2027,"Réducteur","BEV AWD")]}
]},
{n:"Porsche",r:"eu",models:[
 {n:"911 992",y0:2019,y1:2027,seg:"Coupé sport",e:[
  E("Carrera","Essence",2981,385,450,"MA2",2019,2027,"Chaîne","Turbo DI Boxer6"),
  E("Carrera S","Essence",2981,450,530,"MA2",2019,2027,"Chaîne","Turbo DI Boxer6"),
  E("Turbo S","Essence",3745,650,800,"MA2",2020,2027,"Chaîne","Turbo DI Boxer6"),
  E("GT3","Essence",3996,510,470,"MA1",2021,2027,"Chaîne","Atmo Boxer6")]},
 {n:"Taycan",y0:2019,y1:2027,seg:"Berline sport EV",e:[
  E("4S","Électrique",93,530,650,"J1",2019,2027,"Réducteur 2v","BEV AWD 800V"),
  E("Turbo S","Électrique",93,761,1050,"J1",2019,2027,"Réducteur 2v","BEV AWD 800V")]},
 {n:"Macan II",y0:2024,y1:2027,seg:"SUV EV",e:[
  E("4","Électrique",100,408,650,"PPE",2024,2027,"Réducteur","BEV AWD 800V"),
  E("Turbo","Électrique",100,639,1130,"PPE",2024,2027,"Réducteur","BEV AWD 800V")]},
 {n:"Cayenne III",y0:2018,y1:2027,seg:"SUV sport",e:[
  E("S","Essence",2894,440,550,"EA839",2018,2027,"Chaîne","Turbo DI V6"),
  E("E-Hybrid","PHEV",2995,470,700,"EA839",2018,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Land Rover",r:"eu",models:[
 {n:"Defender",y0:2020,y1:2027,seg:"SUV tout-terrain",e:[
  E("D250","Diesel",2996,249,600,"Ingenium",2020,2027,"Chaîne","CR I6"),
  E("P400e","PHEV",1997,404,640,"Ingenium",2021,2027,"Chaîne","PHEV AWD"),
  E("P525 V8","Essence",4999,525,625,"AJ133",2021,2027,"Chaîne","V8 compresseur")]},
 {n:"Range Rover Evoque II",y0:2019,y1:2027,seg:"SUV premium urbain",e:[
  E("D200","Diesel",1997,204,430,"Ingenium",2019,2027,"Chaîne","CR"),
  E("P300e","PHEV",1498,309,540,"Ingenium",2020,2027,"Chaîne","PHEV AWD")]},
 {n:"Range Rover Sport",y0:2022,y1:2027,seg:"SUV sport premium",e:[
  E("D300","Diesel",2996,300,650,"Ingenium",2022,2027,"Chaîne","CR I6"),
  E("P550e","PHEV",2996,550,800,"Ingenium",2022,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Jaguar",r:"eu",models:[
 {n:"I-Pace",y0:2018,y1:2027,seg:"SUV EV",e:[E("EV400","Électrique",90,400,696,"J1",2018,2027,"Réducteur","BEV AWD")]},
 {n:"F-Pace",y0:2018,y1:2027,seg:"SUV sport",e:[
  E("P400","Hybride",2996,400,550,"Ingenium",2020,2027,"Chaîne","MHEV 48V I6"),
  E("P400e","PHEV",1997,404,640,"Ingenium",2021,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Bentley",r:"eu",models:[
 {n:"Continental GT III",y0:2018,y1:2027,seg:"GT luxe",e:[
  E("V8","Essence",3996,550,770,"EA825",2019,2027,"Chaîne","Turbo DI V8"),
  E("Speed Hybrid","PHEV",3996,782,1000,"EA825",2024,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Rolls-Royce",r:"eu",models:[
 {n:"Spectre",y0:2023,y1:2027,seg:"GT luxe EV",e:[E("EV","Électrique",102,585,900,"ARCH",2023,2027,"Réducteur","BEV AWD")]},
 {n:"Cullinan",y0:2018,y1:2027,seg:"SUV luxe",e:[E("V12","Essence",6749,571,850,"N74",2018,2027,"Chaîne","Turbo DI V12")]}
]},
{n:"Ferrari",r:"eu",models:[
 {n:"296 GTB",y0:2022,y1:2027,seg:"Supercar",e:[E("V6 Hybrid","PHEV",2992,830,740,"F163",2022,2027,"Chaîne","PHEV V6")]},
 {n:"SF90",y0:2019,y1:2027,seg:"Supercar",e:[E("V8 Hybrid","PHEV",3990,1000,800,"F154",2019,2027,"Chaîne","PHEV AWD")]},
 {n:"Purosangue",y0:2022,y1:2027,seg:"SUV sport",e:[E("V12","Essence",6496,725,716,"F140",2022,2027,"Chaîne","Atmo V12")]}
]},
{n:"Lamborghini",r:"eu",models:[
 {n:"Revuelto",y0:2023,y1:2027,seg:"Supercar",e:[E("V12 Hybrid","PHEV",6498,1015,725,"L545",2023,2027,"Chaîne","PHEV AWD V12")]},
 {n:"Urus SE",y0:2024,y1:2027,seg:"SUV supercar",e:[E("V8 Hybrid","PHEV",3996,800,950,"EA825",2024,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Maserati",r:"eu",models:[
 {n:"Grecale",y0:2022,y1:2027,seg:"SUV premium",e:[
  E("GT","Hybride",1995,300,450,"GME",2022,2027,"Chaîne","MHEV 48V"),
  E("Trofeo","Essence",2992,530,620,"Nettuno",2022,2027,"Chaîne","Turbo DI V6"),
  E("Folgore","Électrique",96,557,820,"STLA",2024,2027,"Réducteur","BEV AWD")]},
 {n:"MC20",y0:2020,y1:2027,seg:"Supercar",e:[E("Nettuno","Essence",2992,630,730,"Nettuno",2020,2027,"Chaîne","Turbo DI V6")]}
]},
{n:"Aston Martin",r:"eu",models:[
 {n:"DB12",y0:2023,y1:2027,seg:"GT sport",e:[E("V8","Essence",3982,680,800,"M177",2023,2027,"Chaîne","Turbo DI V8")]},
 {n:"DBX707",y0:2022,y1:2027,seg:"SUV supercar",e:[E("V8","Essence",3982,707,900,"M177",2022,2027,"Chaîne","Turbo DI V8")]}
]},
{n:"McLaren",r:"eu",models:[
 {n:"Artura",y0:2021,y1:2027,seg:"Supercar",e:[E("V6 Hybrid","PHEV",2993,680,720,"M630",2021,2027,"Chaîne","PHEV V6")]},
 {n:"750S",y0:2023,y1:2027,seg:"Supercar",e:[E("V8","Essence",3994,750,800,"M840T",2023,2027,"Chaîne","Turbo DI V8")]}
]},
/* ───────── AMÉRICAINES ───────── */
{n:"Tesla",r:"us",models:[
 {n:"Model 3",y0:2018,y1:2027,seg:"Berline EV",e:[
  E("RWD 60","Électrique",60,283,420,"3D3",2019,2027,"Réducteur","BEV"),
  E("Long Range","Électrique",75,498,660,"3D3",2018,2027,"Réducteur","BEV AWD"),
  E("Performance","Électrique",79,513,740,"3D3",2018,2027,"Réducteur","BEV AWD")]},
 {n:"Model Y",y0:2020,y1:2027,seg:"SUV EV",e:[
  E("RWD","Électrique",60,299,420,"3D3",2021,2027,"Réducteur","BEV"),
  E("Long Range","Électrique",75,514,660,"3D3",2020,2027,"Réducteur","BEV AWD"),
  E("Performance","Électrique",79,534,740,"3D3",2020,2027,"Réducteur","BEV AWD")]},
 {n:"Model S",y0:2018,y1:2027,seg:"Berline EV luxe",e:[
  E("Dual Motor","Électrique",100,670,930,"S1",2018,2027,"Réducteur","BEV AWD"),
  E("Plaid","Électrique",100,1020,1420,"S1",2021,2027,"Réducteur","BEV AWD Tri")]},
 {n:"Model X",y0:2018,y1:2027,seg:"SUV EV luxe",e:[E("Plaid","Électrique",100,1020,1420,"X1",2021,2027,"Réducteur","BEV AWD Tri")]},
 {n:"Cybertruck",y0:2024,y1:2027,seg:"Pick-up EV",e:[
  E("AWD","Électrique",123,600,930,"CT1",2024,2027,"Réducteur","BEV AWD 800V"),
  E("Cyberbeast","Électrique",123,845,1400,"CT1",2024,2027,"Réducteur","BEV AWD Tri")]}
]},
{n:"Ford",r:"us",models:[
 {n:"Focus IV",y0:2018,y1:2025,seg:"Compacte",e:[
  E("1.0 EcoBoost","Hybride",999,125,170,"Fox",2020,2025,"Courroie humide","MHEV 48V"),
  E("1.0 EcoBoost","Essence",999,125,200,"Fox",2018,2023,"Courroie humide","Turbo DI"),
  E("1.5 EcoBlue","Diesel",1499,120,300,"Panther",2018,2025,"Chaîne","CR"),
  E("2.0 EcoBlue","Diesel",1995,190,400,"Panther",2019,2025,"Chaîne","CR")]},
 {n:"Puma",y0:2019,y1:2027,seg:"SUV urbain",e:[
  E("1.0 EcoBoost","Hybride",999,125,170,"Fox",2020,2027,"Courroie humide","MHEV 48V"),
  E("1.0 EcoBoost","Hybride",999,155,240,"Fox",2020,2027,"Courroie humide","MHEV 48V"),
  E("Gen-E","Électrique",43,168,290,"GE1",2025,2027,"Réducteur","BEV")]},
 {n:"Kuga III",y0:2019,y1:2027,seg:"SUV compact",e:[
  E("1.5 EcoBoost","Essence",1499,150,240,"Dragon",2019,2024,"Courroie humide","Turbo DI"),
  E("2.5 PHEV","PHEV",2488,225,200,"Duratec",2019,2027,"Chaîne","PHEV"),
  E("2.5 Hybrid","Hybride",2488,180,200,"Duratec",2019,2027,"Chaîne","HEV")]},
 {n:"Mustang Mach-E",y0:2021,y1:2027,seg:"SUV EV",e:[
  E("Standard 70","Électrique",70,269,430,"GE1",2021,2027,"Réducteur","BEV"),
  E("Extended 91","Électrique",91,294,430,"GE1",2021,2027,"Réducteur","BEV"),
  E("GT","Électrique",91,487,860,"GE1",2021,2027,"Réducteur","BEV AWD")]},
 {n:"Explorer EV",y0:2024,y1:2027,seg:"SUV EV",e:[
  E("Standard","Électrique",52,170,310,"MEB",2024,2027,"Réducteur","BEV"),
  E("Extended","Électrique",77,286,545,"MEB",2024,2027,"Réducteur","BEV")]},
 {n:"Ranger",y0:2018,y1:2027,seg:"Pick-up",e:[
  E("2.0 EcoBlue","Diesel",1995,170,405,"Panther",2018,2027,"Chaîne","CR"),
  E("2.0 EcoBlue BiTurbo","Diesel",1995,205,500,"Panther",2019,2027,"Chaîne","CR BiTurbo"),
  E("3.0 V6 EcoBlue","Diesel",2993,240,600,"Lion",2022,2027,"Chaîne","CR V6")]}
]},
{n:"Jeep",r:"us",models:[
 {n:"Renegade",y0:2018,y1:2025,seg:"SUV urbain",e:[
  E("1.3 T4","Essence",1332,150,270,"GSE",2018,2025,"Chaîne","Turbo DI"),
  E("1.6 MultiJet","Diesel",1598,120,320,"MultiJet",2018,2024,"Courroie","CR"),
  E("4xe","PHEV",1332,190,400,"GSE",2020,2025,"Chaîne","PHEV AWD")]},
 {n:"Compass II",y0:2018,y1:2027,seg:"SUV compact",e:[
  E("1.3 T4","Essence",1332,150,270,"GSE",2018,2025,"Chaîne","Turbo DI"),
  E("1.6 MultiJet","Diesel",1598,130,320,"MultiJet",2018,2024,"Courroie","CR"),
  E("4xe","PHEV",1332,240,400,"GSE",2020,2027,"Chaîne","PHEV AWD"),
  E("1.2 Hybrid","Hybride",1199,136,230,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V")]},
 {n:"Avenger",y0:2023,y1:2027,seg:"SUV urbain",e:[
  E("1.2 Turbo","Essence",1199,100,205,"EB2DT",2023,2024,"Courroie humide","Turbo DI"),
  E("1.2 e-Hybrid","Hybride",1199,100,205,"EB2LTEDH",2024,2027,"Chaîne","MHEV 48V"),
  E("Electric","Électrique",54,156,260,"ZKX",2023,2027,"Réducteur","BEV")]},
 {n:"Wrangler JL",y0:2018,y1:2027,seg:"Tout-terrain",e:[
  E("2.0 T","Essence",1995,272,400,"GME",2018,2027,"Chaîne","Turbo DI"),
  E("4xe","PHEV",1995,380,637,"GME",2021,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Chevrolet",r:"us",models:[
 {n:"Bolt EV",y0:2018,y1:2024,seg:"Compacte EV",e:[E("60 kWh","Électrique",60,204,360,"BEV2",2018,2024,"Réducteur","BEV")]},
 {n:"Equinox EV",y0:2024,y1:2027,seg:"SUV EV",e:[E("Ultium","Électrique",85,292,440,"BEV3",2024,2027,"Réducteur","BEV")]},
 {n:"Corvette C8",y0:2020,y1:2027,seg:"Supercar",e:[
  E("Stingray","Essence",6162,495,637,"LT2",2020,2027,"Chaîne","Atmo V8"),
  E("E-Ray","Hybride",6162,655,807,"LT2",2024,2027,"Chaîne","HEV AWD V8")]}
]},
{n:"Cadillac",r:"us",models:[
 {n:"Lyriq",y0:2023,y1:2027,seg:"SUV EV luxe",e:[E("Ultium 102","Électrique",102,340,440,"BEV3",2023,2027,"Réducteur","BEV")]}
]},
{n:"Rivian",r:"us",models:[
 {n:"R1T",y0:2023,y1:2027,seg:"Pick-up EV",e:[
  E("Dual 135","Électrique",135,533,830,"R1",2023,2027,"Réducteur","BEV AWD"),
  E("Quad","Électrique",135,850,1230,"R1",2023,2027,"Réducteur","BEV AWD Quad")]},
 {n:"R1S",y0:2023,y1:2027,seg:"SUV EV 7 places",e:[E("Dual 135","Électrique",135,533,830,"R1",2023,2027,"Réducteur","BEV AWD")]},
 {n:"R2",y0:2026,y1:2027,seg:"SUV EV compact",e:[E("Dual 90","Électrique",90,420,600,"R2",2026,2027,"Réducteur","BEV AWD")]}
]},
{n:"Lucid",r:"us",models:[
 {n:"Air",y0:2023,y1:2027,seg:"Berline EV luxe",e:[
  E("Pure","Électrique",88,480,700,"LEAP",2023,2027,"Réducteur","BEV 900V"),
  E("Grand Touring","Électrique",112,819,1200,"LEAP",2023,2027,"Réducteur","BEV AWD 900V")]},
 {n:"Gravity",y0:2025,y1:2027,seg:"SUV EV luxe",e:[E("Grand Touring","Électrique",123,828,1200,"LEAP",2025,2027,"Réducteur","BEV AWD 900V")]}
]},
/* ───────── ASIATIQUES ───────── */
{n:"Toyota",r:"as",models:[
 {n:"Yaris IV",y0:2020,y1:2027,seg:"Citadine",e:[
  E("1.5 Hybrid","Hybride",1490,116,141,"M15A",2020,2027,"Chaîne","HEV"),
  E("1.5 Hybrid","Hybride",1490,130,141,"M15A",2024,2027,"Chaîne","HEV"),
  E("GR 1.6T","Essence",1618,280,390,"G16E",2020,2027,"Chaîne","Turbo DI 3cyl")]},
 {n:"Yaris Cross",y0:2021,y1:2027,seg:"SUV urbain",e:[
  E("1.5 Hybrid","Hybride",1490,116,141,"M15A",2021,2027,"Chaîne","HEV"),
  E("1.5 Hybrid","Hybride",1490,130,141,"M15A",2024,2027,"Chaîne","HEV")]},
 {n:"Corolla XII",y0:2019,y1:2027,seg:"Compacte",e:[
  E("1.8 Hybrid","Hybride",1798,140,142,"2ZR",2019,2027,"Chaîne","HEV"),
  E("2.0 Hybrid","Hybride",1987,196,190,"M20A",2019,2027,"Chaîne","HEV"),
  E("GR 1.6T","Essence",1618,300,400,"G16E",2023,2027,"Chaîne","Turbo DI 3cyl")]},
 {n:"C-HR II",y0:2023,y1:2027,seg:"SUV coupé",e:[
  E("1.8 Hybrid","Hybride",1798,140,142,"2ZR",2023,2027,"Chaîne","HEV"),
  E("2.0 Hybrid","Hybride",1987,197,190,"M20A",2023,2027,"Chaîne","HEV"),
  E("2.0 PHEV","PHEV",1987,223,190,"M20A",2023,2027,"Chaîne","PHEV")]},
 {n:"RAV4 V",y0:2019,y1:2027,seg:"SUV compact",e:[
  E("2.5 Hybrid","Hybride",2487,218,221,"A25A",2019,2027,"Chaîne","HEV"),
  E("2.5 PHEV","PHEV",2487,306,227,"A25A",2020,2027,"Chaîne","PHEV AWD")]},
 {n:"bZ4X",y0:2022,y1:2027,seg:"SUV EV",e:[
  E("71 kWh","Électrique",71,204,266,"eTNGA",2022,2027,"Réducteur","BEV"),
  E("AWD","Électrique",71,218,337,"eTNGA",2022,2027,"Réducteur","BEV AWD")]},
 {n:"Land Cruiser 250",y0:2024,y1:2027,seg:"Tout-terrain",e:[E("2.8 D-4D","Diesel",2755,204,500,"1GD",2024,2027,"Chaîne","CR")]},
 {n:"Hilux",y0:2018,y1:2027,seg:"Pick-up",e:[
  E("2.4 D-4D","Diesel",2393,150,400,"2GD",2018,2027,"Chaîne","CR"),
  E("2.8 D-4D","Diesel",2755,204,500,"1GD",2020,2027,"Chaîne","CR")]}
]},
{n:"Lexus",r:"as",models:[
 {n:"UX 300h",y0:2019,y1:2027,seg:"SUV urbain premium",e:[E("2.0 Hybrid","Hybride",1987,199,190,"M20A",2019,2027,"Chaîne","HEV")]},
 {n:"LBX",y0:2023,y1:2027,seg:"SUV urbain premium",e:[E("1.5 Hybrid","Hybride",1490,136,141,"M15A",2023,2027,"Chaîne","HEV")]},
 {n:"NX 450h+",y0:2021,y1:2027,seg:"SUV premium",e:[E("2.5 PHEV","PHEV",2487,309,227,"A25A",2021,2027,"Chaîne","PHEV AWD")]},
 {n:"RZ 450e",y0:2023,y1:2027,seg:"SUV EV premium",e:[E("71 kWh","Électrique",71,313,435,"eTNGA",2023,2027,"Réducteur","BEV AWD")]}
]},
{n:"Honda",r:"as",models:[
 {n:"Civic XI",y0:2022,y1:2027,seg:"Compacte",e:[
  E("2.0 e:HEV","Hybride",1993,184,315,"LFB",2022,2027,"Chaîne","HEV"),
  E("1.5 VTEC Turbo","Essence",1498,182,240,"L15",2022,2027,"Chaîne","Turbo DI"),
  E("Type R","Essence",1996,329,420,"K20C",2023,2027,"Chaîne","Turbo DI")]},
 {n:"HR-V III",y0:2021,y1:2027,seg:"SUV urbain",e:[E("1.5 e:HEV","Hybride",1498,131,253,"LEB",2021,2027,"Chaîne","HEV")]},
 {n:"ZR-V",y0:2023,y1:2027,seg:"SUV compact",e:[E("2.0 e:HEV","Hybride",1993,184,315,"LFB",2023,2027,"Chaîne","HEV")]},
 {n:"CR-V VI",y0:2023,y1:2027,seg:"SUV compact",e:[
  E("2.0 e:HEV","Hybride",1993,184,315,"LFB",2023,2027,"Chaîne","HEV"),
  E("2.0 e:PHEV","PHEV",1993,221,335,"LFB",2023,2027,"Chaîne","PHEV")]},
 {n:"e:Ny1",y0:2023,y1:2027,seg:"SUV EV",e:[E("68 kWh","Électrique",68,204,310,"eN",2023,2027,"Réducteur","BEV")]}
]},
{n:"Nissan",r:"as",models:[
 {n:"Micra V",y0:2018,y1:2024,seg:"Citadine",e:[
  E("1.0 IG-T","Essence",999,100,160,"HR10",2018,2024,"Chaîne","Turbo DI"),
  E("1.5 dCi","Diesel",1461,90,220,"K9K",2018,2024,"Courroie","CR")]},
 {n:"Juke II",y0:2019,y1:2027,seg:"SUV urbain",e:[
  E("1.0 DIG-T","Essence",999,114,200,"HR10",2019,2027,"Chaîne","Turbo DI"),
  E("1.6 Hybrid","Hybride",1598,143,205,"HR16",2022,2027,"Chaîne","HEV")]},
 {n:"Qashqai III",y0:2021,y1:2027,seg:"SUV compact",e:[
  E("1.3 DIG-T MHEV","Hybride",1332,140,260,"HR13",2021,2027,"Chaîne","MHEV 12V"),
  E("1.3 DIG-T MHEV","Hybride",1332,158,270,"HR13",2021,2027,"Chaîne","MHEV 12V"),
  E("1.5 e-Power","Hybride",1497,190,330,"KR15",2022,2027,"Chaîne","e-Power série")]},
 {n:"X-Trail IV",y0:2022,y1:2027,seg:"SUV 7 places",e:[
  E("1.5 e-Power","Hybride",1497,204,330,"KR15",2022,2027,"Chaîne","e-Power série"),
  E("e-4orce","Hybride",1497,213,525,"KR15",2022,2027,"Chaîne","e-Power AWD")]},
 {n:"Leaf II",y0:2018,y1:2025,seg:"Compacte EV",e:[
  E("40 kWh","Électrique",40,150,320,"EM57",2018,2025,"Réducteur","BEV"),
  E("62 kWh","Électrique",62,217,340,"EM57",2019,2025,"Réducteur","BEV")]},
 {n:"Ariya",y0:2022,y1:2027,seg:"SUV EV",e:[
  E("63 kWh","Électrique",63,218,300,"CMF-EV",2022,2027,"Réducteur","BEV"),
  E("87 kWh e-4orce","Électrique",87,306,600,"CMF-EV",2022,2027,"Réducteur","BEV AWD")]}
]},
{n:"Mazda",r:"as",models:[
 {n:"Mazda3 IV",y0:2019,y1:2027,seg:"Compacte",e:[
  E("2.0 e-Skyactiv G","Hybride",1998,150,213,"PE",2019,2027,"Chaîne","MHEV 24V"),
  E("2.0 e-Skyactiv X","Hybride",1998,186,240,"PE-X",2019,2027,"Chaîne","MHEV SPCCI")]},
 {n:"CX-30",y0:2019,y1:2027,seg:"SUV urbain",e:[
  E("2.0 e-Skyactiv G","Hybride",1998,150,213,"PE",2019,2027,"Chaîne","MHEV 24V"),
  E("2.5 e-Skyactiv G","Essence",2488,140,238,"PY",2019,2027,"Chaîne","Atmo")]},
 {n:"CX-5 II",y0:2018,y1:2027,seg:"SUV compact",e:[
  E("2.0 Skyactiv-G","Essence",1998,165,213,"PE",2018,2027,"Chaîne","Atmo"),
  E("2.2 Skyactiv-D","Diesel",2191,184,445,"SH",2018,2024,"Chaîne","CR BiTurbo")]},
 {n:"CX-60",y0:2022,y1:2027,seg:"SUV premium",e:[
  E("3.3 e-Skyactiv D","Diesel",3283,254,550,"T3",2022,2027,"Chaîne","CR I6 MHEV"),
  E("2.5 e-Skyactiv PHEV","PHEV",2488,327,500,"PY",2022,2027,"Chaîne","PHEV AWD")]},
 {n:"MX-5 ND",y0:2018,y1:2027,seg:"Roadster",e:[
  E("1.5 Skyactiv-G","Essence",1496,132,152,"P5",2018,2027,"Chaîne","Atmo"),
  E("2.0 Skyactiv-G","Essence",1998,184,205,"PE",2018,2027,"Chaîne","Atmo")]}
]},
{n:"Hyundai",r:"as",models:[
 {n:"i10 III",y0:2020,y1:2027,seg:"Citadine",e:[E("1.0 MPi","Essence",998,67,95,"G3LA",2020,2027,"Chaîne","Atmo"),E("1.0 T-GDi","Essence",998,100,172,"G3LC",2020,2027,"Chaîne","Turbo DI")]},
 {n:"i20 III",y0:2020,y1:2027,seg:"Citadine",e:[
  E("1.0 T-GDi MHEV","Hybride",998,100,172,"G3LC",2020,2027,"Chaîne","MHEV 48V"),
  E("1.0 T-GDi","Essence",998,120,200,"G3LC",2020,2027,"Chaîne","Turbo DI")]},
 {n:"i30 III",y0:2018,y1:2027,seg:"Compacte",e:[
  E("1.5 T-GDi MHEV","Hybride",1482,160,253,"G4LF",2022,2027,"Chaîne","MHEV 48V"),
  E("2.0 T-GDi N","Essence",1998,280,392,"G4KH",2018,2027,"Chaîne","Turbo DI")]},
 {n:"Kona II",y0:2023,y1:2027,seg:"SUV urbain",e:[
  E("1.0 T-GDi","Essence",998,120,200,"G3LC",2023,2027,"Chaîne","Turbo DI"),
  E("1.6 Hybrid","Hybride",1580,141,265,"G4LE",2023,2027,"Chaîne","HEV"),
  E("Electric 48","Électrique",48,156,255,"E-GMP",2023,2027,"Réducteur","BEV"),
  E("Electric 65","Électrique",65,218,255,"E-GMP",2023,2027,"Réducteur","BEV")]},
 {n:"Tucson IV",y0:2021,y1:2027,seg:"SUV compact",e:[
  E("1.6 T-GDi MHEV","Hybride",1598,150,250,"G4FP",2021,2027,"Chaîne","MHEV 48V"),
  E("1.6 Hybrid","Hybride",1598,215,350,"G4FT",2021,2027,"Chaîne","HEV"),
  E("1.6 PHEV","PHEV",1598,252,350,"G4FT",2021,2027,"Chaîne","PHEV AWD"),
  E("1.6 CRDi","Diesel",1598,136,320,"D4FE",2021,2024,"Chaîne","CR")]},
 {n:"Ioniq 5",y0:2021,y1:2027,seg:"SUV EV 800V",e:[
  E("58 RWD","Électrique",58,170,350,"E-GMP",2021,2027,"Réducteur","BEV 800V"),
  E("77 RWD","Électrique",77,229,350,"E-GMP",2021,2027,"Réducteur","BEV 800V"),
  E("77 AWD","Électrique",77,325,605,"E-GMP",2021,2027,"Réducteur","BEV AWD 800V"),
  E("N","Électrique",84,650,770,"E-GMP",2024,2027,"Réducteur","BEV AWD 800V")]},
 {n:"Ioniq 6",y0:2022,y1:2027,seg:"Berline EV 800V",e:[
  E("77 RWD","Électrique",77,229,350,"E-GMP",2022,2027,"Réducteur","BEV 800V"),
  E("77 AWD","Électrique",77,325,605,"E-GMP",2022,2027,"Réducteur","BEV AWD 800V")]},
 {n:"Santa Fe V",y0:2024,y1:2027,seg:"SUV 7 places",e:[
  E("1.6 Hybrid","Hybride",1598,215,367,"G4FT",2024,2027,"Chaîne","HEV"),
  E("1.6 PHEV","PHEV",1598,253,367,"G4FT",2024,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Kia",r:"as",models:[
 {n:"Picanto III",y0:2018,y1:2027,seg:"Citadine",e:[E("1.0 MPi","Essence",998,67,95,"G3LA",2018,2027,"Chaîne","Atmo"),E("1.0 T-GDi","Essence",998,100,172,"G3LC",2018,2027,"Chaîne","Turbo DI")]},
 {n:"Ceed III",y0:2018,y1:2027,seg:"Compacte",e:[
  E("1.5 T-GDi MHEV","Hybride",1482,160,253,"G4LF",2022,2027,"Chaîne","MHEV 48V"),
  E("1.6 CRDi","Diesel",1598,136,320,"D4FE",2018,2024,"Chaîne","CR")]},
 {n:"Niro II",y0:2022,y1:2027,seg:"SUV compact",e:[
  E("1.6 Hybrid","Hybride",1580,141,265,"G4LE",2022,2027,"Chaîne","HEV"),
  E("1.6 PHEV","PHEV",1580,183,265,"G4LE",2022,2027,"Chaîne","PHEV"),
  E("e-Niro 64","Électrique",64,204,395,"SG2",2022,2027,"Réducteur","BEV")]},
 {n:"Sportage V",y0:2022,y1:2027,seg:"SUV compact",e:[
  E("1.6 T-GDi MHEV","Hybride",1598,150,250,"G4FP",2022,2027,"Chaîne","MHEV 48V"),
  E("1.6 Hybrid","Hybride",1598,215,350,"G4FT",2022,2027,"Chaîne","HEV"),
  E("1.6 PHEV","PHEV",1598,252,350,"G4FT",2022,2027,"Chaîne","PHEV AWD")]},
 {n:"EV6",y0:2021,y1:2027,seg:"SUV EV 800V",e:[
  E("58 RWD","Électrique",58,170,350,"E-GMP",2021,2027,"Réducteur","BEV 800V"),
  E("77 RWD","Électrique",77,229,350,"E-GMP",2021,2027,"Réducteur","BEV 800V"),
  E("77 AWD","Électrique",77,325,605,"E-GMP",2021,2027,"Réducteur","BEV AWD 800V"),
  E("GT","Électrique",77,585,740,"E-GMP",2022,2027,"Réducteur","BEV AWD 800V")]},
 {n:"EV3",y0:2024,y1:2027,seg:"SUV EV compact",e:[
  E("58","Électrique",58,204,283,"E-GMP",2024,2027,"Réducteur","BEV"),
  E("81","Électrique",81,204,283,"E-GMP",2024,2027,"Réducteur","BEV")]},
 {n:"EV9",y0:2023,y1:2027,seg:"SUV EV 7 places",e:[
  E("99 RWD","Électrique",99,204,350,"E-GMP",2023,2027,"Réducteur","BEV 800V"),
  E("99 AWD","Électrique",99,385,700,"E-GMP",2023,2027,"Réducteur","BEV AWD 800V")]}
]},
{n:"Genesis",r:"as",models:[
 {n:"GV60",y0:2021,y1:2027,seg:"SUV EV premium",e:[E("77 AWD","Électrique",77,318,605,"E-GMP",2021,2027,"Réducteur","BEV AWD 800V")]},
 {n:"G80",y0:2020,y1:2027,seg:"Berline premium",e:[
  E("2.5 T-GDi","Essence",2497,304,422,"G4KR",2020,2027,"Chaîne","Turbo DI"),
  E("Electrified","Électrique",87,370,700,"eG80",2021,2027,"Réducteur","BEV AWD")]}
]},
{n:"Suzuki",r:"as",models:[
 {n:"Swift VI",y0:2024,y1:2027,seg:"Citadine",e:[E("1.2 Hybrid","Hybride",1197,83,112,"Z12E",2024,2027,"Chaîne","MHEV 12V")]},
 {n:"Vitara",y0:2018,y1:2027,seg:"SUV urbain",e:[
  E("1.4 Boosterjet MHEV","Hybride",1373,129,235,"K14C",2018,2027,"Chaîne","MHEV 48V"),
  E("1.5 Hybrid","Hybride",1462,115,138,"K15C",2022,2027,"Chaîne","HEV")]},
 {n:"S-Cross",y0:2021,y1:2027,seg:"SUV compact",e:[E("1.4 Boosterjet MHEV","Hybride",1373,129,235,"K14C",2021,2027,"Chaîne","MHEV 48V")]},
 {n:"Jimny IV",y0:2018,y1:2027,seg:"Tout-terrain compact",e:[E("1.5","Essence",1462,102,130,"K15B",2018,2027,"Chaîne","Atmo")]}
]},
{n:"Subaru",r:"as",models:[
 {n:"Forester V",y0:2018,y1:2027,seg:"SUV AWD",e:[E("2.0 e-Boxer","Hybride",1995,150,194,"FB20",2018,2027,"Chaîne","HEV Boxer")]},
 {n:"Outback VI",y0:2021,y1:2027,seg:"Break AWD",e:[E("2.5 Boxer","Essence",2498,169,252,"FB25",2021,2027,"Chaîne","Atmo Boxer")]},
 {n:"Solterra",y0:2022,y1:2027,seg:"SUV EV AWD",e:[E("71 kWh","Électrique",71,218,337,"eTNGA",2022,2027,"Réducteur","BEV AWD")]},
 {n:"BRZ II",y0:2021,y1:2027,seg:"Coupé sport",e:[E("2.4 Boxer","Essence",2387,234,250,"FA24",2021,2027,"Chaîne","Atmo Boxer")]}
]},
{n:"Mitsubishi",r:"as",models:[
 {n:"Outlander IV",y0:2021,y1:2027,seg:"SUV 7 places",e:[E("2.4 PHEV","PHEV",2360,306,450,"4B12",2021,2027,"Chaîne","PHEV AWD")]},
 {n:"Eclipse Cross",y0:2018,y1:2027,seg:"SUV compact",e:[E("2.4 PHEV","PHEV",2360,188,199,"4B12",2018,2027,"Chaîne","PHEV AWD")]},
 {n:"ASX II",y0:2023,y1:2027,seg:"SUV urbain",e:[E("1.6 Hybrid","Hybride",1598,143,205,"HR16",2023,2027,"Chaîne","HEV")]}
]},
/* ───────── CHINOISES ───────── */
{n:"BYD",r:"cn",models:[
 {n:"Atto 3",y0:2022,y1:2027,seg:"SUV EV compact",e:[E("Blade 60","Électrique",60,204,310,"e-Platform 3",2022,2027,"Réducteur","BEV LFP")]},
 {n:"Dolphin",y0:2023,y1:2027,seg:"Compacte EV",e:[
  E("Blade 44","Électrique",44,95,180,"e-Platform 3",2023,2027,"Réducteur","BEV LFP"),
  E("Blade 60","Électrique",60,204,310,"e-Platform 3",2023,2027,"Réducteur","BEV LFP")]},
 {n:"Seal",y0:2023,y1:2027,seg:"Berline EV",e:[
  E("Blade 61 RWD","Électrique",61,204,310,"CTB",2023,2027,"Réducteur","BEV LFP"),
  E("Blade 82 AWD","Électrique",82,530,670,"CTB",2023,2027,"Réducteur","BEV AWD")]},
 {n:"Seal U",y0:2024,y1:2027,seg:"SUV EV",e:[
  E("Blade 71","Électrique",71,218,330,"CTB",2024,2027,"Réducteur","BEV LFP"),
  E("DM-i","PHEV",1498,218,300,"DM-i",2024,2027,"Chaîne","PHEV")]},
 {n:"Sealion 7",y0:2025,y1:2027,seg:"SUV EV",e:[E("Blade 82 AWD","Électrique",82,530,690,"e-Platform 3 Evo",2025,2027,"Réducteur","BEV AWD")]},
 {n:"Han",y0:2022,y1:2027,seg:"Berline EV luxe",e:[E("Blade 85 AWD","Électrique",85,517,700,"CTB",2022,2027,"Réducteur","BEV AWD")]}
]},
{n:"MG",r:"cn",models:[
 {n:"MG4",y0:2022,y1:2027,seg:"Compacte EV",e:[
  E("51 kWh","Électrique",51,170,250,"MSP",2022,2027,"Réducteur","BEV"),
  E("64 kWh","Électrique",64,204,250,"MSP",2022,2027,"Réducteur","BEV"),
  E("XPower","Électrique",64,435,600,"MSP",2023,2027,"Réducteur","BEV AWD")]},
 {n:"MG3 Hybrid+",y0:2024,y1:2027,seg:"Citadine",e:[E("1.5 Hybrid+","Hybride",1498,194,425,"15S4U",2024,2027,"Chaîne","HEV 3vit")]},
 {n:"ZS EV",y0:2019,y1:2027,seg:"SUV EV urbain",e:[
  E("51 kWh","Électrique",51,156,280,"EZS",2019,2027,"Réducteur","BEV"),
  E("72 kWh","Électrique",72,156,280,"EZS",2022,2027,"Réducteur","BEV")]},
 {n:"HS",y0:2019,y1:2027,seg:"SUV compact",e:[
  E("1.5 T-GDi","Essence",1490,162,250,"15E4E",2019,2027,"Chaîne","Turbo DI"),
  E("1.5 PHEV","PHEV",1490,258,370,"15E4E",2021,2027,"Chaîne","PHEV")]},
 {n:"Cyberster",y0:2024,y1:2027,seg:"Roadster EV",e:[
  E("RWD","Électrique",77,340,475,"MSP",2024,2027,"Réducteur","BEV"),
  E("AWD","Électrique",77,510,725,"MSP",2024,2027,"Réducteur","BEV AWD")]}
]},
{n:"Xiaomi",r:"cn",models:[
 {n:"SU7",y0:2024,y1:2027,seg:"Berline EV",e:[
  E("Standard 73","Électrique",73,299,400,"V6",2024,2027,"Réducteur","BEV 400V"),
  E("Max 101","Électrique",101,673,838,"V8s",2024,2027,"Réducteur","BEV AWD 800V")]},
 {n:"YU7",y0:2025,y1:2027,seg:"SUV EV",e:[E("Max 96","Électrique",96,691,866,"V8s",2025,2027,"Réducteur","BEV AWD 800V")]}
]},
{n:"Nio",r:"cn",models:[
 {n:"ET5",y0:2022,y1:2027,seg:"Berline EV",e:[E("100 kWh","Électrique",100,490,700,"NT2",2022,2027,"Réducteur","BEV AWD")]},
 {n:"EL6",y0:2023,y1:2027,seg:"SUV EV",e:[E("100 kWh","Électrique",100,490,700,"NT2",2023,2027,"Réducteur","BEV AWD")]}
]},
{n:"Xpeng",r:"cn",models:[
 {n:"P7",y0:2022,y1:2027,seg:"Berline EV",e:[E("86 kWh","Électrique",86,473,660,"Edward",2022,2027,"Réducteur","BEV AWD 800V")]},
 {n:"G9",y0:2023,y1:2027,seg:"SUV EV",e:[E("98 kWh","Électrique",98,551,717,"Edward",2023,2027,"Réducteur","BEV AWD 800V")]}
]},
{n:"Zeekr",r:"cn",models:[
 {n:"001",y0:2023,y1:2027,seg:"Shooting brake EV",e:[E("100 kWh","Électrique",100,544,686,"SEA",2023,2027,"Réducteur","BEV AWD 800V")]},
 {n:"X",y0:2024,y1:2027,seg:"SUV EV compact",e:[E("69 kWh","Électrique",69,428,543,"SEA-E",2024,2027,"Réducteur","BEV AWD")]}
]},
{n:"Leapmotor",r:"cn",models:[
 {n:"T03",y0:2023,y1:2027,seg:"Citadine EV",e:[E("37 kWh","Électrique",37,109,158,"T03",2023,2027,"Réducteur","BEV")]},
 {n:"C10",y0:2024,y1:2027,seg:"SUV EV",e:[
  E("69 kWh","Électrique",69,218,320,"LEAP 3",2024,2027,"Réducteur","BEV"),
  E("REEV","PHEV",1498,215,320,"LEAP 3",2024,2027,"Chaîne","EREV")]}
]},
{n:"Lynk & Co",r:"cn",models:[
 {n:"01",y0:2021,y1:2027,seg:"SUV compact",e:[
  E("1.5 PHEV","PHEV",1477,261,425,"JLH",2021,2027,"Chaîne","PHEV"),
  E("1.5 Hybrid","Hybride",1477,143,255,"JLH",2022,2027,"Chaîne","HEV")]},
 {n:"02",y0:2024,y1:2027,seg:"SUV coupé EV",e:[E("66 kWh","Électrique",66,272,343,"SEA-E",2024,2027,"Réducteur","BEV")]}
]},
{n:"Omoda",r:"cn",models:[
 {n:"5",y0:2023,y1:2027,seg:"SUV coupé",e:[
  E("1.6 T-GDi","Essence",1598,147,290,"SQRF4J16",2023,2027,"Chaîne","Turbo DI"),
  E("E5","Électrique",61,204,340,"E0X",2024,2027,"Réducteur","BEV")]},
 {n:"9",y0:2024,y1:2027,seg:"SUV compact",e:[E("1.6 PHEV","PHEV",1499,224,400,"SQR",2024,2027,"Chaîne","PHEV")]}
]},
{n:"Jaecoo",r:"cn",models:[
 {n:"7",y0:2024,y1:2027,seg:"SUV compact",e:[
  E("1.6 T-GDi","Essence",1598,147,290,"SQRF4J16",2024,2027,"Chaîne","Turbo DI"),
  E("PHEV","PHEV",1499,347,525,"SQR",2024,2027,"Chaîne","PHEV AWD")]}
]},
{n:"Aiways",r:"cn",models:[
 {n:"U5",y0:2020,y1:2027,seg:"SUV EV",e:[E("63 kWh","Électrique",63,204,310,"MAS",2020,2027,"Réducteur","BEV")]}
]},
{n:"Seres",r:"cn",models:[
 {n:"5",y0:2023,y1:2027,seg:"SUV EREV",e:[E("EREV 90","PHEV",1498,394,590,"DE-i",2023,2027,"Chaîne","EREV AWD")]}
]}
];

/* ── ORGANES / DOMAINES ── */
const ORGANS = [
 ["meca","Moteur / mécanique","⚙","#ffb020"],
 ["dist","Distribution","⛓","#ff4d5e"],
 ["inj","Injection / pompe HP","⛽","#ffb020"],
 ["allu","Allumage / préchauffage","⚡","#9dff3d"],
 ["turbo","Turbo / suralimentation","🌀","#31d0ff"],
 ["depol","Dépollution EGR/FAP/SCR","💨","#12e3b2"],
 ["bva","Boîte / transmission","🔧","#a06bff"],
 ["vibr","À-coups / vibrations","〰","#ff4fa3"],
 ["frein","Freinage","🛑","#ff4d5e"],
 ["abs","ABS / ESP","🎯","#31d0ff"],
 ["airbag","Airbag / prétensionneurs","🎈","#ff4d5e"],
 ["ceint","Ceintures / ancrages","🔗","#ff4fa3"],
 ["siege","Sièges / occupancy","💺","#a06bff"],
 ["train","Trains roulants","🛞","#ffb020"],
 ["dir","Géométrie / direction","🧭","#31d0ff"],
 ["ouvr","Ouvrants / serrures","🚪","#12e3b2"],
 ["cle","Clé / antidémarrage","🔑","#9dff3d"],
 ["b12","Batterie 12 V","🔋","#ffb020"],
 ["b48","Réseau 48 V","⚡","#9dff3d"],
 ["bhv","Batterie haute tension","🔌","#ff4d5e"],
 ["charge","Charge AC / DC","⚡","#31d0ff"],
 ["auto","Autonomie / consommation","📉","#12e3b2"],
 ["refr","Refroidissement / clim","❄","#31d0ff"],
 ["adas","ADAS / radar","📡","#a06bff"],
 ["cam","Caméras / vision","📷","#a06bff"],
 ["ota","Télématique / OTA","📶","#12e3b2"],
 ["ecran","Écran / multimédia","🖥","#ff4fa3"],
 ["ecl","Éclairage","💡","#9dff3d"],
 ["carb","Carrosserie / étanchéité","🚗","#12e3b2"]
];

/* ── DTC RÉELS ── */
const DTC = {
 P0011:["Position AAC A — calage trop avancé","Chaîne/courroie détendue, déphaseur, pression huile","Contrôle corrélation vilo/AAC au diag, tension tendeur, pression huile à chaud"],
 P0016:["Corrélation vilebrequin / AAC banque 1","Allongement chaîne, tendeur HS, décalage d'un dent","Comparaison consigne/réel AAC, contrôle gabarit chaîne, calage constructeur"],
 P0017:["Corrélation vilebrequin / AAC banque 1 capteur B","Chaîne détendue, capteur AAC décalé","Contrôle calage, jeu tendeur, alimentation capteur"],
 P0030:["Chauffage sonde O2 amont — circuit","Résistance sonde coupée, faisceau, relais","Mesure résistance chauffage, alimentation 12V, masse"],
 P0087:["Pression rampe carburant trop basse","Pompe HP usée, filtre colmaté, régulateur, fuite rail","Mesure pression consigne/réel, débits retour injecteurs, contrôle basse pression"],
 P0088:["Pression rampe carburant trop haute","Régulateur bloqué, capteur pression dérive","Contrôle régulateur, comparaison capteur/manomètre"],
 P0101:["Débitmètre MAF — plage/performance","MAF encrassé, fuite admission, filtre saturé","Lecture débit g/s vs charge calculée, test étanchéité admission"],
 P0128:["Thermostat — température sous régulation","Thermostat bloqué ouvert, sonde température","Suivi montée en température, contrôle thermostat"],
 P0171:["Mélange trop pauvre banque 1","Prise d'air, MAF, pression carburant, injecteurs","Corrections carburant LTFT/STFT, fumigène admission"],
 P0172:["Mélange trop riche banque 1","Injecteur qui fuit, MAF, pression rail haute","Corrections carburant, test étanchéité injecteurs"],
 P0191:["Capteur pression rail — plage/performance","Capteur dérive, connectique, alimentation 5V","Comparaison pression contact moteur arrêté, contrôle 5V"],
 P0201:["Injecteur cylindre 1 — circuit","Bobine injecteur coupée, faisceau, driver ECU","Mesure résistance/isolement, test équilibrage débits"],
 P0202:["Injecteur cylindre 2 — circuit","Faisceau, connecteur, driver ECU","Contrôle continuité, test cylindre"],
 P0203:["Injecteur cylindre 3 — circuit","Faisceau, connecteur, driver ECU","Contrôle continuité, test cylindre"],
 P0204:["Injecteur cylindre 4 — circuit","Faisceau, connecteur, driver ECU","Contrôle continuité, test cylindre"],
 P0217:["Surchauffe moteur","Fuite LDR, pompe à eau, thermostat, ventilateur","Mise sous pression circuit, contrôle débit pompe, ventilateur"],
 P0234:["Suralimentation excessive","Wastegate bloquée, capteur pression, géométrie turbo","Contrôle consigne/réel suralimentation, action wastegate"],
 P025A:["Module commande pompe carburant","Driver pompe, faisceau, alimentation","Contrôle PWM commande, alimentation module"],
 P0299:["Suralimentation insuffisante","Fuite durite, turbo usé, wastegate, EGR bloquée","Test étanchéité suralimentation, jeu turbo, contre-pression"],
 P0300:["Ratés d'allumage aléatoires","Bougies, bobines, compression, mélange","Compteurs ratés par cylindre, bougies, compression"],
 P0301:["Ratés d'allumage cylindre 1","Bobine, bougie, injecteur, compression","Permutation bobine/bougie, compression cylindre"],
 P0302:["Ratés d'allumage cylindre 2","Bobine, bougie, injecteur","Permutation composants, compression"],
 P0303:["Ratés d'allumage cylindre 3","Bobine, bougie, injecteur","Permutation composants, compression"],
 P0304:["Ratés d'allumage cylindre 4","Bobine, bougie, injecteur","Permutation composants, compression"],
 P0335:["Capteur vilebrequin — circuit","Capteur HS, cible endommagée, faisceau","Oscilloscope signal, entrefer, état couronne"],
 P0340:["Capteur AAC — circuit","Capteur HS, faisceau, alimentation","Signal oscilloscope, alimentation, masse"],
 P0341:["Capteur AAC — plage/performance","Chaîne détendue, cible, capteur","Corrélation vilo/AAC, contrôle calage"],
 P0351:["Bobine allumage A — circuit primaire","Bobine coupée, faisceau, driver ECU","Mesure primaire, permutation bobine"],
 P0380:["Bougies de préchauffage — circuit","Bougies HS, relais, faisceau","Mesure résistance bougies, commande relais"],
 P0400:["EGR — débit insuffisant","Vanne encrassée, refroidisseur, dépression","Test ouverture consigne/réel, contrôle ΔP"],
 P0401:["EGR — débit insuffisant détecté","Vanne grippée, calamine, capteur position","Test actionneur, nettoyage/remplacement vanne"],
 P0402:["EGR — débit excessif","Vanne bloquée ouverte, capteur","Contrôle étanchéité vanne fermée"],
 P040B:["Refroidisseur EGR — température","Refroidisseur colmaté, fuite interne","Contrôle ΔT entrée/sortie, recherche fuite LDR"],
 P0420:["Rendement catalyseur sous seuil B1","Catalyseur usé, sonde aval, fuite échappement","Comparaison sondes amont/aval, contrôle fuites"],
 P0480:["Ventilateur refroidissement — commande","Relais, résistance, moteur ventilateur","Commande forcée ventilateur, mesure alimentation"],
 P0490:["EGR — circuit commande bas","Faisceau, driver, vanne","Contrôle commande, continuité"],
 P0500:["Capteur vitesse véhicule","Capteur, faisceau, ABS","Lecture vitesse au diag vs GPS"],
 P0505:["Régulation ralenti — défaillance","Boîtier papillon encrassé, prise d'air","Nettoyage papillon, réapprentissage ralenti"],
 P0520:["Pression huile moteur — circuit","Capteur pression, faisceau, pression réelle basse","Manomètre mécanique vs capteur, niveau huile"],
 P0521:["Pression huile — plage/performance","Crépine colmatée, pompe usée, dilution huile","Mesure pression à chaud, analyse huile, contrôle crépine"],
 P0524:["Pression huile trop basse","Pompe usée, crépine, coussinets, dilution","Mesure pression, contrôle jeu coussinets"],
 P0562:["Tension système basse","Batterie 12V, alternateur, DC-DC, masses","Test charge batterie, mesure tension moteur tournant"],
 P0563:["Tension système haute","Régulateur alternateur, DC-DC","Mesure tension, contrôle régulation"],
 P0601:["Mémoire calculateur — erreur somme contrôle","ECU défaillant, corruption flash","Reprogrammation, remplacement ECU"],
 P0606:["Processeur calculateur — défaillance","ECU interne, alimentation","Contrôle alimentations ECU, remplacement"],
 P0627:["Circuit commande pompe carburant — ouvert","Relais, faisceau, module pompe","Contrôle commande, alimentation pompe"],
 P0671:["Bougie préchauffage cylindre 1","Bougie HS, relais, faisceau","Mesure résistance bougie"],
 P0700:["Boîte — demande allumage MIL","Défaut interne TCU, lire codes boîte","Lecture DTC spécifiques boîte"],
 P0715:["Capteur régime entrée turbine","Capteur, faisceau, huile","Signal capteur, état huile"],
 P0730:["Rapport incorrect","Mécatronique, embrayage, huile","Test rapports, pressions hydrauliques"],
 P0741:["Convertisseur — performance/blocage","Convertisseur usé, électrovanne TCC","Test glissement convertisseur, commande TCC"],
 P0750:["Électrovanne passage A","Électrovanne, faisceau, huile","Mesure résistance électrovanne, propreté huile"],
 P1750:["Mécatronique — défaut interne","Bloc hydraulique, accumulateur, carte","Diagnostic TCU, pressions, remplacement mécatronique"],
 P189C:["DSG — pression hydraulique insuffisante","Accumulateur, pompe, fuite interne","Contrôle pression accumulateur, pompe mécatronique"],
 P2002:["FAP — rendement sous seuil B1","FAP colmaté/fissuré, capteur ΔP","Mesure ΔP, charge suie calculée, régénération forcée"],
 P204C:["AdBlue — commande pompe","Pompe urée, module, faisceau","Test pression urée, commande pompe"],
 P204F:["Système SCR — performance","Injecteur urée cristallisé, capteurs NOx","Test dosage urée, contrôle capteurs NOx"],
 P207F:["Qualité urée — défaut","Urée diluée/contaminée, cristallisation","Analyse concentration urée, vidange réservoir"],
 P20EE:["SCR — rendement NOx sous seuil B1","Injecteur urée, catalyseur SCR, capteur NOx","Comparaison NOx amont/aval, test dosage"],
 P2201:["Capteur NOx aval — plage","Capteur NOx, module, faisceau","Lecture NOx vs modèle, contrôle alimentation module"],
 P2263:["Turbo — performance système","Géométrie variable grippée, wastegate","Test actionneur turbo, contrôle jeu"],
 P242F:["FAP — restriction cendres","Cendres accumulées, régénérations incomplètes","Calcul charge cendres, nettoyage/remplacement FAP"],
 P2463:["FAP — suie accumulée","Trajets courts, régénérations interrompues","Régénération forcée, contrôle injecteurs/dilution"],
 P246C:["FAP — restriction suie","FAP saturé, capteur ΔP","Mesure ΔP, régénération ou nettoyage"],
 P0A7A:["Batterie hybride — performance","Cellules déséquilibrées, ventilation","Lecture tension par bloc, SOH, ventilation pack"],
 P0A7E:["Batterie HV — surchauffe","Refroidissement pack, pompe, usage intensif","Contrôle températures pack, débit pompe"],
 P0A7F:["Batterie hybride — dégradation","Vieillissement cellules, cyclage","Test capacité, équilibrage, remplacement modules"],
 P0A80:["Remplacer pack batterie hybride/HV","SOH bas, delta cellules important","Test capacité, delta tension, remplacement pack/modules"],
 P0A93:["Refroidissement onduleur — performance","Pompe LDR onduleur, circuit bouché","Contrôle débit pompe, purge circuit"],
 P0AA6:["Isolement HV — défaut","Câblage orange, connecteur, humidité, cellule","Mesure isolement mégohmmètre, inspection câblage HT"],
 P0AFA:["Batterie HV — tension système basse","Contacteurs, précharge, cellules","Contrôle contacteurs, tension pack, précharge"],
 P0BBD:["Batterie HV — déséquilibre cellules","Cellule faible, BMS, connexion busbar","Lecture tension cellules, contrôle busbars"],
 P0C00:["Chargeur embarqué — performance","OBC, câble, borne, refroidissement","Test charge AC, lecture OBC, contrôle câble"],
 P0C1F:["Verrouillage connecteur de charge","Actionneur verrou, capteur, mécanique","Test verrouillage, remplacement actionneur"],
 P0C24:["Refroidissement batterie — température","Pompe thermique, valve, échangeur","Contrôle pompe, purge, débit"],
 P0C29:["Charge — interruption communication","PLC borne/câble, OBC, handshake","Test autre borne/câble, contrôle PLC"],
 P0D11:["Charge AC — défaut chargeur","OBC, triphasé, câble mode 2","Diagnostic OBC, mesure entrée/sortie"],
 P0A0F:["Démarrage impossible — HV faible","Pack déchargé, contacteurs, 12V","Contrôle tension pack, 12V, contacteurs"],
 P0A1D:["Module commande HV — défaillance","Calculateur HV, alimentation, CAN","Contrôle alimentations, réseau CAN"],
 P1A00:["Équilibrage cellules HV","Cellule divergente, BMS","Lecture delta cellules, cycle équilibrage"],
 P1A15:["Calibration SOC erratique","BMS, apprentissage capacité","Recalibration SOC, cycle complet charge/décharge"],
 P1B77:["ICCU — chargeur intégré / DC-DC","ICCU E-GMP, fusible, relais","Test ICCU, remplacement module, MAJ logiciel"],
 U0100:["Perte communication ECM","Bus CAN, alimentation ECU, masse","Contrôle CAN H/L, terminaisons, alimentations"],
 U0101:["Perte communication TCU","Bus CAN, TCU, faisceau","Contrôle CAN, alimentation TCU"],
 U0111:["Perte communication module batterie HV","CAN, BMS, alimentation","Contrôle CAN dédié HV, alimentation BMS"],
 U0121:["Perte communication module ABS","CAN, bloc ABS, alimentation","Contrôle CAN, alimentation bloc ABS"],
 U0155:["Perte communication combiné","CAN, combiné, alimentation","Contrôle CAN, alimentation combiné"],
 C0035:["Capteur vitesse roue AVG","Capteur, couronne, faisceau, roulement","Lecture vitesse roue, contrôle couronne/entrefer"],
 C0040:["Capteur vitesse roue AVD","Capteur, couronne, faisceau","Lecture vitesse roue, contrôle couronne"],
 C0045:["Capteur vitesse roue ARG","Capteur, couronne, faisceau","Lecture vitesse roue"],
 C0050:["Capteur vitesse roue ARD","Capteur, couronne, faisceau","Lecture vitesse roue"],
 C0110:["Pompe ABS — moteur","Moteur pompe, relais, bloc hydraulique","Commande pompe, mesure alimentation"],
 C0121:["Relais électrovanne ABS","Relais interne bloc, alimentation","Contrôle alimentation bloc, remplacement"],
 C0161:["Interrupteur feux stop","Contacteur pédale, réglage, faisceau","Contrôle contacteur, réglage course"],
 C0245:["Capteur pression freinage","Capteur, faisceau, maître-cylindre","Lecture pression vs appui pédale"],
 C0561:["Frein parking électrique — défaut système","Actionneurs, câbles, calculateur EPB","Test actionneurs, lecture défauts EPB"],
 C1365:["Assistance freinage — servofrein/iBooster","Servo électrique, dépression, 12V","Test assistance, mesure dépression, alimentation"],
 C1A00:["ADAS — calibration requise","Pare-brise remplacé, choc, capteur déplacé","Calibration statique/dynamique constructeur"],
 C1B00:["Radar ACC — désalignement","Support radar, choc, calandre","Contrôle support, calibration radar"],
 C2200:["Suspension pneumatique — défaut","Compresseur, fuite coussin, capteur hauteur","Test étanchéité coussins, commande compresseur"],
 B0001:["Airbag conducteur — circuit","Squib, connectique sous volant, nappe","Mesure résistance squib (procédure sécurisée)"],
 B0002:["Airbag passager — circuit","Squib, connectique, nappe","Contrôle connectique, résistance squib"],
 B0072:["Prétensionneur ceinture — circuit","Squib prétensionneur, connecteur sous siège","Contrôle connecteur, résistance"],
 B0081:["Capteur occupancy passager","Nappe siège, capteur poids, calculateur","Contrôle nappe, calibration occupancy"],
 B1000:["Calculateur airbag — défaut interne","ECU airbag, crash mémorisé, alimentation","Lecture crash data, remplacement/MAJ ECU"]
};

/* ── MODES DE DÉFAILLANCE par organe ── */
const MODES = {
 meca:[["Joint de culasse — intrusion LDR","Surchauffe, LDR disparaît, fumée blanche persistante, mayonnaise sur bouchon",["P0217","P0300","P0128"],4,900,480],
       ["Consommation huile — segmentation / PCV","Baisse niveau, fumée bleue, dépôts bougies, blow-by",["P0300","P0521","P0171"],3,600,360],
       ["Coussinets de bielle — usure / limaille","Claquement sourd à chaud, limaille huile, perte puissance",["P0521","P0300"],4,2400,900]],
 dist:[["Chaîne — allongement et tendeur","Claquement métallique à froid, corrélation vilo/AAC, démarrage difficile",["P0016","P0017","P0340","P0335"],4,850,420],
       ["Courroie humide — dégradation et colmatage crépine","Bruit courroie, débris dans huile, voyant pression huile, perte puissance",["P0016","P0521","P0087"],4,1100,480],
       ["Courroie sèche — double échéance km/années","Fissures, usure galets, risque rupture casse moteur",["P0016","P0017"],4,650,300]],
 inj:[["Pompe HP — pression rail insuffisante","Démarrage difficile, mode dégradé, à-coups en charge, calage",["P0087","P0088","P0191","P025A"],4,950,360],
      ["Injecteurs — débits retour hors tolérance","Claquement, fumée, ratés, démarrage difficile à froid",["P0201","P0202","P0203","P0204"],3,780,300],
      ["Injection directe essence — calamine soupapes","Ratés à froid, ralenti instable, cliquetis LSPI",["P0300","P0301","P0171"],3,420,240]],
 allu:[["Bobines / bougies — ratés d'allumage","Ratés, vibrations, voyant moteur clignotant, perte puissance",["P0300","P0301","P0351"],3,180,90],
       ["Préchauffage diesel — bougies / relais","Démarrage difficile à froid, fumée blanche au démarrage",["P0380","P0671"],2,220,120]],
 turbo:[["Turbo — géométrie variable grippée","Perte puissance, mode dégradé, sifflement anormal, fumée",["P0299","P0234","P2263"],3,1200,420],
        ["Actuateur turbo électrique — position incohérente","Puissance limitée, sifflement, wastegate pilotée bloquée",["P00AF","P0299"],3,560,180],
        ["Fuite suralimentation — durite / échangeur","Perte puissance, sifflement, fumée noire, huile dans durite",["P0299","P0101"],2,280,150]],
 depol:[["EGR — encrassement / refroidisseur qui fuit","Perte puissance bas régime, fumée, baisse niveau LDR",["P0401","P0402","P0490","P040B"],3,620,240],
        ["FAP / GPF — colmatage et régénérations rapprochées","Voyant FAP, régénérations fréquentes, dilution huile, mode dégradé",["P2002","P2463","P246C","P242F"],3,1400,300],
        ["SCR AdBlue — cristallisation injecteur / pompe","Compte à rebours non-redémarrage, voyant AdBlue, défaut NOx",["P20EE","P204F","P207F","P2201"],3,980,300]],
 bva:[["Mécatronique DSG / DCT — défaut interne","À-coups démarrage, vitesses non engagées, patinage, mode secours",["P0700","P1750","P189C"],4,2200,600],
      ["Convertisseur de couple — broutage","Vibrations 40-90 km/h, à-coups, boîte chaude",["P0741","P0730"],3,1500,540],
      ["Volant bi-masse / embrayage sec","Vibrations démarrage, bruit de grelot au ralenti, à-coups",["P0700","P1750"],3,1300,480]],
 vibr:[["À-coups transmission — supports moteur","À-coups à l'accélération, vibrations au ralenti",["P0700"],2,340,180],
       ["Cardans / soufflets — claquement en braquant","Claquement en braquant, vibration à l'accélération, graisse projetée",[],2,420,180]],
 frein:[["Assistance freinage — servofrein électrique","Pédale dure, distance allongée, voyant freinage, assistance absente",["C1365","P0562"],4,1250,300],
        ["Disques / plaquettes — corrosion et usure","Vibrations pédale, distance allongée, bruit métallique",["C0035"],2,320,150],
        ["Frein parking électrique — actionneurs","EPB ne serre ou ne libère pas, voyant rouge",["C0561","P0562"],3,760,240]],
 abs:[["Capteur de roue / couronne — signal erratique","Voyant ABS ESP, freinage bloquant une roue, régulateur inopérant",["C0035","C0040","U0121"],3,240,120],
      ["Bloc hydraulique ABS/ESP — pompe / relais","Voyant ABS, pompe qui tourne en permanence ou inopérante",["C0110","C0121"],4,1600,420]],
 airbag:[["Connectique sous siège / prétensionneurs","Voyant airbag fixe, occupancy erratique, ceinture non détectée",["B0072","B1000","B0081"],4,320,150],
         ["Générateur Takata — risque rupture","Campagne ouverte VIN, projection métallique au déploiement",[],4,0,180]],
 ceint:[["Prétensionneur / ancrage non conforme","Voyant airbag, ceinture non verrouillée, campagne VIN",["B0072","B1000"],4,280,150]],
 siege:[["Capteur occupancy — nappe siège","Airbag passager désactivé à tort, voyant airbag",["B0081","B1000"],3,340,180]],
 train:[["Ressorts arrière — rupture (diamètre fil insuffisant)","Claquement arrière, véhicule penché, fissure ou casse visible du ressort",[],4,420,240],
        ["Silentblocs / rotules — jeu","Claquement sur bosses, tenue de route dégradée, usure pneus irrégulière",[],3,480,240],
        ["Roulements de roue — bruit","Ronflement croissant avec la vitesse, jeu à la roue",["C0035"],2,320,180]],
 dir:[["Crémaillère — jeu et fuite assistance","Claquement colonne, jeu volant, direction imprécise",["C1A00"],3,980,360],
      ["Direction assistée électrique — capteur couple","Direction dure, assistance intermittente, volant qui tire",["C1A00","U0121"],3,1100,300]],
 ouvr:[["Poignées affleurantes — ouverture électronique","Porte ne s'ouvre pas, ouverture intempestive, module keyless",["B1000","U0100"],3,420,180],
       ["Trappe de charge — verrou / infiltration","Verrou bloqué, eau dans trappe, charge refusée sécurité",["P0C1F","B1000"],3,380,180]],
 cle:[["Antidémarrage — non-reconnaissance clé","Clé non détectée, démarrage impossible, voyant clé",["B1000","U0100","P0562"],3,290,120]],
 b12:[["Batterie 12 V — courant de repos / masses","Non-démarrage après immobilisation, voyants multiples, écrans qui redémarrent",["P0562","U0111","U0101"],3,220,120],
      ["Alternateur / DC-DC — charge insuffisante","Voyant batterie, décharge en roulant, électronique instable",["P0562","P0563"],3,680,240]],
 b48:["Réseau 48 V — alterno-démarreur / DC-DC","Stop & Start inopérant, à-coups, voyant batterie, non-démarrage",["P0A7F","P0562","U0111"],3,1250,300],
 bhv:[["Batterie HV — SOH et delta cellules","Perte autonomie, charge plafonnée, limitation puissance, jauge incohérente",["P0A80","P0AFA","U0111","P0BBD"],4,4800,720],
      ["Isolement haute tension — coupure sécurité","Alerte isolement, immobilisation, refus charge HV",["P0AA6","P0AFA","U0111"],4,1800,420]],
 charge:[["ICCU / OBC — chargeur intégré et DC-DC","Non-charge AC/DC, 12 V à plat, immobilisation, V2L inopérant",["P1B77","P0AA6","U0111","P0562"],4,2200,480],
         ["Charge AC — câble mode 2 / connecteur","Charge impossible ou interrompue, charge lente, odeur chaud, broches noircies",["P0D11","P0C00","U0111"],3,760,240],
         ["Charge DC 800 V — contacteurs / précharge","Claquement connexion, charge DC refusée, alerte HV",["P0AA6","P0D11","P0C00"],4,1900,420]],
 auto:[["Autonomie — dégradation et bridage","Perte autonomie importante, charge rapide bridée, barres capacité",["P0AA6","P0AFA","P0C00"],3,1200,300]],
 refr:[["Refroidissement — thermostat / pompe / ventilateur","Température instable, surchauffe en charge, chauffage habitacle faible",["P0128","P0217","P0480"],3,620,240],
       ["Refroidissement pack HV — pompe thermique","Bridage charge, voyant température batterie, surchauffe pack",["P0C24","P0A7E"],4,980,300],
       ["Clim — compresseur / fuite réfrigérant","Clim qui ne refroidit plus, odeur, buée persistante",[],2,780,240]],
 adas:[["ADAS — calibration radar / caméra","Freinages fantômes, régulateur désengagé, alertes collision intempestives",["U0121","U0101","C1A00"],4,420,180]],
 cam:[["Caméra de recul / vision — perte image","Écran noir en marche arrière, lignes absentes, image figée",["U0101","U0121"],3,380,150]],
 ota:[["Télématique / OTA — mise à jour en échec","OTA interrompu, fonctions désactivées, 12 V faible après tentative",["U0111","P0562","U0101"],2,180,90]],
 ecran:[["MCU / écran — usure mémoire eMMC","Écran tactile noir, lenteurs, perte caméra, Bluetooth instable",["U0101","U0121"],3,1400,300],
        ["Écran multimédia — figeages / redémarrages","Écran qui redémarre, fonctions perdues, iSMART figé",["U0111","U0101"],2,320,120]],
 ecl:[["Éclairage LED matriciel — module","Feux partiels, clignotement, défaut éclairage au combiné",[],2,620,180]],
 carb:[["Étanchéité — infiltration habitacle","Eau dans habitacle, buée persistante, odeur moisi, corrosion connecteurs",[],2,340,180],
       ["Boulons de roue — desserrage","Bruit roue, vibration, risque perte de roue",["C1365"],4,180,90]]
};

/* ── CAMPAGNES / TSB DOCUMENTÉS (noyau réel) ── */
const SEED = [
 {b:"Dacia",m:"Spring",e:"Électrique",k:"rappel",s:"critique",y0:2021,y1:2026,o:["frein","abs","b12"],
  t:"Spring — servofrein électrique défaillant",
  sy:"Pédale dure, distance de freinage allongée, voyant freinage, perte d'assistance iBooster.",
  d:["C1365","P0562"],src:"Rappel Conso · Safety Gate",
  p:["Vérifier éligibilité VIN sur rappel.conso.gouv.fr","Contrôler alimentation 12 V et masse du servofrein","Lecture défauts C1365 / P0562 au diag constructeur","Remplacer servofrein électrique selon campagne","Appliquer mise à jour logiciel de blending régénératif","Purge circuit DOT 4 et essai de freinage instrumenté"],
  parts:"Servofrein électrique, DOT 4",cost:0,h:180},
 {b:"Dacia",m:"Bigster",e:"",k:"rappel",s:"critique",y0:2025,y1:2027,o:["train","dir"],
  t:"Ressorts arrière — risque de rupture (diamètre de fil insuffisant)",
  sy:"Claquement ou bruit de détente à l'arrière, véhicule penché, fissure ou casse visible du ressort AR.",
  d:[],src:"Rappel Conso · Safety Gate",
  p:["Vérifier le VIN sur rappel.conso.gouv.fr / Safety Gate","Lever le véhicule, roues AR suspendues","Inspecter les 2 ressorts AR : fissures, corrosion, mesure du diamètre de fil vs spécification","Remplacer les 2 ressorts + coupelles + butées","Serrer aux couples constructeur","Contrôle géométrie et essai routier"],
  parts:"Ressorts AR ×2, coupelles, butées",cost:0,h:240},
 {b:"Dacia",m:"Duster",e:"",k:"rappel",s:"critique",y0:2024,y1:2027,o:["train"],
  t:"Duster III — ressorts arrière lot à diamètre insuffisant",
  sy:"Claquement arrière, assiette penchée, rupture possible.",d:[],src:"Rappel Conso",
  p:["Contrôle VIN","Mesure diamètre fil ressort","Remplacement paire + coupelles","Géométrie"],parts:"Ressorts AR ×2",cost:0,h:210},
 {b:"Peugeot",m:"",e:"1.2 PureTech",k:"rappel",s:"critique",y0:2018,y1:2024,o:["dist","meca"],
  t:"Courroie humide EB2 — dégradation et colmatage crépine",
  sy:"Bruit courroie à froid, voyant pression huile, débris dans l'huile, perte puissance, calage.",
  d:["P0016","P0011","P0521","P0341","P0087"],src:"Rappel Conso · Stellantis",
  p:["Contrôle largeur courroie au gabarit constructeur","Dépose carter huile, inspection crépine et débris","Remplacement kit courroie + galets + tendeur","Remplacement pompe à vide et crépine","Vidange huile normée + filtre","Réapprentissage et essai 30 min"],
  parts:"Kit courroie humide, pompe à vide, crépine, huile normée",cost:1100,h:480},
 {b:"Peugeot",m:"",e:"1.5 BlueHDi",k:"campagne",s:"critique",y0:2018,y1:2024,o:["dist"],
  t:"Chaîne AAC DV5 7 mm — allongement puis rupture",
  sy:"Claquement à froid côté distribution, corrélation vilo/AAC, calage décalé, casse moteur.",
  d:["P0016","P0017","P0340"],src:"Campagne Stellantis DV5",
  p:["Écoute à froid et lecture corrélation AAC/vilo","Contrôle allongement chaîne au gabarit","Remplacement par chaîne renforcée 8 mm + galets + tendeur","Contrôle pignon vilebrequin et déphaseurs","Vidange + filtre, réapprentissage"],
  parts:"Kit chaîne 8 mm renforcée, tendeur, galets",cost:1250,h:540},
 {b:"Citroën",m:"",e:"1.5 BlueHDi",k:"campagne",s:"critique",y0:2018,y1:2024,o:["dist"],
  t:"Chaîne AAC DV5 — passage 7 mm → 8 mm",sy:"Claquement froid, défaut corrélation, risque casse.",
  d:["P0016","P0017","P0340"],src:"Campagne Stellantis",
  p:["Contrôle gabarit chaîne","Kit 8 mm + tendeur + galets","Contrôle déphaseurs","Vidange normée"],parts:"Kit chaîne 8 mm",cost:1250,h:540},
 {b:"Opel",m:"",e:"1.5 Diesel",k:"campagne",s:"critique",y0:2018,y1:2025,o:["dist"],
  t:"Chaîne DV5 7 mm — allongement",sy:"Claquement à froid, voyant moteur, calage décalé.",
  d:["P0016","P0017"],src:"Campagne Stellantis",p:["Gabarit chaîne","Kit 8 mm","Tendeur + galets","Vidange"],parts:"Kit chaîne 8 mm",cost:1250,h:540},
 {b:"Peugeot",m:"",e:"",k:"campagne",s:"eleve",y0:2018,y1:2025,o:["depol"],
  t:"SCR AdBlue — cristallisation injecteur et pompe urée",
  sy:"Compte à rebours non-redémarrage, voyant AdBlue, défaut NOx, perte puissance.",
  d:["P20EE","P204F","P207F","P2201"],src:"Rappel Conso Stellantis SCR",
  p:["Analyse concentration urée (réfractomètre)","Contrôle pression pompe urée et dosage injecteur","Remplacement injecteur/pompe selon cristallisation","Nettoyage ligne et réservoir","MAJ calculateur dépollution","Cycle régénération SCR et essai"],
  parts:"Injecteur urée, pompe AdBlue, urée",cost:980,h:300},
 {b:"Renault",m:"",e:"1.5 Blue dCi",k:"campagne",s:"eleve",y0:2018,y1:2024,o:["depol","refr"],
  t:"EGR et refroidisseur — encrassement et fuite LDR",
  sy:"Perte puissance bas régime, fumée, baisse niveau LDR, vanne grippée.",
  d:["P0401","P0402","P0490","P040B"],src:"Campagne Renault dCi",
  p:["Test ouverture EGR consigne/réel","Mesure ΔP refroidisseur","Mise sous pression circuit LDR","Nettoyage ou remplacement vanne + refroidisseur","Réapprentissage"],
  parts:"Vanne EGR, refroidisseur, joints",cost:620,h:240},
 {b:"Renault",m:"",e:"1.3 TCe",k:"tsb",s:"eleve",y0:2018,y1:2025,o:["dist","meca","depol"],
  t:"1.3 TCe H5Ht / M282 — chaîne, consommation huile et GPF",
  sy:"Claquement à froid, voyant moteur, baisse niveau huile, colmatage filtre particules essence.",
  d:["P0016","P0420","P0299","P2002"],src:"TSB Alliance H5Ht / M282",
  p:["Contrôle allongement chaîne et tendeur","Mesure consommation huile sur 1000 km","Contrôle contre-pression GPF","MAJ calculateur injection","Remplacement kit chaîne si hors gabarit"],
  parts:"Kit chaîne, huile normée, GPF",cost:900,h:420},
 {b:"Renault",m:"Zoé",e:"Électrique",k:"campagne",s:"eleve",y0:2019,y1:2024,o:["charge","bhv","b12"],
  t:"Chargeur Caméléon Type 2 — échauffement",
  sy:"Charge AC interrompue, odeur de chaud, broches noircies, charge 22 kW refusée.",
  d:["P0D11","P0C00","U0111"],src:"Campagne Renault Zoe",
  p:["Inspection broches prise Type 2 et câble mode 2","Mesure température en charge AC","Contrôle OBC et refroidissement","Remplacement chargeur selon campagne","Essai charge 22 kW instrumenté"],
  parts:"Chargeur Caméléon, prise Type 2",cost:1800,h:420},
 {b:"Hyundai",m:"",e:"Électrique",k:"rappel",s:"critique",y0:2021,y1:2027,o:["charge","b12","bhv"],
  t:"ICCU E-GMP — chargeur intégré et DC-DC",
  sy:"Non-charge AC/DC, 12 V à plat, immobilisation, V2L inopérant.",
  d:["P1B77","P0AA6","U0111","P0562"],src:"Rappel Hyundai / Kia E-GMP · NHTSA",
  p:["Lecture défauts ICCU et fusible haute tension","Contrôle DC-DC et charge 12 V","Remplacement ICCU selon campagne","MAJ logiciel gestion charge","Essai charge AC puis DC"],
  parts:"ICCU, fusible HT",cost:2200,h:480},
 {b:"Kia",m:"",e:"Électrique",k:"rappel",s:"critique",y0:2021,y1:2027,o:["charge","b12","bhv"],
  t:"ICCU E-GMP — non-charge et décharge 12 V",sy:"Charge refusée, 12 V à plat, immobilisation.",
  d:["P1B77","P0AA6","U0111","P0562"],src:"Rappel Kia E-GMP",
  p:["Diagnostic ICCU","Contrôle fusible HT","Remplacement ICCU","MAJ logiciel","Essai charge"],parts:"ICCU",cost:2200,h:480},
 {b:"Hyundai",m:"",e:"Électrique",k:"rappel",s:"critique",y0:2018,y1:2022,o:["bhv","charge"],
  t:"Batterie HV Kona — cellules LG et risque incendie en charge",
  sy:"Odeur inhabituelle, perte autonomie brutale, alerte batterie, risque incendie.",
  d:["P0AA6","P0AFA","U0111"],src:"Rappel Hyundai Kona · NHTSA",
  p:["Vérifier VIN campagne","Lecture delta cellules et SOH","Remplacement pack/modules selon lot","Limitation charge à 80 % en attente","Essai charge surveillé"],
  parts:"Pack HV ou modules",cost:0,h:720},
 {b:"Ford",m:"",e:"2.0 EcoBlue",k:"tsb",s:"critique",y0:2017,y1:2027,o:["dist","meca"],
  t:"2.0 EcoBlue Panther — chaîne 240 000 → 160 000 km",
  sy:"Claquement à froid, allongement chaîne, calage, casse moteur.",
  d:["P0016","P0017","P0521"],src:"TSB Ford EcoBlue — intervalle révisé",
  p:["Contrôle allongement chaîne","Remplacement kit chaîne + tendeur + guides","Contrôle pompe à huile et crépine","Vidange normée WSS","Réapprentissage"],
  parts:"Kit chaîne, pompe huile, huile WSS",cost:1450,h:600},
 {b:"Ford",m:"",e:"1.0 EcoBoost",k:"panne",s:"critique",y0:2017,y1:2023,o:["dist","refr","meca"],
  t:"EcoBoost 1.0 — courroie humide et intrusion LDR",
  sy:"Surchauffe, perte LDR, fumée blanche, ratés après stationnement, débris courroie.",
  d:["P0300","P0301","P0217","P0016"],src:"TSB Ford EcoBoost",
  p:["Contrôle courroie humide et débris","Test étanchéité circuit LDR à chaud","Contrôle culasse / joint","Remplacement courroie + pompe à eau","Vidange et purge"],
  parts:"Courroie humide, pompe à eau, joint culasse",cost:1900,h:660},
 {b:"Ford",m:"",e:"2.0 EcoBlue",k:"tsb",s:"eleve",y0:2017,y1:2027,o:["meca","inj","dist"],
  t:"2.0 EcoBlue — courroie de pompe à huile",
  sy:"Bruit courroie, pression huile basse, claquement, fumée, débris carter.",
  d:["P0087","P0521","P0201"],src:"TSB Ford EcoBlue",
  p:["Dépose carter, inspection courroie pompe huile","Remplacement courroie + pompe","Nettoyage crépine","Vidange normée"],
  parts:"Courroie pompe huile, pompe, crépine",cost:1150,h:480},
 {b:"BMW",m:"",e:"20d",k:"campagne",s:"critique",y0:2017,y1:2022,o:["depol","refr","meca"],
  t:"Refroidisseur EGR — fuite LDR et risque incendie",
  sy:"Odeur liquide chaud, fumée blanche, baisse niveau LDR, glycol dans admission.",
  d:["P0401","P0402","P0217"],src:"Rappel BMW · NHTSA · KBA",
  p:["Contrôle VIN campagne","Mise sous pression circuit LDR","Inspection refroidisseur EGR et admission","Remplacement refroidisseur + nettoyage admission","MAJ logiciel gestion thermique"],
  parts:"Refroidisseur EGR, joints, LDR",cost:0,h:360},
 {b:"BMW",m:"",e:"118d",k:"panne",s:"eleve",y0:2017,y1:2024,o:["dist"],
  t:"B47 — chaîne côté boîte de vitesses",
  sy:"Claquement à froid côté tablier, bruit au démarrage, démarrage difficile.",
  d:["P0016","P0017","P0335"],src:"TSB BMW B47 / B37",
  p:["Écoute à froid côté boîte","Contrôle allongement chaîne","Dépose boîte pour accès chaîne","Kit chaîne + tendeur + guides","Réapprentissage"],
  parts:"Kit chaîne B47, tendeur, guides",cost:1800,h:720},
 {b:"Volkswagen",m:"",e:"2.0 TDI",k:"campagne",s:"eleve",y0:2017,y1:2027,o:["depol","inj"],
  t:"EA288 — SCR, capteurs NOx et pompe AdBlue",
  sy:"Voyant AdBlue, compte à rebours, défaut NOx, rendement SCR insuffisant.",
  d:["P20EE","P2201","P204F"],src:"Campagne VAG EA288",
  p:["Analyse urée","Test dosage injecteur urée","Contrôle capteurs NOx amont/aval","Remplacement pompe/injecteur","MAJ calculateur"],
  parts:"Pompe AdBlue, injecteur urée, capteur NOx",cost:1100,h:330},
 {b:"Volkswagen",m:"",e:"",k:"tsb",s:"eleve",y0:2017,y1:2027,o:["bva","vibr"],
  t:"DSG DQ200 / DQ250 / DQ381 — mécatronique",
  sy:"À-coups au démarrage, vitesses non engagées, patinage, mode secours.",
  d:["P0700","P1750","P189C"],src:"TSB VAG DSG",
  p:["Lecture défauts TCU et pressions accumulateur","Contrôle pompe mécatronique","Vidange huile DSG normée + filtre","Remplacement mécatronique si hors tolérance","Adaptation embrayages"],
  parts:"Mécatronique, huile DSG, filtre",cost:2200,h:600},
 {b:"Skoda",m:"",e:"",k:"tsb",s:"eleve",y0:2017,y1:2027,o:["bva"],
  t:"DSG 7 DQ200 — accumulateur et pompe",sy:"À-coups, mode secours, rapports refusés.",
  d:["P0700","P189C"],src:"TSB Skoda DSG",p:["Pression accumulateur","Pompe mécatronique","Vidange + adaptation"],parts:"Mécatronique",cost:2100,h:570},
 {b:"Volkswagen",m:"ID.3",e:"Électrique",k:"campagne",s:"eleve",y0:2020,y1:2027,o:["b12","bhv","ota","ecran"],
  t:"MEB — décharge 12 V et logiciel ICU / ICAS",
  sy:"Non démarrable après immobilisation, écrans qui redémarrent, veille 12 V excessive.",
  d:["U0111","P0562","P0AA6","U0101"],src:"Campagne VW MEB",
  p:["Mesure courant de repos après endormissement","Contrôle 12 V lithium et DC-DC","MAJ ICAS / ICU en concession","Contrôle gestion veille modules","Essai immobilisation 48 h"],
  parts:"Batterie 12 V Li-ion, MAJ logicielle",cost:420,h:240},
 {b:"Skoda",m:"Elroq",e:"Électrique",k:"campagne",s:"eleve",y0:2025,y1:2027,o:["refr","bhv","charge"],
  t:"MEB — pompe thermique pack HV et bridage charge",
  sy:"Bridage charge rapide, voyant température batterie, puissance limitée.",
  d:["P0C24","P0A7E"],src:"Campagne MEB pack HV",
  p:["Lecture températures pack et débit pompe","Contrôle valve 3 voies et purge circuit","Remplacement pompe thermique","MAJ gestion thermique","Essai charge DC instrumenté"],
  parts:"Pompe thermique, LDR pack",cost:980,h:300},
 {b:"Audi",m:"Q6 e-tron",e:"Électrique",k:"tsb",s:"eleve",y0:2024,y1:2027,o:["charge","bhv","refr"],
  t:"PPE J1 800 V — contacteurs DC et précharge",
  sy:"Claquement à la connexion, charge DC refusée, alerte HV 800 V.",
  d:["P0AA6","P0D11","P0C00"],src:"TSB PPE / J1",
  p:["Contrôle contacteurs HT et circuit précharge","Mesure isolement mégohmmètre","Contrôle refroidissement connecteur DC","Remplacement contacteurs selon lot","Essai charge 270 kW"],
  parts:"Contacteurs HT, résistance précharge",cost:1900,h:420},
 {b:"Porsche",m:"Taycan",e:"Électrique",k:"campagne",s:"eleve",y0:2019,y1:2027,o:["charge","bhv"],
  t:"J1 800 V — charge DC et thermique pack",
  sy:"Charge DC bridée, puissance limitée, alerte système électrique.",
  d:["P0C00","P0AA6"],src:"Campagne Porsche 800 V",
  p:["Contrôle refroidissement connecteur DC","Mesure isolement","MAJ gestion charge","Essai charge 270 kW"],parts:"Contacteurs, LDR",cost:1600,h:360},
 {b:"Mercedes",m:"",e:"220 d",k:"campagne",s:"eleve",y0:2018,y1:2027,o:["depol","inj"],
  t:"OM654 — capteurs NOx et injecteur AdBlue",
  sy:"Voyant AdBlue, compte à rebours, perte puissance, BlueTEC SCR.",
  d:["P20EE","P2201","P204F"],src:"Campagne Mercedes OM654",
  p:["Analyse urée","Test dosage","Capteurs NOx amont/aval","Remplacement injecteur urée","MAJ"],parts:"Injecteur urée, capteur NOx",cost:1050,h:300},
 {b:"Mercedes",m:"",e:"",k:"campagne",s:"eleve",y0:2018,y1:2027,o:["b48","b12","vibr"],
  t:"Alterno-démarreur 48 V et DC-DC — EQ Boost ISG",
  sy:"Non-démarrage, voyant batterie, Stop & Start inopérant, à-coups.",
  d:["P0562","U0111","P0A7F"],src:"Campagne Mercedes 48 V",
  p:["Contrôle réseau 48 V et DC-DC","Test ISG","Mesure courant de repos","Remplacement batterie 48 V ou DC-DC","MAJ"],
  parts:"Batterie 48 V, DC-DC, ISG",cost:1900,h:420},
 {b:"Tesla",m:"Model S",e:"Électrique",k:"rappel",s:"eleve",y0:2017,y1:2023,o:["ecran","ota","cam"],
  t:"MCU — usure mémoire eMMC",sy:"Écran tactile noir, lenteurs, perte caméra de recul, Bluetooth instable.",
  d:["U0101","U0121"],src:"Rappel Tesla MCU · NHTSA",
  p:["Lecture usure eMMC","Remplacement MCU / upgrade MCU2","Restauration configuration","Essai fonctions caméra et connectivité"],
  parts:"MCU2, eMMC",cost:1500,h:300},
 {b:"Tesla",m:"",e:"Électrique",k:"campagne",s:"eleve",y0:2021,y1:2027,o:["adas","cam","frein"],
  t:"Freinage fantôme Autopilot / ACC",
  sy:"Freinages intempestifs sans obstacle, désengagements ACC, alertes collision.",
  d:["U0121","U0101","C1A00"],src:"Campagne Tesla · NHTSA",
  p:["Nettoyage caméras et pare-brise","Contrôle calibration caméra","MAJ logiciel Autopilot","Essai routier ACC instrumenté"],parts:"MAJ logicielle",cost:0,h:120},
 {b:"Nissan",m:"",e:"",k:"tsb",s:"eleve",y0:2017,y1:2024,o:["bva","vibr","refr"],
  t:"CVT Xtronic — broutage, surchauffe et huile NS-3",
  sy:"Broutage basse vitesse, perte puissance, message transmission, surchauffe CVT.",
  d:["P0700","P1750"],src:"TSB Nissan Xtronic",
  p:["Vidange huile NS-3 + filtre","Contrôle refroidisseur CVT","MAJ TCU","Test broutage et températures"],parts:"Huile NS-3, filtre, refroidisseur",cost:680,h:240},
 {b:"Nissan",m:"Leaf",e:"Électrique",k:"panne",s:"eleve",y0:2017,y1:2025,o:["bhv","auto","charge"],
  t:"Leaf — dégradation SOH et charge rapide bridée (Rapidgate)",
  sy:"Perte autonomie importante, barres de capacité, charge rapide bridée.",
  d:["P0AA6","P0AFA","P0C00"],src:"Retour terrain garantie Nissan",
  p:["Lecture SOH et delta cellules","Contrôle refroidissement passif pack","Remplacement modules selon garantie","Essai charge CHAdeMO"],parts:"Modules pack",cost:4200,h:600},
 {b:"Honda",m:"",e:"1.5 VTEC Turbo",k:"tsb",s:"eleve",y0:2017,y1:2024,o:["inj","meca","refr"],
  t:"1.5 VTEC Turbo — dilution huile par carburant",
  sy:"Niveau huile qui monte, odeur essence, cliquetis, usure sur trajets courts à froid.",
  d:["P0128","P0172","P0521"],src:"TSB Honda 1.5T",
  p:["Analyse dilution huile","MAJ ECU stratégie injection","Vidange rapprochée","Contrôle thermostat et montée en température"],parts:"Huile normée, thermostat",cost:280,h:150},
 {b:"Jaguar",m:"",e:"Ingenium",k:"campagne",s:"eleve",y0:2017,y1:2024,o:["dist","meca"],
  t:"Ingenium diesel — chaîne et équilibrage",sy:"Claquement à froid côté boîte, voyant moteur.",
  d:["P0016","P0017"],src:"TSB JLR Ingenium",p:["Contrôle allongement","Kit chaîne + guides","Contrôle arbres équilibrage","Vidange"],parts:"Kit chaîne Ingenium",cost:1750,h:660},
 {b:"Toyota",m:"",e:"Hybride",k:"panne",s:"moyen",y0:2017,y1:2027,o:["bhv","refr"],
  t:"Batterie NiMH — ventilation et déséquilibre blocs",
  sy:"Perte hybride, ventilation bruyante, voyant hybride, cyclage anormal.",
  d:["P0A7F","P0A80","P0A7A"],src:"Retour terrain Toyota HEV",
  p:["Nettoyage ventilation pack et filtre","Lecture tension par bloc","Équilibrage / remplacement blocs","Essai cyclage"],parts:"Blocs NiMH, filtre ventilation",cost:1600,h:360},
 {b:"Toyota",m:"bZ4X",e:"Électrique",k:"rappel",s:"critique",y0:2022,y1:2024,o:["train","vibr"],
  t:"e-TNGA — boulons de roue et risque de perte de roue",
  sy:"Bruit roue, vibration, risque de desserrage moyeu.",d:["C1365"],src:"Rappel Toyota / Subaru e-TNGA",
  p:["Contrôle VIN","Remplacement boulons de roue selon campagne","Serrage au couple constructeur","Contrôle moyeu et portée"],parts:"Boulons de roue",cost:0,h:120},
 {b:"Subaru",m:"Solterra",e:"Électrique",k:"rappel",s:"critique",y0:2022,y1:2024,o:["train"],
  t:"e-TNGA — boulons de roue",sy:"Vibration, bruit roue, risque desserrage.",d:["C1365"],src:"Rappel Subaru Solterra",
  p:["VIN","Boulons neufs","Couple constructeur"],parts:"Boulons",cost:0,h:120},
 {b:"Ford",m:"Kuga",e:"PHEV",k:"rappel",s:"critique",y0:2020,y1:2022,o:["bhv","charge"],
  t:"Kuga PHEV — batterie HV et incendie en charge",
  sy:"Odeur de chaud, fumée, non-démarrage, alerte batterie HV.",
  d:["P0AA6","P0AFA","U0111"],src:"Rappel Ford Kuga PHEV · Safety Gate",
  p:["VIN campagne","Inspection pack et connectique HT","Remplacement pack selon lot","Charge limitée en attente","Essai surveillé"],parts:"Pack HV",cost:0,h:720},
 {b:"Volvo",m:"EX30",e:"Électrique",k:"rappel",s:"eleve",y0:2023,y1:2027,o:["bhv","refr","charge"],
  t:"Logiciel BMS — surchauffe et charge bridée",
  sy:"Limitation puissance, alerte batterie, charge bridée.",d:["P0AA6","P0C00"],src:"Rappel Volvo EX30 · Safety Gate",
  p:["MAJ BMS","Contrôle refroidissement pack","Essai charge DC"],parts:"MAJ logicielle",cost:0,h:120},
 {b:"MG",m:"",e:"Électrique",k:"campagne",s:"eleve",y0:2020,y1:2027,o:["b12","ota","ecran"],
  t:"MG — décharge 12 V, DC-DC et écran figé (iSMART)",
  sy:"12 V à plat après 48 h, non démarrable, écrans figés.",d:["U0111","P0562","U0101"],src:"Campagne MG iSMART",
  p:["Mesure courant de repos","Contrôle DC-DC","MAJ iSMART","Essai immobilisation"],parts:"Batterie 12 V, MAJ",cost:320,h:180},
 {b:"Fiat",m:"500e",e:"Électrique",k:"campagne",s:"eleve",y0:2020,y1:2027,o:["charge","bhv"],
  t:"500e / 600e — chargeur embarqué AC",sy:"Non-charge AC, charge interrompue, voyant charge.",
  d:["P0D11","P0C00"],src:"Campagne Stellantis 500e",
  p:["Test charge AC mode 2 puis mode 3","Diagnostic OBC","Remplacement OBC","Essai charge"],parts:"OBC",cost:1700,h:360},
 {b:"Jeep",m:"Wagoneer S",e:"Électrique",k:"panne",s:"eleve",y0:2024,y1:2027,o:["b12","ota"],
  t:"STLA Large — décharge 12 V et OTA en échec",sy:"12 V faible, OTA interrompu, non démarrable.",
  d:["P0562","U0101","U0111"],src:"Retour terrain Jeep STLA",
  p:["Courant de repos","Contrôle DC-DC","MAJ modules","Essai immobilisation"],parts:"Batterie 12 V",cost:340,h:180},
 {b:"Renault",m:"",e:"1.2 TCe",k:"panne",s:"critique",y0:2017,y1:2019,o:["meca","turbo","inj"],
  t:"1.2 TCe H5Ft — consommation huile et casse moteur",
  sy:"Consommation anormale, fumée bleue, cliquetis, casse turbo.",d:["P0301","P0521","P0299"],src:"Campagne Renault H5Ft",
  p:["Mesure consommation huile 1000 km","Contrôle turbo et jeu","Compression / étanchéité cylindres","Remplacement moteur selon expertise"],parts:"Moteur échange, turbo",cost:4500,h:900},
 {b:"Peugeot",m:"",e:"1.6 THP",k:"panne",s:"eleve",y0:2017,y1:2023,o:["dist","meca"],
  t:"EP6 Prince — tendeur de chaîne et calage",sy:"Claquement métallique à froid, ralenti instable, ratés.",
  d:["P0016","P0011","P0341"],src:"TSB PSA / BMW EP6",
  p:["Contrôle tendeur et guides","Kit chaîne complet","Contrôle déphaseurs","Vidange normée"],parts:"Kit chaîne EP6",cost:980,h:480},
 {b:"Mini",m:"",e:"Cooper",k:"panne",s:"eleve",y0:2017,y1:2023,o:["dist"],
  t:"EP6 / N14 — chaîne et tendeur",sy:"Claquement à froid, bruit de chaîne, ratés.",
  d:["P0016","P0011"],src:"TSB Mini EP6",p:["Kit chaîne + tendeur","Guides","Vidange"],parts:"Kit chaîne",cost:980,h:480},
 {b:"Hyundai",m:"",e:"1.6 T-GDi",k:"tsb",s:"critique",y0:2017,y1:2023,o:["meca","inj","turbo"],
  t:"Theta II / G4FJ — cliquetis LSPI et coussinets de bielle",
  sy:"Claquement sourd à chaud, limaille dans l'huile, perte puissance, casse bielle.",
  d:["P0301","P0521","P0234"],src:"Campagne Hyundai / Kia Theta · NHTSA",
  p:["Analyse huile (limailles)","Contrôle jeu coussinets","Test compression","Remplacement moteur selon campagne KSDS","MAJ ECU anti-LSPI"],
  parts:"Moteur échange, huile normée",cost:0,h:900},
 {b:"Kia",m:"",e:"1.6 T-GDi",k:"tsb",s:"critique",y0:2017,y1:2023,o:["meca","inj"],
  t:"Theta II — coussinets et LSPI",sy:"Claquement, limaille, perte puissance.",
  d:["P0301","P0521"],src:"Campagne Kia Theta",p:["Analyse huile","Coussinets","Moteur selon KSDS"],parts:"Moteur échange",cost:0,h:900},
 {b:"Ford",m:"Focus",e:"",k:"tsb",s:"eleve",y0:2017,y1:2023,o:["bva","vibr"],
  t:"PowerShift DPS6 — broutage embrayage sec",
  sy:"Vibrations au démarrage, à-coups basse vitesse, patinage.",d:["P0700","P1750"],src:"TSB Ford PowerShift · NHTSA",
  p:["Lecture défauts TCU","Remplacement double embrayage sec","MAJ TCU","Adaptation"],parts:"Kit embrayage DPS6",cost:1800,h:540},
 {b:"Land Rover",m:"",e:"",k:"panne",s:"eleve",y0:2017,y1:2027,o:["train","dir"],
  t:"Suspension pneumatique — fuites et compresseur",
  sy:"Véhicule affaissé après stationnement, défaut suspension, hauteur incohérente.",
  d:["C1A00","U0121","C2200"],src:"Retour terrain JLR",
  p:["Test étanchéité coussins à l'eau savonneuse","Commande compresseur et relais","Remplacement coussin/compresseur","Calibration hauteurs"],
  parts:"Coussin pneumatique, compresseur",cost:1600,h:420},
 {b:"Volkswagen",m:"",e:"Électrique",k:"campagne",s:"eleve",y0:2020,y1:2027,o:["ouvr","cle","b12"],
  t:"MEB — poignées affleurantes et ouverture électronique",
  sy:"Porte ne s'ouvre pas, ouverture intempestive, module keyless.",d:["B1000","U0100"],src:"Campagne VW MEB",
  p:["Contrôle module de porte","MAJ logiciel","Remplacement poignée selon lot","Essai ouverture/fermeture"],parts:"Poignée électronique",cost:420,h:180},
 {b:"Renault",m:"",e:"",k:"campagne",s:"eleve",y0:2024,y1:2027,o:["charge","ouvr","carb"],
  t:"STLA / AmpR — trappe de charge, verrou et infiltration",
  sy:"Verrou bloqué, eau dans trappe, charge refusée sécurité.",d:["P0C1F","B1000","P0D11"],src:"Campagnes multi-constructeurs EV",
  p:["Contrôle actionneur verrou","Reprise étanchéité trappe","Nettoyage évacuation","Essai charge AC"],parts:"Actionneur verrou, joint trappe",cost:380,h:180},
 {b:"",m:"",e:"",k:"rappel",s:"critique",y0:2017,y1:2021,o:["airbag","ceint"],
  t:"Airbags Takata — générateur de gaz susceptible de rupture",
  sy:"Voyant airbag, campagne ouverte au VIN, projection métallique au déploiement.",d:[],src:"Rappel Takata · Rappel Conso · NHTSA",
  p:["Vérifier VIN sur les bases de rappel","Ne pas désactiver l'airbag","Remplacement inflateur par pièce conforme","Effacement crash data et contrôle voyant"],
  parts:"Inflateur conforme",cost:0,h:180},
 {b:"",m:"",e:"",k:"panne",s:"eleve",y0:2017,y1:2027,o:["airbag","ceint","siege"],
  t:"SRS — connectique sous siège et prétensionneurs",
  sy:"Voyant airbag fixe, occupancy erratique, ceinture non verrouillée.",d:["B0072","B1000","B0081"],src:"Protocole atelier SRS",
  p:["Débrancher batterie 12 V, attendre 10 min","Inspection connecteurs sous siège (oxydation)","Nettoyage/reprise connectique","Contrôle nappe occupancy","Effacement défauts et contrôle voyant"],
  parts:"Connectique SRS, nappe siège",cost:320,h:150},
 {b:"",m:"",e:"",k:"panne",s:"eleve",y0:2017,y1:2027,o:["b12","ota"],
  t:"Batterie 12 V — courant de repos et masses",
  sy:"Non-démarrage après immobilisation, voyants multiples, écrans qui redémarrent.",d:["P0562","U0111","U0101"],src:"Protocole atelier 12 V",
  p:["Test charge et capacité batterie","Mesure courant de repos après endormissement (mA)","Contrôle masses et chute de tension","Recherche module qui ne s'endort pas","Remplacement batterie / reprise masse"],
  parts:"Batterie 12 V AGM/EFB",cost:220,h:120}
];

/* ── PLAN D'ENTRETIEN : opérations & intervalles ── */
const OPS = {
 oil:["Vidange huile normée constructeur",85,30], oilf:["Filtre à huile",18,10],
 air:["Filtre à air",28,15], cab:["Filtre habitacle charbon actif",32,20],
 fuel:["Filtre à carburant",55,30], spark:["Bougies d'allumage",75,45],
 glow:["Bougies de préchauffage",140,90], brake:["Liquide de frein DOT 4",60,30],
 cool:["Liquide de refroidissement",75,45], belt:["Kit distribution + galets + pompe à eau",680,300],
 wetbelt:["Courroie humide + pompe à vide + crépine",1100,480],
 chain:["Contrôle allongement chaîne / tendeur",120,60],
 gbox:["Vidange boîte + filtre + adaptation",260,90],
 clutch:["Embrayage / double embrayage",1400,540],
 padsF:["Plaquettes avant",130,60], padsR:["Plaquettes arrière",115,60],
 discF:["Disques + plaquettes avant",310,105], discR:["Disques + plaquettes arrière",280,105],
 tires:["Pneumatiques (4) + géométrie",480,90], align:["Géométrie / parallélisme",95,60],
 batt:["Batterie 12 V + test charge",180,30],
 adblue:["Appoint / contrôle qualité AdBlue",35,15],
 egr:["Contrôle / nettoyage EGR",180,90], dpf:["Contrôle FAP : suie, cendres, ΔP",120,45],
 scr:["Contrôle SCR : injecteur urée, pompe, NOx",150,60],
 gpf:["Contrôle GPF / contre-pression",110,45],
 hv:["Diagnostic SOH pack HV + delta cellules",140,60],
 iso:["Contrôle isolement HV au mégohmmètre",160,60],
 packcool:["Liquide de refroidissement pack HV",220,90],
 obc:["Contrôle chargeur embarqué + connecteur",110,45],
 reducer:["Vidange réducteur / huile transmission EV",180,60],
 brakecal:["Contrôle corrosion disques (faible sollicitation EV)",60,30],
 ptc:["Contrôle pompe à chaleur / préconditionnement",120,45],
 susp:["Contrôle trains roulants, rotules, silentblocs",90,45],
 turbo:["Contrôle turbo, jeu, durites",110,45],
 inj:["Contrôle injecteurs : débits retour / codage",190,90],
 comp:["Test compressions / étanchéité cylindres",220,120]
};

/* intervalles révisés documentés : [organe, ancien km, nouveau km, ancien mois, nouveau mois, motif, source] */
const REVISE = [
 ["Chaîne 2.0 EcoBlue Panther",240000,160000,120,96,"Allongement prématuré, casse moteur","TSB Ford EcoBlue"],
 ["Courroie humide EB2 PureTech",180000,100000,120,72,"Dégradation courroie, colmatage crépine","Campagne Stellantis EB2"],
 ["Chaîne AAC DV5 7 mm",240000,120000,120,84,"Passage chaîne 8 mm renforcée","Campagne Stellantis DV5"],
 ["Chaîne EP6 Prince",200000,120000,120,84,"Tendeur et guides usés","TSB PSA / BMW EP6"],
 ["Chaîne B47 côté boîte",240000,150000,120,96,"Claquement et allongement","TSB BMW B47"],
 ["Chaîne Ingenium diesel",240000,150000,120,96,"Allongement, bruit côté boîte","TSB JLR Ingenium"],
 ["Courroie 1.0 EcoBoost",150000,100000,120,72,"Dégradation + intrusion LDR","TSB Ford EcoBoost"],
 ["Huile CVT Xtronic NS-3",60000,40000,60,48,"Broutage et surchauffe","TSB Nissan Xtronic"],
 ["Huile DSG DQ200",60000,60000,60,60,"Mécatronique sensible à la propreté huile","TSB VAG DSG"],
 ["Bougies 1.5 VTEC Turbo",60000,40000,60,48,"Dilution huile par carburant","TSB Honda 1.5T"],
 ["Vidange 1.2 TCe H5Ft",30000,15000,24,12,"Consommation huile et dilution","Campagne Renault H5Ft"],
 ["Filtre AdBlue / contrôle SCR",60000,30000,60,36,"Cristallisation injecteur urée","Campagnes SCR multi-constructeurs"]
];

/* ── HELPERS ── */
const NFD = s => String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const norm = s => NFD(s).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const slug = s => NFD(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

function expand(){
  const brands=[], engines=[], models=[];
  BRANDS.forEach(b=>{
    const bid=slug(b.n);
    const bm={id:bid,name:b.n,region:b.r,models:[]};
    b.models.forEach(m=>{
      const mid=bid+"-"+slug(m.n);
      const mm={id:mid,brand:bid,brandName:b.n,region:b.r,name:m.n,y0:m.y0,y1:m.y1,seg:m.seg,engines:[]};
      m.e.forEach((e,i)=>{
        const key=mid+"-"+i;
        const en={key,id:key,brand:bid,brandName:b.n,region:b.r,model:mid,modelName:m.name,seg:m.seg,
          label:e.l,fuel:e.f,disp:e.d,hp:e.hp,kw:e.kw,nm:e.nm,code:e.code,y0:e.y0,y1:e.y1,dist:e.dist,feed:e.feed,
          famKey:slug(e.l+"-"+e.code),ev:e.f==="Électrique",hev:/Hybride|PHEV/.test(e.f)};
        en.tech=en.ev?(e.d+" kWh · "+(/800|900/.test(e.feed)?/800/.test(e.feed)?"800 V":"900 V":"400 V")):(e.d+" cm³ · "+e.feed);
        mm.engines.push(en); engines.push(en);
      });
      bm.models.push(mm); models.push(mm);
    });
    brands.push(bm);
  });
  return {brands,models,engines};
}

const CAT = expand();
const ORGMAP = {}; ORGANS.forEach(o=>ORGMAP[o[0]]={n:o[1],i:o[2],c:o[3]});

return {REGIONS,BRANDS:CAT.brands,MODELS:CAT.models,ENGINES:CAT.engines,ORGANS,ORGMAP,DTC,MODES,SEED,OPS,REVISE,
        NFD,norm,slug,Y0:CONFIG.Y0,Y1:CONFIG.Y1};
})();
