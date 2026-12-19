/* ============================================================================
   CORE  (engine/core.js): state, dice, persistence, input, DM window, loop.
   A dungeon calls Dungeon({...}) once. See references/engine-api.md.
   ========================================================================== */
let CFG,room,S,ALL,IMG={},now=0,torch=1,gridOn=true,hoverId=null,dragging=null,started=false,ready=false;
let anim={};                                    // transient visual values of the room being run, never saved
/* ---- floors and rooms ----------------------------------------------------------
   A floor is one map. Without CFG.floors every room is a floor of its own, exactly as before.
   With floors, every room of the shown floor is painted, lit, drawn and clickable together. Each keeps
   its own S, anim, sprites and hover; the engine switches them before calling the room's code. */
let SCENES=[],scene=null,HOVER=null;const ANIMS={},IMGS={},LIGHT={};
function setRoom(r){room=r;S=ALL.rooms[r.id];anim=ANIMS[r.id]||(ANIMS[r.id]={});IMG=IMGS[r.id]||IMG;hoverId=HOVER&&HOVER.room===r.id?HOVER.id:null}
/* run fn as room r (an object or an id), then return to the room that was running */
function inRoom(r,fn){
 if(typeof r==='string')r=CFG.rooms.find(x=>x.id===r);
 if(!r)throw Error('No room called '+r);
 const was=room,focused=ALL.room,previous=scene;
 setRoom(r);
 try{return fn()}finally{
  if(scene===previous&&was&&scene?.rooms.includes(was)){
   const selected=ALL.room!==focused?scene.rooms.find(candidate=>candidate.id===ALL.room):was;
   setRoom(selected||was);
  }
 }
}
const roomState=id=>ALL.rooms[id];               // another room's saved state; call save() after changing it
const die=n=>{const b=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(b);while(b[0]>=m);return b[0]%n+1};
/* roll('3d8+2') or roll(3,8) -> {dice, mod, total, text} */
function roll(a,n){let c=a,mod=0;if(typeof a==='string'){const m=a.replace(/\s/g,'').match(/^(\d*)d(\d+)([+-]\d+)?$/i);if(!m)throw Error('Bad dice: '+a);c=+(m[1]||1);n=+m[2];mod=+(m[3]||0)}const d=Array.from({length:c},()=>die(n)),total=d.reduce((x,y)=>x+y,0)+mod;return{dice:d,mod,total,text:`${c}d${n}${mod?(mod>0?'+':'')+mod:''} [${d.join(', ')}] = <b>${total}</b>`}}
/* ease towards a goal, independent of frame rate */
const approach=(v,goal,speed,dt)=>v+(goal-v)*(1-Math.exp(-dt*speed));

/* ---- saved state --------------------------------------------------------- */
/* Everything the table would expect back after closing the browser is in ALL, saved under this dungeon's own key
   on every change: rooms' state, current room and floor, fog, the log, day or night, light levels, grid, zoom and position. */
const KEY=()=>`bdb:${CFG.id}:v${CFG.stateVersion||1}`;
function store(){
 const warning=$('save-warning');
 try{localStorage.setItem(KEY(),JSON.stringify(ALL));warning.textContent=''}
 catch{warning.textContent='Could not save progress.'}
}
function save(){
 environmentalSample=null;
 store();drawDM();
 if(OV&&DM&&!DM.closed&&overviewState()!==OVState)OVT=-1;
 requestFrame();
}
let storeT=0;const storeSoon=()=>{clearTimeout(storeT);storeT=setTimeout(store,200)};   // for zoom, pan and sliders
function load(){let a=null;try{a=JSON.parse(localStorage.getItem(KEY()))}catch{}ALL={room:CFG.rooms[0].id,rooms:{},log:[],seen:{}};for(const r of CFG.rooms){const initial=r.state(),saved=a?.rooms?.[r.id];ALL.rooms[r.id]=r.modular?mergeModularState(initial,saved):Object.assign(initial,saved);ALL.seen[r.id]=a?.seen?.[r.id]??!!r.revealed}ALL.night=a?.night??SCENES.some(s=>s.cfg.sky?.start==='night');ALL.weather=a?.weather??startWeather();ALL.view=a?.view||null;ALL.grid=gridOn=a?.grid??true;ALL.dmMap=dmMapMode=!!a?.dmMap;showMapMode();for(const k in LIGHT)delete LIGHT[k];Object.assign(LIGHT,a?.light);ALL.light=LIGHT;if(a){if(CFG.rooms.some(r=>r.id===a.room))ALL.room=a.room;ALL.log=a.log||[]}spellLoad(a?.spells)}
/* private note for the DM window: damage, saves, hidden events. Never shown to players. */
function dmLog(html){ALL.log.unshift({room:room.id,html,at:new Date().toTimeString().slice(0,5)});ALL.log.length=Math.min(ALL.log.length,40);save()}

/* ---- timers that a reset or room change always cancels -------------------- */
const timers=new Map();
function later(ms,fn){const r=room,id=setTimeout(()=>{timers.delete(id);inRoom(r,fn)},ms);timers.set(id,r);return id}
const cancel=id=>{clearTimeout(id);timers.delete(id)};
const cancelAll=owner=>{for(const [id,r] of timers)if(!owner||r===owner)cancel(id)};

/* ---- player messages and readable objects --------------------------------- */
let sayT;function say(t){clearTimeout(sayT);$('say').classList.toggle('on',!!t);if(t){$('say').textContent=t;sayT=setTimeout(()=>$('say').classList.remove('on'),6000)}}
/* look: 'stone' | 'parchment' | 'metal' | a class from dungeon.css */
function showClue(lines,look='stone'){const c=$('clue');c.className='on '+look;c.firstElementChild.innerHTML=[].concat(lines).map(t=>`<p>${t}</p>`).join('')+'<small>TOUCH TO CLOSE</small>';drawDM()}
const hideClue=()=>{$('clue').classList.remove('on');drawDM()};
function shake(){const s=$('stage');s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake')}

/* ---- rooms ---------------------------------------------------------------- */
function finishMap(L,r){const x=L.m;x.setTransform(1,0,0,1,0,0);x.filter=`blur(${.8*Q}px)`;if(r)x.drawImage(x.canvas,...r,...r);else x.drawImage(x.canvas,0,0);x.filter='none';return L}   // r: blur only this pixel rectangle
/* copy the left half of a map, flipped, onto the right half */
function mirrorLeft(L){for(const x of[L.a,L.m]){x.save();x.setTransform(1,0,0,1,0,0);const c=document.createElement('canvas');c.width=W*Q/2;c.height=H*Q;c.getContext('2d').drawImage(x.canvas,0,0);x.translate(W*Q,0);x.scale(-1,1);x.drawImage(c,0,0);x.restore()}}
/* shape for effect(...,{mask}): covers the whole map by default. Returns a sprite function. */
const maskOf=(pathFn,w=W,h=H,soft=3)=>()=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const a=c.getContext('2d');a.filter=`blur(${soft}px)`;a.fillStyle='#fff';a.fill(pathFn());
 return{a};
};
function paintShadow(){const L=layer(160,160),g=L.a.createRadialGradient(80,80,34,80,80,78);g.addColorStop(0,'#000d');g.addColorStop(.5,'#0007');g.addColorStop(1,'#0000');L.a.fillStyle=g;L.a.fillRect(0,0,160,160);L.m.fillStyle=mat(120);L.m.fillRect(0,0,160,160);return L}
const buildMap=r=>{reseed(r.seed??7);const L=layer(FW,FH);L.reuse=r.reuse??CFG.reuse??false;r.paint(L);return finishMap(L)};   // one room's map, whole
/* where a room's paint() reaches: bounds:[x,y,w,h], or its shape and two squares around it. Tiles skip rooms that miss them */
const roomBox=r=>{if(r.bounds)return r.bounds;const s=shapeOf(r),x0=Math.min(...s.map(a=>a[0])),y0=Math.min(...s.map(a=>a[1])),x1=Math.max(...s.map(a=>a[0]+a[2])),y1=Math.max(...s.map(a=>a[1]+a[3]));return[x0-120,y0-120,x1-x0+240,y1-y0+240]};
/* a floor's map: the floor's own paint (rock, corridors), then each room in order, each with its own seed */
function* paintFloorSteps(sc,L){
 L.reuse??=sc.cfg.reuse??CFG.reuse??!!L.plan;   // reusable artwork (engine/reuse.js): on by default on a tiled floor
 if(sc.solo){reseed(sc.rooms[0].seed??7);sc.rooms[0].paint(L);return}
 reseed(sc.cfg.seed??7);
 const floor=sc.cfg.paint?.(L);
 if(floor?.next)for(const unused of floor)yield 'floor';
 if(sc.cfg.paint)yield 'floor';
 if(sc.cfg.artLayout)return;
 for(const [i,r] of sc.rooms.entries()){
  region(L,...roomBox(r),()=>{reseed(r.seed??7+i);inRoom(r,()=>r.paint(L))},0);
  yield r.id;
 }
}
function paintFloor(sc,L){for(const unused of paintFloorSteps(sc,L)){}}
function buildFloor(sc){const L=layer(FW,FH);paintFloor(sc,L);return finishMap(L)}
const quiet=owner=>{cancelAll(owner);dragging=null;parts=[];rings.length=0;say('');hideClue();$('nums').innerHTML=''};
const sceneOf=id=>SCENES.find(s=>s.id===id&&!s.solo)||SCENES.find(s=>s.rooms.some(r=>r.id===id));
function loadRoom(id,cached){
 quiet();HOVER=null;const sc=sceneOf(id)||SCENES[0],first=sc.rooms.find(r=>r.id===id)||sc.rooms[0];
 SCENE_ART.queued=null;
 const prepared=takeSceneArtwork(sc,cached);
 const previous=scene;
 releaseFloorCache();releaseTiles();
 for(const k in IMGS)delete IMGS[k];
 scene=sc;[FW,FH]=sc.cfg.size||[W,H];spellActivate(sc.id);if(!lightOcclusionOn())releaseOcc();if(!skyOn())releaseSkyMask();
 ALL.room=first.id;SIGHT.walls=SIGHT.baseSegs=SIGHT.segs=prepared.walls;SIGHT.key=null;SIGHT.fogKey=null;SIGHT.open=null;OCC.keys=[];OCC.polys.clear();SKY.key='';SKY.d=ALL.night?0:1;if(skyOn()){skyFrame(60);SKY.flashT=9;SKY.next=1.2}
 if(prepared.plan)startTiles(sc,prepared.map,prepared.plan,prepared.q,prepared.baseMs);
 Object.assign(IMGS,prepared.images);
 if(previous?.cfg.cacheArtwork===false&&previous!==sc)dropSceneArtwork(previous.id);
 trimSceneArtwork(sc);
 for(const r of sc.rooms){ANIMS[r.id]={};inRoom(r,()=>r.enter?.())}
 setRoom(first);torch=LIGHT[sc.id]??sc.cfg.light??1;
 environmentalSample=null;
 sampledFloor=!skyOn()&&typeof sc.cfg.ambient!=='function'&&sc.rooms.some(r=>r.environmentLights)&&sc.rooms.every(r=>!r.lights||r.animating);
 animated=typeof sc.cfg.ambient==='function'||sc.rooms.some(r=>!r.animating&&(r.update||r.lights||r.draw||r.fx||r.doors));
 resize(true);save();queueAdjacentArtwork(previous);
}
/* the room the DM window and the tests treat as current */
function focusRoom(r){setRoom(r);ALL.room=r.id;drawDM();save()}
/* goTo(room or floor id): another floor (or a separate room) appears at once, whole; on the same floor only the current room changes */
let goSeq=0;
function goTo(id,onReady){
 const sc=sceneOf(id),r=CFG.rooms.find(x=>x.id===id);if(!sc)return;
 if(sc===scene){if(r)focusRoom(r);onReady?.();return}
 const seq=++goSeq,diagStart=DIAG?performance.now():0,diagFrom=scene?.id||null;
 const readyEntry=SCENE_ART.entries.has(sc.id)||(SCENE_ART.pending?.sc===sc&&SCENE_ART.pending.steps);
 const finishDiag=()=>{if(DIAG)requestAnimationFrame(()=>{DIAG.transitions.push({from:diagFrom,to:sc.id,prepared:!!readyEntry,ms:Math.round((performance.now()-diagStart)*10)/10});if(DIAG.transitions.length>64)DIAG.transitions.shift()})};
 if(!readyEntry&&sc.cfg.cacheArtwork!==false&&hasPreparedArtwork(sceneMapKey(sc))){
  cancelScenePreparation();
  warmArtworkRead(sc).then(cached=>{
   if(seq!==goSeq)return;
   loadRoom(id,cached);Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged();onReady?.();finishDiag();
  });
  return;
 }
 loadRoom(id);Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged();onReady?.();finishDiag()}
function frameRoom(r){
 if(!r)return;
 const rects=shapeOf(r);
 if(!rects?.length){fitMap();return}
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const[x,y,w,h]of rects){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+w);y1=Math.max(y1,y+h)}
 const rw=Math.max(120,x1-x0),rh=Math.max(120,y1-y0),pad=1.22;
 view.z=Math.max(1,Math.min(4,Math.min(FW/(rw*pad),FH/(rh*pad))));
 view.cx=(x0+x1)/2;view.cy=(y0+y1)/2;
 viewChanged();
}
function resetRoom(){quiet(room);ALL.rooms[room.id]=S=room.state();ALL.seen[room.id]=!!room.revealed;ALL.log=ALL.log.filter(l=>l.room!==room.id);room.reset?.();save()}
const resetFloor=()=>{for(const r of scene.rooms)inRoom(r,resetRoom);spellReset(scene.id);save()};
function resetAll(){ALL.dmMap=dmMapMode=false;dmCloseContextMenu(document,false);showMapMode();quiet();spellReset();BDB_UNDO.clear();for(const r of CFG.rooms){ALL.rooms[r.id]=r.state();ALL.seen[r.id]=!!r.revealed}ALL.log=[];ALL.night=SCENES.some(s=>s.cfg.sky?.start==='night');ALL.weather=startWeather();for(const k in LIGHT)delete LIGHT[k];torch=SCENES[0].cfg.light??1;ALL.grid=gridOn=true;Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged();resize(true);for(const r of scene.rooms)inRoom(r,()=>r.reset?.());const r0=scene===SCENES[0]?scene.rooms[0]:room;setRoom(r0);ALL.room=r0.id;save();queueMicrotask(()=>{if(scene.rooms.includes(r0))focusRoom(r0)});/* after a DM button, which runs as its own room */if(scene!==SCENES[0])goTo(SCENES[0].id)}

