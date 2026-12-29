// Offline-Start: Programm zuerst frisch aus dem Netz, sonst aus dem Speicher
const C='promo-studio-24';
const FILES=['./','index.html','app.css','manifest.webmanifest','js/media.js','js/gl.js','js/text.js','js/render.js','js/club.js','js/buehne.js','js/rahmen.js','js/lyrics.js','js/export.js','js/film.js','js/links.js','js/hol.js','js/projekt.js','js/cut.js','js/app.js','vendor/mediabunny.min.js','vendor/mediabunny-aac-encoder.min.js','icons/icon-192.png',...['abril-fatface','alfa-slab-one','anton','archivo','archivo-black','audiowide','bagel-fat-one','black-ops-one','chango','chewy','fredoka','monoton','playfair-display','protest-revolution','racing-sans-one','rozha-one','sedgwick-ave-display','special-elite','trade-winds','vt323','tilt-neon','lilita-one','unbounded','bebas-neue','dm-serif-display','bodoni-moda','league-gothic','ultra','bowlby-one','rubik-wet-paint','unifrakturcook','pirata-one','new-rocker','michroma','special-gothic-expanded-one','pixelify-sans','dela-gothic-one','kode-mono','tiktok-sans','instrument-serif'].map(f=>`fonts/${f}.woff2`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('promo-studio-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Diese Angaben erlauben der Texterkennung, mehrere Rechenkerne zu nutzen. GitHub Pages schickt sie nicht mit
const iso=r=>{if(!r||!r.ok)return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const put=r=>{if(r.ok&&r.status===200){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r};
  if(/\/(vendor|fonts|icons)\//.test(u.pathname))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(put)));
  else e.respondWith(fetch(e.request,{cache:'no-cache'}).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true})).then(r=>e.request.mode==='navigate'?iso(r):r));
});
