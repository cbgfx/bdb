// Mechanisms, liquids, auras, structures and scene states (engine/mechanisms.js), on scripts/fixtures/mechanism-works.
//   1. the rules in Node: references, stops, regions, presets, trigger cycles, scene states, poses
//   2. the compiler refuses a broken adventure, with the reason
//   3. what scene states cost: package size with and without them, and which artwork a change compiles
//   4. in the runtime: lazy residency of scene artwork, no painting in play, pacing while mechanisms move,
//      a recursive trigger stopped, and switching adventures away and back
// The fixture's own test.mjs (run by all.mjs through test.mjs) plays every mechanism with real input.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mechanismRules} from './adventure.mjs';
import {bake} from './bake.mjs';
import {launch} from './browser.mjs';
import {launchFirefox,hasFirefox} from './firefox.mjs';
import {buildRuntime} from './runtime.mjs';
import {testArtifacts} from './test-artifacts.mjs';

let failed=0;
const ok=(name,pass,info='')=>{if(!pass)failed++;console.log((pass?'PASS  ':'FAIL  ')+name+(info&&!pass?'   '+info:''))};
const FIXTURE=fileURLToPath(new URL('./fixtures/mechanism-works',import.meta.url));
const shots=testArtifacts('mechanisms');

/* ---- 1. rules ---- */
const {rules:R,liquids,atmospheres}=mechanismRules();
const room=JSON.parse(fs.readFileSync(path.join(FIXTURE,'rooms/works/room.json'),'utf8'));
const vault=JSON.parse(fs.readFileSync(path.join(FIXTURE,'rooms/vault/room.json'),'utf8'));
const adventure=JSON.parse(fs.readFileSync(path.join(FIXTURE,'adventure.json'),'utf8'));
const specs=[...room.mechanisms,...vault.mechanisms];
const ctx={rooms:['works','vault'],objects:room.objects.map(o=>o.id),liquids,atmospheres,overlays:room.overlays.map(o=>o.id),scenes:adventure.scenes.map(s=>s.id)};
const v=R.validate(specs,ctx);
ok('the fixture validates: '+specs.length+' mechanisms',!v.errors.length&&!v.warnings.length,JSON.stringify(v));
ok('its scene states validate',!R.validateScenes(adventure.scenes,{...ctx,mechanisms:specs}).errors.length);
ok('the Astral Sea is a liquid with a surface of its own, not water',/^EFFECTS\.nebula=/m.test(fs.readFileSync(fileURLToPath(new URL('../engine/light.js',import.meta.url)),'utf8'))&&liquids.includes('astral'));
ok('presets: five liquids and five atmospheres in the library',['water','magicWater','lava','acid','blood'].every(n=>liquids.includes(n))&&['corruption','consecration','instability','haunting','arcane'].every(n=>atmospheres.includes(n)));
const T=(id,extra={})=>({id,type:'transform',asset:'leverArm',x:0,y:0,stops:['a','b'],...extra});
const errs=(list,c=ctx)=>R.validate(list,c).errors.join('\n');
ok('an output naming an unknown mechanism is refused',/unknown mechanism ghost/.test(errs([T('a',{on:{change:{mech:'ghost',stop:'a'}}})])));
ok('a set to a stop the target lacks is refused',/b has no stop c/.test(errs([T('a',{on:{change:{mech:'b',stop:'c'}}}),T('b')])));
ok('a reveal of an unknown room is refused',/unknown room attic/.test(errs([T('a',{on:{'reach:b':{reveal:'attic'}}})])));
ok('an event a mechanism never fires is refused',/no such event/.test(errs([T('a',{on:{'reach:z':{log:'x'}}})])));
ok('a condition on an unknown object is refused',/unknown object nothing/.test(errs([T('a',{requires:[{object:'nothing'}]})])));
ok('an unknown liquid preset is refused',/unknown liquid preset mercury/.test(errs([{id:'q',type:'liquid',preset:'mercury',region:[[0,0,60,60]]}])));
ok('a malformed region is refused',/region must be/.test(errs([{id:'q',type:'liquid',preset:'water',region:{rects:[[0,0,-5,60]]}}])));
ok('a path with one point is refused',/two or more/.test(errs([T('a',{motion:{kind:'path',points:[[0,0]]}})])));
ok('chains without an anchor or an object point are refused',/chains is a list/.test(errs([T('a',{chains:[{from:[0,0]}]})])));
ok('hit stops must be stops of the mechanism',!errs([T('a',{hit:{r:9,stops:['a','b']}})])&&/hit stops/.test(errs([T('a',{hit:{r:9,stops:['a','nope']}})])));
ok('a drawbridge with chains, a projectile in flight and a fixture with unlit artwork validate',!errs([T('a',{chains:[{from:[0,0],to:[0,40]}]}),T('b',{flight:true}),{id:'c',type:'lights',asset:'brazier',offOptions:{coal:[70,50,45]},flame:true,lights:[{x:0,y:0}]}]));
ok('only arcane instability crackles with veins; the other auras glow',(()=>{const p=JSON.parse(fs.readFileSync(path.join(path.dirname(FIXTURE),'../../library/atmospheres.json'),'utf8')).presets;return Object.keys(p).filter(k=>p[k].caustics).join()==='instability'})());
ok('two mechanisms with one id are refused',/share this id/.test(errs([T('a'),T('a')])));
const runaway=R.validate([T('a',{on:{change:{mech:'b',action:'toggle'}}}),T('b',{on:{change:{mech:'a',action:'toggle'}}})],ctx);
ok('a toggle loop between two mechanisms is refused as runaway',runaway.errors.some(e=>/trigger cycle a → b → a/.test(e)&&/never settle/.test(e)),JSON.stringify(runaway));
const settles=R.validate([T('a',{on:{'reach:b':{mech:'b',stop:'b'}}}),T('b',{on:{'reach:b':{mech:'a',stop:'b'}}})],ctx);
ok('a loop of sets only is a warning, since it settles',!settles.errors.length&&settles.warnings.some(w=>/settles/.test(w)),JSON.stringify(settles));
const self=R.validate([T('a',{on:{change:{mech:'a',action:'next'}}})],ctx);
ok('a mechanism that steps itself on change is refused',self.errors.some(e=>/a → a/.test(e)));
ok('a base scene that overrides anything is refused',/base state/.test(R.validateScenes([{id:'x',set:{mechanisms:{a:'b'}}}],{mechanisms:[T('a')]}).errors.join()));
ok('a scene naming an unknown stop is refused',/a has no stop zz/.test(R.validateScenes([{id:'x'},{id:'y',set:{mechanisms:{a:'zz'}}}],{mechanisms:[T('a')]}).errors.join()));
ok('a scene with an unknown kind of override is refused',/not floors/.test(R.validateScenes([{id:'x'},{id:'y',set:{floors:{}}}],{mechanisms:[]}).errors.join()));
const near=(a,b)=>Math.abs(a-b)<1e-6;
const path3=R.pose({x:0,y:0,motion:{kind:'path',points:[[0,0],[100,0],[100,100]]}},.75);
ok('a path platform is at the right point along its length',near(path3.x,100)&&near(path3.y,50),JSON.stringify(path3));
const hinge=R.pose({x:30,y:0,motion:{kind:'hinge',pivot:[0,0],angle:Math.PI/2}},1);
ok('a hinged leaf swings about its pin',near(hinge.x,0)&&near(hinge.y,30)&&near(hinge.rot,Math.PI/2));
const tilt=R.pose({x:0,y:0,motion:{kind:'tilt',edge:'top',length:60}},1);
ok('a tilted trapdoor is foreshortened, moved towards its hinge, and raised',tilt.sy<.2&&tilt.y<0&&near(tilt.z,30),JSON.stringify(tilt));
const lift=R.pose({x:0,y:0,stops:[{id:'l',z:-90},{id:'f',z:0},{id:'r',z:140}]},.75);
ok('stop poses interpolate between their neighbours',near(lift.z,70)&&lift.sx===1&&lift.sy===1);
ok('a reachable stop is reported as an event',R.eventsOf(T('a')).includes('reach:b')&&R.eventsOf(T('a')).includes('leave:a'));

