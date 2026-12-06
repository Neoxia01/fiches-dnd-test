/* Écouteurs d'événements */
"use strict";
/* ================= ÉVÉNEMENTS ================= */
function readVal(el){ const t=el.dataset.type; if(t==='bool') return el.checked; if(t==='num') return el.value===''?0:Number(el.value); return el.value; }
function applyBind(el){
  const p=el.dataset.bind;
  if(el.dataset.pick){ if(el.value==='__autre'){ uiOther[p]=true; return; } uiOther[p]=false; }
  if(p==='__gains'){ const g=el.value.split(/[,;\s]+/).map(Number).filter(x=>!isNaN(x)&&x>0); if(g.length) S.hp.gains=g; return; }
  let v=readVal(el);
  if(p==='level'){ v=Math.max(1,Math.min(20,Math.round(v)||1)); while(S.hp.gains.length<v) S.hp.gains.push(5); }
  if(p.startsWith('spells.')&&p.endsWith('.lvl')) v=Math.max(0,Math.min(9,Math.round(v)));
  setP(p,v);
}
const app=document.getElementById('app');
let deskNS=null, deskState='unavailable', pwaPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); pwaPrompt=e; try{ render(); }catch(_){} });
window.addEventListener('appinstalled',()=>{ pwaPrompt=null; try{ toast('Application installée.'); render(); }catch(_){} });
let undoStack=[], preFocus=null, downloadsNS=null, portrait='', portraitRef=null;
const NOUNDO=new Set(['exportAll','importAllPick','pwaInstall','appInstall','charsOpen','charOpen','charDup','charDel','charCreate','subSet','tab','toggleEdit','lvlOpen','hpMode','mset','modalClose','modalBg','grimOpen','beastsOpen','logFilter','copyJson','copyRecap','undo','printOpen','printDl','famAllT','portraitDel','importJson']);
function pushUndo(str){ undoStack.push(str); if(undoStack.length>40) undoStack.shift(); }
document.addEventListener('focusin',e=>{ if(e.target&&e.target.dataset&&e.target.dataset.bind) preFocus=JSON.stringify(S); });
window.addEventListener('hashchange',()=>{ const h=location.hash.slice(1); if(!h) return; const t=resolveTab(h); if(t!==tab){ tab=t; confirmKey=null; render(); window.scrollTo({top:0}); } });
{ const h=location.hash.slice(1); tab=h?resolveTab(h):'combat'; }
async function onPortraitFile(file){
  if(!file||!/^image\//.test(file.type)) return toast('Choisis une image.');
  try{
    const url=URL.createObjectURL(file); const img=new Image();
    await new Promise((ok,ko)=>{ img.onload=ok; img.onerror=ko; img.src=url; });
    const sz=320, c=document.createElement('canvas'); c.width=sz; c.height=sz; const k=Math.min(img.width,img.height);
    c.getContext('2d').drawImage(img,(img.width-k)/2,(img.height-k)/2,k,k,0,0,sz,sz); URL.revokeObjectURL(url);
    portrait=c.toDataURL('image/jpeg',0.85); savePortrait(); render(); setAppIcon(); toast('📷 Portrait mis à jour.');
  }catch(e){ toast('Image illisible.'); }
}
async function saveFile(name,data,type,okMsg){
  if(downloadsNS){ try{ await downloadsNS.save({filename:name,data}); toast(okMsg); }catch(e){ toast(e&&e.code==='declined'?'Téléchargement annulé.':'Téléchargement impossible ici ('+(e&&e.code||'erreur')+').'); } return; }
  try{ const url=URL.createObjectURL(new Blob([data],{type})); const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),4000); toast(okMsg); }catch(e){ toast('Téléchargement impossible.'); }
}
async function importAllFile(file){
  if(!file) return; let d;
  try{ d=JSON.parse(await file.text()); }catch(e){ return toast('Fichier illisible.'); }
  if(!d||d.app!=='fiches-dnd'||!d.chars||typeof d.chars!=='object') return toast('Ce fichier n\'est pas une sauvegarde de personnages.');
  let n=0;
  for(const [id,c] of Object.entries(d.chars)){
    if(!/^[a-z0-9-]{1,40}$/i.test(id)||!c||!c.data||!c.data.stats) continue;
    const data=migrate(c.data); n++;
    try{ localStorage.setItem(sheetKey(id),JSON.stringify(data)); if(c.portrait&&/^data:image\/(jpeg|png|webp);base64,/.test(c.portrait)) localStorage.setItem(portKey(id),c.portrait); }catch(e){}
    const i=roster.findIndex(x=>x.id===id); if(i>=0) roster[i]=summ(id,data); else roster.push(summ(id,data));
    if(dbNS&&!readOnly){ try{ await dbNS.doc(sheetPath(id)).set({data:clone(data),updatedAt:new Date().toISOString()}); if(c.portrait) await dbNS.doc(portPath(id)).set({img:c.portrait,updatedAt:new Date().toISOString()}); }catch(e){} }
  }
  cacheRoster(); if(rosterRef&&!readOnly) rosterRef.set({list:roster}).catch(()=>{});
  const target=d.current&&d.chars[d.current]?d.current:Object.keys(d.chars)[0];
  if(target===curId){ S=loadLocal(curId)||S; try{ portrait=localStorage.getItem(portKey(curId))||''; }catch(e){} render(); }
  else await switchChar(target);
  toast(`${n} personnage(s) importé(s).`);
}
async function setAppIcon(){
  try{ const src=portraitSrc(); if(!src||!deskNS||!deskNS.app) return;
    const img=new Image(); await new Promise((ok,ko)=>{ img.onload=ok; img.onerror=ko; img.src=src; });
    const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
    g.fillStyle='#0e1711'; g.beginPath(); if(g.roundRect) g.roundRect(0,0,256,256,56); else g.rect(0,0,256,256); g.fill(); g.save(); g.beginPath(); if(g.roundRect) g.roundRect(8,8,240,240,50); else g.rect(8,8,240,240); g.clip();
    const k=Math.min(img.width,img.height); g.drawImage(img,(img.width-k)/2,(img.height-k)/2,k,k,8,8,240,240); g.restore();
    await deskNS.app.dock.setIcon(c.toDataURL('image/png'));
  }catch(e){}
}
function savePortrait(){ try{ portrait?localStorage.setItem(portKey(curId),portrait):localStorage.removeItem(portKey(curId)); }catch(e){}
  if(portraitRef&&!readOnly) portraitRef.set({img:portrait||'',updatedAt:new Date().toISOString()}).catch(()=>toast('Portrait non enregistré en ligne.')); }
