const cacheName='coralpop-1.7.0'
const files=['./','./index.html','./engine.js','./art.js','./app.js','./style.css','./manifest.webmanifest',
  './docs/play.png','./assets/icon-180.png','./assets/cherry-q.webp','./assets/reef.webp','./assets/diver-q.webp','./assets/icon-192.png','./assets/icon-512.png','./assets/lagoon.mp3','./assets/sfx.wav','./assets/treasure.webp','./assets/victory.mp3']
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(cacheName)
  await c.addAll(files.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const n of await caches.keys())if(n.startsWith('coralpop-')&&n!==cacheName)await caches.delete(n)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
   const c=await caches.open(cacheName)
   const res=await c.match(req,{ignoreSearch:true})
   if(!res)return fetch(req)
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range')||'')
   if(!range)return res
   const bytes=await res.arrayBuffer(),s=+range[1],end=range[2]===''?bytes.byteLength-1:Math.min(+range[2],bytes.byteLength-1)
   if(s>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}})
   return new Response(bytes.slice(s,end+1),{status:206,headers:{'Content-Range':'bytes '+s+'-'+end+'/'+bytes.byteLength,'Content-Length':String(end-s+1),'Content-Type':res.headers.get('Content-Type'),'Accept-Ranges':'bytes'}})
 })())
})