/* ---- frame ----------------------------------------------------------------- */
/* Canonical seven-layer logical scene architecture. Immutable static layers may be composited
   at build time, while independently addressable objects keep their own prepared sprites & state. */
const SCENE_LAYERS=Object.freeze(['terrain','architecture','furniture','interactive','overhead','spells','lighting','fog']);
function layerItems(r,kind){
 const list=r.layers?.[kind];
 return typeof list==='function'?list():(list||[]);
}
function drawSceneLayer(rs,kind){
 for(const r of rs)inRoom(r,()=>{
  for(const item of layerItems(r,kind)){
   if(item.present===false||(typeof item.present==='function'&&!item.present()))continue;
   const x=typeof item.x==='function'?item.x():item.x,y=typeof item.y==='function'?item.y():item.y;
   const s=sceneSprite(r,item.sprite||('layer:'+kind+':'+item.id))||(item.fallback?sceneSprite(r,item.fallback):null);if(!s)continue;
   const opt={rot:typeof item.rot==='function'?item.rot():item.rot||0,glow:typeof item.glow==='function'?item.glow():item.glow||0,clip:item.clip,scale:item.scale};
   if(item.w&&item.h)draw(s,x-item.w/2,y-item.h/2,item.w,item.h,opt);
   else put(s,x,y,opt);
  }
 });
}
let last=0,frameId=0,frameWindow=null,animated=false,sampledFloor=false,environmentalSample=null;
let dirtyFrame=false,lastPaint=-Infinity,ambientFx=false,fxPainted=false,FRAMEGLOW=1,GRIDKEY='';
/* what the canvas shows: the whole floor, or on a tiled floor the part in the window (see engine/tiles.js) */
function camera(){
 if(!TILES.on){CAM=[0,0,2/FW,2/FH];VIEWR=[0,0,FW,FH];LIGHTCULL=null;return}
 const w=innerWidth,h=innerHeight,x0=view.cx-w/2/scale,y0=view.cy-h/2/scale;   // the window, in CSS pixels; the canvases behind it may hold fewer
 CAM=[x0,y0,2*scale/w,2*scale/h];VIEWR=[x0,y0,x0+w/scale,y0+h/scale];LIGHTCULL=VIEWR;
}
function playerRoomInView(r,margin){
 if(fogOn()&&!revealed(r))return false;
 const dx=innerWidth/2/scale+margin,dy=innerHeight/2/scale+margin;
 return shapeOf(r).some(([x,y,w,h])=>x<=view.cx+dx&&x+w>=view.cx-dx&&y<=view.cy+dy&&y+h>=view.cy-dy);
}
const atmospheric=r=>!!r.atmosphere&&playerRoomInView(r,160);
function requestFrame(dirty=true){
 dirtyFrame||=dirty;
 if(!ready||frameId)return;
 const target=!document.hidden?window:OV&&ovOn()&&OVT<0&&DM&&!DM.closed&&!DM.document.hidden?DM:null;
 if(!target)return;
 frameWindow=target;frameId=target.requestAnimationFrame(()=>{
  frameId=0;frameWindow=null;
  const ms=performance.now(),full=animated||skyTransitioning()||rings.some(q=>!q.ambient)||parts.some(p=>!p.ambient)||
   scene.rooms.some(r=>r.animating&&inRoom(r,()=>r.animating()));
  if(DIAG){if(DIAG.lastMs>0){const gap=ms-DIAG.lastMs;DIAG.gaps.push(gap);if(DIAG.gaps.length>600)DIAG.gaps.shift()}DIAG.lastMs=ms}
  if(dirtyFrame||full||ms-lastPaint>=1000/30-1){dirtyFrame=false;lastPaint=ms;frame(ms,true)}
  const ambient=weatherMoving()||parts.length||rings.length||scene.rooms.some(atmospheric)||
   (environmentalSample?.steady.some(steady=>!steady)&&(!fogOn()||scene.rooms.some(r=>playerRoomInView(r,80))))||
   (sampledFloor&&!environmentalSample);   // bake the settled lights once a mechanism stops
  if((full||ambient||dirtyFrame)&&!document.hidden)requestFrame(false);
 });
}
function renderingVisibilityChanged(){
 if(frameId){frameWindow.cancelAnimationFrame(frameId);frameId=0;frameWindow=null}
 if(document.hidden)cancelTilePaint();
 else if(SPELL_EFFECTS.size)spellExpire();
 wakeScenePreparation();
 requestFrame();
}
document.addEventListener('visibilitychange',renderingVisibilityChanged);
function frame(ms,clipToPlayer=false){
 const t=ms/1000,dt=Math.max(0,Math.min(.05,t-last));last=now=t;const rs=scene.rooms,c=scene.cfg,each=f=>{for(const r of rs)inRoom(r,()=>f(r))};
 camera();TILES.frame++;const camKey=TILES.on?CAM.join():'';
 // a baked floor's lights() and a changing assembly follow a moving mechanism live, then join the bake, unpulsed, once it settles
 const cue=sampledFloor&&clipToPlayer&&rs.some(r=>r.lights&&inRoom(r,()=>r.animating())||r.assemblies?.some(a=>inRoom(r,()=>a.animating())));
 each(r=>{if(!r.animating||r.animating())r.update?.(t,dt);if(!sampledFloor||!clipToPlayer){r.environmentLights?.(t);r.lights?.(t)}});
 if(!sampledFloor||!clipToPlayer)spellLights();
 sightFrame();skyFrame(dt);
 let lit=environmentalSample;
 if(sampledFloor&&clipToPlayer){
  if(cue||!lit||lit.geometry!==SIGHT.ver||lit.torch!==torch||lit.view!==camKey){
   each(r=>r.environmentLights?.(t));steadyLights=true;try{each(r=>r.lights?.(t))}finally{steadyLights=false}
   spellLights();
   lit={geometry:SIGHT.ver,torch,view:camKey,positions:LPa.slice(),colours:LCa.slice(),radii:LRa.slice(),steady:steadySlots.slice()};
   environmentalSample=cue?null:lit;
  }else{
   const {positions,colours,radii}=lit;
   LPa=positions.slice();LCa=colours.slice();LRa=radii.slice();
  }
 }
 if(fogOn())fogMask();
 gl.viewport(0,0,gl.canvas.width,gl.canvas.height);if(TILES.on)gl.clear(gl.COLOR_BUFFER_BIT);
 const flash=Math.max(...rs.map(r=>ANIMS[r.id]?.flash||0));
 const ambient=.78+.22*torch+flash*1.2,colour=typeof c.ambient==='function'?inRoom(room,()=>c.ambient(t)):c.ambient||[.43,.4,.52];
 const glow=FRAMEGLOW=(c.mapGlow??1.1)*Math.max(.25,torch);
 let sample=sampledFloor&&clipToPlayer&&lit.colours.length?lit:null;
 // Pulse and occlusion use the same selected light slots when spells add emitters on a crowded floor.
 if(sample&&LRa.length>NL){
  steadySlots=sample.steady;trimLights();
  sample={colours:LCa,steady:steadySlots};
 }
 const key=floorLightKey(ambient,colour,glow)+(TILES.on?'|'+camKey+'|'+TILES.ver:'');
 const pulse=sample ? .5+.3*Math.sin(t*9)+.15*Math.sin(t*18.3)+.05*Math.sin(t*4.1) : null;
 const activeColours=sample?pulseColours(sample,.87+.26*pulse):null;
 if(activeColours)LCa=activeColours;
 beginLit(ambient,colour,lightOcclusionOn());
 const clipped=clipToPlayer&&!overviewNeedsFrame(t)&&clipPlayerPass();
 const bake=sample&&flash===0&&!cue?{sample,pulse,activeColours}:null;
 const paintMap=TILES.on?()=>drawTiles(glow):()=>draw(IMG._map,0,0,FW,FH,{glow,ground:true});
 if(sample&&!bake)paintMap();
 else drawFloor(TILES.on?TILES:IMG._map,glow,bake?key+'|'+sample.steady:key,clipped,bake,paintMap,[VIEWR[0],VIEWR[1],VIEWR[2]-VIEWR[0],VIEWR[3]-VIEWR[1]]);
 SCENE_ART.drawSeq++;drawSceneLayer(rs,'architecture');
 drawSceneLayer(rs,'furniture');
 each(r=>r.draw?.(t,dt));
 drawSceneLayer(rs,'overhead');
 each(r=>r.drawOverhead?.(t,dt));
 drawSpells();
 drawWeather(t);
 if(clipped)gl.disable(gl.SCISSOR_TEST);
 const paintFx=parts.length||rings.length||rs.some(r=>r.fx||atmospheric(r));
 if(paintFx||fxPainted){
  const k=fx.canvas.width/(VIEWR[2]-VIEWR[0]);fx.setTransform(k,0,0,k,-VIEWR[0]*k,-VIEWR[1]*k);fx.globalAlpha=1;fx.globalCompositeOperation='source-over';fx.clearRect(VIEWR[0],VIEWR[1],VIEWR[2]-VIEWR[0],VIEWR[3]-VIEWR[1]);fx.globalCompositeOperation='lighter';
  each(r=>r.fx?.(t,dt));
  ambientFx=true;try{each(r=>{if(atmospheric(r))r.atmosphere(t,dt)})}finally{ambientFx=false}
  drawParts(dt);fxPainted=!!paintFx;
 }
 if(TILES.on&&GRIDKEY!==camKey+gridOn){GRIDKEY=camKey+gridOn;drawGrid()}
 drawFog();drawOverview(t);
}

function clipPlayerPass(){
 const dx=innerWidth/2/scale,dy=innerHeight/2/scale;
 let left=view.cx-dx,top=view.cy-dy,right=view.cx+dx,bottom=view.cy+dy;
 if(fogOn()){
  const [x0,y0,x1,y1]=SIGHT.fogBounds;
  left=Math.max(left,x0);top=Math.max(top,y0);right=Math.min(right,x1);bottom=Math.min(bottom,y1);
 }
 const w=gl.canvas.width,h=gl.canvas.height,[vx,vy,vx1,vy1]=VIEWR,kx=w/(vx1-vx),ky=h/(vy1-vy);
 const x0=Math.max(0,Math.floor((left-vx)*kx)-2),x1=Math.min(w,Math.ceil((right-vx)*kx)+2);
 const y0=Math.max(0,Math.floor((top-vy)*ky)-2),y1=Math.min(h,Math.ceil((bottom-vy)*ky)+2);
 if(x0===0&&y0===0&&x1===w&&y1===h)return false;
 gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,h-y1,Math.max(0,x1-x0),Math.max(0,y1-y0));
 return true;
}

/* ---- presentation: fit, zoom, pan, physical scale ------------------------------
   view.z multiplies the fitted size (1 = whole map on screen). view.cx/cy = map point at the screen centre.
   One 5-ft square is 60 units in every dungeon. A whole floor is one canvas the size of the floor, moved and scaled
   by the page; a tiled floor's canvases are the size of the window and draw the part of the floor in view. */
let scale=1,fit=1;const view={z:1,cx:W/2,cy:H/2};
const zoomMax=()=>4*Math.max(1,FW/W,FH/H);   // as close as on a standard floor
function resize(force){
 fit=Math.min(innerWidth/FW,innerHeight/FH);view.z=clamp(view.z,1,zoomMax());scale=fit*view.z;
 const half=(n,size)=>n*scale<=size?n/2:null,keep=(v,n,size)=>half(n,size)??clamp(v,size/2/scale,n-size/2/scale);
 view.cx=keep(view.cx,FW,innerWidth);view.cy=keep(view.cy,FH,innerHeight);
 const st=$('stage').style,tiled=TILES.on,[w,h]=tiled?backingSize():[FW,FH];   // canvases never hold more pixels than 1920 x 1080
 st.transform=tiled?'none':`translate(${innerWidth/2-view.cx*scale}px,${innerHeight/2-view.cy*scale}px) scale(${scale})`;st.width=(tiled?innerWidth:FW)+'px';st.height=(tiled?innerHeight:FH)+'px';document.documentElement.style.setProperty('--fit',Math.min(innerWidth/W,innerHeight/H));
 const n=$('gl').width!==w||$('gl').height!==h;if(n){for(const id of['gl','fx','grid']){$(id).width=w;$(id).height=h}const f=$('fog');f.width=tiled?w:FW/2;f.height=tiled?h:FH/2;SIGHT.drawn=null;if(tiled)tileBudget()}
 GRIDKEY='';if(room&&!tiled&&(n||force===true))drawGrid();if(n||force===true)requestFrame()}
const viewChanged=()=>{if(dmCtx?.doc===document)dmCloseContextMenu(document,false);resize();ALL.view={z:view.z,cx:view.cx,cy:view.cy};storeSoon();drawDM();requestFrame()};
/* zoom by factor f around a point of the window (default: its centre) */
function zoomAt(f,px=innerWidth/2,py=innerHeight/2){const x=view.cx+(px-innerWidth/2)/scale,y=view.cy+(py-innerHeight/2)/scale;view.z=clamp(view.z*f,1,zoomMax());const s=fit*view.z;view.cx=x-(px-innerWidth/2)/s;view.cy=y-(py-innerHeight/2)/s;viewChanged()}
const pan=(dx,dy)=>{view.cx+=dx/scale;view.cy+=dy/scale;viewChanged()};          // in window pixels
function fitMap(){Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged()}
function drawGrid(){const c=$('grid').getContext('2d'),[vx,vy,vx1,vy1]=TILES.on?VIEWR:[0,0,FW,FH],k=c.canvas.width/(vx1-vx);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.setTransform(k,0,0,k,-vx*k,-vy*k);
 /* a floor's grid: its own, or else each room's grid, or else each room's area */
 const grids=scene.solo?[room.grid||{}]:scene.cfg.grid?[scene.cfg.grid]:scene.rooms.map(r=>r.grid||(r.area?{area:()=>box(...r.area)}:{}));
 if(gridOn)for(const g of grids){const s=g.size||60,ox=(g.x||0)%s,oy=(g.y||0)%s;for(const path of[].concat(g.area?g.area():box(0,0,FW,FH))){c.save();c.clip(path);c.beginPath();const y0=Math.max(0,vy),y1=Math.min(FH,vy1),x0=Math.max(0,vx),x1=Math.min(FW,vx1);for(let x=ox+Math.max(0,Math.floor((vx-ox)/s))*s;x<=x1;x+=s){c.moveTo(x,y0);c.lineTo(x,y1)}for(let y=oy+Math.max(0,Math.floor((vy-oy)/s))*s;y<=y1;y+=s){c.moveTo(x0,y);c.lineTo(x1,y)}c.strokeStyle=g.color||'#0000007a';c.lineWidth=1.6;c.stroke();c.restore()}}
 if(!scene.solo){c.save();scene.cfg.labels?.(c);c.restore()}for(const r of scene.rooms)inRoom(r,()=>{c.save();r.labels?.(c);c.restore()})}
