import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from './build.mjs';
import {launch} from './browser.mjs';
import {testArtifacts} from './test-artifacts.mjs';
import {scaleFixture} from './fixtures/scale.mjs';

const fixtures=fileURLToPath(new URL('./fixtures/',import.meta.url));
const output=testArtifacts('resources');
console.log('Artifacts:',output);
const until=(d,condition)=>d.ev(`new Promise((resolve,reject)=>{
 const end=performance.now()+20000;
 (function poll(){if(${condition})resolve(true);else if(performance.now()>end)reject(Error('Timed out'));else setTimeout(poll,40)})();
})`);
async function fixture(name,source,run){
 const file=build(source,path.join(output,name+'.html')).out;
 const d=await launch(file,{shots:output,width:1280,height:720});
 try{
  await run(d);
  assert.deepEqual(d.errors,[]);
  assert.ok(!d.requests.some(u=>/^https?:/.test(u)));
  console.log('PASS',name);
 }finally{await d.close()}
}
await fixture('sunken-shrine',path.join(fixtures,'sunken-shrine'),async d=>{
 await until(d,"SCENE_ART.entries.get('under')?.done");
 assert.equal(await d.ev("scene.id"),'ground');
 assert.equal(await d.ev("ARTWORK_REVISION.length"),64);
 assert.equal(await d.ev(`(()=>{
  reusable('resource-probe',{n:3,box:16,make:L=>fill(L,circle(0,0,5),'#aaa',mat(140))});
  const v=variant('resource-probe',{b:{z:1,a:2},a:[1,2],v:2},0);
  const o={a:[1,2],b:{a:2,z:1},v:1,rot:2,scale:7};
  if(v!==variant('resource-probe',o,0))return false;
  const bytes=REUSE.bytes;
  REUSE.sets.delete(keyOf(REUSE.kinds['resource-probe'],'resource-probe',o));
  const replaced=variant('resource-probe',o,0);
  return replaced!==v&&REUSE.bytes===bytes&&variant('resource-probe',o,0)===replaced;
 })()`),true);
 assert.equal(await d.ev(`(()=>{
  const old=REUSE.limit;REUSE.limit=2;
  for(let i=0;i<9;i++)variant('resource-probe',{n:i},0);
  REUSE.limit=old;return REUSE.resident.size===2&&REUSE.sets.size===2&&REUSE.evicted>=7;
 })()`),true);
 await d.ev(`(()=>{
  window.__inactive=0;
  const r=CFG.rooms.find(r=>r.id==='cistern'),update=r.update,draw=r.draw;
  r.update=(...a)=>{if(scene.id!=='under')__inactive++;return update(...a)};
  r.draw=(...a)=>{if(scene.id!=='under')__inactive++;return draw(...a)};
 })()`);
 await d.tap('down');
 assert.equal(await d.ev('scene.id'),'under');
 await d.shot('cistern-prepared');
 for(let i=0;i<3;i++)await d.tap('valve');
 assert.equal((await d.stateOf('cistern')).valve,3);
 await d.tap('up');
 assert.equal(await d.ev('scene.id'),'ground');
 assert.ok(await d.ev('drained()'));
 const timings=await d.ev(`new Promise(resolve=>{
  const samples=[];
  function switchFloor(){
   const target=scene.id==='ground'?'cistern':'ante',start=performance.now();
   goTo(target);const switched=performance.now()-start;
   requestAnimationFrame(()=>{samples.push({switchMs:switched,frameMs:performance.now()-start});
    if(samples.length===6)resolve(samples);else setTimeout(switchFloor,90)
   });
  }
  switchFloor();
 })`);
 assert.ok(timings.every(t=>t.switchMs<100),JSON.stringify(timings));
 assert.equal(await d.ev('__inactive'),0);
 assert.ok(await d.ev('SCENE_ART.entries.size===2&&SCENE_ART.bytes<=SCENE_ART.budget&&SCENE_ART.hits>=8'));
 await until(d,'ARTWORK_DISK.writes>=2&&!ARTWORK_DISK.pending.size');
 const exact=await d.ev(`(async()=>{
  const L=layer(16,16),{width:w,height:h}=L.a.canvas,key=artworkKey('snapshot-probe');
  for(const [ctx,style] of [[L.a,'rgba(30,150,210,.37)'],[L.m,'rgba(133,77,245,.63)']]){
   ctx.fillStyle=style;ctx.fillRect(1,1,14,14);
  }
  const reference=[L.a,L.m].map(x=>x.getImageData(0,0,w,h).data);
  snapshotArtwork(key,L,{probe:true});
  L.a.canvas.width=L.m.canvas.width=0;
  await ARTWORK_DISK.pending.get(key);
  const saved=await readArtwork(key);
  return saved?.meta?.probe&&['a','m'].every((k,i)=>saved[k].data.every((n,j)=>n===reference[i][j]));
 })()`);
 assert.ok(exact,'off-thread scene encoding preserves exact colour, material and metadata after canvas disposal');
 const waited=await d.ev(`(async()=>{
  const key='capacity-probe',reserved=ARTWORK_DISK.pendingBudget;
  let release,ready=false;
  ARTWORK_DISK.pending.set(key,new Promise(resolve=>{release=resolve}));
  ARTWORK_DISK.bytesPending+=reserved;
  const wait=waitForArtworkCapacity(8).then(()=>{ready=true});
  await Promise.resolve();
  const blocked=!ready;
  ARTWORK_DISK.pending.delete(key);ARTWORK_DISK.bytesPending-=reserved;release();
  await wait;
  return blocked&&ready;
 })()`);
 assert.ok(waited,'background artwork waits for cache writes without expanding the pending budget');
 console.log('Prepared switch samples',JSON.stringify(timings),'resident bytes',await d.ev('SCENE_ART.bytes'));
 await d.restartBrowser();
 assert.equal((await d.stateOf('cistern')).valve,3);
 assert.ok(await d.ev('ARTWORK_DISK.hits>=1'),'restores artwork even after closing the browser');
 await until(d,"SCENE_ART.entries.get('under')?.done");
 await d.tap('down');
 assert.equal(await d.ev('scene.id'),'under');
 await d.shot('cistern-after-restart');
 const evicted=await d.ev(`(async()=>{
  const old=IMG._map.a;
  SCENE_ART.budget=75*1048576;
  (await artworkDisk()).close();
  ARTWORK_DISK.db=Promise.resolve(null);artworkStorageReady=false;
  goTo('ante');
  const freed=!gl.isTexture(old)&&SCENE_ART.entries.size===1;
  goTo('cistern');
  return freed&&scene.id==='under'&&S.valve===3&&SCENE_ART.bytes<=SCENE_ART.budget&&gl.isTexture(IMG._map.a);
 })()`);
 assert.ok(evicted,'GPU eviction frees inactive textures and unavailable storage allows repaint');
 assert.equal(await d.ev(`SCENE_ART.budget=144*1048576;prepareFloor('ante')`),true);
 await until(d,"SCENE_ART.entries.get('ground')?.done");
 assert.equal(await d.ev('scene.id'),'under','a preparation hint does not navigate');
});
await fixture('tiled-scale',scaleFixture(35,output),async d=>{
 const geometry=await d.ev('[SIGHT.walls.length,TILES.plan.seeds.length,scene.rooms.length]');
 assert.ok(geometry[0]>0&&geometry[1]>0&&geometry[2]===35);
 await d.ev("Object.assign(view,{z:5,cx:1450,cy:1000});viewChanged()");
 await until(d,'TILES.map.size>0');
 const key=await d.ev(`[...TILES.map.keys()][0]`);
 const tile=JSON.parse(key).slice(1);
 const same=await d.ev(`(async()=>{
  const [q,ix,iy]=${JSON.stringify(tile)},U=TILES.T/q,a=TILES.A/q;
  const key=artworkKey('tile',scene.id,q,ix,iy);
  await ARTWORK_DISK.pending.get(key);
  const saved=await readArtwork(key);
  if(!saved)return {reason:'missing',key,writes:ARTWORK_DISK.writes};
  const painted=paintArea(ix*U-a,iy*U-a,U+2*a,U+2*a,q);
  return ['a','m'].map(k=>painted[k].data.findIndex((v,i)=>v!==saved[k].data[i]));
 })()`);
 assert.deepEqual(same,[-1,-1],'persistent tile cache uses exact colour and material bytes');
 await d.shot('scale-detail');
 await d.ev('save()');
 await until(d,'!ARTWORK_DISK.pending.size');
 await d.restartBrowser();
 assert.deepEqual(await d.ev('[SIGHT.walls.length,TILES.plan.seeds.length,scene.rooms.length]'),geometry);
 await until(d,'TILES.reused>0');
 assert.ok(await d.ev('ARTWORK_DISK.hits>=2&&TILES.bytes<=TILES.budget'));
 await d.shot('scale-after-restart');
 const hidden=await d.ev(`(async()=>{
  const before=TILES.frame;
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  try{
   renderingVisibilityChanged();
   await new Promise(r=>setTimeout(r,220));
   return before===TILES.frame;
  }finally{delete document.hidden;renderingVisibilityChanged()}
 })()`);
 assert.ok(hidden,'hidden player stops painting');
 console.log('Restored scale tiles',await d.ev('TILES.reused'),'disk hits',await d.ev('ARTWORK_DISK.hits'));
});
