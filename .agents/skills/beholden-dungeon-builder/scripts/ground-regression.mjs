/* Ground that repeats (rock, liquids and every floor) is stored once: node scripts/ground-regression.mjs
   Compiles a small woodland, a cave floor and a lake shore, and checks that the stored tiles, put back together by the engine, show
   what the painter paints, that they are much smaller than whole tiles, and that build caches stay out of adventure folders. */
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
import {bake} from './bake.mjs';import {launch} from './browser.mjs';import {cacheFolder,cacheHome} from './incremental.mjs';
import {testArtifacts} from './test-artifacts.mjs';import {wildFixture} from './fixtures/wild.mjs';
const shots=testArtifacts('ground');
let bad=0;const check=(name,ok,note='')=>{console.log((ok?'PASS  ':'FAIL  ')+name+(note?'  ('+note+')':''));if(!ok)bad++};
const cave=path.join(shots,'cave');fs.mkdirSync(cave,{recursive:true});
fs.writeFileSync(path.join(cave,'dungeon.js'),`const HALLS=[box(900,700,700,500),box(2300,1500,500,600)];
Dungeon({id:'bdb-cave',title:'Cave',floors:[{id:'w',name:'Cave',level:-1,size:[3840,3072],ambient:[.6,.6,.6],paint:L=>{boulders(L,{wash:'rgba(10,8,14,.3)'});for(const p of HALLS)caveGround(L,p)}}],
 rooms:[{id:'hall',name:'Hall',floor:'w',area:[900,700,700,500],revealed:true,state:()=>({}),paint(){}}]});`);
// A lake that is nearly all water, and a shore that is half rock.
const [lake,shore]=[['lake',500],['shore',1880]].map(([name,x])=>{const dir=path.join(shots,name);fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'dungeon.js'),`Dungeon({id:'bdb-${name}',title:'Lake',floors:[{id:'w',name:'Lake',level:0,size:[3840,3072],ambient:[.6,.6,.6],paint:L=>{boulders(L);
 liquidGround(L,box(${x},-200,${4180-x},3500),{preset:'water'});liquidGround(L,box(-100,1300,420,420),{preset:'lava',x:-100,y:1300,w:420,h:420})}}],
 rooms:[{id:'shore',name:'Shore',floor:'w',area:[0,0,600,600],revealed:true,state:()=>({}),paint(){}}]});`);return dir});
// every built floor, each laid from its own corner; the same halls again with nothing repeating
const [halls,whole]=[['halls',true],['whole',false]].map(([name,repeat])=>{const dir=path.join(shots,name);fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'dungeon.js'),`const area=(x,y,w,h)=>({x,y,w,h});
Dungeon({id:'bdb-${name}',title:'Halls',floors:[{id:'w',name:'Halls',level:-1,size:[3840,3072],repeat:${repeat},ambient:[.6,.6,.6],paint:L=>{fill(L,box(0,0,FW,FH),'#141016',mat(40));
 flagstones(L,box(61,75,1200,1380),area(61,75,1200,1380));flagstones(L,box(1321,60,1200,1380),area(1321,60,1200,1380));
 cobbles(L,box(2583,60,1200,1380),area(2583,60,1200,1380));planks(L,box(60,1530,1200,1440),area(60,1530,1200,1440));
 planks(L,box(1335,1530,1200,700),{...area(1335,1530,1200,700),dir:'v',board:28});leafLitter(L,box(1335,2300,1200,700),area(1335,2300,1200,700));
 meadow(L,box(2600,1530,1180,1440),area(2600,1530,1180,1440))}}],
 rooms:[{id:'hall',name:'Hall',floor:'w',area:[60,60,600,600],revealed:true,state:()=>({}),paint(){}}]});`);return dir});
