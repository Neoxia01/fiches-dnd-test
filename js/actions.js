/* Actions déclenchées par les boutons */
"use strict";
/* ================= ACTIONS ================= */
function amt(src){ const el=document.getElementById(src==='mini'?'miniAmt':'hpAmt'); const v=parseInt(el&&el.value,10); return isNaN(v)||v<0?0:v; }
const A = {
  tab(a){ const t=resolveTab(a); if(location.hash!=='#'+t){ tab=t; location.hash=t; render(); window.scrollTo({top:0}); return; } tab=t; confirmKey=null; render(); window.scrollTo({top:0}); },
  subSet(a){ if(SUBS[tab]&&SUBS[tab].some(x=>x[0]===a)){ sub[tab]=a; } else { for(const k in SUBS) if(SUBS[k].some(x=>x[0]===a)){ tab=k; sub[k]=a; if(location.hash!=='#'+k) location.hash=k; } } confirmKey=null; render(); window.scrollTo({top:0}); },
  toggleEdit(){ if(readOnly) return; editing=!editing; confirmKey=null; render(); },
  insp(){ S.inspiration=!S.inspiration; commit(); },
  dmg(src){ let d=amt(src); if(!d) return toast('Indique un nombre de PV.'); const orig=d;
    const t=Math.min(S.hp.temp,d); S.hp.temp-=t; d-=t; S.hp.current=Math.max(0,S.hp.current-d);
    let msg=`−${orig} PV${t?` (${t} absorbés par les PV temp.)`:''}`;
    if(S.conc){ S.lastDC=Math.min(30,Math.max(10,Math.floor(orig/2))); msg+=` · Concentration : JS CON DD ${S.lastDC} (bouton 🎲 en haut)`; }
    if(S.hp.current===0) msg+=' · À terre ! Jets contre la mort.';
    commit(msg); },
  heal(src){ const h=amt(src); if(!h) return toast('Indique un nombre de PV.'); if(S.hp.current===0) S.death={s:0,f:0}; S.hp.current=Math.min(hpMax(),S.hp.current+h); commit(`+${h} PV`); },
  temp(src){ const h=amt(src); if(!h) return toast('Indique le nombre de PV temporaires à ajouter.'); const before=+S.hp.temp||0; S.hp.temp=before+h; commit(`+${h} PV temporaires → ${S.hp.temp}`); },
  tempClear(){ S.hp.temp=0; commit('PV temporaires retirés.'); },
  hd(){ if(S.hdSpent>=S.level) return; const roll=r(hitDie()), g=Math.max(0,roll+m('CON')); S.hdSpent++; S.hp.current=Math.min(hpMax(),S.hp.current+g); commit(`Dé de vie : 🎲 ${roll} ${fmt(m('CON'))} = +${g} PV`); },
  shortRest(){ const had=S.wsUsed>0; S.wsUsed=Math.max(0,S.wsUsed-1);
    classRes().forEach(x=>{ if(x.reset==='court') S.res[x.k]=0; else if(x.reset==='court1') S.res[x.k]=Math.max(0,(+S.res[x.k]||0)-1); });
    if(CL()&&CL().cast==='pact') S.slotsUsed={}; commit('Repos court'+(had?' : +1 Forme sauvage':'')+'. Dépense tes dés de vie si besoin.'); },
  longRest(extra,keepFam){ S.res={}; S.combat={on:false,round:0,effects:[]}; S.turn={a:false,b:false,r:false}; S.hp.current=hpMax(); S.hp.temp=0; S.slotsUsed={}; S.wsUsed=0; S.hdSpent=0; S.death={s:0,f:0}; S.conc=''; S.shape=''; S.regainUsed=false; S.moonStepUsed=0;
    let msg='Repos long : tout est restauré.';
    if(!isGrung()){ if(S.exhaustion>0){ S.exhaustion--; msg+=' −1 épuisement.'; } }
    else if(S.bath){ if(S.exhaustion>0){ S.exhaustion--; msg+=' Bain pris : −1 épuisement.'; } else msg+=' Bain pris ✓.'; if(!S.wp.avail){ S.wp.avail=true; msg+=' Poison d\'arme récupéré.'; } }
    else { S.exhaustion=Math.min(6,(+S.exhaustion||0)+1); msg+=` ⚠️ Pas de bain aujourd'hui : +1 épuisement (niveau ${S.exhaustion}).`; }
    S.wp.active=false; S.bath=false; if(S.familiar.active&&!keepFam&&/Forme sauvage|emplacement/.test(S.familiar.via||'')){ S.familiar.active=false; msg+=' Le familier (Fée) disparaît.'; }
    if(typeof extra==='string') msg+=extra;
    if(S.berries&&S.berries.n>0&&S.berries.exp<=Date.now()){ S.berries.n=0; msg+=' Baies expirées.'; }
    commit(msg+' Pense au bain de demain 💧'); },
  bath(){ S.bath=!S.bath; commit(S.bath?'💧 Bain du jour pris.':''); },
  exh(a){ S.exhaustion=Math.max(0,Math.min(6,(+S.exhaustion||0)+(+a))); commit(S.exhaustion>=6?'💀 Épuisement 6 : mort.':''); },
  cond(c){ const i=S.conditions.indexOf(c); if(i>=0){ S.conditions.splice(i,1); addLog(`État terminé : ${c}`); } else { S.conditions.push(c); addLog(`État : ${c}`); } commit(); },
  wpApply(){ if(!S.wp.avail) return; S.wp.avail=false; S.wp.active=true; addEffect('Poison d\'arme',10,'poison'); commit('🧪 Arme enduite de poison : +1d4 poison (JS CON DD 12) pendant 1 minute.'); },
  wpEnd(){ S.wp.active=false; S.combat.effects=S.combat.effects.filter(e=>e.kind!=='poison'); commit('Le poison a séché.'); },
  wpReset(){ S.wp.avail=true; commit(); },
  favT(i){ const x=S.spells[+i]; if(!x) return; x.fav=!x.fav; commit(); },
  invEq(i){ const e=S.equipment[+i]; if(!e) return; e.eq=!e.eq; commit(`🎒 ${e.name} : ${e.eq?'équipé':'rangé'}`); },
  invSortSet(k){ invSort=k; render(); },
  invAll(a){ INV_CATS.forEach(([k])=>invOpen[k]=!!a); render(); },
  restOpen(){ modal={type:'rest',bath:!!S.bath,swapOut:'',swapIn:'',stay:false}; render(); },
  restDo(){ const M=modal; S.bath=!!M.bath; let extra='';
    if(M.swapOut!==''&&M.swapIn){ const i=+M.swapOut, old=S.forms[i]; if(old&&!S.forms.some(f=>f.ref===M.swapIn)){ S.forms[i]={ref:M.swapIn,notes:''}; extra+=` Forme échangée : ${formData(old).name} → ${M.swapIn}.`; } }
    modal=null; const keepFam=M.stay&&S.familiar.active; A.longRest(extra, keepFam); },
  medic(who){ const K=S.kit; if((+K.uses||0)<=0) return toast('Trousse de soins vide.');
    if(who==='me'){ if(S.hdSpent>=S.level) return toast('Plus de dé de vie à dépenser.'); }
    const die=who==='me'?hitDie():(+K.die||8); let r1=r(die), rr=''; if(r1===1){ const r2=r(die); rr=` (1 relancé → ${r2})`; r1=r2; }
    const g=r1+pb(); K.uses--;
    if(who==='me'){ S.hdSpent++; S.hp.current=Math.min(hpMax(),S.hp.current+g); }
    commit(`💊 Médecin de guerre${who==='me'?' sur '+S.name:''} : d${die} 🎲 ${r1}${rr} + ${pb()} = ${g} PV · trousse ${K.uses}/${K.max}`); },
  kitRefill(){ S.kit.uses=+S.kit.max||10; commit(`💊 Trousse de soins rechargée (${S.kit.uses}).`); },
  berryEat(who){ const n=berriesLeft(); if(!n) return toast('Plus de baies.'); S.berries.n=n-1;
    if(who==='me'){ S.hp.current=Math.min(hpMax(),S.hp.current+1); commit(`🫐 ${S.name} mange une baie : +1 PV (${S.berries.n} restantes)`); }
    else commit(`🫐 Baie donnée à un allié (+1 PV) — ${S.berries.n} restantes`); },
  berryCast(){ const i=S.spells.findIndex(s=>s.name==='baies nourricières'); if(i<0) return toast('Ajoute baies nourricières à tes sorts (onglet Sorts).'); A.cast(i); },
  famCast(){ const i=S.spells.findIndex(s=>s.name==='appel de familier'); if(i<0) return toast('Sort appel de familier introuvable.'); A.cast(i); },
  resPip(a){ const [k,i]=a.split(':'); const x=classRes().find(z=>z.k===k); if(!x) return; const used=+S.res[k]||0, left=x.max-used; S.res[k]= +i<left ? used+1 : Math.max(0,used-1); commit(); },
  resPool(a){ const [k,d]=a.split(':'); const x=classRes().find(z=>z.k===k); if(!x) return; S.res[k]=Math.max(0,Math.min(x.max,(+S.res[k]||0)+(+d))); commit(); },
  charsOpen(){ delete uiOther.species; delete uiOther.background; modal={type:'chars',mode:'blank',cls:'Guerrier',level:1,from:curId,name:'',st_FOR:10,st_DEX:10,st_CON:10,st_INT:10,st_SAG:10,st_CHA:10}; render(); },
  charOpen(id){ switchChar(id); },
  charDup(id){ modal={type:'chars',mode:'copy',from:id,name:((roster.find(x=>x.id===id)||{}).name||'')+' (copie)'}; render(); },
  async charDel(id){ if(confirmKey!=='cdel:'+id){ confirmKey='cdel:'+id; return render(); } confirmKey=null;
    const r=roster.find(x=>x.id===id); roster=roster.filter(x=>x.id!==id); cacheRoster();
    try{ localStorage.removeItem(sheetKey(id)); localStorage.removeItem(portKey(id)); }catch(e){}
    if(dbNS&&!readOnly){ try{ await dbNS.doc(sheetPath(id)).delete(); await dbNS.doc(portPath(id)).delete(); await rosterRef.set({list:roster}); }catch(e){ toast('Suppression en ligne impossible.'); } }
    if(id===curId){ await switchChar(roster[0].id); modal={type:'chars',mode:'blank',cls:'Guerrier',level:1,from:curId,name:''}; }
    render(); toast(`${r?r.name:'Personnage'} supprimé.`); },
  async charCreate(){ const M=modal; let data;
    if(M.mode==='copy'){ const src=M.from||curId;
      if(src===curId) data=clone(S); else { data=loadLocal(src); if(dbNS){ try{ const sn=await dbNS.doc(sheetPath(src)).get(); if(sn.exists&&sn.data().data) data=migrate(clone(sn.data().data)); }catch(e){} } }
      if(!data) return toast('Personnage source introuvable.');
      data.name=(M.name||'').trim()||data.name+' (copie)'; data.log=[]; data.lvlHist=[]; data.prev=null;
    } else {
      if(!(M.name||'').trim()) return toast('Donne un nom au personnage.');
      data=blankChar({name:M.name.trim(),species:M.species,cls:M.cls||'Guerrier',subclass:M.subclass,level:M.level,background:M.background,stats:Object.fromEntries(SK.map(k=>[k,M['st_'+k]||10]))});
    }
    const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    try{ localStorage.setItem(sheetKey(id),JSON.stringify(data)); }catch(e){}
    ensureRoster(); roster.push(summ(id,data)); cacheRoster();
    if(dbNS&&!readOnly){ try{ await dbNS.doc(sheetPath(id)).set({data:clone(data),updatedAt:new Date().toISOString()}); await rosterRef.set({list:roster}); }catch(e){ toast('Création enregistrée sur cet appareil seulement.'); } }
    await switchChar(id); toast(`${data.name} créé.`); },
  async pwaInstall(){ if(!pwaPrompt) return; pwaPrompt.prompt(); try{ await pwaPrompt.userChoice; }catch(e){} pwaPrompt=null; render(); },
  async appInstall(){ if(!deskNS||!deskNS.install) return; try{ const r=await deskNS.install.request(); if(r==='installed'){ deskState='installed'; toast('Application installée sur cet ordinateur.'); render(); } else if(r==='cancelled') toast('Installation annulée.'); else toast('Installation impossible ici.'); }catch(e){ toast('Installation impossible ici.'); } },
  famOff(){ S.familiar.active=false; commit('🐾 Familier renvoyé.'); },
  famOn(){ S.familiar.active=true; S.familiar.via=S.familiar.via||'manuel'; S.familiar.hpCur=famMax(); commit('🐾 Familier présent.'); },
  famPick(n){ S.familiar.ref=n; S.familiar.hpCur=famMax(); commit(`🐾 Forme du familier : ${n}`); },
  famAllT(){ famAll=!famAll; render(); },
  famDmg(){ const el=document.getElementById('famAmt'); const d=parseInt(el&&el.value,10)||0; if(!d) return toast('Indique un nombre de PV.');
    S.familiar.hpCur=Math.max(0,Math.min(+S.familiar.hpCur||0,famMax())-d);
    if(S.familiar.hpCur===0){ S.familiar.active=false; return commit(`🐾 ${famName()} subit ${d} dégâts et disparaît (0 PV).`); }
    commit(`🐾 ${famName()} : −${d} PV (${S.familiar.hpCur}/${famMax()})`); },
  famHeal(){ const el=document.getElementById('famAmt'); const h=parseInt(el&&el.value,10)||0; if(!h) return toast('Indique un nombre de PV.'); S.familiar.hpCur=Math.min(famMax(),(+S.familiar.hpCur||0)+h); commit(`🐾 ${famName()} : +${h} PV (${S.familiar.hpCur}/${famMax()})`); },
  famFull(){ S.familiar.hpCur=famMax(); commit(); },
  xpAdd(){ const el=document.getElementById('xpAmt'); const n=parseInt(el&&el.value,10)||0; if(!n) return toast('Indique le nombre de XP donnés par le MJ.');
    const was=xpReady(); S.xp=(+S.xp||0)+n; commit(`⭐ +${n} XP (total ${S.xp.toLocaleString('fr-FR')})${!was&&xpReady()?` — 🎉 niveau ${S.level+1} atteint, clique sur Monter de niveau !`:''}`); },
  undo(){ if(!undoStack.length) return toast('Rien à annuler.'); S=migrate(JSON.parse(undoStack.pop())); modal=null; save(); render(); toast('↶ Dernière action annulée.'); },
  portraitDel(){ portrait=''; savePortrait(); render(); toast('Portrait retiré.'); },
  printOpen(){ modal={type:'print'}; render(); },
  async printDl(){ const html=printDoc();
    if(STANDALONE){ const w=window.open('', '_blank'); if(w){ w.document.open(); w.document.write(html); w.document.close(); return; } }
    await saveFile((String(S.name||'fiche').replace(/[^\wÀ-ÿ -]/g,'').trim()||'fiche')+'-fiche.html',html,'text/html','Fiche téléchargée : ouvre-la, elle lance l\'impression.'); },
  async exportAll(){
    const out={app:'fiches-dnd',v:1,exportedAt:new Date().toISOString(),current:curId,roster:[],chars:{}};
    ensureRoster(); cacheLocal();
    for(const r of roster){ let data=null, por='';
      if(r.id===curId){ data=clone(S); por=portrait||''; }
      else { data=loadLocal(r.id); try{ por=localStorage.getItem(portKey(r.id))||''; }catch(e){}
        if(dbNS){ try{ const sn=await dbNS.doc(sheetPath(r.id)).get(); if(sn.exists&&sn.data().data) data=migrate(clone(sn.data().data)); }catch(e){} try{ const sp=await dbNS.doc(portPath(r.id)).get(); if(sp.exists&&typeof sp.data().img==='string') por=sp.data().img; }catch(e){} } }
      if(data){ data.prev=null; out.chars[r.id]={data,portrait:/^data:image\//.test(por)?por:''}; out.roster.push(summ(r.id,data)); } }
    await saveFile('personnages-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(out),'application/json',`${out.roster.length} personnage(s) exporté(s).`); },
  importAllPick(){ const f=document.getElementById('importAllFile'); if(f) f.click(); },
  sessionStart(){ addLog('— Début de séance —'); S.log[S.log.length-1].sep=true; commit('📜 Nouvelle séance commencée.',true); },
  async copyRecap(){ const txt=recapText(); try{ await navigator.clipboard.writeText(txt); toast('Récap copié.'); }catch(e){ importText=txt; tab='opts'; render(); toast('Copie bloquée : le récap est dans le champ de l\'onglet ⚙️.'); } },
  logClear(){ if(confirmKey!=='logClear'){ confirmKey='logClear'; return render(); } S.log=[]; confirmKey=null; commit('Journal effacé.',true); },
  logFilter(a){ logF=a; render(); },
  addFoe(){ S.foes.push({name:'',note:''}); commit(); },
  clearConc(){ dropConc(); commit(); },
  concRoll(){ if(!S.conc) return; const d=r(20), b=saveVal('CON'), t=d+b, dc=S.lastDC||10;
    if(d===20||t>=dc){ commit(`🎲 Concentration : ${d} ${fmt(b)} = ${t} vs DD ${dc} — maintenue ✓`); }
    else { const n=S.conc; dropConc(); commit(`🎲 Concentration : ${d} ${fmt(b)} = ${t} vs DD ${dc} — ${n} perdu ✗`); } },
  combatStart(){ S.combat.on=true; S.combat.round=1; S.turn={a:false,b:false,r:false}; commit('⚔️ Combat ! Round 1. Pense à l\'initiative.'); },
  nextRound(){ if(!S.combat.on) return; S.combat.round++; S.turn={a:false,b:false,r:false}; const ended=[];
    S.combat.effects.forEach(e=>{ e.left--; if(e.left<=0) ended.push(e); });
    S.combat.effects=S.combat.effects.filter(e=>e.left>0);
    ended.forEach(e=>{ if(e.kind==='conc'&&S.conc===e.name) S.conc=''; if(e.kind==='poison') S.wp.active=false; });
    commit(`Round ${S.combat.round}${ended.length?' · Fin : '+ended.map(e=>e.name).join(', '):''}`); },
  combatEnd(){ S.combat.on=false; S.combat.round=0; S.turn={a:false,b:false,r:false};
    S.combat.effects=S.combat.effects.filter(e=>e.left>10); S.wp.active=false;
    commit('Fin du combat. Les effets d\'une minute ou moins sont terminés.'); },
  turnT(k){ S.turn[k]=!S.turn[k]; commit(); },
  effAdd(){ const n=(document.getElementById('effName').value||'').trim(), l=parseInt(document.getElementById('effRounds').value,10)||10; if(!n) return toast('Donne un nom à l\'effet.'); addEffect(n,l,'misc'); commit(`⏱ ${n} : ${l} round(s).`); },
  effDel(i){ const e=S.combat.effects[+i]; if(!e) return; if(e.kind==='conc'&&S.conc===e.name) S.conc=''; if(e.kind==='poison') S.wp.active=false; S.combat.effects.splice(+i,1); commit(); },
  effMod(a){ const [i,d]=a.split(':'); const e=S.combat.effects[+i]; if(e){ e.left=Math.max(1,e.left+(+d)); commit(); } },
  unshape(){ S.shape=''; commit(isGrung()?'Tu reprends ta forme de grung.':'Tu reprends ta forme normale.'); },
  death(a){ const [k,i]=a.split(':'); const v=+i+1; S.death[k]=S.death[k]===v?v-1:v; addLog(`Jets contre la mort : ${S.death.s} succès, ${S.death.f} échec(s)`); commit(S.death.f>=3?'💀 Trois échecs…':S.death.s>=3?'Stabilisé !':''); },
  slot(a){ const [l,i]=a.split(':').map(Number); const t=slotsAt()[l-1]; const used=+S.slotsUsed[l]||0; const left=t-used;
    S.slotsUsed[l] = i<left ? used+1 : Math.max(0,used-1); commit(); },
  ws(a){ const i=+a, max=wsMax(), left=max-S.wsUsed; S.wsUsed = i<left ? S.wsUsed+1 : Math.max(0,S.wsUsed-1); commit(); },
  prep(a){ const s=S.spells[+a]; if(s.always) return; s.prep=!s.prep; commit(); },
  cast(a){ const s=S.spells[+a]; if(!s) return; if((+s.lvl||0)===0){ startConc(s); return commit(`${s.name} lancé.`); } modal={type:'cast',idx:+a}; render(); },
  castAt(a){ const s=S.spells[modal.idx]; let msg='';
    if(a==='ritual') msg=`${s.name} lancé en rituel.`;
    else if(a==='ws'){ S.wsUsed++; msg=`${s.name} via Compagnon sauvage (−1 Forme sauvage).`; }
    else { const l=+a; S.slotsUsed[l]=(+S.slotsUsed[l]||0)+1; msg=`${s.name} lancé (emplacement niv ${l}).`; }
    if(s.name==='appel de familier'){ S.familiar.active=true; S.familiar.hpCur=famMax(); S.familiar.via=a==='ws'?'Forme sauvage':a==='ritual'?'rituel':'emplacement niv '+a; msg+=' 🐾 Familier présent.'; }
    if(s.name==='baies nourricières'){ S.berries={n:10,exp:Date.now()+864e5}; msg+=' 🫐 10 baies (24 h).'; }
    startConc(s); modal=null; commit(msg); },
  shape(a){ const fd=formData(S.forms[+a]); if(S.wsUsed>=wsMax()) return toast('Plus d\'utilisation de Forme sauvage.');
    S.wsUsed++; S.shape=fd.name; const t=S.level>=3?3*S.level:S.level; S.hp.temp=(+S.hp.temp||0)+t;
    commit(`🐾 Tu deviens : ${fd.name} · CA ${formAC(fd)} · ${t} PV temporaires`); },
  regainWS(){ const sl=slotsAt(); const i=sl.findIndex((t,j)=>t-(+S.slotsUsed[j+1]||0)>0); if(i<0||S.wsUsed<wsMax()) return; S.slotsUsed[i+1]=(+S.slotsUsed[i+1]||0)+1; S.wsUsed--; commit(`Regain sauvage : emplacement niv ${i+1} → +1 Forme sauvage`); },
  regainSlot(){ if(S.regainUsed||S.wsUsed>=wsMax()) return; S.wsUsed++; S.slotsUsed[1]=Math.max(0,(+S.slotsUsed[1]||0)-1); S.regainUsed=true; commit('Regain sauvage : 1 Forme sauvage → emplacement niv 1'); },
  moonStep(a){ const i=+a, max=Math.max(1,m('SAG')), left=max-S.moonStepUsed; S.moonStepUsed = i<left ? S.moonStepUsed+1 : Math.max(0,S.moonStepUsed-1); commit(); },
  grimOpen(){ modal={type:'grim',lvl:0,q:''}; render(); },
  restGrim(){ restBack=clone(modal); modal={type:'grim',lvl:1,q:'',back:true}; render(); },
  grimAdd(n){ const b=BDD.pret?bddSort(n):null; const c=b?{name:b.name,en:b.en,lvl:b.lvl,cast:b.cast,range:b.range,dur:b.dur,c:b.c,r:b.r,m:b.m,always:false,prep:true,src:'',eff:b.eff}:catSpell(n); if(!c||spellOwned(c)) return; S.spells.push(c); commit(`${n} ajouté${c.lvl>0?' et préparé':''}.`); },
  grimDel(n){ const i=S.spells.findIndex(s=>s.name===n&&!s.always); if(i<0) return; S.spells.splice(i,1); commit(`${n} retiré.`); },
  beastsOpen(){ modal={type:'beasts',q:'',all:''}; render(); },
  beastAdd(n){ if(S.forms.some(f=>f.ref===n)) return; S.forms.push({ref:n,notes:''}); commit(`${n} ajouté à tes formes connues${S.forms.length>formsMax()?' — tu dépasses la limite, oublies-en une':''}.`); },
  del(a){ if(confirmKey!==a){ confirmKey=a; return render(); } const [k,i]=a.split(':'); const it=S[k][+i]; S[k].splice(+i,1); confirmKey=null;
    if(k==='equipment'&&it) return commit(`🎒 Retiré de l'inventaire : ${it.qty>1?it.qty+' × ':''}${it.name}`);
    if(k==='forms'&&it) return commit(`🐾 Forme oubliée : ${formData(it).name}`);
    commit(); },
  addAtk(){ S.attacks.push({name:'Nouvelle attaque',kind:'weapon',stat:'FOR',die:'1d6',scale:'none',prof:true,type:'',notes:''}); commit(); },
  addSpell(){ S.spells.push({name:'Nouveau sort',lvl:1,cast:'Action',range:'',dur:'Instantané',c:false,r:false,m:false,always:false,prep:true,src:'',eff:''}); commit('Sort ajouté en bas de la liste du niveau 1.',true); },
  addForm(){ S.forms.push({name:'Nouvelle forme',cr:'1/4',ac:12,speed:'9 m',attacks:'',notes:''}); commit(); },
  addTrait(){ S.traits.push({title:'Nouveau trait',desc:''}); commit(); },
  addItem(){ const el=document.getElementById('newItem'); const v=(el.value||'').trim(); if(!v) return; const cs=document.getElementById('newItemCat'); newItemCat=cs?cs.value:'auto';
    const cat=newItemCat==='auto'?autoCat(v):newItemCat; if(invOpen) invOpen[cat]=true; S.equipment.push({name:v,qty:1,cat,eq:false}); newItemText=''; commit(`🎒 Ajouté à l'inventaire : ${v}`); },
  addNote(){ const d=new Date(); S.notes.unshift({date:d.toLocaleDateString('fr-FR'),title:'',body:''}); commit(); },
  lvlOpen(){ if(S.level>=20) return; modal={type:'lvl',hpMode:'avg',roll:0,manual:hitDie()/2+1,asi:'p2',a:'SAG',b:'CON',feat:'',featDesc:'',fury:''}; render(); },
  hpMode(a){ modal.hpMode=a; if(a==='roll'&&!modal.roll) modal.roll=r(hitDie()); render(); },
  biblioCat(a){ biblio.cat=a; biblio.lim=40; biblio.niv=''; render(); },
  biblioNiv(a){ biblio.niv=a; biblio.lim=40; render(); },
  biblioPlus(){ biblio.lim+=60; render(); },
  bddMaj(){ toast('Mise à jour de la base de règles…'); bddSync(true).then(ok=>toast(ok?`Base de règles à jour (${Object.values(BDD.cats).reduce((n,l)=>n+l.length,0)} entrées).`:BDD.erreur?'Échec : '+BDD.erreur:'Base déjà à jour.')); render(); },
  mset(a){ const [k,v]=a.split(':'); modal[k]=v; render(); },
  lvlApply(){
    const n=S.level+1;
    const H={from:S.level, stats:clone(S.stats), added:[], trait:null, asiLen:S.asiLog.length, fury:S.choices.fury||'', hpCur:S.hp.current, hdSpent:S.hdSpent, die:0};
    const oldMax=hpMax();
    const HD=hitDie(), die=modal.hpMode==='avg'?HD/2+1:modal.hpMode==='roll'?modal.roll:Math.max(1,Math.min(HD,+modal.manual||1));
    S.hp.gains=S.hp.gains.slice(0,S.level); S.hp.gains.push(die);
    if(asiLevels().includes(n)||n===19){
      let txt='';
      if(modal.asi==='p2'){ S.stats[modal.a]=Math.min(20,+S.stats[modal.a]+2); txt=`+2 ${SL[modal.a]}`; }
      else if(modal.asi==='p11'){ S.stats[modal.a]=Math.min(20,+S.stats[modal.a]+1); S.stats[modal.b]=Math.min(20,+S.stats[modal.b]+1); txt=`+1 ${SL[modal.a]}, +1 ${SL[modal.b]}`; }
      else { const nm=modal.feat.trim()||'Don'; S.traits.push({title:'Don : '+nm,desc:modal.featDesc||''}); H.trait='Don : '+nm; txt='Don : '+nm; }
      S.asiLog.push({lv:n,txt});
    }
    if(n===7&&isDruid()) S.choices.fury=modal.fury;
    (isDruid()&&/lune/i.test(S.subclass||'')?(MOON_SPELLS[n]||[]):[]).forEach(nm=>{ if(!S.spells.some(s=>s.name===nm)){ const c=catSpell(nm,{always:true,src:LUNE}); if(c){ S.spells.push(c); H.added.push(nm); } } });
    S.level=n; S.hdSpent=Math.min(S.hdSpent,n);
    S.hp.current=Math.max(0,S.hp.current+(hpMax()-oldMax));
    S.prev=null; if(!Array.isArray(S.lvlHist)) S.lvlHist=[]; S.lvlHist.push(H); if(S.lvlHist.length>19) S.lvlHist.shift(); modal=null;
    if(prepAt(n)>prepAt(n-1)||cantripMax(n)>cantripMax(n-1)){ tab='sorts'; modal={type:'grim',lvl:slotsAt(n).length,q:''}; }
    const feats=classFeats().filter(f=>f.lv===n).map(f=>f.n);
    commit(`🎉 Niveau ${n} ! +${hpMax()-oldMax} PV max${feats.length?' · '+feats.join(', '):''}`);
  },
  lvlUndo(){
    if(Array.isArray(S.lvlHist)&&S.lvlHist.length){ const H=S.lvlHist.pop();
      S.level=H.from; S.hp.gains=S.hp.gains.slice(0,H.from); S.stats=H.stats; S.spells=S.spells.filter(x=>!H.added.includes(x.name));
      if(H.trait){ const i=S.traits.map(t=>t.title).lastIndexOf(H.trait); if(i>=0) S.traits.splice(i,1); }
      S.asiLog=S.asiLog.slice(0,H.asiLen); S.choices.fury=H.fury; S.hdSpent=Math.min(H.hdSpent,S.level); S.hp.current=Math.min(H.hpCur,hpMax());
      return commit(`↶ Retour au niveau ${S.level}.`); }
    if(!S.prev) return; const p=S.prev, lg=S.log; S=migrate(p); S.prev=null; S.log=lg; commit(`↶ Retour au niveau ${S.level}.`); },
  modalClose(){ if(modal&&modal.back&&restBack){ modal=restBack; restBack=null; return render(); } modal=null; render(); },
  modalBg(a,e){ if(e.target.classList.contains('overlay')){ modal=null; render(); } },
  async copyJson(){ const s=clone(S); s.prev=null; try{ await navigator.clipboard.writeText(JSON.stringify(s)); toast('Fiche copiée dans le presse-papiers.'); }catch(e){ importText=JSON.stringify(s); render(); toast('Copie bloquée : le JSON est dans le champ ci-dessous, sélectionne-le.'); } },
  importJson(){ const box=document.getElementById('importBox'); importText=box.value;
    let d; try{ d=JSON.parse(importText); }catch(e){ return toast('JSON invalide.'); }
    if(!d||typeof d!=='object'||!d.stats) return toast('Ce JSON ne ressemble pas à une fiche.');
    if(confirmKey!=='import'){ confirmKey='import'; return render(); }
    S=migrate(d); confirmKey=null; importText=''; commit('Fiche importée.'); }
};
function startConc(s){
  if(s.c){ const prev=S.conc; if(prev) dropConc(); S.conc=s.name; if(prev&&prev!==s.name) setTimeout(()=>toast(`Concentration sur ${prev} terminée → ${s.name}`),50); }
  const r=durRounds(s.dur); if(r&&r<=100) addEffect(s.name, r, s.c?'conc':'spell');
}
function dropConc(){ const n=S.conc; S.conc=''; S.combat.effects=S.combat.effects.filter(e=>!(e.kind==='conc'&&e.name===n)); }
function durRounds(d){ d=String(d||'').toLowerCase(); const n=parseInt(d,10)||1;
  if(/round/.test(d)) return n; if(/minute/.test(d)) return n*10; if(/heure/.test(d)) return n*600; return 0; }
function addEffect(name,left,kind){ S.combat.effects=S.combat.effects.filter(e=>e.name!==name); S.combat.effects.push({name,left,kind}); }

