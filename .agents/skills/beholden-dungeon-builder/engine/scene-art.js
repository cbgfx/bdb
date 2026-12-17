/* Prepared floor artwork is independent of the scene lifecycle and player camera. */
const SCENE_ART={
 entries:new Map(),bytes:0,budget:144*1048576,limit:2,shadow:null,
 pending:null,idle:0,queued:null,prepared:0,hits:0,evicted:0,inputAt:-Infinity
};
for(const event of ['pointerdown','wheel','keydown']){
 addEventListener(event,()=>{SCENE_ART.inputAt=performance.now()},{capture:true,passive:true});
}
const sceneSpriteKey=(sc,r,name)=>artworkKey('sprite',sc.id,r.id,name);
const sceneMapKey=sc=>artworkKey('map',sc.id);
const sceneMapBytes=(w,h,q)=>Math.floor(w*q)*Math.floor(h*q)*8;
function sceneArtLayout(sc){
 const [w,h]=sc.cfg.size||[W,H],tiled=tiledFloor(w,h);
 return {w,h,tiled,q:tiled?tileBaseLevel(w,h):Q};
}
async function warmArtworkRead(sc){
 if(sc.cfg.cacheArtwork===false)return null;
 let timer;
 const read=async()=>{
  artworkStorageReady=!!(await artworkDisk());
  if(!artworkStorageReady)return null;
  const map=await readArtwork(sceneMapKey(sc));
  if(!map)return null;
  const sprites=await Promise.all(sc.rooms.flatMap(r=>Object.keys(r.sprites||{}).map(async name=>{
   const key=sceneSpriteKey(sc,r,name);
   return [key,await readArtwork(key)];
  })));
  return {map,sprites:new Map(sprites)};
 };
 try{return await Promise.race([read(),new Promise(resolve=>{timer=setTimeout(resolve,450,null)})])}
 finally{clearTimeout(timer)}
}
/* Every synchronous paint step borrows the floor context and gives it back before yielding. */
function withSceneArt(sc,entry,record,run){
 const prev={scene,FW,FH,room,S,anim,IMG,hoverId,seed,Q,walls:SIGHT.walls,rec:SIGHT.rec,sc:TILES.sc,plan:TILES.plan};
 try{
  scene=sc;FW=entry.w;FH=entry.h;setRoom(sc.rooms[0]);SIGHT.walls=entry.walls;SIGHT.rec=record;
  if(entry.plan){TILES.sc=sc;TILES.plan=entry.plan}
  return run();
 }finally{
  ({scene,FW,FH,room,S,anim,IMG,hoverId,seed,Q}=prev);
  SIGHT.walls=prev.walls;SIGHT.rec=prev.rec;TILES.sc=prev.sc;TILES.plan=prev.plan;
 }
}
function makeSceneEntry(sc){
 const layout=sceneArtLayout(sc);
 const plan=layout.tiled?{seeds:[],next:[],i:0,record:false}:null;
 if(!SCENE_ART.shadow)SCENE_ART.shadow=sprite(paintShadow());
 const shared={_map:null,_shadow:SCENE_ART.shadow};
 return {...layout,plan,shared,walls:[],images:{},bytes:0,baseMs:0,map:null,done:false};
}
function retainSceneSprite(entry,s){
 const bytes=s.w*s.h*(s.m===ZERO?4:8);
 entry.bytes+=bytes;SCENE_ART.bytes+=bytes;
 return s;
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
   entry.map=retainSceneSprite(entry,uploadArtwork(px));
  }else{
   if(tiled){
    L=withSceneArt(sc,entry,true,()=>paintArea(0,0,w,h,q,true,0));
   }else{
    L=layer(w,h);
    const steps=paintFloorSteps(sc,L);
    let step;
    do{
     step=withSceneArt(sc,entry,true,()=>steps.next());
     if(!step.done)yield;
    }while(!step.done);
    finishMap(L);
   }
   if(disk)snapshotArtwork(key,L,{q,walls:entry.walls,plan:entry.plan});
   entry.map=retainSceneSprite(entry,sprite(L));
  }
  Object.assign(entry.map,{floor:true,...(tiled?{q}:{})});
  if(!tiled)entry.shared._map=entry.map;
  entry.baseMs=performance.now()-start;
  yield;
  for(const r of sc.rooms){
   const images=entry.images[r.id]=Object.create(entry.shared);
   for(const [name,factory] of Object.entries(r.sprites||{})){
    const k=sceneSpriteKey(sc,r,name),px=cached?.sprites?.get(k);
    const image=px?uploadArtwork(px):withSceneArt(sc,entry,false,()=>{
     setRoom(r);reseed(40);const L=factory();
     if(disk)snapshotArtwork(k,L,null);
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
   trimSceneArtwork(sc,sceneMapBytes(entry.w,entry.h,entry.q),1);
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
 if(!ready||document.hidden||SCENE_ART.idle||(!SCENE_ART.queued&&!SCENE_ART.pending))return;
 const run=deadline=>{
  SCENE_ART.idle=0;
  if(document.hidden)return;
  if(dragging||panning||performance.now()-SCENE_ART.inputAt<150||
     scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()))){
   SCENE_ART.idle=setTimeout(()=>{SCENE_ART.idle=0;wakeScenePreparation()},150);return;
  }
  if(deadline&&deadline.timeRemaining()<6){wakeScenePreparation();return}
  let task=SCENE_ART.pending;
  if(!task){
   const sc=SCENE_ART.queued;SCENE_ART.queued=null;
   if(!sc||sc===scene||SCENE_ART.entries.has(sc.id))return;
   task=SCENE_ART.pending={sc};
   warmArtworkRead(sc).then(cached=>{
    if(SCENE_ART.pending!==task)return;
    const {w,h,q}=sceneArtLayout(sc),reserve=sceneMapBytes(w,h,q);
    trimSceneArtwork(sc,reserve,1);
    if(SCENE_ART.bytes+reserve>SCENE_ART.budget){SCENE_ART.pending=null;return}
    task.entry=makeSceneEntry(sc);task.steps=buildSceneArtwork(sc,task.entry,cached);wakeScenePreparation();
   });
   return;
  }
  if(!task.steps)return;
  try{
   if(task.steps.next().done){
    SCENE_ART.entries.set(task.sc.id,task.entry);SCENE_ART.prepared++;SCENE_ART.pending=null;
    trimSceneArtwork(scene);
   }else if(SCENE_ART.bytes>SCENE_ART.budget)cancelScenePreparation();
  }catch{cancelScenePreparation()} // an optional prep failure leaves the foreground load path available
  wakeScenePreparation();
 };
 SCENE_ART.idle=typeof requestIdleCallback==='function'?requestIdleCallback(run):setTimeout(run,30);
}