/* engraved map lettering, for room.labels(c) */
function mapLabel(c,s,x,y,o={}){c.font=`bold ${o.size||25}px "Palatino Linotype",Georgia,serif`;c.textAlign='center';c.lineWidth=7;c.lineJoin='miter';c.strokeStyle='#09060cd9';c.fillStyle=o.color||'#d9bd88';c.letterSpacing=(o.spacing??7)+'px';c.strokeText(s,x,y);c.fillText(s,x,y)}
function setGrid(v){ALL.grid=gridOn=v;resize(true);save()}
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
function begin(){if(started||!ready)return;started=true;$('title').classList.add('off');room.begin?.()}

/* ---- input ---------------------------------------------------------------------
   room.hits() returns objects, later ones on top:
     {id, x, y, r}  or  {id, x, y, w, h}   (x,y = centre)
     click(x,y)   drag:{start(), move(dx,dy,x,y), end(dx,dy,x,y), cancel()}   cursor
   With both click and drag, a movement under 14 units counts as a click. */
const pt=e=>{if(TILES.on)return[view.cx+(e.clientX-innerWidth/2)/scale,view.cy+(e.clientY-innerHeight/2)/scale];const b=$('hit').getBoundingClientRect();return[(e.clientX-b.left)/b.width*FW,(e.clientY-b.top)/b.height*FH]};
/* every room of the floor, later rooms on top. Each object remembers its room, and its code runs as that room. */
const hitVisible=o=>(!fogOn()||revealed(o.room))&&visibleAt(o.x,o.y,o.room)&&!spellObscuresPoint(o.x,o.y);
const allHits=()=>scene.rooms.flatMap(r=>inRoom(r,()=>(r.hits?.()||[]).filter(Boolean).map(o=>(o.room=r,o)).filter(hitVisible)));
function find(x,y){
 const hits=allHits();
 for(let i=hits.length-1;i>=0;i--){
  const o=hits[i];
  const inside=o.r?Math.hypot(x-o.x,y-o.y)<=o.r:Math.abs(x-o.x)<=o.w/2&&Math.abs(y-o.y)<=o.h/2;
  if(inside&&visibleAt(x,y,o.room)&&!spellObscuresPoint(x,y))return o;
 }
 return null;
}
const runHit=(o,f,...a)=>{if(f){requestFrame();return inRoom(o.room,()=>f.apply(o.drag&&f!==o.click?o.drag:o,a))}};
const hit=$('hit'),cur=o=>hit.style.cursor=!o?'default':o.cursor||(o.drag?'grab':o.click?'pointer':'default');
/* right or middle button drags the view; the left button stays with the dungeon */
/* The DM's object menu opens when a still right button is released, never on the contextmenu event of that press: Firefox on Linux
   and macOS sends contextmenu on the press, before a drag can be told from a click; Windows sends it after the release.
   These two buttons use mouse events: while the browser believes another button is held, a press gives no pointerdown at all. */
let panning=null,rightPress=false;
hit.onmousedown=e=>{
 if(e.button!==1&&e.button!==2)return;
 if(e.button===1)e.preventDefault();   // no autoscroll
 dmCloseContextMenu(document,false);rightPress=e.button===2;if(!ready||dragging)return;
 panning={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,moved:false,button:e.button};if(e.button===1)hit.style.cursor='move';
};
addEventListener('mousemove',e=>{
 const p=panning;if(!p)return;
 if(!p.moved&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)>7){p.moved=true;hit.style.cursor='move'}
 if(p.moved){pan(p.x-e.clientX,p.y-e.clientY);p.x=e.clientX;p.y=e.clientY}
});
addEventListener('mouseup',e=>{
 if(e.button===0&&dragging)release(e);   // a release gives no pointerup either while another button seems held
 const p=panning;if(!p||e.button!==p.button)return;
 panning=null;cur(null);if(p.button===2&&!p.moved)mapMenu(e);
});
function mapMenu(e){
 if(!ready)return;if(!dmMapMode){hintMapMode();return}
 const[x,y]=pt(e);dmOpenWorldContextMenu(document,x,y,e.clientX,e.clientY);
}
hit.onpointerdown=e=>{if(dmCtx?.doc===document)dmCloseContextMenu(document,false);if(!ready||dragging||e.button)return;rightPress=false;const[x,y]=pt(e),o=find(x,y);if(!o)return;if(o.room!==room&&!scene.solo){setRoom(o.room);ALL.room=o.room.id;drawDM()}dragging={id:o.id,o,x,y,moved:false,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);if(o.drag)hit.style.cursor='grabbing'};
hit.onpointermove=e=>{if(panning||!ready)return;const[x,y]=pt(e),d=dragging;if(!d){const o=find(x,y);if(HOVER?.id!==o?.id||HOVER?.room!==o?.room.id){environmentalSample=null;requestFrame()}HOVER=o?{room:o.room.id,id:o.id}:null;hoverId=HOVER&&HOVER.room===room.id?HOVER.id:null;cur(o);return}if(e.pointerId!==d.ptr)return;if(!hitVisible(d.o)){hit.onpointercancel();cur(null);return}const dx=x-d.x,dy=y-d.y;if(!d.moved&&Math.hypot(dx,dy)>14){d.moved=true;runHit(d.o,d.o.drag?.start)}if(d.moved)runHit(d.o,d.o.drag?.move,dx,dy,x,y)};
hit.onpointerup=e=>{if(dragging&&e.pointerId===dragging.ptr)release(e)};
function release(e){const d=dragging;dragging=null;const[x,y]=pt(e),o=find(x,y);if(d.moved&&d.o.drag){const end=hitVisible(d.o)&&visibleAt(x,y,d.o.room);runHit(d.o,end?d.o.drag.end:d.o.drag.cancel,x-d.x,y-d.y,x,y)}else if(o?.id===d.id&&o.room===d.o.room)runHit(d.o,d.o.click,x,y);cur(find(x,y))};
hit.oncontextmenu=e=>{e.preventDefault();if(rightPress)rightPress=false;else mapMenu(e)};   // without a right press: a long touch
document.addEventListener('pointerdown',e=>{if(dmCtx?.doc===document&&!e.target.closest?.('#dm-ctx-menu'))dmCloseContextMenu(document,false)});
addEventListener('wheel',e=>{if(!started)return;if(dmCtx?.doc===document)dmCloseContextMenu(document,false);e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
hit.onpointercancel=()=>{const d=dragging;dragging=null;if(d?.moved)runHit(d.o,d.o.drag?.cancel)};
$('clue').onclick=hideClue;$('bFull').onclick=full;$('bGrid').onclick=()=>setGrid(!gridOn);$('bFit').onclick=fitMap;$('bDM').onclick=openDM;$('bMap').onclick=()=>setMapMode(!dmMapMode);
let idle;addEventListener('pointermove',()=>{for(const t of['tools','dmtool'])$(t).classList.add('on');clearTimeout(idle);idle=setTimeout(()=>{for(const t of['tools','dmtool'])$(t).classList.remove('on')},2200)});
document.addEventListener('keydown',e=>{if(dmCtx?.doc===document){const menu=document.getElementById('dm-ctx-menu');if(menu&&!menu.hidden){const items=[...menu.querySelectorAll('.bdb-ctx-item:not(:disabled)')],i=items.indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();dmCloseContextMenu(document,false);return}if(e.key==='ArrowDown'){e.preventDefault();items[(i+1+items.length)%items.length]?.focus();return}if(e.key==='ArrowUp'){e.preventDefault();items[(i-1+items.length)%items.length]?.focus();return}if(e.key==='Home'){e.preventDefault();items[0]?.focus();return}if(e.key==='End'){e.preventDefault();items[items.length-1]?.focus();return}if(e.key==='Enter'||e.key===' '){if(i>=0){e.preventDefault();items[i].click()}return}}}});
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='d'&&e.shiftKey)openDM();else if(k==='i'&&e.shiftKey&&DIAG){const r=BDB_DIAG.report();console.log('BDB_DIAG',JSON.stringify(r,null,2));say('Diagnostics logged to console')}else if(k==='f')full();else if(k==='g'&&ready)setGrid(!gridOn);else if(k==='escape')hideClue();else if(k==='0')fitMap();else if(k==='+'||k==='=')zoomAt(1.25);else if(k==='-')zoomAt(.8);else if(k.startsWith('arrow')&&started){const s=innerWidth*.15,d={arrowleft:[-s,0],arrowright:[s,0],arrowup:[0,-s],arrowdown:[0,s]}[k];pan(...d)}else if(k==='enter'||k===' ')begin()});
addEventListener('resize',()=>{if(dmCtx?.doc===document)dmCloseContextMenu(document,false);resize();requestFrame()});

/* ---- DM window --------------------------------------------------------------------
   Operational tabbed Beholden DM presentation layer:
   Map | Environment | Adventure | Interactions | Spells (reserved) | Session.
   Unified searchable Location selector (grouped by floor + Entire Floor) sets shared
   room context across all tabs and frames the room on the player map without changing fog.
   Structured room authoring: dmObjects, dmStatus, dmNotes, dmHandouts, dmEnvironment,
   dmSpells, dmDiagnostics. */
