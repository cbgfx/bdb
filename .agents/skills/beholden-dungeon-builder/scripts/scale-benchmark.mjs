// Large floors, short and targeted: one floor (64 chambers by default, scripts/fixtures/scale.mjs; or --wild, a 7680 x 4320
// woodland, scripts/fixtures/wild.mjs), four tests,
// each stopped after 120 seconds with a note of what it was waiting for.
//   1. cold start: page opened until ready, the low-resolution map's paint time, and the reusable artwork it made (engine/reuse.js)
//   2. tiles: time to generate one whole tile (paint with its surround, blur, read out) and to upload it, at both detail levels
//   3. travel: six places at full detail and back to the first (kept tiles are decoded, not painted); time to fill each view, tiles painted, freed, and freed textures really deleted
//   4. memory: the browser's own GPU and private memory at start, at the peak of travel, and settled at the fitted view
// Usage: node scale-benchmark.mjs [chambers] [--wild | --dungeon <folder>] [--painted] [--firefox [--show]] [--out results.json]
// --dungeon measures a real dungeon's first floor (built to a temporary file; its own saves are not touched).
// --painted turns reusable artwork off (reuse:false), so every piece is painted on every tile, for comparison.
// --firefox runs the same tests in Firefox (scripts/firefox.mjs); --show opens a real window, to measure a table machine's own GPU.
// Endurance runs (many cycles) belong on the table machine with the final build, not here.
import{execFileSync}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';
import{build}from'./build.mjs';import{launch,sleep}from'./browser.mjs';import{launchFirefox}from'./firefox.mjs';import{scaleFixture,layout}from'./fixtures/scale.mjs';import{wildFixture}from'./fixtures/wild.mjs';
const n=+(process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:64),firefox=process.argv.includes('--firefox'),show=process.argv.includes('--show');
const wild=process.argv.includes('--wild'),painted=process.argv.includes('--painted'),dunAt=process.argv.indexOf('--dungeon'),dungeon=dunAt>0?path.resolve(process.argv[dunAt+1]):null;
const outAt=process.argv.indexOf('--out'),out=outAt>0?process.argv[outAt+1]:null,LIMIT=120000,MB=b=>Math.round(b/1048576);
// the browser's own memory: every process it started. Windows: private bytes and the GPU Process Memory counters; Linux: PSS and DRM fdinfo
function memory(prof){
 if(process.platform==='win32'){
  const ps=`$all=@(Get-CimInstance Win32_Process);$p=@($all|?{$_.CommandLine -like '*${prof.replace(/'/g,"''")}*'}|%{[int]$_.ProcessId});do{$n=$p.Count;$p=@($p+@($all|?{$p -contains [int]$_.ParentProcessId}|%{[int]$_.ProcessId})|Select-Object -Unique)}while($p.Count -gt $n);$priv=(Get-Process -Id $p -ErrorAction SilentlyContinue|Measure-Object PrivateMemorySize64 -Sum).Sum;
$g=(Get-Counter '\\GPU Process Memory(*)\\Dedicated Usage','\\GPU Process Memory(*)\\Shared Usage' -ErrorAction SilentlyContinue).CounterSamples|?{$p -contains [int]($_.InstanceName -replace '^pid_(\\d+)_.*','$1')};
$d=($g|?{$_.Path -like '*dedicated usage'}|Measure-Object CookedValue -Sum).Sum;$s=($g|?{$_.Path -like '*shared usage'}|Measure-Object CookedValue -Sum).Sum;"$priv $d $s"`;
  const[priv,ded,sh]=execFileSync('powershell',['-NoProfile','-Command',ps],{encoding:'utf8'}).trim().split(/\s+/).map(Number);
  return{systemMB:MB(priv||0),gpuMB:MB((ded||0)+(sh||0))};
 }
 const ids=fs.readdirSync('/proc').filter(x=>/^\d+$/.test(x)),parent={},mine=new Set();for(const p of ids)try{parent[p]=fs.readFileSync(`/proc/${p}/stat`,'utf8').split(') ')[1].split(' ')[1];if(fs.readFileSync(`/proc/${p}/cmdline`,'utf8').includes(prof))mine.add(p)}catch{}
 for(let k=-1;k!==mine.size;){k=mine.size;for(const p of ids)if(mine.has(parent[p]))mine.add(p)}
 let system=0,gpu=0;for(const p of mine){try{
  system+=1024*+(fs.readFileSync(`/proc/${p}/smaps_rollup`,'utf8').match(/^Pss:\s+(\d+)/m)?.[1]||0);
  for(const f of fs.readdirSync(`/proc/${p}/fdinfo`)){const t=fs.readFileSync(`/proc/${p}/fdinfo/${f}`,'utf8');for(const m of t.matchAll(/^drm-total-\S+:\s+(\d+)\s*(KiB|MiB)?/gm))gpu+=+m[1]*(m[2]==='MiB'?1048576:1024)}}catch{}}
 return{systemMB:MB(system),gpuMB:MB(gpu)};
}
const R={rooms:dungeon?null:wild?1:n,floor:dungeon?path.basename(dungeon):wild?'7680 x 4320 woodland':Object.values(layout(n)).slice(2).join(' x '),reuse:!painted,browser:firefox?'firefox':'chrome',tests:{}},T0=Date.now();
// run one test within the time limit; on timeout record what the tiles were doing
let d;const state=()=>d.ev(`JSON.stringify({level:tileLevel(),held:TILES.map.size,painted:TILES.painted,waiting:!!TILES.timer,lastTileMs:TILES.tileMs.slice(-3).map(Math.round)})`).catch(e=>e.message);
async function test(name,fn){const t=Date.now();let timer;
 try{R.tests[name]=await Promise.race([fn(),new Promise((_,no)=>timer=setTimeout(()=>no(Error('timeout')),LIMIT))])}
 catch(e){R.tests[name]={failed:e.message,after:Date.now()-t,bottleneck:e.message==='timeout'?await state():undefined}}
 clearTimeout(timer);R.tests[name].seconds=Math.round((Date.now()-t)/100)/10;console.log(name.padEnd(10),JSON.stringify(R.tests[name]))}
