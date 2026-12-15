/* ============================================================================
   CORE  (engine/core.js): state, dice, persistence, input, DM window, loop.
   A dungeon calls Dungeon({...}) once. See references/engine-api.md.
   ========================================================================== */
let CFG,room,S,ALL,IMG={},now=0,torch=1,gridOn=true,hoverId=null,dragging=null,started=false,ready=false;
const anim={};                                  // transient visual values, never saved
const die=n=>{const b=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(b);while(b[0]>=m);return b[0]%n+1};
/* roll('3d8+2') or roll(3,8) -> {dice, mod, total, text} */
function roll(a,n){let c=a,mod=0;if(typeof a==='string'){const m=a.replace(/\s/g,'').match(/^(\d*)d(\d+)([+-]\d+)?$/i);if(!m)throw Error('Bad dice: '+a);c=+(m[1]||1);n=+m[2];mod=+(m[3]||0)}const d=Array.from({length:c},()=>die(n)),total=d.reduce((x,y)=>x+y,0)+mod;return{dice:d,mod,total,text:`${c}d${n}${mod?(mod>0?'+':'')+mod:''} [${d.join(', ')}] = <b>${total}</b>`}}
/* ease towards a goal, independent of frame rate */
const approach=(v,goal,speed,dt)=>v+(goal-v)*(1-Math.exp(-dt*speed));

/* ---- saved state --------------------------------------------------------- */
const KEY=()=>`bdb:${CFG.id}:v${CFG.stateVersion||1}`;
function save(){try{localStorage.setItem(KEY(),JSON.stringify(ALL))}catch{}drawDM()}
function load(){let a=null;try{a=JSON.parse(localStorage.getItem(KEY()))}catch{}ALL={room:CFG.rooms[0].id,rooms:{},log:[]};for(const r of CFG.rooms)ALL.rooms[r.id]=Object.assign(r.state(),a?.rooms?.[r.id]);if(a){if(CFG.rooms.some(r=>r.id===a.room))ALL.room=a.room;ALL.log=a.log||[]}}
/* private note for the DM window: damage, saves, hidden events. Never shown to players. */
function dmLog(html){ALL.log.unshift({room:room.id,html,at:new Date().toTimeString().slice(0,5)});ALL.log.length=Math.min(ALL.log.length,40);save()}

/* ---- timers that a reset or room change always cancels -------------------- */
const timers=new Set();
function later(ms,fn){const id=setTimeout(()=>{timers.delete(id);fn()},ms);timers.add(id);return id}
const cancel=id=>{clearTimeout(id);timers.delete(id)};
const cancelAll=()=>{timers.forEach(clearTimeout);timers.clear()};

/* ---- player messages and readable objects --------------------------------- */
let sayT;function say(t){clearTimeout(sayT);$('say').classList.toggle('on',!!t);if(t){$('say').textContent=t;sayT=setTimeout(()=>$('say').classList.remove('on'),6000)}}
/* look: 'stone' | 'parchment' | 'metal' | a class from dungeon.css */
function showClue(lines,look='stone'){const c=$('clue');c.className='on '+look;c.firstElementChild.innerHTML=[].concat(lines).map(t=>`<p>${t}</p>`).join('')+'<small>TOUCH TO CLOSE</small>'}
const hideClue=()=>$('clue').classList.remove('on');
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
const quiet=()=>{cancelAll();dragging=null;parts=[];rings.length=0;say('');hideClue();$('nums').innerHTML=''};
function loadRoom(id){
 quiet();hoverId=null;room=CFG.rooms.find(r=>r.id===id)||CFG.rooms[0];ALL.room=room.id;S=ALL.rooms[room.id];
 for(const k in IMG)freeSprite(IMG[k]);IMG={};
 IMG._map=sprite(buildMap(room));IMG._shadow=sprite(paintShadow());
 for(const[k,f]of Object.entries(room.sprites||{})){reseed(40);IMG[k]=sprite(f())}
 for(const k in anim)delete anim[k];room.enter?.();resize(true);save();
}
/* move to another room through a fade */
let moving=false;function goTo(id){if(moving||!CFG.rooms.some(r=>r.id===id))return;moving=true;$('fade').classList.add('on');setTimeout(()=>{loadRoom(id);$('fade').classList.remove('on');moving=false},750)}
function resetRoom(){quiet();ALL.rooms[room.id]=S=room.state();ALL.log=ALL.log.filter(l=>l.room!==room.id);room.reset?.();save()}
function resetAll(){quiet();for(const r of CFG.rooms)ALL.rooms[r.id]=r.state();ALL.log=[];S=ALL.rooms[room.id];room.reset?.();save();if(room!==CFG.rooms[0])goTo(CFG.rooms[0].id)}