/* ---- 2. the compiler refuses a broken adventure ---- */
const copy=name=>{const dir=path.join(shots,name);fs.rmSync(dir,{recursive:true,force:true});fs.cpSync(FIXTURE,dir,{recursive:true,filter:f=>!/[\\/](\.bwb-cache|test\.mjs)$|\.bwb$/.test(f)});return dir};
const editJSON=(dir,file,fn)=>{const f=path.join(dir,file),j=JSON.parse(fs.readFileSync(f,'utf8'));fn(j);fs.writeFileSync(f,JSON.stringify(j,null,1))};
const refused=async(name,fn,re)=>{const dir=copy(name);fn(dir);let e=null;try{await bake(dir,path.join(dir,'x.bwb'),{quiet:true})}catch(x){e=x}ok('the compiler refuses '+name.replace(/-/g,' '),e&&re.test(e.message),e?.message||'built');};
await refused('an-unknown-target',d=>editJSON(d,'rooms/works/room.json',j=>{j.mechanisms.find(m=>m.id==='plate').on['reach:down'][0].mech='portculis'}),/unknown mechanism portculis/);
await refused('a-runaway-loop',d=>editJSON(d,'rooms/works/room.json',j=>{j.mechanisms.find(m=>m.id==='lift').on={change:{mech:'ferry',action:'toggle'}};j.mechanisms.find(m=>m.id==='ferry').on={change:{mech:'lift',action:'next'}}}),/never settle/);
await refused('a-scene-with-a-missing-stop',d=>editJSON(d,'adventure.json',j=>{j.scenes[1].set.mechanisms.lamps='dim'}),/lamps has no stop dim/);
await refused('an-overlay-without-artwork',d=>editJSON(d,'rooms/works/room.json',j=>{j.overlays[0].sprite='missing'}),/names no sprite/);

