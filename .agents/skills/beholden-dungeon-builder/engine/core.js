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
function load(){let a=null;try{a=JSON.parse(localStorage.getItem(KEY()))}catch{}ALL={room:CFG.rooms[0].id,rooms:{},log:[],seen:{}};for(const r of CFG.rooms){const initial=r.state(),saved=a?.rooms?.[r.id];ALL.rooms[r.id]=r.modular?mergeModularState(initial,saved):Object.assign(initial,saved);ALL.seen[r.id]=a?.seen?.[r.id]??!!r.revealed}ALL.night=a?.night??SCENES.some(s=>s.cfg.sky?.start==='night');ALL.weather=a?.weather??startWeather();ALL.view=a?.view||null;ALL.grid=gridOn=a?.grid??true;for(const k in LIGHT)delete LIGHT[k];Object.assign(LIGHT,a?.light);ALL.light=LIGHT;if(a){if(CFG.rooms.some(r=>r.id===a.room))ALL.room=a.room;ALL.log=a.log||[]}}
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
 scene=sc;[FW,FH]=sc.cfg.size||[W,H];if(!occOn())releaseOcc();if(!skyOn())releaseSkyMask();
 ALL.room=first.id;SIGHT.walls=prepared.walls;SIGHT.key=null;SIGHT.fogKey=null;SIGHT.open=null;OCC.keys=[];OCC.polys.clear();SKY.key='';SKY.d=ALL.night?0:1;if(skyOn()){skyFrame(60);SKY.flashT=9;SKY.next=1.2}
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
function goTo(id){
 const sc=sceneOf(id),r=CFG.rooms.find(x=>x.id===id);if(!sc)return;
 if(sc===scene){if(r)focusRoom(r);return}
 const seq=++goSeq,diagStart=DIAG?performance.now():0,diagFrom=scene?.id||null;
 const readyEntry=SCENE_ART.entries.has(sc.id)||(SCENE_ART.pending?.sc===sc&&SCENE_ART.pending.steps);
 const finishDiag=()=>{if(DIAG)requestAnimationFrame(()=>{DIAG.transitions.push({from:diagFrom,to:sc.id,prepared:!!readyEntry,ms:Math.round((performance.now()-diagStart)*10)/10});if(DIAG.transitions.length>64)DIAG.transitions.shift()})};
 if(!readyEntry&&sc.cfg.cacheArtwork!==false&&hasPreparedArtwork(sceneMapKey(sc))){
  cancelScenePreparation();
  warmArtworkRead(sc).then(cached=>{
   if(seq!==goSeq)return;
   loadRoom(id,cached);Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged();finishDiag();
  });
  return;
 }
 loadRoom(id);Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged();finishDiag()}
function resetRoom(){quiet(room);ALL.rooms[room.id]=S=room.state();ALL.seen[room.id]=!!room.revealed;ALL.log=ALL.log.filter(l=>l.room!==room.id);room.reset?.();save()}
const resetFloor=()=>{for(const r of scene.rooms)inRoom(r,resetRoom)};
function resetAll(){quiet();for(const r of CFG.rooms){ALL.rooms[r.id]=r.state();ALL.seen[r.id]=!!r.revealed}ALL.log=[];ALL.night=SCENES.some(s=>s.cfg.sky?.start==='night');ALL.weather=startWeather();for(const k in LIGHT)delete LIGHT[k];torch=SCENES[0].cfg.light??1;ALL.grid=gridOn=true;Object.assign(view,{z:1,cx:FW/2,cy:FH/2});viewChanged();resize(true);for(const r of scene.rooms)inRoom(r,()=>r.reset?.());const r0=scene===SCENES[0]?scene.rooms[0]:room;setRoom(r0);ALL.room=r0.id;save();queueMicrotask(()=>{if(scene.rooms.includes(r0))focusRoom(r0)});/* after a DM button, which runs as its own room */if(scene!==SCENES[0])goTo(SCENES[0].id)}

/* ---- frame ----------------------------------------------------------------- */
/* Canonical seven-layer logical scene architecture. Immutable static layers may be composited
   at build time, while independently addressable objects keep their own prepared sprites & state. */
