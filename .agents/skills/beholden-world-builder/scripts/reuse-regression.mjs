// Reusable artwork (engine/reuse.js): proves that a floor painted whole is untouched, that variants are made only for
// what a dungeon places and stay few, that placing one never shifts the random sequence, that a turned piece keeps its
// shadow below and to the right, that ground textures meet across tiles, and that it is faster. Run by all.mjs.
import fs from'node:fs';import os from'node:os';import path from'node:path';import{fileURLToPath}from'node:url';import{build}from'./build.mjs';import{launch,sleep}from'./browser.mjs';
import{scaleFixture}from'./fixtures/scale.mjs';import{wildFixture}from'./fixtures/wild.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),root=fs.mkdtempSync(path.join(os.tmpdir(),'bwb-build-reuse-'));let bad=0;
const check=(n,ok,i='')=>{if(!ok)bad++;console.log((ok?'PASS  ':'FAIL  ')+n+(ok?'':'   '+i))};
// average paint time of a few full-detail tiles; and the worst difference between a tile and the same ground painted as one larger piece
const TILE=`const q=2,U=TILES.T/q,a=TILES.A/q,tileMs=spots=>{let t=0;for(const[fx,fy]of spots){const ix=Math.floor(FW*fx/U),iy=Math.floor(FH*fy/U),s=performance.now();paintArea(ix*U-a,iy*U-a,U+2*a,U+2*a,q);t+=performance.now()-s}return t/spots.length};
 const seam=(ix,iy)=>{const x=ix*U,y=iy*U,A=paintArea(x-a,y-a,U+2*a,U+2*a,q),B=paintArea(x-U,y-U,U*3,U*3,q),n=TILES.T+2*TILES.A,s=U*q-TILES.A;let m=0;
  for(const k of['a','m'])for(let yy=TILES.A;yy<n-TILES.A;yy++)for(let xx=TILES.A;xx<n-TILES.A;xx++)for(let c=0;c<4;c++)m=Math.max(m,Math.abs(A[k].data[(yy*n+xx)*4+c]-B[k].data[((s+yy)*B[k].width+s+xx)*4+c]));return m};`;
