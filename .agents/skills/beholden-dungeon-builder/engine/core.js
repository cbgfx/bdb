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
function inRoom(r,fn){if(typeof r==='string')r=CFG.rooms.find(x=>x.id===r);if(!r)throw Error('No room called '+r);const was=room;setRoom(r);try{return fn()}finally{if(was&&scene?.rooms.includes(was))setRoom(was)}}   // after a change of floor, stay on the new one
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
const store=()=>{try{localStorage.setItem(KEY(),JSON.stringify(ALL))}catch{}};
function save(){store();drawDM()}
let storeT=0;const storeSoon=()=>{clearTimeout(storeT);storeT=setTimeout(store,200)};   // for zoom, pan and sliders
function load(){let a=null;try{a=JSON.parse(localStorage.getItem(KEY()))}catch{}ALL={room:CFG.rooms[0].id,rooms:{},log:[],seen:{}};for(const r of CFG.rooms){ALL.rooms[r.id]=Object.assign(r.state(),a?.rooms?.[r.id]);ALL.seen[r.id]=a?.seen?.[r.id]??!!r.revealed}ALL.night=a?.night??SCENES.some(s=>s.cfg.sky?.start==='night');ALL.weather=a?.weather??startWeather();ALL.view=a?.view||null;ALL.grid=gridOn=a?.grid??true;for(const k in LIGHT)delete LIGHT[k];Object.assign(LIGHT,a?.light);ALL.light=LIGHT;if(a){if(CFG.rooms.some(r=>r.id===a.room))ALL.room=a.room;ALL.log=a.log||[]}}
/* private note for the DM window: damage, saves, hidden events. Never shown to players. */
function dmLog(html){ALL.log.unshift({room:room.id,html,at:new Date().toTimeString().slice(0,5)});ALL.log.length=Math.min(ALL.log.length,40);save()}

/* ---- timers that a reset or room change always cancels -------------------- */
const timers=new Set();
function later(ms,fn){const r=room,id=setTimeout(()=>{timers.delete(id);inRoom(r,fn)},ms);timers.add(id);return id}
const cancel=id=>{clearTimeout(id);timers.delete(id)};
const cancelAll=()=>{timers.forEach(clearTimeout);timers.clear()};

