// node firefox-check.mjs <page.html> <outDir>: verifies a baked adventure in Firefox and reports decode timing, paint calls, and errors.
import fs from 'node:fs';
import path from 'node:path';
import { launchFirefox } from './firefox.mjs';

const [file, out] = process.argv.slice(2);
if (!file || !out) {
 console.error('Usage: node firefox-check.mjs <page.html> <outDir>');
 process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), d = await launchFirefox(file), coldReadyMs = Date.now() - t0;
const res = { coldReadyMs, floors: {}, ua: await d.ev('navigator.userAgent') };
try {
 await d.ev(`new Promise(r=>{(function f(){!SCENE_ART.pending&&!SCENE_ART.queued?r():setTimeout(f,50)})()})`);
 for (const [floor, room] of [['portal', 'portalChamber'], ['town', 'town']]) {
  res.floors[floor] = {
   prepMs: await d.ev(`new Promise(r=>{dropSceneArtwork(${JSON.stringify(floor)});const s=performance.now();prepareFloor(${JSON.stringify(floor)});(function f(){SCENE_ART.entries.get(${JSON.stringify(floor)})?.done?r(performance.now()-s):setTimeout(f,20)})()})`)
  };
  await d.ev(`goTo(${JSON.stringify(room)})`);
  await d.sleep(2500);
 }
 res.prepared = await d.ev('typeof PREPARED_STATE==="undefined"?null:PREPARED_STATE');
 res.errors = d.errors;
} finally {
 await d.close();
}
fs.writeFileSync(path.join(out, 'firefox.json'), JSON.stringify(res, null, 2));
console.log(JSON.stringify(res));
if (res.errors.length) process.exit(1);
