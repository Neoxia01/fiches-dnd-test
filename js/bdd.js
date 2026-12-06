/* Base de règles D&D 2024 (sorts, dons, classes, espèces, objets…) :
   lue dans Supabase une fois connecté, puis gardée sur l'appareil (IndexedDB) pour marcher hors ligne. */
"use strict";
const BDD = { pret: false, version: null, maj: null, cats: {}, charge: false, erreur: '' };
const BDD_IDB = 'fiches-dnd-bdd';

function bddIdb(){
  return new Promise((ok, ko) => {
    if(!window.indexedDB) return ko(new Error('IndexedDB indisponible'));
    const r = indexedDB.open(BDD_IDB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cache');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
async function bddIdbGet(){ const db = await bddIdb(); return new Promise((ok, ko) => { const q = db.transaction('cache').objectStore('cache').get('tout'); q.onsuccess = () => ok(q.result || null); q.onerror = () => ko(q.error); }); }
async function bddIdbSet(v){ const db = await bddIdb(); return new Promise((ok, ko) => { const t = db.transaction('cache', 'readwrite'); t.objectStore('cache').put(v, 'tout'); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); }

function bddApplique(c){
  BDD.cats = c.cats || {}; BDD.version = c.version || null; BDD.maj = c.maj || null;
  BDD.pret = Object.keys(BDD.cats).length > 0;
  BDD._sorts = null;
}
/* Au démarrage : relit la copie locale */
async function bddChargeCache(){
  try{ const c = await bddIdbGet(); if(c){ bddApplique(c); if(typeof render === 'function' && !isTyping()) render(); } }catch(e){}
}
/* Une fois connecté : télécharge la base si elle a changé (ou si force) */
async function bddSync(force){
  if(typeof SB === 'undefined' || !SB || !sbUser || BDD.charge) return false;
  BDD.charge = true; BDD.erreur = '';
  try{
    const { data: meta, error: e1 } = await SB.from('ref_meta').select('valeur').eq('cle', 'version').maybeSingle();
    if(e1) throw e1;
    const version = meta ? meta.valeur : '?';
    if(!force && BDD.pret && BDD.version === version) return false;
    const cats = {}, PAGE = 500;
    for(let from = 0; ; from += PAGE){
      const { data, error } = await SB.from('ref_entries').select('categorie,id,data').order('categorie').order('id').range(from, from + PAGE - 1);
      if(error) throw error;
      (data || []).forEach(r => { const d = r.data || {}; if(!d.id) d.id = r.id; (cats[r.categorie] = cats[r.categorie] || []).push(d); });
      if(!data || data.length < PAGE) break;
    }
    const c = { version, maj: Date.now(), cats };
    bddApplique(c);
    try{ await bddIdbSet(c); }catch(e){}
    if(typeof render === 'function' && !isTyping()) render();
    return true;
  }catch(e){ BDD.erreur = String(e && e.message || e); return false; }
  finally{ BDD.charge = false; }
}

const bddListe = cat => BDD.cats[cat] || [];
const bddNorm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").trim();
/* Texte de la base : on échappe tout puis on ne réautorise que gras/italique/retour à la ligne */
const bddHtml = s => esc(s).replace(/&lt;(\/?)(b|i|em|strong)&gt;/g, '<$1$2>').replace(/&lt;br\s*\/?&gt;/g, '<br>');
const bddParas = a => (Array.isArray(a) ? a : (a ? [a] : [])).map(p => typeof p === 'string' ? `<p>${bddHtml(p)}</p>`
  : (p && p.nom ? `<p><b>${bddHtml(p.nom)}.</b> ${bddHtml(p.description || '')}</p>` : '')).join('');
const bddTexte = a => (Array.isArray(a) ? a : (a ? [a] : [])).map(p => String(typeof p === 'string' ? p : (p && p.nom ? p.nom + '. ' + (p.description || '') : '')).replace(/<[^>]+>/g, '')).join('\n');

/* Sorts au format de la fiche */
function bddSorts(){
  if(BDD._sorts) return BDD._sorts;
  BDD._sorts = bddListe('sorts').map(s => ({
    lvl: +s.niveau || 0, name: s.nom, en: s.nom_en || '', sc: s.ecole || '', classes: s.classes || [],
    c: !!s.concentration, r: !!s.rituel, m: /\bM\b/.test(s.composantes || ''), comp: s.composantes || '',
    cast: s.incantation || '—', range: s.portee || '—', dur: s.duree || '—',
    eff: bddTexte(s.description) + ((s.niveau_superieur || []).length ? '\n' + bddTexte(s.niveau_superieur) : ''),
    desc: s.description || [], sup: s.niveau_superieur || [], source: s.source || '', id: s.id
  })).sort((a, b) => a.lvl - b.lvl || a.name.localeCompare(b.name, 'fr'));
  return BDD._sorts;
}
/* Retrouve un sort de la base par nom français ou anglais */
function bddSort(n){
  const k = bddNorm(n); if(!k) return null;
  return bddSorts().find(s => bddNorm(s.name) === k || bddNorm(s.en) === k) || null;
}
/* Le personnage connaît-il ce sort ? (noms anciens en minuscules ou anglais acceptés) */
const spellOwned = c => S.spells.find(s => bddNorm(s.name) === bddNorm(c.name) || (c.en && s.en && bddNorm(s.en) === bddNorm(c.en)));

/* Catégories de la bibliothèque */
const BIBLIO_CATS = [
  ['sorts', 'Sorts'], ['dons', 'Dons'], ['classes', 'Classes'], ['especes', 'Espèces'], ['historiques', 'Historiques'],
  ['objets_magiques', 'Objets magiques'], ['equipement', 'Équipement'], ['manifestations', 'Manifestations occultes'],
  ['poisons', 'Poisons'], ['herbes', 'Herbes'], ['regles', 'Règles']
];
function biblioEntrees(cat){
  if(cat === 'equipement') return Object.keys(BDD.cats).filter(k => k.startsWith('equipement_')).flatMap(k => bddListe(k).map(e => Object.assign({ _cat: k }, e)));
  return bddListe(cat).map(e => Object.assign({ _cat: cat }, e));
}
const EQ_LIB = { armes: 'Arme', armures: 'Armure', armes_a_feu: 'Arme à feu', munitions: 'Munitions', outils: 'Outil', equipement_aventurier: 'Équipement', montures_vehicules: 'Monture / véhicule', paquetages: 'Paquetage', poisons: 'Poison', monnaie: 'Monnaie', babioles: 'Babiole', proprietes_armes: 'Propriété d\'arme', pages: 'Règle d\'équipement' };
const bddNom = e => e.nom || e.titre || e.description || e.id;
function biblioSousTitre(e){
  const c = e._cat;
  if(c === 'sorts') return `${+e.niveau ? 'Niveau ' + e.niveau : 'Sort mineur'} · ${e.ecole || ''}${e.rituel ? ' · rituel' : ''}${e.concentration ? ' · concentration' : ''}`;
  if(c === 'dons') return `Don ${e.categorie ? '— ' + e.categorie : ''}${e.prerequis ? ' · prérequis : ' + e.prerequis : ''}`;
  if(c === 'objets_magiques') return e.entete || [e.type, e.rarete].filter(Boolean).join(', ');
  if(c === 'especes') return [e.type_creature, e.taille, e.vitesse && 'vitesse ' + e.vitesse].filter(Boolean).join(' · ');
  if(c === 'historiques') return (e.caracteristiques || []).join(', ') + (e.don_origine ? ' · don : ' + e.don_origine : '');
  if(c === 'classes') return `Dé de vie ${e.de_vie || '?'} · ${e.caracteristique_principale || ''}`;
  if(c === 'manifestations') return e.prerequis ? 'Prérequis : ' + e.prerequis : 'Manifestation occulte';
  if(c === 'poisons') return [e.type, e.nature, e.prix_po != null && e.prix_po + ' po'].filter(Boolean).join(' · ');
  if(c === 'herbes') return [e.effet, e.preparation, e.terrain, e.prix_po != null && e.prix_po + ' po'].filter(Boolean).join(' · ');
  if(c && c.startsWith('equipement_')) return [EQ_LIB[c.slice(11)] || c.slice(11), e.categorie, e.degats && e.degats + ' ' + (e.type_degats || ''), e.ca && 'CA ' + e.ca, e.prix, e.poids].filter(Boolean).join(' · ');
  return e.source || '';
}
const kv = (k, v) => v == null || v === '' || (Array.isArray(v) && !v.length) ? '' : `<div><b>${esc(k)} :</b> ${bddHtml(Array.isArray(v) ? v.join(', ') : v)}</div>`;
function biblioDetail(e){
  const c = e._cat; let h = '';
  if(c === 'sorts') h = `<div class="small">${kv('Incantation', e.incantation)}${kv('Portée', e.portee)}${kv('Composantes', e.composantes)}${kv('Durée', e.duree)}${kv('Classes', e.classes)}</div>`
    + bddParas(e.description) + ((e.niveau_superieur || []).length ? `<p><b>Niveau supérieur.</b></p>${bddParas(e.niveau_superieur)}` : '');
  else if(c === 'especes') h = `<div class="small">${kv('Type', e.type_creature)}${kv('Taille', e.taille)}${kv('Vitesse', e.vitesse)}</div>` + bddParas(e.traits)
    + ((e.lignages || []).length ? '<p><b>Lignages</b></p>' + e.lignages.map(l => typeof l === 'string' ? `<p>${bddHtml(l)}</p>` : `<p><b>${bddHtml(l.nom || '')}.</b> ${bddHtml(l.description || bddTexte(l.traits || ''))}</p>`).join('') : '');
  else if(c === 'historiques') h = `<div class="small">${kv('Caractéristiques', e.caracteristiques)}${kv('Don d\'origine', e.don_origine)}${kv('Compétences', e.competences)}${kv('Outil', e.outil)}${e.equipement ? Object.entries(e.equipement).map(([k, v]) => kv('Équipement ' + k, v)).join('') : ''}</div>`;
  else if(c === 'classes') h = bddParas(e.description) + `<div class="small">${kv('Dé de vie', e.de_vie)}${kv('Jets de sauvegarde', e.jets_de_sauvegarde)}${kv('Compétences', e.competences && ((e.competences.nombre || '') + ' parmi ' + (e.competences.choix || []).join(', ')))}${kv('Armes', e.maitrise_armes)}${kv('Armures', e.formation_armures)}${kv('Outils', e.maitrise_outils)}</div>`
    + (e.capacites || []).map(k => `<details><summary>Niv ${k.niveau} — ${esc(k.nom)}</summary>${bddParas(k.description)}</details>`).join('')
    + ((e.sous_classes || []).length ? '<p><b>Sous-classes</b></p>' + e.sous_classes.map(s => `<details><summary>${esc(s.nom)}</summary>${bddParas(s.description)}${(s.capacites || []).map(k => `<p><b>Niv ${k.niveau} — ${bddHtml(k.nom)}.</b></p>${bddParas(k.description)}`).join('')}</details>`).join('') : '');
  else if(c === 'equipement_paquetages') h = kv('Contenu', e.contenu);
  else if(c === 'equipement_armes' || c === 'equipement_armes_a_feu') h = `<div class="small">${kv('Dégâts', (e.degats || '') + ' ' + (e.type_degats || ''))}${kv('Propriétés', e.proprietes)}${kv('Botte', e.botte)}${kv('Prix', e.prix)}${kv('Poids', e.poids)}</div>`;
  else if(c === 'equipement_armures') h = `<div class="small">${kv('CA', e.ca)}${kv('Force', e.force)}${kv('Discrétion', e.discretion)}${kv('Enfiler / retirer', e.temps_enfiler)}${kv('Prix', e.prix)}${kv('Poids', e.poids)}</div>`;
  else if(c === 'equipement_outils') h = `<div class="small">${kv('Caractéristique', e.caracteristique)}${kv('Utilisations', e.utilisations)}${kv('Fabrication', e.fabrication)}${kv('Prix', e.prix)}${kv('Poids', e.poids)}</div>`;
  else if(c && c.startsWith('equipement_') && c !== 'equipement_pages') h = `<div class="small">${Object.entries(e).filter(([k, v]) => !['id', 'nom', 'nom_en', 'description', '_cat', 'source', 'origine', 'jet'].includes(k) && (typeof v !== 'object' || Array.isArray(v))).map(([k, v]) => kv(k.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()), v)).join('')}</div>`;
  else if(c === 'regles') h = bddParas(e.description || e.texte || e.sections || []) || `<pre class="small" style="white-space:pre-wrap">${esc(JSON.stringify(e, null, 1))}</pre>`;
  if(!['sorts', 'classes', 'regles', 'equipement_babioles'].includes(c) && e.description) h += bddParas(e.description);
  return h + `<div class="muted small" style="margin-top:6px">${esc(e.source || '')}${e.nom_en ? ' · VO : ' + esc(e.nom_en) : ''}</div>`;
}

/* Espèces proposées dans la fiche : celles de la base (avec le nom anglais entre parenthèses), sinon la liste intégrée */
function especesListe(){
  if(!BDD.pret || !bddListe('especes').length) return SPECIES;
  const L = [...new Set(bddListe('especes').map(e => e.nom))].sort((a, b) => a.localeCompare(b, 'fr'));
  SPECIES.forEach(n => { if(!L.some(x => bddNorm(x) === bddNorm(n))) L.push(n); });
  return L;
}
/* « Elfe (Warcraft) » + « Elf (Warcraft) » → « Elfe (Elf) · Warcraft » */
function nomAvecVO(fr, en){
  fr = String(fr || ''); en = String(en || '');
  if(!en || bddNorm(en) === bddNorm(fr)) return fr;
  const suf = /\s*\(([^()]+)\)$/, a = fr.match(suf), b = en.match(suf);
  if(a && b && bddNorm(a[1]) === bddNorm(b[1])) return `${fr.replace(suf, '')} (${en.replace(suf, '')}) · ${a[1]}`;
  return `${fr} (${en})`;
}
function especeLabel(n){
  const e = bddListe('especes').find(x => bddNorm(x.nom) === bddNorm(n));
  return e ? nomAvecVO(n, e.nom_en) : n;
}
