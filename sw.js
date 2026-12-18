const CACHE='cinetrail-v2';
const FILES=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('cinetrail-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('message',event=>{
 if(event.data?.type!=='CHECK_APP_UPDATE'||!event.ports[0])return;
 event.waitUntil((async()=>{
  try{
   const fresh=await fetch('./index.html',{cache:'no-store'});
   if(!fresh.ok)throw new Error('Download failed');
   const cache=await caches.open(CACHE),old=await cache.match('./index.html');
   const html=await fresh.clone().text();
   const version=html.match(/<meta name="cinetrail-version" content="([^"]+)">/)?.[1];
   const changed=version ? version!==event.data.version : !old||(await old.text())!==html;
   await cache.put('./index.html',fresh);
   event.ports[0].postMessage({changed});
  }catch(e){event.ports[0].postMessage({error:true});}
 })());
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){
  event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));return;
 }
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});