/* ---- 3. what scene states cost ---- */
const base=copy('without-scenes');
editJSON(base,'adventure.json',j=>{delete j.scenes});
editJSON(base,'rooms/works/room.json',j=>{j.overlays=[];j.sprites=j.sprites.filter(s=>s.id!=='corrupt-floor')});
const out=path.join(shots,'works.bwb');
const step=async(label,dir)=>{const r=await bake(dir,out,{quiet:true});const s=r.summary;return{label,bytes:fs.statSync(out).size,compiled:s.built.length,built:s.built,reused:s.reused.length,ms:r.elapsedMs}};
const rows=[await step('mechanisms, no scene states (cold)',base)];
editJSON(base,'adventure.json',j=>{j.scenes=adventure.scenes.map(s=>{const c=JSON.parse(JSON.stringify(s));if(c.set?.overlays)delete c.set.overlays;return c})});
rows.push(await step('+ four scene states (data only)',base));
fs.copyFileSync(path.join(FIXTURE,'rooms/works/corrupt.js'),path.join(base,'rooms/works/corrupt.js'));
editJSON(base,'rooms/works/room.json',j=>{j.sprites.push({id:'corrupt-floor',file:'corrupt.js',lazy:true});j.overlays=room.overlays});
editJSON(base,'adventure.json',j=>{j.scenes=adventure.scenes});
rows.push(await step('+ one prepared overlay for the corrupted scene',base));
console.log('\n  build                                            package     compiled  reused   ms');
for(const r of rows)console.log('  '+r.label.padEnd(48)+(r.bytes/1024).toFixed(1).padStart(8)+' KB'+String(r.compiled).padStart(8)+String(r.reused).padStart(9)+String(r.ms).padStart(7));
console.log('');
ok('scene states that only name existing mechanisms and objects compile no artwork',rows[1].compiled===0,JSON.stringify(rows[1].built));
ok('scene states cost under 2 KB of package',rows[1].bytes-rows[0].bytes<2048,rows[1].bytes-rows[0].bytes+' bytes');
ok('a scene overlay compiles only its own sprite',rows[2].compiled===1&&/corrupt-floor/.test(rows[2].built[0]),JSON.stringify(rows[2].built));
ok('every structural state is prepared once, at build time (no damaged or collapsed artwork painted in play)',rows[0].compiled>=9);

