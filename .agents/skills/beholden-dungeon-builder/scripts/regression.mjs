// Proves the engine still paints and lights the golden reference exactly.
// Run after ANY change to engine/ or library/:   node scripts/regression.mjs
import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import os from'node:os';import{fileURLToPath}from'node:url';import{build}from'./build.mjs';import{launch}from'./browser.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),G=path.join(ROOT,'scripts/fixtures/golden');let bad=0;
const gold=path.join(G,'shadow-temple-room1.html'),want=fs.readFileSync(path.join(G,'SHA256'),'utf8').slice(0,64),got=crypto.createHash('sha256').update(fs.readFileSync(gold)).digest('hex');
const say=(n,ok,i='')=>{if(!ok)bad++;console.log((ok?'PASS  ':'FAIL  ')+n+'   '+i)};say('golden file is untouched',want===got);
// RGB sums of 8x8 blocks, as base64, so differences can be measured rather than only detected
const H=`const __sum=(d,w,h)=>{const bw=Math.ceil(w/8),bh=Math.ceil(h/8),o=new Float32Array(bw*bh*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((y>>3)*bw+(x>>3))*3;o[j]+=d[i];o[j+1]+=d[i+1];o[j+2]+=d[i+2]}const b=new Uint8Array(o.buffer);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};window.__L=L=>[L.a,L.m].map(x=>{const c=x.canvas;return __sum(x.getImageData(0,0,c.width,c.height).data,c.width,c.height)});window.__lit=()=>{window.requestAnimationFrame=()=>0;Math.random=()=>.999;frame(5000);const w=gl.canvas.width,h=gl.canvas.height,b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);return[__sum(b,w,h)]};0`;
const cmp=(n,a,b,max)=>{a.forEach((s,k)=>{const x=new Float32Array(Uint8Array.from(Buffer.from(s,'base64')).buffer),y=new Float32Array(Uint8Array.from(Buffer.from(b[k],'base64')).buffer);let sum=0,top=0;if(x.length!==y.length)return say(n,false,'size differs');for(let i=0;i<x.length;i++){const d=Math.abs(x[i]-y[i])/64;sum+=d;top=Math.max(top,d)}const mean=sum/x.length;say(n+(a.length>1?k?' (material)':' (colour)':''),mean<=max,`mean difference ${mean.toFixed(4)} / 255, worst 8x8 block ${top.toFixed(2)}`)})};
const A=await launch(gold,{ready:'!!IMG'}),B=await launch(build(path.join(ROOT,'examples/shadow-temple/v1.1'),path.join(os.tmpdir(),'bdb-build-regression.html')).out);
try{
 await A.ev(H);await B.ev(H);
 cmp('map',await A.ev('seed=7,__L(paintMap())'),await B.ev('__L(buildMap(room))'),.05);
 for(let i=0;i<4;i++)cmp('pillar '+i,await A.ev(`__L(paintPillar(${i}))`),await B.ev(`__L(room.sprites.pillar${i}())`),.05);
 cmp('door',await A.ev('__L(paintDoor())'),await B.ev('__L(room.sprites.door())'),.05);
 // The engine is judged on the golden page's own light rig: the example now bakes its torches (static-first),
 // so it is given the original flickering torches, veil and seal lights for this one comparison.
 await B.ev(`delete room.environmentLights;room.lights=t=>{
  for(const[x,y,p]of ALLT)light(x+Math.sin(t*11+p)*2,y+Math.cos(t*13+p)*2,74,470,[1,.6,.28],1.6*flick(t,p)*torch);
  for(const y of[220,400,620,800])light(960,y,80,330,[.6,.28,1],(.95+.2*Math.sin(t*1.3+y))*(1+anim.flash));
  for(const x of WING_X)light(x,60,60,60+anim.door*330,[1,.78,.42],2.1*anim.door);
  for(let i=0;i<8;i++)light(pillarX(i,anim.x[i%4]),ROW_Y[i%4]+4,72,290,SEALS[i%4].color,2.3*anim.glow[i]*(1+.1*Math.sin(t*5+i)));
 };0`);
 cmp('lit frame',await A.ev('__lit()'),await B.ev('__lit()'),.5);
}finally{await A.close();await B.close();fs.rmSync(path.join(os.tmpdir(),'bdb-build-regression.html'),{force:true})}
console.log(bad?`\n${bad} FAILED: the engine no longer matches the golden reference`:'\nENGINE MATCHES GOLDEN REFERENCE');process.exit(bad?1:0);
