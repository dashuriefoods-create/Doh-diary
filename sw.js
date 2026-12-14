const CACHE='my-diary-maroon-v20';
const SHELL=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-512-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(n=>Promise.all(n.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(new URL(e.request.url).pathname.startsWith('/.netlify/'))return; /* never cache function calls */
  e.respondWith(fetch(e.request).then(r=>{if(r&&r.status===200){const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c));}return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{};}catch(x){d={body:e.data?e.data.text():''};}
  e.waitUntil(self.registration.showNotification(d.title||'My Diary',{body:d.body||'',tag:d.k,icon:'icon-192.png',badge:'icon-192.png',requireInteraction:false}));
});
/* browser rotated/expired the push subscription: get a new one and tell the server */
self.addEventListener('pushsubscriptionchange',e=>{
  e.waitUntil((async()=>{
    try{
      const {key}=await (await fetch('/.netlify/functions/push',{cache:'no-store'})).json();
      const raw=atob(key.replace(/-/g,'+').replace(/_/g,'/'));
      const sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,x=>x.charCodeAt(0))});
      await fetch('/.netlify/functions/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sub,items:[]})});
      (await clients.matchAll({type:'window'})).forEach(c=>c.postMessage({type:'resync'}));
    }catch(x){}
  })());
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(w=>w[0]?w[0].focus():clients.openWindow('./')));});
