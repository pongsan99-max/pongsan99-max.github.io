/* Thai Fishing Weather service worker
   - app page, icons, fonts: served from cache so the app opens with no signal
   - weather / sea data (Open-Meteo): network first, last good answer kept for offline use */
const VER='20261221101058';
const APP='tfw-app-'+VER, DATA='tfw-data', FONT='tfw-font';
const SHELL=['./fishing-app.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];

self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tfw-app-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});

self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(/open-meteo\.com$/.test(u.hostname)){e.respondWith(netFirst(r,DATA));return}
 if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(staleWhile(r,FONT));return}
 if(u.origin===location.origin){
  if(r.mode==='navigate'){e.respondWith(netFirst(r,APP,'./fishing-app.html'));return}
  e.respondWith(staleWhile(r,APP));
 }
});

async function netFirst(r,name,fallback){
 const c=await caches.open(name);
 try{const res=await fetch(r);if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}
 catch(err){const hit=await c.match(r,{ignoreSearch:name===APP})||(fallback&&await caches.match(fallback));if(hit)return hit;throw err}
}
async function staleWhile(r,name){
 const c=await caches.open(name),hit=await c.match(r);
 const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);
 return hit||net;
}