/* ---- frame ----------------------------------------------------------------- */
let last=0;
function frame(ms){
 requestAnimationFrame(frame);const t=ms/1000,dt=Math.max(0,Math.min(.05,t-last));last=now=t;
 room.update?.(t,dt);room.lights?.(t);
 gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
 beginLit(.78+.22*torch+(anim.flash||0)*1.2,typeof room.ambient==='function'?room.ambient(t):room.ambient||[.43,.4,.52]);
 draw(IMG._map,0,0,W,H,{glow:(room.mapGlow??1.1)*Math.max(.25,torch)});
 room.draw?.(t,dt);
 const k=fx.canvas.width/W;fx.setTransform(k,0,0,k,0,0);fx.globalAlpha=1;fx.globalCompositeOperation='source-over';fx.clearRect(0,0,W,H);fx.globalCompositeOperation='lighter';
 room.fx?.(t,dt);drawParts(dt);
}

/* ---- presentation: fit, zoom, pan, physical scale ------------------------------
   view.z multiplies the fitted size (1 = whole map on screen). view.cx/cy = map point at the screen centre.
   With view.inch, one grid square is one inch on the player screen. The screen's diagonal, in inches,
   is entered once in the DM window and kept for every dungeon on this computer. */
let scale=1,fit=1;const view={z:1,cx:W/2,cy:H/2,inch:false};
const SCREEN='bdb:screen-inches',screenInches=()=>+localStorage.getItem(SCREEN)||0;
const perInch=()=>screenInches()?Math.hypot(screen.width,screen.height)/screenInches():0;   // CSS pixels in one inch
function resize(force){
 fit=Math.min(innerWidth/W,innerHeight/H);if(view.inch&&perInch())view.z=perInch()/((room?.grid?.size)||60)/fit;scale=fit*view.z;
 const half=(n,size)=>n*scale<=size?n/2:null,keep=(v,n,size)=>half(n,size)??clamp(v,size/2/scale,n-size/2/scale);
 view.cx=keep(view.cx,W,innerWidth);view.cy=keep(view.cy,H,innerHeight);
 $('stage').style.transform=`translate(${innerWidth/2-view.cx*scale}px,${innerHeight/2-view.cy*scale}px) scale(${scale})`;document.documentElement.style.setProperty('--fit',fit);
 const r=scale*devicePixelRatio,q=Math.max(1,Math.min(2,view.z===1?r:Math.ceil(r*4)/4)),w=Math.round(W*q),h=Math.round(H*q),n=$('gl').width!==w;if(n)for(const id of['gl','fx','grid']){$(id).width=w;$(id).height=h}if(room&&(n||force===true))drawGrid(q)}
const viewChanged=()=>{resize();drawDM()};
/* zoom by factor f around a point of the window (default: its centre) */
function zoomAt(f,px=innerWidth/2,py=innerHeight/2){const x=view.cx+(px-innerWidth/2)/scale,y=view.cy+(py-innerHeight/2)/scale;view.inch=false;view.z=clamp(view.z*f,Math.min(1,view.z),4);const s=fit*view.z;view.cx=x-(px-innerWidth/2)/s;view.cy=y-(py-innerHeight/2)/s;viewChanged()}
const pan=(dx,dy)=>{view.cx+=dx/scale;view.cy+=dy/scale;viewChanged()};          // in window pixels
function fitMap(){Object.assign(view,{z:1,cx:W/2,cy:H/2,inch:false});viewChanged()}
function inchSquares(){if(perInch()){view.inch=true;viewChanged()}}
function drawGrid(q){const c=$('grid').getContext('2d');c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,H);
 if(gridOn){const g=room.grid||{},s=g.size||60,ox=(g.x||0)%s,oy=(g.y||0)%s;for(const path of[].concat(g.area?g.area():box(0,0,W,H))){c.save();c.clip(path);c.beginPath();for(let x=ox;x<=W;x+=s){c.moveTo(x,0);c.lineTo(x,H)}for(let y=oy;y<=H;y+=s){c.moveTo(0,y);c.lineTo(W,y)}c.strokeStyle=g.color||'#0000007a';c.lineWidth=1.6;c.stroke();c.restore()}}
 c.save();room.labels?.(c);c.restore()}
