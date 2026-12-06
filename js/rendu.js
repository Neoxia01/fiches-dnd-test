/* Rendu des écrans */
"use strict";
/* ================= RENDU ================= */
function render(){
  const ae=document.activeElement, key=ae&&ae.dataset?(ae.dataset.bind||ae.dataset.mbind):null, mk=ae&&ae.dataset&&ae.dataset.mbind?'m':'b';
  let sel=null; try{ sel=[ae.selectionStart,ae.selectionEnd]; }catch(e){}
  const app=document.getElementById('app');
  app.innerHTML = m2ft((editing?`<div class="editbar"><span>✏️ Mode édition — tous les champs sont modifiables</span><button class="btn sm" data-act="toggleEdit">Terminer</button></div>`:'')
    + miniBar() + topbar() + navTop() + `<main>${body()}</main>` + navBot() + `<footer>${esc(S.name).toUpperCase()} • ${esc(S.species).toUpperCase()} • ${esc(S.cls).toUpperCase()} ${esc(S.subclass).toUpperCase()} • NIVEAU ${S.level}</footer>` + renderModal()).replace(/(<(h3|button|summary)\b[^>]*>)([\s\S]*?)(<\/\2>)/g,(m0,a,t,inner,c)=>a+inner.replace(/\p{Extended_Pictographic}\uFE0F?\s?/gu,'')+c).split('@@PORTRAIT@@').join(portraitOK()?esc(portraitSrc()):'');
  if(key){
    const el=app.querySelector(`[data-${mk==='m'?'mbind':'bind'}="${CSS.escape(key)}"]`);
    if(el){ el.focus(); try{ if(sel&&sel[0]!=null) el.setSelectionRange(sel[0],sel[1]); }catch(e){} }
  }
  pendingRender=false; document.title=(S.name||'Fiche')+' — fiche de personnage';
  watchHero();
}
let heroObs=null;
function watchHero(){
  const h=document.querySelector('.hero'), mb=document.getElementById('mini'); if(!h||!mb||!('IntersectionObserver' in window)) return;
  if(heroObs) heroObs.disconnect();
  heroObs=new IntersectionObserver(([e])=>{ mb.classList.toggle('show', !e.isIntersecting); },{threshold:0});
  heroObs.observe(h);
}
function miniBar(){
  const max=hpMax();
  return `<div id="mini" class="mini"><b>${S.hp.current}/${max} PV</b>${S.hp.temp?` <span class="temp">+${S.hp.temp}</span>`:''} · CA ${curAC()}
    ${S.combat.on?` · <span class="ok">Round ${S.combat.round}</span>`:''}${S.conc?` · <span style="color:var(--red)">⚠️ ${esc(S.conc)}</span>`:''}${S.shape?` · 🐾 ${esc(S.shape)}`:''}${S.exhaustion?` · 😩${S.exhaustion}`:''}
    <span style="flex:1"></span>
    <input id="miniAmt" class="amt" type="number" min="0" placeholder="0"><button class="btn sm danger" data-act="dmg" data-arg="mini">−</button><button class="btn sm" data-act="heal" data-arg="mini">+</button><button class="btn sm" data-act="temp" data-arg="mini" title="Ajouter des PV temporaires" style="color:#8fd0f0">+T</button>
    <button class="btn sm" data-act="undo" ${undoStack.length?'':'disabled'} title="Annuler">↶</button>${S.combat.on?'<button class="btn sm pri" data-act="nextRound">Round ▸</button>':''}</div>`;
}

