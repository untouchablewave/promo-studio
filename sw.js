// Offline-Start: Programm zuerst frisch aus dem Netz, sonst aus dem Speicher
const C='promo-studio-1';
const FILES=['./','index.html','app.css','manifest.webmanifest','js/media.js','js/render.js','js/lyrics.js','js/export.js','js/app.js','vendor/mediabunny.min.js','vendor/mediabunny-aac-encoder.min.js','icons/icon-192.png',...['anton','archivo','archivo-black','audiowide','bowlby-one','permanent-marker','rubik-mono-one'].map(f=>`fonts/${f}.woff2`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('promo-studio-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const put=r=>{if(r.ok&&r.status===200){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r};
  if(/\/(vendor|fonts|icons)\//.test(u.pathname))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(put)));
  else e.respondWith(fetch(e.request,{cache:'no-cache'}).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
