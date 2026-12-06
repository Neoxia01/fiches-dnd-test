/* Synchronisation en ligne avec Supabase : compte (e-mail + mot de passe) et stockage des fiches.
   L'adaptateur reproduit l'interface de stockage déjà utilisée par l'appli
   (doc(chemin).get / set / delete / onSnapshot), pour que le reste du code ne change pas. */
"use strict";
const SB = (typeof supabase !== 'undefined' && typeof SUPABASE_URL === 'string' && SUPABASE_URL)
  ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
let sbUser = null, sbChannel = null, logoutArmed = false;
const sbListeners = new Map();   // chemin → Set de fonctions

function sbSnap(body, pending){ return { exists: body != null, data: () => body, metadata: { hasPendingWrites: !!pending } }; }
function sbErr(error){
  const msg = String(error && (error.message || error.code) || '');
  const code = /row-level security|permission|JWT|401|403/i.test(msg) ? 'invalid_argument'
    : /too large|payload|413/i.test(msg) ? 'invalid_argument'
    : /fetch|network|Failed|timeout|5\d\d/i.test(msg) ? 'unavailable' : 'unavailable';
  const e = new Error(msg); e.code = code; return e;
}
function sbEmit(path, body){ const set = sbListeners.get(path); if(set) set.forEach(fn => { try{ fn(sbSnap(body, false)); }catch(e){} }); }

function sbDoc(path){
  return {
    async get(){
      const { data, error } = await SB.from('documents').select('body').eq('path', path).maybeSingle();
      if(error) throw sbErr(error);
      return sbSnap(data ? data.body : null, false);
    },
    async set(body){
      const { error } = await SB.from('documents').upsert({ owner: sbUser.id, path, body }, { onConflict: 'owner,path' });
      if(error) throw sbErr(error);
    },
    async delete(){
      const { error } = await SB.from('documents').delete().eq('path', path);
      if(error) throw sbErr(error);
    },
    onSnapshot(next, onError){
      let alive = true;
      const fn = snap => { if(alive) next(snap); };
      if(!sbListeners.has(path)) sbListeners.set(path, new Set());
      sbListeners.get(path).add(fn);
      this.get().then(fn).catch(e => { if(alive && onError) onError(e); });
      return () => { alive = false; const s = sbListeners.get(path); if(s) s.delete(fn); };
    }
  };
}
const sbDb = { doc: sbDoc };

/* Temps réel : une seule souscription pour tous les documents du compte */
function sbRealtime(){
  if(sbChannel) SB.removeChannel(sbChannel);
  sbChannel = SB.channel('documents-' + sbUser.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'documents', filter: 'owner=eq.' + sbUser.id }, p => {
      if(p.eventType === 'DELETE'){ if(p.old && p.old.path) sbEmit(p.old.path, null); }
      else if(p.new && p.new.path) sbEmit(p.new.path, p.new.body);
    })
    .subscribe();
}

/* Au premier passage d'un appareil en ligne : envoie les personnages enregistrés localement
   qui n'existent pas encore dans le compte (rien n'est écrasé). */
async function sbUploadLocal(){
  let remoteRoster = [];
  try{ const s = await sbDoc('meta/roster').get(); if(s.exists && Array.isArray(s.data().list)) remoteRoster = s.data().list; }catch(e){}
  const remoteIds = new Set(remoteRoster.map(x => x.id));
  const merged = remoteRoster.slice();
  let sent = 0;
  for(const r of roster){
    if(remoteIds.has(r.id)) continue;
    let data = null; try{ const raw = localStorage.getItem(sheetKey(r.id)); data = raw ? JSON.parse(raw) : null; }catch(e){}
    if(!data) continue;                     // fiche jamais modifiée sur cet appareil : rien à envoyer
    try{
      const existing = await sbDoc(sheetPath(r.id)).get();
      if(!existing.exists){ await sbDoc(sheetPath(r.id)).set({ data, updatedAt: new Date().toISOString() }); sent++; }
      let img = ''; try{ img = localStorage.getItem(portKey(r.id)) || ''; }catch(e){}
      if(img) await sbDoc(portPath(r.id)).set({ img, updatedAt: new Date().toISOString() });
      merged.push(r);
    }catch(e){}
  }
  if(merged.length !== remoteRoster.length){ try{ await sbDoc('meta/roster').set({ list: merged }); }catch(e){} }
  if(merged.length){ roster = merged; cacheRoster(); }
  return sent;
}

