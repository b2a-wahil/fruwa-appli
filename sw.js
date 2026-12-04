// FRUWA : garde une copie de l'appli pour qu'elle s'ouvre même sans réseau.
// Réseau d'abord (pour toujours avoir la dernière version), copie en secours.
const CACHE='fruwa-v6';
const FILES=['./','./index.html','./manifest.webmanifest','./supabase.js','./icones/fruwa-icone-180.png','./icones/fruwa-icone-192.png','./icones/fruwa-icone-512.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); self.skipWaiting() });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x))))); self.clients.claim() });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok&&new URL(e.request.url).origin===location.origin){ const c=r.clone(); caches.open(CACHE).then(x=>x.put(e.request,c)) } return r })
    .catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));
});
