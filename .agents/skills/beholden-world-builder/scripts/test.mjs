// Builds a dungeon, plays it in a real browser, saves screenshots.
//   node test.mjs <dungeon-folder>            the compiled .bwb package, played in the BWB Runtime: what the table gets
// Standalone pages, kept for older adventures and quick looks at unfinished artwork:
//   --html        writes an unbaked page into the folder, and the proof release.mjs asks for
//   --isolated    the same page, in a directory of its own
//   --baked       a compiled page, in a directory of its own
// Runs the standard checks below, then <folder>/test.mjs:  export default async d => {...}
// `d` is documented in references/testing.md. Each run gets its own screenshot directory.
import path from'node:path';import fs from'node:fs';import{pathToFileURL}from'node:url';import{build,testDigest}from'./build.mjs';import{bake}from'./bake.mjs';import{launch}from'./browser.mjs';import{buildRuntime}from'./runtime.mjs';
import{testArtifacts}from'./test-artifacts.mjs';import{checkLayout}from'./check-layout.mjs';import{checkIdentity}from'./identity.mjs';import{mustLook,checkLooked,lookSheets,ASK}from'./look.mjs';
const dir=path.resolve(process.argv[2]||'.'),proof=path.join(dir,'.bwb-tested'),rte=!['--html','--isolated','--baked'].some(f=>process.argv.includes(f)),baked=rte||process.argv.includes('--baked'),isolated=baked||process.argv.includes('--isolated');
const shots=testArtifacts('dungeon-'+path.basename(dir)+(rte?'-rte':baked?'-baked':''));
if(!isolated)fs.rmSync(proof,{force:true});
const layout=checkLayout(dir);   // before the build: it takes a second and names every fault at once
for(const s of layout.wrong)console.log('WRONG '+s);for(const a of layout.accepted)console.log(`ACCEPTED ${a.finding}   because: ${a.why}`);
if(layout.wrong.length)console.log('Move or turn what is named. Only what is truly meant goes into layout.json with its reason: see the top of scripts/check-layout.mjs');
const b=baked?await bake(dir,path.join(shots,rte?'dungeon.bwb':'dungeon.html')):build(dir,isolated?path.join(shots,'dungeon.html'):undefined);
const digest=fs.existsSync(path.join(dir,'test.mjs'))?testDigest(dir,b.hash):null;
console.log(`Built ${b.out} (${(b.bytes/1024).toFixed(0)} KB), screenshots in ${shots}`);
const d=rte?await launch(buildRuntime(path.join(shots,'runtime.html')).out+'?test',{shots,pkg:b.out}):await launch(b.out,{shots});let crash;
for(const s of checkIdentity(dir))console.log('LOOK  '+s);
const secrets=async()=>{const s=await d.ev('CFG.rooms.flatMap(r=>r.secrets||[])'),t=(await d.playerText()).toLowerCase();return s.filter(x=>t.includes(x.toLowerCase()))};
try{
 d.check('everything stands where it should (WRONG lines above)',!layout.wrong.length,layout.wrong.length+' to put right');
 await d.rest(1200);d.check('opens straight onto the map, nothing to click',await d.ev('started'));await d.shot('01-start');
 const b=await d.ev(`(()=>{const r=$('bDM').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.left,innerHeight-r.bottom,$('bDM').textContent]})()`);
 d.check('DM button at the bottom left',b[4]==='DM'&&b[2]<40&&b[3]<40,b.join());
 await d.tapScreen(b[0],b[1]);d.check('DM button opens the DM window',await d.until('!!DM&&!DM.closed',3000));await d.sleep(200);await d.ev('DM.close()');await d.sleep(300);
 d.check('nothing loaded from the internet',!d.requests.some(u=>/^(https?|wss?):/.test(u)),d.requests.join());
 const before=await d.ev('gridOn');await d.key('g');d.check('G toggles the grid',before!==await d.ev('gridOn'));await d.key('g');
 // view: wheel zoom at the pointer, left-drag pan, clicks still land on the right thing, 0 fits again
 const T=`$('stage').style.transform`,t0=await d.ev(T),AT=(x,y)=>`(()=>{if(TILES.on)return[innerWidth/2+(${x}-view.cx)*scale,innerHeight/2+(${y}-view.cy)*scale];const b=$('hit').getBoundingClientRect();return[b.left+${x}*b.width/FW,b.top+${y}*b.height/FH]})()`,o=await d.ev(`(()=>{const o=allHits().filter(o=>o.room===room)[0];return o&&[o.id,o.x,o.y]})()`);
 if(o){const at=await d.ev(AT(o[1],o[2]));await d.wheel(at[0],at[1],-400);
  const z=await d.ev('view.z');d.check('mouse wheel zooms in at the pointer',z>1.5&&await d.ev(`(()=>{const p=${AT(o[1],o[2])},a=pt({clientX:0,clientY:0}),z=pt({clientX:innerWidth,clientY:innerHeight}),edge=[a[0]<2||z[0]>FW-2,a[1]<2||z[1]>FH-2];return[${at}].every((v,i)=>Math.abs(p[i]-v)<2||edge[i])})()`),'zoom '+z);
  const hv=await d.ev(`(()=>{const p=${AT(o[1],o[2])};hit.dispatchEvent(new PointerEvent('pointermove',{clientX:p[0],clientY:p[1],bubbles:true}));return String(hoverId)})()`);
  d.check('pointer over an object finds it while zoomed',hv===String(o[0]),hv+' instead of '+o[0]);
  const c0=await d.ev('[view.cx,view.cy]');const from=JSON.parse(await d.ev(`JSON.stringify([[960,540],[760,540],[1160,540],[960,380],[960,700],[620,400]].find(([x,y])=>!find(...pt({clientX:x,clientY:y}))?.drag)||[960,540])`));   // not on something that is itself dragged
  await d.viewDrag(...from,-300,-200);const c1=await d.ev('[view.cx,view.cy]');d.check('dragging with the left button moves the map',c1[0]>c0[0]&&c1[1]>c0[1],c0+' -> '+c1);
  await d.viewDrag(...from,60,40,'right');d.check('the right button never moves it',(await d.ev('[view.cx,view.cy]')).join()===c1.join());await d.key('Escape');
  await d.shot('01b-zoomed');}
 await d.key('0');d.check('0 fits the whole map again',await d.ev(T)===t0&&await d.ev('view.z')===1);
 d.check('fit-map button present',await d.ev(`!!$('bFit')`));
 d.check('fullscreen button present',await d.ev(`!!$('bFull')&&document.fullscreenEnabled!==undefined`));
 const custom=path.join(dir,'test.mjs');
 if(fs.existsSync(custom))await(await import(pathToFileURL(custom).href)).default(d);else d.check('dungeon has its own test.mjs',false,'write one: solution, wrong answers, reset, overrides');
 // standard checks that must hold whatever the dungeon does
 if(!await d.ev('!!DM&&!DM.closed'))d.check('Shift+D opens the DM window',await d.openDM());else d.check('Shift+D opens the DM window',true);
 // the environment controls belong to the framework: every dungeon, every floor, whatever the author wrote
 const env=`(()=>{const q=s=>document.querySelector(s),seen=e=>!!e&&!e.hidden&&e.getClientRects().length>0,head=q('header'),tab=q('#tab-environment');if(!seen(tab))return'Environment tab is hidden';
  if(!seen(head.querySelector('#torch')))return'no Light Level in the header';if(!seen(head.querySelector('[data-c^="daynight:"]')))return'no Day / Night in the header';
  const was=q('.bwb-tab[aria-selected="true"]');tab.click();const w=[...document.querySelectorAll('#panel-environment [data-c^="weather:"]')].filter(seen).map(b=>b.textContent).join();was.click();return w==='Clear,Rain,Snow,Thunderstorm'?'':'weather choices: '+w})()`;
 {const here=await d.ev('room.id');for(const id of await d.ev('SCENES.map(s=>s.rooms[0].id)')){
   await d.ev(`goTo(${JSON.stringify(id)})`);await d.ev(`new Promise(r=>{const want=sceneOf(${JSON.stringify(id)}).id;(function f(){scene.id===want?r():setTimeout(f,25)})()})`);await d.ev('drawDM()');
   const miss=await d.dmEv(env);d.check('Light Level, Day / Night and the four weathers are in the DM window ('+await d.ev('scene.id')+')',!miss,miss)}
  await d.ev(`goTo(${JSON.stringify(here)})`);await d.ev(`new Promise(r=>{const want=sceneOf(${JSON.stringify(here)}).id;(function f(){scene.id===want?r():setTimeout(f,25)})()})`)}
 // DM controls reach the player screen in the same moment, with no delay or reload
 // the camera: the stage's transform on a standard floor, the view itself on a tiled one
 const now=b=>`(()=>{const c=()=>opener.eval('JSON.stringify([view.z,view.cx,view.cy,$("stage").style.transform])'),a=c();document.querySelector('[data-c="${b}"]').click();return a!==c()})()`;
 {const cut=await d.dmEv(`(()=>{const p=document.querySelector('#panel-interactions');if(!p)return'no Interactions panel';const was=p.hidden,style=p.style.display;p.hidden=false;p.style.display='block';const l=[...p.querySelectorAll('.bwb-obj-row')].filter(r=>r.offsetParent&&(r.scrollWidth>r.clientWidth+1||r.getBoundingClientRect().right>p.getBoundingClientRect().right+1)).map(r=>r.textContent.slice(0,60));p.hidden=was;p.style.display=style;return l.join(' | ')})()`);d.check('no Interactions row runs out of its column',!cut,cut)}
 await d.ev('zoomAt(2)');d.check('DM fit changes the player screen at once',await d.dmEv(now('fit'))&&await d.ev('view.z')===1);
 d.check('DM grid toggles the player grid at once',await d.dmEv(`(()=>{const g=opener.eval('gridOn');document.querySelector('[data-c="grid"]').click();return g!==opener.eval('gridOn')})()`));
 await d.dm('grid');
 d.check('DM window has no zoom, pan or screen-size controls',!await d.dmEv(`!!document.querySelector('[data-c="zoomin"],[data-c^="pan:"],[data-c="inch"],#inch')`));
 const x=await d.dmText();d.check('DM window shows every secret for this room',(await d.ev('room.secrets||[]')).every(s=>x.toLowerCase().includes(s.toLowerCase())),'secrets missing from DM screen: '+await d.ev('room.id')+' '+x.slice(0,300));
 const all0=await d.ev('JSON.stringify(ALL)');await d.dm('resetall');
 d.check('Reset Dungeon asks first, and changes nothing until Yes',!!(await d.dmEv(`document.querySelector('[data-c="resetall:yes"]')`))&&(await d.ev('JSON.stringify(ALL)'))===all0);
 await d.dm('resetall:no');d.check('Cancel keeps everything as it was',!(await d.dmEv(`document.querySelector('[data-c="resetall:yes"]')`))&&(await d.ev('JSON.stringify(ALL)'))===all0);
 if(await d.ev('CFG.rooms.length===1'))d.check('one room: Map overview is available without room or floor navigation',await d.dmEv(`!!document.querySelector('[data-c="overview"]')&&!document.querySelector('[data-c^="floor:"],[data-c^="room:"],[data-c="resetfloor"]')`));
 await d.dm(await d.dmEv(`!!document.querySelector('[data-c="resetfloor"]')`)?'resetfloor':'reset');d.check('reset restores the starting state',await d.ev('JSON.stringify(S)===JSON.stringify(room.state())'));
 const leak=await secrets();d.check('no DM secrets in player text',!leak.length,leak.join(' | '));
 await d.ev('S.__probe=1,save()');await d.reload();d.check('state survives a refresh',(await d.state()).__probe===1);await d.ev('resetRoom()');
 // static-first: once its mechanisms settle, every floor paints at most at the decorative rate and reuses its lit floor
 const floors=await d.ev('SCENES.map(s=>s.rooms[0].id)'),home=await d.ev('room.id');
 for(const id of floors){
  await d.ev(`goTo(${JSON.stringify(id)})`);
  if(baked)await d.ev(`new Promise(r=>{const want=sceneOf(${JSON.stringify(id)}).id;(function f(){scene.id===want?r():setTimeout(f,25)})()})`);
  const{paints,shading,legacy,moving}=await d.idle();
  const at=floors.length>1?' ('+await d.ev('scene.id')+')':'';
  d.check('every room that moves declares animating()'+at,!legacy.length,'no animating(): '+legacy.join());
  d.timed('settled scene is not rendered continuously'+at,!moving.length&&paints<=36,paints+' paints in 1 s'+(moving.length?', still animating: '+moving.join():''));
  d.timed('settled scene does not shade its whole floor again'+at,shading===0,shading+' full-floor material passes in 1 s');
 }
 await d.ev(`goTo(${JSON.stringify(home)})`);
 if(baked){
  const ps=await d.ev('PREPARED_STATE');
  d.check('baked runtime never invoked static procedural painters',ps.enabled&&ps.hits>0&&ps.paintCalls===0&&ps.spritePaintCalls===0&&ps.tilePaintCalls===0&&!ps.missing?.length&&!ps.errors?.length&&!ps.fallbacks.length&&!d.errors.some(e=>e.includes('BWB prepared artwork fallback for ')),JSON.stringify(ps));
 }
 const fps=await d.ev(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>2000?r(Math.round(n/2)):requestAnimationFrame(f)})()})`),gpu=await d.ev(`(()=>{const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})()`);
 console.log(`INFO  ${fps} fps on ${gpu}`);if(!/swiftshader|llvmpipe|basic render/i.test(gpu))d.timed('at least 40 fps',fps>=40,fps+' fps');
}catch(e){crash=e;console.log('CRASH '+(e.stack||e))}
d.check('no console errors or warnings',!d.errors.length,d.errors.join('\n'));
// the last step is a pair of eyes: see look.mjs. In all.mjs it is only mentioned
let unseen=[],sheets=[];if(rte&&mustLook(dir)&&!crash&&!d.failed){unseen=checkLooked(dir);if(unseen.length&&!process.env.BWB_SUITE)try{sheets=await lookSheets(d,dir,shots)}catch(e){crash=e;console.log('CRASH '+(e.stack||e))}}
await d.close();
if(!isolated&&!d.failed&&!crash&&digest)fs.writeFileSync(proof,digest+'\n');
console.log(crash?`\nCRASHED after ${d.results.length} checks (${d.failed} failed); the remaining checks did not run`:d.failed?`\n${d.failed} FAILED`:unseen.length&&!process.env.BWB_SUITE?`\nNOT FINISHED: ${d.results.length} checks pass, but nobody has looked at the map as it is now\n`+unseen.map(s=>'LOOK  '+s).join('\n')+'\n'+sheets.map(f=>'SHEET '+f).join('\n')+'\n'+ASK:`\nALL PASS (${d.results.length})`+(unseen.length?', not looked at since its last change':''));console.log('Screenshots in '+shots+'; judge them against references/visual-quality.md');process.exit(d.failed||crash||unseen.length&&!process.env.BWB_SUITE?1:0);