/* ===== Écran de connexion / compte ===== */
const AUTH_SKIP_KEY = 'auth-skip';
function authSkipped(){ try{ return localStorage.getItem(AUTH_SKIP_KEY) === '1'; }catch(e){ return false; } }
function closeAuth(){ const o = document.getElementById('auth'); if(o) o.remove(); }
function openAuth(mode){
  closeAuth();
  const o = document.createElement('div'); o.id = 'auth'; o.className = 'auth-ov';
  if(sbUser){
    o.innerHTML = `<div class="auth-box" role="dialog" aria-modal="true" aria-labelledby="auth-t">
      <h2 id="auth-t" class="cz">Mon compte</h2>
      <p class="auth-p">Connecté en tant que <b>${esc(sbUser.email || '')}</b>.<br>Tes personnages sont enregistrés en ligne et synchronisés entre tes appareils.</p>
      <div class="auth-row"><button class="btn" data-auth="close">Fermer</button><button class="btn" data-auth="logout">Se déconnecter</button></div></div>`;
  } else {
    const signup = mode === 'signup';
    o.innerHTML = `<div class="auth-box" role="dialog" aria-modal="true" aria-labelledby="auth-t">
      <h2 id="auth-t" class="cz">${signup ? 'Créer un compte' : 'Connexion'}</h2>
      <p class="auth-p">${signup ? 'Ton compte garde tes personnages en ligne et les synchronise entre ton téléphone et ton PC.' : 'Connecte-toi pour retrouver tes personnages sur tous tes appareils.'}</p>
      <form id="auth-form" novalidate>
        <label class="auth-l" for="auth-mail">E-mail</label>
        <input id="auth-mail" type="email" autocomplete="email" required>
        <label class="auth-l" for="auth-pass">Mot de passe</label>
        <input id="auth-pass" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="6" required>
        ${signup ? '<label class="auth-l" for="auth-pass2">Confirme le mot de passe</label><input id="auth-pass2" type="password" autocomplete="new-password" minlength="6" required>' : ''}
        <p id="auth-msg" class="auth-msg" role="status"></p>
        <button class="btn pri auth-main" type="submit">${signup ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <div class="auth-alt">
        ${signup ? '<button class="btn sm" data-auth="login">J\'ai déjà un compte</button>' : '<button class="btn sm" data-auth="signup">Créer un compte</button><button class="btn sm" data-auth="reset">Mot de passe oublié</button>'}
        <button class="btn sm" data-auth="skip">Continuer sans compte</button>
      </div></div>`;
  }
  document.body.appendChild(o);
  const f = o.querySelector('#auth-mail'); if(f) f.focus();
  const form = o.querySelector('#auth-form');
  if(form) form.addEventListener('submit', ev => { ev.preventDefault(); authSubmit(mode === 'signup'); });
}
function authMsg(t, ok){ const m = document.getElementById('auth-msg'); if(m){ m.textContent = t; m.className = 'auth-msg' + (ok ? ' ok' : ''); } }
const AUTH_FR = [
  [/Invalid login credentials/i, 'E-mail ou mot de passe incorrect.'],
  [/Email not confirmed/i, 'Confirme d\'abord ton adresse : clique sur le lien reçu par e-mail.'],
  [/User already registered/i, 'Un compte existe déjà avec cet e-mail : connecte-toi.'],
  [/Password should be at least/i, 'Le mot de passe doit faire au moins 6 caractères.'],
  [/Signups not allowed/i, 'Les inscriptions sont fermées : demande à l\'administrateur de te créer un compte.'],
  [/rate limit|too many/i, 'Trop de tentatives : réessaie dans quelques minutes.'],
  [/fetch|network/i, 'Connexion impossible : vérifie ta connexion Internet.']
];
const authFr = e => { const m = String(e && e.message || e || ''); const r = AUTH_FR.find(([re]) => re.test(m)); return r ? r[1] : 'Erreur : ' + m; };
async function authSubmit(signup){
  const email = (document.getElementById('auth-mail').value || '').trim();
  const pass = document.getElementById('auth-pass').value || '';
  if(!/^\S+@\S+\.\S+$/.test(email)) return authMsg('Entre une adresse e-mail valide.');
  if(pass.length < 6) return authMsg('Le mot de passe doit faire au moins 6 caractères.');
  if(signup && pass !== document.getElementById('auth-pass2').value) return authMsg('Les deux mots de passe ne sont pas identiques.');
  const btn = document.querySelector('.auth-main'); if(btn) btn.disabled = true;
  authMsg(signup ? 'Création du compte…' : 'Connexion…', true);
  try{
    if(signup){
      const { data, error } = await SB.auth.signUp({ email, password: pass, options: { emailRedirectTo: location.href.split('#')[0] } });
      if(error) throw error;
      if(!data.session){ authMsg('Compte créé. Ouvre l\'e-mail de confirmation, clique sur le lien, puis connecte-toi ici.', true); if(btn) btn.disabled = false; return; }
    } else {
      const { error } = await SB.auth.signInWithPassword({ email, password: pass });
      if(error) throw error;
    }
  }catch(e){ authMsg(authFr(e)); if(btn) btn.disabled = false; }
}
async function authReset(){
  const email = (document.getElementById('auth-mail').value || '').trim();
  if(!/^\S+@\S+\.\S+$/.test(email)) return authMsg('Entre d\'abord ton adresse e-mail ci-dessus.');
  const { error } = await SB.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] });
  authMsg(error ? authFr(error) : 'Si un compte existe, un e-mail pour choisir un nouveau mot de passe vient d\'être envoyé.', !error);
}
document.addEventListener('click', async ev => {
  const a = ev.target.closest && ev.target.closest('[data-auth]');
  if(a){
    const k = a.dataset.auth;
    if(k === 'close') closeAuth();
    else if(k === 'signup' || k === 'login' || k === 'account') openAuth(k);
    else if(k === 'reset') authReset();
    else if(k === 'skip'){ try{ localStorage.setItem(AUTH_SKIP_KEY, '1'); }catch(e){} closeAuth(); toast('Mode local : tes personnages restent sur cet appareil. Pour te connecter plus tard : Carnet → Réglages → Compte.'); }
    else if(k === 'logout'){
      /* Deux clics pour éviter une déconnexion par erreur (le bouton du panneau Compte déconnecte directement) */
      if(!a.closest('#auth') && !logoutArmed){ logoutArmed = true; render(); setTimeout(() => { if(logoutArmed){ logoutArmed = false; render(); } }, 4000); return; }
      logoutArmed = false; await sbLogout();
    }
    return;
  }
  if(SB && ev.target.closest && ev.target.closest('.sync')) openAuth(sbUser ? 'account' : 'login');
});
document.addEventListener('keydown', ev => { if(ev.key === 'Escape' && document.getElementById('auth')) closeAuth(); });

