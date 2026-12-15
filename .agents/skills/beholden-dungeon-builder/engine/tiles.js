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
   A tile is painted from the same code and the same random numbers every time (region() in paint.js), so a
   tile painted again looks exactly as before. Rooms, fog, doors and puzzles never depend on which tiles exist.
   ========================================================================== */
const TILES={on:false,sc:null,base:null,plan:null,qb:1,map:new Map(),bytes:0,budget:0,ver:0,timer:0,frame:0,T:512,A:16,M:128,painted:0,baseMs:0,tileMs:[],settle:120,lastView:'',movedAt:0};
let maxTex=0;
/* whole: no larger than the standard floor, and within the GPU's texture limit */
const tiledFloor=(w,h)=>{maxTex=maxTex||gl.getParameter(gl.MAX_TEXTURE_SIZE);return w*h>W*H||Math.max(w,h)*Q>maxTex};
const tileBytes=()=>(TILES.T+2*TILES.A)**2*8;   // colour and material textures, RGBA
/* the canvases of a tiled floor: the window, scaled down to at most the pixels of 1920 x 1080, as whole floors are */
function backingSize(){const k=Math.min(1,Math.sqrt(W*H/(innerWidth*innerHeight)));return[Math.round(innerWidth*k),Math.round(innerHeight*k),k]}
function tileBudget(){const T=TILES.T,k=Math.SQRT2,[bw,bh]=backingSize(),n=(Math.ceil(bw*k/T)+1)*(Math.ceil(bh*k/T)+1);TILES.budget=Math.ceil(n*1.5)*tileBytes()}
/* paint part of the floor at q pixels per unit, with m units more ground around it that is then cut away.
   record: the one full pass that notes where every region() leaves the random numbers */
function paintArea(x,y,w,h,q,record=false,m=TILES.M){
 const P=TILES.plan,was=Q;Q=q;let L;
 try{L=layer(w+2*m,h+2*m,{willReadFrequently:true});for(const c of[L.a,L.m])c.translate(m-x,m-y);Object.assign(L,{view:[x-m,y-m,x+w+m,y+h+m],plan:P,ox:(m-x)*q,oy:(m-y)*q});P.i=0;P.record=record;paintFloor(TILES.sc,L);finishMap(L)}
 finally{Q=was;P.record=false}
 if(!m)return L;
 const cut=c=>{const o=document.createElement('canvas');o.width=Math.round(w*q);o.height=Math.round(h*q);o.getContext('2d').drawImage(c.canvas,-m*q,-m*q);c.canvas.width=0;return o.getContext('2d')};
 return{a:cut(L.a),m:cut(L.m)};
}
function startTiles(sc){
 const B=Math.min(2048,maxTex);let q=Q;while(Math.max(FW,FH)*q>B)q/=2;
 Object.assign(TILES,{on:true,sc,qb:q,plan:{seeds:[],next:[],i:0,record:false},ver:TILES.ver+1});tileBudget();
 const t0=performance.now();TILES.base=Object.assign(sprite(paintArea(0,0,FW,FH,q,true,0)),{q,floor:true});TILES.baseMs=performance.now()-t0;
}
function releaseTiles(){
 clearTimeout(TILES.timer);TILES.timer=0;
 for(const t of TILES.map.values())freeSprite(t);TILES.map.clear();if(TILES.base)freeSprite(TILES.base);
 Object.assign(TILES,{on:false,sc:null,base:null,plan:null,bytes:0});
}
/* tile resolution for the zoom: the nearest power of two to screen pixels per unit; 0 = the low-resolution map is enough */
function tileLevel(){const q=Math.min(Q,2**Math.round(Math.log2(scale*backingSize()[2])));return q>TILES.qb?q:0}
function tilesIn(q,[x0,y0,x1,y1],ring){const U=TILES.T/q,o=[],nx=Math.ceil(FW/U)-1,ny=Math.ceil(FH/U)-1;
 for(let iy=Math.max(0,Math.floor(y0/U)-ring);iy<=Math.min(ny,Math.floor((y1-1e-6)/U)+ring);iy++)for(let ix=Math.max(0,Math.floor(x0/U)-ring);ix<=Math.min(nx,Math.floor((x1-1e-6)/U)+ring);ix++)o.push([ix,iy]);return o}
