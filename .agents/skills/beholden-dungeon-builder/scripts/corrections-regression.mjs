import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {build} from './build.mjs';
import {launch} from './browser.mjs';

const scripts=path.dirname(fileURLToPath(import.meta.url));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-corrections-'));
const run=(name,dir)=>spawnSync(process.execPath,[path.join(scripts,name),dir],{encoding:'utf8'});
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
  {id:'first',fog:true,light:.4},{id:'second',fog:true}
 ],rooms:[
  {id:'open',floor:'first',area:[0,0,320,400],revealed:true,state:()=>({ticks:0}),paint(L){fill(L,box(0,0,320,400),'#555');},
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
  if(!await d.openDM()) throw Error('Could not open the overview test window');
  await d.dmEv(`(()=>{
   window.overviewCopies=0;
   const original=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(...args){
    if(this.canvas.id==='ovc'&&args[0].id==='gl')overviewCopies++;
    return original.apply(this,args);
   };
  })()`);
  await d.dm('overview');
  await d.sleep(450);
  const initial=await d.dmEv('overviewCopies');
  await d.sleep(450);
  check('overview draws once and stays idle while the player fog animates',initial===1&&await d.dmEv('overviewCopies')===1);
  await d.dm('concealed>fog');
  await d.sleep(400);
  check('a fog change refreshes the overview once',await d.dmEv('overviewCopies')===2);
 }finally{await d.close();}

 const scenery=path.join(temp,'scenery');
 fs.mkdirSync(scenery);
 fs.writeFileSync(path.join(scenery,'dungeon.js'),"Dungeon({id:'correction-scenery',title:'Scenery',state:()=>({}),paint(){}});");
 const custom=path.join(scenery,'test.mjs');
 const sceneryTest=`export default async function(d){
  d.check("scenery has no puzzle state",JSON.stringify(await d.state())==="{}");
  await d.ev('globalThis.draws=0;const originalDraw=draw;draw=(...args)=>{draws++;return originalDraw(...args)}');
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
 }`;
 fs.writeFileSync(custom,sceneryTest);
 build(scenery);
 const untested=run('release.mjs',scenery);
 check('release refuses HTML that has never passed browser tests',untested.status!==0);
 const tested=run('test.mjs',scenery);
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
 const source=fs.readFileSync(path.join(scripts,'all.mjs'),'utf8');
 fs.writeFileSync(path.join(fake,'scripts','all.mjs'),source.replace("from'node:child_process'","from'./spawn.mjs'"));
 fs.writeFileSync(path.join(fake,'scripts','spawn.mjs'),`export const spawnSync=(exe,args)=>args[0].endsWith('corrections-regression.mjs')
  ? {status:null,signal:'SIGTERM',stdout:'partial output',stderr:''}
  : {status:null,error:Error('fixture spawn failure'),stdout:null,stderr:null};`);
 const failed=spawnSync(process.execPath,[path.join(fake,'scripts','all.mjs')],{encoding:'utf8'});
 check('runner returns failure for a spawn error and a signal',
  failed.status===1&&(failed.stdout.match(/FAILED/g)||[]).length===2&&failed.stdout.includes('fixture spawn failure')&&failed.stdout.includes('SIGTERM'),
  failed.stdout+failed.stderr);
}finally{
 fs.rmSync(temp,{recursive:true,force:true});
}
if(failures)process.exitCode=1;
else console.log('ALL PASS (targeted corrections)');
