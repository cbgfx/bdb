// Builds a dungeon, plays it in a real browser, saves screenshots.
//   node test.mjs <dungeon-folder>
// Runs the standard checks below, then <folder>/test.mjs:  export default async d => {...}
// `d` is documented in references/testing.md. Screenshots land in <temp>/bdb-shots/<dungeon>/, replaced on every run. LOOK AT THEM.
import path from'node:path';import fs from'node:fs';import os from'node:os';import{pathToFileURL}from'node:url';import{build}from'./build.mjs';import{launch}from'./browser.mjs';
const dir=path.resolve(process.argv[2]||'.'),b=build(dir),shots=path.join(os.tmpdir(),'bdb-shots',path.basename(b.out,'.html'));
fs.rmSync(shots,{recursive:true,force:true});const old=path.join(dir,'shots');if(fs.existsSync(old)&&fs.readdirSync(old).every(f=>f.endsWith('.png')))fs.rmSync(old,{recursive:true,force:true});   // older runs kept them beside the dungeonconsole.log(`Built ${b.out} (${(b.bytes/1024).toFixed(0)} KB)`);
const d=await launch(b.out,{shots});let crash;
const secrets=async()=>{const s=await d.ev('CFG.rooms.flatMap(r=>r.secrets||[])'),t=(await d.playerText()).toLowerCase();return s.filter(x=>t.includes(x.toLowerCase()))};
try{
 await d.sleep(800);await d.shot('00-title');
 const t=await d.playerText();d.check('title screen mentions Shift+D',/shift\s*\+\s*d\b/i.test(t)&&/DM screen/i.test(t));
 await d.tapAt(960,540);await d.sleep(2200);d.check('click starts the dungeon',await d.ev('started'));await d.shot('01-start');
 d.check('nothing loaded from the internet',!d.requests.some(u=>/^(https?|wss?):/.test(u)),d.requests.join());
 d.check('room declares DM secrets to guard',await d.ev('CFG.rooms.some(r=>r.secrets?.length)'));
 const before=await d.ev('gridOn');await d.key('g');d.check('G toggles the grid',before!==await d.ev('gridOn'));await d.key('g');
 // view: wheel zoom at the pointer, right-drag pan, clicks still land on the right thing, 0 fits again
 const T=`$('stage').style.transform`,t0=await d.ev(T),o=await d.ev(`(()=>{const o=(room.hits?.()||[]).filter(Boolean)[0];return o&&[o.id,o.x,o.y]})()`);
 if(o){const at=await d.ev(`(()=>{const b=$('hit').getBoundingClientRect();return[b.left+${o[1]}*b.width/W,b.top+${o[2]}*b.height/H]})()`);await d.wheel(at[0],at[1],-400);
  const z=await d.ev('view.z');d.check('mouse wheel zooms in at the pointer',z>1.5&&await d.ev(`(()=>{const b=$('hit').getBoundingClientRect();return Math.hypot(b.left+${o[1]}*b.width/W-${at[0]},b.top+${o[2]}*b.height/H-${at[1]})<2})()`),'zoom '+z);
  const hv=await d.ev(`(()=>{const b=$('hit').getBoundingClientRect();hit.dispatchEvent(new PointerEvent('pointermove',{clientX:b.left+${o[1]}*b.width/W,clientY:b.top+${o[2]}*b.height/H,bubbles:true}));return String(hoverId)})()`);
  d.check('pointer over an object finds it while zoomed',hv===String(o[0]),hv+' instead of '+o[0]);
  const c0=await d.ev('[view.cx,view.cy]');await d.rightDrag(960,540,-300,-200);const c1=await d.ev('[view.cx,view.cy]');d.check('right-drag moves the map',c1[0]>c0[0]&&c1[1]>c0[1],c0+' -> '+c1);
  await d.shot('01b-zoomed');}
 await d.key('0');d.check('0 fits the whole map again',await d.ev(T)===t0&&await d.ev('view.z')===1);
 d.check('fit-map button present',await d.ev(`!!$('bFit')`));
 d.check('fullscreen button present',await d.ev(`!!$('bFull')&&document.fullscreenEnabled!==undefined`));
 const custom=path.join(dir,'test.mjs');
 if(fs.existsSync(custom))await(await import(pathToFileURL(custom).href)).default(d);else d.check('dungeon has its own test.mjs',false,'write one: solution, wrong answers, reset, overrides');
 // standard checks that must hold whatever the dungeon does
 if(!await d.ev('!!DM&&!DM.closed'))d.check('Shift+D opens the DM window',await d.openDM());else d.check('Shift+D opens the DM window',true);
 // DM controls reach the player screen in the same moment, with no delay or reload
 const now=b=>`(()=>{const s=opener.document.getElementById('stage'),a=s.style.transform;document.querySelector('[data-c="${b}"]').click();return a!==s.style.transform})()`;
 d.check('DM zoom changes the player screen at once',await d.dmEv(now('zoomin')));d.check('DM pan changes the player screen at once',await d.dmEv(now('pan:1:0')));
 d.check('DM fit changes the player screen at once',await d.dmEv(now('fit'))&&await d.ev('view.z')===1);
 d.check('DM grid toggles the player grid at once',await d.dmEv(`(()=>{const g=opener.eval('gridOn');document.querySelector('[data-c="grid"]').click();return g!==opener.eval('gridOn')})()`));
 await d.dm('grid');
 // physical scale: a 27-inch screen at this window's resolution, then one square must measure one inch
 await d.dmEv(`(()=>{const i=document.getElementById('inch');i.value='27';i.dispatchEvent(new Event('change'))})()`);await d.dm('inch');
 const inch=await d.ev(`[Math.hypot(screen.width,screen.height)/27,scale*((room.grid?.size)||60)]`);d.check('1-inch squares measure one inch on the player screen',Math.abs(inch[0]-inch[1])<.01,inch.join(' vs '));
 await d.shot('06b-inch');await d.dm('fit');await d.ev(`localStorage.removeItem(SCREEN),drawDM()`);
 const x=await d.dmText();d.check('DM window shows every secret for this room',(await d.ev('room.secrets||[]')).every(s=>x.toLowerCase().includes(s.toLowerCase())),'secrets missing from DM screen');
 await d.dm('reset');d.check('reset restores the starting state',await d.ev('JSON.stringify(S)===JSON.stringify(room.state())'));
 const leak=await secrets();d.check('no DM secrets in player text',!leak.length,leak.join(' | '));
 await d.ev('S.__probe=1,save()');await d.reload();d.check('state survives a refresh',(await d.state()).__probe===1);await d.ev('resetRoom()');
 const fps=await d.ev(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>2000?r(Math.round(n/2)):requestAnimationFrame(f)})()})`),gpu=await d.ev(`(()=>{const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})()`);
 console.log(`INFO  ${fps} fps on ${gpu}`);if(!/swiftshader|llvmpipe|basic render/i.test(gpu))d.check('at least 40 fps',fps>=40,fps+' fps');
}catch(e){crash=e;console.log('CRASH '+(e.stack||e))}
d.check('no console errors or warnings',!d.errors.length,d.errors.join('\n'));
await d.close();console.log(d.failed||crash?`\n${d.failed} FAILED`:`\nALL PASS (${d.results.length})`);console.log('Now open the screenshots in '+shots+' and judge them against references/visual-quality.md');process.exit(d.failed||crash?1:0);