/* engraved map lettering, for room.labels(c) */
function mapLabel(c,s,x,y,o={}){c.font=`bold ${o.size||25}px "Palatino Linotype",Georgia,serif`;c.textAlign='center';c.lineWidth=7;c.lineJoin='miter';c.strokeStyle='#09060cd9';c.fillStyle=o.color||'#d9bd88';c.letterSpacing=(o.spacing??7)+'px';c.strokeText(s,x,y);c.fillText(s,x,y)}
function setGrid(v){gridOn=v;resize(true);drawDM()}
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
function begin(){if(started||!ready)return;started=true;$('title').classList.add('off');room.begin?.()}

/* ---- input ---------------------------------------------------------------------
   room.hits() returns objects, later ones on top:
     {id, x, y, r}  or  {id, x, y, w, h}   (x,y = centre)
     click(x,y)   drag:{start(), move(dx,dy,x,y), end(dx,dy,x,y), cancel()}   cursor
   With both click and drag, a movement under 14 units counts as a click. */
const pt=e=>{const b=$('hit').getBoundingClientRect();return[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]};
function find(x,y){const h=(room.hits?.()||[]).filter(Boolean);for(let i=h.length;i--;){const o=h[i];if(o.r?Math.hypot(x-o.x,y-o.y)<=o.r:Math.abs(x-o.x)<=o.w/2&&Math.abs(y-o.y)<=o.h/2)return o}return null}
const hit=$('hit'),cur=o=>hit.style.cursor=!o?'default':o.cursor||(o.drag?'grab':o.click?'pointer':'default');
/* right or middle button drags the view; the left button stays with the dungeon */
let panning=null;
hit.onpointerdown=e=>{if(ready&&!dragging&&(e.button===1||e.button===2)){e.preventDefault();panning={x:e.clientX,y:e.clientY,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);hit.style.cursor='move';return}if(!ready||dragging||e.button)return;const[x,y]=pt(e),o=find(x,y);if(!o)return;dragging={id:o.id,o,x,y,moved:false,ptr:e.pointerId};hit.setPointerCapture(e.pointerId);if(o.drag)hit.style.cursor='grabbing'};
hit.onpointermove=e=>{if(panning&&e.pointerId===panning.ptr){pan(panning.x-e.clientX,panning.y-e.clientY);panning.x=e.clientX;panning.y=e.clientY;return}if(!ready)return;const[x,y]=pt(e),d=dragging;if(!d){const o=find(x,y);hoverId=o?o.id:null;cur(o);return}if(e.pointerId!==d.ptr)return;const dx=x-d.x,dy=y-d.y;if(!d.moved&&Math.hypot(dx,dy)>14){d.moved=true;d.o.drag?.start?.()}if(d.moved)d.o.drag?.move?.(dx,dy,x,y)};
hit.onpointerup=e=>{if(panning&&e.pointerId===panning.ptr){panning=null;cur(null);return}const d=dragging;if(!d||e.pointerId!==d.ptr)return;dragging=null;const[x,y]=pt(e);if(d.moved&&d.o.drag)d.o.drag.end?.(x-d.x,y-d.y,x,y);else if(d.o.click&&find(x,y)?.id===d.id)d.o.click(x,y);cur(find(x,y))};
hit.oncontextmenu=e=>e.preventDefault();
addEventListener('wheel',e=>{if(!started)return;e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
hit.onpointercancel=()=>{panning=null;const d=dragging;dragging=null;if(d?.moved)d.o.drag?.cancel?.()};
$('clue').onclick=hideClue;$('bFull').onclick=full;$('bGrid').onclick=()=>setGrid(!gridOn);$('bFit').onclick=fitMap;$('title').onclick=begin;
let idle;addEventListener('pointermove',()=>{$('tools').classList.add('on');clearTimeout(idle);idle=setTimeout(()=>$('tools').classList.remove('on'),2200)});
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='d'&&e.shiftKey)openDM();else if(k==='f')full();else if(k==='g'&&ready)setGrid(!gridOn);else if(k==='escape')hideClue();else if(k==='0')fitMap();else if(k==='+'||k==='=')zoomAt(1.25);else if(k==='-')zoomAt(.8);else if(k.startsWith('arrow')&&started){const s=innerWidth*.15,d={arrowleft:[-s,0],arrowright:[s,0],arrowup:[0,-s],arrowdown:[0,s]}[k];pan(...d)}else if(k==='enter'||k===' ')begin()});
addEventListener('resize',resize);

