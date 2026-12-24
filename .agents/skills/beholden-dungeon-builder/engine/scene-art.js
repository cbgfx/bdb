/* Prepared floor artwork is independent of the scene lifecycle and player camera. */
const SCENE_ART={
 entries:new Map(),bytes:0,budget:144*1048576,limit:2,shadow:null,
 pending:null,idle:0,frame:0,queued:null,prepared:0,hits:0,evicted:0,inputAt:-Infinity,
 // lazy sprites (room.lazySprites): resident only while shown or recently requested
 lazyBudget:32*1048576,lazyIdleMs:20000,drawSeq:0,lazyLoads:0,lazyEvicted:0,lazySweep:0
};
for(const event of ['pointerdown','wheel','keydown']){
 addEventListener(event,()=>{SCENE_ART.inputAt=performance.now()},{capture:true,passive:true});
}
const sceneSpriteKey=(sc,r,name)=>artworkKey('sprite',sc.id,r.id,name);
const sceneMapKey=sc=>artworkKey('map',sc.id);
const sceneMapBytes=(w,h,q)=>Math.floor(w*q)*Math.floor(h*q)*8;
function sceneArtLayout(sc){
 if(sc.cfg.artLayout)return sc.cfg.artLayout;
 const [w,h]=sc.cfg.size||[W,H],tiled=tiledFloor(w,h);
 return {w,h,tiled,q:tiled?tileBaseLevel(w,h):Q};
}
async function warmArtworkRead(sc,{startup=false}={}){
 if(sc.cfg.cacheArtwork===false)return null;
 let timer;
 const mapKey=sceneMapKey(sc),preparedMap=preparedArtworkActive();
 const read=async()=>{
  if(!preparedMap){
   artworkStorageReady=!!(await artworkDisk());
   if(!artworkStorageReady)return null;
   if(!startup)await ARTWORK_DISK.pending.get(mapKey);
  }
  const map=await readArtwork(mapKey,{yieldBetween:!startup});
  if(!map&&!preparedArtworkActive())return null;
  const sprites=await Promise.all(sc.rooms.flatMap(r=>Object.keys(r.sprites||{}).map(async name=>{
   const key=sceneSpriteKey(sc,r,name);
   return [key,await readArtwork(key)];
  })));
  return {map,sprites:new Map(sprites)};
 };
 if(!startup||preparedMap)return read();
 try{return await Promise.race([read(),new Promise(resolve=>{timer=setTimeout(resolve,450,null)})])}
 finally{clearTimeout(timer)}
}
/* Every synchronous paint step borrows the floor context and gives it back before yielding. */
function withSceneArt(sc,entry,record,run){
 const prev={scene,FW,FH,room,S,anim,IMG,hoverId,seed,Q,walls:SIGHT.walls,rec:SIGHT.rec,sc:TILES.sc,plan:TILES.plan};
 try{
  scene=sc;FW=entry.w;FH=entry.h;setRoom(sc.rooms[0]);SIGHT.walls=entry.walls;SIGHT.rec=record;
  if(entry.plan){TILES.sc=sc;TILES.plan=entry.plan}
  if(record&&entry.paintSeed!==undefined)seed=entry.paintSeed;
  return run();
 }finally{
  if(record)entry.paintSeed=seed;
  ({scene,FW,FH,room,S,anim,IMG,hoverId,seed,Q}=prev);
  SIGHT.walls=prev.walls;SIGHT.rec=prev.rec;TILES.sc=prev.sc;TILES.plan=prev.plan;
 }
}
function makeSceneEntry(sc){
 const layout=sceneArtLayout(sc);
 const plan=layout.tiled?{seeds:[],next:[],i:0,record:false}:null;
 if(!SCENE_ART.shadow)SCENE_ART.shadow=sprite(paintShadow());
 const shared={_map:null,_shadow:SCENE_ART.shadow};
 return {...layout,plan,shared,walls:[],images:{},lazy:new Map(),pool:new Map(),bytes:0,baseMs:0,map:null,done:false};
}
const spriteBytes=s=>s.w*s.h*4+(s.m===ZERO?0:(s.mw??s.w)*(s.mh??s.h)*4);
function retainSceneSprite(entry,s){
 if(s.uses>1)return s;                // a shared texture counts once
 const bytes=spriteBytes(s);
 entry.bytes+=bytes;SCENE_ART.bytes+=bytes;
 return s;
}
function reserveSceneMap(sc,entry){
 trimSceneArtwork(sc,sceneMapBytes(entry.w,entry.h,entry.q),1);
}
function* uploadSceneMap(sc,entry,a,m,prepared=false){
 reserveSceneMap(sc,entry);
 const t0=performance.now();
 const map=entry.map=retainSceneSprite(entry,{a:tex(a),m:ZERO,w:a.width,h:a.height,mw:m.width,mh:m.height});
 if(prepared){PREPARED_STATE.uploadMs+=performance.now()-t0;releaseDecodedImage(a)}
 const bytes=map.mw*map.mh*4;
 entry.bytes+=bytes;SCENE_ART.bytes+=bytes;
 yield;
 const t1=performance.now();
 map.m=tex(m);
 if(prepared){PREPARED_STATE.uploadMs+=performance.now()-t1;releaseDecodedImage(m)}
}
function* buildSceneArtwork(sc,entry,cached){
 const {w,h,q,tiled}=entry,key=sceneMapKey(sc),disk=sc.cfg.cacheArtwork!==false;
 let L;
 try{
  const start=performance.now(),px=cached?.map,meta=px?.meta;
  if(px?.m&&px.a.width===Math.floor(w*q)&&px.a.height===Math.floor(h*q)&&meta?.q===q&&
     Array.isArray(meta.walls)&&(!tiled||Array.isArray(meta.plan?.seeds)&&Array.isArray(meta.plan?.next))){
   entry.walls=meta.walls;
   if(tiled)Object.assign(entry.plan,meta.plan);
   yield* uploadSceneMap(sc,entry,px.a,px.m,!!px.prepared);
  }else{
   if(px?.prepared){
    reportPreparedIssue('metadata',key,'Map metadata or dimensions disagree with floor layout');
    releaseDecodedImage(px.a);releaseDecodedImage(px.m);
   }
   if(disk)reportPreparedFallback(key);
   PREPARED_STATE.paintCalls++;
   if(tiled&&!stagedTilePaint(sc)){
    L=withSceneArt(sc,entry,true,()=>paintArea(0,0,w,h,q,true,0));
   }else if(tiled){
    const steps=paintAreaSteps(0,0,w,h,q,entry.plan,true,0);
    let step;
    try{
     while(!(step=withSceneArt(sc,entry,true,()=>steps.next())).done)yield;
     L=step.value;
    }finally{steps.return()}
   }else{
    L=layer(w,h);
    const steps=paintFloorSteps(sc,L);
    let step;
    do{
     step=withSceneArt(sc,entry,true,()=>steps.next());
     if(!step.done)yield;
    }while(!step.done);
    finishMap(L);yield;
   }
   yield* uploadSceneMap(sc,entry,L.a.canvas,L.m.canvas);
   if(disk){yield;snapshotArtwork(key,L,{q,walls:entry.walls,plan:entry.plan})}
  }
  Object.assign(entry.map,{floor:true,...(tiled?{q}:{})});
  if(!tiled)entry.shared._map=entry.map;
  entry.baseMs=performance.now()-start;
  yield;
  for(const r of sc.rooms){
   const images=entry.images[r.id]=Object.create(entry.shared);
   for(const [name,factory] of Object.entries(r.sprites||{})){
    const k=sceneSpriteKey(sc,r,name),px=cached?.sprites?.get(k);
    const image=px?uploadArtwork(px,entry.pool):withSceneArt(sc,entry,false,()=>{
     if(disk)reportPreparedFallback(k);
     PREPARED_STATE.spritePaintCalls++;
     setRoom(r);reseed(40);const L=factory();
     if(disk&&!hasPreparedArtwork(k))snapshotArtwork(k,L,null);
     return sprite(L);
    });
    images[name]=retainSceneSprite(entry,image);
    yield;
   }
  }
  entry.done=true;
 }finally{
  if(L){L.a.canvas.width=0;L.m.canvas.width=0}
 }
}
function freeSceneEntry(entry){
 for(const rec of entry.lazy?.values()||[])rec.dead=true;
 if(entry.map)freeSprite(entry.map);
 for(const pictures of Object.values(entry.images))for(const s of Object.values(pictures))freeSprite(s);
 SCENE_ART.bytes-=entry.bytes;
}
function dropSceneArtwork(id){
 const entry=SCENE_ART.entries.get(id);if(!entry)return;
 SCENE_ART.entries.delete(id);freeSceneEntry(entry);SCENE_ART.evicted++;
}
function trimSceneArtwork(keep,reserve=0,count=0){
 for(const id of SCENE_ART.entries.keys()){
  if(SCENE_ART.bytes+reserve<=SCENE_ART.budget&&SCENE_ART.entries.size+count<=SCENE_ART.limit)break;
  if(id!==scene?.id&&id!==keep.id)dropSceneArtwork(id);
 }
}
function cancelScenePreparation(){
 const task=SCENE_ART.pending;SCENE_ART.pending=null;
 if(task?.steps){task.steps.return();freeSceneEntry(task.entry)}
}
function takeSceneArtwork(sc,cached){
 let entry=SCENE_ART.entries.get(sc.id);
 const task=SCENE_ART.pending;
 if(task?.sc===sc&&task.steps){
  SCENE_ART.pending=null;entry=task.entry;
  try{for(const unused of task.steps){}}catch(e){freeSceneEntry(entry);throw e}
 }else{
  cancelScenePreparation();
  if(entry&&sc.cfg.cacheArtwork!==false)SCENE_ART.hits++;
  else{
   if(entry)dropSceneArtwork(sc.id);
   entry=makeSceneEntry(sc);
   const steps=buildSceneArtwork(sc,entry,cached);
   try{for(const unused of steps){}}catch(e){freeSceneEntry(entry);throw e}
  }
 }
 SCENE_ART.entries.delete(sc.id);SCENE_ART.entries.set(sc.id,entry);
 return entry;
}
/* Authoring hint for a known destination outside the default adjacent pair. */
function prepareFloor(id){
 const sc=sceneOf(id);
 if(!sc||sc.cfg.cacheArtwork===false)return false;
 if(SCENE_ART.entries.has(sc.id)||SCENE_ART.pending?.sc===sc)return true;
 cancelScenePreparation();SCENE_ART.queued=sc;wakeScenePreparation();
 return true;
}
function queueAdjacentArtwork(previous){
 if(SCENE_ART.queued||SCENE_ART.pending||previous&&previous!==scene&&SCENE_ART.entries.has(previous.id))return;
 const i=SCENES.indexOf(scene);
 const next=[SCENES[i+1],SCENES[i-1]].find(sc=>sc&&sc.cfg.cacheArtwork!==false&&!SCENE_ART.entries.has(sc.id));
 if(next)prepareFloor(next.id);
}
function wakeScenePreparation(){
 if(!ready||document.hidden||SCENE_ART.idle||SCENE_ART.frame||(!SCENE_ART.queued&&!SCENE_ART.pending))return;
 const run=deadline=>{
  SCENE_ART.idle=0;
  if(document.hidden)return;
  let task=SCENE_ART.pending;
  if(!task){
   const sc=SCENE_ART.queued;SCENE_ART.queued=null;
   if(!sc||sc===scene||SCENE_ART.entries.has(sc.id))return;
   task=SCENE_ART.pending={sc};
   warmArtworkRead(sc).then(async cached=>{
    if(SCENE_ART.pending!==task)return;
    const {w,h,q}=sceneArtLayout(sc),reserve=sceneMapBytes(w,h,q);
    const active=SCENE_ART.entries.get(scene.id)?.bytes??0;
    if(active+reserve>SCENE_ART.budget){SCENE_ART.pending=null;return}
    if(!cached?.map&&artworkStorageReady)await waitForArtworkCapacity(reserve);
    if(SCENE_ART.pending!==task)return;
    task.entry=makeSceneEntry(sc);task.steps=buildSceneArtwork(sc,task.entry,cached);wakeScenePreparation();
   });
   return;
  }
  if(!task.steps)return;
  if(dragging||panning||TILES.paint?.visible||performance.now()-SCENE_ART.inputAt<150||
     navigator.scheduling?.isInputPending?.()||
     scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()))){
   SCENE_ART.idle=setTimeout(()=>{SCENE_ART.idle=0;wakeScenePreparation()},150);return;
  }
  if(deadline&&deadline.timeRemaining()<6){wakeScenePreparation();return}
  try{
   if(task.steps.next().done){
    SCENE_ART.entries.set(task.sc.id,task.entry);SCENE_ART.prepared++;SCENE_ART.pending=null;
    trimSceneArtwork(scene);
   }else if(SCENE_ART.bytes>SCENE_ART.budget)cancelScenePreparation();
  }catch{cancelScenePreparation()} // an optional prep failure leaves the foreground load path available
  wakeScenePreparation();
 };
 // Cross a rendering opportunity before admitting another background unit.
 SCENE_ART.frame=requestAnimationFrame(()=>{
  SCENE_ART.frame=0;
  if(document.hidden)return;
  SCENE_ART.idle=typeof requestIdleCallback==='function'?requestIdleCallback(run):setTimeout(run,0);
 });
}
/* ---- lazy sprites -------------------------------------------------------------------
   room.lazySprites = {name: factory} are prepared like room.sprites (baked at build time,
   or painted once and kept in the origin cache on an unbaked build) but decoded and uploaded
   only when drawn through a layer item or requested via prepareSprites(). */
