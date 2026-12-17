import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {launch} from './browser.mjs';
import {build} from './build.mjs';
import {bake} from './bake.mjs';
import {testArtifacts} from './test-artifacts.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const out=testArtifacts('dalamere-transition');
const source=process.argv.slice(2).find(arg=>!arg.startsWith('--'))||path.join(repo,'dungeons','dalamere');
const routeHints=process.argv.includes('--route-hints');
const baked=process.argv.includes('--baked');
const fixed=path.join(out,'source');fs.mkdirSync(fixed);
for(const f of ['artwork.json','dungeon.js','dungeon.css','library.js'])if(fs.existsSync(path.join(source,f)))fs.copyFileSync(path.join(source,f),path.join(fixed,f));
for(const f of ['data','assets'])if(fs.existsSync(path.join(source,f)))fs.cpSync(path.join(source,f),path.join(fixed,f),{recursive:true});
console.log('Artifacts:',out);
const file=(baked?await bake(fixed,path.join(out,'dalamere.html')):build(fixed,path.join(out,'dalamere.html'))).out;
const start=Date.now();
const d=await launch(file,{shots:out,width:1920,height:1080});
const result={coldReadyMs:Date.now()-start,routeHints,scenes:[],legs:[]};
const state=()=>d.ev(`({
 id:scene.id,room:room.id,tiled:TILES.on,level:TILES.on?tileLevel():null,
 resident:[...SCENE_ART.entries.keys()],gpuBytes:SCENE_ART.bytes,detailBytes:TILES.bytes,prepared:SCENE_ART.prepared,evicted:SCENE_ART.evicted,
 pending:SCENE_ART.pending?.sc.id??null,queued:SCENE_ART.queued?.id??null,
 variants:REUSE.made,diskHits:ARTWORK_DISK.hits,diskWrites:ARTWORK_DISK.writes
})`);
const monitor=`(()=>{
 window.__transition=null;window.__tasks=[];window.__cost=[];window.__prepared=[];window.__gaps=[];window.__slowFrames=[];
 let previousFrame;
 new PerformanceObserver(l=>{
  for(const e of l.getEntries())__tasks.push({at:e.startTime,ms:e.duration,name:e.name});
 }).observe({type:'longtask',buffered:true});
 if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))new PerformanceObserver(l=>{
  for(const e of l.getEntries())__slowFrames.push({at:e.startTime,ms:e.duration,blocking:e.blockingDuration,
   renderMs:e.renderStart?e.startTime+e.duration-e.renderStart:0,
   scripts:e.scripts.map(s=>({source:s.sourceFunctionName,invoker:s.invoker,ms:s.duration,layoutMs:s.forcedStyleAndLayoutDuration}))});
 }).observe({type:'long-animation-frame',buffered:true});
 const store=SCENE_ART.entries.set;
 SCENE_ART.entries.set=function(id,entry){
  if(SCENE_ART.pending?.entry===entry&&entry.done)__prepared.push({id,at:performance.now()});
  return store.call(this,id,entry);
 };
 const wrap=(name,f)=>function(...args){const start=performance.now();try{return f.apply(this,args)}finally{
  const ms=performance.now()-start;if(ms>.5){__cost.push({at:start,name,ms});performance.measure('bdb '+name,{start,duration:ms})}
 }};
 goTo=(f=>function(id,...args){
  const p=__transition,sc=sceneOf(id);
  if(p&&p.id===sc?.id){p.go=performance.now();p.before=p.sample()}
  return f.call(this,id,...args);
 })(goTo);
 frame=(f=>function(...args){
  const p=__transition,start=performance.now();
  if(previousFrame?.scene===scene)__gaps.push({from:previousFrame.at,at:start,ms:start-previousFrame.at});
  previousFrame={scene,at:start};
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
 takeSceneArtwork=wrap('take scene artwork',takeSceneArtwork);
 resize=wrap('resize camera canvases',resize);
 drawDM=wrap('DM view update',drawDM);
 const floorSteps=paintFloorSteps;
 paintFloorSteps=function*(sc,L){
  const steps=floorSteps(sc,L);
  const labels=[...(sc.cfg.paint&&!sc.solo?['floor']:[]),...sc.rooms.map(r=>r.id)];
  try{
   for(let i=0;;i++){
    const at=performance.now(),step=steps.next(),ms=performance.now()-at;
    {const name='paint '+sc.id+'/'+(step.value??labels[i]??'continuation');if(ms>.5)__cost.push({at,name,ms});performance.measure('bdb '+name+'#'+i,{start:at,duration:ms})}
    if(step.done)return step.value;
    yield step.value;
   }
  }finally{steps.return()}
 };
 if(typeof paintAreaSteps==='function'){
  const areaSteps=paintAreaSteps;
  paintAreaSteps=function*(...args){
   const steps=areaSteps(...args);
   try{
    for(;;){
     const step=wrap(args[7]?'detail tile step':'overview step',()=>steps.next())();
     if(step.done)return step.value;
     yield step.value;
    }
   }finally{steps.return()}
  };
 }
 snapshotArtwork=wrap('persistent snapshot',snapshotArtwork);
 uploadArtwork=wrap('disk upload',uploadArtwork);
 sightFrame=wrap('lighting visibility',sightFrame);
 paintArea=wrap('tile paint and extraction',paintArea);
 const imageData=CanvasRenderingContext2D.prototype.getImageData;
 CanvasRenderingContext2D.prototype.getImageData=wrap('canvas pixel extraction',imageData);
 const decode=decompressPixels;
 decompressPixels=async function(...args){
  const at=performance.now();
  try{return await decode(...args)}finally{__cost.push({at,name:'cache decode elapsed',ms:performance.now()-at})}
 };
 gl.texImage2D=wrap('texture upload',gl.texImage2D);
 window.__arm=(id,input=false)=>{
  const p={id,input,start:performance.now(),before:null,sample:()=>({
   resident:[...SCENE_ART.entries.keys()],pending:SCENE_ART.pending?.sc.id??null,
   queued:SCENE_ART.queued?.id??null,variants:REUSE.made,diskHits:ARTWORK_DISK.hits,budget:SCENE_ART.budget
  })};
  if(input)addEventListener('pointerup',event=>{p.start=event.timeStamp},{capture:true,once:true});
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
   return {beforeNavigationMs:p.go-p.start,firstFrameMs:p.frame-p.go,readyPixelsMs:p.gpu-p.go,nextFrameMs:p.next-p.go,
    inputToPixelsMs:p.input?p.gpu-p.start:null,frameCpuMs:p.shade,colour:p.pixel,
    enteredWith:p.before,longTasks:__tasks.filter(e=>e.at>=${since}&&e.at<=p.next),cost:__cost.filter(e=>e.at>=p.go&&e.at<=p.gpu)};
 })()`);
 result.legs.push({label,before,...sample,after:await state()});
 if(result.legs.at(-1).after.gpuBytes>sample.enteredWith.budget)throw Error('Scene textures exceeded budget');
 console.log(label,JSON.stringify(result.legs.at(-1)));
}
async function settle(label,ms=2500){
 const at=await d.ev(`performance.mark(${JSON.stringify('bdb '+label)}).startTime`);
 await d.sleep(ms);
 const entry={label,state:await state(),longTasks:await d.ev(`__tasks.filter(e=>e.at>=${at})`),
  cost:await d.ev(`__cost.filter(e=>e.at>=${at})`),
  slowFrames:await d.ev(`__slowFrames.filter(e=>e.at>=${at})`),
  frameGaps:await d.ev(`__gaps.filter(e=>e.at>=${at})`),
  completed:await d.ev(`__prepared.filter(e=>e.at>=${at}).map(({id,at})=>({id,ms:at-${at}}))`)};
 entry.pacing=pacing(entry.frameGaps,at);
 result.scenes.push(entry);
 console.log('idle',JSON.stringify({...entry,frameGaps:entry.frameGaps.filter(g=>g.ms>=50)}));
}
function pacing(gaps,at){
 const sorted=gaps.filter(g=>g.from>=at).map(g=>g.ms).sort((a,b)=>a-b);
 const percentile=p=>sorted[Math.ceil(p*sorted.length)-1]??null;
 return {samples:sorted.length,median:percentile(.5),p95:percentile(.95),p99:percentile(.99),max:percentile(1)};
}
let stopTrace;
try{
 if(process.argv.includes('--trace'))stopTrace=await d.trace();
 await d.ev(monitor);
 result.renderer=await d.ev(`(()=>{
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
 })()`);
 result.initial=await state();
 result.layout=await d.ev('SCENES.map(s=>[s.id,sceneArtLayout(s)])');
 await settle('antechamber prepares stairs',3000);
 await d.ev("inRoom('antechamber',()=>{S.stairs=true;anim.open=1;save()})");
 await leg('prepared stairs up','portal',()=>d.tap('stairsUp'),{pointer:true});
 await settle('portal before travel',2800);
 await leg('stairs back','ante',()=>d.tap('stairsDown'),{pointer:true});
 await leg('stairs repeated','portal',()=>d.tap('stairsUp'),{pointer:true});
 await d.ev("inRoom('portalChamber',()=>{S.gyre=true;anim.align=1;save()})");
 if(routeHints)await d.ev("prepareFloor('temple')");
 await settle('portal forward opportunity',3000);
 await leg('portal entry','temple',()=>d.tap('portal'),{pointer:true});
 await settle('doubled prepares merged',3200);
 await leg('permanent collapse','merged',()=>d.ev("inRoom('sanctum',()=>room.commands.take())"));
 if(routeHints)await d.ev("prepareFloor('town')");
 await settle('merged town opportunity',routeHints?8500:5000);
 await leg('merged to town','town',()=>d.tap('templeExit'),{pointer:true});
 await settle('town return opportunity',3000);
 await leg('town returns to collapsed temple','merged',()=>d.tap('arrivalArch'),{pointer:true});
 await d.shot('merged-arrival');
 await d.ev("new Promise(r=>{const end=performance.now()+15000;(function poll(){if(!ARTWORK_DISK.pending.size||performance.now()>end)r();else setTimeout(poll,80)})()})");
 result.persistedMaps=await d.ev(`(async()=>{
  const db=await artworkDisk();if(!db)return [];
  const pixels=db.transaction('pixels').objectStore('pixels');
  const found=await Promise.all(SCENES.map(s=>new Promise(resolve=>{
   const req=pixels.getKey(sceneMapKey(s));
   req.onsuccess=()=>resolve(req.result?s.id:null);req.onerror=()=>resolve(null);
  })));
  return found.filter(Boolean);
 })()`);
 if(stopTrace){
  const stop=stopTrace;stopTrace=null;
  await stop(path.join(out,'preparation-trace.json'));
 }
 const restart=Date.now();
 await d.restartBrowser();
 result.restartMs=Date.now()-restart;result.restored=await state();
 result.stillCollapsed=await d.ev('collapsed()');
 if(!result.stillCollapsed)throw Error('The permanent transformation was lost after restart');
 await d.ev(monitor);
 await settle('restart idle',1500);
 await leg('return to town after restart','town',()=>d.tap('templeExit'),{pointer:true});
 if(result.layout.some(([id,layout])=>id==='merged'&&layout.tiled)){
  await leg('tiled temple arrival at fit','merged',()=>d.tap('arrivalArch'),{pointer:true});
  const at=await d.ev('performance.now()');
  result.zoomedArrival=await d.ev(`(async()=>{
   const overview={level:tileLevel(),detail:TILES.map.size};
   Object.assign(view,{z:3,cx:780,cy:1050});viewChanged();camera();
   const start=performance.now(),q=tileLevel(),U=TILES.T/q;
   if(!q)throw Error('Zoom fixture did not request detail tiles');
   const visible=tilesIn(q,VIEWR,0),cx=(VIEWR[0]+VIEWR[2])/2,cy=(VIEWR[1]+VIEWR[3])/2;
   const distance=([x,y])=>Math.hypot((x+.5)*U-cx,(y+.5)*U-cy);
   const expected=tileKey(scene.id,q,...visible.toSorted((a,b)=>distance(a)-distance(b))[0]);
   const keys=visible.map(p=>tileKey(scene.id,q,...p));
   let observed=null,firstMs=null;
   while(performance.now()-start<18000){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(observed===null&&TILES.map.size){observed=TILES.map.keys().next().value;firstMs=performance.now()-start}
    if(keys.every(k=>TILES.map.has(k)))return {overview,expected,observed,firstMs,allMs:performance.now()-start,detailBytes:TILES.bytes,budget:TILES.budget};
   }
   throw Error('Zoomed arrival viewport did not finish loading');
  })()`);
  result.zoomedArrival.pacing=pacing(await d.ev('__gaps'),at);
  result.zoomedArrival.cost=await d.ev(`__cost.filter(e=>e.at>=${at})`);
  result.zoomedArrival.pixelCheck=await d.ev(`(async()=>{
   const [id,q,x,y]=JSON.parse(${JSON.stringify(result.zoomedArrival.observed)}),U=TILES.T/q,b=TILES.A/q;
   const key=artworkKey('tile',id,q,x,y);
   await ARTWORK_DISK.pending.get(key);
   const saved=await readArtwork(key);
   if(!saved)return null;
   const fresh=paintArea(x*U-b,y*U-b,U+2*b,U+2*b,q);
   return ['a','m'].map(k=>{
    let changed=0,max=0;
    for(let i=0;i<fresh[k].data.length;i++){
     const delta=Math.abs(fresh[k].data[i]-saved[k].data[i]);
     if(delta){changed++;max=Math.max(max,delta)}
    }
    return {changed,max};
   });
  })()`);
  console.log('Zoomed arrival viewport',JSON.stringify(result.zoomedArrival));
  await d.shot('merged-arrival-zoomed');
 }
 result.errors=d.errors;
 if(d.errors.length)throw Error(d.errors.join('\n'));
}finally{
 if(stopTrace)await stopTrace(path.join(out,'preparation-trace.json'));
 fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify(result,null,2)+'\n');
 await d.close();
}

