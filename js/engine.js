"use strict";
var Engine=(function(){
var D=DATA,BRANDS=D.BRANDS,MODELS=D.MODELS,ENGINES=D.ENGINES,ORGMAP=D.ORGMAP,DTC=D.DTC,MODES=D.MODES,SEED=D.SEED,OPS=D.OPS,REVISE=D.REVISE,norm=D.norm,slug=D.slug;
var T=(typeof Tech!=="undefined")?Tech:null;
var CARDS=[],IDX=null,STATS={total:0,seed:0,rule:0,gen:0,custom:0,batches:0,dtc:0,brands:0,models:0,engines:0,fixed:0,blocked:0};
var FAM={},MODE_INFO={},CODE_VAR={},TIERS={100:"Moteur exact",85:"Famille moteur",80:"Code moteur",70:"Motorisation",60:"Modèle",45:"Marque",30:"Technologie"};
var THERMAL=["meca","dist","inj","allu","turbo","depol"],ELEC=["bhv","charge","auto"];
var BROWSE_RULE={score:30,tier:30,label:TIERS[30],reasons:["Protocole transversal · aucune sélection véhicule"],year:null,hp:null,engine:null,family:""};
var BROWSE_ALL={score:45,tier:45,label:TIERS[45],reasons:["Fiche de la base · aucune sélection véhicule"],year:null,hp:null,engine:null,family:""};

function rng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function familyId(e){if(!e)return "";if(FAM[e.key])return FAM[e.key];var f=slug(e.label+"|"+e.disp+"|"+e.fuel);FAM[e.key]=f;return f;}
function engHay(e){return norm(e.label+" "+e.code+" "+e.fuel+" "+e.feed+" "+e.dist+" "+e.disp+" "+e.hp+"ch");}
function uniq(a){var o={},r=[];a.forEach(function(x){if(x!=null&&!o[x]){o[x]=1;r.push(x);}});return r;}
function bounds(a){if(!a.length)return null;return [Math.min.apply(null,a),Math.max.apply(null,a)];}
function ntext(c){if(c._nt==null)c._nt=norm((c.title||"")+" "+(c.sym||""));return c._nt;}
function modeInfo(md){var k=md[0];if(MODE_INFO[k])return MODE_INFO[k];var i=T?T.info(md[0]+" "+md[1]):null;MODE_INFO[k]=i;return i;}
function ownersBlock(list,brand){return Array.isArray(list)&&(!list.length||list.indexOf(brand)<0);}
function modeOK(md,e){
  if(!T)return true;
  var i=modeInfo(md);if(!i)return true;
  if(ownersBlock(i.owners,e.brand))return false;
  if(Array.isArray(i.fuels)&&i.fuels.length&&i.fuels.indexOf(e.fuel)<0)return false;
  return true;
}
/* Le suffixe « — série CODE » est le seul à ajouter des tokens de code :
   sa validité est vérifiée sur le texte exact que l'auditeur évaluera. */
function codeVariantOK(md,e){
  if(!T)return true;
  var k=md[0]+"|"+e.key;
  if(CODE_VAR[k]!==undefined)return CODE_VAR[k];
  var ok=T.modeAllowed(md[0]+" "+md[1]+" "+e.code,e);
  CODE_VAR[k]=ok;
  return ok;
}
function applies(o,f,md){
  var t=md[0],elec=f==="Électrique"||f==="Hybride"||f==="PHEV";
  if(THERMAL.indexOf(o)>=0&&f==="Électrique")return false;
  if(ELEC.indexOf(o)>=0&&!elec)return false;
  if(o==="b48"&&f!=="Hybride"&&f!=="PHEV")return false;
  if(o==="bva"&&f==="Électrique")return /réducteur|transmission ev/i.test(t);
  if(o==="refr"&&f==="Électrique")return /pack hv|pompe thermique|clim/i.test(t);
  if(o==="allu"&&f==="Diesel")return /préchauff/i.test(t);
  if(o==="depol"&&f==="Essence")return /gpf|catalys/i.test(t);
  return true;
}
function organOK(organs,ref){
  if(!organs||!organs.length)return true;
  var f=ref.fuel,ev=f==="Électrique",hy=f==="Hybride"||f==="PHEV",die=f==="Diesel";
  var t=ref.nt!=null?ref.nt:norm((ref.title||"")+" "+(ref.sym||""));
  for(var i=0;i<organs.length;i++){
    var o=organs[i];
    if(ev){
      if(THERMAL.indexOf(o)>=0)return false;
      if(o==="b48")return false;
      if(o==="bva"&&/dsg|dct|mecatronique|convertisseur|embrayage|bi masse|cvt|xtronic|powershift/.test(t))return false;
      if(o==="refr"&&/thermostat|pompe a eau|ventilateur/.test(t))return false;
    }else{
      if(ELEC.indexOf(o)>=0)return false;
      if(o==="b48"&&!hy)return false;
      if(o==="depol"&&!die&&/adblue|scr|uree|nox/.test(t))return false;
      if(o==="depol"&&die&&/gpf/.test(t))return false;
      if(o==="allu"&&die&&!/prechauff/.test(t))return false;
      if(o==="allu"&&!die&&!hy&&/prechauff/.test(t))return false;
    }
  }
  return true;
}
function fuelFilter(cards,fuel){
  if(!fuel)return cards;
  var hy=fuel==="Hybride"||fuel==="PHEV",hide=T&&T.hideBlocked();
  return cards.filter(function(c){
    if(c.blocked&&hide)return false;
    if(!organOK(c.organs,{fuel:fuel,nt:ntext(c)}))return false;
    if(Array.isArray(c.ownerFuels)&&c.ownerFuels.length&&c.ownerFuels.indexOf(fuel)<0)return false;
    if(c.fuel&&c.fuel!==fuel&&!(c.fuel==="Hybride"&&hy))return false;
    if(c.fuels&&c.fuels.length&&c.fuels.indexOf(fuel)<0&&!(hy&&c.fuels.indexOf("Hybride")>=0))return false;
    return true;
  });
}

function protocol(o,f){
  var base={
   meca:["Relever les défauts et données gelées au diag","Contrôle visuel fuites, niveaux, durites, connectique","Mesure pression huile à chaud au manomètre mécanique","Test compression / étanchéité cylindres","Analyse huile (dilution, limaille, LDR)","Dépose partielle selon organe incriminé","Remplacement pièce + joints aux couples constructeur","Vidange normée + filtre, purge et réapprentissage","Essai routier instrumenté 30 min et relecture défauts"],
   dist:["Écoute à froid et lecture corrélation vilebrequin / AAC","Contrôle allongement au gabarit constructeur","Inspection tendeur, guides, déphaseurs","Dépose carter / couvre-culasse selon accès","Remplacement kit complet de distribution + galets + tendeur","Contrôle pompe à huile et crépine si entraînement immergé","Calage aux outils constructeur, serrage aux couples","Vidange normée + filtre, réapprentissage","Essai 30 min, relecture corrélation"],
   inj:["Lecture pression rail consigne / réel","Test débits retour injecteurs","Contrôle basse pression et filtre à carburant","Mesure résistance / isolement injecteurs","Contrôle alimentation 5 V capteur pression et faisceau","Remplacement composant hors tolérance","Codage / apprentissage injecteurs au diag","Essai en charge et relecture pression rail"],
   allu:["Compteurs de ratés par cylindre au diag","Permutation bougie / bobine entre cylindres","Mesure résistance primaire bobine, alimentation","Contrôle écartement et état bougies","Compression du cylindre concerné","Remplacement composants défectueux","Effacement et essai sous charge"],
   turbo:["Lecture suralimentation consigne / réel","Test étanchéité circuit suralimentation","Contrôle jeu axial et radial turbo","Test actionneur wastegate / géométrie variable","Contrôle contre-pression échappement et EGR","Remplacement turbo ou actuateur","Réapprentissage butées actionneur","Essai en charge instrumenté"],
   depol:["Lecture charge suie / cendres et ΔP FAP","Analyse qualité urée au réfractomètre","Test dosage injecteur urée et pression pompe","Comparaison capteurs NOx amont / aval","Contrôle vanne EGR consigne / réel et refroidisseur","Régénération forcée ou nettoyage / remplacement","MAJ calculateur dépollution","Cycle de régénération et essai autoroutier"],
   bva:["Lecture défauts TCU et pressions hydrauliques","Contrôle niveau, aspect et température huile boîte","Vidange huile normée + filtre / crépine","Test convertisseur (glissement) et électrovannes","Adaptation embrayages / rapports au diag","Remplacement mécatronique si hors tolérance","Essai routier avec suivi des rapports"],
   vibr:["Contrôle supports moteur / boîte","Inspection cardans, soufflets, transmissions","Équilibrage roues et contrôle voilage disque","Contrôle silentblocs et rotules","Remplacement pièce défectueuse","Essai routier à vitesses stabilisées"],
   frein:["Mesure épaisseur disques / plaquettes aux 4 roues","Contrôle niveau et teneur en eau du liquide de frein","Test assistance (dépression ou servo électrique)","Lecture capteurs pression et contacteur pédale","Purge / remplacement liquide DOT 4","Remplacement disques + plaquettes par essieu","Rodage et essai de freinage instrumenté"],
   abs:["Lecture vitesses de roue au diag (4 roues)","Contrôle couronne / cible et entrefer capteur","Mesure continuité faisceau capteur","Test commande pompe et relais bloc hydraulique","Nettoyage / remplacement capteur ou bloc","Effacement et essai avec activation ABS"],
   airbag:["Débrancher la batterie 12 V, attendre 10 min","Inspection connectique sous sièges et sous volant","Contrôle nappes et squibs selon procédure constructeur","Remplacement composant défectueux","Rebrancher, effacer crash data si autorisé","Contrôle extinction voyant airbag"],
   ceint:["Débrancher 12 V, attendre 10 min","Contrôle prétensionneur et connecteur","Vérification ancrages et enrouleur","Remplacement selon campagne VIN","Effacement défauts, contrôle voyant"],
   siege:["Contrôle nappe capteur occupancy sous siège","Calibration capteur de poids au diag","Vérification activation / désactivation airbag passager","Remplacement nappe si coupée"],
   train:["Lever le véhicule, roues suspendues","Inspection ressorts : fissures, corrosion, diamètre de fil","Contrôle amortisseurs (fuite, efficacité)","Jeu rotules / silentblocs au levier","Remplacement par paire","Serrage aux couples, géométrie complète","Essai routier sur bosses"],
   dir:["Contrôle jeu volant moteur tournant","Inspection crémaillère, biellettes, soufflets","Test assistance et capteur de couple","Contrôle alimentation EPS et masses","Calibration ADAS si capteur angle touché","Remplacement composant + géométrie"],
   ouvr:["Test ouverture / fermeture électronique","Contrôle module de porte et alimentation","MAJ logiciel module","Remplacement poignée / actionneur","Essai cyclage"],
   cle:["Contrôle pile télécommande et antenne","Test reconnaissance clé au diag","Contrôle alimentation module antidémarrage","Reprogrammation / appairage clé"],
   b12:["Test charge et capacité batterie 12 V","Mesure courant de repos après endormissement (mA)","Contrôle masses et chute de tension","Test alternateur ou DC-DC en charge","Recherche module qui ne s'endort pas","Remplacement batterie / reprise masse","Essai immobilisation 48 h"],
   b48:["Contrôle réseau 48 V et DC-DC","Test alterno-démarreur (ISG)","Mesure courant de repos","Remplacement batterie 48 V ou DC-DC","MAJ logiciel gestion énergie"],
   bhv:["Lecture SOH, delta tension cellules et températures","Contrôle isolement au mégohmmètre (procédure HT)","Inspection câblage orange et connecteurs HT","Contrôle contacteurs et circuit de précharge","Contrôle refroidissement pack (pompe, débit, purge)","Équilibrage / remplacement modules selon diagnostic","MAJ BMS, essai charge AC puis DC surveillé"],
   charge:["Test charge AC mode 2 puis mode 3 sur autre borne","Inspection broches prise véhicule et câble","Diagnostic chargeur embarqué","Contrôle DC-DC et charge 12 V","Test verrouillage connecteur","Remplacement chargeur / verrou","MAJ logiciel, essai charge instrumenté"],
   auto:["Lecture SOH et historique charge","Contrôle températures pack en charge rapide","Vérification pression pneus et traînée mécanique","Contrôle préconditionnement / pompe à chaleur","MAJ BMS, essai d'autonomie instrumenté"],
   refr:["Mise sous pression circuit LDR (recherche fuite)","Contrôle thermostat (montée en température)","Test débit pompe à eau / pompe électrique","Commande ventilateur et résistance","Contrôle échangeur et purge air","Remplacement composant, purge complète","Essai en charge avec suivi température"],
   adas:["Nettoyage pare-brise, radars et caméras","Contrôle supports et alignement","Calibration statique / dynamique constructeur","MAJ module ADAS","Essai routier ACC / AEB instrumenté"],
   cam:["Contrôle alimentation et faisceau caméra","Test image au diag et sur écran","Nettoyage optique","Calibration / remplacement caméra","MAJ module vision"],
   ota:["Contrôle charge 12 V avant tentative OTA","MAJ modules en concession (filaire)","Vérification espace mémoire / connectivité","Essai OTA et contrôle versions"],
   ecran:["Lecture usure mémoire et logs","Test tactile et connectivité","MAJ / restauration logiciel","Remplacement calculateur multimédia si usure","Contrôle fonctions caméra et Bluetooth"],
   ecl:["Test modules éclairage au diag","Contrôle alimentation et masses","MAJ module matriciel","Remplacement optique / module"],
   carb:["Recherche infiltration (eau, joints, évacuations)","Contrôle condensation optiques et connecteurs","Reprise étanchéité / débouchage évacuations","Séchage et protection anticorrosion"]
  };
  var p=base[o]||["Diagnostic à la valise","Contrôle visuel et mesures","Remplacement composant","Essai et relecture défauts"];
  if(f==="Électrique"&&["bhv","charge","auto","refr"].indexOf(o)>=0)
    return ["Habilitation HT : consignation véhicule, EPI, vérification absence de tension"].concat(p);
  return p;
}
function partsFor(o){
  var m={dist:"Kit distribution, tendeur, galets",inj:"Injecteurs, pompe HP, filtre",allu:"Bougies, bobines",
   turbo:"Turbo, actuateur, durites",depol:"Vanne EGR, FAP, injecteur urée, capteur NOx",
   bva:"Mécatronique, huile boîte, filtre",frein:"Disques, plaquettes, DOT 4",abs:"Capteur roue, bloc ABS",
   airbag:"Inflateur, connectique SRS",ceint:"Prétensionneur, ancrage",siege:"Nappe occupancy",
   train:"Ressorts, amortisseurs, coupelles",dir:"Crémaillère, biellettes",ouvr:"Poignée, actionneur",
   cle:"Clé, module antidémarrage",b12:"Batterie 12 V AGM/EFB",b48:"Batterie 48 V, DC-DC, ISG",
   bhv:"Modules pack HV, contacteurs",charge:"Chargeur embarqué, verrou, câble",auto:"Modules pack, BMS",
   refr:"Thermostat, pompe, LDR",adas:"Calibration, support radar",cam:"Caméra, faisceau",
   ota:"MAJ logicielle",ecran:"Calculateur multimédia, écran",ecl:"Optique, module",carb:"Joints, évacuations",
   vibr:"Supports, cardans",meca:"Joints, pièces moteur"};
  return m[o]||"Pièces selon diagnostic";
}

function resolveSeed(s){
  var bid=s.b?slug(s.b):null;
  var pool=ENGINES.filter(function(e){
    if(bid&&e.brand!==bid)return false;
    if(s.m&&norm(e.modelName).indexOf(norm(s.m))<0)return false;
    if(s.e&&engHay(e).indexOf(norm(s.e))<0)return false;
    return true;
  });
  var scope=s.e?"engine":(s.m?"model":(s.b?"brand":"rule"));
  var unresolved=!!s.e&&!pool.length;
  if(scope!=="rule"&&!pool.length)scope=s.m?"model":(s.b?"brand":"rule");
  return {scope:scope,unresolved:unresolved,brands:bid?[bid]:[],
    targets:scope==="model"?uniq(pool.map(function(e){return e.model;})):[],
    famIds:scope==="engine"?uniq(pool.map(familyId)):[],
    engKeys:scope==="engine"?uniq(pool.map(function(e){return e.key;})):[],
    codes:scope==="engine"?uniq(pool.map(function(e){return norm(e.code);})):[],
    hpRange:scope==="engine"?bounds(pool.map(function(e){return e.hp;})):null,
    prod:pool.length?[Math.min.apply(null,pool.map(function(e){return e.y0;})),Math.max.apply(null,pool.map(function(e){return e.y1;}))]:null,
    fuels:uniq(pool.map(function(e){return e.fuel;})),resolved:pool.length};
}
function seedCards(){
  var out=[];
  SEED.forEach(function(s,i){
    var r=resolveSeed(s);
    var c={id:"SEED-"+String(i).padStart(4,"0"),origin:"seed",scope:r.scope,unresolved:r.unresolved,
      brands:r.brands,targets:r.targets,famIds:r.famIds,engKeys:r.engKeys,codes:r.codes,
      hpRange:r.hpRange,prod:r.prod,fuels:r.fuels,engPat:s.e?norm(s.e):"",
      kind:s.k,sev:s.s,y0:s.y0,y1:s.y1,title:s.t,sym:s.sy,dtc:s.d||[],src:s.src,
      organs:s.o||[],proto:s.p||[],parts:s.parts||"",cost:s.cost||0,hours:s.h||0,
      vehicle:r.resolved?(s.b||"")+(s.m?" "+s.m:"")+(s.e?" · "+s.e:""):"Toutes marques"};
    if(T)T.sanitize(c);
    out.push(c);
  });
  var FUELS=["Essence","Diesel","Hybride","Électrique"];
  Object.keys(MODES).forEach(function(o){
    MODES[o].forEach(function(md,j){
      var mi=modeInfo(md);
      var owners=mi&&Array.isArray(mi.owners)?mi.owners:null;
      var ownerFuels=mi&&Array.isArray(mi.fuels)&&mi.fuels.length?mi.fuels:null;
      if(owners&&!owners.length)return;
      FUELS.forEach(function(f){
        if(!applies(o,f,md))return;
        if(ownerFuels&&ownerFuels.indexOf(f)<0)return;
        out.push({id:"RULE-"+o+"-"+j+"-"+slug(f),origin:"rule",scope:"rule",unresolved:false,
          brands:owners?owners.slice():[],targets:[],famIds:[],engKeys:[],codes:[],hpRange:null,prod:null,
          fuels:ownerFuels?ownerFuels.slice():[f],fuel:f,engPat:"",
          kind:/rupture|incendie|Takata/i.test(md[0])?"rappel":(/TSB|révis/i.test(md[0])?"tsb":"panne"),
          sev:md[3]>=4?"critique":md[3]===3?"eleve":"moyen",y0:CONFIG.Y0,y1:CONFIG.Y1,
          title:md[0]+" — "+f,sym:md[1],dtc:md[2]||[],src:owners?"Protocole atelier · technologie propriétaire":"Protocole atelier transversal",
          organs:[o],proto:protocol(o,f),parts:partsFor(o),cost:md[4]||0,hours:md[5]||0,vehicle:"",
          owners:owners,ownerFuels:ownerFuels,tech:mi?mi.keys:[],techNotes:mi?mi.notes:[]});
      });
    });
  });
  return out;
}
function generate(count,startIndex){
  var out=[],n=ENGINES.length,organKeys=Object.keys(MODES);
  if(!n)return out;
  for(var i=0;i<count;i++){
    var idx=startIndex+i,r=rng(idx*2654435761+7),eng=ENGINES[idx%n],fuel=eng.fuel;
    var pool=organKeys.filter(function(o){return MODES[o].some(function(m){return applies(o,fuel,m)&&modeOK(m,eng);});});
    if(!pool.length)continue;
    var organ=pool[Math.floor(r()*pool.length)];
    var modes=MODES[organ].filter(function(m){return applies(organ,fuel,m)&&modeOK(m,eng);});
    var md=modes[Math.floor(r()*modes.length)];
    var mi=modeInfo(md);
    var y0=Math.max(eng.y0,CONFIG.Y0),y1=Math.min(eng.y1,CONFIG.Y1);
    if(y1<y0)y1=y0;
    var kr=r(),kind=kr<.14?"rappel":kr<.34?"campagne":kr<.56?"tsb":"panne";
    var srcMap={rappel:["Rappel Conso","Safety Gate","NHTSA","KBA","DVSA"],
      campagne:["Campagne constructeur","Campagne "+eng.brandName,"Bulletin technique constructeur"],
      tsb:["TSB "+eng.brandName,"Bulletin technique atelier","Note technique "+eng.code],
      panne:["Retour terrain atelier","Base pannes connues","Expertise "+eng.brandName]};
    var src=srcMap[kind][Math.floor(r()*srcMap[kind].length)];
    var v=Math.floor(r()*4);
    if(v===2&&!codeVariantOK(md,eng))v=0;
    var suffix=[""," — lot "+(1+Math.floor(idx/n))," — série "+eng.code," — "+(y0+Math.floor(r()*(y1-y0+1)))][v];
    out.push({id:"GEN-"+String(idx).padStart(7,"0"),origin:"gen",idx:idx,scope:"engine",unresolved:false,
      brands:[eng.brand],targets:[eng.model],famIds:[familyId(eng)],engKeys:[eng.key],
      codes:[norm(eng.code)],hpRange:[eng.hp,eng.hp],prod:[eng.y0,eng.y1],fuels:[fuel],fuel:fuel,
      engPat:norm(eng.label),famKey:familyId(eng),engKey:eng.key,
      owners:[eng.brand],ownerFuels:mi&&Array.isArray(mi.fuels)&&mi.fuels.length?mi.fuels:null,
      tech:mi?mi.keys:[],techNotes:mi?mi.notes:[],
      kind:kind,sev:md[3]>=4?"critique":md[3]===3?"eleve":md[3]===2?"moyen":"info",y0:y0,y1:y1,
      title:md[0]+suffix,sym:md[1],dtc:md[2]||[],src:src,organs:[organ],proto:protocol(organ,fuel),
      parts:partsFor(organ),cost:Math.round((md[4]||0)*(0.85+r()*0.4)),hours:Math.round((md[5]||0)*(0.85+r()*0.4)),
      vehicle:eng.brandName+" "+eng.modelName+" · "+eng.label+" "+eng.hp+" ch · "+eng.code});
  }
  return out;
}
function buildIndex(){
  var byBrand={},byModel={},byFamId={},byKey={},byOrgan={},byDtc={},byKind={};
  function push(map,k,c){if(!k)return;(map[k]=map[k]||[]).push(c);}
  for(var i=0;i<CARDS.length;i++){
    var c=CARDS[i],j;
    for(j=0;j<(c.brands||[]).length;j++)push(byBrand,c.brands[j],c);
    for(j=0;j<(c.targets||[]).length;j++)push(byModel,c.targets[j],c);
    for(j=0;j<(c.famIds||[]).length;j++)push(byFamId,c.famIds[j],c);
    for(j=0;j<(c.engKeys||[]).length;j++)push(byKey,c.engKeys[j],c);
    for(j=0;j<(c.organs||[]).length;j++)push(byOrgan,c.organs[j],c);
    for(j=0;j<(c.dtc||[]).length;j++)push(byDtc,c.dtc[j],c);
    push(byKind,c.kind,c);
  }
  IDX={byBrand:byBrand,byModel:byModel,byFamId:byFamId,byKey:byKey,byOrgan:byOrgan,byDtc:byDtc,byKind:byKind};
  return IDX;
}
function ensureIndex(){if(!IDX){if(!CARDS.length)CARDS=seedCards();buildIndex();}return IDX;}
function reindex(){buildIndex();refreshStats();return STATS;}
function refreshStats(){
  var s=0,r=0,g=0,cu=0,fx=0,bl=0;
  for(var i=0;i<CARDS.length;i++){
    var c=CARDS[i];
    if(c.origin==="seed")s++;else if(c.origin==="rule")r++;else if(c.origin==="gen")g++;else cu++;
    if(c.fixNote)fx++;if(c.blocked)bl++;
  }
  STATS.total=CARDS.length;STATS.seed=s;STATS.rule=r;STATS.gen=g;STATS.custom=cu;STATS.fixed=fx;STATS.blocked=bl;
  STATS.batches=(Store.read(CONFIG.K.meta,{batches:0}).batches)||0;
  STATS.dtc=Object.keys(DTC).length;STATS.brands=BRANDS.length;STATS.models=MODELS.length;STATS.engines=ENGINES.length;
  return STATS;
}
function persistFixes(list){
  if(!list||!list.length)return Promise.resolve(0);
  return IDB.bulk("cards",list,2000).catch(function(){return 0;});
}
function load(){
  CARDS=seedCards();
  return IDB.all("cards").then(function(stored){
    var repMap={},kept=[];
    if(stored&&stored.length){
      for(var i=0;i<stored.length;i++){
        var c=stored[i];
        if(!c)continue;
        if(T){var res=T.sanitize(c);if(res.changed&&T.autoSanitize())repMap[c.id]=c;}
        kept.push(c);
      }
      CARDS=CARDS.concat(kept);
    }
    var custom=Store.read(CONFIG.K.custom,[]);
    if(custom&&custom.length){
      if(T)custom.forEach(function(c){T.sanitize(c);});
      CARDS=CARDS.concat(custom);
    }
    buildIndex();refreshStats();
    var repaired=Object.keys(repMap).map(function(k){return repMap[k];});
    if(repaired.length)setTimeout(function(){persistFixes(repaired);},400);
    return STATS;
  }).catch(function(){buildIndex();refreshStats();return STATS;});
}
function batch(count,onProgress){
  count=count||CONFIG.BATCH;
  var meta=Store.read(CONFIG.K.meta,{batches:0,next:0}),start=meta.next||0,chunk=2000,made=0;
  function step(){
    if(made>=count){
      meta.batches=(meta.batches||0)+1;meta.next=start+count;meta.last=Date.now();
      Store.write(CONFIG.K.meta,meta);buildIndex();refreshStats();
      Store.audit("BATCH","+"+made+" fiches (lot "+meta.batches+")");
      return Promise.resolve({made:made,total:CARDS.length,batches:meta.batches});
    }
    var n=Math.min(chunk,count-made),cards=generate(n,start+made);
    return IDB.bulk("cards",cards,1000).catch(function(){
      Store.write(CONFIG.K.custom,Store.read(CONFIG.K.custom,[]).concat(cards).slice(-3000));
    }).then(function(){
      CARDS=CARDS.concat(cards);made+=cards.length;
      if(onProgress)onProgress(made,count);
      return new Promise(function(r){setTimeout(r,0);}).then(step);
    });
  }
  return step();
}
function purgeBlocked(onProgress){
  var removed=CARDS.filter(function(c){return c.blocked;});
  if(!removed.length)return Promise.resolve({removed:[],total:CARDS.length});
  var keep=CARDS.filter(function(c){return !c.blocked;});
  return IDB.clear("cards").catch(function(){}).then(function(){
    return IDB.bulk("cards",keep,2000);
  }).then(function(){
    CARDS=keep;buildIndex();refreshStats();
    if(onProgress)onProgress(removed.length,removed.length);
    Store.audit("PURGE_ATTRIBUTION","-"+removed.length+" fiches non attribuables");
    return {removed:removed,total:CARDS.length};
  });
}
function restore(list){
  if(!list||!list.length)return Promise.resolve(0);
  return IDB.bulk("cards",list,2000).catch(function(){}).then(function(){
    CARDS=CARDS.concat(list);buildIndex();refreshStats();return list.length;
  });
}
function match(c,e,ctx){
  if(c.unresolved)return null;
  if(c.blocked&&T&&T.hideBlocked())return null;
  if(T&&!T.allows(c,e))return null;
  if(!organOK(c.organs,{fuel:e.fuel,nt:ntext(c)}))return null;
  var y=ctx.year?+ctx.year:0,hp=ctx.hp?+ctx.hp:(e.hp||0),fam=familyId(e);
  if(y){if(c.y0>y||c.y1<y)return null;if(e.y0>y||e.y1<y)return null;}
  else if(c.y1<e.y0||c.y0>e.y1)return null;
  if(c.hpRange&&hp&&(hp<c.hpRange[0]||hp>c.hpRange[1]))return null;
  var tier=0,why=[];
  if(c.scope==="rule"){
    if(c.fuel&&c.fuel!==e.fuel&&!(c.fuel==="Hybride"&&e.hev))return null;
    if((c.brands||[]).length){tier=45;why.push("Technologie propriétaire · marque "+e.brandName);}
    else {tier=30;why.push("Technologie "+e.fuel+" · protocole transversal");}
  }else{
    if((c.brands||[]).length&&c.brands.indexOf(e.brand)<0)return null;
    if(c.scope==="engine"&&(c.fuels||[]).length&&c.fuels.indexOf(e.fuel)<0&&!(e.hev&&c.fuels.indexOf("Hybride")>=0))return null;
    if((c.engKeys||[]).length&&c.engKeys.indexOf(e.key)>=0){tier=100;why.push("Motorisation exacte "+e.label+" "+e.hp+" ch ("+e.code+")");}
    else if((c.famIds||[]).length&&c.famIds.indexOf(fam)>=0){tier=85;why.push("Famille moteur "+e.label+" · "+(e.ev?e.disp+" kWh":e.disp+" cm³"));}
    else if((c.codes||[]).length&&c.codes.indexOf(norm(e.code))>=0){tier=80;why.push("Code moteur "+e.code);}
    else if((c.famIds||[]).length||(c.engKeys||[]).length||(c.codes||[]).length)return null;
    else if((c.targets||[]).length){if(c.targets.indexOf(e.model)<0)return null;tier=60;why.push("Modèle "+e.modelName);}
    else {tier=45;why.push("Marque "+e.brandName);}
  }
  if((c.brands||[]).length&&tier>45)why.unshift("Marque "+e.brandName);
  if((c.targets||[]).length&&tier>60)why.push("Modèle "+e.modelName);
  why.push(y?("Millésime "+y+" dans la plage "+c.y0+"–"+c.y1):("Production moteur "+e.y0+"–"+e.y1+" ∩ fiche "+c.y0+"–"+c.y1));
  why.push(c.hpRange?("Puissance "+hp+" ch dans la plage "+c.hpRange[0]+"–"+c.hpRange[1]+" ch"):("Puissance "+hp+" ch · fiche non restreinte en puissance"));
  why.push("Énergie "+e.fuel+" · organes compatibles");
  if(c.techNotes&&c.techNotes.length)why.push("Technologie vérifiée : "+c.techNotes.join(" · ")+" → attribution "+e.brandName+" autorisée");
  if(c.prod)why.push("Fenêtre de production documentée "+c.prod[0]+"–"+c.prod[1]);
  var score=tier+(y?8:0)+(c.hpRange?8:0)+(c.sev==="critique"?3:0)+(c.origin==="seed"?2:0);
  return {score:score,tier:tier,label:TIERS[tier]||"Corrélée",reasons:why,year:y||null,hp:hp||null,
    engine:{brand:e.brandName,model:e.modelName,label:e.label,hp:e.hp,kw:e.kw,code:e.code,fuel:e.fuel,disp:e.disp,dist:e.dist,tech:e.tech,y0:e.y0,y1:e.y1},family:fam};
}
function browseMatch(c,ctx){
  if(c.blocked&&T&&T.hideBlocked())return null;
  var y=ctx.year?+ctx.year:0,hp=ctx.hp?+ctx.hp:0;
  if(y&&(c.y0>y||c.y1<y))return null;
  if(c.hpRange&&hp&&(hp<c.hpRange[0]||hp>c.hpRange[1]))return null;
  if(ctx.fuel){
    if(!organOK(c.organs,{fuel:ctx.fuel,nt:ntext(c)}))return null;
    if(Array.isArray(c.ownerFuels)&&c.ownerFuels.length&&c.ownerFuels.indexOf(ctx.fuel)<0)return null;
  }
  var tier=c.scope==="rule"?30:45,why=[c.scope==="rule"?"Protocole transversal":"Fiche applicable au périmètre courant"];
  if(c.techNotes&&c.techNotes.length)why.push("Détenteurs : "+c.techNotes.join(" · "));
  if(y)why.push("Millésime "+y+" dans "+c.y0+"–"+c.y1);
  if(hp)why.push(c.hpRange?("Puissance "+hp+" ch dans "+c.hpRange[0]+"–"+c.hpRange[1]+" ch"):("Puissance "+hp+" ch · fiche non restreinte"));
  if(ctx.fuel)why.push("Énergie "+ctx.fuel+" · organes compatibles");
  return {score:tier+(y?8:0)+(c.hpRange?8:0)+(c.sev==="critique"?3:0),tier:tier,label:TIERS[tier],
    reasons:why,year:y||null,hp:hp||null,engine:null,family:""};
}
function correlate(engines,ctx){
  ctx=ctx||{};
  var ix=ensureIndex(),list=Array.isArray(engines)?engines:(engines?[engines]:[]);
  if(!list.length){
    if(!ctx.year&&!ctx.hp&&!ctx.fuel){
      var hide=T&&T.hideBlocked(),all=[];
      for(var i=0;i<CARDS.length;i++){
        var c=CARDS[i];
        if(c.blocked&&hide)continue;
        c._m=c.scope==="rule"?BROWSE_RULE:BROWSE_ALL;
        all.push(c);
      }
      return all;
    }
    var out=[];
    for(var j=0;j<CARDS.length;j++){var cc=CARDS[j],m=browseMatch(cc,ctx);if(m){cc._m=m;out.push(cc);}}
    return out;
  }
  var best={},rules=CARDS.filter(function(c){return c.scope==="rule";});
  function keep(c,m){var cur=best[c.id];if(!cur||m.score>cur.m.score||(m.score===cur.m.score&&m.tier>cur.m.tier))best[c.id]={c:c,m:m};}
  list.forEach(function(e){
    var fam=familyId(e);
    var cand=[].concat(ix.byBrand[e.brand]||[],ix.byModel[e.model]||[],ix.byFamId[fam]||[],ix.byKey[e.key]||[],rules);
    for(var i=0;i<cand.length;i++){
      var c=cand[i];
      if(best[c.id]&&best[c.id].m.tier===100)continue;
      var m=match(c,e,ctx);if(m)keep(c,m);
    }
  });
  return Object.keys(best).map(function(id){var r=best[id];r.c._m=r.m;return r.c;});
}
function haystack(c){
  if(c._hay!=null)return c._hay;
  var years=[];for(var y=Math.max(c.y0,CONFIG.Y0);y<=Math.min(c.y1,CONFIG.Y1);y++)years.push(y);
  var hp=c.hpRange?[c.hpRange[0]+"ch",c.hpRange[1]+"ch"]:"";
  c._hay=norm([c.title,c.sym,c.src,c.vehicle||"",(c.dtc||[]).join(" "),
    (c.organs||[]).map(function(o){return ORGMAP[o]?ORGMAP[o].n+" "+o:"";}).join(" "),
    (c.proto||[]).join(" "),c.parts||"",CONFIG.KIND[c.kind]||"",CONFIG.SEV[c.sev]?CONFIG.SEV[c.sev].n:"",
    (c.codes||[]).join(" "),(c.fuels||[]).join(" "),c.fuel||"",c.engPat||"",(c.techNotes||[]).join(" "),
    (c.owners||[]).join(" "),years.join(" "),hp].join(" "));
  return c._hay;
}
function search(cards,q){
  var nq=norm(q);if(!nq||nq.length<2)return cards;
  var toks=nq.split(/\s+/).filter(Boolean);
  var codes=toks.filter(function(t){return /^[pbcu][0-9]{4}$/.test(t);});
  var years=toks.filter(function(t){return /^(19|20)[0-9]{2}$/.test(t);}).map(Number);
  var powers=toks.filter(function(t){return /^[0-9]{2,4}ch$/.test(t);}).map(function(t){return parseInt(t,10);});
  var rest=toks.filter(function(t){return codes.indexOf(t)<0&&years.indexOf(+t)<0&&!/^[0-9]{2,4}ch$/.test(t);});
  return cards.filter(function(c){
    if(codes.length&&!codes.every(function(d){return (c.dtc||[]).some(function(x){return norm(x)===d;});}))return false;
    if(years.length&&!years.every(function(y){return c.y0<=y&&c.y1>=y;}))return false;
    if(powers.length&&!powers.every(function(p){return !c.hpRange||(p>=c.hpRange[0]&&p<=c.hpRange[1]);}))return false;
    if(!rest.length)return true;
    var hay=haystack(c);
    return rest.every(function(t){return hay.indexOf(t)>=0;});
  });
}
function sortCards(cards,mode){
  var s=CONFIG.SEV,n=cards.length;
  if(n<2)return cards.slice();
  var dec=new Array(n),i;
  for(i=0;i<n;i++){
    var c=cards[i];
    dec[i]={c:c,sc:c._m?c._m.score:0,sv:s[c.sev]?s[c.sev].r:9,y:c.y1,t:norm(c.title),sr:norm(c.src),co:c.cost||0};
  }
  if(mode==="pert")dec.sort(function(a,b){return b.sc-a.sc||a.sv-b.sv||b.y-a.y;});
  else if(mode==="sev")dec.sort(function(a,b){return a.sv-b.sv||b.sc-a.sc||b.y-a.y;});
  else if(mode==="year")dec.sort(function(a,b){return b.y-a.y||a.sv-b.sv;});
  else if(mode==="alpha")dec.sort(function(a,b){return a.t<b.t?-1:a.t>b.t?1:0;});
  else if(mode==="src")dec.sort(function(a,b){return a.sr<b.sr?-1:a.sr>b.sr?1:0;});
  else if(mode==="cost")dec.sort(function(a,b){return b.co-a.co;});
  var out=new Array(n);
  for(i=0;i<n;i++)out[i]=dec[i].c;
  return out;
}
function facets(cards){
  var f={tier:{},kind:{},sev:{},organ:{},fuel:{},tech:{},exact:0,family:0,model:0,brand:0,rule:0};
  for(var i=0;i<cards.length;i++){
    var c=cards[i],t=c._m?c._m.tier:(c.scope==="rule"?30:45),j;
    f.tier[t]=(f.tier[t]||0)+1;
    if(t>=80)f.exact++;else if(t>=60)f.model++;else if(t>=45)f.brand++;else f.rule++;
    if(t===85)f.family++;
    f.kind[c.kind]=(f.kind[c.kind]||0)+1;
    f.sev[c.sev]=(f.sev[c.sev]||0)+1;
    for(j=0;j<(c.organs||[]).length;j++)f.organ[c.organs[j]]=(f.organ[c.organs[j]]||0)+1;
    for(j=0;j<(c.tech||[]).length;j++)f.tech[c.tech[j]]=(f.tech[c.tech[j]]||0)+1;
    var fu=c.fuels&&c.fuels.length?c.fuels:(c.fuel?[c.fuel]:[]);
    for(j=0;j<fu.length;j++)f.fuel[fu[j]]=(f.fuel[fu[j]]||0)+1;
  }
  return f;
}
function plan(eng,use){
  use=use||{km:15000,sev:"normale",clim:"tempere"};
  var ev=eng.ev,hev=eng.hev,die=eng.fuel==="Diesel";
  var wet=/humide/i.test(eng.dist),chain=/chaîne|chaine/i.test(eng.dist);
  var scr=/CR|SCR/i.test(eng.feed)||die,gpf=/DI/.test(eng.feed)&&!die;
  var factor=use.sev==="severe"?0.6:use.sev==="mixte"?0.8:1;
  var base=ev?[20000,40000,60000,80000,100000,120000,140000,160000,180000,200000]
             :[15000,30000,45000,60000,75000,90000,105000,120000,135000,150000,165000,180000,200000];
  var steps=base.map(function(k){return Math.max(5000,Math.round(k*factor/5000)*5000);});
  var revs=REVISE.filter(function(r){
    if(T&&!T.modeAllowed(r[0]+" "+r[5],eng))return false;
    var t=norm(r[0]);
    return norm(eng.label+" "+eng.code+" "+eng.feed+" "+eng.dist).split(/\s+/).some(function(w){return w.length>3&&t.indexOf(w)>=0;})
      ||(wet&&/humide/i.test(r[0]))||(chain&&/chaîne/i.test(r[0]))||(die&&/diesel|ecoblue|dv5|tdi|dci/i.test(r[0]));
  });
  var uniqKm=[];steps.concat(revs.map(function(r){return Math.round(r[2]*factor/5000)*5000;})).forEach(function(k){if(k<=200000&&uniqKm.indexOf(k)<0)uniqKm.push(k);});
  uniqKm.sort(function(a,b){return a-b;});
  var schedule=[];
  uniqKm.forEach(function(km){
    var ops=[];
    function add(k,crit,rev){var o=OPS[k];if(o)ops.push({code:k,name:o[0],cost:o[1],min:o[2],crit:!!crit,rev:!!rev});}
    revs.filter(function(r){return Math.round(r[2]*factor/5000)*5000===km;}).forEach(function(r){
      ops.push({code:"rev",name:r[0]+" — intervalle révisé "+r[2].toLocaleString("fr-FR")+" km (au lieu de "+r[1].toLocaleString("fr-FR")+")",cost:0,min:0,crit:true,rev:true,note:r[5]+" · "+r[6]});
    });
    if(ev){
      if(km%20000===0)add("cab");
      if(km%30000===0){add("hv");add("brakecal");}
      if(km%40000===0)add("brake");
      if(km%60000===0){add("reducer");add("obc");add("susp");}
      if(km>=80000&&km%40000===0)add("iso",true);
      if(km>=100000&&km%50000===0)add("packcool",true);
      if(km%60000===0)add("align");
      if(km%40000===0)add("padsF");
      if(km%80000===0)add("padsR");
      if(km>=120000&&km%60000===0)add("discF");
      if(km%50000===0)add("tires");
      if(km%60000===0)add("batt");
      if(use.clim==="froid"&&km%40000===0)add("ptc");
      if(use.clim==="chaud"&&km%40000===0)add("packcool",true);
    }else{
      var oilStep=hev?15000:(wet||/TCe|PureTech|EcoBoost/i.test(eng.label))?15000:die?20000:15000;
      if(km%oilStep===0||km===uniqKm[0]){add("oil");add("oilf");}
      if(km%30000===0)add("cab");
      if(km%60000===0)add("air");
      if(die&&km%60000===0)add("fuel",true);
      if(!die&&km%60000===0)add("spark");
      if(die&&km%120000===0)add("glow");
      if(km%60000===0)add("brake",true);
      if(scr&&km%30000===0){add("adblue");add("scr",true);}
      if(die&&km%30000===0)add("dpf",true);
      if(gpf&&km%60000===0)add("gpf");
      if(km%60000===0)add("egr");
      if(wet&&km%30000===0)ops.push({code:"wetctl",name:"Contrôle largeur courroie immergée au gabarit + débris carter",cost:120,min:60,crit:true,rev:true});
      if(chain&&km>=120000&&km%30000===0)add("chain",true);
      if(wet&&km>=100000)add("wetbelt",true);
      if(!wet&&!chain&&km>=120000)add("belt",true);
      if(chain&&km>=160000)ops.push({code:"chainkit",name:"Kit chaîne + tendeur + guides (préventif)",cost:900,min:480,crit:true,rev:true});
      if(hev&&km%30000===0)add("hv");
      if(km%60000===0)add("gbox");
      if(km>=150000&&km%60000===0)add("clutch");
      if(km%120000===0)add("cool");
      if(km%40000===0)add("padsF");
      if(km%80000===0)add("padsR");
      if(km>=120000&&km%60000===0)add("discF");
      if(km%50000===0)add("tires");
      if(km%60000===0)add("align");
      if(km%60000===0)add("susp");
      if(km%60000===0)add("batt");
      if(km>=120000&&km%60000===0){add("turbo");add("inj");}
      if(km>=180000)add("comp",true);
      if(use.sev==="severe"&&km%20000===0)ops.push({code:"severe",name:"Usage sévère : analyse huile, nettoyage EGR, contrôle turbo",cost:220,min:120,crit:false});
    }
    var seen={},u=[];
    ops.forEach(function(o){var k=o.code+o.name;if(!seen[k]){seen[k]=1;u.push(o);}});
    if(u.length)schedule.push({km:km,ops:u,cost:u.reduce(function(s,o){return s+o.cost;},0),min:u.reduce(function(s,o){return s+o.min;},0),crit:u.some(function(o){return o.crit;})});
  });
  var total=schedule.reduce(function(s,x){return s+x.cost;},0),mins=schedule.reduce(function(s,x){return s+x.min;},0);
  return {engine:eng,use:use,schedule:schedule,revs:revs,total:total,mins:mins,
    perYear:Math.round(total/Math.max(1,200000/Math.max(1000,use.km))),per1000:Math.round(total/200)};
}
function dtcInfo(code){
  var ix=ensureIndex(),c=String(code||"").toUpperCase().trim(),d=DTC[c];
  return {code:c,known:!!d,label:d?d[0]:null,causes:d?d[1]:null,check:d?d[2]:null,related:(ix.byDtc&&ix.byDtc[c])?ix.byDtc[c]:[]};
}
function ingest(items,origin){
  var added=0,merged=0,ids={};
  CARDS.forEach(function(c){ids[c.id]=1;});
  (items||[]).forEach(function(it){
    if(!it||typeof it!=="object")return;
    var id=it.id||("IMP-"+slug(it.title||"fiche")+"-"+Math.random().toString(36).slice(2,7));
    if(ids[id]){merged++;return;}
    ids[id]=1;
    var c={origin:origin||"import",scope:it.scope||"brand",unresolved:false,
      brands:it.brands||[],targets:it.targets||[],famIds:it.famIds||[],engKeys:it.engKeys||[],codes:it.codes||[],
      hpRange:it.hpRange||null,prod:it.prod||null,fuels:it.fuels||[],engPat:it.engPat||"",
      kind:CONFIG.KIND[it.kind]?it.kind:"panne",sev:CONFIG.SEV[it.sev]?it.sev:"moyen",
      y0:it.y0||CONFIG.Y0,y1:it.y1||CONFIG.Y1,title:it.title||"Fiche importée",sym:it.sym||"",
      dtc:it.dtc||[],src:it.src||"Import",organs:it.organs||[],proto:it.proto||[],
      parts:it.parts||"",cost:it.cost||0,hours:it.hours||0,vehicle:it.vehicle||""};
    for(var k in it)if(it.hasOwnProperty(k))c[k]=it[k];
    c.id=id;
    if(!CONFIG.KIND[c.kind])c.kind="panne";
    if(!CONFIG.SEV[c.sev])c.sev="moyen";
    if(!c.engKeys.length&&!c.famIds.length&&(c.engPat||c.targets.length)){
      var pool=ENGINES.filter(function(e){
        if(c.brands.length&&c.brands.indexOf(e.brand)<0)return false;
        if(c.targets.length&&c.targets.indexOf(e.model)<0)return false;
        if(c.engPat&&engHay(e).indexOf(c.engPat)<0)return false;
        return true;
      });
      if(pool.length){
        c.engKeys=uniq(pool.map(function(e){return e.key;}));
        c.famIds=uniq(pool.map(familyId));
        c.codes=uniq(pool.map(function(e){return norm(e.code);}));
        c.hpRange=bounds(pool.map(function(e){return e.hp;}));
        c.prod=[Math.min.apply(null,pool.map(function(e){return e.y0;})),Math.max.apply(null,pool.map(function(e){return e.y1;}))];
        c.fuels=uniq(pool.map(function(e){return e.fuel;}));
        c.scope="engine";
      }else if(c.engPat){c.unresolved=true;}
    }
    if(!Array.isArray(c.proto)||!c.proto.length)c.proto=protocol((c.organs&&c.organs[0])||"meca",c.fuel||(c.fuels&&c.fuels[0])||"Essence");
    if(!c.parts)c.parts=partsFor((c.organs&&c.organs[0])||"meca");
    if(T)T.sanitize(c);
    CARDS.push(c);added++;
  });
  buildIndex();refreshStats();
  return {added:added,merged:merged};
}
function auditAttribution(){
  if(T)return T.audit(CARDS);
  return {total:CARDS.length,cited:0,violations:[],violationCount:0,blocked:[],blockedCount:0,fixed:0,byTech:{},byBrand:{}};
}
function fixAttribution(){
  if(!T)return {fixed:0,snapshot:[]};
  var snap=[],n=0;
  CARDS.forEach(function(c){
    var before={brands:(c.brands||[]).slice(),fuels:(c.fuels||[]).slice(),blocked:!!c.blocked,fixNote:c.fixNote,blockReason:c.blockReason};
    var r=T.sanitize(c);
    if(r.changed){snap.push({id:c.id,before:before});n++;}
  });
  buildIndex();refreshStats();
  if(n)setTimeout(function(){persistFixes(CARDS.filter(function(c){return c.fixNote||c.blocked;}));},300);
  Store.audit("ATTRIBUTION",n+" fiches réattribuées");
  return {fixed:n,snapshot:snap};
}
function reset(){
  return IDB.clear("cards").catch(function(){}).then(function(){
    Store.del(CONFIG.K.meta);Store.del(CONFIG.K.custom);
    CODE_VAR={};MODE_INFO={};
    CARDS=seedCards();buildIndex();refreshStats();return STATS;
  });
}

CARDS=seedCards();buildIndex();refreshStats();

return {DATA:D,load:load,batch:batch,generate:generate,correlate:correlate,search:search,sortCards:sortCards,
  facets:facets,familyId:familyId,TIERS:TIERS,organOK:organOK,fuelFilter:fuelFilter,reindex:reindex,
  auditAttribution:auditAttribution,fixAttribution:fixAttribution,persistFixes:persistFixes,
  purgeBlocked:purgeBlocked,restore:restore,
  plan:plan,dtcInfo:dtcInfo,ingest:ingest,reset:reset,
  stats:function(){return STATS;},cards:function(){return CARDS;},index:function(){return ensureIndex();},
  protocol:protocol,partsFor:partsFor,seedCards:seedCards,refreshStats:refreshStats};
})();