let DM=null,DMROOM=null,CONFIRM=false,dmMapMode=false,dmRowsKey='',dmRows,dmFogQuery='',dmLocQuery='',dmLocOpen=false,dmLocRoom=null,dmIntQuery='',dmIntModOnly=false,dmInspect=null,dmActiveTab='map',dmPrefs={},dmTabScroll={},dmObjIndex=new Map(),dmCtx=null;
const DM_LAYER_CATS=[
 {id:'interactive',label:'Interactive & Doors',defaultOpen:true},
 {id:'spells',label:'Spell Effects',defaultOpen:true},
 {id:'architecture',label:'Architecture & Openings',defaultOpen:false},
 {id:'furniture',label:'Furniture & Props',defaultOpen:false},
 {id:'terrain',label:'Terrain & Vegetation',defaultOpen:false},
 {id:'overhead',label:'Overhead & Roofs',defaultOpen:false},
 {id:'lighting',label:'Lighting & Effects',defaultOpen:false}
];
const DM_LAYER_LABEL=Object.fromEntries(DM_LAYER_CATS.map(c=>[c.id,c.label]));
function dmLayerOf(item){
 if(item?.layer&&DM_LAYER_LABEL[item.layer])return item.layer;
 const k=((item?.kind||'')+' '+(item?.name||'')+' '+(item?.id||'')).toLowerCase();
 if(/\b(roof|canopy|chandelier|overhead|ceiling)\b/.test(k))return 'overhead';
 if(/\b(spell|ward|aura|zone)\b/.test(k))return 'spells';
 if(/\b(torch|brazier|candle|lantern|lamp|light)\b/.test(k))return 'lighting';
 if(/\b(grass|bush|tree|shrub|vine|terrain|water|fountain|vegetation|hawthorn)\b/.test(k))return 'terrain';
 if(/\b(window|wall|arch|pillar|column|masonry|partition)\b/.test(k)&&!/secret/.test(k))return 'architecture';
 if(/\b(table|chair|bench|stool|bed|desk|shelf|bookcase|chest|strongbox|crate|barrel|keg|cask|anvil|rug|carpet|painting|tapestry|banner|notice|rack|cauldron)\b/.test(k))return 'furniture';
 return 'interactive';
}
function dmIsModified(item){
 if(!item)return false;
 if(item.modified!=null)return !!item.modified;
 if(Array.isArray(item.effects)&&item.effects.length)return true;
 if(item.tone==='danger'||item.tone==='warn')return true;
 const st=String(item.status||'').trim().toLowerCase();
 return !!st&&st!=='intact'&&st!=='closed'&&st!=='undiscovered';
}
function dmResolveRoomFor(declRoom,item){
 if(item?.roomId){const found=scene?.rooms?.find(x=>x.id===item.roomId);if(found)return found}
 if(typeof item?.x==='number'&&typeof item?.y==='number'&&scene?.rooms?.length>1){
  const hit=scene.rooms.find(x=>inRects(shapeOf(x),item.x,item.y));
  if(hit)return hit;
 }
 return declRoom;
}
const DM_ACTIONS={
 providers:[],
 register(fn){
  if(typeof fn!=='function')return()=>{};
  this.providers.push(fn);
  return()=>{const i=this.providers.indexOf(fn);if(i>=0)this.providers.splice(i,1)};
 },
 resolve(target){
  const out=[];
  for(const fn of this.providers){
   try{
    const list=fn(target);
    if(Array.isArray(list))for(const it of list)if(it&&it.label)out.push(it);
   }catch(err){console.warn('DM_ACTIONS provider error:',err)}
  }
  return out;
 }
};
const btn=(c,t,on=false,k='')=>'<button type="button" data-c="'+(DMROOM?DMROOM+'>':'')+c+'" class="bdb-button bdb-ghost '+(on?'on ':'')+k+'">'+t+'</button>';
const dmEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dmPrefsKey=()=>'bdb-dm:ui:'+CFG.id;
const dmWhere=f=>(f.name||CFG.title)+(f.where===undefined?(f.level<0?' (underground)':''):(f.where?' ('+f.where+')':''));
const dmIcon=(d,s=14)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const dmIcons={
 map:dmIcon('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>'),
 environment:dmIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>'),
 adventure:dmIcon('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
 interactions:dmIcon('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
 spells:dmIcon('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>'),
 session:dmIcon('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>'),
 loc:dmIcon('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',13),
 night:dmIcon('<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',13),
 light:dmIcon('<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M5.6 5.6l1.4 1.4m10 10 1.4 1.4M3 12h2m14 0h2M5.6 18.4l1.4-1.4m10-10 1.4-1.4"/>',13)
};
const dmTabs=[
 ['map','Map'],
 ['environment','Environment'],
 ['adventure','Adventure'],
 ['interactions','Interactions'],
 ['spells','Spells'],
 ['session','Session']
];
const dmSubHtml=(id,title,body,open,meta='')=>'<details class="bdb-sub" id="section-'+id+'"'+(open?' open':'')+'><summary><span>'+title+'</span>'+(meta?'<span class="bdb-sub-meta" id="'+id+'-meta">'+meta+'</span>':'')+'<span class="bdb-caret" aria-hidden="true"></span></summary><div class="bdb-sub-body" id="'+id+'">'+body+'</div></details>';
function dmSavePrefs(){try{localStorage.setItem(dmPrefsKey(),JSON.stringify(dmPrefs))}catch{}}
function dmSelectTab(d,id){
 const main=d.querySelector('main');
 if(main&&dmActiveTab)dmTabScroll[dmActiveTab]=main.scrollTop;
 const panel=d.getElementById('panel-'+id);
 const tabBtn=d.querySelector('.bdb-tabs [data-tab="'+id+'"]');
 if(!panel||!tabBtn||tabBtn.hidden)id='map';
 dmActiveTab=id;dmPrefs.tab=id;dmSavePrefs();
 for(const [tid] of dmTabs){
  const b=d.querySelector('.bdb-tabs [data-tab="'+tid+'"]'),p=d.getElementById('panel-'+tid);
  if(b)b.setAttribute('aria-selected',tid===id?'true':'false');
  if(p)p.hidden=tid!==id;
 }
 if(main)main.scrollTop=dmTabScroll[id]||0;
 if(id==='map'&&OV){OVT=-1;requestFrame()}
}
function dmApplyFogFilter(d){
 const fq=dmFogQuery.trim().toLowerCase();
 for(const row of d.querySelectorAll('#room-visibility [data-room-label]'))row.hidden=!!fq&&!row.dataset.roomLabel.includes(fq);
}
function dmApplyLocFilter(d){
 const q=dmLocQuery.trim().toLowerCase();
 for(const grp of d.querySelectorAll('#dm-loc-list .bdb-loc-group')){
  let any=false;
  for(const it of grp.querySelectorAll('.bdb-loc-item')){
   const match=!q||it.dataset.locSearch.includes(q);
   it.hidden=!match;if(match)any=true;
  }
  grp.hidden=!any;
 }
}
function dmSetLocOpen(d,open){
 dmLocOpen=open;
 const menu=d.getElementById('dm-loc-menu'),trig=d.getElementById('dm-loc-trigger');
 if(menu)menu.hidden=!open;
 if(trig)trig.setAttribute('aria-expanded',open?'true':'false');
 if(open){
  dmLocQuery='';
  const inp=d.getElementById('dm-loc-search');
  if(inp){inp.value='';dmApplyLocFilter(d);inp.focus()}
 }
}
/* DM map mode: right-click on the player map opens the DM's object menu. Saved with the session, like the grid.
   The player window always shows when it is on, since the menu names hidden things on the players' screen. */
function setMapMode(on){
 ALL.dmMap=dmMapMode=!!on;if(!on)dmCloseContextMenu(document,false);showMapMode();save();drawDM();
}
function showMapMode(){
 const b=$('bMap');b.textContent=dmMapMode?'DM map: On':'DM map: Off';b.setAttribute('aria-pressed',String(dmMapMode));b.classList.remove('hint');b.classList.toggle('active',dmMapMode);$('dmtool').classList.toggle('pinned',dmMapMode);
}
let hintT;function hintMapMode(){
 const b=$('bMap'),bar=$('dmtool');b.classList.add('hint');bar.classList.add('pinned');clearTimeout(hintT);
 hintT=setTimeout(()=>{b.classList.remove('hint');bar.classList.toggle('pinned',dmMapMode)},2600);
}
function dmEnsureMenuHost(d){
 let menu=d.getElementById('dm-ctx-menu');
 if(menu)return menu;
 if(d===document){
  if(!d.getElementById('bdb-map-ctx-css')){
   const st=d.createElement('style');st.id='bdb-map-ctx-css';
   st.textContent=
    '#dm-ctx-menu.bdb-ctx{position:fixed;z-index:20;min-width:190px;max-width:280px;padding:4px;border-radius:8px;background:#141a24;border:1px solid #2b3545;box-shadow:0 12px 32px rgba(0,0,0,.62);font:13px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;color:#e6eaf2}'+
    '#dm-ctx-menu .bdb-ctx-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px 6px;border-bottom:1px solid #232c3a;margin-bottom:4px}'+
    '#dm-ctx-menu .bdb-ctx-title{font-weight:600;color:#f3f6fb;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
    '#dm-ctx-menu .bdb-obj-status{font-size:11px;padding:1px 6px;border-radius:999px;background:#1e2736;color:#b8c3d6;border:1px solid #2e3b50;white-space:nowrap}'+
    '#dm-ctx-menu .bdb-ctx-group{padding:4px 8px 2px;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8090a8}'+
    '#dm-ctx-menu .bdb-ctx-sep{height:1px;background:#232c3a;margin:4px 2px}'+
    '#dm-ctx-menu .bdb-ctx-item{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;padding:6px 8px;border:0;border-radius:5px;background:transparent;color:#dde3ee;font:inherit;cursor:pointer}'+
    '#dm-ctx-menu .bdb-ctx-item:hover:not(:disabled),#dm-ctx-menu .bdb-ctx-item:focus-visible:not(:disabled){background:#223047;color:#fff;outline:none}'+
    '#dm-ctx-menu .bdb-ctx-item.active{color:#f3cb6c}'+
    '#dm-ctx-menu .bdb-ctx-item.danger{color:#f28b82}'+
    '#dm-ctx-menu .bdb-ctx-item.danger:hover:not(:disabled),#dm-ctx-menu .bdb-ctx-item.danger:focus-visible:not(:disabled){background:#3a1d22;color:#ffb4ad}'+
    '#dm-ctx-menu .bdb-ctx-item:disabled{opacity:.48;cursor:default}'+
    '#dm-ctx-menu .bdb-ctx-check{color:#f3cb6c;font-weight:700}';
   d.head.appendChild(st);
  }
  menu=d.createElement('div');
  menu.id='dm-ctx-menu';menu.className='bdb-ctx';menu.setAttribute('role','menu');menu.hidden=true;
  menu.addEventListener('contextmenu',e=>e.preventDefault());   // on Windows it follows the release that opened this menu
  menu.addEventListener('click',e=>{
   const btn=e.target.closest('[data-ctx-idx]');
   if(btn&&dmCtx&&dmCtx.doc===d)dmRunMenuItem(d,dmCtx.items[+btn.dataset.ctxIdx],dmCtx.target);
  });
  d.body.appendChild(menu);
 }
 return menu;
}
function dmCloseContextMenu(d,restoreFocus=false){
 if(!dmCtx)return;
 if(d&&dmCtx.doc!==d)return;
 const targetDoc=d||dmCtx.doc;
 const menu=targetDoc?.getElementById?.('dm-ctx-menu'),opener=dmCtx.opener;
 if(menu){menu.hidden=true;menu.innerHTML=''}
 if(opener?.classList?.contains('bdb-kebab'))opener.setAttribute('aria-expanded','false');
 dmCtx=null;
 if(restoreFocus&&opener?.isConnected)opener.focus({preventScroll:true});
}
function dmRunMenuItem(d,item,target){
 dmCloseContextMenu(d,false);
 if(!item||item.disabled)return;
 if(typeof item.run==='function'){item.run(target);drawDM();return}
 if(item.hit){
  const r=scene.rooms.find(x=>x.id===item.room)||target?.room;
  if(r){
   const o=inRoom(r,()=>(r.hits?.()||[]).find(x=>x&&String(x.id)===String(item.hit)));
   if(o?.click&&hitVisible({...o,room:r}))runHit({...o,room:r},o.click,o.x,o.y);
  }
  drawDM();return;
 }
 if(item.cmd)command(item.cmd);
}
function dmOpenContextMenu(d,title,status,target,baseItems,x,y,opener=null){
 dmCloseContextMenu(dmCtx?.doc||d,false);
 if(dmLocOpen&&DM&&!DM.closed)dmSetLocOpen(DM.document,false);
 const extra=DM_ACTIONS.resolve(target);
 const seenLabels=new Set();
 const items=[...baseItems,...extra].filter(it=>{if(!it)return false;const k=(it.label||'').toLowerCase();if(k&&seenLabels.has(k))return false;if(k)seenLabels.add(k);return true});
 if(!items.length)return;
 const menu=dmEnsureMenuHost(d);if(!menu)return;
 dmCtx={doc:d,items,target,opener};
 if(opener?.classList?.contains('bdb-kebab'))opener.setAttribute('aria-expanded','true');
 let html='<div class="bdb-ctx-head"><span class="bdb-ctx-title">'+dmEscape(title)+'</span>'+(status?'<span class="bdb-obj-status">'+dmEscape(status)+'</span>':'')+'</div>';
 let lastGroup='';
 items.forEach((it,idx)=>{
  const grp=it.group||'';
  if(grp&&grp!==lastGroup){
   if(idx>0)html+='<div class="bdb-ctx-sep" role="separator"></div>';
   html+='<div class="bdb-ctx-group">'+dmEscape(grp)+'</div>';
   lastGroup=grp;
  }else if(it.separator&&idx>0)html+='<div class="bdb-ctx-sep" role="separator"></div>';
  const cls='bdb-ctx-item'+(it.active?' active':'')+(it.danger?' danger':'');
  html+='<button type="button" role="menuitem" class="'+cls+'" data-ctx-idx="'+idx+'"'+(it.cmd?' data-c="'+dmEscape(it.cmd)+'"':'')+(it.disabled?' disabled':'')+'><span>'+dmEscape(it.label)+'</span>'+(it.active?'<span class="bdb-ctx-check" aria-hidden="true">\u2713</span>':'')+'</button>';
 });
 menu.innerHTML=html;
 menu.hidden=false;
 const win=d.defaultView||window;
 const w=menu.offsetWidth,h=menu.offsetHeight,vw=win.innerWidth,vh=win.innerHeight;
 const left=Math.max(8,Math.min(x,vw-w-8)),top=Math.max(8,Math.min(y,vh-h-8));
 menu.style.left=left+'px';menu.style.top=top+'px';
 const first=menu.querySelector('.bdb-ctx-item:not(:disabled)');
 first?.focus({preventScroll:true});
}
function dmRefreshFloorObjIndex(){
 if(!scene)return;
 dmObjIndex.clear();
 for(const r of scene.rooms)inRoom(r,()=>{
  const list=typeof r.dmObjects==='function'?r.dmObjects():(Array.isArray(r.dmObjects)?r.dmObjects:[]);
  list.forEach((item,idx)=>{
   if(!item)return;
   const tr=dmResolveRoomFor(r,item);
   dmObjIndex.set(tr.id+':'+String(item.id||('obj'+idx)),{r:tr,item:{...item,cmdRoom:item.cmdRoom||r.id}});
  });
 });
}
function dmHitBoxScore(wx,wy,x,y,w,h,rot=0,r=null){
 if(typeof x!=='number'||typeof y!=='number')return null;
 if(typeof r==='number'&&r>0){
  const rad=Math.max(r,26),d=Math.hypot(wx-x,wy-y);
  return d<=rad?{area:Math.PI*rad*rad,dist:d}:null;
 }
 const hw=Math.max((w||0)/2,26),hh=Math.max((h||0)/2,26);
 const dx=wx-x,dy=wy-y,c=Math.cos(-(rot||0)),s=Math.sin(-(rot||0));
 const lx=dx*c-dy*s,ly=dx*s+dy*c;
 if(Math.abs(lx)<=hw&&Math.abs(ly)<=hh)return{area:4*hw*hh,dist:Math.hypot(dx,dy)};
 return null;
}
function dmFindObjectAt(wx,wy){
 dmRefreshFloorObjIndex();
 let best=null;
 const consider=(score,cand)=>{
  if(!score)return;
  if(!best||score.area<best.score.area-1||(Math.abs(score.area-best.score.area)<=1&&score.dist<best.score.dist))best={score,cand};
 };
 for(const [key,{r,item}] of dmObjIndex){
  if(!scene.rooms.includes(r))continue;
  const w=Array.isArray(item.size)?item.size[0]:item.w,h=Array.isArray(item.size)?item.size[1]:item.h;
  consider(dmHitBoxScore(wx,wy,item.x,item.y,w,h,item.rot||0,item.r),{kind:'dm',r,id:key.slice(r.id.length+1)});
 }
 for(const r of scene.rooms){
  const hits=inRoom(r,()=>(r.hits?.()||[]).filter(Boolean));
  for(const o of hits){
   consider(dmHitBoxScore(wx,wy,o.x,o.y,o.w,o.h,o.rot||0,o.r),{kind:'hit',r,o});
  }
 }
 return best?.cand||null;
}
function dmOpenWorldContextMenu(d,wx,wy,cx,cy){
 const found=dmFindObjectAt(wx,wy);
 if(found){
  if(found.kind==='dm'){dmOpenObjectMenu(d,found.r.id,found.id,cx,cy);return true}
  const key=found.r.id+':'+found.o.id;
  if(dmObjIndex.has(key)){dmOpenObjectMenu(d,found.r.id,String(found.o.id),cx,cy);return true}
  const item=dmHitToObject(found.r,found.o);
  const target={kind:'object',id:String(found.o.id),room:found.r,scene,object:item,state:ALL.rooms[found.r.id]};
  dmOpenContextMenu(d,item.name,item.status||'',target,dmObjectActions(found.r,item),cx,cy);
  return true;
 }
 if(typeof BDB_SPELLS==='object'){
  const sp=BDB_SPELLS.at(scene.id,wx,wy).at(-1);
  if(sp){
   dmOpenContextMenu(d,sp.label||sp.id,'Active',{kind:'spell',id:sp.id,room,scene,spell:sp},[],cx,cy);
   return true;
  }
 }
 const r=scene.rooms.find(x=>inRects(shapeOf(x),wx,wy));
 if(r){dmOpenRoomMenu(d,r,cx,cy);return true}
 return false;
}
function dmObjectActions(r,item){
 const cmdRoomId=item?.cmdRoom||r.id;
 const prefix=scene.rooms.length>1?cmdRoomId+'>':'';
 return (item.actions||[]).filter(Boolean).map(a=>({
  ...a,
  room:cmdRoomId,
  cmd:a.cmd?(a.cmd.includes('>')?a.cmd:prefix+a.cmd):undefined
 }));
}
function dmShowInspect(info){
 if(!info||!DM||DM.closed)return;
 dmInspect=info;
 const d=DM.document,host=d.getElementById('dm-inspect-card');
 if(!host)return;
 const p=info.physical;
 const rows=[];
 if(info.room)rows.push(['Room',info.room]);
 if(info.layer)rows.push(['Layer',DM_LAYER_LABEL[info.layer]||info.layer]);
 if(info.status)rows.push(['State',info.status]);
 if(info.protection)rows.push(['Protection',info.protection]);
 if(p){
  const comps=(p.components||[]).map(c=>`${Math.round(c.share*100)}% ${c.id}${c.part?' ('+c.part+')':''}`).join(', ');
  if(comps)rows.push(['Composition',comps]);
  const flam=['Inert','Scorches','Combustible','Highly flammable','Volatile'][p.flammability]??String(p.flammability);
  rows.push(['Flammability',flam]);
  rows.push(['Breakability',p.breakability||'—']);
  if(p.referenceAC!=null)rows.push(['Reference AC',String(p.referenceAC)]);
  if(p.damage?.immune?.length)rows.push(['Immune',p.damage.immune.join(', ')]);
 }else if(info.material)rows.push(['Material',info.material]);
 host.innerHTML=
  '<div class="bdb-inspect-head"><span class="bdb-inspect-title">'+dmEscape(info.name||'Inspect')+'</span>'+
  '<button type="button" class="bdb-kebab" id="dm-inspect-close" aria-label="Close inspect">\u00d7</button></div>'+
  (info.summary?'<p class="bdb-inspect-summary">'+dmEscape(info.summary)+'</p>':'')+
  (rows.length?'<dl class="bdb-inspect-dl">'+rows.map(([k,v])=>'<dt>'+dmEscape(k)+'</dt><dd>'+dmEscape(v)+'</dd>').join('')+'</dl>':'');
 host.hidden=false;
}
function dmCloseInspect(d){
 dmInspect=null;
 const host=(d||DM?.document)?.getElementById?.('dm-inspect-card');
 if(host){host.hidden=true;host.innerHTML=''}
}
function dmOpenObjectMenu(d,roomId,objId,x,y,opener=null){
 const rec=dmObjIndex.get(roomId+':'+objId)||[...dmObjIndex.values()].find(v=>String(v.item.id||v.item.envId)===String(objId));
 if(!rec)return;
 const{r,item}=rec;
 const actions=dmObjectActions(r,item);
 if(item.inspect||item.material){
  actions.push({label:'Inspect',group:'Details',run:()=>dmShowInspect(item.inspect||{name:item.name,room:r.name||r.id,layer:dmLayerOf(item),status:item.status,protection:item.protection,material:item.material})});
 }
 const target={kind:'object',id:String(item.id||objId),room:r,scene,object:item,state:ALL.rooms[item.cmdRoom||r.id]};
 const statusLabel=item.status&&!/^intact$/i.test(String(item.status).trim())?item.status:'';
 dmOpenContextMenu(d,item.name,statusLabel,target,actions,x,y,opener);
}
function dmOpenRoomMenu(d,r,x,y,opener=null){
 if(!r)return;
 const many=scene.rooms.length>1,seen=revealed(r);
 const items=[];
 if(fogOn())items.push({label:seen?'Conceal room':'Reveal room',cmd:(many?r.id+'>fog':'fog'),active:seen});
 items.push({label:'Focus & frame on map',run:()=>{dmLocRoom=r.id;goTo(r.id,()=>frameRoom(r))}});
 const rec=DM&&!DM.closed?dmRows?.byRoom?.get(r.id):null;   // these two open a tab of the DM window
 if(rec?.objects||rec?.puzzles)items.push({label:'Inspect interactions',run:()=>{dmLocRoom=r.id;if(DM&&!DM.closed)dmSelectTab(DM.document,'interactions');drawDM()}});
 if(rec?.notes||rec?.status||rec?.clues)items.push({label:'View adventure notes',run:()=>{dmLocRoom=r.id;if(DM&&!DM.closed)dmSelectTab(DM.document,'adventure');drawDM()}});
 items.push({label:'Reset room',cmd:many?r.id+'>reset':'reset',danger:true,separator:true});
 const target={kind:'room',id:r.id,room:r,scene,revealed:seen,state:ALL.rooms[r.id]};
 dmOpenContextMenu(d,r.name||r.id,fogOn()?(seen?'Revealed':'Concealed'):'',target,items,x,y,opener);
}
function dmRenderObjectRow(r,item,idx,showRoom=false){
 const objId=String(item.id||('obj'+idx));
 dmObjIndex.set(r.id+':'+objId,{r,item});
 const tone=item.tone?' '+item.tone:'';
 const rawStatus=String(item.status||'').trim();
 const showStatus=item.condition||(rawStatus&&!/^intact$/i.test(rawStatus));
 const statusText=showStatus?(item.condition?item.condition+(rawStatus&&rawStatus!==item.condition&&!/^intact$/i.test(rawStatus)?' \u00b7 '+rawStatus:''):rawStatus):'';
 const metaParts=[];
 if(showRoom)metaParts.push(r.name||r.id);
 if(item.protection)metaParts.push(item.protection);
 if(Array.isArray(item.effects)&&item.effects.length)metaParts.push(item.effects.join(', '));
 const actions=dmObjectActions(r,item);
 const primary=actions.find(a=>a.primary)||(actions.length===1?actions[0]:null);
 const hasMenu=actions.length>1||(actions.length===1&&!primary)||DM_ACTIONS.providers.length>0||!!(item.inspect||item.material);
 const primaryBtn=primary?(primary.hit
  ?'<button type="button" class="bdb-button bdb-ghost'+(primary.active?' on':'')+'" data-c="@object" data-room="'+dmEscape(item.cmdRoom||r.id)+'" data-object="'+dmEscape(primary.hit)+'">'+dmEscape(primary.label)+'</button>'
  :'<button type="button" class="bdb-button bdb-ghost'+(primary.active?' on':'')+(primary.danger?' danger':'')+'" data-c="'+dmEscape(primary.cmd)+'">'+dmEscape(primary.label)+'</button>')
  :'';
 const kebabBtn=hasMenu?'<button type="button" class="bdb-kebab" data-kebab-room="'+dmEscape(r.id)+'" data-kebab-obj="'+dmEscape(objId)+'" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for '+dmEscape(item.name)+'" title="More actions">\u22ef</button>':'';
 const allCmds=actions.map(a=>a.cmd).filter(Boolean).join(' ');
 const searchKey=dmEscape((item.name+' '+rawStatus+' '+(item.protection||'')+' '+(r.name||r.id)+' '+(item.material||'')).toLowerCase());
 const modFlag=dmIsModified(item)?'1':'0';
 return '<div class="bdb-obj-row" data-ctx-room="'+dmEscape(r.id)+'" data-ctx-obj="'+dmEscape(objId)+'" data-int-search="'+searchKey+'" data-int-mod="'+modFlag+'"'+(allCmds?' data-ctx-cmds="'+dmEscape(allCmds)+'"':'')+'>'+
  '<div class="bdb-obj-main"><span class="bdb-obj-name">'+dmEscape(item.name)+'</span>'+
  (statusText?'<span class="bdb-obj-status'+tone+'">'+dmEscape(statusText)+'</span>':'')+
  (metaParts.length?'<span class="bdb-obj-meta">'+dmEscape(metaParts.join(' \u00b7 '))+'</span>':'')+
  '</div>'+
  (primaryBtn||kebabBtn?'<div class="bdb-obj-actions">'+primaryBtn+kebabBtn+'</div>':'')+
  '</div>';
}
function dmApplyIntFilter(d){
 const q=dmIntQuery.trim().toLowerCase(),mod=dmIntModOnly,filtering=!!q||mod;
 const inp=d.getElementById('int-filter');if(inp&&inp.value!==dmIntQuery)inp.value=dmIntQuery;
 const modBtn=d.getElementById('int-mod-only');
 if(modBtn){modBtn.classList.toggle('on',mod);modBtn.setAttribute('aria-pressed',mod?'true':'false')}
 let totalVisible=0;
 for(const cat of d.querySelectorAll('#objects .bdb-layer-cat')){
  const rows=[...cat.querySelectorAll('.bdb-obj-row')];
  let vis=0;
  for(const row of rows){
   const ok=(!q||(row.dataset.intSearch||'').includes(q))&&(!mod||row.dataset.intMod==='1');
   row.hidden=!ok;
   if(ok)vis++;
  }
  cat.hidden=vis===0;
  const meta=cat.querySelector('.bdb-sub-meta');
  if(meta)meta.textContent=filtering&&vis!==rows.length?`${vis} / ${rows.length}`:String(rows.length);
  if(filtering){if(vis>0)cat.open=true}
  else{const key=cat.dataset.key,def=cat.dataset.defaultOpen==='1';cat.open=dmPrefs[key]??def}
  totalVisible+=vis;
 }
 const empty=d.getElementById('int-empty');
 if(empty)empty.hidden=totalVisible>0||!d.querySelector('#objects .bdb-obj-row');
}
function dmHitToObject(r,o){
 const rawLabel=o.label||String(o.id).replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase());
 const key=(rawLabel+' '+o.id).toLowerCase();
 if(o.status)return{name:rawLabel,status:o.status,tone:o.tone||'',actions:[]};
 const enabled=o.click&&hitVisible({...o,room:r});
 if(!enabled){
  const st=o.drag?'Drag on map':!o.click?'Inspect':/lock/.test(key)?'Locked':'Hidden';
  return{name:rawLabel,status:st,tone:st==='Hidden'||st==='Locked'?'warn':'',actions:[]};
 }
 let verb=o.action;
 if(!verb){
  if(/secret|hidden|bookshelf|passage|crypt|hatch/.test(key))verb='Discover';
  else if(/door|gate|portcullis|chest|lid/.test(key))verb=/open/.test(key)?'Close':/clos|shut/.test(key)?'Open':'Open / Close';
  else if(/lever|switch/.test(key))verb='Pull';
  else if(/valve|wheel|dial|pillar/.test(key))verb='Turn';
  else if(/hearth|torch|brazier|candle|lantern|fire|cauldron/.test(key))verb='Toggle';
  else if(/clue|plaque|inscription|note|book|scroll|sign/.test(key))verb='Inspect';
  else verb='Use';
 }
 return{name:rawLabel,status:o.state||'',tone:o.tone||'',actions:[{hit:String(o.id),label:verb}]};
}
function openDM(){
 if(!ready)return;if(DM&&!DM.closed){DM.focus();return}
 DM=window.open('','_blank','popup,width=680,height=860');
 if(!DM){say('Pop-up blocked. Allow pop-ups for this page.');return}
 const d=DM.document;d.title='DM Screen: '+CFG.title;d.head.innerHTML='<style>'+$('dmcss').textContent+'</style>';
 d.body.className='bdb-dm';
 dmPrefs={};try{dmPrefs=JSON.parse(localStorage.getItem(dmPrefsKey()))||{}}catch{}
 const isOpen=(id,def)=>dmPrefs[id]??def;
 OV=ovOn();OVH=null;dmRowsKey='';dmFogQuery='';dmLocQuery='';dmLocOpen=false;dmLocRoom=null;dmTabScroll={};dmActiveTab=dmPrefs.tab||'map';
 const mark=$('dmmark').textContent.trim();
 const multiLoc=CFG.rooms.length>1;
 const locHtml=multiLoc
  ?'<div class="bdb-loc-picker" id="dm-loc-picker">'+
    '<button type="button" class="bdb-loc-trigger" id="dm-loc-trigger" aria-haspopup="listbox" aria-expanded="false">'+dmIcons.loc+'<span class="bdb-loc-trigger-label" id="dm-loc-label"></span><span class="bdb-loc-chev" aria-hidden="true">\u25be</span></button>'+
    '<div class="bdb-loc-menu" id="dm-loc-menu" hidden><input id="dm-loc-search" class="bdb-field bdb-filter" type="search" placeholder="Search floors &amp; rooms\u2026"><div class="bdb-loc-list" id="dm-loc-list" role="listbox"></div></div>'+
   '</div>'
  :'';
 const panels={
  map:
   '<div class="bdb-toolbar"><span id="display-actions" class="bdb-btn-row"></span><span id="ovb" class="bdb-btn-row"></span></div>'+
   '<div id="ov" hidden><canvas id="ovc"></canvas><p id="ovk"></p></div>'+
   dmSubHtml('fog','Room visibility','<div id="fog-filter-wrap"></div><div id="room-visibility"></div>',isOpen('fog',true),' '),
  environment:'<div id="environment"></div>',
  adventure:
   '<div id="adv-ctx" class="bdb-ctx-banner" hidden></div>'+
   '<div id="section-status" hidden><div id="status"></div></div>'+
   '<div id="section-notes" hidden><div id="notes"></div></div>'+
   dmSubHtml('clues','Handouts &amp; clues','',isOpen('clues',true)),
  interactions:
   '<div id="int-ctx" class="bdb-ctx-banner" hidden></div>'+
   '<div class="bdb-int-filters" id="int-filters" hidden>'+
    '<input id="int-filter" class="bdb-field bdb-filter" type="search" placeholder="Filter objects\u2026">'+
    '<button type="button" id="int-mod-only" class="bdb-button bdb-ghost" aria-pressed="false">Modified only</button>'+
   '</div>'+
   '<div id="section-objects" hidden><div id="objects"></div><p id="int-empty" class="bdb-int-empty" hidden>No matching objects.</p></div>'+
   '<div id="section-r" hidden><div id="r"></div></div>',
  spells:
   '<div id="spells"><div id="spells-picker"></div><div id="spells-active"></div></div>',
  session:
   '<div id="session"></div>'+
   dmSubHtml('l','Activity log','',isOpen('l',true))+
   dmSubHtml('diag','Diagnostics','',isOpen('diag',true))
 };
 d.body.innerHTML=
  '<header class="bdb-header">'+
   '<div class="bdb-brand"><div class="bdb-brand-tile"><img src="'+mark+'" alt="" width="17" height="17"></div><h1 class="bdb-title">'+dmEscape(CFG.title)+'</h1><span class="bdb-badge">DM</span></div>'+
   '<div class="bdb-header-controls">'+locHtml+
    '<span id="map-mode" title="When on, right-click an object on the player map for its actions"></span>'+
    '<label class="bdb-light-ctl" for="torch" title="Light level"><span class="bdb-ctl-icon">'+dmIcons.light+'</span><input id="torch" type="range" min="0" max="1.3" step=".05" aria-label="Light level"><span id="tl-val">100%</span></label>'+
    '<span id="time-ctl" title="Time of day, for the whole dungeon"></span>'+
   '</div>'+
  '</header>'+
  '<nav class="bdb-tabs" role="tablist" aria-label="DM sections">'+
   dmTabs.map(([id,title])=>'<button type="button" class="bdb-tab" role="tab" id="tab-'+id+'" data-tab="'+id+'" aria-controls="panel-'+id+'" aria-selected="'+(id===dmActiveTab?'true':'false')+'">'+dmIcons[id]+'<span>'+title+'</span></button>').join('')+
  '</nav>'+
  '<main class="bdb-scroll">'+
   dmTabs.map(([id])=>'<section class="bdb-tabpanel" role="tabpanel" id="panel-'+id+'" aria-labelledby="tab-'+id+'"'+(id!==dmActiveTab?' hidden':'')+'>'+panels[id]+'</section>').join('')+
  '</main>'+
  '<div id="dm-inspect-card" class="bdb-inspect-card" hidden></div>'+
  '<div id="dm-ctx-menu" class="bdb-ctx-menu" role="menu" hidden></div>'+
  '<img class="bdb-watermark" src="'+mark+'" alt="" width="44" height="44">';
 for(const id of ['fog','clues','l','diag']){
  const el=d.getElementById('section-'+id);if(!el)continue;
  el.addEventListener('toggle',()=>{dmPrefs[id]=el.open;dmSavePrefs()});
 }
 const oc=d.getElementById('ovc');
 const hoverOverview=id=>{if(OVH!==id){OVH=id;OVT=-1;requestFrame()}};
 oc.onmousemove=e=>{const r=ovRoom(e,oc);hoverOverview(r?.id??null);oc.style.cursor=r&&fogOn()?'pointer':'default'};oc.onmouseleave=()=>hoverOverview(null);
 DM.addEventListener('resize',()=>{dmCloseContextMenu(d);OVT=-1;requestFrame()});
 DM.addEventListener('blur',()=>dmCloseContextMenu(d));
 d.querySelector('main').addEventListener('scroll',()=>dmCloseContextMenu(d),{passive:true});
 d.addEventListener('visibilitychange',()=>{dmCloseContextMenu(d);OVT=-1;renderingVisibilityChanged()});
 oc.onclick=e=>{const r=ovRoom(e,oc);if(r&&fogOn()){command(r.id+'>fog');OVT=-1}};
 let ovRightDown=null;
 oc.onpointerdown=e=>{if(e.button===2)ovRightDown={x:e.clientX,y:e.clientY}};
 oc.oncontextmenu=e=>{
  e.preventDefault();
  if(ovRightDown&&Math.hypot(e.clientX-ovRightDown.x,e.clientY-ovRightDown.y)>6){ovRightDown=null;return}
  ovRightDown=null;
  const b=oc.getBoundingClientRect(),mx=(e.clientX-b.left)/b.width*FW,my=(e.clientY-b.top)/b.height*FH;
  dmOpenWorldContextMenu(d,mx,my,e.clientX,e.clientY);
 };
 d.body.addEventListener('contextmenu',e=>{
  if(e.target.closest('#dm-ctx-menu')){e.preventDefault();return}
  const row=e.target.closest('.bdb-obj-row[data-ctx-room]');
  if(row){e.preventDefault();dmOpenObjectMenu(d,row.dataset.ctxRoom,row.dataset.ctxObj,e.clientX,e.clientY,row.querySelector('.bdb-kebab'));return}
  const spellEl=e.target.closest('[data-spell-id]');
  if(spellEl){
   e.preventDefault();
   const sid=spellEl.dataset.spellId,title=spellEl.dataset.spellName||sid,st=spellEl.dataset.spellStatus||'Active';
   dmOpenContextMenu(d,title,st,{kind:'spell',id:sid,room,scene,element:spellEl},[],e.clientX,e.clientY,spellEl.querySelector('.bdb-kebab'));
  }
 });
 d.addEventListener('keydown',e=>{
  if(dmCtx){
   const menu=d.getElementById('dm-ctx-menu');
   const items=[...menu.querySelectorAll('.bdb-ctx-item:not(:disabled)')];
   const i=items.indexOf(d.activeElement);
   if(e.key==='Escape'){e.preventDefault();dmCloseContextMenu(d,true);return}
   if(e.key==='ArrowDown'){e.preventDefault();items[(i+1+items.length)%items.length]?.focus();return}
   if(e.key==='ArrowUp'){e.preventDefault();items[(i-1+items.length)%items.length]?.focus();return}
   if(e.key==='Home'){e.preventDefault();items[0]?.focus();return}
   if(e.key==='End'){e.preventDefault();items[items.length-1]?.focus();return}
   if(e.key==='Enter'||e.key===' '){if(i>=0){e.preventDefault();items[i].click()}return}
   if(e.key==='Tab'){dmCloseContextMenu(d,false)}
  }
  if(e.key==='Escape'&&dmInspect){dmCloseInspect(d);return}
  if(e.key==='Escape'&&dmLocOpen){dmSetLocOpen(d,false);d.getElementById('dm-loc-trigger')?.focus()}
  if(e.key==='Enter'&&d.activeElement?.id==='dm-loc-search'){
   const first=d.querySelector('#dm-loc-list .bdb-loc-item:not([hidden])');
   if(first)first.click();
  }
 });
 d.body.onclick=e=>{
  const ctxBtn=e.target.closest('[data-ctx-idx]');
  if(ctxBtn&&dmCtx){
   const it=dmCtx.items[+ctxBtn.dataset.ctxIdx];
   dmRunMenuItem(d,it,dmCtx.target);
   return;
  }
  const kebab=e.target.closest('[data-kebab-room]');
  if(kebab){
   const already=dmCtx&&dmCtx.opener===kebab;
   if(already){dmCloseContextMenu(d,true);return}
   const rect=kebab.getBoundingClientRect();
   dmOpenObjectMenu(d,kebab.dataset.kebabRoom,kebab.dataset.kebabObj,rect.right,rect.bottom+4,kebab);
   return;
  }
  if(dmCtx&&!e.target.closest('#dm-ctx-menu'))dmCloseContextMenu(d,false);
  if(e.target.closest('#dm-inspect-close')){dmCloseInspect(d);return}
  if(e.target.closest('#int-mod-only')){dmIntModOnly=!dmIntModOnly;dmApplyIntFilter(d);return}
  if(e.target.closest('#dm-loc-trigger')){dmSetLocOpen(d,!dmLocOpen);return}
  const locItem=e.target.closest('[data-loc]');
  if(locItem){
   const val=locItem.dataset.loc;
   dmSetLocOpen(d,false);
   if(val.startsWith('floor:')){
    const idx=+val.slice(6);
    dmLocRoom=null;
    if(SCENES[idx]&&SCENES[idx]!==scene)goTo(SCENES[idx].id,()=>fitMap());
    else fitMap();
    drawDM();
   }else if(val.startsWith('room:')){
    const rid=val.slice(5),target=CFG.rooms.find(r=>r.id===rid);
    if(target){
     dmLocRoom=rid;
     goTo(rid,()=>frameRoom(target));
     drawDM();
    }
   }
   return;
  }
  if(dmLocOpen&&!e.target.closest('#dm-loc-picker'))dmSetLocOpen(d,false);
  const tab=e.target.closest('[data-tab]');
  if(tab){dmSelectTab(d,tab.dataset.tab);return}
  const b=e.target.closest('[data-c]');if(!b)return;
  if(b.dataset.c==='@object'){
   const r=scene.rooms.find(r=>r.id===b.dataset.room);
   if(r){const o=inRoom(r,()=>(r.hits?.()||[]).find(o=>o&&String(o.id)===b.dataset.object));
    if(o?.click&&hitVisible({...o,room:r}))runHit({...o,room:r},o.click,o.x,o.y)}
   drawDM();
  }else command(b.dataset.c);
 };
 d.body.oninput=e=>{
  if(e.target.id==='torch'){
   LIGHT[scene.id]=torch=+e.target.value;
   const v=d.getElementById('tl-val');if(v)v.textContent=Math.round(torch*100)+'%';
   storeSoon();OVT=-1;requestFrame();
  }else if(e.target.id==='fog-filter'){dmFogQuery=e.target.value;dmApplyFogFilter(d)}
  else if(e.target.id==='dm-loc-search'){dmLocQuery=e.target.value;dmApplyLocFilter(d)}
  else if(e.target.id==='int-filter'){dmIntQuery=e.target.value;dmApplyIntFilter(d)}
 };
 d.getElementById('objects')?.addEventListener('toggle',e=>{
  const det=e.target;
  if(!det?.classList?.contains('bdb-layer-cat')||dmIntQuery.trim()||dmIntModOnly)return;
  const key=det.dataset.key;if(key){dmPrefs[key]=det.open;dmSavePrefs()}
 },true);
 drawDM();
}
/* Unified chronological undo stack across spells, environmental destruction, and visibility changes. */
const BDB_UNDO=window.BDB_UNDO=(()=>{
 const stack=[];let running=false;
 return Object.freeze({
  push(entry){
   if(running||!entry||typeof entry.undo!=='function')return;
   stack.push({kind:entry.kind||'action',id:entry.id??null,label:String(entry.label||'Action'),at:Date.now(),undo:entry.undo});
   if(stack.length>64)stack.shift();
  },
  remove(kind,id){for(let i=stack.length-1;i>=0;i--)if(stack[i].kind===kind&&stack[i].id===id)stack.splice(i,1)},
  peek(){return stack.length?stack[stack.length-1]:null},
  list(){return stack.map(({kind,id,label,at})=>({kind,id,label,at}))},
  clear(){stack.length=0},
  undo(){
   if(!stack.length)return null;
   const entry=stack.pop();
   running=true;
   try{const result=entry.undo();drawDM();return{ok:true,kind:entry.kind,id:entry.id,label:entry.label,result}}
   finally{running=false}
  }
 });
})();
if(typeof BDB_SPELLS==='object'){
 BDB_SPELLS.subscribe(ch=>{
  if(ch.cause==='place'||ch.cause==='remove'){
   const rec=ch.after||ch.before;
   BDB_UNDO.push({kind:'spell',id:rec?.id,label:(ch.cause==='place'?'Place ':'Remove ')+(rec?.label||rec?.id||'spell'),undo:()=>BDB_SPELLS.undo()});
  }
 });
}
const CORE={...CORE_SKY,overview(){OV=!OV;OVT=-1;if(OV&&DM&&!DM.closed)dmSelectTab(DM.document,'map');requestFrame()},dmmapmode(){setMapMode(!dmMapMode)},fog(){const rid=room.id,was=!!ALL.seen[rid],name=room.name||rid;ALL.seen[rid]=!was;BDB_UNDO.push({kind:'fog',id:rid,label:(was?'Conceal ':'Reveal ')+name,undo:()=>{ALL.seen[rid]=was;OVT=-1;save();return{room:rid,revealed:was}}});save()},undo(){BDB_UNDO.undo()},floor:i=>{dmLocRoom=null;goTo(SCENES[i].id)},resetfloor:resetFloor,fit:fitMap,grid:()=>setGrid(!gridOn),hideclue:hideClue,reset:resetRoom,resetall(a){CONFIRM=a===undefined;if(a==='yes')resetAll()},room:i=>{const r=CFG.rooms[i];if(r){dmLocRoom=r.id;goTo(r.id,()=>frameRoom(r))}}};
function command(s){const i=s.indexOf('>'),r=i<0?room:CFG.rooms.find(x=>x.id===s.slice(0,i)),[c,...a]=s.slice(i+1).split(':');inRoom(r,()=>{const f=Object.hasOwn(CORE_SKY,c)?CORE_SKY[c]:r.commands?.[c]||CORE[c];if(!f)throw Error('Unknown DM command: '+c);f(...a.map(v=>v!==''&&!isNaN(v)?+v:v))});drawDM()}
const dmRendered=new WeakMap();
function dmUpdate(node,html){
 if(!node||dmRendered.get(node)===html)return;
 const d=node.ownerDocument,active=d.activeElement,focused=node.contains(active);
 const controls=()=>[...node.querySelectorAll('button,input,select,textarea,a[href],summary')];
 const identity=e=>JSON.stringify([e.id,e.dataset.c,e.dataset.room,e.dataset.object,e.getAttribute('name'),e.tagName,e.matches('summary')?e.textContent:null]);
 const focusIndex=focused?controls().indexOf(active):-1;
 const opened=new Map([...node.querySelectorAll('details')].map(e=>[e.dataset.key||e.querySelector('summary')?.textContent,e.open]));
 node.innerHTML=html;dmRendered.set(node,html);
 for(const e of node.querySelectorAll('details')){const key=e.dataset.key||e.querySelector('summary')?.textContent;if(opened.has(key))e.open=opened.get(key)}
 if(focusIndex>=0){
  const next=controls(),match=next.find(e=>identity(e)===identity(active)&&!e.disabled);
  (match||next[focusIndex]||node.closest('details')?.querySelector('summary'))?.focus({preventScroll:true});
 }
}
const dmPlainText=value=>String(value??'').replace(/\s+/g,' ').trim();
function dmAuthored(d,r){
 const result={status:'',env:'',puzzles:'',notes:'',clues:'',spells:'',diag:''};
 const content=(field,key)=>{const value=typeof r[field]==='function'?r[field]():r[field];if(value)result[key]+=value};
 content('dmStatus','status');content('dmEnvironment','env');content('dmNotes','notes');content('dmHandouts','clues');content('dmSpells','spells');content('dmDiagnostics','diag');
 const legacy=r.dm?.();
 if(legacy){
  const t=d.createElement('template');t.innerHTML=legacy;
  let group='puzzles',leading=true,pendingHeading='',envFollow=false;
  const flushHeading=()=>{if(pendingHeading){result[group]+=pendingHeading;pendingHeading=''}};
  for(const node of t.content.childNodes){
   if(!node.textContent.trim()&&!node.querySelector?.('img'))continue;
   const tag=node.nodeName;
   const text=dmPlainText(node.textContent);
   const title=/^H[1-6]$/.test(tag);
   if(title){group=/clue|handout|inscription/i.test(text)?'clues':'puzzles';leading=false;envFollow=false;pendingHeading=node.outerHTML;continue}
   const clue=node.matches?.('[data-c]')&&/(?:^|>)(?:clue|handout)(?::|$)/i.test(node.dataset.c);
   const envBtn=node.matches?.('[data-c]')&&/(?:^|>)(?:roof|roofs|canopy|canopies)(?::|$)/i.test(node.dataset.c);
   const status=leading&&tag==='DIV'&&!node.querySelector('[data-c]')&&
    (node.querySelector('b,.ok,.no')||/^[^:]{1,32}: .{1,80}$/.test(text));
   if(envBtn){pendingHeading='';envFollow=true;result.env+=node.outerHTML;leading=false;continue}
   if(envFollow&&tag==='DIV'&&!node.querySelector('[data-c]')){result.env+=node.outerHTML;envFollow=false;leading=false;continue}
   envFollow=false;
   if(clue){flushHeading();result.clues+=node.outerHTML}
   else if(status){result.status+=node.outerHTML}
   else{flushHeading();result[group]+=node.outerHTML??dmEscape(text)}
   leading=false;
  }
 }
 for(const k of Object.keys(result))if(result[k]){
  const t=d.createElement('template');t.innerHTML=result[k];
  for(const el of t.content.querySelectorAll('style,link,script'))el.remove();
  for(const el of t.content.querySelectorAll('[style]'))el.removeAttribute('style');
  for(const button of t.content.querySelectorAll('button'))button.classList.add('bdb-button','bdb-ghost');
  result[k]=t.innerHTML.trim();
 }
 return result;
}
function drawDM(){
 if(!DM||DM.closed||!room)return;
 const d=DM.document,g=id=>d.getElementById(id);if(!g('panel-map'))return;
 const main=d.querySelector('main'),scroll=main.scrollTop,visScroll=g('room-visibility')?.scrollTop||0,logScroll=g('l')?.querySelector('ol')?.scrollTop||0;
 const hide=(node,value)=>{if(node&&node.hidden!==value)node.hidden=value};
 const many=scene.rooms.length>1;

 // Validate shared location context against current floor
 if(dmLocRoom&&!scene.rooms.some(r=>r.id===dmLocRoom))dmLocRoom=null;
 const selectedRoom=dmLocRoom?scene.rooms.find(r=>r.id===dmLocRoom):null;

 // Unified Location selector (only when dungeon has >1 room)
 if(CFG.rooms.length>1&&g('dm-loc-label')){
  const floorTitle=scene.cfg.name||CFG.title;
  const locText=selectedRoom?(SCENES.length>1?floorTitle+' \u00b7 '+(selectedRoom.name||selectedRoom.id):(selectedRoom.name||selectedRoom.id)):(SCENES.length>1?floorTitle+' \u00b7 Entire Floor':'Entire Floor');
  if(g('dm-loc-label').textContent!==locText)g('dm-loc-label').textContent=locText;
  const listHtml=SCENES.map((sc,si)=>{
   const fName=dmWhere(sc.cfg);
   const isFloorSel=sc===scene&&!selectedRoom;
   const head=SCENES.length>1?'<div class="bdb-loc-head">'+dmEscape(fName)+'</div>':'';
   const allOpt='<button type="button" class="bdb-loc-item floor-all" role="option" data-loc="floor:'+si+'" data-loc-search="'+dmEscape(('entire floor '+fName).toLowerCase())+'" aria-selected="'+(isFloorSel?'true':'false')+'"><span>Entire Floor</span>'+(sc.rooms.length>1?'<span class="bdb-loc-tag">'+sc.rooms.length+' rooms</span>':'')+'</button>';
   const roomOpts=sc.rooms.map(r=>{
    const rName=r.name||r.id,sel=selectedRoom?.id===r.id,seen=revealed(r);
    return '<button type="button" class="bdb-loc-item" role="option" data-loc="room:'+dmEscape(r.id)+'" data-loc-search="'+dmEscape((rName+' '+fName).toLowerCase())+'" aria-selected="'+(sel?'true':'false')+'"><span class="bdb-loc-dot'+(seen?' seen':'')+'"></span><span>'+dmEscape(rName)+'</span></button>';
   }).join('');
   return '<div class="bdb-loc-group">'+head+allOpt+roomOpts+'</div>';
  }).join('');
  dmUpdate(g('dm-loc-list'),listHtml);
  dmApplyLocFilter(d);
 }

 // Header Light level
 if(d.activeElement!==g('torch')&&+g('torch').value!==torch)g('torch').value=torch;
 const lv=Math.round(torch*100)+'%';if(g('tl-val').textContent!==lv)g('tl-val').textContent=lv;

 // Header Day / Night: in every dungeon, on every floor
 dmUpdate(g('time-ctl'),btn('daynight:'+(ALL.night?'day':'night'),(ALL.night?dmIcons.night:dmIcons.light)+(ALL.night?'Night':'Day'),ALL.night));

 // Map Tab: toolbar + Entire Map + compact Room Visibility rows
 dmUpdate(g('display-actions'),btn('fit','Fit map',view.z===1)+btn('grid',gridOn?'Hide grid':'Show grid',gridOn));
 dmUpdate(g('map-mode'),btn('dmmapmode',dmMapMode?'DM map: On':'DM map: Off',dmMapMode));
 dmUpdate(g('ovb'),ovOn()?btn('overview',OV?'Hide overview':'Show overview',OV):'');
 hide(g('ov'),!(OV&&ovOn()));
 const legend=fogOn()?'Click a room on the map to reveal or conceal it.':'All rooms on this floor are visible.';
 if(g('ovk').textContent!==legend)g('ovk').textContent=legend;
 hide(g('section-fog'),!fogOn());
 const needFogFilter=fogOn()&&scene.rooms.length>6;
 dmUpdate(g('fog-filter-wrap'),needFogFilter?'<input id="fog-filter" class="bdb-field bdb-filter" type="search" placeholder="Filter rooms\u2026">':'');
 if(needFogFilter&&g('fog-filter')&&g('fog-filter').value!==dmFogQuery)g('fog-filter').value=dmFogQuery;
 if(fogOn()){
  const revCount=scene.rooms.filter(r=>revealed(r)).length;
  const fc=revCount+' / '+scene.rooms.length+' revealed';
  if(g('fog-meta').textContent!==fc)g('fog-meta').textContent=fc;
 }
 dmUpdate(g('room-visibility'),fogOn()?scene.rooms.map(r=>{
  const label=dmEscape(r.name||r.id),on=revealed(r);
  return '<div class="bdb-vis-row" data-room-label="'+label.toLowerCase()+'"><span class="bdb-vis-name" title="'+label+'">'+label+'</span><button type="button" data-c="'+(many?r.id+'>fog':'fog')+'" class="bdb-vis-btn'+(on?' on':'')+'">'+(on?'Revealed':'Concealed')+'</button></div>';
 }).join(''):'');

 // Collect room-authored content once per state change
 const rowsKey=JSON.stringify([scene.id,room.id,ALL.rooms,ALL.seen,ALL.night,ALL.weather,torch,!!DIAG]);
 if(rowsKey!==dmRowsKey){
  const byRoom=new Map(),spellParts=[],diagParts=[],objsByRoom=new Map(),seenObjKeys=new Set();
  for(const r of scene.rooms)objsByRoom.set(r.id,[]);
  for(const r of scene.rooms)inRoom(r,()=>{
   DMROOM=many?r.id:null;
   try{
    const a=dmAuthored(d,r);
    const authoredObjs=typeof r.dmObjects==='function'?r.dmObjects():(Array.isArray(r.dmObjects)?r.dmObjects:[]);
    const claimedHits=new Set();
    for(const item of authoredObjs){
     if(!item)continue;
     if(item.id)claimedHits.add(String(item.id));
     if(item.hitId)claimedHits.add(String(item.hitId));
     if(Array.isArray(item.hitIds))for(const h of item.hitIds)claimedHits.add(String(h));
     const key=String(item.envId||item.id||'');
     if(key&&seenObjKeys.has(key))continue;
     if(key)seenObjKeys.add(key);
     const targetRoom=dmResolveRoomFor(r,item);
     const entry={...item,cmdRoom:item.cmdRoom||r.id};
     (objsByRoom.get(targetRoom.id)||objsByRoom.get(r.id)).push({r:targetRoom,item:entry});
    }
    const extraHits=(r.hits?.()||[]).filter(o=>o&&!claimedHits.has(String(o.id))).map(o=>dmHitToObject(r,o));
    for(const item of extraHits){
     const key=String(item.id||'');
     if(key&&seenObjKeys.has(key))continue;
     if(key)seenObjKeys.add(key);
     const targetRoom=dmResolveRoomFor(r,item);
     (objsByRoom.get(targetRoom.id)||objsByRoom.get(r.id)).push({r:targetRoom,item:{...item,cmdRoom:r.id}});
    }
    byRoom.set(r.id,{r,status:a.status,env:a.env,notes:a.notes,clues:a.clues,puzzles:a.puzzles,objItems:[]});
    if(a.spells)spellParts.push(a.spells);
    if(DIAG&&a.diag)diagParts.push(many?'<div class="bdb-group"><div class="bdb-group-title">'+dmEscape(r.name||r.id)+'</div><div class="bdb-room-pane">'+a.diag+'</div></div>':'<div class="bdb-room-pane">'+a.diag+'</div>');
   }finally{DMROOM=null}
  });
  for(const [rid,list] of objsByRoom){const rec=byRoom.get(rid);if(rec)rec.objItems=list}
  dmRows={byRoom,spells:spellParts.join(''),diag:diagParts.join('')};
  dmRowsKey=rowsKey;
 }
 const ext=CFG.dmExtensions||{};
 const extVal=k=>typeof ext[k]==='function'?ext[k]():(ext[k]||'');

 // Resolve active room context for tabs
 const advRooms=[...dmRows.byRoom.values()].filter(x=>x.status||x.notes||x.clues);
 const intRooms=[...dmRows.byRoom.values()].filter(x=>x.puzzles||x.objItems.length);
 const advSel=selectedRoom?selectedRoom.id:(advRooms.some(x=>x.r.id===room.id)?room.id:(advRooms[0]?.r.id??room.id));
 const intSel=selectedRoom?selectedRoom.id:null;

 // Environment Tab: weather for the whole dungeon, then room/floor overhead controls. Never hidden
 const skyHtml='<div class="bdb-group"><div class="bdb-env-row"><span class="bdb-env-label">Weather</span>'+Object.entries(SKY.WEATHERS).map(([k,n])=>btn('weather:'+k,n,ALL.weather===k,ALL.weather===k?'bdb-env-on':'')).join('')+'</div>'+
  (skyOn()?'':'<div class="bdb-env-note">'+(anySky()?'This floor has no open sky. Weather and time of day show on the floors that do.':'No floor here has open sky, so weather and time of day change nothing on the map.')+'</div>')+'</div>';
 const envRooms=[...dmRows.byRoom.values()].filter(x=>x.env);
 const envItems=envRooms.map(x=>{
  const hideRoom=!!selectedRoom&&x.r.id!==selectedRoom.id&&envRooms.some(y=>y.r.id===selectedRoom.id);
  return '<div class="bdb-group" data-room-pane="'+dmEscape(x.r.id)+'"'+(hideRoom?' hidden':'')+'><div class="bdb-group-title">'+dmEscape(many?(x.r.name||x.r.id):'Overhead & roof')+'</div><div>'+x.env+'</div></div>';
 }).join('');
 const envHtml=(skyHtml+envItems+extVal('environment')).trim();
 dmUpdate(g('environment'),envHtml);

 // Adventure Tab: shared room context (status, notes, handouts)
 const clueOn=$('clue').classList.contains('on');
 const hasAdv=advRooms.length>0||clueOn;
 hide(g('tab-adventure'),!hasAdv);
 const advCur=dmRows.byRoom.get(advSel)||{r:room,status:'',notes:'',clues:''};
 hide(g('adv-ctx'),!many);
 if(many&&g('adv-ctx'))g('adv-ctx').textContent=advCur.r.name||advCur.r.id;
 const advStatusHtml=advRooms.filter(x=>x.status).map(x=>'<div class="bdb-status-bar" data-room-pane="'+dmEscape(x.r.id)+'"'+(x.r.id!==advSel?' hidden':'')+'>'+x.status+'</div>').join('');
 hide(g('section-status'),!advCur.status);
 dmUpdate(g('status'),advStatusHtml);
 const advNotesHtml=advRooms.filter(x=>x.notes).map(x=>'<div class="bdb-room-pane" data-room-pane="'+dmEscape(x.r.id)+'"'+(x.r.id!==advSel?' hidden':'')+'>'+x.notes+'</div>').join('');
 hide(g('section-notes'),!advCur.notes);
 dmUpdate(g('notes'),advNotesHtml);
 const advCluesHtml=advRooms.filter(x=>x.clues).map(x=>'<div class="bdb-room-pane" data-room-pane="'+dmEscape(x.r.id)+'"'+(x.r.id!==advSel?' hidden':'')+'>'+x.clues+'</div>').join('')+(clueOn?'<div>'+btn('hideclue','Hide displayed clue')+'</div>':'');
 hide(g('section-clues'),!(advCur.clues||clueOn));
 dmUpdate(g('clues'),advCluesHtml);

 // Interactions Tab: eight-layer collapsible categories, room-scoped or whole-floor, with search & modified filter
 const hasInt=intRooms.length>0;
 hide(g('tab-interactions'),!hasInt);
 const scopeLabel=selectedRoom?(selectedRoom.name||selectedRoom.id):(scene.cfg.name||'Entire Floor')+' \u00b7 All Rooms';
 hide(g('int-ctx'),!many);
 if(many&&g('int-ctx'))g('int-ctx').textContent=scopeLabel;
 const scopedEntries=selectedRoom?(dmRows.byRoom.get(selectedRoom.id)?.objItems||[]):intRooms.flatMap(x=>x.objItems);
 const showRoomTag=many&&!selectedRoom;
 const byLayer=new Map(DM_LAYER_CATS.map(c=>[c.id,[]]));
 scopedEntries.forEach((entry,idx)=>{
  const lid=dmLayerOf(entry.item);
  (byLayer.get(lid)||byLayer.get('furniture')).push({entry,idx});
 });
 const intObjHtml=DM_LAYER_CATS.map(cat=>{
  const list=byLayer.get(cat.id)||[];
  if(!list.length)return '';
  const key='layer:'+cat.id,open=dmPrefs[key]??cat.defaultOpen;
  return '<details class="bdb-sub bdb-layer-cat" data-layer-cat="'+cat.id+'" data-key="'+key+'" data-default-open="'+(cat.defaultOpen?'1':'0')+'"'+(open?' open':'')+'>'+
   '<summary><span class="bdb-sub-title">'+dmEscape(cat.label)+'</span><span class="bdb-sub-meta">'+list.length+'</span><span class="bdb-caret" aria-hidden="true"></span></summary>'+
   '<div class="bdb-sub-body"><div class="bdb-obj-list">'+list.map(({entry,idx})=>dmRenderObjectRow(entry.r,entry.item,idx,showRoomTag)).join('')+'</div></div>'+
   '</details>';
 }).join('');
 hide(g('int-filters'),!scopedEntries.length);
 hide(g('section-objects'),!scopedEntries.length);
 dmUpdate(g('objects'),intObjHtml);
 dmApplyIntFilter(d);
 const puzRooms=selectedRoom?intRooms.filter(x=>x.r.id===selectedRoom.id&&x.puzzles):intRooms.filter(x=>x.puzzles);
 const intPuzHtml=puzRooms.map(x=>'<div class="bdb-room-pane" data-room-pane="'+dmEscape(x.r.id)+'">'+x.puzzles+'</div>').join('');
 hide(g('section-r'),!puzRooms.length);
 dmUpdate(g('r'),intPuzHtml);

 // Spells Tab (reserved for upcoming spell-effect system; hidden until functional)
 const spellsHtml=(dmRows.spells+extVal('spells')).trim();
 hide(g('tab-spells'),!spellsHtml);
 if(spellsHtml)dmUpdate(g('spells-active'),spellsHtml);

 // Session Tab: persistence + unified undo + resets (exclusively here) + activity log + diagnostic-only controls
 const saveRow='<div class="bdb-save-row"><span class="bdb-dot" aria-hidden="true"></span><span>Auto-saved locally</span></div>';
 const lastUndo=BDB_UNDO.peek();
 const undoRow=lastUndo?'<div class="bdb-btn-row">'+btn('undo','Undo: '+dmEscape(lastUndo.label))+'</div>':'';
 const resetBar='<div class="bdb-btn-row">'+
  (many&&selectedRoom?btn(selectedRoom.id+'>reset','Reset '+dmEscape(selectedRoom.name||selectedRoom.id),false,'danger'):'')+
  (many?btn('resetfloor','Reset floor',false,'danger'):btn('reset','Reset room',false,'danger'))+
  (CONFIRM?'':btn('resetall','Reset dungeon',false,'danger'))+
  '</div>';
 const confirmHtml=CONFIRM?'<div class="bdb-confirm-box"><p class="confirm">Reset the whole dungeon? This resets all rooms, visibility, environment and player display settings.</p><div class="bdb-btn-row">'+btn('resetall:yes','Yes, reset dungeon',false,'bdb-danger')+btn('resetall:no','Cancel')+'</div></div>':'';
 dmUpdate(g('session'),'<div class="bdb-group">'+saveRow+undoRow+resetBar+confirmHtml+'</div>');
 const failures=[...PREPARED_STATE.missing,...PREPARED_STATE.errors,...PREPARED_STATE.fallbacks];
 const artworkLog=failures.length?'<ul class="bdb-log bdb-scroll">'+failures.map(({kind,key,reason})=>'<li>'+dmEscape(kind+' | '+key+' | '+reason)+'</li>').join('')+'</ul>':'';
 const logHtml=artworkLog+(ALL.log.length?'<ol class="bdb-log bdb-scroll">'+ALL.log.map(l=>'<li><time>'+dmEscape(l.at)+'</time><span>'+l.html+'</span></li>').join('')+'</ol>':'');
 hide(g('section-l'),!logHtml);
 dmUpdate(g('l'),logHtml);
 hide(g('section-diag'),!dmRows.diag);
 dmUpdate(g('diag'),dmRows.diag);

 // Ensure active tab is visible; switch to session if confirmation was triggered
 if(CONFIRM&&dmActiveTab!=='session')dmSelectTab(d,'session');
 else if(g('tab-'+dmActiveTab)?.hidden)dmSelectTab(d,'map');
 else for(const [tid] of dmTabs){const p=g('panel-'+tid);if(p)p.hidden=tid!==dmActiveTab}
 dmApplyFogFilter(d);

 // Restore scroll positions
 if(main.scrollTop!==scroll)main.scrollTop=scroll;
 if(g('room-visibility')&&g('room-visibility').scrollTop!==visScroll)g('room-visibility').scrollTop=visScroll;
 if(logScroll)g('l')?.querySelector('ol')?.scrollTo(0,logScroll);
}
addEventListener('pagehide',()=>{clearTimeout(storeT);if(ALL)store();if(DM&&!DM.closed)DM.close()});

/* ---- Entire Map (DM window): the whole current floor with the fog lifted, each room marked revealed or concealed.
   Clicking a room reveals or conceals it. The overview is a snapshot of changes to the floor, not another
   animation loop. Shown only when the current floor has more than one room. */
let OV=false,OVH=null,OVT=-1,OVGeometry=-1,OVSky=-1,OVState='';
const ovOn=()=>!!scene&&(scene.rooms.length>1||spellTargetFloor===scene.id);
const overviewState=()=>JSON.stringify([scene.id,torch,ALL.night,ALL.weather,scene.rooms.map(r=>[ALL.seen[r.id],ALL.rooms[r.id]])]);
const ovRoom=(e,c)=>{const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*FW,y=(e.clientY-b.top)/b.height*FH;return scene.rooms.find(r=>inRects(shapeOf(r),x,y))};
function drawOverview(t){
 if(!overviewNeedsFrame(t))return;
 const c=DM.document.getElementById('ovc');if(!c||!c.clientWidth)return;
 OVT=t;OVGeometry=SIGHT.ver;OVSky=overviewSky();OVState=overviewState();
 const dpr=DM.devicePixelRatio||1,cw=Math.min(TILES.on?TILES.base.w:FW,Math.round(c.clientWidth*dpr)),ch=Math.round(cw*FH/FW);   // no sharper than the map it shows
 const d=cw/c.clientWidth,strokeScale=d/dpr;
 if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
 const x=c.getContext('2d'),k=cw/FW,fog=fogOn(),o=OVO.width===cw&&OVO.height===ch?OVO:Object.assign(OVO,{width:cw,height:ch}),y=o.getContext('2d');
 x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';if(TILES.on)x.drawImage(overviewPixels(cw,ch,t),0,0);else{x.drawImage(gl.canvas,0,0,cw,ch);x.drawImage(fx.canvas,0,0,cw,ch)}
 for(const r of scene.rooms){const sh=shapeOf(r),hid=fog&&!revealed(r),hov=OVH===r.id,col=!fog?'#e2c48d':hid?'#f0a080':'#8fe0a0';
  x.setTransform(k,0,0,k,0,0);
  if(hid){x.save();x.beginPath();for(const s of sh)x.rect(...s);x.clip();x.fillStyle='#07050b8c';x.fillRect(0,0,FW,FH);x.strokeStyle='#f0a08038';x.lineWidth=4;x.beginPath();for(let v=-FH;v<FW;v+=26){x.moveTo(v,FH);x.lineTo(v+FH,0)}x.stroke();x.restore()}
  // the outline of the room's whole shape: stroke every part, then clear the insides
  y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,cw,ch);y.setTransform(k,0,0,k,0,0);y.strokeStyle=col;y.lineWidth=(hov?9:5)*strokeScale/k/1.6;y.setLineDash(hid?[14,9]:[]);for(const s of sh)y.strokeRect(...s);
  y.globalCompositeOperation='destination-out';for(const s of sh)y.fillRect(...s);y.globalCompositeOperation='source-over';x.setTransform(1,0,0,1,0,0);x.drawImage(o,0,0);
  const[a,b,w]=r.area||sh[0],fs=Math.round(15*d);x.font=`bold ${fs}px Georgia,serif`;x.textAlign='center';x.lineJoin='round';x.lineWidth=4*strokeScale;x.strokeStyle='#0a0710';
  const lines=[r.name||r.id,...(fog?[hid?'concealed':'revealed']:[])];lines.forEach((s,i)=>{const px=(a+w/2)*k,py=b*k+fs*(1.4+i*1.15);x.fillStyle=i?col:'#f4e6c8';x.strokeText(s,px,py);x.fillText(s,px,py)});
 }
 drawSpellPreview(x,k);
}
const overviewSky=()=>skyOn()?Math.round(SKY.d*32):0;
function overviewNeedsFrame(t){
 return OV&&DM&&!DM.closed&&!DM.document.hidden&&ovOn()&&!DM.document.getElementById('panel-map')?.hidden&&
  (OVT<0||((OVGeometry!==SIGHT.ver||OVSky!==overviewSky())&&(t-OVT>=.07||t<OVT)));
}
const OVO=document.createElement('canvas');

