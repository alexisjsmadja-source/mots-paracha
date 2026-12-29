// Généré par le script de construction : les numéros changent avec le contenu des fichiers.
// A : l'appli, retéléchargée à chaque version. D : textes et polices, gardés d'une version à l'autre.
const A='mdp-app-e8d3db2b',D='mdp-txt-20ac33c8';
const FA=["./", "app.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "lexique.json", "manifest.webmanifest", "morph.json", "parachiot.json"],FD=["gen.json", "exod.json", "lev.json", "num.json", "deut.json", "instrument-sans-latin-400-normal.woff2", "instrument-sans-latin-600-normal.woff2", "instrument-sans-latin-700-normal.woff2", "noto-serif-hebrew-hebrew-400-normal.woff2", "noto-serif-hebrew-hebrew-600-normal.woff2", "noto-serif-hebrew-hebrew-800-normal.woff2"],NK=["josh.json", "judg.json", "1sam.json", "2sam.json", "1kgs.json", "2kgs.json", "isa.json", "jer.json", "ezek.json", "hos.json", "joel.json", "amos.json", "obad.json", "jonah.json", "mic.json", "nah.json", "hab.json", "zeph.json", "hag.json", "zech.json", "mal.json", "ps.json", "prov.json", "job.json", "song.json", "ruth.json", "lam.json", "eccl.json", "esth.json", "dan.json", "ezra.json", "neh.json", "1chr.json", "2chr.json", "lexique2.json"];
const put=async(n,f)=>{const c=await caches.open(n);await Promise.all(f.map(async u=>{if(!await c.match(u))await c.add(new Request(u,{cache:'reload'}))}))};
self.addEventListener('install',e=>e.waitUntil(Promise.all([put(A,FA),put(D,FD)]).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mdp-')&&x!==A&&x!==D).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Les Nevim et Ketouvim se téléchargent en arrière-plan, une fois l'appli ouverte.
self.addEventListener('message',e=>{if(e.data==='nk')e.waitUntil((async()=>{for(const f of NK)await put(D,[f]).catch(()=>{})})())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{for(const n of[A,D]){const r=await(await caches.open(n)).match(e.request,{ignoreSearch:true});if(r)return r}
    const r=await fetch(e.request);if(r.ok&&NK.some(f=>e.request.url.endsWith('/'+f)))(await caches.open(D)).put(e.request,r.clone());return r})())});
