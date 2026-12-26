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
 const floors = await d.ev('SCENES.map(s=>s.id)');
 for (const id of floors) {
  const transitionStart = Date.now();
  await d.ev(`goTo(${JSON.stringify(id)})`);
  const waitUntil = Date.now() + 20000;
  while (!await d.ev(`scene.id===${JSON.stringify(id)} && started`)) {
   if (Date.now() >= waitUntil) throw Error('Timed out entering floor '+id);
   await d.sleep(50);
  }
  res.floors[id] = {
   readyMs: Date.now() - transitionStart,
   residentBytes: await d.ev('SCENE_ART.bytes'),
   tileBytes: await d.ev('TILES.bytes')
  };
 }
 res.prepared = await d.ev('typeof PREPARED_STATE==="undefined"?null:PREPARED_STATE');
 res.errors = d.errors;
} finally {
 await d.close();
}
fs.writeFileSync(path.join(out, 'firefox.json'), JSON.stringify(res, null, 2));
console.log(JSON.stringify(res));
if (res.errors.length) process.exit(1);