/* Déconnexion : enregistre ce qui est en attente, puis efface de l'appareil les fiches du compte
   (elles restent en ligne) pour qu'une autre personne connectée ici ne les récupère pas. */
async function sbLogout(){
  closeAuth();
  try{ clearTimeout(saveT); if(dirty || saving) await flush(); }catch(e){}
  try{ await SB.auth.signOut(); }catch(e){}
  try{
    const keys = []; for(let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.filter(k => /^(roster|cur-char|antwan-sheet|antwan-portrait|sheet-|portrait-)/.test(k)).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem(AUTH_SKIP_KEY);
    sessionStorage.setItem('after-logout', '1');
  }catch(e){}
  location.reload();
}
try{ if(sessionStorage.getItem('after-logout')){ sessionStorage.removeItem('after-logout'); setTimeout(() => toast('Déconnecté. Tes personnages restent dans ton compte en ligne.'), 300); } }catch(e){}

/* Démarre la synchronisation après connexion (appelé par demarrage.js) */
async function sbStart(onDb){
  if(!SB) return false;
  let started = false;
  const go = async user => {
    if(started && sbUser && user && user.id === sbUser.id) return;
    sbUser = user; started = true;
    closeAuth();
    try{ localStorage.removeItem(AUTH_SKIP_KEY); }catch(e){}
    render();                                   // l'écran affiche tout de suite le compte connecté
    let n = 0;
    try{ n = await sbUploadLocal(); }catch(e){}
    onDb(sbDb);
    render();
    /* La fiche ouverte n'existe pas encore en ligne : on l'envoie tout de suite (rien n'est écrasé),
       et la liste des personnages du compte est créée si elle n'existe pas encore. */
    try{
      const cur = await sbDoc(sheetPath(curId)).get();
      if(!cur.exists) save();
      const ro = await sbDoc('meta/roster').get();
      if(!ro.exists){ ensureRoster(); await sbDoc('meta/roster').set({ list: roster }); }
    }catch(e){}
    try{ sbRealtime(); }catch(e){}
    if(typeof bddSync==='function') bddSync().catch(()=>{});
    toast(n ? `Connecté : ${n} personnage(s) de cet appareil envoyé(s) en ligne.` : 'Connecté : synchronisation en ligne active.');
  };
  SB.auth.onAuthStateChange((evt, session) => {
    if(evt === 'PASSWORD_RECOVERY'){ setTimeout(askNewPassword, 0); return; }
    /* Recommandation Supabase : ne pas appeler d'autres fonctions Supabase pendant cet événement,
       sinon elles peuvent rester bloquées. On reporte donc le démarrage juste après. */
    if(session && session.user){ const u = session.user; setTimeout(() => { go(u).catch(() => {}); }, 0); }
    else if(evt === 'SIGNED_OUT' && started){
      started = false; sbUser = null; dbNS = null; ref = null; rosterRef = null;
      if(sbChannel){ SB.removeChannel(sbChannel); sbChannel = null; }
      setStatus('offline'); toast('Déconnecté : les modifications restent sur cet appareil.'); render();
    }
  });
  const { data } = await SB.auth.getSession();
  if(data && data.session && data.session.user){ await go(data.session.user); return true; }
  if(!authSkipped()) openAuth('login');
  return false;
}
async function askNewPassword(){
  closeAuth();
  const o = document.createElement('div'); o.id = 'auth'; o.className = 'auth-ov';
  o.innerHTML = `<div class="auth-box" role="dialog" aria-modal="true" aria-labelledby="auth-t"><h2 id="auth-t" class="cz">Nouveau mot de passe</h2>
    <form id="auth-np"><label class="auth-l" for="auth-pass">Nouveau mot de passe</label><input id="auth-pass" type="password" autocomplete="new-password" minlength="6" required>
    <p id="auth-msg" class="auth-msg" role="status"></p><button class="btn pri auth-main" type="submit">Enregistrer</button></form></div>`;
  document.body.appendChild(o);
  o.querySelector('#auth-np').addEventListener('submit', async ev => {
    ev.preventDefault(); const p = document.getElementById('auth-pass').value || '';
    if(p.length < 6) return authMsg('Au moins 6 caractères.');
    const { error } = await SB.auth.updateUser({ password: p });
    if(error) authMsg(authFr(error)); else { closeAuth(); toast('Mot de passe modifié.'); }
  });
}
