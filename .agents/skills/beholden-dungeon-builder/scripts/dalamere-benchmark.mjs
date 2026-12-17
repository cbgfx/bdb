import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {launch} from './browser.mjs';
import {build} from './build.mjs';
import {testArtifacts} from './test-artifacts.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const out=testArtifacts('dalamere-transition');
const source=process.argv[2]||path.join(repo,'dungeons','dalamere');
const fixed=path.join(out,'source');fs.mkdirSync(fixed);
for(const f of ['artwork.json','dungeon.js','dungeon.css','library.js'])if(fs.existsSync(path.join(source,f)))fs.copyFileSync(path.join(source,f),path.join(fixed,f));
for(const f of ['data','assets'])if(fs.existsSync(path.join(source,f)))fs.cpSync(path.join(source,f),path.join(fixed,f),{recursive:true});
console.log('Artifacts:',out);
const file=build(fixed,path.join(out,'dalamere.html')).out;
const start=Date.now();
const d=await launch(file,{shots:out,width:1920,height:1080});
const result={coldReadyMs:Date.now()-start,scenes:[],legs:[]};
const state=()=>d.ev(`({
 id:scene.id,room:room.id,tiled:TILES.on,level:TILES.on?tileLevel():null,
 resident:[...SCENE_ART.entries.keys()],gpuBytes:SCENE_ART.bytes,detailBytes:TILES.bytes,prepared:SCENE_ART.prepared,evicted:SCENE_ART.evicted,
 pending:SCENE_ART.pending?.sc.id??null,queued:SCENE_ART.queued?.id??null,
 variants:REUSE.made,diskHits:ARTWORK_DISK.hits,diskWrites:ARTWORK_DISK.writes
})`);
const monitor=`(()=>{
 window.__transition=null;window.__tasks=[];window.__cost=[];
 new PerformanceObserver(l=>{
  for(const e of l.getEntries())__tasks.push({at:e.startTime,ms:e.duration,name:e.name});
 }).observe({type:'longtask',buffered:true});
 const wrap=(name,f)=>function(...args){const start=performance.now();try{return f.apply(this,args)}finally{
  const ms=performance.now()-start;if(ms>.5)__cost.push({at:start,name,ms});
 }};
 goTo=(f=>function(id,...args){
  const p=__transition,sc=sceneOf(id);
  if(p&&p.id===sc?.id){p.go=performance.now();p.before=p.sample()}
  return f.call(this,id,...args);
 })(goTo);
 frame=(f=>function(...args){
  const p=__transition,start=performance.now();
  const v=f.apply(this,args);
  if(p&&p.id===scene.id&&!p.frame){
   p.frame=performance.now();p.shade=p.frame-start;
   const pixel=new Uint8Array(4);gl.readPixels(gl.canvas.width>>1,gl.canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   p.gpu=performance.now();p.pixel=Array.from(pixel);
   requestAnimationFrame(()=>{p.next=performance.now();p.resolve()});
  }
  return v;
 })(frame);
 finishMap=wrap('material finish',finishMap);
 paintFloor=wrap('tile/base paint',paintFloor);
 snapshotArtwork=wrap('persistent snapshot',snapshotArtwork);
 uploadArtwork=wrap('disk upload',uploadArtwork);
 gl.texImage2D=wrap('texture upload',gl.texImage2D);
 const prepare=wakeScenePreparation;
 window.__arm=(id,input=false)=>{
  const p={id,input,start:performance.now(),before:null,sample:()=>({
   resident:[...SCENE_ART.entries.keys()],pending:SCENE_ART.pending?.sc.id??null,
   queued:SCENE_ART.queued?.id??null,variants:REUSE.made,diskHits:ARTWORK_DISK.hits,budget:SCENE_ART.budget
  })};
  if(input)addEventListener('pointerup',()=>{p.start=performance.now()},{capture:true,once:true});
  p.done=new Promise(resolve=>p.resolve=resolve);
  __transition=p;
 };
})()`;
async function leg(label,id,action,options={}){
 const before=await state(),since=await d.ev('performance.now()');
 await d.ev(`__arm(${JSON.stringify(id)},${!!options.pointer})`);
 await action();
 const sample=await d.ev(`(async()=>{
   const p=__transition;
   await Promise.race([p.done,new Promise((_,no)=>setTimeout(()=>no(Error('Arrival frame timed out')),18000))]);
   await new Promise(r=>setTimeout(r,80));
   return {expectedWaitMs:p.go-p.start,firstFrameMs:p.frame-p.go,readyPixelsMs:p.gpu-p.go,nextFrameMs:p.next-p.go,frameCpuMs:p.shade,colour:p.pixel,
    enteredWith:p.before,longTasks:__tasks.filter(e=>e.at>=${since}&&e.at<=p.next),cost:__cost.filter(e=>e.at>=p.go&&e.at<=p.gpu)};
 })()`);
 result.legs.push({label,before,...sample,after:await state()});
 console.log(label,JSON.stringify(result.legs.at(-1)));
}
async function settle(label,ms=2500){
 const at=await d.ev('performance.now()');
 await d.sleep(ms);
 const entry={label,state:await state(),longTasks:await d.ev(`__tasks.filter(e=>e.at>=${at})`),
  cost:await d.ev(`__cost.filter(e=>e.at>=${at})`)};
 result.scenes.push(entry);
 console.log('idle',JSON.stringify(entry));
}
try{
 await d.ev(monitor);
 result.initial=await state();
 result.layout=await d.ev('SCENES.map(s=>[s.id,sceneArtLayout(s)])');
 await d.ev("inRoom('antechamber',()=>{S.stairs=true;save()})");
 await settle('antechamber prepares stairs',3000);
 await leg('prepared stairs up','portal',()=>d.tap('stairsUp'),{pointer:true});
 await settle('portal before travel',2800);
 await leg('stairs back','ante',()=>d.tap('stairsDown'),{pointer:true});
 await leg('stairs repeated','portal',()=>d.tap('stairsUp'),{pointer:true});
 await d.ev("inRoom('portalChamber',()=>{S.gyre=true;anim.align=1;save()})");
 await settle('portal forward opportunity',3000);
 await leg('portal entry','temple',()=>d.tap('portal'),{pointer:true});
 await settle('doubled prepares merged',3200);
 await leg('permanent collapse','merged',()=>d.ev("inRoom('sanctum',()=>room.commands.take())"));
 await settle('merged town opportunity',3000);
 await leg('merged to town','town',()=>d.ev("inRoom('mOpposites',()=>room.commands.town())"));
 await settle('town return opportunity',3000);
 await leg('town returns to collapsed temple','merged',()=>d.tap('arrivalArch'),{pointer:true});
 await d.shot('merged-arrival');
 await d.ev("new Promise(r=>{const end=performance.now()+15000;(function poll(){if(!ARTWORK_DISK.pending.size||performance.now()>end)r();else setTimeout(poll,80)})()})");
 const restart=Date.now();
 await d.restartBrowser();
 result.restartMs=Date.now()-restart;result.restored=await state();
 result.stillCollapsed=await d.ev('collapsed()');
 await d.ev(monitor);
 await settle('restart idle',1500);
 await leg('return to town after restart','town',()=>d.ev("inRoom('mOpposites',()=>room.commands.town())"));
 result.errors=d.errors;
 if(d.errors.length)throw Error(d.errors.join('\n'));
}finally{
 fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify(result,null,2)+'\n');
 await d.close();
}