/* called for the floor pass of a frame; a tile not painted yet shows the low-resolution map in its place */
function drawTiles(glow){
 const q=tileLevel();if(!q){draw(TILES.base,0,0,FW,FH,{glow});return}
 const U=TILES.T/q,a=TILES.A/q;
 for(const[ix,iy]of tilesIn(q,VIEWR,0)){const x=ix*U,y=iy*U,clip=[x,y,x+U,y+U],t=TILES.map.get(q+':'+ix+':'+iy);
  if(t){t.seen=TILES.frame;draw(t,x-a,y-a,U+2*a,U+2*a,{glow,clip})}else{draw(TILES.base,0,0,FW,FH,{glow,clip});wantTiles()}}
}
const wantTiles=()=>{if(TILES.on&&!TILES.timer&&!document.hidden)TILES.timer=setTimeout(pumpTiles,0)};   // a hidden player page paints nothing; its next frame asks again
/* paint one tile, then free what the budget no longer allows; wait while the view is moving, as one tile can take half a second on a slow machine */
function pumpTiles(){
 TILES.timer=0;const q=tileLevel();if(!TILES.on||!q||document.hidden)return;
 const v=VIEWR.join(),now=performance.now();if(v!==TILES.lastView){TILES.lastView=v;TILES.movedAt=now}
 if(now-TILES.movedAt<TILES.settle){TILES.timer=setTimeout(pumpTiles,TILES.settle/2);return}
 const key=([ix,iy])=>q+':'+ix+':'+iy,U=TILES.T/q,cx=(VIEWR[0]+VIEWR[2])/2,cy=(VIEWR[1]+VIEWR[3])/2,near=(a,b)=>Math.hypot((a[0]+.5)*U-cx,(a[1]+.5)*U-cy)-Math.hypot((b[0]+.5)*U-cx,(b[1]+.5)*U-cy);
 const vis=tilesIn(q,VIEWR,0),ring=tilesIn(q,VIEWR,1),onScreen=new Set(vis.map(key)),near1=new Set(ring.map(key));
 let next=vis.filter(t=>!TILES.map.has(key(t))).sort(near)[0];const visible=!!next;
 if(!next){   // paint ahead only into spare budget, or in place of tiles that are neither on screen nor next to it
  if(TILES.bytes+tileBytes()>TILES.budget&&![...TILES.map.keys()].some(k=>!near1.has(k)))return;
  next=ring.filter(t=>!TILES.map.has(key(t))).sort(near)[0];if(!next)return;
 }
 const[ix,iy]=next,a=TILES.A/q,t0=performance.now(),t=Object.assign(sprite(paintArea(ix*U-a,iy*U-a,U+2*a,U+2*a,q)),{q,floor:true,seen:TILES.frame});TILES.tileMs.push(performance.now()-t0);if(TILES.tileMs.length>200)TILES.tileMs.shift();
 TILES.map.set(key(next),t);TILES.bytes+=tileBytes();TILES.painted++;
 const keep=visible?onScreen:near1;
 while(TILES.bytes>TILES.budget){let old=null;for(const[k,v]of TILES.map)if(!keep.has(k)&&(!old||v.seen<old[1].seen))old=[k,v];if(!old)break;freeSprite(old[1]);TILES.map.delete(old[0]);TILES.bytes-=tileBytes()}
 if(visible){TILES.ver++;requestFrame()}
 wantTiles();
}
/* the Entire Map of a large floor: the low-resolution map, lit, with every room's moving pieces, read back once */
const OVI=document.createElement('canvas');
function overviewPixels(cw,ch,t){
 const fb=gl.createFramebuffer(),tx=floorTexture(cw,ch),was=CAM,scissor=gl.isEnabled(gl.SCISSOR_TEST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
 gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,cw,ch);gl.clear(gl.COLOR_BUFFER_BIT);
 const px=new Uint8Array(cw*ch*4);
 try{CAM=[0,0,2/FW,2/FH];gl.useProgram(P1.p);gl.uniform1f(P1.u.occ,0);   // the masks cover only the player's view
  draw(TILES.base,0,0,FW,FH,{glow:FRAMEGLOW});for(const r of scene.rooms)inRoom(r,()=>r.draw?.(t,0));
  gl.readPixels(0,0,cw,ch,gl.RGBA,gl.UNSIGNED_BYTE,px)}
 finally{CAM=was;gl.useProgram(P1.p);gl.uniform1f(P1.u.occ,occOn()?1:0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.canvas.width,gl.canvas.height);if(scissor)gl.enable(gl.SCISSOR_TEST);gl.deleteFramebuffer(fb);gl.deleteTexture(tx)}
 if(OVI.width!==cw||OVI.height!==ch){OVI.width=cw;OVI.height=ch}
 const x=OVI.getContext('2d'),img=x.createImageData(cw,ch),row=cw*4;
 for(let y=0;y<ch;y++){img.data.set(px.subarray((ch-1-y)*row,(ch-y)*row),y*row)}for(let i=3;i<img.data.length;i+=4)img.data[i]=255;
 x.putImageData(img,0,0);return OVI;
}
