const cacheName='little-different-1.0.1'
const files=['./','index.html','styles.css','app.webmanifest','icons.js','ideas.js','draw.js','app.js','settings.js','wishes.js','memories.js','model.js','assets/icon192.png','assets/icon.png','assets/sun.svg',...['window','walk','tea','meadow'].map(k=>'assets/'+k+'.webp')]
self.oninstall=event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('little-different-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||!files.some(f=>new URL(f,self.registration.scope).href===url.href))return
 event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)))
}
self.onnotificationclick=event=>{
 event.notification.close()
 event.waitUntil(self.clients.matchAll({type:'window'}).then(list=>list[0]?list[0].focus():self.clients.openWindow('./')))
}
