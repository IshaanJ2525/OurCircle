importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:"AIzaSyA_ht2q4GmUlf-uMuyxCd5Hvpka7VQQvOY",projectId:"lucky-analogy-6ds98",messagingSenderId:"783489219546",appId:"1:783489219546:web:46578e27f8ef71c1225ee3"});
firebase.messaging(); // shows push notifications while the app is closed
const C='oc-v2',A=['./','index.html','firebase-config.js','manifest.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
 e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)))});