/* ---- player messages and readable objects --------------------------------- */
let sayT;function say(t){clearTimeout(sayT);$('say').classList.toggle('on',!!t);if(t){$('say').textContent=t;sayT=setTimeout(()=>$('say').classList.remove('on'),6000)}}
/* look: 'stone' | 'parchment' | 'metal' | a class from dungeon.css */
function showClue(lines,look='stone'){const c=$('clue');c.className='on '+look;c.firstElementChild.innerHTML=[].concat(lines).map(t=>`<p>${t}</p>`).join('')+'<small>TOUCH TO CLOSE</small>';drawDM()}
const hideClue=()=>{$('clue').classList.remove('on');drawDM()};
function shake(){const s=$('stage');s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake')}

/* ---- rooms ---------------------------------------------------------------- */
function finishMap(L){const x=L.m;x.setTransform(1,0,0,1,0,0);x.filter='blur(1.6px)';x.drawImage(x.canvas,0,0);x.filter='none';return L}
/* copy the left half of a map, flipped, onto the right half */
function mirrorLeft(L){for(const x of[L.a,L.m]){x.save();x.setTransform(1,0,0,1,0,0);const c=document.createElement('canvas');c.width=W*Q/2;c.height=H*Q;c.getContext('2d').drawImage(x.canvas,0,0);x.translate(W*Q,0);x.scale(-1,1);x.drawImage(c,0,0);x.restore()}}
/* a moving object's artwork, painted around 0,0 */
function spriteLayer(w,h,fn,seedNo){if(seedNo!==undefined)reseed(seedNo);const L=layer(w,h);at(L,w/2,h/2,()=>fn(L));return L}
/* shape for effect(...,{mask}): covers the whole map by default. Returns a sprite function. */
const maskOf=(pathFn,w=W,h=H,soft=3)=>()=>{const c=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')},a=c();a.filter=`blur(${soft}px)`;a.fillStyle='#fff';a.fill(pathFn());return{a,m:c()}};
function paintShadow(){const L=layer(160,160),g=L.a.createRadialGradient(80,80,34,80,80,78);g.addColorStop(0,'#000d');g.addColorStop(.5,'#0007');g.addColorStop(1,'#0000');L.a.fillStyle=g;L.a.fillRect(0,0,160,160);L.m.fillStyle=mat(120);L.m.fillRect(0,0,160,160);return L}
const buildMap=r=>{reseed(r.seed??7);const L=layer(W,H);r.paint(L);return finishMap(L)};
/* a floor's map: the floor's own paint (rock, corridors), then each room in order, each with its own seed */
function buildFloor(sc){if(sc.solo)return buildMap(sc.rooms[0]);reseed(sc.cfg.seed??7);const L=layer(W,H);sc.cfg.paint?.(L);sc.rooms.forEach((r,i)=>{reseed(r.seed??7+i);inRoom(r,()=>r.paint(L))});return finishMap(L)}
const quiet=()=>{cancelAll();dragging=null;parts=[];rings.length=0;say('');hideClue();$('nums').innerHTML=''};
const sceneOf=id=>SCENES.find(s=>s.id===id&&!s.solo)||SCENES.find(s=>s.rooms.some(r=>r.id===id));
function loadRoom(id){
 quiet();HOVER=null;const sc=sceneOf(id)||SCENES[0],first=sc.rooms.find(r=>r.id===id)||sc.rooms[0];
 for(const k in IMGS){for(const n of Object.keys(IMGS[k]))freeSprite(IMGS[k][n]);delete IMGS[k]}if(IMG._map){freeSprite(IMG._map);freeSprite(IMG._shadow)}
 scene=sc;ALL.room=first.id;SIGHT.walls=[];SIGHT.rec=true;let map;try{map=buildFloor(sc)}finally{SIGHT.rec=false}SIGHT.key='';SIGHT.fogKey='';SIGHT.open=null;OCC.keys=[];SKY.key='';SKY.d=ALL.night?0:1;if(skyOn()){skyFrame(60);SKY.flashT=9;SKY.next=1.2}IMG={_map:sprite(map),_shadow:sprite(paintShadow())};const shared=IMG;
 for(const r of sc.rooms){IMGS[r.id]=Object.create(shared);setRoom(r);for(const[k,f]of Object.entries(r.sprites||{})){reseed(40);IMG[k]=sprite(f())}}
 for(const r of sc.rooms){ANIMS[r.id]={};inRoom(r,()=>r.enter?.())}
 setRoom(first);torch=LIGHT[sc.id]??sc.cfg.light??torch;resize(true);save();
}
/* the room the DM window and the tests treat as current */
function focusRoom(r){setRoom(r);ALL.room=r.id;drawDM();save()}
/* goTo(room or floor id): another floor (or a separate room) appears at once, whole; on the same floor only the current room changes */
function goTo(id){
 const sc=sceneOf(id),r=CFG.rooms.find(x=>x.id===id);if(!sc)return;
 if(sc===scene){if(r)focusRoom(r);return}
 loadRoom(id);Object.assign(view,{z:1,cx:W/2,cy:H/2});viewChanged()}
function resetRoom(){quiet();ALL.rooms[room.id]=S=room.state();ALL.seen[room.id]=!!room.revealed;ALL.log=ALL.log.filter(l=>l.room!==room.id);room.reset?.();save()}
const resetFloor=()=>{for(const r of scene.rooms)inRoom(r,resetRoom)};
function resetAll(){quiet();for(const r of CFG.rooms){ALL.rooms[r.id]=r.state();ALL.seen[r.id]=!!r.revealed}ALL.log=[];ALL.night=SCENES.some(s=>s.cfg.sky?.start==='night');ALL.weather=startWeather();for(const k in LIGHT)delete LIGHT[k];torch=SCENES[0].cfg.light??1;ALL.grid=gridOn=true;Object.assign(view,{z:1,cx:W/2,cy:H/2});viewChanged();resize(true);for(const r of scene.rooms)inRoom(r,()=>r.reset?.());const r0=scene===SCENES[0]?scene.rooms[0]:room;setRoom(r0);ALL.room=r0.id;save();queueMicrotask(()=>{if(scene.rooms.includes(r0))focusRoom(r0)});/* after a DM button, which runs as its own room */if(scene!==SCENES[0])goTo(SCENES[0].id)}

/* ---- frame ----------------------------------------------------------------- */
let last=0;
function frame(ms){
 requestAnimationFrame(frame);const t=ms/1000,dt=Math.max(0,Math.min(.05,t-last));last=now=t;const rs=scene.rooms,c=scene.cfg,each=f=>{for(const r of rs)inRoom(r,()=>f(r))};
 each(r=>{r.update?.(t,dt);r.lights?.(t)});sightFrame();skyFrame(dt);
 gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
 const flash=Math.max(...rs.map(r=>ANIMS[r.id]?.flash||0));
 beginLit(.78+.22*torch+flash*1.2,typeof c.ambient==='function'?inRoom(room,()=>c.ambient(t)):c.ambient||[.43,.4,.52],occOn());
 draw(IMG._map,0,0,W,H,{glow:(c.mapGlow??1.1)*Math.max(.25,torch)});
 each(r=>r.draw?.(t,dt));drawWeather(t);
 const k=fx.canvas.width/W;fx.setTransform(k,0,0,k,0,0);fx.globalAlpha=1;fx.globalCompositeOperation='source-over';fx.clearRect(0,0,W,H);fx.globalCompositeOperation='lighter';
 each(r=>r.fx?.(t,dt));drawParts(dt);drawFog(t);
}

/* ---- presentation: fit, zoom, pan, physical scale ------------------------------
   view.z multiplies the fitted size (1 = whole map on screen). view.cx/cy = map point at the screen centre.
   One 5-ft square is 60 units in every dungeon. */
let scale=1,fit=1;const view={z:1,cx:W/2,cy:H/2};
function resize(force){
 fit=Math.min(innerWidth/W,innerHeight/H);scale=fit*view.z;
 const half=(n,size)=>n*scale<=size?n/2:null,keep=(v,n,size)=>half(n,size)??clamp(v,size/2/scale,n-size/2/scale);
 view.cx=keep(view.cx,W,innerWidth);view.cy=keep(view.cy,H,innerHeight);
 $('stage').style.transform=`translate(${innerWidth/2-view.cx*scale}px,${innerHeight/2-view.cy*scale}px) scale(${scale})`;document.documentElement.style.setProperty('--fit',fit);
 const r=scale*devicePixelRatio,q=Math.max(1,Math.min(2,view.z===1?r:Math.ceil(r*4)/4)),w=Math.round(W*q),h=Math.round(H*q),n=$('gl').width!==w;if(n)for(const id of['gl','fx','grid']){$(id).width=w;$(id).height=h}if(room&&(n||force===true))drawGrid(q)}
const viewChanged=()=>{resize();ALL.view={z:view.z,cx:view.cx,cy:view.cy};storeSoon();drawDM()};
/* zoom by factor f around a point of the window (default: its centre) */
function zoomAt(f,px=innerWidth/2,py=innerHeight/2){const x=view.cx+(px-innerWidth/2)/scale,y=view.cy+(py-innerHeight/2)/scale;view.z=clamp(view.z*f,1,4);const s=fit*view.z;view.cx=x-(px-innerWidth/2)/s;view.cy=y-(py-innerHeight/2)/s;viewChanged()}
const pan=(dx,dy)=>{view.cx+=dx/scale;view.cy+=dy/scale;viewChanged()};          // in window pixels
function fitMap(){Object.assign(view,{z:1,cx:W/2,cy:H/2});viewChanged()}
function drawGrid(q){const c=$('grid').getContext('2d');c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,H);
 /* a floor's grid: its own, or else each room's grid, or else each room's area */
 const grids=scene.solo?[room.grid||{}]:scene.cfg.grid?[scene.cfg.grid]:scene.rooms.map(r=>r.grid||(r.area?{area:()=>box(...r.area)}:{}));
 if(gridOn)for(const g of grids){const s=g.size||60,ox=(g.x||0)%s,oy=(g.y||0)%s;for(const path of[].concat(g.area?g.area():box(0,0,W,H))){c.save();c.clip(path);c.beginPath();for(let x=ox;x<=W;x+=s){c.moveTo(x,0);c.lineTo(x,H)}for(let y=oy;y<=H;y+=s){c.moveTo(0,y);c.lineTo(W,y)}c.strokeStyle=g.color||'#0000007a';c.lineWidth=1.6;c.stroke();c.restore()}}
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
const pt=e=>{const b=$('hit').getBoundingClientRect();return[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]};
/* every room of the floor, later rooms on top. Each object remembers its room, and its code runs as that room. */
const allHits=()=>scene.rooms.flatMap(r=>inRoom(r,()=>(r.hits?.()||[]).filter(o=>o&&visibleAt(o.x,o.y)).map(o=>(o.room=r,o))));   // nothing hidden in fog can be touched
function find(x,y){const h=allHits();for(let i=h.length;i--;){const o=h[i];if(o.r?Math.hypot(x-o.x,y-o.y)<=o.r:Math.abs(x-o.x)<=o.w/2&&Math.abs(y-o.y)<=o.h/2)return o}return null}
const runHit=(o,f,...a)=>f&&inRoom(o.room,()=>f.apply(o.drag&&f!==o.click?o.drag:o,a));
const hit=$('hit'),cur=o=>hit.style.cursor=!o?'default':o.cursor||(o.drag?'grab':o.click?'pointer':'default');
/* right or middle button drags the view; the left button stays with the dungeon */
let panning=null;
hit.onpointerdown=e=>{if(ready&&!dragging&&(e.button===1||e.button===2)){e.preventDefault();panning={x:e.clientX,y:e.clientY,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);hit.style.cursor='move';return}if(!ready||dragging||e.button)return;const[x,y]=pt(e),o=find(x,y);if(!o)return;if(o.room!==room&&!scene.solo){setRoom(o.room);ALL.room=o.room.id;drawDM()}dragging={id:o.id,o,x,y,moved:false,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);if(o.drag)hit.style.cursor='grabbing'};
hit.onpointermove=e=>{if(panning&&e.pointerId===panning.ptr){pan(panning.x-e.clientX,panning.y-e.clientY);panning.x=e.clientX;panning.y=e.clientY;return}if(!ready)return;const[x,y]=pt(e),d=dragging;if(!d){const o=find(x,y);HOVER=o?{room:o.room.id,id:o.id}:null;hoverId=HOVER&&HOVER.room===room.id?HOVER.id:null;cur(o);return}if(e.pointerId!==d.ptr)return;const dx=x-d.x,dy=y-d.y;if(!d.moved&&Math.hypot(dx,dy)>14){d.moved=true;runHit(d.o,d.o.drag?.start)}if(d.moved)runHit(d.o,d.o.drag?.move,dx,dy,x,y)};
hit.onpointerup=e=>{if(panning&&e.pointerId===panning.ptr){panning=null;cur(null);return}const d=dragging;if(!d||e.pointerId!==d.ptr)return;dragging=null;const[x,y]=pt(e);if(d.moved&&d.o.drag)runHit(d.o,d.o.drag.end,x-d.x,y-d.y,x,y);else if(d.o.click&&find(x,y)?.id===d.id)runHit(d.o,d.o.click,x,y);cur(find(x,y))};
hit.oncontextmenu=e=>e.preventDefault();
addEventListener('wheel',e=>{if(!started)return;e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
hit.onpointercancel=()=>{panning=null;const d=dragging;dragging=null;if(d?.moved)runHit(d.o,d.o.drag?.cancel)};
$('clue').onclick=hideClue;$('bFull').onclick=full;$('bGrid').onclick=()=>setGrid(!gridOn);$('bFit').onclick=fitMap;$('bDM').onclick=openDM;
let idle;addEventListener('pointermove',()=>{for(const t of['tools','dmtool'])$(t).classList.add('on');clearTimeout(idle);idle=setTimeout(()=>{for(const t of['tools','dmtool'])$(t).classList.remove('on')},2200)});
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='d'&&e.shiftKey)openDM();else if(k==='f')full();else if(k==='g'&&ready)setGrid(!gridOn);else if(k==='escape')hideClue();else if(k==='0')fitMap();else if(k==='+'||k==='=')zoomAt(1.25);else if(k==='-')zoomAt(.8);else if(k.startsWith('arrow')&&started){const s=innerWidth*.15,d={arrowleft:[-s,0],arrowright:[s,0],arrowup:[0,-s],arrowdown:[0,s]}[k];pan(...d)}else if(k==='enter'||k===' ')begin()});
addEventListener('resize',resize);

/* ---- DM window --------------------------------------------------------------------
   room.dm() returns HTML. Buttons: btn('command:arg','Label',isOn) -> room.commands.command(arg) */
let DM=null;
let DMROOM=null,CONFIRM=false;   // CONFIRM: Reset Dungeon waits for Yes                                // set while a room on a floor of several writes its dm(), so its buttons reach it
const btn=(c,t,on=false,k='')=>`<button data-c="${DMROOM?DMROOM+'>'+c:c}" class="${on?'on':''} ${k}">${t}</button>`;
function openDM(){
 if(!ready)return;if(DM&&!DM.closed){DM.focus();return}
 DM=window.open('','_blank','popup,width=900,height=940');
 if(!DM){say('Pop-up blocked. Allow pop-ups for this page.');return}
 const d=DM.document;d.title='DM Screen: '+CFG.title;d.head.innerHTML='<style>'+$('dmcss').textContent+'</style>';
 d.body.innerHTML='<div id="r"></div><h2>Player screen</h2><div id="p"></div><label><span id="tl">Light level</span> <input id="torch" type="range" min="0" max="1.3" step=".05"></label><h2>DM log (only you see this)</h2><div id="l"></div>';
 d.getElementById('torch').value=torch;
 d.body.onclick=e=>{const b=e.target.closest('[data-c]');if(b)command(b.dataset.c)};
 d.body.oninput=e=>{if(e.target.id==='torch'){LIGHT[scene.id]=torch=+e.target.value;storeSoon()}};
 drawDM();
}
const CORE={...CORE_SKY,fog(){ALL.seen[room.id]=!ALL.seen[room.id];save()},floor:i=>goTo(SCENES[i].id),resetfloor:resetFloor,fit:fitMap,grid:()=>setGrid(!gridOn),hideclue:hideClue,reset:resetRoom,resetall(a){CONFIRM=a===undefined;if(a==='yes')resetAll()},room:i=>goTo(CFG.rooms[i].id)};
function command(s){const i=s.indexOf('>'),r=i<0?room:CFG.rooms.find(x=>x.id===s.slice(0,i)),[c,...a]=s.slice(i+1).split(':');inRoom(r,()=>{const f=r.commands?.[c]||CORE[c];if(!f)throw Error('Unknown DM command: '+c);f(...a.map(v=>v!==''&&!isNaN(v)?+v:v))});drawDM()}
function drawDM(){
 if(!DM||DM.closed||!room)return;const g=i=>DM.document.getElementById(i);if(!g('r'))return;
 const many=CFG.rooms.length>1,floors=!!CFG.floors,where=f=>f.name+(f.level<0?' (underground)':'');
 const fogBtn=r=>fogOn()?' '+btn('fog',revealed(r)?'Conceal':'Reveal',revealed(r)):'';
 if(!floors)g('r').innerHTML=`${many?`<div>${CFG.rooms.map((r,i)=>btn('room:'+i,r.name||r.id,r===room)).join('')}</div>`:''}<h1>${room.name||CFG.title}${fogBtn(room)}</h1>${room.dm?.()||''}`;
 else{  // floor buttons only with several floors; then every room of this floor, each with its own controls
  const rows=SCENES.length>1?`<div>${SCENES.map((s,i)=>btn('floor:'+i,where(s.cfg),s===scene)).join('')}</div>`:'';
  g('r').innerHTML=rows+scene.rooms.map(r=>inRoom(r,()=>{DMROOM=scene.rooms.length>1?r.id:null;try{return`<h1>${r.name||r.id}${fogBtn(r)}${scene.rooms.length>1?' '+btn('reset','Reset',false,'danger'):''}</h1>${r.dm?.()||''}`}finally{DMROOM=null}})).join('')}
 if(floors)g('tl').textContent='Light on '+where(scene.cfg);if(DM.document.activeElement!==g('torch'))g('torch').value=torch;
 g('p').innerHTML=(anySky()?btn('daynight:'+(ALL.night?'day':'night'),ALL.night?'Night':'Day')+'<br>'+Object.entries(SKY.WEATHERS).map(([k,n])=>btn('weather:'+k,n,ALL.weather===k)).join('')+'<br>':'')+btn('fit','Fit map',view.z===1)+btn('grid',gridOn?'Hide grid':'Show grid')+($('clue').classList.contains('on')?btn('hideclue','Hide clue'):'')+(floors&&scene.rooms.length>1?btn('resetfloor','Reset this floor',false,'danger'):btn('reset','Reset this room',false,'danger'))+(CONFIRM?`<div class="confirm">Reset the whole dungeon to how it was made? Doors, fog, puzzles, time of day, weather, light, grid and view all go back. ${btn('resetall:yes','Yes, reset the dungeon',false,'danger')}${btn('resetall:no','Cancel')}</div>`:btn('resetall','Reset Dungeon',false,'danger'));
 g('l').innerHTML=ALL.log.map(l=>`<div class="log"><small>${l.at}</small> ${l.html}</div>`).join('')||'Nothing yet.';
}
addEventListener('pagehide',()=>{clearTimeout(storeT);if(ALL)store();if(DM&&!DM.closed)DM.close()});

/* ---- start -------------------------------------------------------------------------- */
function Dungeon(c){
 CFG=c.rooms?c:{id:c.id,title:c.title,subtitle:c.subtitle,stateVersion:c.stateVersion,rooms:[{...c,id:'main',name:c.name||c.title}]};
 SCENES=CFG.floors?CFG.floors.map(f=>({id:f.id,cfg:f,rooms:CFG.rooms.filter(r=>r.floor===f.id)})):CFG.rooms.map(r=>({id:r.id,cfg:r,rooms:[r],solo:true}));
 for(const r of CFG.rooms)if(CFG.floors&&!SCENES.some(s=>s.rooms.includes(r)))throw Error(`Room ${r.id} names no floor from floors:[...]`);
 for(const s of SCENES)if(!s.rooms.length)throw Error('Floor '+s.id+' has no rooms');
  setTimeout(async()=>{try{await loadArt(ASSETS);load();setupGL();const v=ALL.view;loadRoom(ALL.room);P1=prog(PRE.P1);if(v){Object.assign(view,v);viewChanged()}ready=true;begin();requestAnimationFrame(frame)}catch(e){$('ts').textContent='This dungeon could not start: '+e.message;throw e}});
}
