import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {build} from './build.mjs';
import {launch} from './browser.mjs';

import{expiredArtifacts}from'./test-artifacts.mjs';
const scripts=path.dirname(fileURLToPath(import.meta.url));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bwb-corrections-'));
const run=(name,...args)=>spawnSync(process.execPath,[path.join(scripts,name),...args],{encoding:'utf8'});
let failures=0;
function check(name,ok,detail=''){
 console.log((ok?'PASS  ':'FAIL  ')+name+(ok||!detail?'':'\n'+detail));
 if(!ok)failures++;
}

try{
 const fixture=path.join(temp,'runtime');
 fs.mkdirSync(fixture);
 fs.writeFileSync(path.join(fixture,'dungeon.js'),`
 Dungeon({id:'correction-fixture',title:'Correction fixture',floors:[
  {id:'first',fog:true,occlusion:true,sky:{},light:.4},{id:'second',fog:true}
 ],rooms:[
  {id:'open',floor:'first',area:[0,0,320,400],revealed:true,state:()=>({ticks:0}),paint(L){fill(L,box(0,0,320,400),'#555');},
   dmStatus:'<p>Status sample</p>',dmNotes:()=>'<p>Notes for '+room.id+'</p>',dmHandouts:'<p>Handout sample</p>',
   hits:()=>[{id:'threshold',x:200,y:412,r:12,click(){S.ticks++;}}]},
  {id:'concealed',floor:'first',area:[320,0,300,400],state:()=>({ticks:0}),paint(L){fill(L,box(320,0,300,400),'#eb923d');},
   hits:()=>[{id:'concealed-object',x:330,y:200,r:35,click(){S.ticks++;}}]},
  {id:'other',floor:'second',state:()=>({}),paint(){}}
 ]});`);
 const d=await launch(build(fixture).out);
 try{
  const [hiddenAlpha,edgeAlpha]=await d.ev(`(()=>{
   fogMask();
   const mask=SIGHT.mask.getContext('2d');
   return [mask.getImageData(165,100,1,1).data[3],mask.getImageData(100,213,1,1).data[3]];
  })()`);
  check('concealed floor pixels stay opaque at a shared boundary',hiddenAlpha===0,'mask alpha '+hiddenAlpha);
  check('fog still feathers into unassigned space without making it interactive',
   edgeAlpha>0&&edgeAlpha<255&&await d.ev('!visibleAt(200,422)'),'mask alpha '+edgeAlpha);
  await d.tapAt(200,412);
  check('authored hit on a revealed doorway approach stays usable',await d.ev('ALL.rooms.open.ticks')===1);
  await d.tapAt(330,200);
  await d.tapAt(309,200);
  check('a concealed object cannot be activated, even from the revealed side',await d.ev('ALL.rooms.concealed.ticks')===0);
  await d.ev('ALL.rooms.concealed.ticks=0;ALL.seen.concealed=true;save()');
  await d.tapAt(330,200);
  check('revealed objects remain usable',await d.ev('ALL.rooms.concealed.ticks')===1);
  const [reused,recalculated,cachedAgain,glError]=await d.ev(`(()=>{
   const originalDraw=draw,originalTorch=torch;
   let draws=0;
   draw=(sprite,...args)=>{if(sprite===IMG._map)draws++;return originalDraw(sprite,...args)};
   try{
    const ms=performance.now();
    frame(ms);frame(ms);draws=0;frame(ms);
    const reused=draws===0&&!!FLOOR_CACHE.tex;
    torch=.31;frame(ms);
    const recalculated=draws===1;
    frame(ms);draws=0;frame(ms);
    return [reused,recalculated,draws===0,gl.getError()];
   }finally{draw=originalDraw;torch=originalTorch;save();}
  })()`);
  check('repeated frames reuse the illuminated floor when its lights hold still',reused);
  check('a light change redraws immediately and the new result is reused',recalculated&&cachedAgain&&glError===0);
  const released=await d.ev(`(()=>{
   const old=[IMG._map.a,FLOOR_CACHE.tex,OCC.tex,SKY.tex], program=OCC.prog;
   if(!old.every(t=>t&&gl.isTexture(t)))return false;
   goTo('second');
   const [art,...transient]=old;
   const disposed=gl.isTexture(art)&&transient.every(t=>!gl.isTexture(t))&&!FLOOR_CACHE.fb&&!OCC.fb&&!SKY.c&&!SKY.t;
   goTo('first');frame(performance.now());
   return disposed&&IMG._map.a===art&&gl.isTexture(OCC.tex)&&gl.isTexture(SKY.tex)&&OCC.prog===program&&gl.getError()===0;
  })()`);
  check('leaving a prepared floor releases transient buffers and reuses its static artwork on return',released);
  const masks=await d.ev(`(()=>{
   const a=sprite(maskOf(()=>box(0,0,12,12),16,16,0)()),b=sprite(maskOf(()=>box(0,0,8,8),16,16,0)());
   const shared=a.m===ZERO&&b.m===ZERO&&gl.isTexture(a.a)&&gl.isTexture(b.a);
   freeSprite(a);const alive=gl.isTexture(b.m);freeSprite(b);
   return shared&&alive&&gl.isTexture(ZERO)&&gl.getError()===0;
  })()`);
  check('effect masks share an empty material without owning it',masks);
  await d.ev('goTo("second")');
  check('a fully concealed floor cannot reuse the previous floor\'s fog mask',
   await d.ev('fogMask();SIGHT.mask.getContext("2d").getImageData(100,100,1,1).data[3]')===0);
  check('an unconfigured floor starts at its own default',await d.ev('torch')===1);
  await d.ev('goTo("first")');
  check('returning to an authored floor restores its brightness',await d.ev('torch')===.4);
  await d.ev(`inRoom('concealed',()=>later(250,()=>{S.ticks++}));later(250,()=>{S.ticks++});resetRoom()`);
  await d.sleep(550);
  check('room reset cancels its timer only',await d.ev('ALL.rooms.open.ticks===0&&ALL.rooms.concealed.ticks===2'));
  const warned=await d.ev(`(()=>{
   const original=Storage.prototype.setItem;
   try{Storage.prototype.setItem=()=>{throw Error('blocked for test')};save();return /could not save/i.test(document.body.innerText);}
   finally{Storage.prototype.setItem=original;}
  })()`);
  check('blocked storage displays a warning',warned);
  await d.ev('save()');
  check('warning clears when storage recovers',!/could not save/i.test(await d.playerText()));
  await d.sleep(150);
  await d.ev('globalThis.fogIdleFrames=0;const beforeFogIdle=frame;frame=(...args)=>{fogIdleFrames++;return beforeFogIdle(...args)}');
  await d.sleep(250);
  check('a static floor with fog has no idle rendering loop',await d.ev('fogIdleFrames')===0);
  if(!await d.openDM()) throw Error('Could not open the overview test window');
  check('explicit DM fields use their respective sections and room context',await d.dmEv(`[['status','Status sample'],['notes','Notes for open'],['clues','Handout sample']].every(([id,text])=>document.getElementById('section-'+id).textContent.includes(text))`));
  await d.ev(`(()=>{
   globalThis.overviewCopies=0;
   const original=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(...args){
    if(args[0]===gl.canvas)overviewCopies++;
    return original.apply(this,args);
   };
  })()`);
  if(!await d.ev('OV'))await d.dm('overview');
  else await d.dmEv(`document.querySelector('[data-tab="map"]')?.click()`);
  await d.sleep(450);
  const initial=await d.ev('overviewCopies');
  await d.sleep(450);
  check('overview draws once and stays idle until visibility changes',initial===1&&await d.ev('overviewCopies')===1,JSON.stringify([initial,await d.ev('overviewCopies')]));
  await d.dm('concealed>fog');
  await d.sleep(400);
  check('a fog change refreshes the overview once',await d.ev('overviewCopies')===2,await d.ev('overviewCopies'));
  await d.dmEv(`(()=>{const c=document.getElementById('ovc'),b=c.getBoundingClientRect();for(let i=1;i<20;i++)c.dispatchEvent(new MouseEvent('mousemove',{clientX:b.left+b.width*i/20,clientY:b.top+b.height/2}))})()`);
  await d.sleep(400);
  check('hovering over the overview copies nothing from the map',await d.ev('overviewCopies')===2);
  await d.dmEv("Object.defineProperty(window,'devicePixelRatio',{value:8,configurable:true});dispatchEvent(new Event('resize'))");
  await d.sleep(400);
  check('wide high-DPI overview and scratch buffers stop at map resolution',
   await d.dmEv("document.getElementById('ovc').width===1920&&document.getElementById('ovc').height===1080")&&
   await d.ev('OVO.width===W&&OVO.height===H'));
 }finally{await d.close();}

 const outdoor=path.join(temp,'outdoor');
 fs.mkdirSync(outdoor);
 fs.writeFileSync(path.join(outdoor,'dungeon.js'),"Dungeon({id:'static-weather',title:'Static weather',sky:{},state:()=>({}),paint(){}});");
 const weather=await launch(build(outdoor).out);
 try{
  await weather.ev('globalThis.paintCount=0;const originalFrame=frame;frame=(...a)=>{paintCount++;return originalFrame(...a)}');
  await weather.sleep(300);
  check('clear sky on a static map leaves the renderer asleep',await weather.ev('paintCount===0'));
  await weather.ev("CORE_SKY.weather('snow')");
  await weather.sleep(300);
  check('snow immediately covers exposed materials and leaves the renderer asleep',await weather.ev('SKY.cover===1&&SKY.rain===0&&paintCount===1'));
  await weather.ev("spark({x:100,y:100,c:'#ff7700',d:.08})");
  await weather.sleep(300);
  const count=await weather.ev('paintCount');
  await weather.sleep(200);
  check('a temporary effect wakes the renderer and expired particles let it sleep',
   count>1&&await weather.ev('parts.length===0&&paintCount==='+count));
  await weather.ev('room.atmosphere=()=>{};paintCount=0;requestFrame()');
  await weather.sleep(600);
  const paced=await weather.ev('paintCount');
  check('isolated atmosphere draws at a reduced cadence',paced>=12&&paced<=23,paced+' frames in 600 ms');
 }finally{await weather.close()}

 const scenery=path.join(temp,'scenery');
 fs.mkdirSync(scenery);
 fs.writeFileSync(path.join(scenery,'dungeon.js'),"Dungeon({id:'correction-scenery',title:'Scenery',state:()=>({}),paint(){}});");
 const custom=path.join(scenery,'test.mjs');
 const sceneryTest=`export default async function(d){
  d.check("scenery has no puzzle state",JSON.stringify(await d.state())==="{}");
  await d.ev('globalThis.draws=0;const originalDraw=drawFloor;drawFloor=(...args)=>{draws++;return originalDraw(...args)}');
  await d.sleep(300);
  d.check('static scenery has no idle redraws',await d.ev('draws')===0);
  await d.ev('save()');await d.sleep(300);
  d.check('a visible state change redraws a static scene',await d.ev('draws')===1);
  await d.ev("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));save()");
  await d.sleep(300);
  d.check('a hidden player page skips rendering',await d.ev('draws')===1);
  await d.ev("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))");
  await d.sleep(300);
  d.check('restoring visibility redraws the scene',await d.ev('draws')===2);
  d.check('depth, multisampling and zoom oversampling are disabled',
   await d.ev('zoomAt(1.2);gl.canvas.width===1920&&gl.canvas.height===1080&&!gl.getContextAttributes().depth&&!gl.getContextAttributes().antialias'));
  d.check('decorative lights reuse the two baked endpoints and invalidate on a state change',
   await d.ev(\`(()=>{
    let calls=0;room.environmentLights=()=>{calls++;light(200,200,50,120,[1,.5,.2])};sampledFloor=true;
    try{
     frame(1000,true);frame(1017,true);
     if(calls!==1)return false;
     frame(1070,true);if(calls!==1||!FLOOR_CACHE.bright)return false;
     const key=FLOOR_CACHE.key;
     torch=.75;save();frame(1080,true);frame(1096,true);
     return calls===2&&FLOOR_CACHE.key!==key&&gl.getError()===0;
    }finally{delete room.environmentLights;sampledFloor=false;}
   })()\`));
 }`;
 fs.writeFileSync(custom,sceneryTest);
 build(scenery);
 const untested=run('release.mjs',scenery);
 check('release refuses HTML that has never passed browser tests',untested.status!==0);
 const tested=run('test.mjs',scenery,'--html');
 check('standard browser checks accept scenery with no secrets',tested.status===0,tested.stdout+tested.stderr);
 const assets=path.join(scenery,'assets');
 fs.mkdirSync(assets);
 fs.writeFileSync(path.join(assets,'CREDITS.md'),'Synthetic fixture asset.');
 fs.writeFileSync(path.join(assets,'sample.svg'),'<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>');
 const stale=run('release.mjs',scenery);
 check('release refuses HTML with stale bundled assets',stale.status!==0);
 if(tested.status===0){
  fs.unlinkSync(path.join(assets,'sample.svg'));
  fs.appendFileSync(custom,'\n// Updated assertions\n');
  const outdatedTest=run('release.mjs',scenery);
  check('release refuses a build whose browser-test source changed',outdatedTest.status!==0);
  fs.writeFileSync(custom,sceneryTest);
  const accepted=run('release.mjs',scenery);
  check('release accepts the exact current browser-tested build',accepted.status===0,accepted.stdout+accepted.stderr);
 }

 const fake=path.join(temp,'runner');
 fs.mkdirSync(path.join(fake,'examples'),{recursive:true});
 fs.mkdirSync(path.join(fake,'scripts'));
 fs.writeFileSync(path.join(fake,'scripts','test-artifacts.mjs'),'export const testArtifacts=()=>process.cwd();');
 const source=fs.readFileSync(path.join(scripts,'all.mjs'),'utf8');
 fs.writeFileSync(path.join(fake,'scripts','all.mjs'),source.replace("from'node:child_process'","from'./spawn.mjs'"));
 fs.writeFileSync(path.join(fake,'scripts','spawn.mjs'),`export const spawnSync=()=>{};export const spawn=(exe,args)=>({on(event,done){
  const killed=args[0].endsWith('corrections-regression.mjs');
  if(event===(killed?'close':'error'))setTimeout(()=>killed?done(null,'SIGTERM'):done(Error('fixture spawn failure')));
 }});`);
 const failed=spawnSync(process.execPath,[path.join(fake,'scripts','all.mjs')],{encoding:'utf8',cwd:fake});
 check('runner returns failure for a spawn error and a signal',
  failed.status===1&&(failed.stdout.match(/FAILED/g)||[]).length===(source.match(/^(?:suite|fixture)\(/gm)||[]).length&&failed.stdout.includes('fixture spawn failure')&&failed.stdout.includes('SIGTERM'),
  failed.stdout+failed.stderr);
 const evidence=path.join(temp,'evidence');fs.mkdirSync(evidence);
 const now=Date.now();
 for(const [run,label,days] of [['expired','suite',21],['older','suite',20],['recent','suite',1],['only','other',30],['active',null,30]]){
  const dir=path.join(evidence,run);fs.mkdirSync(dir);
  if(label)fs.writeFileSync(path.join(dir,'.bwb-test-complete.json'),JSON.stringify({version:1,label,run,completed:now-days*86400000}));
 }
 check('retention protects recent, newest and unmarked runs',
  JSON.stringify(expiredArtifacts(evidence,now).map(p=>path.basename(p)).sort())===JSON.stringify(['expired','older']));
}finally{
 fs.rmSync(temp,{recursive:true,force:true});
}
if(failures)process.exitCode=1;
else console.log('ALL PASS (targeted corrections)');