app.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.bind && el.type!=='checkbox' && el.tagName!=='SELECT'){ applyBind(el); save(); }
  else if(el.dataset.mbind && modal && el.type!=='checkbox' && el.tagName!=='SELECT'){ modal[el.dataset.mbind]=el.value; if(el.dataset.mbind==='q') render(); }
  else if(el.dataset.bq!=null){ biblio.q=el.value; biblio.lim=40; const st=el.selectionStart; render(); const n=document.querySelector('[data-bq]'); if(n){ n.focus(); try{ n.setSelectionRange(st,st); }catch(e){} } }
  else if(el.id==='importBox'){ importText=el.value; }
  else if(el.id==='newItem'){ newItemText=el.value; }
});
const focusOld={};
document.addEventListener('focusin',e=>{ const b=e.target&&e.target.dataset&&e.target.dataset.bind; if(b) focusOld[b]=getP(b); });
const COIN={pc:'pc',pa:'pa',pe:'pe',po:'po',pp:'pp'};
function logBind(p,old){
  const nv=getP(p); if(old===undefined||String(old)===String(nv)) return;
  let m;
  if((m=/^coins\.(\w+)$/.exec(p))){ const d=(+nv||0)-(+old||0); addLog(`💰 ${d>0?'+':''}${d} ${COIN[m[1]]} (${old} → ${nv})`); }
  else if((m=/^equipment\.(\d+)\.qty$/.exec(p))){ const it=S.equipment[+m[1]]; addLog(`🎒 ${it?it.name:'Objet'} : ${old} → ${nv}`); }
  else if((m=/^equipment\.(\d+)\.name$/.exec(p))){ addLog(`🎒 Objet renommé : ${old} → ${nv}`); }
  else if((m=/^attune\.(\d+)$/.exec(p))){ addLog(nv?`✨ Harmonisé : ${nv}`:`✨ Harmonisation retirée : ${old}`); }
  else if(p==='familiar.form'&&nv){ addLog(`🐾 Familier : ${nv}`); }
  else return;
  delete focusOld[p];
}
app.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='portraitFile'||el.id==='portraitFile2'){ onPortraitFile(el.files&&el.files[0]); return; }
  if(el.id==='importAllFile'){ importAllFile(el.files&&el.files[0]); el.value=''; return; }
  if(el.dataset.bind){ applyBind(el); logBind(el.dataset.bind, focusOld[el.dataset.bind]); focusOld[el.dataset.bind]=getP(el.dataset.bind);
    if(preFocus&&preFocus!==JSON.stringify(S)) pushUndo(preFocus); preFocus=JSON.stringify(S); save(); setTimeout(render,0); }
  else if(el.dataset.mbind && modal){ if(el.dataset.pick){ const k=el.dataset.mbind; if(el.value==='__autre'){ uiOther[k]=true; modal[k]=''; } else { uiOther[k]=false; modal[k]=el.value; } setTimeout(render,0); return; } modal[el.dataset.mbind]=el.type==='checkbox'?el.checked:el.value; if(el.tagName==='SELECT'||el.type==='checkbox') setTimeout(render,0); }
});
app.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]'); if(!el||el.disabled) return;
  const f=A[el.dataset.act]; if(!f) return;
  if(el.dataset.act==='modalBg'){ f(el.dataset.arg,e); return; }
  if(!['del','importJson','logClear','charDel'].includes(el.dataset.act)) confirmKey=null;
  const pre=NOUNDO.has(el.dataset.act)?null:JSON.stringify(S);
  f(el.dataset.arg,e);
  if(pre&&pre!==JSON.stringify(S)){ pushUndo(pre); const u=document.querySelectorAll('[data-act="undo"]'); u.forEach(b=>b.disabled=false); }
});
app.addEventListener('keydown',e=>{
  if(e.key==='Enter' && e.target.id==='hpAmt'){ e.preventDefault(); }
  if(e.key==='Enter' && e.target.id==='newItem'){ e.preventDefault(); A.addItem(); }
  if(e.key==='Enter' && e.target.id==='xpAmt'){ e.preventDefault(); A.xpAdd(); }
  if(e.key==='Escape' && modal){ modal=null; render(); }
});
app.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.classList&&d.classList.contains('invcat')&&invOpen) invOpen[d.dataset.cat]=d.open; },true);
document.addEventListener('focusout',()=>{ setTimeout(()=>{ if(pendingRender && !isTyping()) render(); },50); });

