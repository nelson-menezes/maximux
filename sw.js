const version='maximux-v1-offline-2'
const files=['meta.js','./','./index.html','./install.js','./manifest.webmanifest','./img/app-180.png','./img/app-192.png','./img/app-512.png']
const allowed=new Set(files.map(path=>new URL(path,self.registration.scope).href))
self.addEventListener('install',event=>event.waitUntil(
 caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('maximux-v1-offline-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 url.search=''
 if(req.method!=='GET'||!allowed.has(url.href))return
 event.respondWith((async()=>{
   const cache=await caches.open(version)
   const cached=await cache.match(url.href)
   if(cached&&url.pathname.includes('/img/'))return cached
   try{
     const response=await fetch(req)
     if(response.ok)await cache.put(url.href,response.clone())
     return response
   }catch{return cached||Response.error()}
 })())
})
