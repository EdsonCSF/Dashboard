// Escopo restrito à Escala. Dados de profissionais permanecem no navegador.
const CACHE='escala-pwa-v1';
const PAGINA='/escala%20v5.20.html';
const CSS='/escala-visual.css';
const ASSETS=[PAGINA,CSS];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('escala-pwa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||!ASSETS.includes(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const chave=url.pathname;
    try{
      const res=await fetch(req,{cache:'no-cache'});
      if(res.ok){await cache.put(chave,res.clone()).catch(()=>{});return res;}
      return await cache.match(chave)||res;
    }catch{ return await cache.match(chave)||Response.error(); }
  })());
});
