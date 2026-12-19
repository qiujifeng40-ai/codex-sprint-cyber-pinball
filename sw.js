// Same-origin offline cache. Every release has its own digest and app scope.
const prefix='night-pinball:'+self.registration.scope+':';
const cacheName=prefix+'6f53a36324eb3f76';
const files=["assets/OFL.txt","assets/b0.webp","assets/b1.webp","assets/b2.webp","assets/b3.webp","assets/b4.webp","assets/b5.webp","assets/cover.webp","assets/market.webp","assets/r0.webp","assets/r1.webp","assets/r10.webp","assets/r11.webp","assets/r12.webp","assets/r13.webp","assets/r14.webp","assets/r15.webp","assets/r2.webp","assets/r3.webp","assets/r4.webp","assets/r5.webp","assets/r6.webp","assets/r7.webp","assets/r8.webp","assets/r9.webp","audio.js","draw.js","game.js","index.html","style.css","ui.js"];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  let url=new URL(event.request.url);
  if(!url.href.startsWith(self.registration.scope))return;
  let path=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
  if(!files.includes(path))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    return await cache.match(new URL(path,self.registration.scope))||fetch(event.request);
  })());
});
