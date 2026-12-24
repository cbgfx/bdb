/* Origin-local artwork cache + build-time prepared artwork loader. Only reconstructible pixels and static geometry go here. */
const ARTWORK_DISK = {
 db:null, bytesPending:0, pending:new Map(), hits:0, writes:0,
 budget:160*1048576, pendingBudget:80*1048576
};
const PREPARED_STATE = {
 enabled:false, hits:0, tileHits:0, decodeMs:0, uploadMs:0,
 paintCalls:0, spritePaintCalls:0, tilePaintCalls:0, made:0, madeMs:0, madeMax:0, missing:[], errors:[], fallbacks:[]
};
const preparedArtworkActive=()=>typeof PREPARED_ART!=='undefined'&&!!PREPARED_ART?.records;
function reportPreparedIssue(kind,key,reason){
 if(!preparedArtworkActive())return;
 const id=preparedRecordKey(key)||String(key);
 const bucket=kind==='missing'?PREPARED_STATE.missing:kind==='fallback'?PREPARED_STATE.fallbacks:PREPARED_STATE.errors;
 if(bucket.length>=64||bucket.some(issue=>issue.kind===kind&&issue.key===id))return;
 bucket.push({kind,key:id,reason});
 // Keep one console warning per fallback so acceptance can detect it across reloads.
 if(kind==='fallback')console.warn(`BDB prepared artwork fallback for ${id}`);
 queueMicrotask(drawDM);
}
function preparedRecordKey(key){
 try{const parts=JSON.parse(key);return Array.isArray(parts)&&parts.length>2?parts.slice(2).join('/'):null}catch{return null}
}
function hasPreparedArtwork(key){
 return preparedArtworkActive()&&Object.hasOwn(PREPARED_ART.records,preparedRecordKey(key));
}
function reportPreparedFallback(key){
 if(!hasPreparedArtwork(key))reportPreparedIssue('missing',key,'Missing artwork record');
 reportPreparedIssue('fallback',key,'Using procedural artwork');
}
async function decodePreparedImage(src){
 if(typeof src!=='string')return createImageBitmap(src,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'});
 const img=new Image();img.src=src;await img.decode();
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(img,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'})}catch{}
 }
 return img;
}
const nextPreparedTick=()=>new Promise(r=>typeof requestAnimationFrame==='function'?requestAnimationFrame(()=>r()):setTimeout(r,0));
const resolvePreparedUrl=v=>typeof v==='number'&&Array.isArray(PREPARED_ART?.blobs)?PREPARED_ART.blobs[v]:v;
// Validate the envelope before asking the browser to decode the image payload.
function validPreparedEncoding(src){
 if(typeof src!=='string')return false;
 const prefix=/^data:image\/(webp|png);base64,/.exec(src);
 if(!prefix)return false;
 const start=prefix[0].length,length=src.length-start;
 if(length<16||length%4)return false;
 try{
  const header=atob(src.slice(start,start+16));
  if(prefix[1]==='png')return header.startsWith('\x89PNG\r\n\x1a\n');
  if(header.slice(0,4)!=='RIFF'||header.slice(8,12)!=='WEBP')return false;
  const riffSize=header.charCodeAt(4)+header.charCodeAt(5)*256+header.charCodeAt(6)*65536+header.charCodeAt(7)*16777216;
  const padding=src.endsWith('==')?2:src.endsWith('=')?1:0;
  return riffSize+8===length/4*3-padding;
 }catch{return false}
}
/* Ground that repeats across a floor (rock, meadow) is stored once. A record with `u` lies over those pictures (one, or a list): `k` has, for each, one
   bit for each block of 16 x 16 pixels that shows that ground instead. The ground repeats from the record's top left corner; `o` says, for each, how many
   pixels into its picture that corner lies ([x,y], none = 0). */
const BACKDROPS={kept:new Map(),limit:9};
function backdropArt(id){
 let job=BACKDROPS.kept.get(id);
 if(job)BACKDROPS.kept.delete(id);
 else{
  const rec=PREPARED_ART.records[id],from=v=>PREPARED_ART.read?PREPARED_ART.read(v):resolvePreparedUrl(v);
  job=Promise.all([rec.a,rec.m].map(async v=>decodePreparedImage(await from(v))));
  job.catch(()=>{if(BACKDROPS.kept.get(id)===job)BACKDROPS.kept.delete(id)});
 }
 BACKDROPS.kept.set(id,job);
 while(BACKDROPS.kept.size>BACKDROPS.limit)BACKDROPS.kept.delete(BACKDROPS.kept.keys().next().value);
 return job;
}
/* Stamps. PREPARED_ART.stamps[floor] = {pics:[record ids], ops:[...]} in painting order: [2n,x,y,a,b,c,d] places picture n, [2n+1,...] its shadow
   (a,b,c,d left out = 1,0,0,1), [-1,rects] is the dark bed of a wall. A record with `b` (one bit a block) shows the floor put together from
   its grounds (one ground without `k` lies under all of those), its shade `s` and the stamps in those blocks, and its own pixels elsewhere. at: [x,y,q], its corner in the world and its scale */
const STAMP_ART={kept:new Map(),bytes:0,budget:48*1048576};   // unpacked pixels kept for the next tiles
function stampBox(op){
 if(op.wall)return[Math.min(...op.wall.map(r=>r[0]))-6,Math.min(...op.wall.map(r=>r[1]))-6,Math.max(...op.wall.map(r=>r[0]+r[2]))+6,Math.max(...op.wall.map(r=>r[1]+r[3]))+6];
 const [a,b,c,d,e,f]=op.m,[x,y,w,h]=op.box,X=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>[a*u+c*v+e,b*u+d*v+f]);
 return[Math.min(...X.map(p=>p[0]))-4,Math.min(...X.map(p=>p[1]))-4,Math.max(...X.map(p=>p[0]))+4,Math.max(...X.map(p=>p[1]))+4];
}
const stampsIn=(ops,x,y,w,h)=>ops.filter(({near:n})=>n[2]>x&&n[0]<x+w&&n[3]>y&&n[1]<y+h);
function floorStamps(id){
 const S=PREPARED_ART.stamps?.[id];if(!S)return[];
 return S.read??=S.ops.map(([n,x,y,a=1,b=0,c=0,d=1])=>{
  const op=n<0?{wall:x}:{pic:S.pics[n>>1],s:n&1,m:[a,b,c,d,x,y]};
  if(!op.wall)op.box=PREPARED_ART.records[op.pic][op.s?'sbox':'box'];
  op.near=stampBox(op);return op;
 });
}
function stampArtwork(id){
 let job=STAMP_ART.kept.get(id);
 if(job)STAMP_ART.kept.delete(id);
 else{
  const rec=PREPARED_ART.records[id],load=async v=>v==null?null:decodePreparedImage(PREPARED_ART.read?await PREPARED_ART.read(v):resolvePreparedUrl(v));
  job=Promise.all([load(rec.a),load(rec.m),load(rec.s)]).then(([a,m,s])=>({a,m,s,box:rec.box,mbox:rec.mbox,sbox:rec.sbox}));
  job.size=rec.w*rec.h*5+(rec.sbox?rec.sbox[2]*rec.sbox[3]*4:0);STAMP_ART.bytes+=job.size;
  job.catch(()=>{if(STAMP_ART.kept.get(id)===job){STAMP_ART.kept.delete(id);STAMP_ART.bytes-=job.size}});
 }
 STAMP_ART.kept.set(id,job);
 while(STAMP_ART.bytes>STAMP_ART.budget&&STAMP_ART.kept.size>1){const [old,was]=STAMP_ART.kept.entries().next().value;STAMP_ART.kept.delete(old);STAMP_ART.bytes-=was.size}
 return job;
}
/* draws stamps on context c, channel 'a' or 'm'; k = its pixels a unit, x,y = the world at its corner. op.art = {a,m,s,box,mbox,sbox} */
function layStamps(c,ch,ops,k,x,y){
 c.save();c.lineJoin=c.lineCap='round';
 for(const op of ops){
  if(op.wall){c.setTransform(k,0,0,k,-x*k,-y*k);if(!op.path){op.path=new Path2D();for(const r of op.wall)op.path.rect(...r)}
   c.strokeStyle=ch==='a'?INK:mat(60);c.fillStyle=ch==='a'?INK:mat(150);c.lineWidth=9;c.stroke(op.path);c.fill(op.path);continue}
  if(op.s&&ch==='m')continue;
  const m=op.m,t=op.art;c.setTransform(m[0]*k,m[1]*k,m[2]*k,m[3]*k,(m[4]-x)*k,(m[5]-y)*k);
  if(op.s)c.drawImage(t.s,...t.sbox);else if(ch==='a')c.drawImage(t.a,...t.box);else c.drawImage(t.m,...t.mbox);
 }
 c.restore();
}
/* clip to the 16-pixel blocks on(n) says */
function clipBlocks(c,w,h,on){const cols=Math.ceil(w/16),rows=Math.ceil(h/16);c.beginPath();
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(on(j*cols+i)){const from=i;while(i+1<cols&&on(j*cols+i+1))i++;c.rect(from*16,j*16,(i+1-from)*16,16)}
 c.clip()}