const lazyKey=(r,name)=>r.id+'\n'+name;
function lazyEntry(){const e=scene&&SCENE_ART.entries.get(scene.id);return e?.done?e:null}
/* The damaged states of an object are not stored. The state is painted once over the object's stored picture and is an ordinary sprite from then on.
   One at a time, so that a fireball over a full room never holds up the map; equal objects share the result. */
let MAKING=Promise.resolve();
function damagedObject(name){
 const [env,id,state,more]=name.split(':'),ob=env==='env'&&more===undefined&&typeof ENV!=='undefined'?ENV.object(id):null;
 return ob&&ENV_MATERIALS.made(ob.kind,state)?{ob,state}:null;
}
function makeDamaged(sc,entry,r,{ob,state}){
 const job=MAKING.then(async()=>{
  const key=sceneSpriteKey(sc,r,ENV_ART.name(ob.id,'intact')),whole=PREPARED_ART.records[preparedRecordKey(key)];
  const own=[ob.fireproof,ob.fireproofMask,ob.componentMasks].some(Boolean)||!(ob.asset||ob.artKey)?ob.id:'';
  const share=whole&&JSON.stringify([whole.a,whole.m,state,own,ob.kind,ob.asset,ob.artKey,ob.size,ob.w,ob.len,ob.breaks,ob.materials,ob.shineKeeps,ob.stub,ob.debrisSide]);
  if(share&&entry.pool.get(share))return uploadArtwork({share},entry.pool);
  const px=await readArtwork(key);if(!px)throw Error('its whole picture is missing');
  await new Promise(done=>setTimeout(done));   // decoding and painting are two short steps
  const t=performance.now(),L=withSceneArt(sc,entry,false,()=>{setRoom(r);return ENV_ART.fromWhole(ob,state,px)}),a=L.a.canvas,m=document.createElement('canvas');
  releaseDecodedImage(px.a);releaseDecodedImage(px.m);
  m.width=Math.max(1,Math.round(a.width/2));m.height=Math.max(1,Math.round(a.height/2));m.getContext('2d').drawImage(L.m.canvas,0,0,m.width,m.height);
  const s=uploadArtwork({a,m,share},entry.pool);a.width=m.width=L.m.canvas.width=0;
  const ms=performance.now()-t;PREPARED_STATE.made++;PREPARED_STATE.madeMs+=ms;PREPARED_STATE.madeMax=Math.max(PREPARED_STATE.madeMax,ms);
  return s;
 });
 MAKING=job.catch(()=>{});return job;
}
function loadLazySprite(sc,entry,r,name){
 const id=lazyKey(r,name),rec={s:null,used:performance.now(),seen:-1,dead:false,promise:null};
 entry.lazy.set(id,rec);SCENE_ART.lazyLoads++;
 const k=sceneSpriteKey(sc,r,name),disk=sc.cfg.cacheArtwork!==false;
 rec.promise=(async()=>{
  const made=preparedArtworkActive()&&!hasPreparedArtwork(k)?damagedObject(name):null;
  const px=!made&&(disk||hasPreparedArtwork(k))?await readArtwork(k):null;
  if(rec.dead){if(px?.prepared){releaseDecodedImage(px.a);releaseDecodedImage(px.m)}return null}
  const image=made?await makeDamaged(sc,entry,r,made):px?uploadArtwork(px,entry.pool):withSceneArt(sc,entry,false,()=>{
   if(disk)reportPreparedFallback(k);
   PREPARED_STATE.spritePaintCalls++;
   setRoom(r);reseed(40);const L=r.lazySprites[name]();
   if(disk&&!hasPreparedArtwork(k))snapshotArtwork(k,L,null);
   return sprite(L);
  });
  rec.s=retainSceneSprite(entry,image);rec.used=performance.now();
  entry.images[r.id][name]=rec.s;
  trimLazySprites(entry);scheduleLazySweep();
  if(sc===scene)requestFrame();
  return rec.s;
 })().catch(e=>{entry.lazy.delete(id);console.warn('BDB lazy sprite '+name+' failed',e);return null});
 return rec;
}
function sceneSprite(r,name){
 if(!r.lazySprites||!Object.hasOwn(r.lazySprites,name))return IMG[name]||null;
 const entry=lazyEntry();if(!entry)return null;
 const rec=entry.lazy.get(lazyKey(r,name))||loadLazySprite(scene,entry,r,name);
 rec.seen=SCENE_ART.drawSeq;rec.used=performance.now();
 return rec.s;
}
function prepareSprites(roomId,names){
 const r=scene?.rooms.find(x=>x.id===roomId),entry=lazyEntry();if(!r||!entry)return Promise.resolve([]);
 return Promise.all(names.filter(n=>r.lazySprites&&Object.hasOwn(r.lazySprites,n)).map(n=>{
  const rec=entry.lazy.get(lazyKey(r,n))||loadLazySprite(scene,entry,r,n);rec.used=performance.now();return rec.promise;
 }));
}
function dropLazySprite(entry,id,rec){
 entry.lazy.delete(id);rec.dead=true;if(!rec.s)return;
 const [roomId,name]=id.split('\n');delete entry.images[roomId]?.[name];
 const bytes=freeSprite(rec.s)?spriteBytes(rec.s):0;entry.bytes-=bytes;SCENE_ART.bytes-=bytes;SCENE_ART.lazyEvicted++;return bytes;
}
function trimLazySprites(entry,idleOnly=false){
 const shown=entry===lazyEntry()?SCENE_ART.drawSeq:Infinity,now=performance.now();
 const idle=[...entry.lazy].filter(([,rec])=>rec.s&&rec.seen<shown).sort((a,b)=>a[1].used-b[1].used);
 let bytes=[...new Set([...entry.lazy.values()].map(rec=>rec.s).filter(Boolean))].reduce((n,s)=>n+spriteBytes(s),0);
 for(const [id,rec] of idle){
  if(now-rec.used>SCENE_ART.lazyIdleMs||!idleOnly&&bytes>SCENE_ART.lazyBudget)bytes-=dropLazySprite(entry,id,rec)||0;
 }
}
function scheduleLazySweep(){
 if(SCENE_ART.lazySweep)return;
 SCENE_ART.lazySweep=setTimeout(()=>{
  SCENE_ART.lazySweep=0;let any=false;
  for(const entry of SCENE_ART.entries.values()){trimLazySprites(entry,true);if([...entry.lazy.values()].some(r=>r.s))any=true}
  if(any)scheduleLazySweep();
 },SCENE_ART.lazyIdleMs/2);
}
