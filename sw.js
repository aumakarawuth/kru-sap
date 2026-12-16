const C='kru-v15',F=['./','index.html','app.js','words.js','words2.js','words3.js','words4.js','words5.js','words6.js','words7.js','words8.js','words9.js','words10.js','words11.js','words12.js','words13.js','words14.js','words15.js','manifest.json','icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
