const version='maximux-v2-offline-2'
const files=['../meta.js','./','./index.html','./install.js','./manifest.webmanifest','./logo.jpg','./title.ttf',
 ...[180,192,512].map(n=>'img/app-'+n+'.png'),
 ...Array.from({length:12},(_,i)=>'img/carta'+(i+3)+'.jpg'),
 ...['jpg','png','jpg','jpg','png','jpg','png','jpg','webp','jpg','png','jpg'].map((ext,i)=>'img/'+i+'.'+ext)]
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('maximux-v2-offline-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||(!req.url.startsWith(self.registration.scope)&&req.url!==new URL('../meta.js',self.registration.scope).href))return
 e.respondWith((async()=>{
   const cache=await caches.open(version)
   const cached=await cache.match(req,{ignoreSearch:true})
   if(cached&&req.mode!=='navigate'&&!req.url.endsWith('install.js'))return cached
   try{
     const res=await fetch(req)
     if(res.ok&&cached)await cache.put(req,res.clone())
     return res
   }catch{return cached||(req.mode==='navigate'?await cache.match('./'):Response.error())}
 })())
})