/* ---- DM window --------------------------------------------------------------------
   room.dm() returns HTML. Buttons: btn('command:arg','Label',isOn) -> room.commands.command(arg) */
let DM=null;
const btn=(c,t,on=false,k='')=>`<button data-c="${c}" class="${on?'on':''} ${k}">${t}</button>`;
function openDM(){
 if(!ready)return;if(DM&&!DM.closed){DM.focus();return}
 DM=window.open('','_blank','popup,width=900,height=940');
 if(!DM){say('Pop-up blocked. Allow pop-ups for this page.');return}
 const d=DM.document;d.title='DM Screen: '+CFG.title;d.head.innerHTML='<style>'+$('dmcss').textContent+'</style>';
 d.body.innerHTML='<div id="r"></div><h2>Player screen</h2><div id="p"></div><div id="v"></div><label>Light level <input id="torch" type="range" min="0" max="1.3" step=".05"></label><br><label>Player screen size <input id="inch" type="number" min="5" max="200" step=".5" style="width:5em"> inches, measured corner to corner (for 1-inch squares)</label><h2>DM log (only you see this)</h2><div id="l"></div>';
 d.getElementById('torch').value=torch;d.getElementById('inch').value=screenInches()||'';
 d.getElementById('inch').onchange=e=>{const v=+e.target.value;if(v>0)localStorage.setItem(SCREEN,v);else localStorage.removeItem(SCREEN);viewChanged()};
 d.body.onclick=e=>{const b=e.target.closest('[data-c]');if(b)command(b.dataset.c)};
 d.body.oninput=e=>{if(e.target.id==='torch')torch=+e.target.value};
 drawDM();
}
const CORE={fit:fitMap,zoomin:()=>zoomAt(1.25),zoomout:()=>zoomAt(.8),pan:(x,y)=>pan(x*innerWidth*.15,y*innerHeight*.15),inch:inchSquares,grid:()=>setGrid(!gridOn),hideclue:hideClue,reset:resetRoom,resetall:resetAll,room:i=>goTo(CFG.rooms[i].id)};
function command(s){const[c,...a]=s.split(':'),f=room.commands?.[c]||CORE[c];if(!f)throw Error('Unknown DM command: '+c);f(...a.map(v=>v!==''&&!isNaN(v)?+v:v));drawDM()}
function drawDM(){
 if(!DM||DM.closed||!room)return;const g=i=>DM.document.getElementById(i);if(!g('r'))return;
 const many=CFG.rooms.length>1;
 g('r').innerHTML=`${many?`<div>${CFG.rooms.map((r,i)=>btn('room:'+i,r.name||r.id,r===room)).join('')}</div>`:''}<h1>${room.name||CFG.title}</h1>${room.dm?.()||''}`;
 g('p').innerHTML=btn('grid',gridOn?'Hide grid':'Show grid')+btn('hideclue','Hide clue')+btn('reset','Reset this room',false,'danger')+(many?btn('resetall','Reset whole dungeon',false,'danger'):'');
 const sq=Math.round(scale*((room.grid?.size)||60));
 g('v').innerHTML=btn('fit','Fit map',view.z===1&&!view.inch)+btn('zoomout','&minus;')+btn('zoomin','+')+btn('pan:-1:0','&#9664;')+btn('pan:0:-1','&#9650;')+btn('pan:0:1','&#9660;')+btn('pan:1:0','&#9654;')+(perInch()?btn('inch','1-inch squares',view.inch):'')+`<small>one square = ${sq} px${perInch()?`, ${(sq/perInch()).toFixed(2)} in`:''}</small>`;
 g('l').innerHTML=ALL.log.map(l=>`<div class="log"><small>${l.at}</small> ${l.html}</div>`).join('')||'Nothing yet.';
}
addEventListener('pagehide',()=>{if(DM&&!DM.closed)DM.close()});

/* ---- start -------------------------------------------------------------------------- */
function Dungeon(c){
 CFG=c.rooms?c:{id:c.id,title:c.title,subtitle:c.subtitle,stateVersion:c.stateVersion,rooms:[{...c,id:'main',name:c.name||c.title}]};
 $('tt').textContent=CFG.title;$('ts').textContent=CFG.subtitle||'';
 setTimeout(async()=>{try{await loadArt(ASSETS);load();setupGL();loadRoom(ALL.room);ready=true;$('title').classList.add('ready');requestAnimationFrame(frame)}catch(e){$('ts').textContent='This dungeon could not start: '+e.message;throw e}},60);
}