/* ---- optional tabletop diagnostics (?diag=1 or localStorage.bdb_diag==='1') --------- */
let DIAG=null;
function initDiag(){
 let on=false;
 try{on=new URLSearchParams(location.search).get('diag')==='1'||localStorage.getItem('bdb_diag')==='1'}catch{}
 if(!on)return;
 DIAG={bootAt:performance.now(),startupMs:null,lastMs:0,gaps:[],transitions:[]};
 const pct=(arr,p)=>arr.length?Math.round(arr[Math.min(arr.length-1,Math.floor(arr.length*p))]*10)/10:0;
 window.BDB_DIAG={
  reset(){DIAG.gaps.length=0;DIAG.transitions.length=0;DIAG.lastMs=0},
  report(){
   const s=DIAG.gaps.slice().sort((a,b)=>a-b);
   const ext=gl?.getExtension('WEBGL_debug_renderer_info');
   const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):(gl?gl.getParameter(gl.RENDERER):null);
   return {
    dungeon:CFG?.id||null,floor:scene?.id||null,room:room?.id||null,
    ua:navigator.userAgent,renderer,startupMs:DIAG.startupMs,
    prepared:{...PREPARED_STATE,decodeMs:Math.round(PREPARED_STATE.decodeMs*10)/10,uploadMs:Math.round(PREPARED_STATE.uploadMs*10)/10},
    residency:{sceneBytes:SCENE_ART.bytes,sceneBudget:SCENE_ART.budget,residentFloors:[...SCENE_ART.entries.keys()],tileBytes:TILES.bytes||0,reuseBytes:REUSE.bytes||0,diskHits:ARTWORK_DISK.hits,diskWrites:ARTWORK_DISK.writes},
    pacing:{samples:s.length,medianMs:pct(s,.5),p95Ms:pct(s,.95),p99Ms:pct(s,.99),maxMs:s.length?Math.round(s[s.length-1]*10)/10:0,over50ms:s.filter(v=>v>50).length},
    transitions:DIAG.transitions.slice()
   };
  }
 };
}

