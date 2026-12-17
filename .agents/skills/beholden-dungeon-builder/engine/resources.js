/* Origin-local artwork cache + build-time prepared artwork loader. Only reconstructible pixels and static geometry go here. */
const ARTWORK_DISK = {
 db:null, bytesPending:0, pending:new Map(), hits:0, writes:0,
 budget:160*1048576, pendingBudget:80*1048576
};
const PREPARED_STATE = {
 enabled:false, hits:0, tileHits:0, decodeMs:0, uploadMs:0,
 paintCalls:0, spritePaintCalls:0, tilePaintCalls:0, missing:[], errors:[]
};
const preparedArtworkActive=()=>typeof PREPARED_ART!=='undefined'&&!!PREPARED_ART?.records;
function reportPreparedFallback(kind,key,reason){
 if(!preparedArtworkActive())return;
 const id=preparedRecordKey(key)||String(key);
 const bucket=kind==='decode'?PREPARED_STATE.errors:PREPARED_STATE.missing;
 if(bucket.length<64)bucket.push({kind,key:id,reason});
 console.warn(`BDB prepared artwork fallback (${kind}) for ${id}: ${reason}`);
}
function preparedRecordKey(key){
 try{const parts=JSON.parse(key);return Array.isArray(parts)&&parts.length>2?parts.slice(2).join('/'):null}catch{return null}
}
function preparedRecord(key){
 if(typeof PREPARED_ART==='undefined'||!PREPARED_ART?.records)return null;
 const rk=preparedRecordKey(key);
 return rk&&Object.hasOwn(PREPARED_ART.records,rk)?PREPARED_ART.records[rk]:null;
}
function hasPreparedArtwork(key){return !!preparedRecord(key)}
async function decodePreparedImage(src){
 const img=new Image();img.src=src;await img.decode();
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(img,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'})}catch{}
 }
 return img;
}
const nextPreparedTick=()=>new Promise(r=>typeof requestAnimationFrame==='function'?requestAnimationFrame(()=>r()):setTimeout(r,0));
const resolvePreparedUrl=v=>typeof v==='number'&&Array.isArray(PREPARED_ART?.blobs)?PREPARED_ART.blobs[v]:v;
async function readPreparedArtwork(key,{yieldBetween=false}={}){
 const rec=preparedRecord(key);if(!rec)return null;
 PREPARED_STATE.enabled=true;
 const t=performance.now();
 const srcA=resolvePreparedUrl(rec.a),srcM=rec.m!=null?resolvePreparedUrl(rec.m):null;
 let a,m=null;
 if(yieldBetween&&srcM){
  a=await decodePreparedImage(srcA);
  await nextPreparedTick();
  m=await decodePreparedImage(srcM);
 }else{
  [a,m]=await Promise.all([decodePreparedImage(srcA),srcM?decodePreparedImage(srcM):null]);
 }
 PREPARED_STATE.decodeMs+=performance.now()-t;
 PREPARED_STATE.hits++;
 if(preparedRecordKey(key)?.startsWith('tile/'))PREPARED_STATE.tileHits++;
 return {a,m,meta:rec.meta,prepared:true};
}
function releaseDecodedImage(img){
 if(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap)try{img.close()}catch{}
}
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
async function readArtwork(key,opts){
 if(hasPreparedArtwork(key)){
  try{return await readPreparedArtwork(key,opts)}
  catch(err){reportPreparedFallback('decode',key,err?.message||'image decode failed');return null}
 }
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
  const packed=await pixels();if(!packed)return;
  const [a,m]=packed.a instanceof Blob?[packed.a,packed.m]:
   await Promise.all([compressPixels(packed.a),packed.m&&compressPixels(packed.m)]);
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
/* Let a background map keep its disk slot without enlarging the raw-pixel budget. */
async function waitForArtworkCapacity(bytes){
 if(bytes>ARTWORK_DISK.pendingBudget)return;
 while(bytes+ARTWORK_DISK.bytesPending>ARTWORK_DISK.pendingBudget&&ARTWORK_DISK.pending.size){
  await Promise.race(ARTWORK_DISK.pending.values());
 }
}
/* Persist exact RGBA away from the frame loop. The GPU path still receives the original canvases. */
let artworkStorageReady=false;
let artworkEncoder;
function encodeArtwork(){
 if(artworkEncoder)return artworkEncoder;
 if(!globalThis.Worker||!globalThis.OffscreenCanvas||!globalThis.createImageBitmap)return null;
 const url=URL.createObjectURL(new Blob([`
 onmessage=async({data:[port,a,m]})=>{
  try{
   const c=new OffscreenCanvas(a.width,a.height),x=c.getContext('2d',{willReadFrequently:true});
   const encode=async image=>{
    x.drawImage(image,0,0);image.close();
    const data=x.getImageData(0,0,c.width,c.height).data;
    x.clearRect(0,0,c.width,c.height);
    return new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).blob();
   };
   port.postMessage({a:await encode(a),m:m&&await encode(m)});
  }catch{port.postMessage(null)}finally{a.close();m?.close();port.close()}
 };
 `],{type:'text/javascript'}));
 try{artworkEncoder=new Worker(url);return artworkEncoder}catch{return null}
 finally{URL.revokeObjectURL(url)}
}
function snapshotArtwork(key,L,meta){
 if(!artworkStorageReady)return;
 const {width:w,height:h}=L.a.canvas;
 if(ARTWORK_DISK.pending.has(key)||w*h*8+ARTWORK_DISK.bytesPending>ARTWORK_DISK.pendingBudget)return;
 const worker=encodeArtwork();if(!worker)return;
 const images=Promise.allSettled([createImageBitmap(L.a.canvas),L.m&&createImageBitmap(L.m.canvas)]);
 keepArtwork(key,w,h,meta,async()=>{
  const [colour,material]=await images,a=colour.value,m=material.value;
  const release=()=>{a?.close();m?.close()};
  if(!a||material.status==='rejected'){release();return null}
  return new Promise(resolve=>{
   const {port1,port2}=new MessageChannel();
   const finish=packed=>{clearTimeout(timer);port1.close();resolve(packed)};
   const timer=setTimeout(()=>{
    if(artworkEncoder===worker){worker.terminate();artworkEncoder=null}
    finish(null);
   },15000);
   port1.onmessage=e=>finish(e.data);
   try{worker.postMessage([port2,a,m],m?[port2,a,m]:[port2,a])}
   catch{release();port2.close();finish(null)}
  });
 });
}
function uploadArtwork(px){
 const t=performance.now();
 const s={a:tex(px.a),m:px.m?tex(px.m):ZERO,w:px.a.width,h:px.a.height};
 if(px.prepared){
  PREPARED_STATE.uploadMs+=performance.now()-t;
  releaseDecodedImage(px.a);releaseDecodedImage(px.m);
 }
 return s;
}