/* ---- 4. in the runtime ---- */
const other=path.join(shots,'halls.bwb');
await bake(fileURLToPath(new URL('./fixtures/modular-halls',import.meta.url)),other,{quiet:true});
const d=await launch(buildRuntime(path.join(shots,'runtime.html')).out+'?test&diag=1',{shots,pkg:out});
const until=async(expr,top=false)=>{for(let i=0;i<200;i++){if(await (top?d.top(expr):d.ev(expr)).catch(()=>false))return true;await d.sleep(100)}return false};
try{
 await until('ready');await d.sleep(800);
 const lazy=()=>d.ev(`[...SCENE_ART.entries.get(scene.id).lazy.keys()].map(k=>k.split('\\n')[1])`);
 const r0=JSON.parse(await d.ev('JSON.stringify(BWB_DIAG.report().residency)'));
 ok('scene artwork is not resident before its scene: the corrupted overlay is not loaded',!(await lazy()).includes('corrupt-floor'),JSON.stringify(await lazy()));
 const lazyEnv=(await lazy()).filter(n=>/^env:.*:(damaged|collapsed)$/.test(n));
 ok('no damaged or collapsed structure artwork is resident while everything is intact',!lazyEnv.length,lazyEnv.join());
 await d.ev(`SCENE_STATES.apply('corrupted')`);await until(`[...SCENE_ART.entries.get(scene.id).lazy.values()].every(r=>r.s)`);await d.sleep(600);
 const r1=JSON.parse(await d.ev('JSON.stringify(BWB_DIAG.report().residency)'));
 ok('the corrupted scene loads its overlay on demand',(await lazy()).includes('corrupt-floor'));
 await d.ev(`SCENE_STATES.apply('destroyed')`);await d.sleep(1500);
 const r2=JSON.parse(await d.ev('JSON.stringify(BWB_DIAG.report().residency)'));
 const loaded=await lazy();
 ok('the destroyed scene loads its three collapsed structures',['east-pillar','chasm-bridge','loose-slab'].every(id=>loaded.includes(`env:${id}:collapsed`)),loaded.join());
 const prepared=JSON.parse(await d.ev('JSON.stringify(PREPARED_STATE)'));
 ok('scene changes paint nothing: every state was prepared at build time',prepared.paintCalls===0&&prepared.spritePaintCalls===0&&(prepared.tilePaintCalls||0)===0,JSON.stringify(prepared));
 console.log(`  GPU residency: ${(r0.sceneBytes/1048576).toFixed(2)} MB at the base scene, ${(r1.sceneBytes/1048576).toFixed(2)} MB corrupted, ${(r2.sceneBytes/1048576).toFixed(2)} MB destroyed (budget ${(r0.sceneBudget/1048576).toFixed(0)} MB)`);
 ok('scene changes stay within the scene budget',r2.sceneBytes<=r2.sceneBudget);
 // pacing while several mechanisms move at once
 await d.ev(`BWB_DIAG.reset();for(const[id,s]of[['lift','raised'],['ferry','east'],['acid','empty'],['corruption','strong'],['lava','flowing'],['pool','full']])BWB_MECH.act(id,'set',s)`);
 await d.sleep(4000);
 const pacing=JSON.parse(await d.ev('JSON.stringify(BWB_DIAG.report().pacing)'));
 console.log(`  pacing with six mechanisms moving: median ${pacing.medianMs} ms, p95 ${pacing.p95Ms} ms, p99 ${pacing.p99Ms} ms, ${pacing.over50ms} frames over 50 ms (${pacing.samples} frames; development GPU, not the HD 530)`);
 ok('frames keep pace while six mechanisms move',pacing.samples>100&&pacing.p95Ms<40,JSON.stringify(pacing));
 // a recursive trigger added at runtime is stopped, and the page stays usable
 await d.ev(`(()=>{const s=BWB_MECH.get('ferry');s.on={change:[{mech:'lift',action:'next'}]};BWB_MECH.get('lift').on={change:[{mech:'ferry',action:'toggle'}]}})()`);
 const loop=JSON.parse(await d.ev(`(()=>{const w=console.warn;console.warn=()=>{};try{return JSON.stringify(BWB_MECH.act('ferry','toggle'))}finally{console.warn=w}})()`));
 ok('a recursive trigger chain runs each step once, stops and is reported',loop.loops.length>=1&&loop.changed.length<=3,JSON.stringify(loop));
 ok('after the loop the page still answers',await d.ev(`typeof BWB_MECH.state('ferry').at==='string'`));
 await d.ev(`(()=>{BWB_MECH.get('ferry').on={change:{log:'a'}};BWB_MECH.get('lift').on={change:{log:'b'}}})()`);
 // switching adventures and back
 const kept=await d.ev(`JSON.stringify([BWB_MECH.state('pool'),BWB_MECH.state('portcullis'),SCENE_STATES.active()])`);
 await d.ev('store()');
 await d.enter(other,true);await until(`ready&&CFG.id==='modular-halls'`);
 const away=[await d.top('document.querySelectorAll("iframe").length'),await d.ev('CFG.id'),await d.ev('BWB_MECH.state("pool")===null&&!BWB_MECH.list().length')];
 ok('switching away: one adventure frame, and the other adventure runs alone with no mechanisms of the first',away[0]===1&&away[1]==='modular-halls'&&away[2]===true,JSON.stringify(away));
 await d.enter(out,true);await until(`ready&&CFG.id==='mechanism-works'`);await d.sleep(500);
 ok('switching back: mechanism and scene state as they were left',await d.ev(`JSON.stringify([BWB_MECH.state('pool'),BWB_MECH.state('portcullis'),SCENE_STATES.active()])`)===kept);
 ok('switching back: no graphics context lost',!await d.ev('gl.isContextLost()'));
}finally{await d.close?.()}

