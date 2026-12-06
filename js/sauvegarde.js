/* Sauvegarde locale / en ligne */
"use strict";
/* ================= SAUVEGARDE ================= */
/* « antwan » est l'identifiant historique du premier personnage : ses clés de sauvegarde sont gardées telles quelles pour ne pas perdre les données existantes. */
let curId='antwan', roster=[], rosterRef=null, dbNS=null, unsubSheet=null, unsubPortrait=null;
try{ curId=localStorage.getItem('cur-char')||'antwan'; roster=JSON.parse(localStorage.getItem('roster')||'[]'); }catch(e){}
const sheetKey = id => id==='antwan'?'antwan-sheet':'sheet-'+id;
const portKey = id => id==='antwan'?'antwan-portrait':'portrait-'+id;
const sheetPath = id => id==='antwan'?'sheets/antwan':'sheets/'+id;
const portPath = id => id==='antwan'?'sheets/portrait':'portraits/'+id;
const summ = (id,o) => ({id,name:o.name||'Sans nom',cls:o.cls||'',sub:o.subclass||'',species:o.species||'',level:+o.level||1});
function cacheLocal(){ try{ localStorage.setItem(sheetKey(curId),JSON.stringify(S)); }catch(e){} }
function cacheRoster(){ try{ localStorage.setItem('roster',JSON.stringify(roster)); }catch(e){} }
function ensureRoster(){ if(!roster.some(x=>x.id===curId)) roster.push(summ(curId,S)); }
function syncRoster(){ ensureRoster(); const sm=summ(curId,S), i=roster.findIndex(x=>x.id===curId); if(JSON.stringify(roster[i])!==JSON.stringify(sm)){ roster[i]=sm; cacheRoster(); if(rosterRef&&!readOnly) rosterRef.set({list:roster}).catch(()=>{}); } }
const SPECIES=['Aasimar','Drakéide','Elfe','Gnome','Goliath','Grung','Halfelin','Humain','Nain','Orc','Tieffelin'];
const BACKGROUNDS=['Acolyte','Artisan','Charlatan','Criminel','Ermite','Fermier','Garde','Guide','Marchand','Marin','Noble','Sage','Saltimbanque','Scribe','Soldat','Voyageur'];
const uiOther={};
function pickSel(attr,key,val,list,ph,lab){
  const v=String(val||''), custom=v&&!list.includes(v), other=custom||uiOther[key];
  return `<select ${attr}="${key}" data-pick="1"><option value="" ${!v&&!other?'selected':''}>— ${ph} —</option>${list.map(x=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(lab?lab(x):x)}</option>`).join('')}<option value="__autre" ${other?'selected':''}>Autre…</option></select>${other?` <input ${attr}="${key}" type="text" value="${esc(v)}" placeholder="Saisir…" style="width:130px">`:''}`;
}
function blankChar(f){
  const c=CLASSES[f.cls], lv=Math.max(1,Math.min(20,+f.level||1)), hd=c?c.hd:8;
  const o=clone(DEFAULT);
  Object.assign(o,{name:f.name||'Nouveau personnage',species:f.species||'',cls:f.cls||'',subclass:f.subclass||'',background:f.background||'',alignment:'',size:'',level:lv,xp:XPT[lv]||0,speed:'30 ft',initMisc:0,inspiration:false,
    stats:Object.fromEntries(SK.map(k=>[k,Math.max(1,Math.min(30,+f.stats[k]||10))])), saves:Object.fromEntries(SK.map(k=>[k,!!(c&&c.saves.includes(k))])),
    skills:DEFAULT.skills.map(x=>({name:x.name,stat:x.stat})),
    hp:{gains:[hd].concat(Array(lv-1).fill(hd/2+1)),current:0,temp:0,misc:0}, hdSpent:0, death:{s:0,f:0},
    armor:{name:'Sans armure',base:10,dex:true,maxDex:'',shieldOn:false,shield:2,misc:0},
    profs:{armor:'',weapons:'',tools:'',languages:'Commun'}, slotsUsed:{}, wsUsed:0, conc:'', shape:'', regainUsed:false, moonStepUsed:0,
    choices:{order:'',fury:''}, attacks:[], spells:[], forms:[], traits:[], equipment:[], coins:{pc:0,pa:0,pe:0,po:0,pp:0}, attune:['','',''],
    personality:{trait:'',ideal:'',bond:'',flaw:'',backstory:'',appearance:''}, notes:[], asiLog:[], lvlHist:[], prev:null, log:[],
    bath:false, exhaustion:0, conditions:[], foes:[], wp:{avail:false,active:false}, combat:{on:false,round:0,effects:[]}, turn:{a:false,b:false,r:false}, lastDC:10, res:{},
    kit:{uses:0,max:10,die:8}, berries:{n:0,exp:0}, familiar:{active:false,via:'',form:'',ref:'',nick:'',hpCur:0,notes:''} });
  const sv=S; S=o; o.hp.current=hpMax(); S=sv; return o;
}
function loadLocal(id){ try{ const c=localStorage.getItem(sheetKey(id)); return c?migrate(JSON.parse(c)):null; }catch(e){ return null; } }
async function switchChar(id){
  if(id===curId) { modal=null; return render(); }
  cacheLocal();
  if(dirty||saving){ clearTimeout(saveT); try{ await flush(); }catch(e){} }
  curId=id; try{ localStorage.setItem('cur-char',id); }catch(e){}
  const r=roster.find(x=>x.id===id);
  S=loadLocal(id)||(id==='antwan'?migrate(clone(DEFAULT)):blankChar({name:r?r.name:'…',cls:r?r.cls:'',level:r?r.level:1,stats:{}}));
  try{ portrait=localStorage.getItem(portKey(id))||''; }catch(e){ portrait=''; }
  undoStack=[]; modal=null; editing=false; confirmKey=null; tab='combat'; sub={combat:'main',perso:'stats',carnet:'journal'};
  if(location.hash!=='#combat') location.hash='combat';
  attachChar(); render(); window.scrollTo({top:0}); toast(`Personnage : ${S.name}`);
}
function attachChar(){
  if(!dbNS) return;
  if(unsubSheet) unsubSheet(); if(unsubPortrait) unsubPortrait();
  const myId=curId;
  try{ ref=dbNS.doc(sheetPath(myId)); }catch(e){ return; }
  unsubSheet=ref.onSnapshot(snap=>{
    if(myId!==curId) return;
    if(!readOnly && status!=='saving') setStatus('online');
    if(!snap.exists) return;
    if(snap.metadata.hasPendingWrites || dirty || saving) return;
    const body=snap.data(); if(!body||!body.data) return;
    const inc=migrate(clone(body.data));
    if(JSON.stringify(inc)!==JSON.stringify(S)){ S=inc; cacheLocal(); if(isTyping()) pendingRender=true; else render(); }
  }, err=>{ setStatus(err&&err.code==='revoked'?'readonly':'offline'); if(err&&err.code==='revoked'){ readOnly=true; editing=false; render(); } });
  try{ portraitRef=dbNS.doc(portPath(myId)); unsubPortrait=portraitRef.onSnapshot(sn=>{ if(myId!==curId||sn.metadata.hasPendingWrites) return; const d=sn.exists&&sn.data(); const img=d&&typeof d.img==='string'?d.img:''; if(img!==portrait&&(img===''||/^data:image\//.test(img))){ portrait=img; try{ img?localStorage.setItem(portKey(myId),img):localStorage.removeItem(portKey(myId)); }catch(e){} if(!isTyping()) render(); } },()=>{}); }catch(e){}
}
function setStatus(s){ status=s; const el=document.getElementById('sync'); if(el){ el.className='sync '+(STANDALONE&&s==='offline'?'online':s); el.lastChild.textContent=' '+statusText(); } }
const STANDALONE = !(window.claude && typeof window.claude.use==='function');
function statusText(){ return {connecting:'Connexion…',online:'Synchronisé',saving:'Enregistrement…',offline:STANDALONE?'Enregistré sur cet appareil':'Hors ligne (sauvegarde locale)',readonly:'Lecture seule',error:'Erreur de sauvegarde'}[status]||status; }
function save(){
  cacheLocal();
  if(!ref || readOnly) return;
  dirty=true; setStatus('saving');
  clearTimeout(saveT); saveT=setTimeout(flush,700);
}
async function flush(){
  if(saving){ again=true; return; }
  saving=true; dirty=false;
  const r0=ref, d0=clone(S);
  try{
    await r0.set({data:d0, updatedAt:new Date().toISOString()});
    retried=false; setStatus('online'); syncRoster();
  }catch(e){
    const c=e&&e.code;
    if(c==='invalid_argument'){ readOnly=true; editing=false; setStatus('readonly'); toast('Modifications non enregistrées : fiche en lecture seule pour toi (ou trop volumineuse).'); render(); }
    else if(c==='quota_exceeded'){ setStatus('error'); toast('Espace de stockage plein : supprime d\'anciennes notes.'); }
    else if((c==='unavailable'||!c) && !retried){ retried=true; saving=false; setTimeout(flush,1200+Math.random()*1500); return; }
    else { setStatus('error'); }
  }
  saving=false;
  if(again){ again=false; flush(); }
}
function addLog(msg){ if(!msg) return; if(!Array.isArray(S.log)) S.log=[]; S.log.push({t:Date.now(),m:m2ft(String(msg))}); if(S.log.length>500) S.log=S.log.slice(-500); }
function commit(msg,nolog){ if(msg&&!nolog) addLog(msg); save(); render(); if(msg) toast(msg); }

