/* Permite instalar el juego y abrirlo con mala señal.
   La página siempre se pide primero a internet, así que las versiones nuevas llegan solas. */
const CAJA='navidenos-1';
const BASE=['./','manifest.webmanifest','lib/mqtt.min.js','lib/qrcode.min.js','iconos/icono-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CAJA).then(c=>Promise.allSettled(BASE.map(u=>c.add(u)))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k!==CAJA&&k.startsWith('navidenos-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function pagina(req){
  const c=await caches.open(CAJA);
  const red=fetch(req).then(r=>{if(r.ok)c.put('./',r.clone());return r});
  red.catch(()=>{});
  const espera=new Promise((_,no)=>setTimeout(no,6000));
  try{return await Promise.race([red,espera])}catch{return (await c.match('./'))||red}
}
async function archivo(req,e){ // responde con lo guardado y lo actualiza por detrás
  const c=await caches.open(CAJA),ya=await c.match(req,{ignoreSearch:true});
  const red=fetch(req).then(async r=>{if(r.status===200&&!(r.headers.get('content-type')||'').includes('text/html'))await c.put(req,r.clone());return r});
  if(ya){e.waitUntil(red.catch(()=>{}));return ya}
  return red;
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),raiz=new URL('./',self.location).pathname;
  if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){if(u.pathname===raiz||u.pathname===raiz+'index.html')e.respondWith(pagina(e.request));return}
  if(/\/(lib|sonidos|iconos)\/|\.webmanifest$/.test(u.pathname))e.respondWith(archivo(e.request,e));
});