try{
 // a floor painted whole, as every dungeon was before: nothing reusable is made
 {const d=await launch(build(path.join(ROOT,'examples/shadow-temple/v1.1'),path.join(root,'temple.html')).out);await d.ev('begin()');await sleep(500);
  check('a floor painted whole makes no reusable artwork',await d.ev('!TILES.on&&REUSE.made===0&&REUSE.sets.size===0&&REUSE.tex.size===0'),await d.ev('REUSE.made'));
  check('no errors on the whole floor',!d.errors.length,d.errors.join(' | '));await d.close()}
 // a large dungeon floor
 {const file=build(scaleFixture(32,root)).out,d=await launch(file);await d.ev('begin()');await sleep(500);
  const s=JSON.parse(await d.ev(`(()=>{const kinds={};let most=0;for(const[k,v]of REUSE.sets){const n=k.split(':')[0];kinds[n]=(kinds[n]||0)+v.filter(Boolean).length;most+=REUSE.kinds[n].n}
   return JSON.stringify({on:TILES.on,kinds,made:REUSE.made,most,MB:REUSE.bytes/1048576})})()`));
  check('a large floor takes its rock, floor, walls and props from reusable variants',s.on&&await d.ev("['flagstones','cobbles'].every(k=>[...REUSE.tex.keys()].some(t=>t.startsWith(k)))")&&['boulder','block','torch','urn','rubble','bones'].every(k=>s.kinds[k]>0),JSON.stringify(s.kinds));
  check('only what the dungeon places is made: no trees, ferns or grass on a dungeon floor',!s.kinds.tree&&!s.kinds.fern&&!s.kinds.bush&&!(await d.ev("[...REUSE.tex.keys()].some(t=>/^(meadow|leaves)/.test(t))")),JSON.stringify(s.kinds));
  check('the library stays a few variants of each kind, made once',s.made<=s.most&&s.made<=160&&s.MB<64,JSON.stringify(s));
  const order=await d.ev(`(()=>{const px=v=>[v.a,v.m].map(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.join()).join('|');
   REUSE.sets.delete(keyOf(REUSE.kinds.rock,'rock',{}));const one=px(variant('rock',{},3));REUSE.sets.delete(keyOf(REUSE.kinds.rock,'rock',{}));variant('rock',{},5);variant('urn',{color:[90,90,90]},2);const two=px(variant('rock',{},3));return one===two})()`);
  check('a variant is the same whichever was made first',order);
  const rnd=JSON.parse(await d.ev(`(()=>{const L=layer(200,200,CPU),o=[];for(const k of['rock','urn','boulder','tree','fern']){reseed(99);for(let i=0;i<4;i++)R();const want=seed;reseed(99);stamp(L,k,100,100,k==='boulder'?{tones:TONE.rock,big:true}:{});o.push([k,seed===want])}return JSON.stringify(o)})()`));
  check('placing a reusable piece always draws exactly four random numbers',rnd.every(([,ok])=>ok),JSON.stringify(rnd));
  const sh=JSON.parse(await d.ev(`(()=>{const o=[];for(const rot of[0,TAU/4,TAU/2,TAU*3/4]){const L=layer(240,240,CPU);stamp(L,'rock',120,120,{v:2,rot});
   const cen=x=>{const d=x.getImageData(0,0,480,480).data;let sx=0,sy=0,n=0;for(let i=3;i<d.length;i+=4)if(d[i]){const p=(i-3)/4;sx+=p%480*d[i];sy+=(p/480|0)*d[i];n+=d[i]}return[sx/n,sy/n]};
   const[ax,ay]=cen(L.a),[mx,my]=cen(L.m);o.push([+(ax-mx).toFixed(1),+(ay-my).toFixed(1)])}return JSON.stringify(o)})()`));
  check('a turned piece keeps its shadow below and to the right',sh.every(([dx,dy])=>dx>.5&&dy>.5),JSON.stringify(sh));
  check('reusable artwork carries its material, so the light still reads its height',await d.ev(`(()=>{const v=variant('urn',{},0),d=v.m.getContext('2d').getImageData(0,0,v.m.width,v.m.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]&&d[i]>150)n++;return n>200})()`));
  const fast=await d.ev(`(()=>{${TILE}return tileMs([[.3,.5],[.7,.5],[.5,.3]])})()`);await d.close();
  const p=await launch(file);   // the same floor, every piece painted
  const slow=await p.ev(`(()=>{TILES.sc.cfg.reuse=false;${TILE}return tileMs([[.3,.5],[.7,.5],[.5,.3]])})()`);await p.close();
  check('a tile of reused artwork paints at least three times faster than painting every piece',fast*3<slow,`${Math.round(fast)} ms against ${Math.round(slow)} ms`)}
 // a large woodland: ground textures and plants
 {const d=await launch(build(wildFixture(root,{w:4096,h:2560})).out);await d.ev('begin()');await sleep(500);
  const s=JSON.parse(await d.ev(`JSON.stringify({on:TILES.on,tex:[...REUSE.tex.keys()].map(k=>k.slice(0,6)),tree:[...REUSE.sets.keys()].some(k=>k.startsWith('tree:'))})`));
  check('a large woodland paints its grass and leaf litter from seamless textures, and its trees from variants',s.on&&s.tex.includes('meadow')&&s.tex.includes('leaves')&&s.tree,JSON.stringify(s));
  const m=JSON.parse(await d.ev(`(()=>{${TILE}return JSON.stringify([[3,2],[8,4],[12,6]].map(([x,y])=>seam(x,y)))})()`));
  check('woodland tiles meet without a seam',m.every(v=>v<=6),JSON.stringify(m));
  check('no errors on the woodland',!d.errors.length,d.errors.join(' | '));await d.close()}
 // reuse:true on a floor painted whole
 {const d=await launch(build(wildFixture(root,{w:1920,h:1080,reuse:true})).out);await d.ev('begin()');await sleep(500);
  check('reuse:true on a floor painted whole uses the reusable artwork',await d.ev('!TILES.on&&REUSE.made>0&&REUSE.tex.size===2'));
  check('no errors with reuse:true',!d.errors.length,d.errors.join(' | '));await d.close()}
}finally{fs.rmSync(root,{recursive:true,force:true})}
console.log(bad?`\n${bad} FAILED`:'\nALL PASS (reusable artwork)');process.exit(bad?1:0);
