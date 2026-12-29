const V='mdp-b140e169';
const F=["./", "app.js", "deut.json", "exod.json", "gen.json", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "instrument-sans-latin-400-normal.woff2", "instrument-sans-latin-600-normal.woff2", "instrument-sans-latin-700-normal.woff2", "lev.json", "lexique.json", "manifest.webmanifest", "morph.json", "noto-serif-hebrew-hebrew-400-normal.woff2", "noto-serif-hebrew-hebrew-600-normal.woff2", "noto-serif-hebrew-hebrew-800-normal.woff2", "num.json", "parachiot.json"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mdp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