const SCENE_LAYERS=Object.freeze(['terrain','architecture','furniture','interactive','overhead','lighting','fog']);
function layerItems(r,kind){
 const list=r.layers?.[kind];
 return typeof list==='function'?list():(list||[]);
}
function drawSceneLayer(rs,kind){
 for(const r of rs)inRoom(r,()=>{
  for(const item of layerItems(r,kind)){
   if(item.present===false||(typeof item.present==='function'&&!item.present()))continue;
   const x=typeof item.x==='function'?item.x():item.x,y=typeof item.y==='function'?item.y():item.y;
   const sp=item.sprite||('layer:'+kind+':'+item.id);
   const opt={rot:typeof item.rot==='function'?item.rot():item.rot||0,glow:typeof item.glow==='function'?item.glow():item.glow||0,clip:item.clip,scale:item.scale};
   if(item.w&&item.h)draw(sp,x-item.w/2,y-item.h/2,item.w,item.h,opt);
   else put(sp,x,y,opt);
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
 wakeScenePreparation();
 requestFrame();
}
document.addEventListener('visibilitychange',renderingVisibilityChanged);
function frame(ms,clipToPlayer=false){
 const t=ms/1000,dt=Math.max(0,Math.min(.05,t-last));last=now=t;const rs=scene.rooms,c=scene.cfg,each=f=>{for(const r of rs)inRoom(r,()=>f(r))};
 camera();TILES.frame++;const camKey=TILES.on?CAM.join():'';
 // a baked floor's lights() follow a moving mechanism live, then join the bake, unpulsed, once it settles
 const cue=sampledFloor&&clipToPlayer&&rs.some(r=>r.lights&&inRoom(r,()=>r.animating()));
 each(r=>{if(!r.animating||r.animating())r.update?.(t,dt);if(!sampledFloor||!clipToPlayer){r.environmentLights?.(t);r.lights?.(t)}});
 sightFrame();skyFrame(dt);
 let lit=environmentalSample;
 if(sampledFloor&&clipToPlayer){
  if(cue||!lit||lit.geometry!==SIGHT.ver||lit.torch!==torch||lit.view!==camKey){
   each(r=>r.environmentLights?.(t));steadyLights=true;try{each(r=>r.lights?.(t))}finally{steadyLights=false}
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
 const glow=FRAMEGLOW=(c.mapGlow??1.1)*Math.max(.25,torch),key=floorLightKey(ambient,colour,glow)+(TILES.on?'|'+camKey+'|'+TILES.ver:'');
 const sample=sampledFloor&&clipToPlayer&&lit.colours.length?lit:null;
 const pulse=sample ? .5+.3*Math.sin(t*9)+.15*Math.sin(t*18.3)+.05*Math.sin(t*4.1) : null;
 const activeColours=sample?pulseColours(sample,.87+.26*pulse):null;
 if(activeColours)LCa=activeColours;
 beginLit(ambient,colour,occOn());
 const clipped=clipToPlayer&&!overviewNeedsFrame(t)&&clipPlayerPass();
 const bake=sample&&flash===0&&!cue?{sample,pulse,activeColours}:null;
 const paintMap=TILES.on?()=>drawTiles(glow):()=>draw(IMG._map,0,0,FW,FH,{glow});
 if(sample&&!bake)paintMap();
 else drawFloor(TILES.on?TILES:IMG._map,glow,bake?key+'|'+sample.steady:key,clipped,bake,paintMap,[VIEWR[0],VIEWR[1],VIEWR[2]-VIEWR[0],VIEWR[3]-VIEWR[1]]);
 drawSceneLayer(rs,'architecture');
 drawSceneLayer(rs,'furniture');
 each(r=>r.draw?.(t,dt));
 drawSceneLayer(rs,'overhead');
 each(r=>r.drawOverhead?.(t,dt));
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
const viewChanged=()=>{resize();ALL.view={z:view.z,cx:view.cx,cy:view.cy};storeSoon();drawDM();requestFrame()};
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
const hitVisible=o=>(!fogOn()||revealed(o.room))&&visibleAt(o.x,o.y,o.room);
const allHits=()=>scene.rooms.flatMap(r=>inRoom(r,()=>(r.hits?.()||[]).filter(Boolean).map(o=>(o.room=r,o)).filter(hitVisible)));
function find(x,y){
 const hits=allHits();
 for(let i=hits.length-1;i>=0;i--){
  const o=hits[i];
  const inside=o.r?Math.hypot(x-o.x,y-o.y)<=o.r:Math.abs(x-o.x)<=o.w/2&&Math.abs(y-o.y)<=o.h/2;
  if(inside&&visibleAt(x,y,o.room))return o;
 }
 return null;
}
const runHit=(o,f,...a)=>{if(f){requestFrame();return inRoom(o.room,()=>f.apply(o.drag&&f!==o.click?o.drag:o,a))}};
const hit=$('hit'),cur=o=>hit.style.cursor=!o?'default':o.cursor||(o.drag?'grab':o.click?'pointer':'default');
/* right or middle button drags the view; the left button stays with the dungeon */
let panning=null;
hit.onpointerdown=e=>{if(ready&&!dragging&&(e.button===1||e.button===2)){e.preventDefault();panning={x:e.clientX,y:e.clientY,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);hit.style.cursor='move';return}if(!ready||dragging||e.button)return;const[x,y]=pt(e),o=find(x,y);if(!o)return;if(o.room!==room&&!scene.solo){setRoom(o.room);ALL.room=o.room.id;drawDM()}dragging={id:o.id,o,x,y,moved:false,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);if(o.drag)hit.style.cursor='grabbing'};
hit.onpointermove=e=>{if(panning&&e.pointerId===panning.ptr){pan(panning.x-e.clientX,panning.y-e.clientY);panning.x=e.clientX;panning.y=e.clientY;return}if(!ready)return;const[x,y]=pt(e),d=dragging;if(!d){const o=find(x,y);if(HOVER?.id!==o?.id||HOVER?.room!==o?.room.id){environmentalSample=null;requestFrame()}HOVER=o?{room:o.room.id,id:o.id}:null;hoverId=HOVER&&HOVER.room===room.id?HOVER.id:null;cur(o);return}if(e.pointerId!==d.ptr)return;if(!hitVisible(d.o)){hit.onpointercancel();cur(null);return}const dx=x-d.x,dy=y-d.y;if(!d.moved&&Math.hypot(dx,dy)>14){d.moved=true;runHit(d.o,d.o.drag?.start)}if(d.moved)runHit(d.o,d.o.drag?.move,dx,dy,x,y)};
hit.onpointerup=e=>{if(panning&&e.pointerId===panning.ptr){panning=null;cur(null);return}const d=dragging;if(!d||e.pointerId!==d.ptr)return;dragging=null;const[x,y]=pt(e),o=find(x,y);if(d.moved&&d.o.drag){const end=hitVisible(d.o)&&visibleAt(x,y,d.o.room);runHit(d.o,end?d.o.drag.end:d.o.drag.cancel,x-d.x,y-d.y,x,y)}else if(o?.id===d.id&&o.room===d.o.room)runHit(d.o,d.o.click,x,y);cur(find(x,y))};
hit.oncontextmenu=e=>e.preventDefault();
addEventListener('wheel',e=>{if(!started)return;e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
hit.onpointercancel=()=>{panning=null;const d=dragging;dragging=null;if(d?.moved)runHit(d.o,d.o.drag?.cancel)};
$('clue').onclick=hideClue;$('bFull').onclick=full;$('bGrid').onclick=()=>setGrid(!gridOn);$('bFit').onclick=fitMap;$('bDM').onclick=openDM;
let idle;addEventListener('pointermove',()=>{for(const t of['tools','dmtool'])$(t).classList.add('on');clearTimeout(idle);idle=setTimeout(()=>{for(const t of['tools','dmtool'])$(t).classList.remove('on')},2200)});
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='d'&&e.shiftKey)openDM();else if(k==='i'&&e.shiftKey&&DIAG){const r=BDB_DIAG.report();console.log('BDB_DIAG',JSON.stringify(r,null,2));say('Diagnostics logged to console')}else if(k==='f')full();else if(k==='g'&&ready)setGrid(!gridOn);else if(k==='escape')hideClue();else if(k==='0')fitMap();else if(k==='+'||k==='=')zoomAt(1.25);else if(k==='-')zoomAt(.8);else if(k.startsWith('arrow')&&started){const s=innerWidth*.15,d={arrowleft:[-s,0],arrowright:[s,0],arrowup:[0,-s],arrowdown:[0,s]}[k];pan(...d)}else if(k==='enter'||k===' ')begin()});
addEventListener('resize',()=>{resize();requestFrame()});

/* ---- DM window --------------------------------------------------------------------
   room.dm() supplies legacy content and btn() actions. Structured authoring may also
   use dmStatus, dmNotes and dmHandouts (strings or room callbacks returning strings). */
let DM=null,DMROOM=null,CONFIRM=false,dmRowsKey='',dmRows;
const btn=(c,t,on=false,k='')=>'<button type="button" data-c="'+(DMROOM?DMROOM+'>':'')+c+'" class="bdb-button bdb-ghost '+(on?'on ':'')+k+'">'+t+'</button>';
const dmEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dmPrefsKey=()=>'bdb-dm:sections:'+CFG.id;
const dmWhere=f=>(f.name||CFG.title)+(f.where===undefined?(f.level<0?' (underground)':''):(f.where?' ('+f.where+')':''));
const dmSections=[
 ['status','Dungeon status',true],['floors','Floor selection',true],['display','Player display',true],
 ['environment','Environment',false],['map','Entire Map and room visibility',true],
 ['objects','Interactive objects',false],['r','Puzzles and mechanisms',true],
 ['notes','Adventure notes',true],['clues','Clues and handouts',false],
 ['l','DM log',true],['session','Session management',false]
];
function openDM(){
 if(!ready)return;if(DM&&!DM.closed){DM.focus();return}
 DM=window.open('','_blank','popup,width=900,height=940');
 if(!DM){say('Pop-up blocked. Allow pop-ups for this page.');return}
 const d=DM.document;d.title='DM Screen: '+CFG.title;d.head.innerHTML='<style>'+$('dmcss').textContent+'</style>';
 d.body.className='bdb-dm';
 let prefs={};try{prefs=JSON.parse(localStorage.getItem(dmPrefsKey()))||{}}catch{}
 OV=false;OVH=null;dmRowsKey='';
 d.body.innerHTML='<header class="bdb-header"><span class="bdb-badge">DM</span><div><h1 class="bdb-title">'+dmEscape(CFG.title)+'</h1><div class="bdb-meta" id="dm-floor"></div></div><img class="bdb-watermark" src="'+$('dmmark').textContent.trim()+'" alt="" width="44" height="44"></header><main class="bdb-stack bdb-scroll">'+dmSections.map(([id,title,open])=>{
  let content='';
  if(id==='display')content='<label><span id="tl">Light level</span><input id="torch" type="range" min="0" max="1.3" step=".05"></label><div id="display-actions"></div>';
  if(id==='map')content='<div id="ovb"></div><div id="ov" hidden><canvas id="ovc"></canvas><p id="ovk"></p></div><div id="room-visibility"></div>';
  return '<details class="bdb-panel" id="section-'+id+'"'+((prefs[id]??open)?' open':'')+'><summary class="bdb-section">'+title+'<span class="bdb-caret" aria-hidden="true"></span></summary><div class="bdb-panel-body" id="'+(id==='display'?'p':id)+'">'+content+'</div></details>';
 }).join('')+'</main>';
 for(const [id] of dmSections){
  const section=d.getElementById('section-'+id);
  section.addEventListener('toggle',()=>{
   prefs[id]=section.open;
   try{localStorage.setItem(dmPrefsKey(),JSON.stringify(prefs))}catch{}
   if(id==='map'&&section.open&&OV){OVT=-1;requestFrame()}
  });
 }
 const oc=d.getElementById('ovc');
 const hoverOverview=id=>{if(OVH!==id){OVH=id;OVT=-1;requestFrame()}};
 oc.onmousemove=e=>{const r=ovRoom(e,oc);hoverOverview(r?.id??null);oc.style.cursor=r&&fogOn()?'pointer':'default'};oc.onmouseleave=()=>hoverOverview(null);
 DM.addEventListener('resize',()=>{OVT=-1;requestFrame()});
 d.addEventListener('visibilitychange',()=>{OVT=-1;renderingVisibilityChanged()});
 oc.onclick=e=>{const r=ovRoom(e,oc);if(r&&fogOn()){command(r.id+'>fog');OVT=-1}};
 d.body.onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;
  if(b.dataset.c==='@object'){const r=scene.rooms.find(r=>r.id===b.dataset.room);
   if(r){const o=inRoom(r,()=>(r.hits?.()||[]).find(o=>o&&String(o.id)===b.dataset.object));
    if(o?.click&&hitVisible({...o,room:r}))runHit({...o,room:r},o.click,o.x,o.y)}
   drawDM();
  }else command(b.dataset.c);
 };
 d.body.oninput=e=>{if(e.target.id==='torch'){LIGHT[scene.id]=torch=+e.target.value;storeSoon();OVT=-1;requestFrame()}};
 drawDM();
}
const CORE={...CORE_SKY,overview(){OV=!OV;OVT=-1;requestFrame()},fog(){ALL.seen[room.id]=!ALL.seen[room.id];save()},floor:i=>goTo(SCENES[i].id),resetfloor:resetFloor,fit:fitMap,grid:()=>setGrid(!gridOn),hideclue:hideClue,reset:resetRoom,resetall(a){CONFIRM=a===undefined;if(a==='yes')resetAll()},room:i=>goTo(CFG.rooms[i].id)};
function command(s){const i=s.indexOf('>'),r=i<0?room:CFG.rooms.find(x=>x.id===s.slice(0,i)),[c,...a]=s.slice(i+1).split(':');inRoom(r,()=>{const f=r.commands?.[c]||CORE[c];if(!f)throw Error('Unknown DM command: '+c);f(...a.map(v=>v!==''&&!isNaN(v)?+v:v))});drawDM()}
const dmRendered=new WeakMap();
function dmUpdate(node,html){
 if(dmRendered.get(node)===html)return;
 const d=node.ownerDocument,active=d.activeElement,focused=node.contains(active);
 const controls=()=>[...node.querySelectorAll('button,input,select,textarea,a[href],summary')];
 const identity=e=>JSON.stringify([e.id,e.dataset.c,e.dataset.room,e.dataset.object,e.getAttribute('name'),e.tagName,e.matches('summary')?e.textContent:null]);
 const focusIndex=focused?controls().indexOf(active):-1;
 const opened=new Map([...node.querySelectorAll('details')].map(e=>[e.querySelector('summary')?.textContent,e.open]));
 node.innerHTML=html;dmRendered.set(node,html);
 for(const e of node.querySelectorAll('details')){const title=e.querySelector('summary')?.textContent;if(opened.has(title))e.open=opened.get(title)}
 if(focusIndex>=0){
  const next=controls(),match=next.find(e=>identity(e)===identity(active)&&!e.disabled);
  (match||next[focusIndex]||node.closest('details')?.querySelector('summary'))?.focus({preventScroll:true});
 }
}
const dmGroup=(r,html)=>html?'<article>'+(!scene.solo&&scene.rooms.length>1?'<h3>'+dmEscape(r.name||r.id)+'</h3>':'')+html+'</article>':'';
const dmPlainText=value=>String(value??'').replace(/\s+/g,' ').trim();
function dmAuthored(d,r){
 const result={status:'',puzzles:'',notes:'',clues:''};
 const content=(field,key)=>{const value=typeof r[field]==='function'?r[field]():r[field];if(value)result[key]+=value};
 content('dmStatus','status');content('dmNotes','notes');content('dmHandouts','clues');
 const legacy=r.dm?.();
 if(legacy){
  const t=d.createElement('template');t.innerHTML=legacy;
  let group='puzzles',leading=true;
  for(const node of t.content.childNodes){
   if(!node.textContent.trim()&&!node.querySelector?.('img'))continue;
   const tag=node.nodeName;
   const text=dmPlainText(node.textContent);
   const title=/^H[1-6]$/.test(tag);
   if(title){group=/clue|handout|inscription/i.test(text)?'clues':'puzzles';leading=false}
   const clue=node.matches?.('[data-c]')&&/(?:^|>)(?:clue|handout)(?::|$)/i.test(node.dataset.c);
   const status=leading&&tag==='DIV'&&!node.querySelector('[data-c]')&&
    (node.querySelector('b,.ok,.no')||/^[^:]{1,32}: .{1,80}$/.test(text));
   result[clue?'clues':status?'status':group]+=node.outerHTML??dmEscape(text);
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
 const d=DM.document,g=id=>d.getElementById(id);if(!g('r'))return;
 const main=d.querySelector('main'),scroll=main.scrollTop,visibilityScroll=g('room-visibility').scrollTop,logScroll=g('l').querySelector('ol')?.scrollTop;
 const hide=(node,value)=>{if(node.hidden!==value)node.hidden=value};
 const section=(id,html)=>{hide(g('section-'+id),!html);dmUpdate(g(id),html)};
 const floors=!!CFG.floors,many=scene.rooms.length>1;
 const subtitle=floors?(scene.cfg.name===CFG.title&&CFG.subtitle?CFG.subtitle:dmWhere(scene.cfg)):CFG.rooms.length>1?room.name||room.id:CFG.subtitle||'';
 if(g('dm-floor').textContent!==subtitle)g('dm-floor').textContent=subtitle;
 section('floors',SCENES.length>1?(floors?SCENES.map((s,i)=>btn('floor:'+i,dmEscape(dmWhere(s.cfg)),s===scene)):CFG.rooms.map((r,i)=>btn('room:'+i,dmEscape(r.name||r.id),r===room))).join(''):'');
 dmUpdate(g('display-actions'),btn('fit','Fit map',view.z===1)+btn('grid',gridOn?'Hide grid':'Show grid'));
 const lightLabel=floors&&SCENES.length>1?'Light on '+scene.cfg.name:'Light level';
 if(g('tl').textContent!==lightLabel)g('tl').textContent=lightLabel;
 if(d.activeElement!==g('torch')&&+g('torch').value!==torch)g('torch').value=torch;
 section('environment',anySky()?btn('daynight:'+(ALL.night?'day':'night'),ALL.night?'Night':'Day',ALL.night)+'<br>'+Object.entries(SKY.WEATHERS).map(([k,n])=>btn('weather:'+k,n,ALL.weather===k)).join(''):'');
 hide(g('section-map'),!(ovOn()||fogOn()));
 dmUpdate(g('ovb'),ovOn()?btn('overview',OV?'Close Entire Map':'Entire Map',OV):'');
 hide(g('ov'),!(OV&&ovOn()));
 const legend=fogOn()?'Solid outline: revealed. Dashed outline: concealed. Click a room to reveal or conceal it.':'Players can see every room on this floor.';
 if(g('ovk').textContent!==legend)g('ovk').textContent=legend;
 dmUpdate(g('room-visibility'),fogOn()?scene.rooms.map(r=>btn(many?r.id+'>fog':'fog',dmEscape(r.name||r.id)+' · '+(revealed(r)?'Revealed':'Concealed'),revealed(r))).join(''):'');
 const rowsKey=JSON.stringify([scene.id,room.id,ALL.rooms,ALL.seen,ALL.night,ALL.weather,torch]);
 if(rowsKey!==dmRowsKey){
  const rows={status:'',objects:'',puzzles:'',notes:'',clues:''};
  for(const r of scene.rooms)inRoom(r,()=>{
   DMROOM=many?r.id:null;
  try{
   const authored=dmAuthored(d,r);
   for(const k of Object.keys(authored))rows[k]+=dmGroup(r,authored[k]);
   const objects=(r.hits?.()||[]).filter(Boolean).map(o=>{
    const label=dmEscape(o.label||String(o.id).replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/[_-]/g,' ').replace(/^./,c=>c.toUpperCase()));
    const enabled=o.click&&hitVisible({...o,room:r});
    return '<div class="object"><span>'+label+'</span>'+(enabled?'<button type="button" class="bdb-button bdb-ghost" data-c="@object" data-room="'+dmEscape(r.id)+'" data-object="'+dmEscape(o.id)+'">Activate</button>':'<small>'+(o.drag?'Drag on player display':o.click?'Concealed':'Selectable')+'</small>')+'</div>';
   }).join('');
   rows.objects+=dmGroup(r,objects);
  }finally{DMROOM=null}
  });
  dmRows=rows;dmRowsKey=rowsKey;
 }
 const rows=dmRows;
 section('status',rows.status);
 section('objects',rows.objects);
 section('r',rows.puzzles);
 section('notes',rows.notes);
 section('clues',rows.clues+($('clue').classList.contains('on')?btn('hideclue','Hide displayed clue'):''));
 const failures=[...PREPARED_STATE.missing,...PREPARED_STATE.errors,...PREPARED_STATE.fallbacks];
 const artworkLog=failures.length?'<ul class="bdb-log bdb-scroll">'+failures.map(({kind,key,reason})=>'<li>'+dmEscape(kind+' | '+key+' | '+reason)+'</li>').join('')+'</ul>':'';
 const logHtml=artworkLog+(ALL.log.length?'<ol class="bdb-log bdb-scroll">'+ALL.log.map(l=>'<li><time>'+dmEscape(l.at)+'</time><span>'+l.html+'</span></li>').join('')+'</ol>':'');
 section('l',logHtml);
 const resets=many?btn('resetfloor','Reset this floor',false,'danger')+scene.rooms.map(r=>btn(r.id+'>reset','Reset '+dmEscape(r.name||r.id),false,'danger')).join(''):btn('reset','Reset this room',false,'danger');
 if(CONFIRM)g('section-session').open=true;
 section('session',resets+(CONFIRM?'<p class="confirm">Reset the whole dungeon? This resets all rooms, visibility, environment and player display settings.</p>'+btn('resetall:yes','Yes, reset the dungeon',false,'danger')+btn('resetall:no','Cancel'):btn('resetall','Reset Dungeon',false,'danger')));
 if(main.scrollTop!==scroll)main.scrollTop=scroll;
 if(g('room-visibility').scrollTop!==visibilityScroll)g('room-visibility').scrollTop=visibilityScroll;
 if(logScroll)g('l').querySelector('ol')?.scrollTo(0,logScroll);
}
addEventListener('pagehide',()=>{clearTimeout(storeT);if(ALL)store();if(DM&&!DM.closed)DM.close()});

/* ---- Entire Map (DM window): the whole current floor with the fog lifted, each room marked revealed or concealed.
   Clicking a room reveals or conceals it. The overview is a snapshot of changes to the floor, not another
   animation loop. Shown only when the current floor has more than one room. */
let OV=false,OVH=null,OVT=-1,OVGeometry=-1,OVSky=-1,OVState='';
const ovOn=()=>!!scene&&scene.rooms.length>1;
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
}
const overviewSky=()=>skyOn()?Math.round(SKY.d*32):0;
function overviewNeedsFrame(t){
 return OV&&DM&&!DM.closed&&!DM.document.hidden&&ovOn()&&DM.document.getElementById('section-map')?.open&&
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
function Dungeon(c){
 initDiag();
 CFG=c.rooms?c:{id:c.id,title:c.title,subtitle:c.subtitle,stateVersion:c.stateVersion,rooms:[{...c,id:'main',name:c.name||c.title}]};
 SCENES=CFG.floors?CFG.floors.map(f=>({id:f.id,cfg:f,rooms:CFG.rooms.filter(r=>r.floor===f.id)})):CFG.rooms.map(r=>({id:r.id,cfg:r,rooms:[r],solo:true}));
 for(const r of CFG.rooms)if(CFG.floors&&!SCENES.some(s=>s.rooms.includes(r)))throw Error(`Room ${r.id} names no floor from floors:[...]`);
 for(const s of SCENES)if(!s.rooms.length)throw Error('Floor '+s.id+' has no rooms');
  setTimeout(async()=>{try{
   await loadArt(ASSETS);load();setupGL();registerLayerSprites();
   if(typeof BDB_COMPILER!=='undefined'&&BDB_COMPILER){ready=true;return}
   const v=ALL.view,first=sceneOf(ALL.room)||SCENES[0],cached=await warmArtworkRead(first,{startup:true});
   loadRoom(ALL.room,cached);P1=prog(PRE.P1);
   if(v){Object.assign(view,v);viewChanged()}ready=true;if(DIAG)DIAG.startupMs=Math.round((performance.now()-DIAG.bootAt)*10)/10;begin();requestFrame();wakeScenePreparation();
  }catch(e){$('ts').textContent='This dungeon could not start: '+e.message;throw e}});
}
