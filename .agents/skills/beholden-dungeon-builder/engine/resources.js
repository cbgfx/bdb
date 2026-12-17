/* Origin-local artwork cache. Only reconstructible pixels and static geometry go here. */
const ARTWORK_DISK = {
 db:null, bytesPending:0, pending:new Map(), hits:0, writes:0,
 budget:160*1048576, pendingBudget:80*1048576
};
function artworkDisk(){
 if(!ARTWORK_DISK.db)ARTWORK_DISK.db=new Promise(resolve=>{
  try{
   if(!globalThis.CompressionStream||!globalThis.DecompressionStream)return resolve(null);
   const req=indexedDB.open('bdb-artwork-v1',1);
   req.onupgradeneeded=()=>{req.result.createObjectStore('pixels');req.result.createObjectStore('usage')};
   req.onerror=req.onblocked=()=>resolve(null);
   req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db)};
  }catch{resolve(null)}
 });
 return ARTWORK_DISK.db;
}
const artworkKey=(...parts)=>JSON.stringify([ARTWORK_REVISION,CFG.id,...parts]);
/* Compression preserves all four channels exactly, including material under partial alpha. */
async function compressPixels(image){
 const stream=new Blob([image.data]).stream().pipeThrough(new CompressionStream('deflate'));
 return new Response(stream).blob();
}
async function decompressPixels(blob,w,h){
 const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'));
 const data=new Uint8ClampedArray(await new Response(stream).arrayBuffer());
 if(data.length!==w*h*4)throw Error('Invalid cached artwork size');
 return new ImageData(data,w,h);
}
async function readArtwork(key){
 try{
  const db=await artworkDisk();if(!db)return null;
  const record=await new Promise(resolve=>{
   const req=db.transaction('pixels').objectStore('pixels').get(key);
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null);
  });
  if(!record)return null;
  const {w,h,a,m,meta}=record;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<=0||h<=0||w*h*8>ARTWORK_DISK.pendingBudget)return null;
  const [colour,material]=await Promise.all([decompressPixels(a,w,h),m&&decompressPixels(m,w,h)]);
  ARTWORK_DISK.hits++;
  const tx=db.transaction('usage','readwrite'),usage=tx.objectStore('usage'),recent=usage.get(key);
  recent.onsuccess=()=>{if(recent.result)usage.put({...recent.result,used:Date.now()},key)};
  return {a:colour,m:material,meta};
 }catch{return null}
}
function keepArtwork(key,w,h,meta,pixels){
 const bytes=w*h*8;
 if(ARTWORK_DISK.pending.has(key)||bytes+ARTWORK_DISK.bytesPending>ARTWORK_DISK.pendingBudget)return;
 ARTWORK_DISK.bytesPending+=bytes;
 const persist=async()=>{
  const db=await artworkDisk();if(!db)return;
  const px=pixels();if(!px)return;
  const [a,m]=await Promise.all([compressPixels(px.a),px.m&&compressPixels(px.m)]);
  const size=a.size+(m?.size||0);
  if(size>ARTWORK_DISK.budget)return;
  await new Promise(resolve=>{
   const tx=db.transaction(['pixels','usage'],'readwrite'),art=tx.objectStore('pixels'),usage=tx.objectStore('usage');
   const get=usage.getAll();
   get.onsuccess=()=>{
    const records=get.result.filter(r=>r.key!==key).sort((x,y)=>x.used-y.used);
    let total=records.reduce((n,r)=>n+r.size,size);
    for(const r of records){
     if(total<=ARTWORK_DISK.budget)break;
     art.delete(r.key);usage.delete(r.key);total-=r.size;
    }
    art.put({w,h,a,m,meta},key);usage.put({key,size,used:Date.now()},key);
   };
   tx.oncomplete=()=>{ARTWORK_DISK.writes++;resolve()};tx.onerror=tx.onabort=()=>resolve();
  });
 };
 const job=persist().catch(()=>{}).finally(()=>{ARTWORK_DISK.pending.delete(key);ARTWORK_DISK.bytesPending-=bytes});
 ARTWORK_DISK.pending.set(key,job);
 return job;
}
/* Snapshot synchronously only once the database is known to work. The caller still owns its canvases. */
let artworkStorageReady=false;
function snapshotArtwork(key,L,meta){
 if(!artworkStorageReady)return;
 const {width:w,height:h}=L.a.canvas;
 if(ARTWORK_DISK.pending.has(key)||w*h*8+ARTWORK_DISK.bytesPending>ARTWORK_DISK.pendingBudget)return;
 const px={a:L.a.getImageData(0,0,w,h),m:L.m?.getImageData(0,0,w,h)};
 keepArtwork(key,w,h,meta,()=>px);
}
function uploadArtwork(px){
 return {a:tex(px.a),m:px.m?tex(px.m):ZERO,w:px.a.width,h:px.a.height};
}
