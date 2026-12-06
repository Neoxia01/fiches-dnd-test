const CACHE = 'fiches-dnd-v8';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/sorts-druide.js', 'js/classes.js', 'js/regles-druide.js', 'js/personnage-defaut.js', 'js/etat.js', 'js/outils.js', 'js/sauvegarde.js', 'js/rendu.js', 'js/modales.js', 'js/actions.js', 'js/evenements.js', 'js/vendor/supabase.js', 'js/config.js', 'js/supabase-sync.js', 'js/bdd.js', 'js/demarrage.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'portrait.jpg', 'antwan.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Stale-while-revalidate : l'app s'ouvre hors ligne et se met à jour en arrière-plan
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !fonts) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, {ignoreSearch: same});
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
