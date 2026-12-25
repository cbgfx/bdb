// Large floors (engine/tiles.js): built from scripts/fixtures/scale.mjs and played in a real browser.
// Proves that tiles join without seams, repaint identically, stay inside their memory budget, and that fog,
// doors and a puzzle spanning the floor work whatever is loaded. Run by all.mjs.
import fs from'node:fs';import os from'node:os';import path from'node:path';import{build}from'./build.mjs';import{launch,sleep}from'./browser.mjs';import{scaleFixture}from'./fixtures/scale.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-build-tiles-'));let bad=0;
const check=(n,ok,i='')=>{if(!ok)bad++;console.log((ok?'PASS  ':'FAIL  ')+n+(ok?'':'   '+i))};
// a moved view counts from the next frame, which is late on a busy computer
const idleTiles=d=>d.ev(`new Promise((r,reject)=>{const t=performance.now();requestFrame();requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(f,30)));function f(){
 const q=tileLevel(),in_=!TILES.on||!q||tilesIn(q,VIEWR,0).every(([x,y])=>TILES.map.has(tileKey(TILES.sc.id,q,x,y)));   // a busy computer may not have begun yet
 if(in_&&!TILES.timer&&!TILES.loading&&!TILES.paint)return r();
 if(performance.now()-t>30000)return reject(Error('Tile queue did not settle'));
 setTimeout(f,50)
}})`);
try{
 // a standard-sized floor stays whole
 {const d=await launch(build(scaleFixture(4,root)).out);await d.ev('begin()');await sleep(800);
  check('a floor no larger than 1920 x 1080 is painted whole',await d.ev('!TILES.on&&!!IMG._map&&FW===1920&&FH===1080'));
  const near=JSON.parse(await d.ev(`(()=>{const at=(x,y)=>{const b=$('hit').getBoundingClientRect();return pt({clientX:b.left+x/FW*b.width,clientY:b.top+y/FH*b.height})};
   Object.assign(view,{z:3,cx:900,cy:500});viewChanged();frame(5000);const zoomed={span:VIEWR[2]-VIEWR[0],pixels:gl.canvas.width*gl.canvas.height,at:at(950,520)};
   fitMap();frame(5100);return JSON.stringify({zoomed,whole:[...VIEWR],size:[gl.canvas.width,gl.canvas.height],at:at(950,520),error:gl.getError()})})()`));
  check('zoomed in, it is drawn in the detail of the window, at no more pixels',near.zoomed.span<=960&&near.zoomed.pixels<=1920*1080&&near.whole.join()==='0,0,1920,1080'&&near.size.join()==='1920,1080'&&!near.error,JSON.stringify(near));
  check('the pointer meets the same point of the map either way',[near.zoomed.at,near.at].every(([x,y])=>Math.abs(x-950)<.01&&Math.abs(y-520)<.01));
  check('no errors on the whole floor',!d.errors.length,d.errors.join(' | '));await d.close()}
 // a window larger than 1080p: the canvases hold no more pixels than 1920 x 1080, and clicks still land
 {const d=await launch(build(scaleFixture(16,root)).out,{width:2560,height:1440});await d.ev('begin()');await sleep(800);
  const c=JSON.parse(await d.ev(`JSON.stringify(['gl','fx','grid','fog'].map(id=>[$(id).width,$(id).height,$(id).clientWidth]).concat([[innerWidth,innerHeight,TILES.on]]))`));
  check('on a 2560 x 1440 window the tiled floor\'s canvases stay within the pixels of 1920 x 1080',c[4][2]&&c.slice(0,4).every(([w,h,cw])=>w*h<=1920*1080&&cw===2560),JSON.stringify(c));
  await d.ev(`(()=>{const r=CFG.rooms.find(r=>r.id==='u0');view.z=zoomMax()/2;view.cx=r.area[0]+400;view.cy=r.area[1]+180;viewChanged()})()`);await sleep(400);
  await d.tap('e');await sleep(1200);check('a click on a door lands where it is drawn on the larger window',(await d.stateOf('u0')).e===true);
  check('no errors on the larger window',!d.errors.length,d.errors.join(' | '));await d.close()}
 const d=await launch(build(scaleFixture(32,root)).out);await d.ev('begin()');await sleep(800);
 const s0=JSON.parse(await d.ev(`JSON.stringify({on:TILES.on,base:[TILES.base.w,TILES.base.h],qb:TILES.qb,walls:SIGHT.walls.length,max:maxTex,FW,FH})`));
 check('a larger floor is tiled, with a low-resolution map no more than 2048 pixels across',s0.on&&Math.max(...s0.base)<=Math.min(2048,s0.max),JSON.stringify(s0));
 check('the low-resolution pass records every wall',s0.walls>=32*8,s0.walls);
 // the same tile painted twice, and inside a larger piece, is identical
 const same=JSON.parse(await d.ev(`(()=>{const q=2,U=TILES.T/q,a=TILES.A/q,px=L=>[L.a.data,L.m.data],crop=(im,s,n)=>{const o=new Uint8ClampedArray(n*n*4);for(let y=0;y<n;y++)o.set(im.data.subarray(((s+y)*im.width+s)*4,((s+y)*im.width+s+n)*4),y*n*4);return o};
  const out=[];for(const[ix,iy]of[[3,2],[7,4],[12,1]]){const x=ix*U,y=iy*U,A=px(paintArea(x-a,y-a,U+2*a,U+2*a,q)),B=px(paintArea(x-a,y-a,U+2*a,U+2*a,q)),big=paintArea(x-U,y-U,U*3,U*3,q);
   const C=[big.a,big.m].map(im=>crop(im,U*q-TILES.A,TILES.T+2*TILES.A));let again=0,seam=0;const n=TILES.T+2*TILES.A;
   for(let k=0;k<2;k++)for(let yy=TILES.A;yy<n-TILES.A;yy++)for(let xx=TILES.A;xx<n-TILES.A;xx++)for(let c=0;c<4;c++){const i=(yy*n+xx)*4+c;again=Math.max(again,Math.abs(A[k][i]-B[k][i]));seam=Math.max(seam,Math.abs(A[k][i]-C[k][i]))}
   out.push([again,seam])}return JSON.stringify(out)})()`));
 check('a tile painted again is identical, pixel for pixel',same.every(([a])=>a===0),JSON.stringify(same));
 // a few edge pixels may round differently on canvases of different sizes, or when reusable artwork is drawn (references/large-floors.md): up to 6/255 is invisible
check('a tile matches the same ground painted as one larger piece (no seams)',same.every(([,s])=>s<=6),JSON.stringify(same));
 // navigation at full detail: budget holds, old tiles are freed and come back the same
 await d.ev(`(()=>{for(const r of scene.rooms)ALL.seen[r.id]=true;save()})()`);
 let over=0,maxBytes=0;const B=await d.ev('TILES.budget');
 for(let k=0;k<2;k++)for(const[fx,fy]of[[.1,.15],[.5,.15],[.9,.15],[.9,.85],[.5,.85],[.1,.85],[.5,.5]]){
  await d.ev(`(()=>{view.z=zoomMax();view.cx=FW*${fx};view.cy=FH*${fy};viewChanged()})()`);await sleep(60);await idleTiles(d);
  const b=await d.ev('TILES.bytes');maxBytes=Math.max(maxBytes,b);if(b>B)over++}
 const st=JSON.parse(await d.ev(`JSON.stringify({painted:TILES.painted,held:TILES.map.size,level:tileLevel()})`));
 check('tile memory never exceeds the budget while travelling the floor',!over&&maxBytes>0,`${maxBytes} > ${B}`);
 check('tiles out of sight are freed and painted again when needed',st.level===2&&st.painted>st.held*1.5,JSON.stringify(st));
 // a finished tile is kept losslessly: read back, it is exactly the pixels that were painted
 const kept=JSON.parse(await d.ev(`new Promise(async r=>{const t0=performance.now();while(!TILES.kept.size&&performance.now()-t0<10000)await new Promise(f=>setTimeout(f,100));
  const kept=TILES.kept.size;if(!kept)return r(JSON.stringify({codec:TILES.codec,kept:0}));const q=2,U=TILES.T/q,a=TILES.A/q,P=paintArea(3*U-a,2*U-a,U+2*a,U+2*a,q);   // keep a tile just painted, and read it back
  TILES.kept.delete('__test');keepTile('__test',P);while(!TILES.kept.has('__test')&&performance.now()-t0<20000)await new Promise(f=>setTimeout(f,50));const e=TILES.kept.get('__test');TILES.kept.delete('__test');TILES.keptBytes-=e.bytes;
  let diff=0;for(const k of['a','m']){const bm=await createImageBitmap(e[k],{premultiplyAlpha:'none',colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);const g=x.getImageData(0,0,c.width,c.height).data;for(let i=0;i<g.length;i++)diff=Math.max(diff,Math.abs(g[i]-P[k].data[i]))}
  r(JSON.stringify({codec:TILES.codec,kept,MB:Math.round(TILES.keptBytes/1048576),budgetMB:TILES.keptBudget/1048576,diff}))})`));
 check('finished tiles are kept as lossless images, colour and material identical to painting them',kept.kept>0&&kept.diff===0&&kept.MB<=kept.budgetMB,JSON.stringify(kept));
 const back=JSON.parse(await d.ev(`(async()=>{const go=(fx,fy)=>{view.z=zoomMax()/2;view.cx=FW*fx;view.cy=FH*fy;viewChanged()},idle=()=>new Promise((f,reject)=>{const start=performance.now();(function w(){
 if(!TILES.timer&&!TILES.loading&&!TILES.paint)return f();
 if(performance.now()-start>30000)return reject(Error('Tile queue did not settle'));
 setTimeout(w,30)
 })()});
  go(.1,.15);await new Promise(f=>setTimeout(f,200));await idle();await new Promise(f=>setTimeout(f,1500));
  for(const t of TILES.map.values())freeSprite(t);TILES.map.clear();TILES.bytes=0;   // as if travel had pushed them all out of GPU memory
  const p0=TILES.painted,u0=TILES.reused,t0=performance.now();TILES.ver++;requestFrame();await new Promise(f=>setTimeout(f,150));await idle();
  return JSON.stringify({painted:TILES.painted-p0,reused:TILES.reused-u0,fillMs:Math.round(performance.now()-t0),reuseMs:Math.round(Math.max(...TILES.reuseMs.slice(-20)))})})()`));
 check('returning to a place shows its kept tiles without painting them again',back.reused>0&&back.painted===0,JSON.stringify(back));
 // state does not depend on residency: a lever far from the sealed chamber, fog, a door
 await d.ev(`(()=>{view.z=zoomMax()/2;view.cx=300;view.cy=300;viewChanged()})()`);await sleep(60);await idleTiles(d);
 await d.ev(`(()=>{ALL.seen['u31']=false;save()})()`);
 await d.tap('lever');await sleep(1500);
 check('the lever lights the far seal while its chamber is not loaded',(await d.stateOf('u31')).seal===true);
 check('fog is kept apart from tiles: the far chamber stays concealed',await d.ev(`!revealed(CFG.rooms.find(r=>r.id==='u31'))`));
 await d.ev(`(()=>{ALL.seen['u31']=true;save();const r=CFG.rooms.find(r=>r.id==='u31');view.cx=r.area[0]+240;view.cy=r.area[1]+180;viewChanged()})()`);await sleep(60);await idleTiles(d);await sleep(1200);
 check('arriving at the far chamber shows its lit seal',await d.ev(`environmentalSample?.positions.some((v,i)=>i%3===0&&Math.abs(v-(CFG.rooms.find(r=>r.id==='u31').area[0]+240))<1)`));
 await d.ev(`(()=>{const r=CFG.rooms.find(r=>r.id==='u0');view.cx=r.area[0]+400;view.cy=r.area[1]+180;viewChanged()})()`);await sleep(60);await idleTiles(d);
 await d.tap('e');await sleep(1200);check('clicking a door on a tiled floor works',(await d.stateOf('u0')).e===true);
 // at rest the floor is drawn from the lit cache
 const idle=await d.idle();check('a tiled floor at rest is not rendered continuously or shaded again',idle.still,JSON.stringify(idle));
 // everything in view at once: lights are chosen, not dropped with a warning
 await d.ev('fitMap()');await sleep(500);check('the fitted map chooses among more lights than the shader takes, without a warning',await d.ev('environmentalSample.radii.length>NL')&&!d.errors.some(e=>/lights/.test(e)),d.errors.join(' | '));
 // the DM's Entire Map
 if(await d.openDM()){
  if(!await d.ev('OV'))await d.dm('overview');
  else await d.dmEv(`document.querySelector('[data-tab="map"]')?.click()`);
  await sleep(1200);
  const ov=JSON.parse(await d.dmEv(`(()=>{const c=document.getElementById('ovc'),x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let lit=0;for(let i=0;i<x.length;i+=4)if(x[i]+x[i+1]+x[i+2]>60)lit++;return JSON.stringify([c.width,c.height,lit/(x.length/4)])})()`));
  check('the Entire Map shows the whole tiled floor from the low-resolution map',ov[0]>0&&ov[0]<=s0.base[0]&&ov[2]>.2,JSON.stringify(ov));
  // it is redrawn when the floor changes, then rests
  const reads=ms=>d.ev(`new Promise(r=>{let n=0;const o=overviewPixels;overviewPixels=(...a)=>{n++;return o(...a)};setTimeout(()=>{overviewPixels=o;r(n)},${ms})})`);
  check('the open Entire Map is not redrawn while nothing changes',await reads(1500)===0);
  const after=reads(3500);await d.tap('e');const redraws=await after;
  check('closing a door redraws the Entire Map once, after it has settled',redraws===1,redraws);await sleep(1500);
  check('the Entire Map rests again once the door has settled',await reads(1200)===0);
  await d.dm('overview')}
 else check('the DM window opens, so the Entire Map is tested',false,'openDM failed')
 // a hidden player page paints no tiles, and carries on when shown again
 await d.ev(`(()=>{view.z=zoomMax();view.cx=FW*.3;view.cy=FH*.7;viewChanged()})()`);await sleep(10);
 const hid=JSON.parse(await d.ev(`new Promise(r=>{
  Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});
  const completed=()=>TILES.painted+TILES.reused,n=completed();
  for(const t of TILES.map.values())freeSprite(t);
  TILES.map.clear();TILES.bytes=0;TILES.ver++;
  TILES.movedAt=0;TILES.lastView=VIEWR.join();clearTimeout(TILES.timer);TILES.timer=0;pumpTiles();wantTiles();
  setTimeout(()=>{const a=completed()-n;delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
   const end=performance.now()+5000;
   (function wait(){if(completed()>n||performance.now()>=end)r(JSON.stringify([a,completed()-n]));else setTimeout(wait,50)})();
  },700)})`));
 check('a hidden player page loads no tiles and resumes painting or restoring them once shown',hid[0]===0&&hid[1]>0,JSON.stringify(hid));
 // a light that grows where it stands gets a new shadow area
 const grow=JSON.parse(await d.ev(`(()=>{const r=CFG.rooms.find(r=>r.id==='u5'),x=r.area[0]+300,y=r.area[1]+240,seen=[],o=lightPoly;lightPoly=(a,b,c)=>{seen.push(c);return o(a,b,c)};
  const LP=new Float32Array(NL*3),LR=new Float32Array(NL);LP[0]=x;LP[1]=y;try{for(const rad of[100,200]){LR[0]=rad;occUpdate(LP,LR)}}finally{lightPoly=o}OCC.keys=[];requestFrame();return JSON.stringify(seen)})()`));
 check('a light that grows without moving gets a new shadow area on a tiled floor',grow.length===2&&grow[1]>=200,JSON.stringify(grow));
 // Changing floors frees the active view's detail textures while retaining the prepared overview.
 await d.ev(`(()=>{window.__old=[TILES.base.a,TILES.base.m,...[...TILES.map.values()].flatMap(t=>[t.a,t.m])]})()`);await d.ev(`goTo('l')`);await sleep(800);
 check('changing floors frees detail tiles and keeps the prepared overview',await d.ev(`
  TILES.sc.id==='l'&&__old.length>2&&__old.slice(0,2).every(t=>gl.isTexture(t))&&__old.slice(2).every(t=>!gl.isTexture(t))`));
 check('no errors or warnings on the tiled floor',!d.errors.length,d.errors.join(' | '));
 await d.close();
}finally{fs.rmSync(root,{recursive:true,force:true})}
console.log(bad?`\n${bad} FAILED`:'\nALL PASS (large floors)');process.exit(bad?1:0);