/* ---- start -------------------------------------------------------------------------- */
function registerLayerSprites(){
 for(const sc of SCENES){
  if(!sc.rooms.some(r=>r.layers))continue;
  const [w,h]=sc.cfg.size||[W,H];
  withSceneArt(sc,{w,h,walls:[]},false,()=>{
   for(const r of sc.rooms){
    if(!r.layers)continue;
    setRoom(r);
    // Inventory is evaluated in authored initial state, independently of a saved session.
    S=r.state();
    for(const kind of ['architecture','furniture','overhead']){
     for(const item of layerItems(r,kind)){
      if(item.make&&!item.sprite){
       if(r.modular)throw Error("Room "+r.id+" must declare layer sprites separately from its logic");
       r.sprites||={};
       r.sprites['layer:'+kind+':'+item.id]??=item.make;
      }
     }
    }
   }
  });
 }
}
/* room.assemblies:[hearthAssembly({...}), ...]: each working fixture brings its own artwork, state, click, animation, light, effects,
   DM row and command. The room's own hooks run first; its own names win. Assemblies are painted over the room's paint().
   A modular room declares the artwork (the assembly's paint and sprites) in its room.json, and gets the rest here. */
function installAssemblies(r){
 const list=r.assemblies;if(!list?.length)return;
 const ids=new Set();for(const a of list){if(ids.has(a.id))throw Error('Room '+r.id+' has two assemblies called '+a.id+'; give each its own id');ids.add(a.id)}
 // a room that moves without declaring animating() stays undeclared, so the check for that still catches it
 const moves=r.animating;if(moves||!(r.update||r.lights||r.draw||r.fx||r.doors))r.animating=()=>!!moves?.call(r)||list.some(a=>a.animating());
 const after=(key,run)=>{const own=r[key];r[key]=function(...args){own?.apply(r,args);for(const a of list)run(a,...args)}};
 const join=(key,run)=>{const own=r[key];r[key]=()=>[...((typeof own==='function'?own.call(r):own)||[]),...list.map(run)]};
 const state=r.state;r.state=()=>Object.assign({},...list.map(a=>a.state()),state?.call(r));
 if(!r.modular)after('paint',(a,L)=>a.paint(L));after('enter',a=>a.enter());after('update',(a,t,dt)=>a.update(t,dt));
 after('environmentLights',(a,t)=>a.lights(t));after('draw',a=>a.draw());after('atmosphere',(a,t,dt)=>a.atmosphere(t,dt));
 const art=Object.assign({},...list.map(a=>a.sprites()));
 if(r.modular){const missing=Object.keys(art).filter(k=>!r.sprites[k]);if(missing.length)throw Error('Room '+r.id+' uses an assembly: declare its sprites in room.json: '+missing.join(', '))}
 else r.sprites={...art,...r.sprites};
 join('hits',a=>a.hit());join('dmObjects',a=>a.dmObject());
 r.commands={...Object.fromEntries(list.map(a=>[a.id,()=>a.toggle()])),...r.commands};
}
function Dungeon(c){
 initDiag();
 CFG=c.rooms?c:{id:c.id,title:c.title,subtitle:c.subtitle,stateVersion:c.stateVersion,rooms:[{...c,id:'main',name:c.name||c.title}]};
 SCENES=CFG.floors?CFG.floors.map(f=>({id:f.id,cfg:f,rooms:CFG.rooms.filter(r=>r.floor===f.id)})):CFG.rooms.map(r=>({id:r.id,cfg:r,rooms:[r],solo:true}));
 for(const r of CFG.rooms)if(CFG.floors&&!SCENES.some(s=>s.rooms.includes(r)))throw Error(`Room ${r.id} names no floor from floors:[...]`);
 for(const r of CFG.rooms)installAssemblies(r);
 for(const s of SCENES)if(!s.rooms.length)throw Error('Floor '+s.id+' has no rooms');
  setTimeout(async()=>{try{
   await loadArt(ASSETS);load();setupGL();registerLayerSprites();
   if(typeof BDB_COMPILER!=='undefined'&&BDB_COMPILER){ready=true;return}
   const v=ALL.view,first=sceneOf(ALL.room)||SCENES[0],cached=await warmArtworkRead(first,{startup:true});
   loadRoom(ALL.room,cached);P1=prog(PRE.P1);
   if(v){Object.assign(view,v);viewChanged()}ready=true;if(DIAG)DIAG.startupMs=Math.round((performance.now()-DIAG.bootAt)*10)/10;begin();requestFrame();wakeScenePreparation();
  }catch(e){$('ts').textContent='This dungeon could not start: '+e.message;throw e}});
}