/* ---- 5. the same package with real pointer input in Firefox, as at the table ---- */
if(!hasFirefox())console.log('NOT RUN: Firefox is not installed, so real pointer input on mechanisms is untested');
else{
 const f=await launchFirefox(path.join(shots,'runtime.html')+'?test',{pkg:out});
 const J=async(e,where)=>JSON.parse(await(where==='dm'?f.dmEv:f.ev)(`JSON.stringify(${e})`));
 const at=(x,y)=>J(`(()=>{const b=$('hit').getBoundingClientRect();return[b.left+${x}/FW*b.width,b.top+${y}/FH*b.height]})()`);
 const over=async(x,y)=>{const b=await J(`(()=>{const b=document.getElementById('ovc').getBoundingClientRect();return[b.left,b.top,b.width,b.height]})()`,'dm'),[w,h]=await J('[FW,FH]');return[b[0]+x/w*b[2],b[1]+y/h*b[3]]};
 const wait=async(e,where,ms=15000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await J(e,where).catch(()=>false))return true;await f.sleep(150)}return false};
 const menu=()=>J(`(()=>{const m=document.getElementById('dm-ctx-menu');return m&&!m.hidden?m.querySelector('.bwb-ctx-title')?.textContent:null})()`,'dm');
 const item=async label=>{const p=await J(`(()=>{const e=[...document.querySelectorAll('#dm-ctx-menu .bwb-ctx-item')].find(e=>e.textContent.trim().startsWith(${JSON.stringify(label)}));if(!e)return null;const b=e.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]})()`,'dm');if(p)await f.click(...p,'dm');return!!p};
 try{
  await wait('ready&&CFG.id==="mechanism-works"');await f.sleep(800);
  await f.click(...await at(300,470));await wait(`BWB_MECH.state('winch').at==='engaged'`);
  ok('Firefox: a real click engages the winch',await J(`BWB_MECH.state('winch').at==='engaged'`));
  await f.click(...await at(410,580));
  ok('Firefox: a real click on the plate raises the portcullis and reveals the vault',await wait(`BWB_MECH.state('portcullis').at==='raised'&&!!ALL.seen.vault&&!room.animating()`));
  await f.shot(path.join(shots,'firefox-01-raised.png'));
  ok('Firefox: the DM window opens',await f.openDM());
  await f.dmMap();await f.sleep(400);
  const lift=await J(`BWB_MECH.pose('lift')`);
  await f.rightClick(...await over(lift.x,lift.y),'dm');
  ok('Firefox: right-click on a mechanism in the DM overview opens its menu',await wait(`(()=>{const m=document.getElementById('dm-ctx-menu');return m&&!m.hidden&&m.querySelector('.bwb-ctx-title')?.textContent==='Lift'})()`,'dm',4000),await menu());
  ok('Firefox: its menu offers every stop',await item('Move to raised'));
  ok('Firefox: choosing a stop moves the lift there',await wait(`BWB_MECH.state('lift').at==='raised'`));
  await f.clickOn('[data-tab="environment"]','dm');await f.sleep(300);
  await f.clickOn('[data-c$="scenestate:corrupted"]','dm');
  ok('Firefox: choosing a scene applies immediately and keeps the raised portcullis',await wait(`SCENE_STATES.active()==='corrupted'&&BWB_MECH.state('corruption').at==='strong'&&BWB_MECH.state('portcullis').at==='raised'`));
  await f.sleep(1500);await f.shot(path.join(shots,'firefox-02-corrupted.png'));
 }finally{await f.close()}
}
console.log(failed?`\n${failed} FAILED`:'\nALL PASS');
process.exit(failed?1:0);
