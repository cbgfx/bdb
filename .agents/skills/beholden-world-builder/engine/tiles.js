/* ============================================================================
   TILES  (engine/tiles.js): large floors, painted and kept in pieces.
   A floor up to the standard 1920 x 1080 is painted whole, as always. A larger one (size:[w,h]) would need
   more texture memory than one map should take, and can exceed the largest texture the GPU accepts, so:
     - It is painted once at low resolution, no more than 2048 pixels across. That is the fitted map and the
       DM's Entire Map, and the pass that records the walls.
     - Closer in, it is shown in tiles of 512 x 512 pixels at the resolution the zoom needs (2, 1, 0.5 ...
       pixels per unit), each with a 16-pixel margin so relief and blur match where tiles meet. Each is painted
       with 128 units of ground around it, then cut down, so shadows blurred across its edge come out complete.
       Tiles paint on the processor (willReadFrequently): the GPU canvas blurs shadows differently with canvas size.
     - Tiles in view are painted first, nearest the centre first, one per task so the page stays responsive;
       until then the low-resolution map stands in. In spare moments the ring around the view is painted ahead.
     - Tiles are freed, least recently seen first, once their texture memory passes the budget: one and a half
       times what the window can show at once. Tiles on screen are never freed.
     - A finished tile is also kept in system memory as lossless images (WebP, else PNG), up to TILES.keptBudget.
       Returning to it decodes and uploads it in a few milliseconds instead of painting it again.
   A tile is painted from the same code and the same random numbers every time (region() in paint.js), so a
   tile painted again looks exactly as before. Rooms, fog, doors and puzzles never depend on which tiles exist.
   ========================================================================== */
const TILES={on:false,sc:null,base:null,plan:null,qb:1,map:new Map(),bytes:0,budget:0,ver:0,timer:0,frame:0,T:512,A:16,M:128,painted:0,baseMs:0,tileMs:[],settle:120,lastView:'',movedAt:0,kept:new Map(),keptBytes:0,keptBudget:128*1048576,codec:undefined,loading:null,reused:0,reuseMs:[]};
let maxTex=0;
/* whole: no larger than the standard floor, and within the GPU's texture limit */
const tiledFloor=(w,h)=>{maxTex=maxTex||gl.getParameter(gl.MAX_TEXTURE_SIZE);return w*h>W*H||Math.max(w,h)*Q>maxTex};
const tileBytes=()=>(TILES.T+2*TILES.A)**2*8;   // colour and material textures, RGBA
const tileKey=(floor,q,x,y)=>JSON.stringify([floor,q,x,y]);
/* the canvases of a tiled floor: the window, scaled down to at most the pixels of 1920 x 1080, as whole floors are */
function backingSize(){const k=Math.min(1,Math.sqrt(W*H/(innerWidth*innerHeight)));return[Math.round(innerWidth*k),Math.round(innerHeight*k),k]}
function tileBudget(){const T=TILES.T,k=Math.SQRT2,[bw,bh]=backingSize(),n=(Math.ceil(bw*k/T)+1)*(Math.ceil(bh*k/T)+1);TILES.budget=Math.ceil(n*1.5)*tileBytes()}
/* paint part of the floor at q pixels per unit, with m units more ground around it that is then cut away.
   record: the one full pass that notes where every region() leaves the random numbers.
   With m, returns the pixels of the part itself, {a,m} as ImageData; the relief blur covers only that part and its reach */
