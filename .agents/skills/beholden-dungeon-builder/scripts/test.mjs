// Builds a dungeon, plays it in a real browser, saves screenshots.
//   node test.mjs <dungeon-folder>
// Runs the standard checks below, then <folder>/test.mjs:  export default async d => {...}
// `d` is documented in references/testing.md. Screenshots land in <folder>/shots/. LOOK AT THEM.
import path from'node:path';import fs from'node:fs';import{pathToFileURL}from'node:url';import{build}from'./build.mjs';import{launch}from'./browser.mjs';
const dir=path.resolve(process.argv[2]||'.'),b=build(dir),shots=path.join(dir,'shots');console.log(`Built ${b.out} (${(b.bytes/1024).toFixed(0)} KB)`);
const d=await launch(b.out,{shots});let crash;
const secrets=async()=>{const s=await d.ev('CFG.rooms.flatMap(r=>r.secrets||[])'),t=(await d.playerText()).toLowerCase();return s.filter(x=>t.includes(x.toLowerCase()))};
try{
 await d.sleep(800);await d.shot('00-title');
 const t=await d.playerText();d.check('title screen mentions Shift+D',/shift\s*\+\s*d\b/i.test(t)&&/DM screen/i.test(t));
 await d.tapAt(960,540);await d.sleep(2200);d.check('click starts the dungeon',await d.ev('started'));await d.shot('01-start');
 d.check('nothing loaded from the internet',!d.requests.some(u=>/^(https?|wss?):/.test(u)),d.requests.join());
 d.check('room declares DM secrets to guard',await d.ev('CFG.rooms.some(r=>r.secrets?.length)'));
 const before=await d.ev('gridOn');await d.key('g');d.check('G toggles the grid',before!==await d.ev('gridOn'));await d.key('g');
 d.check('fullscreen button present',await d.ev(`!!$('bFull')&&document.fullscreenEnabled!==undefined`));
 const custom=path.join(dir,'test.mjs');
 if(fs.existsSync(custom))await(await import(pathToFileURL(custom).href)).default(d);else d.check('dungeon has its own test.mjs',false,'write one: solution, wrong answers, reset, overrides');
 // standard checks that must hold whatever the dungeon does
 if(!await d.ev('!!DM&&!DM.closed'))d.check('Shift+D opens the DM window',await d.openDM());else d.check('Shift+D opens the DM window',true);
 const x=await d.dmText();d.check('DM window shows every secret for this room',(await d.ev('room.secrets||[]')).every(s=>x.toLowerCase().includes(s.toLowerCase())),'secrets missing from DM screen');
 await d.dm('reset');d.check('reset restores the starting state',await d.ev('JSON.stringify(S)===JSON.stringify(room.state())'));
 const leak=await secrets();d.check('no DM secrets in player text',!leak.length,leak.join(' | '));
 await d.ev('S.__probe=1,save()');await d.reload();d.check('state survives a refresh',(await d.state()).__probe===1);await d.ev('resetRoom()');
 const fps=await d.ev(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>2000?r(Math.round(n/2)):requestAnimationFrame(f)})()})`),gpu=await d.ev(`(()=>{const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})()`);
 console.log(`INFO  ${fps} fps on ${gpu}`);if(!/swiftshader|llvmpipe|basic render/i.test(gpu))d.check('at least 40 fps',fps>=40,fps+' fps');
}catch(e){crash=e;console.log('CRASH '+(e.stack||e))}
d.check('no console errors or warnings',!d.errors.length,d.errors.join('\n'));
await d.close();console.log(d.failed||crash?`\n${d.failed} FAILED`:`\nALL PASS (${d.results.length})`);console.log('Now open the screenshots in '+shots+' and judge them against references/visual-quality.md');process.exit(d.failed||crash?1:0);