function speedTile(t){
  const parts=String(t||'').split(/,\s+/).map(x=>x.trim()).filter(Boolean);
  const main=parts.shift()||'—';
  return `<b>${esc(main)}</b>${parts.length?`<em class="sub-speed">${esc(parts.join(' · '))}</em>`:''}`;
}
const XPT=[0,0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
const xpReady = () => S.level<20 && (+S.xp||0)>=XPT[S.level+1];
function xpBar(){
  const xp=+S.xp||0, cur=XPT[S.level], nx=S.level<20?XPT[S.level+1]:cur, pct=S.level>=20?100:Math.max(0,Math.min(100,(xp-cur)/(nx-cur)*100));
  return `<div class="xp"><div class="row" style="justify-content:space-between">
    <span><b class="ok">${xp.toLocaleString('fr-FR')}</b> XP ${S.level<20?`<span class="muted">/ ${nx.toLocaleString('fr-FR')} pour le niveau ${S.level+1}</span>`:''}</span>
    <span class="row" style="gap:6px">${xpReady()?`<b class="ok">Niveau ${S.level+1} disponible !</b>`:S.level<20?`<span class="small muted">encore ${(nx-xp).toLocaleString('fr-FR')} XP</span>`:''}
      <input id="xpAmt" class="amt" type="number" min="0" placeholder="XP"><button class="btn sm" data-act="xpAdd">+ XP</button></span></div>
    <div class="bar xpbar"><i style="width:${pct}%"></i></div></div>`;
}
let defaultPortrait='';
const portraitSrc = () => portrait||(curId==='antwan'?defaultPortrait:'');
function portraitOK(){ const p=portraitSrc(); return typeof p==='string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p); }
const ICP={
 sword:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
 spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6 6 2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1.2-3.5 3.6-5 6.5-5s5.3 1.5 6.5 5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 15c2 .6 3.2 2.2 3.8 5"/>',
 bag:'<path d="M6 8h12l-1 13H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>',
 moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
 undo:'<path d="M9 7 4 12l5 5"/><path d="M4 12h11a5 5 0 0 1 0 10h-3"/>',
 up:'<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
 next:'<path d="m6 6 6 6-6 6"/><path d="m13 6 6 6-6 6"/>',
 clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
 paw:'<circle cx="7" cy="10" r="1.8"/><circle cx="17" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><path d="M8 16c0-2.5 2-4 4-4s4 1.5 4 4c0 2-1.5 3-4 3s-4-1-4-3z"/>',
 drop:'<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
 chev:'<path d="m9 6 6 6-6 6"/>'
};
const ic=(n,sz=18,cls='')=>`<svg class="ic ${cls}" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICP[n]||''}</svg>`;
const SECTIONS=[['combat','Combat','sword'],['sorts','Sorts','spark'],['perso','Personnage','user'],['sac','Sac','bag'],['carnet','Carnet','book']];
const SUBS={combat:[['main','Combat'],['forme','Forme sauvage'],['familier','Familier']],perso:[['stats','Caractéristiques'],['traits','Aptitudes & traits'],['niveau','Niveau & XP']],carnet:[['journal','Journal'],['biblio','Bibliothèque'],['notes','Notes'],['reglages','Réglages']]};
let sub={combat:'main',perso:'stats',carnet:'journal'};
const OLDTAB={antwan:['perso'],stats:['perso','stats'],traits:['perso','traits'],wild:['combat','forme'],fam:['combat','familier'],inv:['sac'],journal:['carnet','journal'],notes:['carnet','notes'],opts:['carnet','reglages']};
function resolveTab(t){ if(OLDTAB[t]){ const [a,b]=OLDTAB[t]; if(b) sub[a]=b; return a; } return SECTIONS.some(x=>x[0]===t)?t:'combat'; }
function topbar(){
  const xp=+S.xp||0, cur=XPT[S.level], nx=S.level<20?XPT[S.level+1]:cur, pct=S.level>=20?100:Math.max(0,Math.min(100,(xp-cur)/(nx-cur)*100));
  return `<header class="topbar hero">
    <label title="Changer le portrait" style="flex:none">${portraitOK()?'<img class="pic" src="@@PORTRAIT@@" alt="Portrait de '+esc(S.name)+'">':`<span class="pic" style="display:flex;align-items:center;justify-content:center;font-family:Cinzel,serif;font-weight:700;font-size:26px;color:var(--leaf)">${esc(String(S.name||'?').slice(0,1).toUpperCase())}</span>`}<input type="file" id="portraitFile" accept="image/*" style="display:none"></label>
    <div class="who">
      <div class="name">${editing?I('name'):`<button class="linkbtn" data-act="charsOpen" style="font:inherit;color:inherit;letter-spacing:inherit" title="Changer de personnage">${esc(S.name)}</button>`}</div>
      <div class="subl">${editing?`${pickSel('data-bind','species',S.species,especesListe(),'Espèce',especeLabel)} <select data-bind="cls">${CLASS_NAMES.concat(clsKey()?[]:[S.cls]).filter(Boolean).map(c=>`<option ${c===S.cls?'selected':''}>${esc(c)}</option>`).join('')}</select> ${I('subclass',{style:'width:150px',ph:'Sous-classe'})} · niv <input data-bind="level" type="number" data-type="num" min="1" max="20" value="${S.level}" style="width:56px">`:`${[esc(S.species),esc(S.cls)+(S.subclass?', '+esc(S.subclass):'')].filter(x=>x&&x!==', ').join(' · ')} · Niveau ${S.level}`}${xpReady()?` <span class="lvchip">${ic('up',13)}Niveau ${S.level+1} dispo</span>`:''}</div>
      ${editing?`<div class="subl" style="margin-top:4px">Historique ${pickSel('data-bind','background',S.background,BACKGROUNDS,'Historique')} · ${I('alignment',{style:'width:140px'})} · Taille ${I('size',{style:'width:70px'})}</div>`:''}
      <div class="xpl"><div class="bar"><i style="width:${pct}%;background:var(--gold)"></i></div><span>${xp.toLocaleString('fr-FR')}${S.level<20?' / '+nx.toLocaleString('fr-FR'):''} XP</span></div>
    </div>
    <div class="acts">
      ${S.combat.on?`<span class="lvchip show-m" style="background:rgba(154,212,110,.14);color:var(--leaf)">${ic('clock',13)}Round ${S.combat.round}</span>`:''}
      ${deskState==='available'?`<button class="btn sm hide-m" data-act="appInstall" title="Installer comme application">${ic('up',16)}Installer</button>`:''}${pwaPrompt?`<button class="btn sm" data-act="pwaInstall" title="Installer l'application">${ic('up',16)}<span class="hide-m">Installer</span></button>`:''}
      <button class="btn sm" data-act="charsOpen" title="Changer ou ajouter un personnage" aria-label="Personnages">${ic('users',16)}<span class="hide-m">Personnages</span></button>
      <button class="btn sm" data-act="undo" ${undoStack.length?'':'disabled'} title="Annuler la dernière action" aria-label="Retour">${ic('undo',16)}<span class="hide-m">Retour</span></button>
      <button class="btn sm ${editing?'on':''}" data-act="toggleEdit" ${readOnly?'disabled':''} aria-label="Modifier">${ic('edit',16)}<span class="hide-m">${editing?'Terminer':'Modifier'}</span></button>
      <button class="btn sm hide-m" data-act="shortRest">${ic('sun',16)}Repos court</button>
      <button class="btn sm hide-m" data-act="restOpen">${ic('moon',16)}Repos long</button>
      <button class="btn pri hide-m ${xpReady()?'glow':''}" data-act="lvlOpen" ${S.level>=20||readOnly?'disabled':''}>${ic('up',16)}Monter de niveau</button>
    </div>
  </header>`;
}
const secLabel=(k,l)=>k==='perso'?esc(String(S.name||'Perso').split(/\s+/)[0].slice(0,10)):l;
function navTop(){ return `<nav class="navtop" aria-label="Sections">${SECTIONS.map(([k,l,i])=>`<button class="${tab===k?'act':''}" data-act="tab" data-arg="${k}">${ic(i,18)}${secLabel(k,l)}</button>`).join('')}</nav>`; }
function navBot(){ return `<nav class="navbot" aria-label="Sections">${SECTIONS.map(([k,l,i])=>`<button class="${tab===k?'act':''}" data-act="tab" data-arg="${k}"><span class="pillic">${ic(i,20)}</span>${secLabel(k,l)}</button>`).join('')}</nav>`; }
function subNav(){ let L=SUBS[tab]; if(!L) return ''; if(tab==='combat'){ if(!isDruid()) L=L.filter(x=>x[0]!=='forme'); if(!hasFam()) L=L.filter(x=>x[0]!=='familier'); if(L.length<2) return ''; } return `<div class="subnav" role="tablist">${L.map(([k,l])=>`<button class="${sub[tab]===k?'act':''}" data-act="subSet" data-arg="${k}">${l}</button>`).join('')}</div>`; }
const blk=(o,h)=>`<div style="order:${o}">${h}</div>`;
function hpCard(){
  const max=hpMax(), cur=S.hp.current, pct=Math.max(0,Math.min(100,cur/max*100));
  return `<div class="card hpcard">
    <div class="row" style="justify-content:space-between"><span class="small" style="color:var(--mut);font-weight:600">Points de vie</span>${S.hp.temp>0?`<span class="temp" style="color:var(--sky)">+${S.hp.temp} temp. <button class="xbtn" data-act="tempClear" title="Retirer les PV temporaires" aria-label="Retirer les PV temporaires">×</button></span>`:''}</div>
    <div><span class="big">${cur}</span> <span class="of">/ ${max}</span></div>
    <div class="bar"><i class="${pct<34?'low':''}" style="width:${pct}%"></i></div>
    <div class="amtrow"><input id="hpAmt" class="amt" type="number" min="0" placeholder="Montant" aria-label="Nombre de PV"></div>
    <div class="hpbtns"><button class="btn b-dmg" data-act="dmg">${ic('minus',16)}Dégâts</button><button class="btn b-heal" data-act="heal">${ic('plus',16)}Soins</button><button class="btn b-temp" data-act="temp">+ Temp.</button></div>
    <div class="row" style="justify-content:space-between;margin-top:12px">
      <span class="small" style="color:var(--mut)">Dés de vie <b class="ok">${S.level-S.hdSpent}</b> / ${S.level}d${hitDie()}</span>
      <button class="btn sm" data-act="hd" ${S.hdSpent>=S.level?'disabled':''}>${ic('dice',15)}Dépenser 1 DV</button>
    </div>
    ${cur<=0?`<div class="death">
      <div><span class="small">Succès</span><div class="pips">${[0,1,2].map(i=>`<button class="pip ${i<S.death.s?'full':''}" data-act="death" data-arg="s:${i}" aria-label="Succès ${i+1}"></button>`).join('')}</div></div>
      <div><span class="small">Échecs</span><div class="pips">${[0,1,2].map(i=>`<button class="pip f ${i<S.death.f?'full f':''}" data-act="death" data-arg="f:${i}" aria-label="Échec ${i+1}"></button>`).join('')}</div></div>
    </div>`:''}
    ${editing?`<div class="ed" style="margin-top:10px"><label>PV actuels ${I('hp.current',{num:1})}</label><label>Bonus PV max ${I('hp.misc',{num:1})}</label><label>DV dépensés ${I('hdSpent',{num:1})}</label><label>Bonus initiative ${I('initMisc',{num:1})}</label><label>PV par niveau (dés) ${`<input data-bind="__gains" type="text" value="${esc(S.hp.gains.join(', '))}">`}</label></div>`:''}
  </div>`;
}
function statTiles(){
  return `<div class="statgrid">
    <div class="qs"><b>${curAC()}</b><span>CA${S.shape?' forme':''}</span></div>
    <div class="qs"><b>${fmt(m('DEX')+(+S.initMisc||0)-exP())}</b><span>Initiative</span></div>
    <div class="qs">${editing?I('speed'):speedTile(speedTxt(S.shape&&shapeData()?shapeData().speed:S.speed))}<span>Vitesse</span></div>
    <div class="qs"><b>${spellDC()}</b><span>DD sorts</span></div>
  </div>`;
}
function statusCard(){
  return `<div class="card"><h3>Journée & états</h3><div class="row">
      ${isGrung()?`<button class="pill ${S.bath?'bath':'nobath'}" data-act="bath" title="Immersion de 10 minutes dans l'eau aujourd'hui">${ic('drop',14)}Bain du jour ${S.bath?'✓':'✗'}</button>`:''}
      <span class="pill ${S.exhaustion?'exh':'neutral'}">Épuisement <button data-act="exh" data-arg="-1" aria-label="Retirer un niveau">−</button><b>${S.exhaustion}</b><button data-act="exh" data-arg="1" aria-label="Ajouter un niveau">+</button></span>
      <button class="pill ${S.inspiration?'insp':'neutral'}" data-act="insp" title="Inspiration héroïque">${S.inspiration?'★':'☆'} Inspiration</button>
      ${S.conc?`<span class="pill conc">${ic('spark',14)}${esc(S.conc)} <button data-act="concRoll" title="Jet de sauvegarde de Constitution contre DD ${S.lastDC}">${ic('dice',13)} JS DD ${S.lastDC}</button><button data-act="clearConc" aria-label="Terminer la concentration">×</button></span>`:''}
      ${S.wp.active?`<span class="pill poison">Arme empoisonnée <button data-act="wpEnd" aria-label="Le poison a séché">×</button></span>`:''}
      ${S.shape?`<span class="pill shape">${ic('paw',14)}${esc(S.shape)} <button data-act="unshape" aria-label="Reprendre forme">×</button></span>`:''}
      ${S.conditions.map(c=>`<span class="pill cond" title="${esc((CONDITIONS.find(x=>x[0]===c)||[,''])[1])}">${esc(c)} <button data-act="cond" data-arg="${esc(c)}" aria-label="Retirer ${esc(c)}">×</button></span>`).join('')}
    </div>
    ${S.exhaustion>0?`<div class="warnbox">${S.exhaustion>=6?`Épuisement 6 : ${esc(S.name)} meurt.`:`Épuisement ${S.exhaustion} : −${exP()} à tous tes jets de d20 (inclus dans tes bonus) et vitesse −${(1.5*S.exhaustion).toLocaleString('fr-FR')} m (incluse). Un repos long avec bain retire 1 niveau.`}</div>`:''}
  </div>`;
}
function abilCard(){ return `<div class="card"><h3>Caractéristiques <button class="linkbtn" data-act="tab" data-arg="stats">Compétences ${ic('chev',13)}</button></h3><div class="abil6">${SK.map(k=>`<div><small>${k}</small><b>${fmt(m(k))}</b><em>${S.stats[k]} · JS ${fmt(saveVal(k))}</em></div>`).join('')}</div></div>`; }
function restCard(){ return `<div class="card show-m"><div class="row" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn big" data-act="shortRest">${ic('sun',17)}Repos court</button><button class="btn big" data-act="restOpen">${ic('moon',17)}Repos long</button></div></div>`; }
function quickSpells(){
  const sl=slotsAt();
  const L=S.spells.map((x,i)=>[x,i]).filter(([x])=>x.fav&&((+x.lvl||0)===0||x.prep||x.always)).sort((a,b)=>(+a[0].lvl||0)-(+b[0].lvl||0)||a[0].name.localeCompare(b[0].name,'fr'));
  return `<div class="card"><h3>Sorts favoris <button class="linkbtn" data-act="tab" data-arg="sorts">Tous les sorts ${ic('chev',13)}</button></h3>
    <div class="row" style="gap:14px;margin-bottom:6px">${sl.map((t,i)=>!t?'':`<span class="small" style="color:var(--mut);display:inline-flex;align-items:center;gap:6px">Niv ${i+1} ${slotPips(i+1,t).replace('class="pips"','class="pips" style="margin:0"')}</span>`).join('')}<span class="small muted" style="margin-left:auto">DD ${spellDC()} · ${fmt(spellAtk())}</span></div>
    ${L.map(([x,i])=>`<div class="qrow"><div class="t"><b>${esc(x.name)} ${x.c?'<span class="tag c">C</span>':''}</b><span>Niv ${+x.lvl||0} · ${esc(x.cast)} · ${esc(x.range)}</span></div><button class="btn sm magic" data-act="cast" data-arg="${i}" ${castableNow(x)?'':'disabled title="Impossible sous Forme sauvage"'}>Lancer</button></div>`).join('')||'<div class="small muted">Aucun favori. Touche ☆ à côté d\'un sort dans l\'onglet Sorts pour l\'afficher ici.</div>'}
  </div>`;
}
function wildQuick(){
  const max=wsMax(), used=Math.min(S.wsUsed,max);
  return `<div class="card"><h3>Forme sauvage <button class="linkbtn" data-act="subSet" data-arg="forme">Gérer ${ic('chev',13)}</button></h3>
    ${max?`<div class="row wsp" style="margin-bottom:6px"><div class="pips" style="margin:0">${Array.from({length:max},(_,i)=>`<button class="pip ${i<max-used?'full':'used'}" data-act="ws" data-arg="${i}" aria-label="Utilisation ${i+1}"></button>`).join('')}</div><span class="small muted">${max-used}/${max} · +${S.level>=3?3*S.level:S.level} PV temp. · CA min ${13+m('SAG')}</span></div>`:'<div class="small muted">Disponible au niveau 2.</div>'}
    ${S.forms.map((f,i)=>{ const fd=formData(f), act=S.shape===fd.name; return `<div class="qrow"><div class="t"><b>${esc(fd.name)}</b><span>CA ${S.level>=3?formAC(fd):fd.ac} · ${esc(fd.speed)}</span></div>${act?'<button class="btn sm" data-act="unshape">Reprendre forme</button>':`<button class="btn sm on" data-act="shape" data-arg="${i}" ${used>=max?'disabled':''}>Se transformer</button>`}</div>`; }).join('')}
  </div>`;
}
function resCard(){
  const L=classRes(); if(!L.length) return '';
  return `<div class="card"><h3>Ressources de classe</h3>${L.map(x=>{ const used=Math.min(+S.res[x.k]||0,x.max), left=x.max-used;
    const ctrl = x.pool||x.max>10 ? `<div class="row" style="gap:6px"><b class="ok" style="font-size:18px">${left}</b><span class="small muted">/ ${x.max}</span><button class="btn sm" data-act="resPool" data-arg="${x.k}:1">−1</button>${x.max>10?`<button class="btn sm" data-act="resPool" data-arg="${x.k}:5">−5</button>`:''}<button class="btn sm" data-act="resPool" data-arg="${x.k}:-1">+1</button></div>`
      : `<div class="pips wsp" style="margin:0">${Array.from({length:x.max},(_,i)=>`<button class="pip ${i<left?'full':'used'}" data-act="resPip" data-arg="${x.k}:${i}" aria-label="${esc(x.n)} ${i+1}"></button>`).join('')}</div>`;
    return `<div class="qrow" style="flex-wrap:wrap"><div class="t"><b>${esc(x.n)}</b><span>${esc(x.d||'')} · ${x.reset==='long'?'repos long':x.reset==='court'?'repos court':'1 au repos court, tout au repos long'}</span></div>${ctrl}</div>`; }).join('')}</div>`;
}
function famMini(){ const F=S.familiar, b=famBeast();
  return `<div class="card"><h3>Familier <button class="linkbtn" data-act="subSet" data-arg="familier">Fiche ${ic('chev',13)}</button></h3>
    <div class="row">${ic('paw',22)}<div style="flex:1;min-width:0"><b class="ok">${F.active?esc(famName()):'Absent'}</b><div class="small muted">${b?`PV ${Math.min(+F.hpCur||0,famMax())} / ${famMax()} · ${esc(b.sp)}`:'Aucune forme choisie'}</div></div>${F.active?'':'<button class="btn sm" data-act="famCast">Invoquer</button>'}</div></div>`; }
function journalMini(){ const L=(S.log||[]).slice(-6).reverse();
  return `<div class="card"><h3>Journal <button class="linkbtn" data-act="tab" data-arg="journal">Tout voir ${ic('chev',13)}</button></h3>
    ${L.map(e=>`<div class="logline"><span class="lt">${new Date(e.t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</span><span>${esc(e.m)}</span></div>`).join('')||'<div class="small muted">Rien pour l\'instant.</div>'}</div>`; }
function combatDash(){
  return `<div class="dash">
    <div class="col c1">${blk(1,hpCard())}${blk(2,statTiles())}${blk(3,statusCard())}${blk(30,abilCard())}${blk(31,restCard())}</div>
    <div class="col c2">${blk(4,beastPanel())}${blk(5,roundCard())}${blk(6,attacksCard())}${blk(7,quickSpells())}${isGrung()?blk(20,poisonCard()):''}${blk(21,condCard())}${blk(22,foesCard())}${blk(32,armorCard())}</div>
    <div class="col c3">${isDruid()?blk(8,wildQuick()):''}${blk(9,resCard())}${hasFam()?blk(23,famMini()):''}${blk(24,journalMini())}</div>
  </div>`;
}
function levelSection(){
  const n=(S.lvlHist||[]).length+(S.prev?1:0);
  return `<div class="card">${xpBar()}</div>
  <div class="card"><h3>Niveau ${S.level}</h3><div class="row">
    <button class="btn pri ${xpReady()?'glow':''}" data-act="lvlOpen" ${S.level>=20||readOnly?'disabled':''}>${ic('up',16)}Monter au niveau ${Math.min(20,S.level+1)}</button>
    <button class="btn warn" data-act="lvlUndo" ${n&&!readOnly?'':'disabled'}>${ic('undo',16)}Redescendre au niveau ${Math.max(1,S.level-1)}</button></div>
    <div class="small muted" style="margin-top:8px">${n?`${n} montée(s) de niveau annulable(s), une à la fois.`:'Aucune montée de niveau enregistrée.'}</div>
    <div class="ed" style="margin-top:10px"><label>XP actuels ${I('xp',{num:1})}</label></div></div>`;
}
function header(){
  const max=hpMax(), cur=S.hp.current, pct=Math.max(0,Math.min(100,cur/max*100));
  const lv = editing
    ? `<label class="small">Niveau <input data-bind="level" type="number" data-type="num" min="1" max="20" value="${S.level}" style="width:60px"></label>`
    : `<span class="lvl-badge" title="Niveau">${S.level}</span>`;
  return `<header class="hero">
  <div class="hero-top">
    <div style="flex:1;min-width:240px">
      <div class="eyebrow">Fiche de personnage</div>
      <h1>${F('name')}</h1>
      <div class="sub">${F('species')} • ${F('cls')} ${F('subclass')} • Niveau ${S.level}</div>
      <div class="sub2">Historique : ${F('background')} • ${F('alignment')} • Taille ${F('size')}</div>
    </div>
    <div class="hero-actions">
      <div class="row">${lv} <label class="portrait-wrap" title="Changer le portrait">${portraitOK()?'<img class="portrait" src="@@PORTRAIT@@" alt="Portrait">':'<span class="portrait ph">🐸<small>📷</small></span>'}<input type="file" id="portraitFile" accept="image/*" style="display:none"></label></div>
      <div class="row">
        <button class="btn ${editing?'on':''}" data-act="toggleEdit" ${readOnly?'disabled':''}>✏️ ${editing?'Édition':'Modifier'}</button>
        <button class="btn sm" data-act="undo" ${undoStack.length?'':'disabled'} title="Annuler la dernière action">↶ Retour</button>
        <button class="btn pri ${xpReady()?'glow':''}" data-act="lvlOpen" ${S.level>=20||readOnly?'disabled':''}>⬆ Monter de niveau</button>
      </div>
      <span id="sync" class="sync ${STANDALONE&&status==='offline'?'online':status}"><i></i> ${statusText()}</span>
    </div>
  </div>
  <div class="quick">
    <div class="qs"><b>${curAC()}</b><span>CA${S.shape?' (forme)':''}</span></div>
    <div class="qs"><b>${fmt(m('DEX')+(+S.initMisc||0)-exP())}</b><span>Initiative</span></div>
    <div class="qs">${editing?I('speed'):speedTile(speedTxt(S.shape&&shapeData()?shapeData().speed:S.speed))}<span>Vitesse</span></div>
    <div class="qs"><b>${fmt(pb())}</b><span>Maîtrise</span></div>
    <div class="qs"><b>${passive()}</b><span>Perc. passive</span></div>
    <div class="qs"><b>${spellDC()}</b><span>DD sorts</span></div>
    <div class="qs" style="cursor:pointer" data-act="insp" title="Inspiration héroïque"><b>${S.inspiration?'★':'☆'}</b><span>Inspiration</span></div>
  </div>
  ${xpBar()}
  <div class="hp">
    <div class="hpline">
      <div><span class="hpnum">${cur}<small> / ${max} PV</small></span> ${S.hp.temp>0?`<span class="temp">+${S.hp.temp} temp. <button class="xbtn" data-act="tempClear" title="Retirer les PV temporaires">×</button></span>`:''}</div>
      <div class="row">
        <input id="hpAmt" class="amt" type="number" min="0" placeholder="0">
        <button class="btn sm danger" data-act="dmg">− Dégâts</button>
        <button class="btn sm" data-act="heal">+ Soins</button>
        <button class="btn sm" data-act="temp">+ PV temp.</button>
      </div>
    </div>
    <div class="bar"><i class="${pct<34?'low':''}" style="width:${pct}%"></i></div>
    <div class="row" style="justify-content:space-between">
      <div class="row">
        <span class="small">Dés de vie : <b class="ok">${S.level-S.hdSpent}</b> / ${S.level}d${hitDie()}</span>
        <button class="btn sm" data-act="hd" ${S.hdSpent>=S.level?'disabled':''}>🎲 Dépenser 1 DV</button>
      </div>
      <div class="row">
        <button class="btn sm" data-act="shortRest">☕ Repos court</button>
        <button class="btn sm" data-act="restOpen">🌙 Repos long</button>
      </div>
    </div>
    <div class="row" style="margin-top:8px">
      <button class="pill ${S.bath?'bath':'nobath'}" data-act="bath" title="Immersion de 10 minutes dans l'eau aujourd'hui">💧 Bain du jour ${S.bath?'✓':'✗'}</button>
      <span class="pill ${S.exhaustion?'exh':'neutral'}">😩 Épuisement <button data-act="exh" data-arg="-1" title="Retirer un niveau">−</button><b>${S.exhaustion}</b><button data-act="exh" data-arg="1" title="Ajouter un niveau">+</button></span>
      ${S.wp.active?`<span class="pill poison">🧪 Arme empoisonnée <button data-act="wpEnd" title="Le poison a séché">×</button></span>`:''}
      ${S.conditions.map(c=>`<span class="pill cond" title="${esc((CONDITIONS.find(x=>x[0]===c)||[,''])[1])}">${esc(c)} <button data-act="cond" data-arg="${esc(c)}">×</button></span>`).join('')}
      ${S.conc?`<span class="pill conc">⚠️ Concentration : ${esc(S.conc)} <button data-act="concRoll" title="Jet de sauvegarde de Constitution contre DD ${S.lastDC}">🎲 JS DD ${S.lastDC}</button> <button data-act="clearConc" title="Terminer">×</button></span>`:''}
      ${S.shape?`<span class="pill shape">🐾 Forme : ${esc(S.shape)} <button data-act="unshape" title="Reprendre forme">×</button></span>`:''}
    </div>
    ${S.exhaustion>0?`<div class="warnbox">${S.exhaustion>=6?`💀 Épuisement 6 : ${esc(S.name)} meurt.`:`Épuisement ${S.exhaustion} : −${exP()} à tous tes jets de d20 (déjà inclus dans tes bonus affichés) et vitesse −${(1.5*S.exhaustion).toLocaleString('fr-FR')} m (incluse). Un repos long avec bain retire 1 niveau.`}</div>`:''}
    ${cur<=0?`<div class="death">
      <div><span class="small">Succès</span><div class="pips">${[0,1,2].map(i=>`<button class="pip ${i<S.death.s?'full':''}" data-act="death" data-arg="s:${i}"></button>`).join('')}</div></div>
      <div><span class="small">Échecs</span><div class="pips">${[0,1,2].map(i=>`<button class="pip f ${i<S.death.f?'full f':''}" data-act="death" data-arg="f:${i}"></button>`).join('')}</div></div>
    </div>`:''}
    ${editing?`<div class="ed" style="margin-top:10px"><label>PV actuels ${I('hp.current',{num:1})}</label><label>Bonus PV max ${I('hp.misc',{num:1})}</label><label>DV dépensés ${I('hdSpent',{num:1})}</label><label>Bonus initiative ${I('initMisc',{num:1})}</label><label>PV par niveau (dés) ${`<input data-bind="__gains" type="text" value="${esc(S.hp.gains.join(', '))}">`}</label></div>`:''}
  </div>
</header>`;
}

const TABS=[['stats','📊 Stats'],['combat','⚔️ Combat'],['sorts','✨ Sorts'],['wild','🐻 Forme sauvage'],['fam','🦉 Familier'],['traits','🐸 Traits'],['inv','🎒 Inventaire'],['journal','🧾 Journal'],['notes','📜 Notes'],['opts','⚙️']];
let logF='all', newItemText='';
const LOGCAT = [['all','Tout'],['pv','PV & soins'],['sort','Sorts'],['inv','Inventaire & pièces'],['forme','Forme sauvage'],['repos','Repos'],['combat','Combat & états']];
function catOf(m){ if(/^(🎒|💰|✨ Harmon)/.test(m)) return 'inv'; if(/PV|Dé de vie|Médecin|baie|Baie|Jets contre/.test(m)&&!/lancé/.test(m)) return 'pv';
  if(/lancé|Concentration|rituel|Compagnon|ajouté et préparé|retiré\.$/.test(m)) return 'sort'; if(/🐾|forme|Regain/i.test(m)) return 'forme';
  if(/Repos|Bain|bain|épuisement|Épuisement/.test(m)) return 'repos'; if(/Combat|Round|État|⚔️|poison|Poison/.test(m)) return 'combat'; return 'autre'; }
function sessionEntries(){ const L=S.log||[]; let i=L.length-1; while(i>=0&&!L[i].sep) i--; return L.slice(i+1); }
function recapStats(E){
  let dmg=0,heal=0,coins={},spells=[],items=[];
  E.forEach(e=>{ let x;
    if((x=/^−(\d+) PV/.exec(e.m))) dmg+=+x[1];
    if((x=/^\+(\d+) PV$/.exec(e.m))) heal+=+x[1];
    if(/mange une baie/.test(e.m)) heal+=1;
    if((x=/= \+?(\d+) PV/.exec(e.m))&&/Dé de vie|Médecin de guerre sur /.test(e.m)) heal+=+x[1];
    if((x=/^💰 ([+-]?\d+) (\w+)/.exec(e.m))) coins[x[2]]=(coins[x[2]]||0)+(+x[1]);
    if((x=/^(.+?) lancé/.exec(e.m))) spells.push(x[1]);
    if((x=/^🎒 Ajouté à l'inventaire : (.+)$/.exec(e.m))) items.push(x[1]);
  });
  return {dmg,heal,coins,spells,items};
}
function recapText(){
  const E=sessionEntries(), R=recapStats(E);
  const c=Object.entries(R.coins).filter(([,v])=>v).map(([k,v])=>(v>0?'+':'')+v+' '+k).join(', ');
  return `Récap — ${S.name} (niv ${S.level})\nDégâts reçus : ${R.dmg} · Soins reçus : ${R.heal}\nSorts lancés : ${R.spells.join(', ')||'aucun'}\nPièces : ${c||'—'}\nObjets obtenus : ${R.items.join(', ')||'—'}\n\n`+
    E.map(e=>new Date(e.t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+' '+e.m).join('\n');
}
function tJournal(){
  const L=(S.log||[]), E=sessionEntries(), R=recapStats(E);
  const c=Object.entries(R.coins).filter(([,v])=>v).map(([k,v])=>`<b class="${v>0?'ok':'over'}">${v>0?'+':''}${v} ${k}</b>`).join(' ');
  const shown=L.map((e,i)=>[e,i]).filter(([e])=>e.sep||logF==='all'||catOf(e.m)===logF).reverse();
  let lastDay='';
  return `<div class="card"><h3>Séance en cours <span class="r"><button class="btn sm pri" data-act="sessionStart">Nouvelle séance</button> <button class="btn sm" data-act="copyRecap">📋 Copier le récap</button></span></h3>
    <div class="quick" style="margin-top:0">
      <div class="qs"><b class="over">${R.dmg}</b><span>Dégâts reçus</span></div>
      <div class="qs"><b class="ok">${R.heal}</b><span>Soins reçus</span></div>
      <div class="qs"><b>${R.spells.length}</b><span>Sorts lancés</span></div>
      <div class="qs"><b>${E.length}</b><span>Événements</span></div>
    </div>
    <div class="small" style="margin-top:8px">💰 Pièces : ${c||'<span class="muted">aucun changement</span>'} · 🎒 Objets obtenus : ${R.items.length?R.items.map(esc).join(', '):'<span class="muted">aucun</span>'}</div>
    ${R.spells.length?`<div class="small" style="margin-top:4px">✨ ${R.spells.map(esc).join(', ')}</div>`:''}
  </div>
  <div class="card"><h3>Journal <span class="r"><button class="btn sm danger" data-act="logClear">${confirmKey==='logClear'?'Confirmer ?':'Effacer'}</button></span></h3>
    <div class="row" style="margin-bottom:8px">${LOGCAT.map(([k,l])=>`<button class="btn sm ${logF===k?'on':''}" data-act="logFilter" data-arg="${k}">${l}</button>`).join('')}</div>
    ${shown.length?shown.map(([e])=>{ const d=new Date(e.t), day=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
      const head=day!==lastDay?`<div class="logday">${esc(day)}</div>`:''; lastDay=day;
      return head+(e.sep?`<div class="logsep">${esc(e.m)} · ${d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</div>`
        :`<div class="logline"><span class="lt">${d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</span><span>${esc(e.m)}</span></div>`); }).join('')
      :'<div class="muted">Rien pour l\'instant. Les dégâts, soins, sorts, transformations, repos, pièces et objets s\'inscrivent ici tout seuls.</div>'}
  </div>`;
}
const tabs = () => `<nav class="tabs">${TABS.map(([id,l])=>`<button class="${tab===id?'act':''}" data-act="tab" data-arg="${id}">${l}</button>`).join('')}</nav>`;
function body(){
  const sb=sub[tab];
  if(tab==='combat') return subNav()+(sb==='forme'&&isDruid()?tWild():sb==='familier'&&hasFam()?tFam():combatDash());
  if(tab==='sorts') return tSpells();
  if(tab==='perso') return subNav()+(sb==='traits'?tTraits():sb==='niveau'?levelSection():tStats());
  if(tab==='sac') return tInv();
  if(tab==='carnet') return subNav()+(sb==='notes'?tNotes():sb==='reglages'?tOpts():sb==='biblio'?tBiblio():tJournal());
  return combatDash();
}

function tStats(){
  return `<div class="card"><h3>Caractéristiques</h3><div class="abil">${SK.map(k=>`
    <div class="ab"><div class="l">${SL[k]}</div><div class="m">${fmt(m(k))}</div><div class="s">${editing?I('stats.'+k,{num:1}):S.stats[k]}</div></div>`).join('')}</div></div>
  <div class="grid2">
    <div class="card"><h3>Jets de sauvegarde</h3>${SK.map(k=>`
      <div class="li"><span class="n">${editing?CB('saves.'+k):`<span class="dot ${S.saves[k]?'on':''}"></span>`} ${SL[k]}</span><span class="v">${fmt(saveVal(k))}</span></div>`).join('')}
      ${S.shape&&S.level>=6?'<div class="small muted" style="margin-top:6px">+SAG à CON (Formes du cercle améliorées)</div>':''}
    </div>
    <div class="card"><h3>Compétences <span class="r muted">● maîtrise · <span style="color:var(--gold)">●</span> expertise</span></h3>${S.skills.map((s,i)=>`
      <div class="li"><span class="n">${editing?`${CB(`skills.${i}.prof`)}<span title="Expertise">${CB(`skills.${i}.exp`)}</span>`:`<span class="dot ${s.exp?'exp':s.prof?'on':''}"></span>`} <span style="${s.prof||s.exp?'color:var(--hi)':''}">${esc(s.name)}</span> <span class="muted small">(${s.stat})${s.wis&&S.choices.order!=='Gardien'?' ✦':''}</span></span><span class="v">${fmt(skillVal(s))}</span></div>`).join('')}
      <div class="small muted" style="margin-top:6px">✦ bonus de SAG (Ordre primitif : Mage)${editing?' · 1re case = maîtrise, 2e = expertise':''}</div>
    </div>
  </div>
  <div class="card"><h3>Maîtrises & langues</h3>
    ${[['armor','🛡️ Armures'],['weapons','⚔️ Armes'],['tools','🌿 Outils'],['languages','🗣️ Langues']].map(([k,l])=>`<div class="li"><span class="n"><b>${l}</b></span><span style="text-align:right;flex:1">${editing?I('profs.'+k,{style:'width:100%'}):esc(S.profs[k])}</span></div>`).join('')}
  </div>`;
}

function roundCard(){
  const C=S.combat, T=S.turn;
  const eff=C.effects.map((e,i)=>`<div class="li"><span class="n" style="color:${e.kind==='conc'?'var(--violet)':e.kind==='poison'?'#d7b8ff':'var(--hi)'}">${ic(e.kind==='conc'?'spark':'clock',15)} ${esc(e.name)}</span>
    <span class="row" style="gap:4px"><button class="btn sm" data-act="effMod" data-arg="${i}:-1">−</button><b class="ok" style="min-width:70px;text-align:center">${e.left} round${e.left>1?'s':''}</b><button class="btn sm" data-act="effMod" data-arg="${i}:1">+</button><button class="btn sm danger" data-act="effDel" data-arg="${i}">×</button></span></div>`).join('');
  return `<div class="card" style="${C.on?'border-color:rgba(154,212,110,.5)':''}"><h3>${C.on?'Ce tour-ci':'Combat'} ${C.on?`<span class="r"><span class="lvchip" style="background:rgba(154,212,110,.14);color:var(--leaf)">${ic('clock',13)}Round ${C.round}</span></span>`:''}</h3>
    <div class="row">${C.on?`<button class="btn pri" data-act="nextRound">Round suivant ${ic('next',16)}</button><button class="btn" data-act="combatEnd">Fin du combat</button>`:`<button class="btn pri big" data-act="combatStart">${ic('sword',17)}Début du combat</button>`}</div>
    ${C.on?`<div class="turnrow" style="margin-top:10px">${[['a','Action'],['b','Bonus'],['r','Réaction']].map(([k,l])=>`<button class="btn turn ${T[k]?'used':''}" data-act="turnT" data-arg="${k}">${l}</button>`).join('')}</div>`:''}
    <div style="margin-top:10px">${eff||'<div class="small muted">Aucun effet en cours. Les sorts lancés avec une durée s\'ajoutent tout seuls.</div>'}</div>
    <div class="row" style="margin-top:8px"><input id="effName" type="text" placeholder="Autre effet (ex. Gobelin empoisonné)" style="flex:1;min-width:160px"><input id="effRounds" type="number" min="1" value="10" style="width:64px"><button class="btn sm" data-act="effAdd">+ Minuter</button></div>
  </div>`;
}
function poisonCard(){
  const wp=S.wp;
  return `<div class="card"><h3>🧪 Poison d'arme <span class="r">${wp.active?'<b style="color:#c8a0f0">actif</b>':wp.avail?'<span class="ok">disponible</span>':'<span class="muted">utilisé — repos long + bain pour le récupérer</span>'}</span></h3>
    <div class="small">Action : enduis une arme de corps à corps ou jusqu'à 3 munitions. Créature touchée : JS CON DD 12 ou 1d4 dégâts de poison. Sèche après 1 minute.</div>
    <div class="row" style="margin-top:8px">
      <button class="btn sm pri" data-act="wpApply" ${wp.avail&&!wp.active?'':'disabled'}>Enduire mon arme</button>
      ${wp.active?'<button class="btn sm" data-act="wpEnd">Le poison a séché</button>':''}
      ${!wp.avail&&!wp.active?'<button class="btn sm" data-act="wpReset">Récupérer manuellement</button>':''}
    </div>
  </div>`;
}
function condCard(){
  return `<div class="card"><h3>États <span class="r muted">clique pour activer / retirer</span></h3>
    <div class="row">${CONDITIONS.map(([c])=>`<button class="btn sm ${S.conditions.includes(c)?'on':''}" data-act="cond" data-arg="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    ${S.conditions.length?`<div style="margin-top:10px">${S.conditions.map(c=>`<div class="feat"><span class="ft">${esc(c)}</span><div class="fd">${esc((CONDITIONS.find(x=>x[0]===c)||[,''])[1])}</div></div>`).join('')}</div>`:''}
  </div>`;
}
function foesCard(){
  return `<div class="card"><h3>Suivi des ennemis <button class="btn sm" data-act="addFoe">+ Ajouter</button></h3>
    ${S.foes.length?'':'<div class="muted small">Note ici qui est empoisonné, entravé… (ex. « Gobelin 2 — empoisonné + faim, JS fin de tour »).</div>'}
    ${S.foes.map((f,i)=>`<div class="row" style="margin-bottom:6px">${I(`foes.${i}.name`,{ph:'Créature',style:'width:140px'})}${I(`foes.${i}.note`,{ph:'États, rounds restants…',style:'flex:1'})}<button class="btn sm danger" data-act="del" data-arg="foes:${i}">${confirmKey===`foes:${i}`?'OK ?':'×'}</button></div>`).join('')}
  </div>`;
}
function attacksCard(){
  return `<div class="card"><h3>Attaques & sorts offensifs ${editing?'<button class="btn sm" data-act="addAtk">+ Ajouter</button>':''}</h3>
  ${S.attacks.map((x,i)=>`<div class="item">
    <div class="atk"><div><div class="nm">${esc(x.name)}</div><div class="ty">${esc(x.type)}${x.notes?' — '+esc(x.notes):''}</div></div>
    <div class="nums"><div><small>Toucher</small><b>${fmt(atkHit(x))}</b></div><div><small>Dégâts</small><b>${esc(atkDmg(x))}</b>${S.wp.active&&x.kind==='weapon'?'<small style="color:#c8a0f0;text-transform:none;letter-spacing:0">+1d4 poison (JS CON DD 12)</small>':''}</div></div></div>
    ${editing?`<div class="ed">
      <label>Nom ${I(`attacks.${i}.name`)}</label>
      <label>Type ${SEL(`attacks.${i}.kind`,[['weapon','Arme'],['spell','Sort (attaque de sort)']])}</label>
      <label>Carac. ${SEL(`attacks.${i}.stat`,STAT_OPTS)}</label>
      <label>Dé ${I(`attacks.${i}.die`)}</label>
      <label>Progression ${SEL(`attacks.${i}.scale`,[['none','Fixe'],['cantrip','Sort mineur (niv 5/11/17)'],['shillelagh','Shillelagh']])}</label>
      <label>Bonus toucher ${I(`attacks.${i}.misc`,{num:1})}</label>
      <label class="ck">${CB(`attacks.${i}.prof`)} Maîtrisée</label>
      <label class="full">Type de dégâts ${I(`attacks.${i}.type`)}</label>
      <label class="full">Notes ${I(`attacks.${i}.notes`)}</label>
      <div><button class="btn sm danger" data-act="del" data-arg="attacks:${i}">${confirmKey===`attacks:${i}`?'Confirmer ?':'Supprimer'}</button></div>
    </div>`:''}
  </div>`).join('')}
  ${S.level>=7&&S.choices.fury==='potent'?'<div class="small muted">Incantation puissante : +SAG aux dégâts des sorts mineurs (inclus).</div>':''}
  ${S.level>=7&&S.choices.fury==='primal'?'<div class="small muted">Attaques primitives : +'+(S.level>=15?'2d8':'1d8')+' feu, foudre, froid ou tonnerre 1x/tour sur une attaque d\'arme ou de Bête.</div>':''}
  </div>`;
}
function armorCard(){
  const a=S.armor;
  return `<div class="card"><h3>Classe d'armure <span class="r"><b class="ok" style="font-size:18px">${ac()}</b></span></h3>
    ${editing?`<div class="ed">
      <label class="full">Armure ${I('armor.name')}</label>
      <label>CA de base ${I('armor.base',{num:1})}</label>
      <label class="ck">${CB('armor.dex')} + DEX</label>
      <label>DEX max (vide = ∞) ${I('armor.maxDex')}</label>
      <label class="ck">${CB('armor.shieldOn')} Bouclier</label>
      <label>Bonus bouclier ${I('armor.shield',{num:1})}</label>
      <label>Bonus divers ${I('armor.misc',{num:1})}</label>
    </div>`:`<div>${esc(a.name)} (${a.base}${a.dex?' + DEX '+fmt(m('DEX')):''})${a.shieldOn?` + bouclier (+${a.shield})`:''}${+a.misc?` ${fmt(+a.misc)} divers`:''}</div>
    <div class="small muted">Peau d'écorce : CA minimum 17 · Formes du cercle : CA minimum ${13+m('SAG')}</div>`}
  </div>`;
}

function slotPips(l,total){
  const used=Math.min(+S.slotsUsed[l]||0,total);
  return `<div class="pips">${Array.from({length:total},(_,i)=>`<button class="pip ${i<total-used?'full':'used'}" data-act="slot" data-arg="${l}:${i}" title="${total-used} restant(s)"></button>`).join('')}</div>`;
}
function tSpells(){
  const sl=slotsAt();
  const prepCount=S.spells.filter(s=>s.lvl>0&&s.prep&&!s.always).length, prepMax=prepAt();
  const cantCount=S.spells.filter(s=>s.lvl===0&&!s.always).length, cantMax=cantripMax();
  const maxLvl=Math.max(sl.length, ...S.spells.map(s=>+s.lvl||0));
  let html=`<div class="statgrid" style="margin-bottom:12px">
    <div class="qs"><b>${spellDC()}</b><span>DD (SAG)</span></div>
    <div class="qs"><b>${fmt(spellAtk())}</b><span>Attaque</span></div>
    <div class="qs"><b class="${prepCount>prepMax?'over':''}">${prepCount}/${prepMax}</b><span>Préparés</span></div>
    <div class="qs"><b class="${cantCount>cantMax?'over':''}">${cantCount}/${cantMax}</b><span>Mineurs</span></div>
  </div>
  <div class="card"><h3>Emplacements <span class="r muted">touche pour cocher</span></h3><div class="slots">
    ${sl.map((t,i)=>!t?'':`<div class="slot"><div class="t">Niveau ${i+1} · ${t-Math.min(+S.slotsUsed[i+1]||0,t)}/${t}</div>${slotPips(i+1,t)}</div>`).join('')}
  </div>
  ${prepCount>prepMax?`<div class="warnbox">Tu as ${prepCount} sorts préparés pour ${prepMax} autorisés au niveau ${S.level}. Décoche-en ${prepCount-prepMax} (rond vert à gauche). Les sorts dorés sont toujours préparés et ne comptent pas.</div>`:''}
  </div>
  <div class="row" style="margin-bottom:12px">${BDD.pret||isDruid()?`<button class="btn pri" data-act="grimOpen">${ic('book',16)}${BDD.pret&&CL()&&CL().cast?'Sorts de '+esc(clsKey()):BDD.pret?'Tous les sorts':'Liste du druide'}</button>`:''}${editing||!(BDD.pret||isDruid())?'<button class="btn" data-act="addSpell">+ Sort personnalisé</button>':''}</div>
  ${!BDD.pret&&!isDruid()&&CL()&&CL().cast?`<div class="small muted" style="margin:-4px 0 12px">${typeof sbUser!=='undefined'&&sbUser?'Chargement de la liste des sorts…':`Connecte-toi (Carnet → Réglages) pour avoir la liste complète des sorts de ${esc(S.cls)}. En attendant, ajoute-les avec « Sort personnalisé ».`}</div>`:''}
  ${CL()&&!CL().cast?`<div class="card"><div class="muted">Un ${esc(S.cls)} ne lance pas de sorts (sauf sous-classe ou don). Tu peux quand même en ajouter.</div></div>`:''}
  ${S.shape&&S.level<18?`<div class="warnbox" style="margin-bottom:12px">🐾 Sous Forme sauvage : seuls tes sorts du Cercle de la Lune peuvent être lancés.</div>`:''}`;
  for(let L=0;L<=maxLvl;L++){
    const list=S.spells.map((s,i)=>[s,i]).filter(([s])=>(+s.lvl||0)===L);
    if(!list.length && !editing) continue;
    html+=`<div class="card"><h3>${L===0?'Sorts mineurs — à volonté':'Niveau '+L}</h3>${list.map(([s,i])=>spellRow(s,i)).join('')||'<div class="muted small">Aucun sort.</div>'}</div>`;
  }
  html+=`<div class="warnbox">⚠️ Une seule concentration à la fois : lancer un nouveau sort de concentration met fin au précédent. ● doré = toujours préparé · ● vert = préparé (compte dans la limite).</div>`;
  return html;
}
/* Effet d'un sort : texte court affiché, description longue repliable */
function effHTML(t){ t=String(t==null?'':t); if(t.length<=280) return `<div class="eff" style="white-space:pre-line">${esc(t)}</div>`;
  const cut=Math.max(120,t.lastIndexOf(' ',200)); return `<div class="eff">${esc(t.slice(0,cut))}…</div><details class="effmore"><summary>Lire la description complète</summary><div class="eff" style="white-space:pre-line">${esc(t)}</div></details>`; }
function spellRow(s,i){
  const tags=`${s.c?'<span class="tag c">C</span>':''}${s.r?'<span class="tag r">R</span>':''}${s.m?'<span class="tag m">M</span>':''}${s.src?`<span class="tag src">${esc(s.src)}</span>`:''}`;
  const lvl=+s.lvl||0;
  const prepBtn = lvl===0 ? `<span class="prep ${s.always?'always':'on'}" style="cursor:default"></span>` : `<button class="prep ${s.always?'always':s.prep?'on':''}" data-act="prep" data-arg="${i}" title="${s.always?'Toujours préparé':s.prep?'Préparé — cliquer pour retirer':'Non préparé — cliquer pour préparer'}"></button>`;
  const canCast = lvl===0 ? s.c : (s.prep||s.always);
  return `<div class="spell ${lvl>0&&!s.prep&&!s.always?'unprep':''}">${prepBtn}
    <div class="main">
      <div class="nm"><button class="eqbtn ${s.fav?'on':''}" data-act="favT" data-arg="${i}" title="${s.fav?'Retirer des favoris (écran Combat)':'Ajouter aux favoris (écran Combat)'}" aria-label="Favori" style="font-size:16px;vertical-align:-1px;margin-right:4px">${s.fav?'★':'☆'}</button>${esc(s.name)}${s.en?` <span class="muted small" style="font-weight:400">(${esc(s.en)})</span>`:''}${tags}</div>
      <div class="meta">${esc(s.cast)} · ${esc(s.range)} · ${esc(s.dur)}</div>
      ${effHTML(s.eff)}
      ${editing?`<div class="ed">
        <label>Nom ${I(`spells.${i}.name`)}</label><label>Niveau ${I(`spells.${i}.lvl`,{num:1})}</label>
        <label>Incantation ${I(`spells.${i}.cast`)}</label><label>Portée ${I(`spells.${i}.range`)}</label><label>Durée ${I(`spells.${i}.dur`)}</label>
        <label>Source ${I(`spells.${i}.src`)}</label>
        <label class="ck">${CB(`spells.${i}.c`)} Concentration</label><label class="ck">${CB(`spells.${i}.r`)} Rituel</label><label class="ck">${CB(`spells.${i}.m`)} Matériel</label><label class="ck">${CB(`spells.${i}.always`)} Toujours préparé</label>
        <label class="full">Effet ${I(`spells.${i}.eff`,{area:1,rows:2})}</label>
        <div><button class="btn sm danger" data-act="del" data-arg="spells:${i}">${confirmKey===`spells:${i}`?'Confirmer ?':'Supprimer'}</button></div>
      </div>`:''}
    </div>
    ${!editing&&canCast?`<button class="btn sm" data-act="cast" data-arg="${i}" ${castableNow(s)?'':'disabled title="Impossible sous Forme sauvage"'}>Lancer</button>`:''}
  </div>`;
}

const para = t => { const i=t.indexOf('. '); return i>0&&i<60 ? `<p><b><i>${esc(t.slice(0,i+1))}</i></b> ${esc(t.slice(i+2))}</p>` : `<p>${esc(t)}</p>`; };
const modS = v => fmt(Math.floor((v-10)/2));
function statRow(st){ return `<div class="bst">${SK.map((k,i)=>`<div><span>${k}</span><b>${st[i]}</b><small>${modS(st[i])}</small></div>`).join('')}</div>`; }
function blockHTML(b){
  const ex=Object.entries(b.ex||{}).map(([k,v])=>`<div><b>${esc(k)}</b> ${esc(v)}</div>`).join('');
  return `<div class="block">
    <div class="muted small" style="font-style:italic">${esc(b.t)}</div>
    <div><b>CA</b> ${esc(b.ac)} · <b>PV</b> ${esc(b.hp)} · <b>Vitesse</b> ${esc(b.sp)}</div>
    ${statRow(b.st)}
    ${b.sk?`<div><b>Compétences</b> ${esc(b.sk)}</div>`:''}${ex}
    <div><b>Sens</b> ${esc(b.se)}</div><div><b>Puissance</b> ${esc(b.cr)}</div>
    ${b.tr.map(para).join('')}
    ${b.ac_.length?`<h5>Actions</h5>${b.ac_.map(para).join('')}`:''}
    ${b.re.length?`<h5>Réactions</h5>${b.re.map(para).join('')}`:''}
  </div>`;
}
const formOK = fd => crNum(fd.cr)<=crNum(crMax()) && (!fd.fly||S.level>=8);
function formCard(f,i){
  const fd=formData(f), ok=formOK(fd), max=wsMax(), used=Math.min(S.wsUsed,max);
  const active=S.shape===fd.name;
  return `<div class="item" style="${active?'border-color:#8fd0f0':''}">
    <div class="atk">
      <div><div class="nm">${esc(fd.name)} <span class="tag src">FP ${esc(fd.cr)}</span>${ok?'':'<span class="tag c">hors limites</span>'}${active?'<span class="tag r">active</span>':''}</div>
      <div class="form-ac">CA effective ${S.level>=3?formAC(fd):fd.ac} (bête ${esc(fd.acTxt)}) · ${esc(fd.speed)}</div></div>
      ${!editing?(active?`<button class="btn sm" data-act="unshape">Reprendre forme</button>`:`<button class="btn sm pri" data-act="shape" data-arg="${i}" ${used>=max?'disabled':''}>🐾 Se transformer</button>`):''}
    </div>
    ${fd.b?`${statRow(fd.b.st)}
      <div class="small" style="margin-top:4px">${fd.b.ac_.filter(a=>/Attaque/.test(a)).map(a=>esc(a.split('. ')[0])).join(' · ')||'—'}</div>
      <details><summary>Profil complet</summary>${blockHTML(fd.b)}</details>`
     :`<div class="small" style="margin-top:6px"><b>Attaques :</b> ${esc(fd.attacks)}</div>`}
    ${f.notes&&!editing?`<div class="small muted">${esc(f.notes)}</div>`:''}
    ${editing?`<div class="ed">
      ${fd.b?'':`<label>Nom ${I(`forms.${i}.name`)}</label><label>FP ${I(`forms.${i}.cr`)}</label><label>CA bête ${I(`forms.${i}.ac`,{num:1})}</label><label>Vitesse ${I(`forms.${i}.speed`)}</label>
      <label class="full">Attaques ${I(`forms.${i}.attacks`,{area:1,rows:2})}</label>`}
      <label class="full">Notes perso ${I(`forms.${i}.notes`,{area:1,rows:2})}</label>
    </div>`:''}
    ${editing||!fd.b?'':''}
    <div style="margin-top:6px;text-align:right"><button class="btn sm danger" data-act="del" data-arg="forms:${i}">${confirmKey===`forms:${i}`?'Confirmer ?':'Oublier cette forme'}</button></div>
  </div>`;
}
function tWild(){
  const max=wsMax(), used=Math.min(S.wsUsed,max), moon=S.level>=3;
  const sl=slotsAt(); const freeSlot=sl.findIndex((t,i)=>t-(+S.slotsUsed[i+1]||0)>0);
  const msMax=Math.max(1,m('SAG'));
  return `<div class="card"><h3>Forme sauvage <span class="r">${max-used}/${max} utilisation(s)</span></h3>
    ${max?`<div class="pips" style="margin-bottom:10px">${Array.from({length:max},(_,i)=>`<button class="pip ${i<max-used?'full':'used'}" data-act="ws" data-arg="${i}"></button>`).join('')}</div>`:'<div class="muted">Disponible au niveau 2.</div>'}
    <div class="li"><span>Action</span><b class="ok">Action bonus · durée ${Math.max(1,Math.floor(S.level/2))} h</b></div>
    <div class="li"><span>FP maximum</span><b class="ok">${crMax()}${moon?' (Formes du cercle)':''} · vol ${S.level>=8?'autorisé':'interdit avant le niv 8'}</b></div>
    <div class="li"><span>CA minimum</span><b class="ok">${moon?(13+m('SAG'))+' (13 + SAG)':'—'}</b></div>
    <div class="li"><span>PV temporaires à la transformation</span><b class="ok">${moon?3*S.level+' (3 × niveau)':S.level}</b></div>
    <div class="li"><span>Formes connues</span><b class="${S.forms.length>formsMax()?'over':'ok'}">${S.forms.length}/${formsMax()}</b></div>
    <div class="small muted" style="margin-top:8px">Tu gardes tes PV, dés de vie, INT/SAG/CHA, aptitudes, langues, dons et maîtrises (le meilleur bonus s'applique). ${S.level>=18?'Incantation animale : tu peux lancer tes sorts.':'Pas d\'incantation, sauf tes sorts du Cercle de la Lune (poussière d\'étoile, rayon de lune, soins…).'} Ta Concentration et peau d'écorce continuent. Tu peux échanger une forme connue à chaque repos long.</div>
    ${S.level>=5?`<div class="sec2"><b class="small">Regain sauvage</b><div class="row" style="margin-top:4px">
      <button class="btn sm" data-act="regainWS" ${used<max||freeSlot<0?'disabled':''} title="Seulement s'il ne te reste aucune utilisation">Emplacement niv ${freeSlot+1||'—'} → +1 Forme sauvage</button>
      <button class="btn sm" data-act="regainSlot" ${used>=max||S.regainUsed?'disabled':''}>1 Forme sauvage → emplacement niv 1${S.regainUsed?' (déjà fait)':''}</button></div></div>`:''}
    ${S.level>=10?`<div class="sec2"><b class="small">Foulée sélène (${msMax-Math.min(S.moonStepUsed,msMax)}/${msMax})</b><div class="pips">${Array.from({length:msMax},(_,i)=>`<button class="pip ${i<msMax-S.moonStepUsed?'full':'used'}" data-act="moonStep" data-arg="${i}"></button>`).join('')}</div></div>`:''}
  </div>
  <div class="row" style="margin-bottom:12px"><button class="btn pri" data-act="beastsOpen">📖 Bestiaire — ajouter / changer une forme</button>${editing?'<button class="btn" data-act="addForm">+ Forme personnalisée</button>':''}</div>
  ${S.forms.map(formCard).join('')}
  <div class="small muted" style="margin-top:8px">Profils issus de ta liste « Monstres D&D 5 » (aidedd.org).</div>`;
}
function beastPanel(){
  const fd=shapeData(); if(!fd) return '';
  return `<div class="card shapebox"><h3>🐾 Sous forme de ${esc(fd.name)} <button class="btn sm" data-act="unshape">Reprendre forme</button></h3>
    <div class="row" style="gap:16px"><span>CA <b class="ok">${formAC(fd)}</b></span><span>Vitesse <b class="ok">${esc(fd.speed)}</b></span><span>PV <b class="ok">${S.hp.current}</b> +${S.hp.temp} temp.</span></div>
    ${fd.b?statRow(fd.b.st)+`<div class="block">${fd.b.ac_.map(para).join('')}${fd.b.tr.map(para).join('')}</div>`:`<div class="small">${esc(fd.attacks)}</div>`}
    <div class="small muted">${[S.level>=6?'Radiance lunaire : dégâts radiants possibles · +SAG aux JS de CON':'',S.level>=7&&S.choices.fury==='primal'?`Attaques primitives : +${S.level>=15?'2d8':'1d8'} élémentaire 1x/tour`:'',S.level>=14?'Radiance lunaire améliorée : +2d10 radiants 1x/tour':''].filter(Boolean).join(' · ')}</div>
  </div>`;
}

function tTraits(){
  const feats=classFeats().filter(f=>f.lv<=S.level);
  const P=S.personality;
  return `<div class="card"><h3>Capacités de classe <span class="r muted">automatiques selon le niveau</span></h3>
    ${editing?`<div class="ed" style="margin-bottom:8px"><label>Ordre primitif ${SEL('choices.order',[['Mage','Mage'],['Gardien','Gardien']])}</label>${S.level>=7?`<label>Fureur élémentaire ${SEL('choices.fury',[['potent','Incantation puissante'],['primal','Attaques primitives']])}</label>`:''}</div>`:''}
    ${feats.map(f=>`<div class="feat"><span class="ft">${esc(f.n)}</span><span class="lv">niv ${f.lv}</span><div class="fd">${esc(typeof f.d==='function'?f.d():f.d)}</div></div>`).join('')}
    ${S.asiLog.length?`<div class="feat"><span class="ft">Améliorations choisies</span><div class="fd">${S.asiLog.map(x=>`Niv ${x.lv} : ${esc(x.txt)}`).join('\n')}</div></div>`:''}
  </div>
  <div class="card"><h3>Traits d'espèce, dons & historique ${editing?'<button class="btn sm" data-act="addTrait">+ Ajouter</button>':''}</h3>
    ${S.traits.map((t,i)=>`<div class="feat">${editing?`<div class="ed"><label class="full">Titre ${I(`traits.${i}.title`)}</label><label class="full">Description ${I(`traits.${i}.desc`,{area:1,rows:4})}</label><div><button class="btn sm danger" data-act="del" data-arg="traits:${i}">${confirmKey===`traits:${i}`?'Confirmer ?':'Supprimer'}</button></div></div>`
      :`<div class="ft">${esc(t.title)}</div><div class="fd">${esc(t.desc)}</div>`}</div>`).join('')}
  </div>
  <div class="card"><h3>🎭 Personnalité</h3>
    ${[['trait','💬 Trait'],['ideal','⭐ Idéal'],['bond','❤️ Lien'],['flaw','⚠️ Défaut']].map(([k,l])=>`<div class="li" style="align-items:flex-start"><b style="min-width:90px">${l}</b><span style="flex:1">${editing?I('personality.'+k,{area:1,rows:2}):esc(P[k])}</span></div>`).join('')}
  </div>
  <div class="card"><h3>📖 Histoire</h3><div style="font-style:italic">${editing?I('personality.backstory',{area:1,rows:6}):`<span class="txt">${esc(P.backstory)}</span>`}</div></div>
  <div class="card"><h3>👁️ Apparence</h3>${curId==='antwan'?'<img class="appear" src="antwan.jpg" alt="Antwan, grung druide" onerror="this.remove()">':''}${editing?I('personality.appearance',{area:1,rows:3,ph:'Couleurs, taille, signes distinctifs…'}):(P.appearance?`<span class="txt">${esc(P.appearance)}</span>`:'<span class="muted">À compléter (mode Modifier).</span>')}</div>`;
}

const berriesLeft = () => (S.berries&&S.berries.exp>Date.now()) ? (+S.berries.n||0) : 0;
function hoursLeft(ts){ const mn=Math.floor((ts-Date.now())/6e4); if(mn<=0) return 'expirées'; const h=Math.floor(mn/60), r=mn%60; return (h?h+' h '+String(r).padStart(2,'0'):r+' min')+' restantes'; }
function consumables(){
  const K=S.kit, B=berriesLeft(), Fm=S.familiar;
  return `${(K.uses>0||S.equipment.some(e=>/trousse/i.test(e.name||''))||S.traits.some(t=>/guérisseur|healer/i.test(t.title||'')))?`<div class="card"><h3>💊 Trousse de soins <span class="r"><b class="${K.uses>0?'ok':'over'}">${K.uses}/${K.max}</b> utilisations</span></h3>
    <div class="pips" style="margin-bottom:8px">${Array.from({length:+K.max||10},(_,i)=>`<span class="pip ${i<K.uses?'full':'used'}" style="cursor:default"></span>`).join('')}</div>
    <div class="small">Médecin de guerre (action Utiliser) : la créature dépense un dé de vie, tu le lances + ${pb()} PV. Les 1 sont relancés (Relances de soins).</div>
    <div class="row" style="margin-top:8px">
      <label class="small">Dé de vie du blessé <select data-bind="kit.die" data-type="num">${[6,8,10,12].map(d=>`<option value="${d}" ${+K.die===d?'selected':''}>d${d}</option>`).join('')}</select></label>
      <button class="btn sm pri" data-act="medic" data-arg="ally" ${K.uses>0?'':'disabled'}>Soigner un allié</button>
      <button class="btn sm" data-act="medic" data-arg="me" ${K.uses>0&&S.hdSpent<S.level?'':'disabled'}>Me soigner (mon d${hitDie()})</button>
      <button class="btn sm" data-act="kitRefill">Nouvelle trousse</button>
    </div>
  </div>
  `:''}${(B||S.spells.some(x=>x.name==='baies nourricières'))?`<div class="card"><h3>🫐 Baies nourricières <span class="r">${B?`<b class="ok">${B}</b> baie(s) · ${hoursLeft(S.berries.exp)}`:'<span class="muted">aucune</span>'}</span></h3>
    ${B?`<div class="pips" style="margin-bottom:8px">${Array.from({length:10},(_,i)=>`<span class="pip ${i<B?'full':'used'}" style="cursor:default"></span>`).join('')}</div>`:''}
    <div class="row">
      <button class="btn sm pri" data-act="berryEat" data-arg="me" ${B?'':'disabled'}>Manger (+1 PV)</button>
      <button class="btn sm" data-act="berryEat" data-arg="ally" ${B?'':'disabled'}>Donner à un allié</button>
      <button class="btn sm" data-act="berryCast">Lancer le sort (10 baies)</button>
    </div>
  </div>`:''}
  <div class="card"><div class="row" style="justify-content:space-between"><span>🐾 Familier : ${Fm.active?`<b class="ok">${esc(famName())}</b> présent`:'<span class="muted">absent</span>'}</span><button class="btn sm" data-act="tab" data-arg="fam">Voir sa fiche ▸</button></div></div>`;
}
const FAM_LIST=['Araignée','Belette','Chat','Chauve-souris','Chouette','Corbeau','Faucon','Grenouille','Lézard','Pieuvre','Rat'];
let famAll=false;
const famBeast = () => S.familiar&&S.familiar.ref ? BEAST(S.familiar.ref) : null;
const famName = () => { const b=famBeast(); return (S.familiar.nick?S.familiar.nick+' — ':'')+(b?b.n:(S.familiar.form||'Familier')); };
const famMax = () => { const b=famBeast(); return b?(parseInt(b.hp,10)||1):0; };
function tFam(){
  const F=S.familiar, b=famBeast(), max=famMax(), cur=Math.min(+F.hpCur||0,max);
  const list=BEASTS.filter(x=>famAll ? (x.cr==='0'&&x.t.startsWith('Bête')) : FAM_LIST.includes(x.n)).sort((a,c)=>a.n.localeCompare(c.n,'fr'));
  return `<div class="card"><h3>🦉 Familier <span class="r">${F.active?`<b class="ok">présent</b> <span class="muted">via ${esc(F.via)}</span>`:'<span class="muted">absent</span>'}</span></h3>
    <div class="row">${F.active?'<button class="btn sm" data-act="famOff">Renvoyer</button>':'<button class="btn sm pri" data-act="famCast">Invoquer (appel de familier)</button><button class="btn sm" data-act="famOn">Marquer présent</button>'}</div>
    <div class="small muted" style="margin-top:8px">Compagnon sauvage : action Magie, 1 emplacement ou 1 Forme sauvage, sans composante matérielle. Le familier est une Fée et disparaît au repos long ou à 0 PV.</div>
  </div>
  ${b?`<div class="card" style="border-color:#8fd0f0"><h3>${esc(b.n)} <span class="r"><span class="tag src">FP ${esc(b.cr)}</span></span></h3>
    <div class="ed" style="margin-bottom:8px"><label>Nom du familier ${I('familiar.nick',{ph:'ex. Plouf'})}</label></div>
    <div class="row" style="gap:16px"><span>CA <b class="ok">${b.acn}</b></span><span>PV <b class="${cur<=max/3?'over':'ok'}">${cur}</b> / ${max}</span><span>Vitesse <b class="ok">${esc(b.sp)}</b></span></div>
    <div class="bar"><i class="${cur<=max/3?'low':''}" style="width:${max?cur/max*100:0}%"></i></div>
    <div class="row"><input id="famAmt" class="amt" type="number" min="0" placeholder="0"><button class="btn sm danger" data-act="famDmg">− Dégâts</button><button class="btn sm" data-act="famHeal">+ Soins</button><button class="btn sm" data-act="famFull">PV max</button></div>
    ${blockHTML(b)}
    <div class="feat" style="margin-top:10px"><div class="ft">Règles du familier</div><div class="fd">• Lien télépathique jusqu'à 100 ft ; par une action bonus, tu vois et entends par ses sens.
• Il joue sa propre Initiative. Il ne peut pas attaquer, mais peut faire d'autres actions (Aider, Se cacher, Esquiver…).
• Il peut délivrer tes sorts de contact (soins…) comme s'il les lançait.
• À 0 PV il disparaît ; tu peux le rappeler en relançant le sort.</div></div>
    <div class="ed"><label class="full">Notes ${I('familiar.notes',{ph:'Ordres, personnalité…'})}</label></div>
  </div>`:''}
  <div class="card"><h3>${b?'Changer de forme':'Choisir une forme'} <span class="r"><button class="btn sm ${famAll?'on':''}" data-act="famAllT">${famAll?'Toutes les bêtes FP 0 (accord du MJ)':'Formes du sort'}</button></span></h3>
    ${list.map(x=>`<div class="item" style="padding:8px 12px"><div class="atk"><div>
      <div class="nm" style="font-size:16px">${esc(x.n)}${F.ref===x.n?' <span class="tag r">actuelle</span>':''}</div>
      <div class="form-ac">CA ${x.acn} · PV ${esc(x.hp)} · ${esc(x.sp)}</div>
      <div class="small muted">${esc(x.se)}</div></div>
      ${F.ref===x.n?'':`<button class="btn sm" data-act="famPick" data-arg="${esc(x.n)}">Choisir</button>`}</div>
      <details><summary>Profil</summary>${blockHTML(x)}</details></div>`).join('')}
  </div>`;
}
const PRINT_CSS=`.sheet{background:#fff;color:#1b1b1b;font-family:Georgia,serif;font-size:11.5px;line-height:1.35;padding:18px 22px;border-radius:6px}
h1{font-family:Cinzel,Georgia,serif;font-size:26px;margin:0;letter-spacing:2px;color:#1e3d14}
h2{font-family:Cinzel,Georgia,serif;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;border-bottom:1.5px solid #2d5a1b;color:#2d5a1b;margin:12px 0 5px;padding-bottom:2px}
.top{display:flex;gap:14px;align-items:center}.top img{width:84px;height:84px;border-radius:8px;object-fit:cover;border:2px solid #2d5a1b}
.sub{color:#444}.g{display:grid;gap:6px}.g6{grid-template-columns:repeat(6,1fr)}.g8{grid-template-columns:repeat(8,1fr)}.g2{grid-template-columns:1fr 1fr;gap:14px}.g3{grid-template-columns:1fr 1fr 1fr;gap:10px}
.box{border:1.2px solid #2d5a1b;border-radius:6px;text-align:center;padding:4px 2px}.box b{display:block;font-size:16px}.box span{font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:#555}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:2px 4px;text-align:left;vertical-align:top}th{font-size:10px;text-transform:uppercase;color:#555}
.k{font-weight:bold}.mut{color:#666}.p{margin:3px 0}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid #2d5a1b;margin-right:4px}.dot.on{background:#2d5a1b}
.lines{border-bottom:1px solid #bbb;height:16px}
@media print{body{margin:0}.sheet{padding:0}h2{break-after:avoid}.avoid{break-inside:avoid}}`;
function printBody(){
  const P=S.personality, sl=slotsAt();
  const spells=S.spells.filter(x=>x.always||x.prep||(+x.lvl||0)===0).sort((a,b)=>(+a.lvl||0)-(+b.lvl||0)||a.name.localeCompare(b.name,'fr'));
  const feats=classFeats().filter(f=>f.lv<=S.level);
  const fb=famBeast();
  return `<div class="sheet">
  <div class="top">${portraitOK()?'<img src="@@PORTRAIT@@" alt="">':''}<div><h1>${esc(S.name)}</h1>
    <div class="sub">${esc(S.species)} · ${esc(S.cls)} ${esc(S.subclass)} · Niveau ${S.level} · ${(+S.xp||0).toLocaleString('fr-FR')} XP</div>
    <div class="sub">Historique : ${esc(S.background)} · ${esc(S.alignment)} · Taille ${esc(S.size)}</div></div></div>
  <h2>Combat</h2>
  <div class="g g8">${[['CA',ac()],['Initiative',fmt(m('DEX')+(+S.initMisc||0)-exP())],['Vitesse',speedTxt(S.speed)],['PV max',hpMax()],['Dés de vie',S.level+'d'+hitDie()],['Maîtrise',fmt(pb())],['Perc. passive',passive()],['DD / att. sorts',spellDC()+' / '+fmt(spellAtk())]].map(([l,v])=>`<div class="box"><b style="${String(v).length>8?'font-size:10px':''}">${esc(v)}</b><span>${l}</span></div>`).join('')}</div>
  <div class="g g3" style="margin-top:6px"><div>PV actuels : <span class="lines" style="display:inline-block;width:60px"></span></div><div>PV temporaires : <span class="lines" style="display:inline-block;width:60px"></span></div><div>Épuisement : ${S.exhaustion||0}</div></div>
  <h2>Caractéristiques & jets de sauvegarde</h2>
  <div class="g g6">${SK.map(k=>`<div class="box"><span>${SL[k]}</span><b>${fmt(m(k))}</b><div>${S.stats[k]}</div><div style="font-size:10px">JS ${fmt(saveVal(k))}${S.saves[k]?' ●':''}</div></div>`).join('')}</div>
  <div class="g g2">
    <div class="avoid"><h2>Compétences</h2><table>${S.skills.map(x=>`<tr><td><span class="dot ${x.prof||x.exp?'on':''}"></span>${esc(x.name)} <span class="mut">(${x.stat})</span></td><td style="text-align:right" class="k">${fmt(skillVal(x))}</td></tr>`).join('')}</table></div>
    <div><h2>Attaques</h2><table><tr><th>Nom</th><th>Toucher</th><th>Dégâts</th><th>Notes</th></tr>${S.attacks.map(a=>`<tr><td class="k">${esc(a.name)}</td><td>${fmt(atkHit(a))}</td><td>${esc(atkDmg(a))}</td><td class="mut">${esc(a.type)}${a.notes?' · '+esc(a.notes):''}</td></tr>`).join('')}</table>
      <h2>Maîtrises & langues</h2>${[['Armures','armor'],['Armes','weapons'],['Outils','tools'],['Langues','languages']].map(([l,k])=>`<div class="p"><span class="k">${l} :</span> ${esc(S.profs[k])}</div>`).join('')}
      <h2>Forme sauvage</h2><div class="p">${wsMax()} utilisations · FP max ${crMax()} · CA min ${13+m('SAG')} · +${S.level>=3?3*S.level:S.level} PV temp. · ${Math.max(1,Math.floor(S.level/2))} h</div>
      <table>${S.forms.map(f=>{ const fd=formData(f); return `<tr><td class="k">${esc(fd.name)}</td><td>FP ${esc(fd.cr)}</td><td>CA ${S.level>=3?formAC(fd):fd.ac}</td><td class="mut">${esc(fd.speed)}</td></tr>`; }).join('')}</table>
      ${fb?`<h2>Familier</h2><div class="p"><span class="k">${esc(famName())}</span> · CA ${fb.acn} · PV ${famMax()} · ${esc(fb.sp)}</div>`:''}
    </div>
  </div>
  <h2>Sorts — SAG · DD ${spellDC()} · attaque ${fmt(spellAtk())} · emplacements ${sl.map((t,i)=>`niv ${i+1} : ${'◇'.repeat(t)}`).join(' · ')}</h2>
  <table><tr><th>Niv</th><th>Sort</th><th>Incant.</th><th>Portée</th><th>Durée</th><th>Effet</th></tr>${spells.map(x=>`<tr class="avoid"><td>${+x.lvl||0}</td><td class="k">${esc(x.name)}${x.c?' (C)':''}${x.r?' (R)':''}${x.always?' ★':''}</td><td>${esc(x.cast)}</td><td>${esc(x.range)}</td><td>${esc(x.dur)}</td><td class="mut">${esc(x.eff)}</td></tr>`).join('')}</table>
  <div class="mut" style="font-size:10px">★ toujours préparé · C concentration · R rituel</div>
  <h2>Aptitudes & traits</h2>
  ${feats.map(f=>`<div class="p avoid"><span class="k">${esc(f.n)}.</span> ${esc(typeof f.d==='function'?f.d():f.d)}</div>`).join('')}
  ${S.traits.map(t=>`<div class="p avoid"><span class="k">${esc(t.title)}.</span> ${esc(t.desc).replace(/\n+/g,' ')}</div>`).join('')}
  <div class="g g2">
    <div class="avoid"><h2>Équipement</h2>${INV_CATS.map(([k,l])=>{ const L=S.equipment.filter(e=>(e.cat||autoCat(e.name))===k); return L.length?`<div class="p"><span class="k">${esc(l.replace(/^\S+\s/,''))} :</span> ${L.map(e=>(e.qty>1?e.qty+' × ':'')+esc(e.name)+(e.eq?' ★':'')).join(', ')}</div>`:''; }).join('')}
      <div class="p" style="margin-top:4px"><span class="k">Pièces :</span> ${['pc','pa','pe','po','pp'].map(k=>(+S.coins[k]||0)+' '+k).join(' · ')}</div>
      <div class="p"><span class="k">Trousse de soins :</span> ${S.kit.uses}/${S.kit.max}</div></div>
    <div class="avoid"><h2>Personnalité</h2>${[['Trait','trait'],['Idéal','ideal'],['Lien','bond'],['Défaut','flaw']].map(([l,k])=>`<div class="p"><span class="k">${l} :</span> ${esc(P[k])}</div>`).join('')}
      ${P.appearance?`<div class="p"><span class="k">Apparence :</span> ${esc(P.appearance)}</div>`:''}</div>
  </div>
  <h2>Histoire</h2><div class="p" style="font-style:italic">${esc(P.backstory)}</div>
  </div>`;
}
function printDoc(){
  const body=m2ft(printBody()).split('@@PORTRAIT@@').join(portraitOK()?esc(portraitSrc()):'');
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(S.name)} — fiche de personnage</title>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:12mm}body{background:#fff;margin:0}${PRINT_CSS}</style></head>
<body>${body}<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),400));<\/script></body></html>`;
}
let restBack=null, invOpen=null, invSort='nom', newItemCat='auto';
function invCard(){
  if(!invOpen){ invOpen={}; INV_CATS.forEach(([k])=>invOpen[k]=true); }
  const items=S.equipment.map((e,i)=>[e,i]);
  const total=S.equipment.reduce((a,e)=>a+(+e.qty||0),0);
  const sorter=(a,b)=> invSort==='qte' ? (+b[0].qty||0)-(+a[0].qty||0) : invSort==='eq' ? ((b[0].eq?1:0)-(a[0].eq?1:0))||a[0].name.localeCompare(b[0].name,'fr') : a[0].name.localeCompare(b[0].name,'fr');
  const cats=INV_CATS.map(([k,l])=>{ const L=items.filter(([e])=>(e.cat||autoCat(e.name))===k).sort(sorter); return [k,l,L]; });
  return `<div class="card"><h3>Équipement <span class="r muted">${S.equipment.length} objets · ${total} au total</span></h3>
    <div class="row" style="margin-bottom:8px">
      <span class="small muted">Trier :</span>${[['nom','A→Z'],['qte','Quantité'],['eq','Équipés d\'abord']].map(([k,l])=>`<button class="btn sm ${invSort===k?'on':''}" data-act="invSortSet" data-arg="${k}">${l}</button>`).join('')}
      <span style="flex:1"></span><button class="btn sm" data-act="invAll" data-arg="1">Tout ouvrir</button><button class="btn sm" data-act="invAll" data-arg="">Tout fermer</button>
    </div>
    ${cats.map(([k,l,L])=>`<details class="invcat" data-cat="${k}" ${invOpen[k]?'open':''}>
      <summary><span>${l}</span><span class="muted small">${L.length?L.length+' objet'+(L.length>1?'s':''):'vide'}${L.some(([e])=>e.eq)?' · '+L.filter(([e])=>e.eq).length+' équipé(s)':''}</span></summary>
      ${L.length?`<div class="invlist">${L.map(([e,i])=>`<div class="invrow ${e.eq?'eqrow':''}">
        <button class="eqbtn ${e.eq?'on':''}" data-act="invEq" data-arg="${i}" title="${e.eq?'Équipé — cliquer pour ranger':'Marquer comme équipé / porté'}">${e.eq?'★':'☆'}</button>
        ${I(`equipment.${i}.qty`,{num:1,cls:'q'})}
        ${I(`equipment.${i}.name`,{cls:'nm'})}
        <select data-bind="equipment.${i}.cat" class="catsel" title="Déplacer vers une autre catégorie">${INV_CATS.map(([c,cl])=>`<option value="${c}" ${(e.cat||autoCat(e.name))===c?'selected':''}>${cl}</option>`).join('')}</select>
        <button class="btn sm danger delbtn" data-act="del" data-arg="equipment:${i}" title="Supprimer">${confirmKey===`equipment:${i}`?'OK ?':'×'}</button>
      </div>`).join('')}</div>`:'<div class="small muted" style="padding:4px 12px 10px">Rien ici pour l\'instant.</div>'}
    </details>`).join('')}
    <div class="row" style="margin-top:12px"><input id="newItem" type="text" placeholder="Nouvel objet…" style="flex:1;min-width:150px" value="${esc(newItemText)}">
      <select id="newItemCat"><option value="auto" ${newItemCat==='auto'?'selected':''}>Catégorie auto</option>${INV_CATS.map(([c,cl])=>`<option value="${c}" ${newItemCat===c?'selected':''}>${esc(cl)}</option>`).join('')}</select>
      <button class="btn" data-act="addItem">+ Ajouter</button></div>
    <div class="small muted" style="margin-top:4px">☆/★ : objet équipé ou porté. Change la catégorie d'un objet avec son menu.</div>
  </div>`;
}
function tInv(){
  return consumables()+`<div class="card"><h3>Pièces</h3><div class="coins">
    ${[['pc','PC'],['pa','PA'],['pe','PE'],['po','PO'],['pp','PP']].map(([k,l])=>`<div class="coin"><span>${l}</span>${I('coins.'+k,{num:1})}</div>`).join('')}
  </div></div>
  ${invCard()}
  <div class="card"><h3>Objets magiques harmonisés (max 3)</h3>
    ${[0,1,2].map(i=>`<div style="margin-bottom:6px">◇ ${I('attune.'+i,{style:'width:calc(100% - 24px)',ph:'—'})}</div>`).join('')}
  </div>`;
}

/* Bibliothèque : toute la base de règles, consultable et cherchable */
let biblio={cat:'sorts',q:'',lim:40,niv:''};
function tBiblio(){
  if(!BDD.pret) return `<div class="card"><h3>📚 Bibliothèque</h3><div class="muted">${typeof sbUser!=='undefined'&&sbUser?(BDD.charge?'Téléchargement de la base de règles…':'La base de règles n\'est pas encore chargée.')+' <button class="btn sm" data-act="bddMaj">Télécharger</button>':'Connecte-toi à ton compte (Carnet → Réglages) pour télécharger la base de règles. Elle restera ensuite disponible hors ligne sur cet appareil.'}${BDD.erreur?`<div class="warnbox">${esc(BDD.erreur)}</div>`:''}</div></div>`;
  const q=bddNorm(biblio.q);
  let L=q? BIBLIO_CATS.flatMap(([c])=>biblioEntrees(c)) : biblioEntrees(biblio.cat);
  if(q) L=L.filter(e=>bddNorm(bddNom(e)).includes(q)||bddNorm(e.nom_en).includes(q)||(e.autres_noms||[]).some(n=>bddNorm(n).includes(q)));
  if(!q&&biblio.cat==='sorts'&&biblio.niv!=='') L=L.filter(e=>String(+e.niveau||0)===biblio.niv);
  if(q) L.sort((a,b)=>(bddNorm(bddNom(a)).startsWith(q)?0:1)-(bddNorm(bddNom(b)).startsWith(q)?0:1)||String(bddNom(a)).localeCompare(bddNom(b),'fr'));
  else if(biblio.cat!=='sorts') L.sort((a,b)=>String(bddNom(a)).localeCompare(bddNom(b),'fr'));
  else L.sort((a,b)=>(+a.niveau||0)-(+b.niveau||0)||String(a.nom).localeCompare(b.nom,'fr'));
  const n=L.length, shown=L.slice(0,biblio.lim), catLib=c=>(BIBLIO_CATS.find(x=>x[0]===c||c.startsWith(x[0]+'_'))||[,''])[1];
  return `<div class="card"><h3>📚 Bibliothèque <span class="r muted small">${BDD.maj?'mise à jour le '+new Date(BDD.maj).toLocaleDateString('fr-FR'):''}</span></h3>
    <input data-bq type="text" placeholder="Chercher dans toute la base (français ou anglais)…" value="${esc(biblio.q)}" style="width:100%">
    ${q?'':`<div class="chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">${BIBLIO_CATS.filter(([c])=>biblioEntrees(c).length).map(([c,l])=>`<button class="btn sm ${biblio.cat===c?'on':''}" data-act="biblioCat" data-arg="${c}">${l} <span class="muted">${biblioEntrees(c).length}</span></button>`).join('')}</div>`}
    ${!q&&biblio.cat==='sorts'?`<div class="tabs" style="margin-top:8px">${['',0,1,2,3,4,5,6,7,8,9].map(l=>`<button class="${biblio.niv===String(l)?'act':''}" data-act="biblioNiv" data-arg="${l}">${l===''?'Tous':l===0?'Mineurs':'Niv '+l}</button>`).join('')}</div>`:''}
    <div class="muted small" style="margin-top:8px">${n} résultat${n>1?'s':''}</div></div>
  ${shown.map(e=>`<details class="card biblio-e"><summary><b>${esc(nomAvecVO(bddNom(e),e._cat&&e._cat.startsWith('equipement_babioles')?'':e.nom_en))}</b>${q?` <span class="tag src">${esc(catLib(e._cat))}</span>`:''}<div class="muted small">${esc(biblioSousTitre(e))}</div></summary><div class="biblio-d">${biblioDetail(e)}</div></details>`).join('')}
  ${n>shown.length?`<div class="row" style="justify-content:center"><button class="btn" data-act="biblioPlus">Afficher plus (${n-shown.length} restants)</button></div>`:''}`;
}
function tNotes(){
  return `<div class="card"><h3>Notes de session <button class="btn sm pri" data-act="addNote">+ Nouvelle note</button></h3>
  ${S.notes.length?'':'<div class="muted">Aucune note. Ajoute PNJ, quêtes, indices, butin…</div>'}
  ${S.notes.map((n,i)=>`<div class="note">
    <div class="hd">${I(`notes.${i}.date`,{cls:'d',ph:'Date'})}${I(`notes.${i}.title`,{cls:'t',ph:'Titre'})}
      <button class="btn sm danger" data-act="del" data-arg="notes:${i}">${confirmKey===`notes:${i}`?'Confirmer ?':'×'}</button></div>
    ${I(`notes.${i}.body`,{area:1,rows:5,ph:'Ce qui s\'est passé…'})}
  </div>`).join('')}</div>`;
}

function tOpts(){
  return `<div class="card"><h3>Sauvegarde</h3>
    <div class="li"><span>État</span><span class="sync ${STANDALONE&&status==='offline'?'online':status}"><i></i> ${statusText()}</span></div>
    ${typeof SB!=='undefined'&&SB?(sbUser?`<div class="li"><span>Compte</span><span>👤 ${esc(sbUser.email||'Mon compte')}</span></div>
    <div class="row" style="margin-top:8px;justify-content:flex-end"><button class="btn sm danger" data-auth="logout">${logoutArmed?'Confirmer la déconnexion ?':'Se déconnecter'}</button></div>`:`<div class="li"><span>Compte</span><button class="btn sm pri" data-auth="login">Se connecter / créer un compte</button></div>`)+`
    <div class="small muted" style="margin-top:6px">${sbUser?'Tes personnages sont enregistrés en ligne et synchronisés entre tes appareils.':'Connecte-toi pour retrouver tes personnages sur ton téléphone et ton PC.'}</div>
    <div class="li" style="margin-top:8px"><span>Base de règles</span><span class="small">${BDD.pret?`${Object.values(BDD.cats).reduce((n,l)=>n+l.length,0)} entrées · ${BDD.maj?new Date(BDD.maj).toLocaleDateString('fr-FR'):''}`:'non téléchargée'}</span></div>
    ${sbUser?`<div class="row" style="margin-top:6px;justify-content:flex-end"><button class="btn sm" data-act="bddMaj" ${BDD.charge?'disabled':''}>${BDD.charge?'Téléchargement…':'Mettre à jour la base'}</button></div>`:''}`:''}
    <div class="small muted" style="margin-top:6px;${typeof sbUser!=='undefined'&&sbUser?'display:none':''}">${STANDALONE?'Chaque modification est enregistrée automatiquement sur cet appareil (dans le navigateur / l\'application). Pour passer d\'un appareil à l\'autre, utilise Exporter puis Importer plus bas. Pense à exporter de temps en temps : c\'est ta sauvegarde.':'La fiche est enregistrée en ligne automatiquement et se synchronise entre tes appareils. Si tu la partages (bouton Partager de la page), les personnes en lecture seule la voient sans pouvoir la modifier.'}</div>
  </div>
  <div class="card" style="display:none"><h3>Niveau</h3>
    ${(()=>{ const n=(S.lvlHist||[]).length+(S.prev?1:0); return `<div class="row"><button class="btn warn" data-act="lvlUndo" ${n&&!readOnly?'':'disabled'}>↶ Redescendre au niveau ${Math.max(1,S.level-1)}</button>
    <span class="small muted">${n?`${n} montée(s) de niveau annulable(s), une à la fois (jusqu'au niveau ${S.level-n}). Tes PV, caractéristiques, dons et sorts du cercle de chaque niveau sont retirés ; le reste (inventaire, notes, journal) est gardé.`:'Aucune montée de niveau enregistrée.'}</span></div>`; })()}
    <div class="ed" style="margin-top:10px"><label>XP actuels ${I('xp',{num:1})}</label></div>
  </div>
  <div class="card"><h3>Personnages</h3><div class="row"><button class="btn pri" data-act="charsOpen">${ic('users',16)}Gérer les personnages</button><span class="small muted">${roster.length||1} personnage(s) · ouvert : ${esc(S.name)}</span></div></div>
  <div class="card"><h3>Installer la fiche</h3>
    ${pwaPrompt?`<div class="row" style="margin-bottom:8px"><button class="btn pri" data-act="pwaInstall">${ic('up',16)}Installer l'application sur cet appareil</button></div>`:''}
    ${deskState==='available'?`<div class="row"><button class="btn pri" data-act="appInstall">${ic('up',16)}Installer comme application sur cet ordinateur</button></div>`:deskState==='installed'?'<div class="ok">Application déjà installée sur cet ordinateur.</div>':''}
${STANDALONE?`<div class="small muted" style="margin-top:8px"><b class="ok">Android :</b> Chrome → menu ⋮ → « Installer l'application » (ou « Ajouter à l'écran d'accueil »).<br><b class="ok">Windows :</b> Edge ou Chrome → icône d'installation à droite de la barre d'adresse (ou menu → Applications → Installer).<br>Tes personnages restent sur chaque appareil : utilise Exporter / Importer ci-dessous pour les transférer.</div>`:`    <div class="small muted" style="margin-top:8px"><b class="ok">Windows / Mac :</b> ouvre la fiche dans l'application Claude pour ordinateur, puis « Installer comme app » (bouton ci-dessus, ou menu de l'artefact). Elle aura sa propre fenêtre et son icône.<br>
    <b class="ok">iPhone :</b> Safari → bouton Partager → « Sur l'écran d'accueil ». <b class="ok">Android :</b> Chrome → menu ⋮ → « Ajouter à l'écran d'accueil ». Tu dois être connecté à Claude ; la fiche se synchronise entre tous tes appareils.</div>`}
  </div>
  <div class="card"><h3>🖨 Version imprimable</h3>
    <div class="row"><button class="btn pri" data-act="printOpen">Voir la fiche imprimable</button></div>
    <div class="small muted" style="margin-top:6px">Aperçu sur fond blanc, puis téléchargement d'un fichier à ouvrir et imprimer (ou enregistrer en PDF).</div>
  </div>
  <div class="card"><h3>Portrait</h3>
    <div class="row"><label class="btn">📷 Choisir une image<input type="file" id="portraitFile2" accept="image/*" style="display:none"></label>${portrait?'<button class="btn sm danger" data-act="portraitDel">Revenir au portrait d\'origine</button>':''}</div>
    <div class="small muted" style="margin-top:6px">L'image est réduite (320 px) et enregistrée avec la fiche. Tu peux aussi cliquer sur le portrait en haut.</div>
  </div>
  <div class="card"><h3>Sauvegarde de tous les personnages</h3>
    <div class="row"><button class="btn pri" data-act="exportAll">⬇ Exporter (fichier)</button><button class="btn" data-act="importAllPick">⬆ Importer un fichier</button><input type="file" id="importAllFile" accept=".json,application/json" style="display:none"></div>
    <div class="small muted" style="margin-top:6px">L'export contient tous tes personnages et leurs portraits. Importe-le sur un autre appareil (ou dans l'application) pour les retrouver ; un personnage déjà présent est remplacé par celui du fichier.</div>
  </div>
  <div class="card"><h3>Copie de sécurité</h3>
    <div class="row"><button class="btn" data-act="copyJson">📋 Copier la fiche (JSON)</button></div>
    <div class="small muted" style="margin:8px 0 4px">Importer : colle un JSON copié précédemment puis valide.</div>
    <textarea id="importBox" rows="4" placeholder='{"name":"…", …}'>${esc(importText)}</textarea>
    <div class="row" style="margin-top:6px"><button class="btn warn" data-act="importJson" ${readOnly?'disabled':''}>${confirmKey==='import'?'Confirmer le remplacement ?':'Importer et remplacer'}</button></div>
  </div>`;
}

