/* SYSTEM service worker: cache-first for app files, network for version check, explicit UPDATE refresh. */
var C='sys-cache-v2';
var FILES=['./','index.html','style.css','gfx.js','parser.js','app.js'];
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(clients.claim());});
self.addEventListener('fetch',function(e){
  var u=e.request.url;
  if(u.indexOf('version.json')>-1){e.respondWith(fetch(e.request));return;}
  if(e.request.method!=='GET')return;
  e.respondWith(
    caches.match(e.request,{ignoreSearch:true}).then(function(r){
      if(r)return r;
      return fetch(e.request).then(function(n){
        if(n&&n.ok){var cl=n.clone();caches.open(C).then(function(cc){cc.put(e.request,cl);});}
        return n;
      });
    })
  );
});
self.addEventListener('message',function(e){
  if(e.data!=='UPDATE')return;
  e.waitUntil((async function(){
    var c=await caches.open(C);
    for(var i=0;i<FILES.length;i++){
      var f=FILES[i];
      try{var r=await fetch(f+(f.indexOf('?')>-1?'&':'?')+'u='+Date.now(),{cache:'no-store'});if(r&&r.ok)await c.put(f==='./'?'./':f,r);}catch(err){}
    }
  })());
});
