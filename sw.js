// FRUWA : garde une copie de l'appli pour qu'elle s'ouvre même sans réseau.
// Réseau d'abord (pour toujours avoir la dernière version), copie en secours.
const CACHE='fruwa-v31';
const FILES=['./','./index.html','./manifest.webmanifest','./supabase.js','./config.js','./splash.js','./app.js','./icones/fruwa-icone-180.png','./icones/fruwa-icone-192.png','./icones/fruwa-icone-512.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))); self.skipWaiting() });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!=='fruwa-badge').map(x=>caches.delete(x))))); self.clients.claim() });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok&&new URL(e.request.url).origin===location.origin){ const c=r.clone(); caches.open(CACHE).then(x=>x.put(e.request,c)) } return r })
    .catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));
});
// Notifications FRUWA
self.addEventListener('push',e=>{ let d={}; try{ d=e.data?e.data.json():{} }catch(_){ d={body:e.data?e.data.text():''} }
  e.waitUntil(Promise.all([bump(),self.registration.showNotification(d.title||'FRUWA',{body:d.body||'',icon:'icones/fruwa-icone-192.png',badge:'icones/fruwa-icone-192.png',data:{url:d.url||'./#app'}})])) });
self.addEventListener('notificationclick',e=>{ e.notification.close(); const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{ const c=l.find(x=>'focus' in x); return c?c.focus():clients.openWindow(url) })) });
// Pastille sur l'icône : +1 à chaque notification, remise à zéro à l'ouverture de l'appli
async function bump(){ try{ const c=await caches.open('fruwa-badge'); const r=await c.match('./badge-n'); const n=(r?parseInt(await r.text())||0:0)+1;
  await c.put('./badge-n',new Response(String(n))); if(self.navigator.setAppBadge) await self.navigator.setAppBadge(n) }catch(e){} }
