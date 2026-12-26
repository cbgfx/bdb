import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bake} from './bake.mjs';
import {launch} from './browser.mjs';
import {testArtifacts} from './test-artifacts.mjs';

const shots=testArtifacts('spell-layer'),source=path.join(shots,'source'),out=path.join(shots,'spells.html');
fs.mkdirSync(source);
fs.copyFileSync(fileURLToPath(new URL('./fixtures/spell-layer.js',import.meta.url)),path.join(source,'dungeon.js'));
await bake(source,out,{quiet:true});
const d=await launch(out,{shots,width:1280,height:720});
async function until(expr){
 for(let i=0;i<150;i++){if(await d.ev(expr))return;await d.sleep(40)}
 throw Error('Timed out waiting for '+expr);
}
const polygon=(x,y,w,h)=>({kind:'polygon',points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
const circle=(x,y,radius)=>({kind:'circle',center:[x,y],radius});
const place=effect=>d.ev('BWB_SPELLS.place('+JSON.stringify(effect)+')');
const rgb=(x,y)=>d.ev(`(()=>{
 frame(performance.now());
 const [left,top,right,bottom]=VIEWR,c=gl.canvas;
 const u=Math.floor((${x}-left)*c.width/(right-left)),v=Math.floor((1-(${y}-top)/(bottom-top))*c.height);
 const p=new Uint8Array(4);gl.readPixels(u,v,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return [...p];
})()`);
const brightness=p=>p[0]+p[1]+p[2];
const ids=floor=>d.ev('BWB_SPELLS.list('+JSON.stringify(floor)+').map(x=>x.id)');
try{
 assert.deepEqual(await d.ev('SCENE_LAYERS'),['terrain','architecture','furniture','interactive','overhead','spells','lighting','fog']);
 await d.ev('Object.assign(view,{z:4,cx:550,cy:218});viewChanged()');
 await until("tileLevel()===2&&tilesIn(2,VIEWR,0).every(([x,y])=>TILES.map.has(tileKey(scene.id,2,x,y)))");
 const bare=await rgb(535,170);
 await d.ev("window.originalSurfaces=[gl.canvas,fx.canvas,$('fog'),TILES.base.a]");
 assert.ok(await d.ev('spellProgram===null'), 'no shader or buffer is allocated before an effect is shown');
 assert.ok(await d.ev('clearLine(790,130,860,130)')===false,'authored wall blocks sight');
 const unblocked=await rgb(605,112);
 await place({id:'barrier',floor:'hall',persistent:true,shape:polygon(548,55,12,215),
  blocks:{light:true,movement:true},fill:[.63,.79,.91,.32],interaction:'fixture-impact'});
 const shadowed=await rgb(605,112);
 assert.ok(brightness(shadowed)<brightness(unblocked),'light-only barrier casts a geometric shadow');
 assert.ok(await d.ev("clearLine(480,112,605,112)&&BWB_SPELLS.blocksMovement('hall',[480,112],[605,112])"));
 await d.ev('BWB_SPELLS.remove("barrier")');
 assert.deepEqual(await rgb(605,112),unblocked,'removing the barrier clears its shadow');
 await d.ev('BWB_SPELLS.undo()');
 assert.deepEqual(await rgb(605,112),shadowed,'undo restores the same barrier and shadow');

 await d.ev("window.spellEvents=[];BWB_SPELLS.subscribe(change=>spellEvents.push(change))");
 await place({id:'field',floor:'hall',persistent:true,shape:circle(540,170,112),fill:[1,.1,.1,.38],attenuation:.55,interaction:'fixture-area'});
 await place({id:'obscurer',floor:'hall',shape:polygon(525,130,170,125),fill:[.17,.28,.79,.24],blocks:{sight:true}});
 const combined=await rgb(535,170);
 assert.notDeepEqual(combined,bare,'spell overlay composites above the overhead sprite');
 assert.ok((await rgb(502,166))[0]>(await rgb(502,166))[2],'the field renders west of the detail tile boundary');
 assert.notDeepEqual(await rgb(560,173),await rgb(720,173));
 assert.ok(await d.ev("!clearLine(495,168,720,168)&&!spellObscuresPoint(495,168)&&spellObscuresPoint(560,168)"));
 assert.deepEqual(await d.ev("BWB_SPELLS.at('hall',535,170).map(r=>r.id)"),['field','obscurer']);
 assert.equal(await d.ev('spellEvents[0].after.interaction'),'fixture-area');
 await d.ev('BWB_SPELLS.remove("field");BWB_SPELLS.undo()');
 assert.deepEqual(await rgb(535,170),combined,'undo preserves the original overlap order');
 const moved=await d.ev(`BWB_SPELLS.place({...BWB_SPELLS.list('hall').find(e=>e.id==='obscurer'),shape:${JSON.stringify(circle(770,225,26))}})`);
 assert.equal(moved.before.id,moved.after.id);
 assert.deepEqual(await d.ev("BWB_SPELLS.at('hall',535,170).map(r=>r.id)"),['field']);
 await d.ev('BWB_SPELLS.undo()');
 assert.deepEqual(await d.ev("BWB_SPELLS.at('hall',535,170).map(r=>r.id)"),['field','obscurer']);
 assert.ok(await d.ev("[gl.canvas,fx.canvas,$('fog'),TILES.base.a].every((s,i)=>s===originalSurfaces[i])&&TILES.bytes<=TILES.budget&&SCENE_ART.bytes<=SCENE_ART.budget"),'the spell layer reuses render surfaces within the tile and scene budgets');

 const litBefore=await rgb(660,95);
 await place({id:'emitter',floor:'hall',shape:circle(660,95,28),light:{position:[660,95],height:90,radius:168,colour:[.68,.78,1],strength:1.6}});
 assert.ok(brightness(await rgb(660,95))>brightness(litBefore),'spell lights feed the material-aware pass');
 await d.ev('BWB_SPELLS.remove("emitter")');
 await d.ev(`(()=>{
  for(let i=0;i<NL+3;i++)BWB_SPELLS.place({id:'budget-'+i,floor:'hall',
   shape:{kind:'circle',center:[650+i,95],radius:5},
   light:{position:[650+i,95],height:80,radius:120,colour:[.68,.78,1],strength:.06}});
  frame(performance.now(),true);frame(performance.now(),true);
 })()`);
 assert.ok(await d.ev('environmentalSample.radii.length>NL&&gl.getError()===gl.NO_ERROR'),
  'adding spell emitters above the light budget maintains a valid shader sample');
 await d.ev(`for(let i=0;i<NL+3;i++)BWB_SPELLS.remove('budget-'+i)`);

 const seenBefore=await d.ev('JSON.stringify(ALL.seen)');
 await place({id:'hidden-tint',floor:'hall',shape:circle(600,360,32),fill:[1,0,0,1]});
 assert.equal(await d.ev('JSON.stringify(ALL.seen)'),seenBefore);
 assert.ok(await d.ev(`(()=>{
  frame(performance.now());const c=$('fog'),[l,t,r,b]=VIEWR;
  return c.getContext('2d').getImageData((600-l)*c.width/(r-l),(360-t)*c.height/(b-t),1,1).data[3]===255;
 })()`),'fog composites above spells in concealed rooms');

 assert.ok(await d.openDM());
 if(!await d.ev('OV'))await d.dm('overview');
 else await d.dmEv(`document.querySelector('[data-tab="map"]')?.click()`);
 await until("OVT>=0&&DM.document.getElementById('ovc').clientWidth>0");
 const canvasPixel=`(()=>{const c=document.getElementById('ovc');return [...c.getContext('2d').getImageData(Math.round(c.width*690/2160),Math.round(c.height*87/1020),1,1).data]})()`;
 const before=await d.dmEv(canvasPixel),player=await rgb(690,87);
 const commands=await ids('hall');
 await d.ev(`BWB_SPELLS.preview({floor:'hall',shape:${JSON.stringify(circle(690,87,40))}})`);
 await until("OVT>=0");
 assert.notDeepEqual(await d.dmEv(canvasPixel),before,'targeting preview is painted on the DM overview');
 assert.deepEqual(await rgb(690,87),player,'preview leaves the player canvas untouched');
 assert.deepEqual(await ids('hall'),commands);
 assert.equal(await d.dmEv(`(()=>{const c=document.getElementById('ovc').getBoundingClientRect();
  return opener.BWB_SPELLS.overviewPoint(c.left+c.width/2,c.top+c.height/2).x})()`),1080);
 await d.shot('01-world-spanning-effects');
 await d.ev('DM.close()');

 await place({id:'brief',floor:'hall',shape:circle(606,95,36),persistent:true,durationMs:800,fill:[1,1,0,.5]});
 await d.ev("goTo('vault')");await until("scene.id==='cellar'");
 assert.equal(await d.ev('activeSpells.length'),0);
 assert.equal(await d.ev('spellPreview'),null);
 assert.equal(await d.ev("BWB_SPELLS.at('hall',535,170).length"),2);
 await until("!BWB_SPELLS.list('hall').some(r=>r.id==='brief')");
 assert.equal(await d.ev("spellEvents.find(e=>e.before?.id==='brief').cause"),'expire');
 assert.ok((await d.idle()).still,'expiration on an inactive floor never starts an active render loop');
 assert.ok(await d.openDM());
 await d.dmEv(`document.body.classList.contains('bwb-wide')`)||assert.equal(await d.ev('ovOn()'),false,'a narrow window hides the single-room overview');
 assert.ok(await d.ev('BWB_SPELLS.targeting(true)&&ovOn()&&OV'));
 await until("OVT>=0&&DM.document.getElementById('ovc').clientWidth>0");
 assert.ok(await d.ev("BWB_SPELLS.targeting(false)&&ovOn()===dmWide&&OV===dmWide"));
 // the DM's own path: pick in the Spells tab, Target on map, then aim and click on the main map
 const castBefore=await d.ev('BWB_SPELLS.list(scene.id).length');
 await d.dmEv(`document.getElementById('tab-spells').click()`);
 const press=name=>d.dmEv(`(()=>{const b=[...document.querySelectorAll('#panel-spells button')].find(b=>b.textContent.trim().startsWith(${JSON.stringify(name)}));if(b)b.click();return!!b})()`);
 assert.ok(await press('Fog Cloud')&&await press('Target on map'),'the Spells tab offers Fog Cloud and Target on map');
 assert.ok(await d.ev('!!spellTarget'),'aiming starts immediately on the main map');
 assert.equal(await d.ev('dmActiveTab'),'spells','the DM window stays on the Spells tab');
 const aim=await d.ev('[innerWidth/2+(300-view.cx)*scale,innerHeight/2+(185-view.cy)*scale]');
 await d.tapScreen(...aim);
 await until(`BWB_SPELLS.list(scene.id).length===${castBefore}+1&&!spellTarget`);
 assert.ok(await press('Target on map'));await d.dmMap();
 await until("OVT>=0&&DM.document.getElementById('ovc').offsetParent!==null");
 await d.dmTap('#ovc');
 await until(`BWB_SPELLS.list(scene.id).length===${castBefore}+2&&!spellTarget`);   // the DM's own map still works too
 await d.ev(`BWB_SPELLS.list(scene.id).filter(e=>e.spellId==='s_fog_cloud').forEach(e=>BWB_SPELLS.remove(e.id))`);
 await d.ev('DM.close()');

 const indoorBefore=await rgb(300,185),outsideBefore=await rgb(600,185);
 const sleet=await d.ev(`(()=>{
  BWB_SPELLS.cast('s_sleet_storm',{origin:[300,185]},{snap:false});
  const spell=BWB_SPELLS.list('cellar').find(effect=>effect.spellId==='s_sleet_storm');
  return {id:spell?.id,shape:spell?.shape,inside:BWB_SPELLS.at('cellar',539,185).some(effect=>effect.id===spell?.id),
   outside:BWB_SPELLS.at('cellar',541,185).some(effect=>effect.id===spell?.id)};
 })()`);
 assert.deepEqual(sleet.shape,circle(300,185,240),'Sleet Storm covers its 20-foot radius');
 assert.ok(sleet.inside&&!sleet.outside,'Sleet Storm hit testing stops at the footprint');
 assert.notDeepEqual(await rgb(300,185),indoorBefore,'Sleet Storm is visible indoors');
 assert.deepEqual(await rgb(600,185),outsideBefore,'Sleet Storm leaves pixels outside its footprint alone');
 await d.ev(`BWB_SPELLS.remove(${JSON.stringify(sleet.id)})`);

 await place({id:'cellar-light',floor:'cellar',shape:circle(300,185,85),persistent:true,fill:[.3,.2,1,.3]});
 // Simulate a timed persistent effect that elapsed while the browser was closed.
 await d.ev(`ALL.spells.push(
  {id:'offline-expired',floor:'cellar',shape:{kind:'circle',center:[300,185],radius:20},persistent:true,expiresAt:Date.now()-1}
 );store()`);
 await d.restartBrowser();
 assert.equal(await d.ev('scene.id'),'cellar');
 assert.deepEqual(await ids('cellar'),['cellar-light']);
 assert.deepEqual(await ids('hall'),['barrier','field'],'persistent effects survive restart, session effects do not');
 await d.ev("goTo('east')");await until("scene.id==='hall'");
 assert.deepEqual(await d.ev("activeSpells.map(e=>e.record.id)"),['barrier','field']);
 await d.ev('BWB_SPELLS.remove("field");BWB_SPELLS.remove("barrier")');
 assert.deepEqual(await ids('hall'),[]);
 await d.ev('BWB_SPELLS.undo()');
 assert.deepEqual(await ids('hall'),['barrier']);
 await d.ev('resetFloor()');
 assert.deepEqual(await ids('hall'),[]);
 assert.deepEqual(await ids('cellar'),['cellar-light']);
 await d.ev('resetAll()');
 assert.deepEqual(await ids(),[]);
 assert.ok((await d.idle()).still,'removed effects leave no render loop');
 assert.deepEqual(await d.ev('[PREPARED_STATE.paintCalls,PREPARED_STATE.tilePaintCalls,PREPARED_STATE.spritePaintCalls,PREPARED_STATE.fallbacks]'),[0,0,0,[]]);
 assert.ok(!d.requests.some(u=>/^(https?|wss?):/.test(u)));
 assert.deepEqual(d.errors,[]);
}finally{await d.close()}
console.log('ALL PASS spell rendering, geometry, DM targeting and lifecycle in '+shots);
