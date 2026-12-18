"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf=n=>Number(n||0).toLocaleString("fr-FR");
const hm=m=>{const h=Math.floor(m/60),r=m%60;return h?h+"h"+(r?String(r).padStart(2,"0"):""):r+" min";};
const admin=()=>Session.admin(), tier=()=>Session.tier();
function toast(msg,kind){
  const t=document.createElement("div"); t.className="toast"+(kind?" "+kind:""); t.textContent=msg;
  document.getElementById("toasts").appendChild(t);
  setTimeout(()=>{t.style.opacity="0";t.style.transform="translateY(10px)";setTimeout(()=>t.remove(),300);},4200);
}
function nav(h){ if(location.hash===h) App.route(); else location.hash=h; }
async function copy(txt){
  try{ if(navigator.clipboard){await navigator.clipboard.writeText(txt);return true;} }catch(e){}
  const ta=document.createElement("textarea"); ta.value=txt; ta.style.position="fixed"; ta.style.opacity="0";
  document.body.appendChild(ta); ta.select(); const ok=document.execCommand("copy"); ta.remove(); return ok;
}

const App = {
  sel:{brand:"",model:"",year:"",fam:"",hp:""},
  filt:{q:"",sev:[],kind:"",organs:[],sort:"sev",done:false},
  use:{km:15000,sev:"normale",clim:"tempere"},
  page:0, view:"bench", adminTab:"lots", plan:null, notes:{}, deferred:null, poll:null, busy:false,

  async boot(){
    const step=(p,t)=>{ const f=$("#boot-fill"),s=$("#boot-step"); if(f)f.style.width=p+"%"; if(s)s.textContent=t; };
    try{
      step(12,"Noyau documentaire…"); await Auth.init();
      step(30,"Index des fiches…"); await Engine.load();
      step(48,"Fond marin…"); Sea.start();
      this.notes=Store.read(CONFIG.K.notes,{});
      if(!Session.get()) await Auth.auto();
      step(62,"Auto-vérification…"); await SelfTest.run();
      step(78,"Interface…"); this.route(); this.startPoll();
      step(100,"Prêt");
      setTimeout(()=>{ const b=$("#boot"); b.classList.add("off"); setTimeout(()=>b.remove(),600); $("#app").hidden=false; },260);
      const fails=SelfTest.fails();
      toast(fails.length?"⚠ "+fails.length+" contrôle(s) en écart — voir 🩺":"✅ Autocontrôle OK · "+nf(Engine.stats().total)+" fiches",fails.length?"warn":"ok");
      if(admin()&&CONFIG.AUTO_BATCH&&Engine.stats().total<CONFIG.AUTO_TARGET) setTimeout(()=>this.runBatch(CONFIG.BATCH,true),1200);
      window.addEventListener("hashchange",()=>this.route());
      window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();this.deferred=e;});
      window.addEventListener("online",()=>{this.net();this.pollNow();});
      window.addEventListener("offline",()=>this.net());
    }catch(e){
      const f=$("#fatal"); f.hidden=false; $("#fatal-msg").textContent=e.message||String(e);
      $("#boot").classList.add("off"); $("#app").hidden=false;
    }
  },

  startPoll(){ if(this.poll)clearInterval(this.poll); this.pollNow(); this.poll=setInterval(()=>this.pollNow(),CONFIG.POLL); },
  async pollNow(){
    if(!navigator.onLine) return;
    let m=[]; try{ m=await Bus.poll(); }catch(e){ return; }
    if(!m.length) return;
    m.forEach(x=>{
      if(x.type==="req"&&admin()) toast("🔔 Demande d'accès : "+(x.name||"")+" ("+x.ref+")","warn");
      if(x.type==="dec"&&x.status==="revoked"&&Session.get()&&Session.get().code===x.code){
        Auth.logout(); toast("🚫 Accès révoqué","bad"); this.route();
      }
    });
    if(admin()&&this.view==="admin") this.renderAdminBody();
  },
  net(){ const on=navigator.onLine; $$("[data-net]").forEach(e=>{e.textContent=on?"🌐 en ligne":"⛔ hors ligne";e.className="pill "+(on?"on":"off");}); },

  /* ── routeur ── */
  route(){
    if(!Session.get()) return this.login();
    const h=location.hash.replace(/^#\//,"")||"bench";
    const [v,arg]=h.split("/");
    if((v==="admin"||v==="import")&&!admin()){ location.hash="#/bench"; toast("🔒 Réservé à l'administrateur","bad"); return; }
    this.view=v; this.page=0;
    if(v==="dtc"&&arg) return this.shell(this.dtcView(decodeURIComponent(arg)));
    const V={bench:()=>this.bench(),faults:()=>this.faultsView(),care:()=>this.careView(),
      catalog:()=>this.catalog(),import:()=>this.importView(),admin:()=>this.adminView(),diag:()=>this.diagView()};
    this.shell((V[v]||V.bench)());
    window.scrollTo({top:0});
  },

  shell(body){
    const st=Engine.stats(), role=Session.get().role;
    const A=v=>this.view===v?"on":"";
    $("#app").innerHTML=`
    <header class="top">
      <div class="brand"><i>⚙</i>Tech<span>Kevin2026</span></div>
      <span class="pill ${role==="admin"?"admin":"tier"}">${role==="admin"?"ADMIN · accès total":"TIERS · consultation"}</span>
      <span class="pill" data-net></span>
      <span class="pill live">${nf(st.total)} fiches</span>
      <div class="sp"></div>
      ${admin()?`<button class="btn sm warn" data-a="batch">⚡ Lot 20 000</button>`:""}
      <button class="btn sm ghost" data-a="install">📥 Installer</button>
      <button class="btn sm ghost" data-a="share">🔗 Partager</button>
      <button class="btn sm ghost" data-a="logout">Quitter</button>
    </header>
    <nav class="nav">
      <button data-a="nav" data-v="bench" class="${A("bench")}">🎛 Banc</button>
      <button data-a="nav" data-v="faults" class="${A("faults")}">⚠ Pannes & campagnes<span class="cnt">${nf(st.total)}</span></button>
      <button data-a="nav" data-v="care" class="${A("care")}">🔧 Entretien 200 000 km</button>
      <button data-a="nav" data-v="catalog" class="${A("catalog")}">🚗 Catalogue<span class="cnt">${nf(st.engines)}</span></button>
      ${admin()?`<button data-a="nav" data-v="import" class="${A("import")}">📥 Import</button>`:""}
      ${admin()?`<button data-a="nav" data-v="admin" class="${A("admin")}">🛠 Admin</button>`:""}
      <button data-a="nav" data-v="diag" class="${A("diag")}">🩺 Contrôle</button>
    </nav>
    <main>${body}</main>`;
    this.net(); this.bind();
  },

  /* ── connexion ── */
  login(){
    const rn=()=>"f"+Math.random().toString(36).slice(2,9);
    $("#app").hidden=false;
    $("#app").innerHTML=`<main style="max-width:520px;padding-top:6vh">
      <div class="card hero" style="text-align:center">
        <div style="font-size:2.6rem;color:var(--cyan)">⚙</div>
        <h1 style="font-size:1.6rem">Tech<span style="color:var(--cyan)">Kevin2026</span></h1>
        <p class="mut">Banc de diagnostic expert · ${CONFIG.Y0}–${CONFIG.Y1}<br>
        ${nf(DATA.BRANDS.length)} marques · ${nf(DATA.MODELS.length)} modèles · ${nf(DATA.ENGINES.length)} motorisations réelles</p>
        <div class="row" style="justify-content:center;margin-top:.6rem">
          ${Object.entries(DATA.REGIONS).map(([k,r])=>`<span class="tag" style="border-color:${r.c};color:${r.c}">${r.flag} ${r.n}</span>`).join("")}
        </div>
      </div>
      <div class="card">
        <h2>🔑 Administrateur</h2>
        <p class="mut">Accès total : lots, import, réglages, diffusion, gestion des tiers.</p>
        <label>Mot de passe administrateur</label>
        <input id="ap" type="password" name="${rn()}" autocomplete="new-password" placeholder="••••••••" spellcheck="false">
        <label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2)">
          <input type="checkbox" id="rem"> Mémoriser sur cet appareil</label>
        <button class="btn blk" id="la" style="margin-top:.6rem">Ouvrir la session administrateur</button>
        <div id="ea"></div>
      </div>
      <div class="card">
        <h2>👁 Tiers — consultation</h2>
        <p class="mut">Recherche, corrélation, protocoles, plans d'entretien, PDF. Aucun import ni modification.</p>
        <label>Mot de passe tiers</label>
        <input id="tp" type="password" name="${rn()}" autocomplete="new-password" placeholder="Mot de passe tiers" spellcheck="false">
        <button class="btn ghost blk" id="lt" style="margin-top:.6rem">Entrer en consultation</button>
        <div id="et"></div>
        <hr style="border-color:var(--line);margin:1rem 0">
        <label>Code d'accès reçu</label>
        <input id="tc" name="${rn()}" autocomplete="off" placeholder="TIER-XXXXXX" style="text-transform:uppercase">
        <div class="row" style="margin-top:.5rem">
          <button class="btn ghost" id="lc" style="flex:1">Valider le code</button>
          <button class="btn ghost" id="rq" style="flex:1">🔔 Demander un accès</button>
        </div><div id="ec"></div>
      </div>
      <div class="row" style="justify-content:center"><span class="pill" data-net></span>
        <button class="btn sm ghost" data-a="install">📥 Installer l'application</button></div>
    </main>`;
    this.net();
    const wipe=()=>["ap","tp","tc"].forEach(i=>{const e=document.getElementById(i);if(e){e.value="";e.setAttribute("value","");}});
    wipe(); setTimeout(wipe,150); setTimeout(wipe,600);
    $("#la").onclick=async()=>{ if(await Auth.loginAdmin($("#ap").value,$("#rem").checked)){location.hash="#/bench";this.route();toast("Session administrateur ouverte","ok");} else $("#ea").innerHTML='<div class="mut" style="color:var(--bad);margin-top:.4rem">Mot de passe incorrect.</div>'; };
    $("#ap").onkeydown=e=>{if(e.key==="Enter")$("#la").click();};
    $("#lt").onclick=async()=>{ if(await Auth.loginTier($("#tp").value)){location.hash="#/bench";this.route();toast("Mode consultation","ok");} else $("#et").innerHTML='<div class="mut" style="color:var(--bad);margin-top:.4rem">Mot de passe tiers incorrect.</div>'; };
    $("#tp").onkeydown=e=>{if(e.key==="Enter")$("#lt").click();};
    $("#lc").onclick=()=>{ if(Auth.loginCode($("#tc").value)){location.hash="#/bench";this.route();toast("Accès par code validé","ok");} else $("#ec").innerHTML='<div class="mut" style="color:var(--bad);margin-top:.4rem">Code invalide ou révoqué.</div>'; };
    $("#rq").onclick=()=>this.requestModal();
    this.bind();
  },
  requestModal(){
    const d=document.createElement("div"); d.className="drawer"; d.style.width="min(460px,100%)";
    d.innerHTML=`<button class="btn sm ghost close" data-a="close">✕</button>
      <h2>🔔 Demande d'accès</h2>
      <p class="mut">Notification envoyée à l'administrateur. Réponse en temps réel dans l'application.</p>
      <label>Nom / atelier</label><input id="rn" autocomplete="off">
      <label>Usage prévu</label><input id="rno" autocomplete="off" placeholder="Diagnostic atelier, expertise…">
      <button class="btn blk" id="rs" style="margin-top:.7rem">Envoyer la demande</button><div id="ro"></div>`;
    const sc=$("#scrim"); sc.hidden=false; document.body.appendChild(d);
    d.querySelector("#rs").onclick=async()=>{
      const n=d.querySelector("#rn").value.trim();
      if(!n){ d.querySelector("#ro").innerHTML='<div class="mut" style="color:var(--bad)">Nom requis.</div>'; return; }
      const ref=Auth.request(n,d.querySelector("#rno").value.trim());
      d.querySelector("#ro").innerHTML='<div class="mut" style="color:var(--teal);margin-top:.5rem">✅ Demande transmise — référence <b>'+esc(ref)+'</b>. Gardez l\'application ouverte pour la réponse.</div>';
    };
    d.querySelector("[data-a=close]").onclick=()=>{d.remove();sc.hidden=true;};
    sc.onclick=()=>{d.remove();sc.hidden=true;};
  },

  /* ── banc de commande ── */
  engines(){
    const s=this.sel;
    return DATA.ENGINES.filter(e=>
      (!s.brand||e.brand===s.brand)&&(!s.model||e.model===s.model)&&
      (!s.year||(e.y0<=+s.year&&e.y1>=+s.year))&&(!s.fam||e.famKey===s.fam)&&(!s.hp||e.hp===+s.hp));
  },
  ready(){ const s=this.sel; return !!(s.brand&&s.model&&s.fam&&s.hp); },
  currentCards(){
    const list=this.engines();
    let c=Engine.correlate(list);
    if(this.filt.q) c=Engine.search(c,this.filt.q);
    if(this.filt.sev.length) c=c.filter(x=>this.filt.sev.includes(x.sev));
    if(this.filt.kind) c=c.filter(x=>x.kind===this.filt.kind);
    if(this.filt.organs.length) c=c.filter(x=>(x.organs||[]).some(o=>this.filt.organs.includes(o)));
    if(!this.filt.done) c=c.filter(x=>!(this.notes[x.id]&&this.notes[x.id].done));
    return Engine.sortCards(c,this.filt.sort);
  },
  bench(){
    const s=this.sel, list=this.engines(), cards=this.currentCards();
    const b=s.brand?DATA.BRANDS.find(x=>x.id===s.brand):null;
    const models=b?DATA.MODELS.filter(m=>m.brand===b.id&&(!s.year||m.engines.some(e=>e.y0<=+s.year&&e.y1>=+s.year))):[];
    const m=s.model?DATA.MODELS.find(x=>x.id===s.model):null;
    const years=m?[...new Set(m.engines.flatMap(e=>{const a=[];for(let y=Math.max(e.y0,CONFIG.Y0);y<=Math.min(e.y1,CONFIG.Y1);y++)a.push(y);return a;}))].sort((a,c)=>c-a):[];
    const fams=m?[...new Map(m.engines.filter(e=>!s.year||(e.y0<=+s.year&&e.y1>=+s.year)).map(e=>[e.famKey,e])).values()]:[];
    const hps=m?m.engines.filter(e=>(!s.year||(e.y0<=+s.year&&e.y1>=+s.year))&&(!s.fam||e.famKey===s.fam)):[];
    const e=list[0], crit=cards.filter(c=>c.sev==="critique").length;
    const regions=Object.entries(DATA.REGIONS);
    return `
    <div class="card hero">
      <div class="row"><h1>🎛 Banc de diagnostic expert</h1><div class="sp"></div>
        <span class="pill">${nf(Engine.stats().total)} fiches · ${nf(DATA.ENGINES.length)} motorisations</span></div>
      <p class="mut">Corrélation stricte marque → modèle → millésime → motorisation → puissance. Les protocoles transversaux ne s'activent que si l'énergie et la technologie réelles correspondent.</p>
      <div class="row" style="margin-top:.6rem">
        ${regions.map(([k,r])=>{const n=DATA.BRANDS.filter(x=>x.region===k).length;
          return `<span class="tag" style="border-color:${r.c};color:${r.c}">${r.flag} ${r.n} · ${n}</span>`;}).join("")}
      </div>
      <div class="grid g5" style="margin-top:.9rem">
        <div><label>1 · Marque</label><select id="s-brand"><option value="">Toutes les marques</option>
          ${DATA.BRANDS.slice().sort((a,c)=>a.name.localeCompare(c.name)).map(x=>`<option value="${x.id}" ${s.brand===x.id?"selected":""}>${DATA.REGIONS[x.region].flag} ${esc(x.name)}</option>`).join("")}
        </select></div>
        <div><label>2 · Modèle</label><select id="s-model" ${b?"":"disabled"}><option value="">${b?"Choisir un modèle":"Marque d'abord"}</option>
          ${models.map(x=>`<option value="${x.id}" ${s.model===x.id?"selected":""}>${esc(x.name)} · ${x.y0}–${x.y1}</option>`).join("")}
        </select></div>
        <div><label>3 · Millésime</label><select id="s-year" ${m?"":"disabled"}><option value="">Toutes années</option>
          ${years.map(y=>`<option ${s.year==y?"selected":""}>${y}</option>`).join("")}
        </select></div>
        <div><label>4 · Cylindrée / type</label><select id="s-fam" ${m?"":"disabled"}><option value="">Toutes motorisations</option>
          ${fams.map(x=>`<option value="${x.famKey}" ${s.fam===x.famKey?"selected":""}>${esc(x.label)} · ${x.ev?x.disp+" kWh":x.disp+" cm³"}</option>`).join("")}
        </select></div>
        <div><label>5 · Puissance réelle</label><select id="s-hp" ${m?"":"disabled"}><option value="">Toutes puissances</option>
          ${[...new Map(hps.map(x=>[x.hp+"-"+x.code,x])).values()].sort((a,c)=>a.hp-c.hp).map(x=>`<option value="${x.hp}" ${s.hp==x.hp?"selected":""}>${x.hp} ch · ${x.kw} kW · ${esc(x.code)}</option>`).join("")}
        </select></div>
      </div>
      <div class="row" style="margin-top:.7rem">
        <button class="btn ghost sm" data-a="reset-sel">↺ Nouvelle recherche</button>
        <button class="btn ghost sm" data-a="rand">🎲 Véhicule au hasard</button>
        ${this.ready()?`<button class="btn sm" data-a="to-care">🔧 Plan d'entretien</button>`:""}
        ${e?`<button class="btn ghost sm" data-a="save-view">💾 Mémoriser la vue</button>`:""}
        <div class="sp"></div>
        <span class="pill ${this.ready()?"on":""}">${this.ready()?list.length+" motorisation corrélée":(list.length?list.length+" motorisation(s) — affinez":"aucune sélection")}</span>
      </div>
      ${e?`<div class="row" style="margin-top:.6rem">
        <span class="tag c">${esc(e.brandName)} ${esc(e.modelName)}</span>
        <span class="tag">${esc(e.label)} · ${e.hp} ch / ${e.kw} kW</span>
        <span class="tag a">${esc(e.code)}</span><span class="tag g">${esc(e.fuel)}</span>
        <span class="tag v">${esc(e.dist)}</span><span class="tag">${e.nm?e.nm+" N·m":"—"}</span>
        <span class="tag">${esc(e.tech)}</span><span class="tag">${e.y0}–${e.y1}</span>
        <span class="tag l">${esc(e.seg)}</span></div>`:""}
    </div>

    <div class="card">
      <div class="row"><h2>🔎 Recherche & filtres</h2><div class="sp"></div>
        <span class="pill">${nf(cards.length)} résultat(s)${crit?" · "+crit+" critique(s)":""}</span></div>
      <div class="row" style="margin-top:.5rem">
        <input id="q" value="${esc(this.filt.q)}" placeholder="Symptôme, organe, DTC, TSB… (sans accent : « skoda », « chaine »)" style="flex:1;min-width:240px" autocomplete="off">
        <select id="f-kind" style="max-width:190px"><option value="">Toutes natures</option>
          ${Object.entries(CONFIG.KIND).map(([k,v])=>`<option value="${k}" ${this.filt.kind===k?"selected":""}>${v}</option>`).join("")}</select>
        <select id="f-sort" style="max-width:170px">
          <option value="sev" ${this.filt.sort==="sev"?"selected":""}>Tri sévérité</option>
          <option value="year" ${this.filt.sort==="year"?"selected":""}>Année ↓</option>
          <option value="alpha" ${this.filt.sort==="alpha"?"selected":""}>A → Z</option>
          <option value="src" ${this.filt.sort==="src"?"selected":""}>Source</option>
          <option value="cost" ${this.filt.sort==="cost"?"selected":""}>Coût ↓</option></select>
      </div>
      <div class="row" style="margin-top:.5rem">
        <span class="mut">Sévérité</span>
        <div class="seg" id="sev">
          ${Object.entries(CONFIG.SEV).map(([k,v])=>`<button data-s="${k}" aria-pressed="${this.filt.sev.includes(k)}"><span class="sev s-${k}"></span>${v.n}</button>`).join("")}
        </div>
        <label class="row" style="text-transform:none;letter-spacing:0;font-size:.8rem;color:var(--ink2);margin:0">
          <input type="checkbox" id="f-done" ${this.filt.done?"checked":""}> Inclure les traitées</label>
      </div>
      <div class="row" style="margin-top:.5rem">
        <span class="mut">Domaines</span>
        ${DATA.ORGANS.map(o=>`<button class="btn sm ${this.filt.organs.includes(o[0])?"":"ghost"}" data-a="organ" data-o="${o[0]}" style="${this.filt.organs.includes(o[0])?"background:"+o[3]+";color:#04121f":""}">${o[2]} ${o[1]}</button>`).join("")}
        ${this.filt.organs.length?`<button class="btn sm ghost" data-a="organ-clear">✕ Tous</button>`:""}
      </div>
    </div>

    ${this.ready()?this.careSummary():""}
    <div id="list">${this.cardList(cards)}</div>`;
  },
  cardList(cards){
    if(!cards.length) return `<div class="card empty"><div class="ico">🔍</div><p>Aucune fiche pour cette combinaison.<br>Élargissez la sélection, retirez un filtre ou lancez un lot de 20 000 fiches.</p>
      ${admin()?`<button class="btn" data-a="batch" style="margin-top:.7rem">⚡ Générer 20 000 fiches</button>`:""}</div>`;
    const page=cards.slice(this.page*CONFIG.PAGE,(this.page+1)*CONFIG.PAGE);
    const pages=Math.ceil(cards.length/CONFIG.PAGE);
    return `<div class="card"><div class="row"><h2>⚠ Fiches corrélées</h2><div class="sp"></div>
      <button class="btn sm ghost" data-a="copy-all">📋 Copier la page</button>
      <button class="btn sm ghost" data-a="csv">⬇️ CSV</button>
      <button class="btn sm ghost" data-a="pdf-all">📄 PDF</button></div>
      <div style="margin-top:.7rem">${page.map(c=>this.card(c)).join("")}</div>
      ${pages>1?`<div class="row" style="justify-content:center;margin-top:.8rem">
        <button class="btn sm ghost" data-a="prev" ${this.page===0?"disabled":""}>◀</button>
        <span class="mut">Page ${this.page+1} / ${pages}</span>
        <button class="btn sm ghost" data-a="next" ${this.page>=pages-1?"disabled":""}>▶</button></div>`:""}</div>`;
  },
  card(c){
    const done=this.notes[c.id]&&this.notes[c.id].done;
    const om=(c.organs||[]).map(o=>DATA.ORGMAP[o]).filter(Boolean);
    return `<article class="fiche k-${c.sev} ${done?"done":""}" data-a="open" data-id="${esc(c.id)}" tabindex="0">
      <div class="meta"><span class="sev s-${c.sev}"></span><b>${CONFIG.SEV[c.sev].n}</b>
        <span class="tag ${c.kind==="rappel"?"r":c.kind==="campagne"?"a":c.kind==="tsb"?"v":"c"}">${CONFIG.KIND[c.kind]}</span>
        <span class="tag">${c.y0}–${c.y1}</span>
        <span class="tag">${c.scope==="engine"?"Moteur exact":c.scope==="model"?"Modèle":c.scope==="rule"?"Technologie":"Marque"}</span>
        ${done?'<span class="tag g">Traitée</span>':""}
        ${c.cost?`<span class="tag a">${nf(c.cost)} €</span>`:""}
        ${c.hours?`<span class="tag">${hm(c.hours)}</span>`:""}</div>
      <h3>${esc(c.title)}</h3>
      <div>${om.slice(0,4).map(o=>`<span class="tag" style="border-color:${o.c};color:${o.c}">${o.i} ${o.n}</span>`).join("")}</div>
      <p class="sym">${esc(String(c.sym).slice(0,190))}</p>
      <div class="meta" style="margin-top:.35rem">
        ${(c.dtc||[]).slice(0,6).map(d=>`<span class="code" style="font-size:.72rem">${esc(d)}</span>`).join(" ")}
        <span class="mut">· ${esc(c.src)}</span></div>
      ${c.vehicle?`<div class="tiny" style="margin-top:.25rem">${esc(c.vehicle)}</div>`:""}
    </article>`;
  },

  /* ── drawer fiche + protocole ── */
  openCard(id){
    const c=Engine.cards().find(x=>x.id===id); if(!c) return;
    const om=(c.organs||[]).map(o=>DATA.ORGMAP[o]).filter(Boolean);
    const rel=(c.dtc||[]).map(d=>Engine.dtcInfo(d)).filter(d=>d.known);
    const d=document.createElement("div"); d.className="drawer"; d.id="dw";
    d.innerHTML=`<button class="btn sm ghost close" data-a="close">✕ Fermer</button>
      <div class="row"><span
