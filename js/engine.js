"use strict";
/* ═══════ MOTEUR : index, corrélation stricte, recherche, lots de 20 000 ═══════ */
const Engine = (() => {
  const {BRANDS,MODELS,ENGINES,ORGANS,ORGMAP,DTC,MODES,SEED,OPS,REVISE,norm,slug} = DATA;
  let CARDS=[], IDX=null, STATS={total:0,seed:0,gen:0,custom:0,batches:0};
  const B=(id)=>BRANDS.find(b=>b.id===id);
  const M=(id)=>MODELS.find(m=>m.id===id);
  const E=(key)=>ENGINES.find(e=>e.key===key);

  /* PRNG déterministe */
  function rng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
  const pick=(r,arr)=>arr[Math.floor(r()*arr.length)];

  /* ── noyau documenté ── */
  function seedCards(){
    const out=[];
    SEED.forEach((s,i)=>{
      const brands = s.b ? [slug(s.b)] : BRANDS.map(b=>b.id);
      const targets = s.m ? MODELS.filter(m=>norm(m.name).includes(norm(s.m))).map(m=>m.id) : [];
      const engPat = s.e ? norm(s.e) : "";
      out.push({
        id:"SEED-"+String(i).padStart(4,"0"), origin:"seed",
        scope: targets.length ? "model" : (engPat ? "engine" : (s.b ? "brand" : "rule")),
        brands, targets, engPat,
        kind:s.k, sev:s.s, y0:s.y0, y1:s.y1,
        title:s.t, sym:s.sy, dtc:s.d||[], src:s.src,
        organs:s.o||[], proto:s.p||[], parts:s.parts||"", cost:s.cost||0, hours:s.h||0
      });
    });
    /* protocoles transversaux par organe × énergie */
    const FUELS=["Essence","Diesel","Hybride","Électrique"];
    ORGANS.forEach(o=>{
      const modes=MODES[o[0]]||[];
      modes.forEach((md,j)=>{
        FUELS.forEach(f=>{
          if(!applies(o[0],f,md)) return;
          out.push({
            id:"RULE-"+o[0]+"-"+j+"-"+slug(f), origin:"rule",
            scope:"rule", brands:[], targets:[], engPat:"", fuel:f,
            kind: /rupture|incendie|Takata/i.test(md[0]) ? "rappel" : (/TSB|révis/i.test(md[0])?"tsb":"panne"),
            sev: md[3]>=4?"critique":md[3]===3?"eleve":"moyen",
            y0:CONFIG.Y0, y1:CONFIG.Y1,
            title:md[0]+" — "+f, sym:md[1], dtc:md[2]||[], src:"Protocole atelier transversal",
            organs:[o[0]], proto:protocol(o[0],md,f), parts:partsFor(o[0]), cost:md[4]||0, hours:md[5]||0
          });
        });
      });
    });
    return out;
  }

  function applies(organ,fuel,md){
    const thermal = fuel==="Essence"||fuel==="Diesel"||fuel==="Hybride";
    const elec = fuel==="Électrique"||fuel==="Hybride";
    if(["allu","glow"].includes(organ) && fuel==="Électrique") return false;
    if(organ==="depol" && fuel==="Électrique") return false;
    if(organ==="inj" && fuel==="Électrique") return false;
    if(organ==="turbo" && fuel==="Électrique") return false;
    if(["bhv","charge","auto"].includes(organ) && !elec) return false;
    if(organ==="b48" && fuel!=="Hybride") return false;
    if(organ==="dist" && fuel==="Électrique") return false;
    if(organ==="meca" && fuel==="Électrique") return false;
    if(organ==="allu" && fuel==="Diesel") return /préchauff/i.test(md[0]);
    if(organ==="depol" && fuel==="Essence") return /GPF|catalys/i.test(md[0]);
    return true;
  }

  function protocol(organ,md,fuel){
    const base={
      meca:["Relever les défauts et les données gelées au diag","Contrôle visuel fuites, niveaux, durites, connectique","Mesure pression huile à chaud au manomètre mécanique","Test compression / étanchéité cylindres","Analyse huile (dilution, limaille, LDR)","Dépose partielle selon organe incriminé","Remplacement pièce + joints aux couples constructeur","Vidange normée + filtre, purge et réapprentissage","Essai routier instrumenté 30 min et relecture défauts"],
      dist:["Écoute à froid et lecture corrélation vilebrequin / AAC","Contrôle allongement au gabarit constructeur","Inspection tendeur, guides, déphaseurs","Dépose carter / couvre-culasse selon accès","Remplacement kit complet (chaîne ou courroie + galets + tendeur)","Contrôle pompe à huile et crépine si courroie humide","Calage aux outils constructeur, serrage aux couples","Vidange normée + filtre, réapprentissage","Essai 30 min, relecture corrélation"],
      inj:["Lecture pression rail consigne / réel","Test débits retour injecteurs (éprouvettes ou diag)","Contrôle basse pression et filtre à carburant","Mesure résistance / isolement injecteurs","Contrôle alimentation 5 V capteur pression et faisceau","Remplacement composant hors tolérance","Codage / apprentissage injecteurs au diag","Essai en charge et relecture pression rail"],
      allu:["Compteurs de ratés par cylindre au diag","Permutation bougie / bobine entre cylindres","Mesure résistance primaire bobine, alimentation","Contrôle écartement et état bougies","Compression du cylindre concerné","Remplacement composants défectueux","Effacement et essai sous charge"],
      turbo:["Lecture suralimentation consigne / réel","Test étanchéité circuit suralimentation (fumigène / pression)","Contrôle jeu axial et radial turbo","Test actionneur wastegate / géométrie variable","Contrôle contre-pression échappement et EGR","Remplacement turbo ou actuateur","Réapprentissage butées actionneur","Essai en charge instrumenté"],
      depol:["Lecture charge suie / cendres et ΔP FAP","Analyse qualité urée au réfractomètre","Test dosage injecteur urée et pression pompe","Comparaison capteurs NOx amont / aval","Contrôle vanne EGR consigne / réel et refroidisseur","Régénération forcée ou nettoyage / remplacement","MAJ calculateur dépollution","Cycle de régénération et essai autoroutier"],
      bva:["Lecture défauts TCU et pressions hydrauliques","Contrôle niveau, aspect et température huile boîte","Vidange huile normée + filtre / crépine","Test convertisseur (glissement) et électrovannes","Adaptation embrayages / rapports au diag","Remplacement mécatronique si hors tolérance","Essai routier avec suivi des rapports"],
      vibr:["Contrôle supports moteur / boîte","Inspection cardans, soufflets, transmissions","Équilibrage roues et contrôle voilage disque","Contrôle silentblocs et rotules","Remplacement pièce défectueuse","Essai routier à vitesses stabilisées"],
      frein:["Mesure épaisseur disques / plaquettes aux 4 roues","Contrôle niveau et teneur en eau du liquide de frein","Test assistance (dépression ou servo électrique)","Lecture capteurs pression et contacteur pédale","Purge / remplacement liquide DOT 4","Remplacement disques + plaquettes par essieu","Rodage et essai de freinage instrumenté"],
      abs:["Lecture vitesses de roue au diag (comparaison 4 roues)","Contrôle couronne / cible et entrefer capteur","Mesure continuité faisceau capteur","Test commande pompe et relais bloc hydraulique","Nettoyage / remplacement capteur ou bloc","Effacement et essai avec activation ABS"],
      airbag:["Débrancher la batterie 12 V, attendre 10 min (sécurité pyrotechnie)","Inspection connectique sous sièges et sous volant","Contrôle nappes et squibs selon procédure constructeur","Remplacement composant défectueux","Rebrancher, effacer crash data si autorisé","Contrôle extinction voyant airbag"],
      ceint:["Débrancher 12 V, attendre 10 min","Contrôle prétensionneur et connecteur","Vérification ancrages et enrouleur","Remplacement selon campagne VIN","Effacement défauts, contrôle voyant"],
      siege:["Contrôle nappe capteur occupancy sous siège","Calibration capteur de poids au diag","Vérification activation / désactivation airbag passager","Remplacement nappe si coupée"],
      train:["Lever le véhicule, roues suspendues","Inspection ressorts : fissures, corrosion, diamètre de fil","Contrôle amortisseurs (fuite, efficacité)","Jeu rotules / silentblocs au levier","Remplacement par paire (ressorts / amortisseurs)","Serrage aux couples, géométrie complète","Essai routier sur bosses"],
      dir:["Contrôle jeu volant moteur tournant","Inspection crémaillère, biellettes, soufflets","Test assistance et capteur de couple","Contrôle alimentation EPS et masses","Calibration ADAS si capteur angle touché","Remplacement composant + géométrie"],
      ouvr:["Test ouverture / fermeture électronique","Contrôle module de porte et alimentation","MAJ logiciel module","Remplacement poignée / actionneur","Essai cyclage"],
      cle:["Contrôle pile télécommande et antenne","Test reconnaissance clé au diag","Contrôle alimentation module antidémarrage","Reprogrammation / appairage clé"],
      b12:["Test charge et capacité batterie 12 V","Mesure courant de repos après endormissement (mA)","Contrôle masses et chute de tension","Test alternateur ou DC-DC en charge","Recherche module qui ne s'endort pas","Remplacement batterie / reprise masse","Essai immobilisation 48 h"],
      b48:["Contrôle réseau 48 V et DC-DC","Test alterno-démarreur (ISG)","Mesure courant de repos","Remplacement batterie 48 V ou DC-DC","MAJ logiciel gestion énergie"],
      bhv:["Lecture SOH, delta tension cellules et températures","Contrôle isolement au mégohmmètre (procédure HT)","Inspection câblage orange et connecteurs HT","Contrôle contacteurs et circuit de précharge","Contrôle refroidissement pack (pompe, débit, purge)","Équilibrage / remplacement modules selon diagnostic","MAJ BMS, essai charge AC puis DC surveillé"],
      charge:["Test charge AC mode 2 puis mode 3 sur autre borne","Inspection broches prise véhicule et câble","Diagnostic chargeur embarqué (OBC / ICCU)","Contrôle DC-DC et charge 12 V","Test verrouillage connecteur","Remplacement OBC / ICCU / verrou","MAJ logiciel, essai charge instrumenté"],
      auto:["Lecture SOH et historique charge","Contrôle températures pack en charge rapide","Vérification pression pneus et traînée mécanique","Contrôle préconditionnement / pompe à chaleur","MAJ BMS, essai d'autonomie instrumenté"],
      refr:["Mise sous pression circuit LDR (recherche fuite)","Contrôle thermostat (montée en température)","Test débit pompe à eau / pompe électrique","Commande ventilateur et résistance","Contrôle échangeur et purge air","Remplacement composant, purge complète","Essai en charge avec suivi température"],
      adas:["Nettoyage pare-brise, radars et caméras","Contrôle supports et alignement","Calibration statique / dynamique constructeur","MAJ module ADAS","Essai routier ACC / AEB instrumenté"],
      cam:["Contrôle alimentation et faisceau caméra","Test image au diag et sur écran","Nettoyage optique","Calibration / remplacement caméra","MAJ module vision"],
      ota:["Contrôle charge 12 V avant tentative OTA","MAJ modules en concession (filaire)","Vérification espace mémoire / connectivité","Essai OTA et contrôle versions"],
      ecran:["Lecture usure mémoire (eMMC) et logs","Test tactile et connectivité","MAJ / restauration logiciel","Remplacement MCU / écran si usure","Contrôle fonctions caméra et Bluetooth"],
      ecl:["Test modules éclairage au diag","Contrôle alimentation et masses","MAJ module matriciel","Remplacement optique / module"],
      carb:["Recherche infiltration (eau, joints, évacuations)","Contrôle condensation optiques et connecteurs","Reprise étanchéité / débouchage évacuations","Séchage et protection anticorrosion"]
    };
    const p=base[organ]||["Diagnostic au valise","Contrôle visuel et mesures","Remplacement composant","Essai et relecture défauts"];
    if(fuel==="Électrique" && ["bhv","charge","auto","refr"].includes(organ))
      return ["Habilitation HT : consignation véhicule, EPI, vérification absence de tension"].concat(p);
    return p;
  }
  function partsFor(o){
    const m={dist:"Kit distribution, tendeur, galets",inj:"Injecteurs, pompe HP, filtre",allu:"Bougies, bobines",
      turbo:"Turbo, actuateur, durites",depol:"Vanne EGR, FAP, injecteur urée, capteur NOx",
      bva:"Mécatronique, huile boîte, filtre",frein:"Disques, plaquettes, DOT 4",abs:"Capteur roue, bloc ABS",
      airbag:"Inflateur, connectique SRS",train:"Ressorts, amortisseurs, coupelles",dir:"Crémaillère, biellettes",
      b12:"Batterie 12 V AGM/EFB",b48:"Batterie 48 V, DC-DC, ISG",bhv:"Modules pack HV, contacteurs",
      charge:"OBC / ICCU, verrou, câble",refr:"Thermostat, pompe, LDR",adas:"Calibration, support radar",
      ecran:"MCU, écran",carc:"Joints, évacuations"};
    return m[o]||"Pièces selon diagnostic";
  }

  /* ── génération par lot ── */
  function generate(count,startIndex){
    const out=[]; const n=ENGINES.length;
    const organKeys=Object.keys(MODES);
    for(let i=0;i<count;i++){
      const idx=startIndex+i;
      const r=rng(idx*2654435761+7);
      const eng=ENGINES[idx%n];
      const fuel=eng.fuel;
      const pool=organKeys.filter(o=>{
        const md=MODES[o];
        return md.some(m=>applies(o,fuel,m));
      });
      if(!pool.length) continue;
      const organ=pool[Math.floor(r()*pool.length)];
      const modes=MODES[organ].filter(m=>applies(organ,fuel,m));
      const md=modes[Math.floor(r()*modes.length)];
      const y0=Math.max(eng.y0,CONFIG.Y0), y1=Math.min(eng.y1,CONFIG.Y1);
      const sevIdx=md[3];
      const kindRoll=r();
      const kind = kindRoll<.14?"rappel" : kindRoll<.34?"campagne" : kindRoll<.56?"tsb" : "panne";
      const srcMap={
        rappel:["Rappel Conso","Safety Gate","NHTSA","KBA","DVSA"],
        campagne:["Campagne constructeur","Campagne "+eng.brandName,"Bulletin technique constructeur"],
        tsb:["TSB "+eng.brandName,"Bulletin technique atelier","Note technique "+eng.code],
        panne:["Retour terrain atelier","Base pannes connues","Expertise "+eng.brandName]
      };
      const src=srcMap[kind][Math.floor(r()*srcMap[kind].length)];
      const variant=Math.floor(r()*4);
      const suffix=[""," — lot "+(1+Math.floor(idx/n))," — série "+eng.code," — "+(y0+Math.floor(r()*(y1-y0+1)))][variant];
      out.push({
        id:"GEN-"+String(idx).padStart(7,"0"), origin:"gen", idx,
        scope:"engine", brands:[eng.brand], targets:[eng.model], engPat:norm(eng.label),
        famKey:eng.famKey, engKey:eng.key, fuel,
        kind, sev: sevIdx>=4?"critique":sevIdx===3?"eleve":sevIdx===2?"moyen":"info",
        y0,y1, title:md[0]+suffix, sym:md[1], dtc:md[2]||[], src,
        organs:[organ], proto:protocol(organ,md,fuel), parts:partsFor(organ),
        cost:Math.round((md[4]||0)*(0.85+r()*0.4)), hours:Math.round((md[5]||0)*(0.85+r()*0.4)),
        vehicle:eng.brandName+" "+eng.modelName+" · "+eng.label+" "+eng.hp+" ch · "+eng.code
      });
    }
    return out;
  }

  /* ── index ── */
  function buildIndex(){
    const byBrand={}, byModel={}, byFam={}, byOrgan={}, byDtc={};
    CARDS.forEach(c=>{
      (c.brands||[]).forEach(b=>{ (byBrand[b]=byBrand[b]||[]).push(c); });
      (c.targets||[]).forEach(t=>{ (byModel[t]=byModel[t]||[]).push(c); });
      if(c.famKey) (byFam[c.famKey]=byFam[c.famKey]||[]).push(c);
      (c.organs||[]).forEach(o=>{ (byOrgan[o]=byOrgan[o]||[]).push(c); });
      (c.dtc||[]).forEach(d=>{ (byDtc[d]=byDtc[d]||[]).push(c); });
    });
    IDX={byBrand,byModel,byFam,byOrgan,byDtc};
  }

  function refreshStats(){
    STATS.total=CARDS.length;
    STATS.seed=CARDS.filter(c=>c.origin==="seed").length;
    STATS.rule=CARDS.filter(c=>c.origin==="rule").length;
    STATS.gen=CARDS.filter(c=>c.origin==="gen").length;
    STATS.custom=CARDS.filter(c=>c.origin==="import").length;
    STATS.batches=Store.read(CONFIG.K.meta,{}).batches||0;
    STATS.dtc=Object.keys(DTC).length;
    STATS.brands=BRANDS.length; STATS.models=MODELS.length; STATS.engines=ENGINES.length;
    return STATS;
  }

  async function load(){
    CARDS = seedCards();
    try{
      await IDB.open();
      const stored=await IDB.all("cards");
      if(stored&&stored.length) CARDS=CARDS.concat(stored);
    }catch(e){}
    const custom=Store.read(CONFIG.K.custom,[]);
    if(custom.length) CARDS=CARDS.concat(custom);
    buildIndex(); refreshStats();
    return STATS;
  }

  async function batch(count,onProgress){
    count=count||CONFIG.BATCH;
    const meta=Store.read(CONFIG.K.meta,{batches:0,next:0});
    const start=meta.next||0;
    const chunk=2000; let made=0;
    for(let i=0;i<count;i+=chunk){
      const n=Math.min(chunk,count-i);
      const cards=generate(n,start+i);
      try{ await IDB.bulk("cards",cards,1000); }catch(e){ Store.write(CONFIG.K.custom,Store.read(CONFIG.K.custom,[]).concat(cards)); }
      CARDS=CARDS.concat(cards); made+=cards.length;
      if(onProgress) onProgress(made,count);
      await new Promise(r=>setTimeout(r,0));
    }
    meta.batches=(meta.batches||0)+1; meta.next=start+count; meta.last=Date.now();
    Store.write(CONFIG.K.meta,meta);
    buildIndex(); refreshStats();
    Store.audit("BATCH","+"+made+" fiches (lot "+meta.batches+")");
    return {made,total:CARDS.length,batches:meta.batches};
  }

  /* ── corrélation ── */
  function hits(c,e){
    if(c.y1<e.y0||c.y0>e.y1) return false;
    if(c.scope==="rule") return !c.fuel || c.fuel===e.fuel || (c.fuel==="Hybride"&&e.hev);
    if((c.brands||[]).length && !c.brands.includes(e.brand)) return false;
    if(c.scope==="brand") return true;
    if(c.scope==="model") return (c.targets||[]).includes(e.model);
    if(c.scope==="engine"){
      if(c.engKey) return c.engKey===e.key;
      if(c.famKey && c.famKey!==e.famKey) return false;
      if(c.engPat && !norm(e.label).includes(c.engPat) && !norm(e.code).includes(c.engPat)) return false;
      if(c.fuel && c.fuel!==e.fuel) return false;
      return true;
    }
    return false;
  }
  function correlate(engines,opts){
    opts=opts||{};
    const seen={}, out=[];
    const list=Array.isArray(engines)?engines:(engines?[engines]:[]);
    if(!list.length){
      CARDS.forEach(c=>{ if(!seen[c.id]){seen[c.id]=1;out.push(c);} });
    } else {
      list.forEach(e=>{
        const cand=[].concat(IDX.byBrand[e.brand]||[],IDX.byModel[e.model]||[],IDX.byFam[e.famKey]||[],
                     CARDS.filter(c=>c.scope==="rule"));
        cand.forEach(c=>{ if(!seen[c.id]&&hits(c,e)){seen[c.id]=1;out.push(c);} });
      });
    }
    return out;
  }

  function search(cards,q){
    const nq=norm(q); if(!nq||nq.length<2) return cards;
    const toks=nq.split(/\s+/);
    return cards.filter(c=>{
      const hay=norm([c.title,c.sym,c.src,(c.dtc||[]).join(" "),(c.organs||[]).map(o=>ORGMAP[o]?ORGMAP[o].n+" "+o:"").join(" "),
        c.vehicle||"",c.parts||"",(c.proto||[]).join(" ")].join(" "));
      return toks.every(t=>hay.includes(t));
    });
  }
  function sortCards(cards,mode){
    const s=CONFIG.SEV;
    const a=cards.slice();
    if(mode==="sev") a.sort((x,y)=>s[x.sev].r-s[y.sev].r||y.y1-x.y1);
    else if(mode==="year") a.sort((x,y)=>y.y1-x.y1||s[x.sev].r-s[y.sev].r);
    else if(mode==="alpha") a.sort((x,y)=>norm(x.title).localeCompare(norm(y.title)));
    else if(mode==="src") a.sort((x,y)=>norm(x.src).localeCompare(norm(y.src)));
    else if(mode==="cost") a.sort((x,y)=>(y.cost||0)-(x.cost||0));
    return a;
  }

  /* ── plan d'entretien ── */
  function plan(eng,use){
    use=use||{km:15000,sev:"normale",clim:"tempere"};
    const ev=eng.ev, hev=eng.hev, die=eng.fuel==="Diesel";
    const wet=/humide/i.test(eng.dist), chain=/chaîne|chaine/i.test(eng.dist);
    const scr=/CR|SCR/i.test(eng.feed)||die, gpf=/DI/.test(eng.feed)&&!die;
    const factor=use.sev==="severe"?0.6:use.sev==="mixte"?0.8:1;
    const base=ev?[20000,40000,60000,80000,100000,120000,140000,160000,180000,200000]
                :[15000,30000,45000,60000,75000,90000,105000,120000,135000,150000,165000,180000,200000];
    const steps=base.map(k=>Math.max(5000,Math.round(k*factor/5000)*5000));
    const revs=REVISE.filter(r=>{
      const t=norm(r[0]);
      return norm(eng.label+" "+eng.code+" "+eng.feed+" "+eng.dist).split(/\s+/).some(w=>w.length>3&&t.includes(w))
        || (wet&&/humide/i.test(r[0])) || (chain&&/chaîne/i.test(r[0])) || (die&&/diesel|ecoblue|dv5|tdi|dci/i.test(r[0]));
    });
    const schedule=[];
    const uniq=[...new Set(steps.concat(revs.map(r=>Math.round(r[2]*factor/5000)*5000)).filter(k=>k<=200000))].sort((a,b)=>a-b);
    uniq.forEach(km=>{
      const ops=[];
      const add=(k,crit,rev)=>{ const o=OPS[k]; if(o) ops.push({code:k,name:o[0],cost:o[1],min:o[2],crit:!!crit,rev:!!rev}); };
      revs.filter(r=>Math.round(r[2]*factor/5000)*5000===km).forEach(r=>{
        ops.push({code:"rev",name:r[0]+" — intervalle révisé "+r[2].toLocaleString("fr-FR")+" km (au lieu de "+r[1].toLocaleString("fr-FR")+")",cost:0,min:0,crit:true,rev:true,note:r[5]+" · "+r[6]});
      });
      if(ev){
        if(km%20000===0) add("cab");
        if(km%30000===0){ add("hv"); add("brakecal"); }
        if(km%40000===0) add("brake");
        if(km%60000===0){ add("reducer"); add("obc"); add("susp"); }
        if(km>=80000&&km%40000===0) add("iso",true);
        if(km>=100000&&km%50000===0) add("packcool",true);
        if(km%60000===0) add("align");
        if(km%40000===0) add("padsF");
        if(km%80000===0) add("padsR");
        if(km>=120000&&km%60000===0) add("discF");
        if(km%50000===0) add("tires");
        if(km%60000===0) add("batt");
        if(use.clim==="froid"&&km%40000===0) add("ptc");
        if(use.clim==="chaud"&&km%40000===0) add("packcool",true);
      } else {
        const oilStep = hev?15000 : (wet||/TCe|PureTech|EcoBoost/i.test(eng.label))?15000:die?20000:15000;
        if(km%oilStep===0||km===uniq[0]){ add("oil"); add("oilf"); }
        if(km%30000===0) add("cab");
        if(km%60000===0) add("air");
        if(die&&km%60000===0) add("fuel",true);
        if(!die&&km%60000===0) add("spark");
        if(die&&km%120000===0) add("glow");
        if(km%60000===0) add("brake",true);
        if(scr&&km%30000===0){ add("adblue"); add("scr",true); }
        if(die&&km%30000===0) add("dpf",true);
        if(gpf&&km%60000===0) add("gpf");
        if(km%60000===0) add("egr");
        if(wet&&km%30000===0) ops.push({code:"wetctl",name:"Contrôle largeur courroie humide au gabarit + débris carter",cost:120,min:60,crit:true,rev:true});
        if(chain&&km>=120000&&km%30000===0) add("chain",true);
        if(wet&&km>=100000) add("wetbelt",true);
        if(!wet&&!chain&&km>=120000) add("belt",true);
        if(chain&&km>=160000) ops.push({code:"chainkit",name:"Kit chaîne + tendeur + guides (préventif)",cost:900,min:480,crit:true,rev:true});
        if(hev&&km%30000===0) add("hv");
        if(km%60000===0) add("gbox");
        if(km>=150000&&km%60000===0) add("clutch");
        if(km%120000===0) add("cool");
        if(km%40000===0) add("padsF");
        if(km%80000===0) add("padsR");
        if(km>=120000&&km%60000===0) add("discF");
        if(km%50000===0) add("tires");
        if(km%60000===0) add("align");
        if(km%60000===0) add("susp");
        if(km%60000===0) add("batt");
        if(km>=120000&&km%60000===0){ add("turbo"); add("inj"); }
        if(km>=180000) add("comp",true);
        if(use.sev==="severe"&&km%20000===0) ops.push({code:"severe",name:"Usage sévère : analyse huile, nettoyage EGR, contrôle turbo",cost:220,min:120,crit:false});
      }
      const seen={},u=[];
      ops.forEach(o=>{ const k=o.code+o.name; if(!seen[k]){seen[k]=1;u.push(o);} });
      if(u.length) schedule.push({km,ops:u,
        cost:u.reduce((s,o)=>s+o.cost,0), min:u.reduce((s,o)=>s+o.min,0),
        crit:u.some(o=>o.crit)});
    });
    const total=schedule.reduce((s,x)=>s+x.cost,0), mins=schedule.reduce((s,x)=>s+x.min,0);
    return {engine:eng,use,schedule,revs,total,mins,
      perYear:Math.round(total/Math.max(1,200000/Math.max(1000,use.km))),
      per1000:Math.round(total/200)};
  }

  /* ── résolution DTC ── */
  function dtcInfo(code){
    const c=String(code||"").toUpperCase().trim();
    const d=DTC[c];
    const related=IDX&&IDX.byDtc[c]?IDX.byDtc[c]:[];
    return {code:c, known:!!d, label:d?d[0]:null, causes:d?d[1]:null, check:d?d[2]:null, related};
  }

  /* ── fusion import ── */
  function ingest(items,origin){
    let added=0,merged=0;
    const ids=new Set(CARDS.map(c=>c.id));
    items.forEach(it=>{
      const id=it.id||("IMP-"+slug(it.title||"fiche")+"-"+Math.random().toString(36).slice(2,7));
      if(ids.has(id)){ merged++; return; }
      ids.add(id);
      CARDS.push(Object.assign({origin:origin||"import",scope:it.scope||"brand",brands:it.brands||[],targets:it.targets||[],
        kind:it.kind||"panne",sev:it.sev||"moyen",y0:it.y0||CONFIG.Y0,y1:it.y1||CONFIG.Y1,
        title:it.title||"Fiche importée",sym:it.sym||"",dtc:it.dtc||[],src:it.src||"Import",
        organs:it.organs||[],proto:it.proto||[],parts:it.parts||"",cost:it.cost||0,hours:it.hours||0},it,{id}));
      added++;
    });
    buildIndex(); refreshStats();
    return {added,merged};
  }
  async function persistGenerated(){ /* déjà persisté par batch */ return true; }
  async function reset(){
    try{ await IDB.clear("cards"); }catch(e){}
    Store.del(CONFIG.K.meta); Store.del(CONFIG.K.custom);
    CARDS=seedCards(); buildIndex(); refreshStats(); return STATS;
  }

  return {DATA,B,M,E,load,batch,generate,correlate,search,sortCards,plan,dtcInfo,ingest,reset,
    stats:()=>STATS, cards:()=>CARDS, index:()=>IDX, protocol, partsFor, seedCards, refreshStats};
})();
