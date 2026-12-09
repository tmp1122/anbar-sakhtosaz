var CACHE = "anbar-v3";
var CDN_HOSTS = ["fonts.googleapis.com","fonts.gstatic.com","cdn.jsdelivr.net"];

self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method!=="GET") return;
  var url; try{ url = new URL(req.url); }catch(x){ return; }
  if(url.protocol!=="https:" && url.protocol!=="http:") return;
  /* هرگز درخواست‌های دیتابیس و اعلان را کش نکن */
  if(url.hostname.indexOf("supabase.co")>-1) return;

  /* فایل‌های خود برنامه: اول شبکه (همیشه نسخه‌ی تازه)، اگر نبود از کش */
  if(url.origin===self.location.origin){
    e.respondWith(
      fetch(req).then(function(res){
        if(res && res.ok){ var copy=res.clone(); caches.open(CACHE).then(function(c){ c.put(req,copy); }); }
        return res;
      }).catch(function(){
        return caches.match(req).then(function(m){
          return m || (req.mode==="navigate" ? caches.match("./") : undefined);
        });
      })
    );
    return;
  }

  /* فونت و کتابخانه‌ها: از کش بده و در پس‌زمینه تازه کن */
  if(CDN_HOSTS.indexOf(url.hostname)>-1){
    e.respondWith(
      caches.open(CACHE).then(function(c){
        return c.match(req).then(function(m){
          var net = fetch(req).then(function(res){ if(res && (res.ok||res.type==="opaque")) c.put(req,res.clone()); return res; }).catch(function(){ return m; });
          return m || net;
        });
      })
    );
  }
});

self.addEventListener("push", function(e){
  var d={title:"درخواست خروج جدید",body:""};
  try{ d=e.data.json(); }catch(x){}
  e.waitUntil(self.registration.showNotification(d.title,{
    body:d.body, tag:"exit-pending", renotify:true, requireInteraction:true,
    icon:"icon-192.png", badge:"icon-192.png",
    vibrate:[300,150,300,150,300], dir:"rtl", lang:"fa"
  }));
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(l){
    if(l.length){ return l[0].focus(); }
    return self.clients.openWindow("./");
  }));
});