function paintArea(x,y,w,h,q,record=false,m=TILES.M){
 const steps=paintAreaSteps(x,y,w,h,q,TILES.plan,record,m);
 let step;while(!(step=steps.next()).done){}
 return step.value;
}
/* a part of a repeating ground alone (GROUNDS in engine/reuse.js), for the compiler */
function paintGround({kind,options},x,y,w,h,q){
 const {sc,plan}=TILES;
 TILES.sc={cfg:{reuse:true,paint:L=>GROUNDS[kind](L,options)},rooms:[]};TILES.plan={i:0,seeds:[],next:[],record:false};
 try{return paintArea(x,y,w,h,q)}finally{TILES.sc=sc;TILES.plan=plan}
}
const stagedTilePaint=sc=>sc.cfg.paint?.constructor.name==='GeneratorFunction';
function* paintAreaSteps(x,y,w,h,q,P,record,m){
 let L,steps,handedOff=false;
 const pw=Math.round(w*q),ph=Math.round(h*q),o=Math.round(m*q),r=Math.ceil(3*.8*q)+2;
 const atResolution=fn=>{
  const was=Q;Q=q;P.record=record;
  try{return fn()}finally{Q=was;P.record=false}
 };
 try{
  L=atResolution(()=>layer(w+2*m,h+2*m,{willReadFrequently:true}));
  for(const c of[L.a,L.m])c.translate(m-x,m-y);
  Object.assign(L,{view:[x-m,y-m,x+w+m,y+h+m],plan:P,ox:(m-x)*q,oy:(m-y)*q});
  if(TILES.sc.cfg.artLayout&&m){
   const halo=r/q;
   L.artBounds=[x-halo,y-halo,x+w+halo,y+h+halo];
  }
  P.i=0;steps=paintFloorSteps(TILES.sc,L);
  while(!atResolution(()=>steps.next()).done)yield;
  atResolution(()=>finishMap(L,m?[Math.max(0,o-r),Math.max(0,o-r),Math.min(L.m.canvas.width,pw+2*r),Math.min(L.m.canvas.height,ph+2*r)]:null));
  if(!m){handedOff=true;return L}
  yield;
  const a=L.a.getImageData(o,o,pw,ph);
  yield;
  return {a,m:L.m.getImageData(o,o,pw,ph)};
 }finally{
  steps?.return();
  if(L&&!handedOff)L.a.canvas.width=L.m.canvas.width=0;
 }
}
/* a tile's textures from its pixels (ImageData or ImageBitmap) */
const tileSprite=px=>({a:tex(px.a),m:tex(px.m),w:px.a.width,h:px.a.height,mw:px.m.width,mh:px.m.height});
const tileSpriteBytes=t=>t.w*t.h*4+(t.mw??t.w)*(t.mh??t.h)*4;
function tileBaseLevel(w,h){
 const B=Math.min(2048,maxTex);let q=Q;while(Math.max(w,h)*q>B)q/=2;return q;
}
function startTiles(sc,base,plan,q,baseMs){
 Object.assign(TILES,{on:true,sc,base,qb:q,plan,baseMs,lastView:'',ver:TILES.ver+1});tileBudget();
 if(TILES.codec===undefined){TILES.codec=null;tileCodec().then(c=>TILES.codec=c)}
}
function releaseTiles(){
 clearTimeout(TILES.timer);TILES.timer=0;TILES.loading=null;cancelTilePaint();   // kept tiles stay: changing floors and back reuses them
 for(const t of TILES.map.values())freeSprite(t);TILES.map.clear(); // the scene cache owns the base
 Object.assign(TILES,{on:false,sc:null,base:null,plan:null,bytes:0});
}
/* tile resolution for the zoom: use detail tiles whenever the screen needs more pixels than the low-res overview provides */
function tileLevel(){
 const screenQ=scale*backingSize()[2];
 if(screenQ<=TILES.qb*1.05)return 0;
 const q=Math.min(Q,2**Math.ceil(Math.log2(screenQ)));
 if(q<=TILES.qb)return 0;
 const baked=preparedArtworkActive()&&PREPARED_ART.tileLevels?.[TILES.sc?.id];
 if(Array.isArray(baked)&&baked.length){
  for(const lvl of baked)if(lvl>=q)return lvl;
  return baked[baked.length-1];
 }
 return q;
}
function tilesIn(q,[x0,y0,x1,y1],ring){const U=TILES.T/q,o=[],nx=Math.ceil(FW/U)-1,ny=Math.ceil(FH/U)-1;
 for(let iy=Math.max(0,Math.floor(y0/U)-ring);iy<=Math.min(ny,Math.floor((y1-1e-6)/U)+ring);iy++)for(let ix=Math.max(0,Math.floor(x0/U)-ring);ix<=Math.min(nx,Math.floor((x1-1e-6)/U)+ring);ix++)o.push([ix,iy]);return o}