async function floor(name,dir,least){
 const out=path.join(shots,name+'.html'),{prepared}=await bake(dir,out,{quiet:true,cacheAs:'ground-'+name});
 const tiles=Object.entries(prepared.records).filter(([id])=>id.startsWith('tile/')),ground=new Set(Object.entries(prepared.records).filter(([id])=>id.startsWith('ground/')).map(([,r])=>r.a)),over=tiles.filter(([,r])=>r.u||ground.has(r.a));
 const size=i=>prepared.blobs[i].length,stored=new Set(Object.values(prepared.records).filter(r=>r!==prepared.records['map/w']).flatMap(r=>[r.a,r.m]));
 const d=await launch(out,{shots});
 try{
  const plain=JSON.parse(await d.ev(`(async()=>{
   const sc=SCENES[0],entry=makeSceneEntry(sc),q=PREPARED_ART.tileLevels.w[0],U=512/q,A=16/q,worst={a:99,m:99};
   const pixels=(img,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);return x.getImageData(0,0,w,h).data};
   const ids=Object.keys(PREPARED_ART.records).filter(id=>id.startsWith('tile/')&&PREPARED_ART.records[id].u);
   for(const id of ids.filter((_,i)=>i%Math.ceil(ids.length/8)===0)){
    const [,,,ix,iy]=id.split('/'),px=withSceneArt(sc,entry,false,()=>paintArea(ix*U-A,iy*U-A,U+2*A,U+2*A,q,false,TILES.M));
    const got=await readPreparedArtwork(artworkKey(...id.split('/')));
    for(const c of 'am'){
     const s=document.createElement('canvas');s.width=s.height=544;s.getContext('2d').putImageData(px[c],0,0);
     const g=pixels(got[c],272,272),p=pixels(s,272,272);let e=0,n=0;for(let i=0;i<p.length;i++)if(i%4!==3){e+=(p[i]-g[i])**2;n++}
     worst[c]=Math.min(worst[c],10*Math.log10(65025*n/e));
    }
   }
   return JSON.stringify({worst,issues:[...PREPARED_STATE.missing,...PREPARED_STATE.errors,...PREPARED_STATE.fallbacks],bytes:0});
  })()`));
  check(name+': most tiles lie over the stored ground',over.length>=tiles.length*least,over.length+' of '+tiles.length);
  check(name+': the engine puts each tile back as it was painted',!over.length||plain.worst.a>30&&plain.worst.m>30,!over.length?'none':'worst '+plain.worst.a.toFixed(1)+' dB colour, '+plain.worst.m.toFixed(1)+' dB material');
  check(name+': nothing missing, damaged or painted instead',!plain.issues.length,JSON.stringify(plain.issues));
  await d.shot(name);
  return {kb:Math.round([...stored].reduce((n,i)=>n+size(i),0)*.75/1024),tiles:tiles.length,over:over.length,mixed:over.filter(([,r])=>r.u?.length>1).length};
 }finally{await d.close()}
}
const [woods,rock,water,mixed,built,unbuilt]=await Promise.all([floor('woods',wildFixture(shots,{w:4608,h:3072}),.6),floor('cave',cave,.9),floor('lake',lake,.9),floor('shore',shore,.9),floor('halls',halls,.9),floor('whole',whole,0)]);
check('one tile can lie over two grounds, rock and water',mixed.mixed>0,mixed.mixed+' tiles');
check('open water costs little',water.kb/water.tiles<8,water.kb+' KB for '+water.tiles+' tiles');
check('rock costs little',rock.kb/rock.tiles<16,rock.kb+' KB for '+rock.tiles+' tiles; one whole rock tile is about 35 KB');
check('built floors cost under a third of whole ones',built.kb*3<unbuilt.kb,built.kb+' KB instead of '+unbuilt.kb+' KB');
check('repeat:false paints and stores a floor whole',!unbuilt.over,unbuilt.over+' tiles over stored ground');
check('grass costs less than whole tiles',woods.kb/woods.tiles<65,woods.kb+' KB for '+woods.tiles+' tiles; one whole grass tile is about 78 KB');
if(!process.env.BDB_CACHE){
 const real=path.join(os.homedir(),'somewhere','my-adventure');
 check('an adventure\'s build cache is kept outside its folder',cacheFolderOf(real).startsWith(cacheHome()));
 check('a copy in the temporary folder keeps its own',cacheFolder(cave)===path.join(path.resolve(cave),'.bdb-cache'));
}
function cacheFolderOf(dir){try{return cacheFolder(dir)}catch(error){assert.fail(error.message)}}
console.log(bad?bad+' FAILED':'ALL PASS repeating ground');process.exit(bad?1:0);
