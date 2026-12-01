importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:"AIzaSyDmVmZSHcfT9qqenWKaMXI5Aw_GFgRRuug",projectId:"ourcircle-app",messagingSenderId:"1097190572179",appId:"1:1097190572179:web:ece05fdfd7ee738c81cd66"});
firebase.messaging(); // shows push notifications while the app is closed
const C='oc-v10',A=['./','index.html','firebase-config.js','manifest.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.url.includes('/__/')||!e.request.url.startsWith(self.location.origin))return;
 e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)))});