const idleTiles=(ms=30000)=>d.ev(`new Promise(r=>{const t=performance.now();(function f(){(!TILES.timer&&!TILES.loading&&!TILES.paint)||performance.now()-t>${ms}?r(performance.now()-t):setTimeout(f,20)})()})`);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'bdb-build-scale-'));
try{
 const file=dungeon?build(dungeon,path.join(root,path.basename(dungeon)+'.html')).out:build(wild?wildFixture(root,{reuse:painted?false:undefined}):scaleFixture(n,root,{reuse:painted?false:undefined})).out;let mem={};
 await test('cold start',async()=>{const t=Date.now();d=firefox?await launchFirefox(file,{show}):await launch(file);const ms=Date.now()-t;
  const e=JSON.parse(await d.ev(`JSON.stringify({tiled:TILES.on,baseMs:Math.round(TILES.baseMs),base:TILES.base?[TILES.base.w,TILES.base.h]:null,walls:SIGHT.walls.length,budgetMB:Math.round(TILES.budget/1048576),reusable:{variants:REUSE.made,textures:REUSE.tex.size,MB:Math.round(REUSE.bytes/1048576),ms:Math.round(REUSE.ms)},gpu:(()=>{const x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()})`));
  mem.start=memory(d.profile);return{readyMs:ms,...e}});
 if(!d)throw Error('the page did not open');
 await d.ev('begin()');await d.ev(`(()=>{for(const r of CFG.rooms)ALL.seen[r.id]=true;save()})()`);
 await test('tiles',async()=>JSON.parse(await d.ev(`(()=>{const o={};for(const q of[2,1]){const U=TILES.T/q,a=TILES.A/q,paint=[],upload=[];
   for(const[fx,fy]of[[.1,.1],[.5,.1],[.9,.1],[.3,.5],[.7,.5],[.1,.9],[.5,.9],[.9,.9]]){const ix=Math.floor(FW*fx/U),iy=Math.floor(FH*fy/U);
    let t=performance.now();const L=paintArea(ix*U-a,iy*U-a,U+2*a,U+2*a,q);paint.push(performance.now()-t);
    t=performance.now();const s=tileSprite(L);gl.finish();upload.push(performance.now()-t);freeSprite(s)}
   const st=v=>({mean:Math.round(v.reduce((x,y)=>x+y)/v.length),max:Math.round(Math.max(...v))});o['q'+q]={paintMs:st(paint),uploadMs:st(upload)}}
  return JSON.stringify(o)})()`)));
 const peak={systemMB:0,gpuMB:0};
 await test('travel',async()=>{
  await d.ev(`window.__seen=new Set()`);const visits=[];
  for(const[fx,fy]of[[.15,.2],[.5,.2],[.85,.2],[.85,.8],[.5,.8],[.15,.8],[.15,.2]]){   // the last is a return to the first
   const p0=await d.ev('TILES.painted'),u0=await d.ev('TILES.reused'),ms0=await d.ev('TILES.tileMs.length');
   await d.ev(`(()=>{view.z=zoomMax()/2;view.cx=FW*${fx};view.cy=FH*${fy};viewChanged()})()`);await sleep(30);
   const fill=Math.round(await idleTiles(LIMIT/2));await d.ev(`for(const t of TILES.map.values())__seen.add(t)`);
   const painted=await d.ev('TILES.painted')-p0,paintMs=painted?Math.round(await d.ev(`TILES.tileMs.slice(-${painted}).reduce((a,b)=>a+b,0)`)):0;
   visits.push({fillMs:fill,painted,reused:await d.ev('TILES.reused')-u0,paintMs});const m=memory(d.profile);peak.systemMB=Math.max(peak.systemMB,m.systemMB);peak.gpuMB=Math.max(peak.gpuMB,m.gpuMB)}
  const s=JSON.parse(await d.ev(`JSON.stringify({held:TILES.map.size,painted:TILES.painted,tileMB:Math.round(TILES.bytes/1048576),budgetMB:Math.round(TILES.budget/1048576),
   freed:[...__seen].filter(t=>![...TILES.map.values()].includes(t)).length,freedStillAlive:[...__seen].filter(t=>![...TILES.map.values()].includes(t)&&(gl.isTexture(t.a)||gl.isTexture(t.m))).length})`));
  const fill=visits.reduce((a,v)=>a+v.fillMs,0),paint=visits.reduce((a,v)=>a+v.paintMs,0);
  const lib=JSON.parse(await d.ev(`JSON.stringify({variants:REUSE.made,textures:REUSE.tex.size,MB:Math.round(REUSE.bytes/1048576)})`));
  return{...s,visits,fillMsTotal:fill,paintMsTotal:paint,paintShare:Math.round(100*paint/Math.max(1,fill))+'%',reusable:lib}});
 await test('memory',async()=>{await d.ev('fitMap()');await sleep(3000);const settled=memory(d.profile);
  return{start:mem.start,peak,settled,heapMB:await d.ev('performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null')}});
 await test('dm',async()=>{if(await d.ev('scene.rooms.length<2'))return{entireMap:'none: one room on the floor',errors:d.errors.length,errorText:d.errors.slice(0,3)};const ok=await d.openDM();if(ok){await d.dm('overview');await sleep(800);await d.dm('overview')}return{entireMap:ok,errors:d.errors.length,errorText:d.errors.slice(0,3)}});
 await d.close();
}finally{fs.rmSync(root,{recursive:true,force:true})}
R.seconds=Math.round((Date.now()-T0)/1000);if(out)fs.writeFileSync(out,JSON.stringify(R,null,1));
const bad=Object.values(R.tests).some(t=>t.failed)||R.tests.dm?.errors>0||R.tests.travel?.freedStillAlive>0||R.tests.travel?.tileMB>R.tests.travel?.budgetMB;
console.log(`\n${dungeon?path.basename(dungeon):wild?'woodland':n+' chambers'}${painted?' (painted)':''} in ${R.browser}: ${R.seconds} s, ${bad?'PROBLEMS ABOVE':'all tests completed'}`);process.exit(bad?1:0);
