/* Artwork a floor shows again and again is stored once and placed by the runtime: node scripts/stamp-regression.mjs
   Compiles two halls full of furniture, one as a whole script and one large, and checks that what the engine puts together looks as it
   was painted, that it is smaller, that a cut-off picture is painted again on a larger canvas, and that no picture carries a colour profile. */
import fs from 'node:fs';import path from 'node:path';
import {bake} from './bake.mjs';import {launch} from './browser.mjs';import {testArtifacts} from './test-artifacts.mjs';
const shots=testArtifacts('stamps');
let bad=0;const check=(name,ok,note='')=>{console.log((ok?'PASS  ':'FAIL  ')+name+(note?'  ('+note+')':''));if(!ok)bad++};
const hall=(name,w,h,reuse)=>{const dir=path.join(shots,name);fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'dungeon.js'),`const gate=(L,x,y)=>stampArt(L,'gate',x,y,L=>{const p=slab(-70,-20,140,40);dropShadow(L,p,12);stone(L,p,-70,-20,140,40,[130,120,146],{top:230})});
Dungeon({id:'bwb-${name}',title:'Hall',floors:[{id:'w',name:'Hall',level:0,size:[${w},${h}],reuse:${reuse},ambient:[.6,.6,.6],paint:L=>{flagstones(L,box(0,0,FW,FH),{x:0,y:0,w:FW,h:FH});
 walls(L,[[[90,90],[FW-90,90],[FW-90,FH-90],[90,FH-90],[90,90]],[[FW/2,90],[FW/2,FH-400]]]);
 for(let y=240;y<FH-200;y+=240)for(let x=240;x<FW-200;x+=240){if(Math.abs(x-FW/2)<150)continue;const n=x/240+y/240&3;if(n===0)place(L,'crate',x,y);else if(n===1)place(L,'urn',x,y);else if(n===2)place(L,'rubble',x,y,{rot:.7});else gate(L,x,y)}}}],
 rooms:[{id:'hall',name:'Hall',floor:'w',area:[60,60,600,600],revealed:true,state:()=>({}),paint(){}}]});`);return dir};
const bytes=p=>p.blobs.reduce((n,u)=>n+(u.length-u.indexOf(',')-1)*.75,0);
async function floor(name,w,h){
 const out=path.join(shots,name+'.html'),{prepared}=await bake(hall(name,w,h,true),out,{quiet:true,cacheAs:'stamp-'+name}),{prepared:plain}=await bake(hall(name+'-plain',w,h,false),path.join(shots,name+'-plain.html'),{quiet:true,cacheAs:'stamp-'+name+'-plain'});
 const S=prepared.stamps?.w,own=Object.entries(prepared.records).filter(([,r])=>r.b).map(([id])=>id);
 check(name+': repeated artwork is stored once and placed',S?.pics.length>4&&S.ops.length>S.pics.length*3&&own.length>0,S&&S.pics.length+' pictures, '+S.ops.length+' placements, '+own.length+' floor pictures');
 check(name+': smaller than painting each one',bytes(prepared)<bytes(plain)*.75,Math.round(bytes(prepared)/1024)+' KB instead of '+Math.round(bytes(plain)/1024)+' KB');
 check(name+': reuse:false stores no stamps',!plain.stamps);
 check(name+': no picture carries a colour profile',prepared.blobs.every(u=>!Buffer.from(u.slice(u.indexOf(',')+1),'base64').includes('ICCP')));
 const d=await launch(out,{shots});
 try{
  const r=JSON.parse(await d.ev(`(async()=>{
   const sc=SCENES[0],entry=makeSceneEntry(sc),worst={a:99,m:99},ids=${JSON.stringify(own.filter((_,i)=>i%Math.ceil(own.length/6)===0))};
   const pixels=(img,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);return x.getImageData(0,0,w,h).data};
   for(const id of ids){const rec=PREPARED_ART.records[id],[x,y,q]=rec.at;let px;
    if(id.startsWith('tile/'))px=withSceneArt(sc,entry,false,()=>paintArea(x,y,rec.w/q,rec.h/q,q,false,TILES.M));
    else{const L=withSceneArt(sc,entry,false,()=>buildFloor(sc));px={a:L.a.getImageData(0,0,rec.w,rec.h),m:L.m.getImageData(0,0,rec.w,rec.h)}}
    const got=await readPreparedArtwork(artworkKey(...id.split('/'))),w=rec.w>>1,h=rec.h>>1;
    for(const c of 'am'){const s=document.createElement('canvas');s.width=rec.w;s.height=rec.h;s.getContext('2d').putImageData(px[c],0,0);
     const g=pixels(got[c],w,h),p=pixels(s,w,h);let e=0,n=0;for(let i=0;i<p.length;i++)if(i%4!==3){e+=(p[i]-g[i])**2;n++}worst[c]=Math.min(worst[c],10*Math.log10(65025*n/e))}}
   reusable('tooSmall',{n:1,box:20,make:L=>dropShadow(L,circle(0,0,30),12)});const v=variant('tooSmall',{},0);
   return JSON.stringify({worst,grown:v.box[2]>=60&&v.sbox[2]>=60,issues:[...PREPARED_STATE.missing,...PREPARED_STATE.errors]})})()`));
  check(name+': put together as it was painted',r.worst.a>30&&r.worst.m>29,'worst '+r.worst.a.toFixed(1)+' dB colour, '+r.worst.m.toFixed(1)+' dB relief');
  check(name+': nothing missing or damaged',!r.issues.length,JSON.stringify(r.issues));
  check(name+': artwork larger than its declared box is not cut off',r.grown);
  await d.shot(name);
 }finally{await d.close()}
}
await Promise.all([floor('small',1920,1080),floor('large',3840,3072)]);
console.log(bad?bad+' FAILED':'ALL PASS');process.exit(bad?1:0);