/* The floor put together on context c, k = its pixels for each of the record's w x h. grounds: [{img,w,h,o,on}] */
function layArea(c,ch,{w,h,at,grounds,shade,ops},k){
 c.setTransform(k,0,0,k,0,0);
 for(const {img,w:gw,h:gh,o:[ox,oy],on} of grounds){c.save();clipBlocks(c,w,h,on);for(let top=-oy;top<h;top+=gh)for(let left=-ox;left<w;left+=gw)c.drawImage(img[ch],left,top,gw,gh);c.restore()}
 if(ch==='a'&&shade)c.drawImage(shade,0,0,w,h);
 if(ops.length)layStamps(c,ch,ops,k*at[2],at[0],at[1]);
 c.setTransform(1,0,0,1,0,0);
}
async function putTogether(id,rec,a,m){
 const bits=[].concat(rec.k||rec.b).map(s=>atob(s)),built=rec.b?atob(rec.b):null,has=(s,n)=>s.charCodeAt(n>>3)>>(n&7)&1;
 const ops=rec.at?stampsIn(floorStamps(id.split('/')[1]),rec.at[0],rec.at[1],rec.w/rec.at[2],rec.h/rec.at[2]).map(op=>({...op})):[];
 const [backs,shade]=await Promise.all([Promise.all([].concat(rec.u||[]).map(backdropArt)),
  rec.s==null?null:Promise.resolve(PREPARED_ART.read?PREPARED_ART.read(rec.s):resolvePreparedUrl(rec.s)).then(decodePreparedImage),
  Promise.all(ops.map(async op=>{if(op.pic)op.art=await stampArtwork(op.pic)}))]);
 const grounds=[].concat(rec.u||[]).map((g,i)=>{const{w,h}=PREPARED_ART.records[g];return{img:{a:backs[i][0],m:backs[i][1]},w,h,o:rec.o?.[i]||[0,0],on:n=>has(bits[i],n)}});
 const own=n=>built?!has(built,n):!bits.some(b=>has(b,n)),area={w:rec.w,h:rec.h,at:rec.at||[0,0,1],grounds,shade,ops};
 const out=[['a',a],['m',m]].map(([ch,img])=>{
  const c=new OffscreenCanvas(img.width,img.height),x=c.getContext('2d'),k=img.width/rec.w;
  layArea(x,ch,area,k);x.scale(k,img.height/rec.h);clipBlocks(x,rec.w,rec.h,own);x.drawImage(img,0,0,rec.w,rec.h);
  releaseDecodedImage(img);return c.transferToImageBitmap()});
 releaseDecodedImage(shade);return out;
}
async function readPreparedArtwork(key,{yieldBetween=false}={}){
 const id=preparedRecordKey(key),rec=PREPARED_ART.records[id];
 const t=performance.now(),requiresMaterial=!id.startsWith('sprite/');
 if(!rec||!Number.isInteger(rec.w)||rec.w<=0||!Number.isInteger(rec.h)||rec.h<=0||
    (requiresMaterial&&rec.m==null)){
  reportPreparedIssue('metadata',key,'Invalid artwork dimensions or missing material channel');
  return null;
 }
 // a package hands over each image from its own file or the runtime's shared artwork, checked as it is read
 let srcA,srcM;
 if(PREPARED_ART.read)try{[srcA,srcM]=await Promise.all([PREPARED_ART.read(rec.a),rec.m!=null?PREPARED_ART.read(rec.m):null])}
 catch(error){reportPreparedIssue('corrupt',key,error.message);return null}
 else{srcA=resolvePreparedUrl(rec.a);srcM=rec.m!=null?resolvePreparedUrl(rec.m):null}
 if(!PREPARED_ART.read&&(!validPreparedEncoding(srcA)||(rec.m!=null&&!validPreparedEncoding(srcM)))){
  reportPreparedIssue('corrupt',key,'Invalid encoded image data or blob reference');
  return null;
 }
 let a,m=null;
 if(yieldBetween&&srcM){
  try{
   a=await decodePreparedImage(srcA);
   await nextPreparedTick();
   m=await decodePreparedImage(srcM);
  }catch(error){
   releaseDecodedImage(a);
   reportPreparedIssue('decode',key,error.message||'Image decode failed');
   return null;
  }
 }else{
  const [colour,material]=await Promise.allSettled([decodePreparedImage(srcA),srcM?decodePreparedImage(srcM):null]);
  if(colour.status==='rejected'||material.status==='rejected'){
   releaseDecodedImage(colour.value);releaseDecodedImage(material.value);
   reportPreparedIssue('decode',key,'Image decoder rejected '+(colour.status==='rejected'?'colour':'material')+' data');
   return null;
  }
  a=colour.value;m=material.value;
 }
 const mOk=!m||(m.width===rec.w&&m.height===rec.h)||(m.width===Math.max(1,Math.round(rec.w/2))&&m.height===Math.max(1,Math.round(rec.h/2)));
 if(a.width!==rec.w||a.height!==rec.h||!mOk){
  releaseDecodedImage(a);releaseDecodedImage(m);
  reportPreparedIssue('metadata',key,'Decoded image dimensions disagree with record');
  return null;
 }
 if(rec.u||rec.b)try{[a,m]=await putTogether(id,rec,a,m)}
 catch(error){
  releaseDecodedImage(a);releaseDecodedImage(m);
  reportPreparedIssue('decode',key,'Stored floor: '+(error.message||'could not be read'));
  return null;
 }
 PREPARED_STATE.enabled=true;
 PREPARED_STATE.decodeMs+=performance.now()-t;
 PREPARED_STATE.hits++;
 if(preparedRecordKey(key)?.startsWith('tile/'))PREPARED_STATE.tileHits++;
 return {a,m,meta:rec.meta,prepared:true,share:requiresMaterial?null:rec.a+'|'+rec.m};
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
 if(hasPreparedArtwork(key))return readPreparedArtwork(key,opts);
 if(preparedArtworkActive()&&(!preparedRecordKey(key)?.startsWith('tile/')||PREPARED_ART.tilesBaked))return null;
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
/* Identical prepared sprites of one floor, such as thirty of one chair, share one pair of textures. pool: that floor's textures */
function uploadArtwork(px,pool){
 const t=performance.now(),known=px.share&&pool.get(px.share);
 const s=known||{a:tex(px.a),m:px.m?tex(px.m):ZERO,w:px.a.width,h:px.a.height};
 if(px.share){s.uses=(s.uses||0)+1;s.share=px.share;s.pool=pool;pool.set(px.share,s)}
 if(px.prepared){
  PREPARED_STATE.uploadMs+=performance.now()-t;
  releaseDecodedImage(px.a);releaseDecodedImage(px.m);
 }
 return s;
}
