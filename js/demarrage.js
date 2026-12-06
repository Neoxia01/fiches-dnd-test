/* Démarrage */
"use strict";
/* ================= DÉMARRAGE ================= */
{ const L=loadLocal(curId); if(L) S=L; else if(curId!=='antwan'){ curId='antwan'; const A=loadLocal('antwan'); if(A) S=A; } }
try{ portrait=localStorage.getItem(portKey(curId))||''; }catch(e){}
ensureRoster();
fetch('portrait.jpg').then(r=>r.ok?r.blob():null).then(b=>{ if(!b) return; const fr=new FileReader(); fr.onload=()=>{ defaultPortrait=String(fr.result).replace(/^data:[^;]*;/,'data:image/jpeg;'); if(!isTyping()) render(); setAppIcon(); }; fr.readAsDataURL(b); }).catch(()=>{});
{ const st=document.createElement('style'); st.textContent=PRINT_CSS.replace(/(^|\})\s*([^{}@]+)\{/g,(m0,a,b)=>a+' '+b.split(',').map(x=>'.ps '+x.trim()).join(',')+'{'); document.head.appendChild(st); }
render();
if(typeof bddChargeCache==='function') bddChargeCache();
/* Branche un stockage en ligne (celui de Claude ou Supabase) sur l'appli */
function startCloud(db){
  dbNS=db;
  try{ rosterRef=db.doc('meta/roster'); rosterRef.onSnapshot(sn=>{ if(sn.metadata.hasPendingWrites) return; const d=sn.exists&&sn.data(); if(d&&Array.isArray(d.list)&&d.list.length){ roster=d.list.filter(x=>x&&typeof x.id==='string'&&/^[a-z0-9-]{1,40}$/i.test(x.id)); ensureRoster(); cacheRoster(); if(modal&&modal.type==='chars') render(); } },()=>{}); }catch(e){}
  attachChar();
}
(async()=>{
  let db=null;
  try{ db = window.claude && typeof window.claude.use==='function' ? await window.claude.use('db') : null; }catch(e){ db=null; }
  try{ downloadsNS = window.claude ? await window.claude.use('downloads') : null; }catch(e){ downloadsNS=null; }
  try{ deskNS = window.claude ? await window.claude.use('desktop') : null; if(deskNS&&deskNS.install){ deskState=await deskNS.install.state(); render(); } if(deskNS&&deskNS.app&&deskNS.app.dock) setAppIcon(); }catch(e){ deskNS=null; }
  if(db){ startCloud(db); return; }
  /* Hors de Claude : synchronisation par compte Supabase (e-mail + mot de passe) si elle est configurée */
  if(typeof sbStart==='function' && SB){
    setStatus('offline');
    try{ await sbStart(startCloud); }catch(e){ setStatus('offline'); }
    return;
  }
  setStatus('offline');
})();
