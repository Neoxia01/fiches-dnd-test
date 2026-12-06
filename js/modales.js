/* Fenêtres modales */
"use strict";
/* ================= MODALES ================= */
function renderModal(){
  if(!modal) return '';
  if(modal.type==='cast'){
    const s=S.spells[modal.idx]; const sl=slotsAt(); const lv=+s.lvl||0;
    const opts=sl.map((t,i)=>[i+1,t-Math.min(+S.slotsUsed[i+1]||0,t),t]).filter(([l,,t])=>l>=lv&&t>0);
    return `<div class="overlay" data-act="modalBg"><div class="modal">
      <h2>Lancer ${esc(s.name)}</h2><div class="muted">${esc(s.cast)} · ${esc(s.range)} · ${esc(s.dur)}${s.c?' · Concentration':''}</div>
      <div class="sec"><h4>Choisir l'emplacement</h4><div class="radio">
        ${opts.map(([l,left])=>`<button class="btn ${left?'':'used'}" data-act="castAt" data-arg="${l}" ${left?'':'disabled'}>Niv ${l}${l>lv?' (surcharge)':''} — ${left} restant(s)</button>`).join('')||'<span class="muted">Aucun emplacement de ce niveau.</span>'}
      </div>
      ${s.r?`<div style="margin-top:8px"><button class="btn" data-act="castAt" data-arg="ritual">📖 En rituel (+10 min, sans emplacement)</button></div>`:''}
      ${s.name==='appel de familier'&&S.wsUsed<wsMax()?`<div style="margin-top:8px"><button class="btn" data-act="castAt" data-arg="ws">🐾 Via Compagnon sauvage (1 Forme sauvage)</button></div>`:''}
      ${s.c&&S.conc?`<div class="warnbox">Lancer ce sort met fin à ta concentration sur ${esc(S.conc)}.</div>`:''}
      </div>
      <div class="sec row" style="justify-content:flex-end"><button class="btn" data-act="modalClose">Annuler</button></div>
    </div></div>`;
  }
  if(modal.type==='lvl'){
    const n=S.level+1, o=S.level;
    const so=slotsAt(o), sn=slotsAt(n);
    const newFeat=(()=>{ const sv=S.level; S.level=n; const r=classFeats().filter(f=>f.lv===n); S.level=sv; return r; })();
    const asi=asiLevels().includes(n), boon=n===19, fury=n===7&&isDruid();
    const conM=m('CON');
    const HD=hitDie(), die=modal.hpMode==='avg'?HD/2+1:modal.hpMode==='roll'?(modal.roll||0):(+modal.manual||0);
    const row=(l,a,b)=>`<div class="chg"><span>${l}</span><span>${a===b?`<b>${b}</b>`:`${a} → <span class="up">${b}</span>`}</span></div>`;
    const ms=(isDruid()&&/lune/i.test(S.subclass||'')?(MOON_SPELLS[n]||[]):[]).map(x=>catSpell(x)).filter(Boolean);
    return `<div class="overlay"><div class="modal">
      <h2>⬆ Niveau ${o} → ${n}</h2><div class="muted">${esc(S.cls)}${S.subclass?' · '+esc(S.subclass):''} (règles 2024)</div>
      <div class="sec"><h4>Points de vie</h4>
        <div class="radio">
          <button class="btn ${modal.hpMode==='avg'?'on':''}" data-act="hpMode" data-arg="avg">Moyenne (${HD/2+1})</button>
          <button class="btn ${modal.hpMode==='roll'?'on':''}" data-act="hpMode" data-arg="roll">🎲 Lancer 1d${HD}${modal.roll?' : '+modal.roll:''}</button>
          <button class="btn ${modal.hpMode==='manual'?'on':''}" data-act="hpMode" data-arg="manual">Saisie</button>
          ${modal.hpMode==='manual'?`<input data-mbind="manual" type="number" min="1" max="${HD}" value="${esc(modal.manual)}" style="width:60px">`:''}
        </div>
        <div class="chg" style="margin-top:6px"><span>Gain</span><span><b class="up">+${Math.max(1,die+conM)}</b> (${die} ${fmt(conM)} CON)</span></div>
      </div>
      <div class="sec"><h4>Ce qui change</h4>
        ${row('Bonus de maîtrise',fmt(Math.ceil(o/4)+1),fmt(Math.ceil(n/4)+1))}
        ${CL()&&CL().cast?row('Sorts préparés',prepAt(o),prepAt(n)):''}
        ${cantripMax(n)?row('Sorts mineurs',cantripMax(o),cantripMax(n)):''}
        ${(so.length||sn.length)?row('Emplacements',so.filter(Boolean).join(' / ')||'—',sn.filter(Boolean).join(' / ')||'—'):''}
        ${(()=>{ const sv=S.level; S.level=o; const ro=classRes(); S.level=n; const rn=classRes(); S.level=sv; return rn.map(x=>{ const y=ro.find(z=>z.k===x.k); return row(x.n,y?y.max:0,x.max); }).join(''); })()}
        ${isDruid()?row('Formes sauvages (utilisations)',wsMax(o),wsMax(n)):''}
        ${isDruid()?`${row('Formes connues',formsMax(o),formsMax(n))}`:''}
        ${isDruid()?`${row('FP max (Forme sauvage)',crMax(o),crMax(n))}`:''}
        ${isDruid()?`${row('PV temp. en Forme sauvage',o>=3?3*o:o,n>=3?3*n:n)}`:''}
        ${tier(n)!==tier(o)?row('Dés des sorts mineurs','×'+tier(o),'×'+tier(n)):''}
        ${isDruid()?`${shDie(n)!==shDie(o)?row('Dé de Shillelagh',shDie(o),shDie(n)):''}`:''}
      </div>
      ${newFeat.length||ms.length?`<div class="sec"><h4>Nouvelles capacités</h4>
        ${newFeat.map(f=>`<div class="feat"><span class="ft">${esc(f.n)}</span><div class="fd">${esc(typeof f.d==='function'?(f.lv===7?'Choisis ci-dessous : Attaques primitives ou Incantation puissante.':f.d()):f.d)}</div></div>`).join('')}
        ${ms.map(s=>`<div class="feat"><span class="ft">✨ ${esc(s.name)}</span> <span class="muted small">sort du cercle ajouté automatiquement (toujours préparé)</span></div>`).join('')}
      </div>`:''}
      ${fury?`<div class="sec"><h4>Fureur élémentaire</h4><div class="radio">
        <button class="btn ${modal.fury==='potent'?'on':''}" data-act="mset" data-arg="fury:potent">Incantation puissante (+SAG aux sorts mineurs)</button>
        <button class="btn ${modal.fury==='primal'?'on':''}" data-act="mset" data-arg="fury:primal">Attaques primitives (+1d8 élémentaire)</button></div></div>`:''}
      ${asi||boon?`<div class="sec"><h4>${boon?'Don épique / don':'Amélioration de caractéristique ou don'}</h4>
        <div class="radio">
          <button class="btn ${modal.asi==='p2'?'on':''}" data-act="mset" data-arg="asi:p2">+2 à une carac.</button>
          <button class="btn ${modal.asi==='p11'?'on':''}" data-act="mset" data-arg="asi:p11">+1 à deux carac.</button>
          <button class="btn ${modal.asi==='feat'?'on':''}" data-act="mset" data-arg="asi:feat">Don</button>
        </div>
        <div class="row" style="margin-top:8px">
        ${modal.asi==='p2'?mSel('a'):''}
        ${modal.asi==='p11'?mSel('a')+mSel('b'):''}
        ${modal.asi==='feat'?`<input data-mbind="feat" type="text" placeholder="Nom du don" value="${esc(modal.feat)}" style="flex:1">
          <textarea data-mbind="featDesc" rows="3" placeholder="Effet du don (et +1 carac. éventuel à faire en mode Modifier)">${esc(modal.featDesc)}</textarea>`:''}
        </div>
        <div class="small muted" style="margin-top:4px">Maximum 20 par caractéristique.</div>
      </div>`:''}
      <div class="sec row" style="justify-content:flex-end">
        <button class="btn" data-act="modalClose">Annuler</button>
        <button class="btn pri" data-act="lvlApply" ${modal.hpMode==='roll'&&!modal.roll?'disabled':''} ${fury&&!modal.fury?'disabled':''}>Valider le niveau ${n}</button>
      </div>
    </div></div>`;
  }
  if(modal.type==='chars'){
    const M=modal;
    const list=roster.length?roster:[summ(curId,S)];
    return `<div class="overlay" data-act="modalBg"><div class="modal" style="max-width:600px">
      <h2>Personnages</h2>
      <div class="sec" style="border-top:none;padding-top:0">${list.map(x=>`<div class="qrow">
        <span style="width:40px;height:40px;border-radius:12px;background:var(--card2);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--leaf);flex:none;overflow:hidden">${x.id===curId&&portraitOK()?'<img src="@@PORTRAIT@@" alt="" style="width:100%;height:100%;object-fit:cover">':esc((x.name||'?').slice(0,1).toUpperCase())}</span>
        <div class="t"><b>${esc(x.name)}${x.id===curId?' <span class="tag src">ouvert</span>':''}</b><span>${esc([x.species,x.cls,x.sub].filter(Boolean).join(' · '))} · niv ${x.level}</span></div>
        ${x.id===curId?'':`<button class="btn sm pri" data-act="charOpen" data-arg="${esc(x.id)}">Ouvrir</button>`}
        <button class="btn sm" data-act="charDup" data-arg="${esc(x.id)}">Dupliquer</button>
        ${list.length>1?`<button class="btn sm danger" data-act="charDel" data-arg="${esc(x.id)}">${confirmKey==='cdel:'+x.id?'Confirmer ?':'Supprimer'}</button>`:''}
      </div>`).join('')}</div>
      <div class="sec"><h4>Nouveau personnage</h4>
        <div class="radio" style="margin-bottom:10px"><button class="btn ${M.mode!=='copy'?'on':''}" data-act="mset" data-arg="mode:blank">Fiche vierge</button><button class="btn ${M.mode==='copy'?'on':''}" data-act="mset" data-arg="mode:copy">Copie d'un personnage</button></div>
        ${M.mode==='copy'?`<div class="ed"><label>Copier <select data-mbind="from">${list.map(x=>`<option value="${esc(x.id)}" ${M.from===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label><label>Nom du nouveau <input data-mbind="name" type="text" value="${esc(M.name||'')}" placeholder="ex. Daelynn"></label></div>`
        :`<div class="ed">
          <label>Nom <input data-mbind="name" type="text" value="${esc(M.name||'')}" placeholder="Nom"></label>
          <label>Espèce ${pickSel('data-mbind','species',M.species,especesListe(),'Choisir',especeLabel)}</label>
          <label>Classe <select data-mbind="cls">${CLASS_NAMES.map(c=>`<option ${M.cls===c?'selected':''}>${c}</option>`).join('')}</select></label>
          <label>Sous-classe <input data-mbind="subclass" type="text" value="${esc(M.subclass||'')}" placeholder="(à partir du niv 3)"></label>
          <label>Niveau <input data-mbind="level" type="number" min="1" max="20" value="${esc(M.level||1)}"></label>
          <label>Historique ${pickSel('data-mbind','background',M.background,BACKGROUNDS,'Choisir')}</label>
          ${SK.map(k=>`<label>${k} <input data-mbind="st_${k}" type="number" min="1" max="30" value="${esc(M['st_'+k]||10)}"></label>`).join('')}
        </div>
        <div class="small muted" style="margin-top:6px">Jets de sauvegarde, dé de vie, emplacements de sort et capacités de classe sont remplis selon la classe (règles 2024). Compétences, équipement et sorts se complètent ensuite en mode Modifier.</div>`}
      </div>
      <div class="sec row" style="justify-content:flex-end"><button class="btn" data-act="modalClose">Fermer</button><button class="btn pri" data-act="charCreate">${M.mode==='copy'?'Créer la copie':'Créer le personnage'}</button></div>
    </div></div>`;
  }
  if(modal.type==='rest'){
    const M=modal, max=hpMax(), sl=slotsAt(), usedSl=sl.reduce((a,t,i)=>a+Math.min(+S.slotsUsed[i+1]||0,t),0);
    const prepList=S.spells.map((x,i)=>[x,i]).filter(([x])=>(+x.lvl||0)>0&&!x.always);
    const prepCount=prepList.filter(([x])=>x.prep).length, prepMax=prepAt();
    const B=berriesLeft(), famGoes=S.familiar.active&&/Forme sauvage|emplacement/.test(S.familiar.via||'');
    const allowed=BEASTS.filter(b=>formOK({cr:b.cr,fly:b.fly})&&b.t.startsWith('Bête')&&!S.forms.some(f=>f.ref===b.n)).sort((a,b)=>a.n.localeCompare(b.n,'fr'));
    const line=(ok,t)=>`<div class="chk ${ok?'':'warn'}"><span>${ok?'✓':'!'}</span><span>${t}</span></div>`;
    return `<div class="overlay"><div class="modal" style="max-width:600px">
      <h2>🌙 Repos long</h2><div class="muted small">Vérifie, ajuste, puis termine le repos.</div>
      ${isGrung()?`<div class="sec"><h4>💧 Bain du jour</h4>
        <div class="radio"><button class="btn ${M.bath?'on':''}" data-act="mset" data-arg="bath:1">Oui, 10 min dans l'eau</button><button class="btn ${!M.bath?'on':''}" data-act="mset" data-arg="bath:">Non</button></div>
        <div class="small" style="margin-top:6px">${M.bath?`→ ${S.exhaustion>0?`Épuisement ${S.exhaustion} → ${S.exhaustion-1}`:'Pas d\'épuisement'}${!S.wp.avail?' · poison d\'arme récupéré':''}`:`<span class="over">→ Épuisement ${S.exhaustion} → ${Math.min(6,S.exhaustion+1)} (dépendance à l'eau)</span>`}</div></div>`:''}
      <div class="sec"><h4>Ce qui sera restauré</h4>
        ${line(true,`PV ${S.hp.current} → <b>${max}</b>${S.hp.temp?` (les ${S.hp.temp} PV temporaires disparaissent)`:''}`)}
        ${line(true,`Emplacements de sort : ${usedSl?usedSl+' récupéré(s)':'déjà pleins'}`)}
        ${!isDruid()?classRes().map(x=>line(true,`${esc(x.n)} : ${x.reset==='long'||x.reset==='court'?'rechargé':'rechargé'} (${x.max})`)).join(''):''}
        ${!isDruid()?'':line(true,`Forme sauvage : ${wsMax()}/${wsMax()}${S.level>=5?' · Regain sauvage réutilisable':''}${S.level>=10?' · Foulée sélène rechargée':''}`)}}
        ${line(true,`Dés de vie : ${S.level}/${S.level}`)}
        ${S.conc?line(false,`Concentration sur ${esc(S.conc)} terminée`):''}${S.shape?line(false,`Tu reprends ta forme (fin de ${esc(S.shape)})`):''}
        ${S.combat.effects.length?line(false,`${S.combat.effects.length} effet(s) minuté(s) terminé(s)`):''}
        ${S.conditions.length?line(false,`États toujours actifs : ${S.conditions.map(esc).join(', ')} (retire-les dans Combat si besoin)`):''}
      </div>
      <div class="sec"><h4>✨ Sorts préparés <span class="${prepCount>prepMax?'over':'ok'}" style="letter-spacing:0">${prepCount}/${prepMax}</span></h4>
        <div class="small muted" style="margin-bottom:6px">Le repos long est le moment de changer ta liste. Les sorts toujours préparés ne comptent pas.</div>
        <div class="row">${prepList.map(([x,i])=>`<button class="btn sm ${x.prep?'on':''}" data-act="prep" data-arg="${i}">${x.prep?'●':'○'} ${esc(x.name)} <span class="muted">${x.lvl}</span></button>`).join('')}</div>
        <div style="margin-top:6px"><button class="btn sm" data-act="restGrim">📚 Ajouter d'autres sorts de la liste du druide…</button></div></div>
      ${isDruid()?`<div class="sec"><h4>🐻 Échanger une forme connue (facultatif)</h4>
        <div class="row"><select data-mbind="swapOut"><option value="">— garder toutes mes formes —</option>${S.forms.map((f,i)=>`<option value="${i}" ${String(M.swapOut)===String(i)?'selected':''}>Oublier : ${esc(formData(f).name)}</option>`).join('')}</select>
        ${M.swapOut!==''?`<select data-mbind="swapIn"><option value="">Apprendre…</option>${allowed.map(b=>`<option value="${esc(b.n)}" ${M.swapIn===b.n?'selected':''}>${esc(b.n)} (FP ${esc(b.cr)})</option>`).join('')}</select>`:''}</div></div>`:''}
      <div class="sec"><h4>Autres</h4>
        ${famGoes?`<div class="row">${line(false,`Ton familier ${esc(famName())} (Fée) disparaît.`)}<label class="small"><input type="checkbox" data-mbind="stay" ${M.stay?'checked':''}> Mon MJ le laisse rester</label></div>`:line(true,S.familiar.active?`Familier ${esc(famName())} : reste`:'Pas de familier présent')}
        ${B?line(B>0&&S.berries.exp>Date.now(),`Baies nourricières : ${B} restante(s), ${hoursLeft(S.berries.exp)}`):''}
        ${line(S.kit.uses>0,`Trousse de soins : ${S.kit.uses}/${S.kit.max} utilisations`)}
      </div>
      <div class="sec row" style="justify-content:flex-end"><button class="btn" data-act="modalClose">Annuler</button><button class="btn pri" data-act="restDo" ${M.swapOut!==''&&!M.swapIn?'disabled':''}>🌙 Terminer le repos long</button></div>
    </div></div>`;
  }
  if(modal.type==='print'){
    return `<div class="overlay" data-act="modalBg" style="padding:10px"><div style="max-width:900px;width:100%">
      <div class="row" style="justify-content:flex-end;margin-bottom:8px;position:sticky;top:0;z-index:2"><button class="btn pri" data-act="printDl">⬇ Télécharger pour imprimer</button><button class="btn" data-act="modalClose">Fermer</button></div>
      <div class="ps">${printBody()}</div></div></div>`;
  }
  if(modal.type==='grim'){
    const maxL=slotsAt().length, q=(modal.q||'').toLowerCase().trim(), L=+modal.lvl;
    const k=clsKey(), mine=BDD.pret&&k&&CL()&&CL().cast&&!modal.all, src=BDD.pret?bddSorts().filter(c=>!mine||c.classes.includes(k)):CATALOG, nq=bddNorm(q);
    const list=src.filter(c=> q ? (bddNorm(c.name).includes(nq)||bddNorm(c.en).includes(nq)) : c.lvl===L);
    const prepCount=S.spells.filter(s=>s.lvl>0&&s.prep&&!s.always).length, cantCount=S.spells.filter(s=>s.lvl===0&&!s.always).length;
    return `<div class="overlay" data-act="modalBg"><div class="modal" style="max-width:640px">
      <h2>📚 ${BDD.pret?(mine?'Sorts de '+esc(k):'Tous les sorts'):'Sorts de Druide'}</h2>
      ${BDD.pret&&k&&CL()&&CL().cast?`<div class="row" style="margin-bottom:6px"><button class="btn sm ${modal.all?'on':''}" data-act="mset" data-arg="all:${modal.all?'':'1'}">${modal.all?'Toutes les classes (dons, objets…)':'Seulement ma classe'}</button></div>`:''}
      <div class="muted small">Préparés : <b class="${prepCount>prepAt()?'over':'ok'}">${prepCount}/${prepAt()}</b> · Sorts mineurs : <b class="${cantCount>cantripMax()?'over':'ok'}">${cantCount}/${cantripMax()}</b> · tu peux préparer jusqu'au niveau ${maxL}. Les sorts toujours préparés ne comptent pas.</div>
      <div class="row" style="margin-top:10px"><input data-mbind="q" type="text" placeholder="Rechercher (français ou anglais)…" value="${esc(modal.q||'')}" style="flex:1"></div>
      ${q?'':`<div class="tabs" style="margin:10px 0 6px">${[0,1,2,3,4,5,6,7,8,9].map(l=>`<button class="${L===l?'act':''}" style="${l>maxL?'opacity:.45':''}" data-act="mset" data-arg="lvl:${l}">${l===0?'Mineurs':'Niv '+l}</button>`).join('')}</div>`}
      ${!q&&L>maxL?`<div class="warnbox">Tu n'as pas encore d'emplacement de niveau ${L} : ces sorts ne peuvent pas être préparés.</div>`:''}
      <div style="max-height:55vh;overflow-y:auto;margin-top:8px">
      ${list.map(c=>{ const own=spellOwned(c);
        return `<div class="spell" style="align-items:center"><div class="main">
          <div class="nm">${esc(c.name)} <span class="muted small" style="font-weight:400">(${esc(c.en)})</span>${c.c?'<span class="tag c">C</span>':''}${c.r?'<span class="tag r">R</span>':''}${c.m?'<span class="tag m">M</span>':''}<span class="tag src">${q?'niv '+c.lvl+' · ':''}${esc(c.sc)}</span></div>
          ${c.desc?`<div class="meta">${esc(c.cast)} · ${esc(c.range)} · ${esc(c.dur)}</div>${effHTML(c.eff)}`:c.eff?`<div class="eff">${esc(c.eff)}</div>`:'<div class="eff muted">Description : voir le Manuel des joueurs (modifiable une fois ajouté).</div>'}
        </div>
        ${own?(own.always?'<span class="tag src">toujours préparé</span>':`<button class="btn sm danger" data-act="grimDel" data-arg="${esc(own.name)}">Retirer</button>`)
          :`<button class="btn sm" data-act="grimAdd" data-arg="${esc(c.name)}" ${c.lvl>maxL?'disabled':''}>+ Ajouter</button>`}
        </div>`; }).join('')||'<div class="muted">Aucun sort trouvé.</div>'}
      </div>
      <div class="sec row" style="justify-content:flex-end"><button class="btn pri" data-act="modalClose">Terminé</button></div>
    </div></div>`;
  }
  if(modal.type==='beasts'){
    const q=(modal.q||'').toLowerCase().trim();
    const list=BEASTS.filter(b=>(!q||b.n.toLowerCase().includes(q)) && (modal.all||formOK({cr:b.cr,fly:b.fly}))).sort((a,b)=>crNum(b.cr)-crNum(a.cr)||a.n.localeCompare(b.n,'fr'));
    return `<div class="overlay" data-act="modalBg"><div class="modal" style="max-width:640px">
      <h2>📖 Bestiaire</h2>
      <div class="muted small">Formes connues : <b class="${S.forms.length>formsMax()?'over':'ok'}">${S.forms.length}/${formsMax()}</b> · FP max ${crMax()} · ${S.level>=8?'vol autorisé':'pas de vol avant le niveau 8'}. Une forme peut être échangée à chaque repos long.</div>
      <div class="row" style="margin-top:10px"><input data-mbind="q" type="text" placeholder="Rechercher une bête…" value="${esc(modal.q||'')}" style="flex:1">
        <button class="btn sm ${modal.all?'on':''}" data-act="mset" data-arg="all:${modal.all?'':'1'}">${modal.all?'Toutes les bêtes':'Seulement autorisées'}</button></div>
      <div style="max-height:58vh;overflow-y:auto;margin-top:10px">
      ${list.map(b=>{ const known=S.forms.some(f=>f.ref===b.n), ok=formOK({cr:b.cr,fly:b.fly});
        return `<div class="item" style="padding:8px 12px"><div class="atk"><div>
          <div class="nm" style="font-size:16px">${esc(b.n)} <span class="tag src">FP ${esc(b.cr)}</span>${ok?'':'<span class="tag c">hors limites</span>'}</div>
          <div class="form-ac">CA ${S.level>=3?Math.max(b.acn,13+m('SAG')):b.acn} (bête ${b.acn}) · ${esc(b.sp)}</div></div>
          ${known?'<span class="tag r">connue</span>':`<button class="btn sm" data-act="beastAdd" data-arg="${esc(b.n)}">+ Apprendre</button>`}</div>
          <details><summary>Profil</summary>${blockHTML(b)}</details></div>`; }).join('')||'<div class="muted">Aucune bête.</div>'}
      </div>
      <div class="sec row" style="justify-content:flex-end"><button class="btn pri" data-act="modalClose">Terminé</button></div>
    </div></div>`;
  }
  return '';
}
const mSel = k => `<select data-mbind="${k}">${SK.map(s=>`<option value="${s}" ${modal[k]===s?'selected':''}>${SL[s]} (${S.stats[s]})</option>`).join('')}</select>`;