/* called for the floor pass of a frame; a tile not painted yet shows the low-resolution map in its place */
function drawTiles(glow){
 const q=tileLevel();if(!q){draw(TILES.base,0,0,FW,FH,{glow,ground:true});return}
 const U=TILES.T/q,a=TILES.A/q;
 for(const[ix,iy]of tilesIn(q,VIEWR,0)){const x=ix*U,y=iy*U,clip=[x,y,x+U,y+U],t=TILES.map.get(tileKey(TILES.sc.id,q,ix,iy));
  if(t){t.seen=TILES.frame;draw(t,x-a,y-a,U+2*a,U+2*a,{glow,clip,ground:true})}else{draw(TILES.base,0,0,FW,FH,{glow,clip,ground:true});wantTiles()}}
}
TILES.paint=null;TILES.paintFrame=0;
function cancelTilePaint(){
 if(TILES.paintFrame)cancelAnimationFrame(TILES.paintFrame);
 TILES.paintFrame=0;TILES.paint?.steps.return();TILES.paint=null;
}
const wantTiles=()=>{if(TILES.on&&!TILES.timer&&!TILES.paintFrame&&!document.hidden)TILES.timer=setTimeout(pumpTiles,0)};   // a hidden player page paints nothing; its next frame asks again
/* paint one tile, then free what the budget no longer allows; wait while the view is moving, as one tile can take half a second on a slow machine */
function pumpTiles(){
 TILES.timer=0;const q=tileLevel();if(!TILES.on||!q||document.hidden){cancelTilePaint();return}
 const v=VIEWR.join(),now=performance.now();if(v!==TILES.lastView){TILES.lastView=v;TILES.movedAt=now;TILES.loading=null}
 if(now-TILES.movedAt<TILES.settle){cancelTilePaint();TILES.timer=setTimeout(pumpTiles,TILES.settle/2);return}
 const key=([ix,iy])=>tileKey(TILES.sc.id,q,ix,iy),U=TILES.T/q,cx=(VIEWR[0]+VIEWR[2])/2,cy=(VIEWR[1]+VIEWR[3])/2,near=(a,b)=>Math.hypot((a[0]+.5)*U-cx,(a[1]+.5)*U-cy)-Math.hypot((b[0]+.5)*U-cx,(b[1]+.5)*U-cy);
 const vis=tilesIn(q,VIEWR,0),ring=tilesIn(q,VIEWR,1),onScreen=new Set(vis.map(key)),near1=new Set(ring.map(key));
 let next=vis.filter(t=>!TILES.map.has(key(t))).sort(near)[0];const visible=!!next;
 if(!next){   // paint ahead only into spare budget, or in place of tiles that are neither on screen nor next to it
  if(SCENE_ART.pending||SCENE_ART.queued||dragging||panning){cancelTilePaint();return}
  if(TILES.bytes+tileBytes()>TILES.budget&&![...TILES.map.keys()].some(k=>!near1.has(k)))return;
  next=ring.filter(t=>!TILES.map.has(key(t))).sort(near)[0];if(!next)return;
 }
 const k=key(next);if(TILES.loading)return;   // a kept tile is being decoded; it asks again when done
 if(TILES.paint&&TILES.paint.key!==k)cancelTilePaint();
 if(TILES.sc.cfg.cacheArtwork!==false&&TILES.kept.has(k)){reuseTile(k,q,visible?onScreen:near1,visible);return}
 const diskKey=artworkKey('tile',TILES.sc.id,q,...next);
 if((hasPreparedArtwork(diskKey)||artworkStorageReady)&&TILES.sc.cfg.cacheArtwork!==false&&!TILES.diskMiss.has(k)){
  loadDiskTile(k,diskKey,q,visible?onScreen:near1,visible);return;
 }
 if(TILES.sc.cfg.cacheArtwork!==false&&preparedArtworkActive()&&PREPARED_ART.tilesBaked){
  reportPreparedFallback(diskKey);
 }
 PREPARED_STATE.tilePaintCalls++;
 const[ix,iy]=next,a=TILES.A/q,area=[ix*U-a,iy*U-a,U+2*a,U+2*a,q],start=performance.now();
 let px,elapsed;
 if(stagedTilePaint(TILES.sc)){
  const job=TILES.paint??={key:k,visible,seed,ms:0,steps:paintAreaSteps(...area,{...TILES.plan},false,TILES.M)};
  const before=seed;let step;
  try{
   seed=job.seed;
   do{step=job.steps.next()}while(!step.done&&performance.now()-start<4&&!navigator.scheduling?.isInputPending?.());
  }catch(error){cancelTilePaint();throw error}
  finally{job.seed=seed;seed=before}
  job.ms+=performance.now()-start;
  if(!step.done){
   TILES.paintFrame=requestAnimationFrame(()=>{TILES.paintFrame=0;wantTiles()});
   return;
  }
  TILES.paint=null;px=step.value;elapsed=job.ms;
 }else{
  px=paintArea(...area);elapsed=performance.now()-start;
 }
 const t=Object.assign(tileSprite(px),{q,floor:true,seen:TILES.frame});
 TILES.tileMs.push(elapsed);if(TILES.tileMs.length>200)TILES.tileMs.shift();
 TILES.painted++;addTile(k,t,visible?onScreen:near1,visible);
 if(TILES.sc.cfg.cacheArtwork!==false)keepTile(k,px);
 if(artworkStorageReady&&TILES.sc.cfg.cacheArtwork!==false)keepArtwork(diskKey,px.a.width,px.a.height,null,()=>px);
 wantTiles();
}
TILES.diskMiss=new Set();
function loadDiskTile(k,diskKey,q,keep,visible){
 const job={};TILES.loading=job;const t0=performance.now();
 readArtwork(diskKey).then(px=>{
  if(TILES.loading!==job||document.hidden){
   if(px?.prepared){releaseDecodedImage(px.a);releaseDecodedImage(px.m)}
   return;
  }
  if(!px?.m||px.a.width!==TILES.T+2*TILES.A||px.a.height!==TILES.T+2*TILES.A){
   if(px?.prepared){
    reportPreparedIssue('metadata',diskKey,'Tile dimensions disagree with layout');
    releaseDecodedImage(px.a);releaseDecodedImage(px.m);
   }
   if(TILES.diskMiss.size>=1024)TILES.diskMiss.delete(TILES.diskMiss.values().next().value);
   TILES.diskMiss.add(k);return;
  }
  addTile(k,Object.assign(tileSprite(px),{q,floor:true,seen:TILES.frame}),keep,visible);
  TILES.reused++;TILES.reuseMs.push(performance.now()-t0);if(TILES.reuseMs.length>200)TILES.reuseMs.shift();
  if(px.prepared){releaseDecodedImage(px.a);releaseDecodedImage(px.m)}else keepTile(k,px);
 }).finally(()=>{if(TILES.loading===job){TILES.loading=null;wantTiles()}});
}
/* hold a tile's textures, then free what the budget no longer allows, never anything in keep */
function addTile(k,t,keep,visible){
 t.bytes=tileSpriteBytes(t);TILES.map.set(k,t);TILES.bytes+=t.bytes;
 while(TILES.bytes>TILES.budget){let old=null;for(const[k2,v]of TILES.map)if(!keep.has(k2)&&(!old||v.seen<old[1].seen))old=[k2,v];if(!old)break;freeSprite(old[1]);TILES.map.delete(old[0]);TILES.bytes-=old[1].bytes}
 if(visible){TILES.ver++;requestFrame()}
}
/* keep a finished tile as lossless images; the browser encodes them off the main thread */
const KEEPC=document.createElement('canvas');
const tileEncodes=new Set();
function keepTile(kk,px){
 if(!TILES.codec||TILES.kept.has(kk)||tileEncodes.has(kk)||tileEncodes.size>=6)return;
 tileEncodes.add(kk);const c=KEEPC,x=c.getContext('2d',{willReadFrequently:true});c.width=px.a.width;c.height=px.a.height;
 const enc=d=>{x.putImageData(d,0,0);return new Promise(r=>c.toBlob(r,TILES.codec,1))};   // the canvas is copied when toBlob is called
 const pa=enc(px.a),pm=enc(px.m);
 Promise.all([pa,pm]).then(([a,m])=>{if(!a||!m||TILES.kept.has(kk))return;const e={a,m,bytes:a.size+m.size,used:performance.now()};TILES.kept.set(kk,e);TILES.keptBytes+=e.bytes;
  while(TILES.keptBytes>TILES.keptBudget){let old=null;for(const[k2,v]of TILES.kept)if(!old||v.used<old[1].used)old=[k2,v];TILES.kept.delete(old[0]);TILES.keptBytes-=old[1].bytes}
 }).finally(()=>tileEncodes.delete(kk));
}
/* bring a kept tile back: decode off the main thread, upload, and carry on */
function reuseTile(k,q,keep,visible){
 const e=TILES.kept.get(k),job={},t0=performance.now();e.used=t0;TILES.loading=job;
 const dec=b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
 Promise.allSettled([dec(e.a),dec(e.m)]).then(([colour,material])=>{
  try{
   if(colour.status==='rejected'||material.status==='rejected')throw Error('Could not decode tile');
   if(TILES.loading!==job||document.hidden)return;
   const t=Object.assign(tileSprite({a:colour.value,m:material.value}),{q,floor:true,seen:TILES.frame});
   addTile(k,t,keep,visible);TILES.reused++;TILES.reuseMs.push(performance.now()-t0);if(TILES.reuseMs.length>200)TILES.reuseMs.shift();
  }finally{colour.value?.close();material.value?.close()}
 }).catch(()=>{if(TILES.kept.get(k)===e){TILES.kept.delete(k);TILES.keptBytes-=e.bytes}}).finally(()=>{if(TILES.loading===job){TILES.loading=null;wantTiles()}});
}
/* which lossless format this browser encodes exactly (canvas pixels in, the same pixels out of a texture's source): WebP, else PNG, else none */
async function tileCodec(){
 const n=64,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});
 for(let i=0;i<400;i++){x.fillStyle=`rgba(${i*37%256},${i*91%256},${i*53%256},${(i%9+1)/9})`;x.fillRect(i*7%n,i*13%n,5,4)}
 const ref=x.getImageData(0,0,n,n).data,y=document.createElement('canvas').getContext('2d',{willReadFrequently:true});y.canvas.width=y.canvas.height=n;
 for(const type of['image/webp','image/png'])try{
  const b=await new Promise(r=>c.toBlob(r,type,1));if(!b||b.type!==type)continue;
  const bm=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});y.clearRect(0,0,n,n);y.drawImage(bm,0,0);bm.close();
  const got=y.getImageData(0,0,n,n).data;let same=true;for(let i=0;i<ref.length;i++)if(Math.abs(got[i]-ref[i])>(ref[i|3]<255?2:0)){same=false;break}
  if(same)return type}catch{}
 return null;
}
/* the Entire Map of a large floor, or of one the player has zoomed in on: the low-resolution map, lit, with every room's moving pieces, read back once */
const OVI=document.createElement('canvas');
/* the detail tiles already painted for the player that lie in view v; none for the whole floor */
function overviewTiles(v){
 if(!TILES.on||v[2]>=FW&&v[3]>=FH)return[];
 const at=q=>tilesIn(q,[v[0],v[1],v[0]+v[2],v[1]+v[3]],0).map(([ix,iy])=>[q,ix,iy,TILES.map.get(tileKey(TILES.sc.id,q,ix,iy))]).filter(t=>t[3]);
 const a=at(1),b=at(2);return b.length>=a.length?b:a;
}
function overviewPixels(cw,ch,t,v){
 const fb=gl.createFramebuffer(),tx=floorTexture(cw,ch),was=CAM,scissor=gl.isEnabled(gl.SCISSOR_TEST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
 const sb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,sb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.STENCIL_INDEX8,cw,ch);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.STENCIL_ATTACHMENT,gl.RENDERBUFFER,sb);
 gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,cw,ch);gl.clear(gl.COLOR_BUFFER_BIT);
 const px=new Uint8Array(cw*ch*4);
 try{CAM=[v[0],v[1],2/v[2],2/v[3]];gl.useProgram(P1.p);if(TILES.on)gl.uniform1f(P1.u.occ,0);   // on a tiled floor the masks cover only the player's view
  draw(TILES.base||IMG._map,0,0,FW,FH,{glow:FRAMEGLOW,ground:true});
  for(const[q,ix,iy,tile]of overviewTiles(v)){const U=TILES.T/q,a=TILES.A/q,x=ix*U,y=iy*U;draw(tile,x-a,y-a,U+2*a,U+2*a,{glow:FRAMEGLOW,clip:[x,y,x+U,y+U],ground:true})}
  // the same order as frame()
  const rs=scene.rooms,each=f=>{for(const r of rs)inRoom(r,()=>f(r))};
  each(r=>r.drawTerrain?.(t,0));for(const kind of['terrain','architecture','furniture'])drawSceneLayer(rs,kind);each(r=>r.draw?.(t,0));drawSceneLayer(rs,'overhead');each(r=>r.drawOverhead?.(t,0));drawSpells(true);
  gl.readPixels(0,0,cw,ch,gl.RGBA,gl.UNSIGNED_BYTE,px)}
 finally{CAM=was;gl.useProgram(P1.p);gl.uniform1f(P1.u.occ,lightOcclusionOn()?1:0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.canvas.width,gl.canvas.height);if(scissor)gl.enable(gl.SCISSOR_TEST);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(sb);gl.deleteTexture(tx)}
 if(OVI.width!==cw||OVI.height!==ch){OVI.width=cw;OVI.height=ch}
 const x=OVI.getContext('2d'),img=x.createImageData(cw,ch),row=cw*4;
 for(let y=0;y<ch;y++){img.data.set(px.subarray((ch-1-y)*row,(ch-y)*row),y*row)}for(let i=3;i<img.data.length;i+=4)img.data[i]=255;
 x.putImageData(img,0,0);return OVI;
}
