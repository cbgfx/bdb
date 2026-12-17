// Build-time procedural artwork compiler for Beholden Dungeon Builder.
//   node scripts/bake.mjs <dungeon-folder> [output.html] [--tiles] [--quality=0.9]
// Paints static floor maps, room sprites, and optional detail tiles once in headless Chrome
// through the engine's own paint path, encodes colour as high-quality WebP and material/sprites
// as verified lossless images, and packages a self-contained offline HTML adventure.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from './build.mjs';
import { launch } from './browser.mjs';

const ENCODE_HELPER = `
window.__bdbEncode = async (canvas, lossless, quality) => {
 const toDataUrl = blob => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
 });
 if (!lossless) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
  return { url: await toDataUrl(blob), bytes: blob.size, format: 'webp-q' + Math.round(quality * 100), exact: null };
 }
 // Verified lossless: try Chrome lossless WebP (q=1.0), verify exact pixel roundtrip, else fall back to PNG.
 const refCtx = canvas.getContext('2d', { willReadFrequently: true });
 const ref = refCtx.getImageData(0, 0, canvas.width, canvas.height).data;
 const webp = await new Promise(r => canvas.toBlob(r, 'image/webp', 1.0));
 let exact = false;
 if (webp && webp.type === 'image/webp') {
  try {
   const bm = await createImageBitmap(webp, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
   const c2 = document.createElement('canvas');
   c2.width = bm.width; c2.height = bm.height;
   const x2 = c2.getContext('2d', { willReadFrequently: true });
   x2.drawImage(bm, 0, 0); bm.close();
   const got = x2.getImageData(0, 0, c2.width, c2.height).data;
   exact = got.length === ref.length;
   if (exact) {
    for (let i = 0; i < got.length; i++) {
     // Compare RGB only where alpha > 0, and always compare alpha exactly
     if ((i & 3) === 3 ? got[i] !== ref[i] : (ref[(i & ~3) + 3] > 0 && got[i] !== ref[i])) { exact = false; break; }
    }
   }
   c2.width = 0;
  } catch { exact = false; }
 }
 if (exact) {
  return { url: await toDataUrl(webp), bytes: webp.size, format: 'webp-lossless', exact: true };
 }
 const png = await new Promise(r => canvas.toBlob(r, 'image/png'));
 return { url: await toDataUrl(png), bytes: png.size, format: 'png-lossless', exact: true };
};
`;

async function readLargeString(d, expr) {
 const len = await d.ev(`(window.__bdbStr = (${expr})).length`);
 let out = '';
 for (let i = 0; i < len; i += 6e6) out += await d.ev(`window.__bdbStr.slice(${i}, ${i + 6e6})`);
 await d.ev('window.__bdbStr = ""');
 return out;
}

export async function bake(dir, out, { quality = 0.9, bakeTiles = 'auto', quiet = false } = {}) {
 dir = path.resolve(dir);
 const tStart = Date.now();
 const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bdb-bake-'));
 const staging = build(dir, path.join(tmp, 'unbaked.html'));
 const d = await launch(staging.out, { shots: tmp });
 const records = {};
 const summary = { floors: 0, sprites: 0, tiles: 0, totalImageBytes: 0, formats: {}, exactLossless: true };

 try {
  await d.ev(ENCODE_HELPER);
  const floorIds = await d.ev(`SCENES.filter(sc => sc.cfg.cacheArtwork !== false).map(sc => sc.id)`);

  for (const floorId of floorIds) {
   const tf = Date.now();
   // Paint floor (whole or tiled overview) and encode
   const mapInfo = JSON.parse(await d.ev(`(async () => {
    const sc = sceneOf(${JSON.stringify(floorId)}), entry = makeSceneEntry(sc);
    let L;
    if (entry.tiled) {
     L = withSceneArt(sc, entry, true, () => paintArea(0, 0, entry.w, entry.h, entry.q, true, 0));
    } else {
     L = layer(entry.w, entry.h);
     const steps = paintFloorSteps(sc, L);
     let s;
     do { s = withSceneArt(sc, entry, true, () => steps.next()); } while (!s.done);
     finishMap(L);
    }
    const a = await window.__bdbEncode(L.a.canvas, false, ${quality});
    const m = await window.__bdbEncode(L.m.canvas, true, 1.0);
    window.__bdbA = a.url; window.__bdbM = m.url;
    const info = {
     w: L.a.canvas.width, h: L.a.canvas.height, tiled: entry.tiled, q: entry.q,
     fw: entry.w, fh: entry.h,
     meta: { q: entry.q, walls: entry.walls, plan: entry.plan },
     aBytes: a.bytes, aFmt: a.format, mBytes: m.bytes, mFmt: m.format, mExact: m.exact,
     sprites: sc.rooms.flatMap(r => Object.keys(r.sprites || {}).map(name => [r.id, name]))
    };
    L.a.canvas.width = L.m.canvas.width = 0;
    window.__bdbEntry = entry;
    return JSON.stringify(info);
   })()`));

   const mapA = await readLargeString(d, 'window.__bdbA');
   const mapM = await readLargeString(d, 'window.__bdbM');
   await d.ev('window.__bdbA = window.__bdbM = ""');
   records[`map/${floorId}`] = { a: mapA, m: mapM, w: mapInfo.w, h: mapInfo.h, meta: mapInfo.meta };
   summary.floors++;
   summary.totalImageBytes += mapInfo.aBytes + mapInfo.mBytes;
   summary.formats[mapInfo.aFmt] = (summary.formats[mapInfo.aFmt] || 0) + 1;
   summary.formats[mapInfo.mFmt] = (summary.formats[mapInfo.mFmt] || 0) + 1;
   if (!mapInfo.mExact) summary.exactLossless = false;

   // Paint and encode all room sprites for this floor (verified lossless for exact alpha & material)
   for (const [roomId, spriteName] of mapInfo.sprites) {
    const spInfo = JSON.parse(await d.ev(`(async () => {
     const sc = sceneOf(${JSON.stringify(floorId)}), r = sc.rooms.find(x => x.id === ${JSON.stringify(roomId)});
     const S = withSceneArt(sc, window.__bdbEntry, false, () => { setRoom(r); reseed(40); return r.sprites[${JSON.stringify(spriteName)}](); });
     const a = await window.__bdbEncode(S.a.canvas, true, 1.0);
     const m = S.m ? await window.__bdbEncode(S.m.canvas, true, 1.0) : null;
     window.__bdbA = a.url; window.__bdbM = m ? m.url : '';
     const info = { w: S.a.canvas.width, h: S.a.canvas.height, hasM: !!m, aBytes: a.bytes, aFmt: a.format, aExact: a.exact, mBytes: m ? m.bytes : 0, mFmt: m ? m.format : null, mExact: m ? m.exact : true };
     S.a.canvas.width = 0; if (S.m) S.m.canvas.width = 0;
     return JSON.stringify(info);
    })()`));
    const spA = await readLargeString(d, 'window.__bdbA');
    const spM = spInfo.hasM ? await readLargeString(d, 'window.__bdbM') : null;
    await d.ev('window.__bdbA = window.__bdbM = ""');
    records[`sprite/${floorId}/${roomId}/${spriteName}`] = { a: spA, m: spM, w: spInfo.w, h: spInfo.h, meta: null };
    summary.sprites++;
    summary.totalImageBytes += spInfo.aBytes + spInfo.mBytes;
    summary.formats[spInfo.aFmt] = (summary.formats[spInfo.aFmt] || 0) + 1;
    if (spInfo.mFmt) summary.formats[spInfo.mFmt] = (summary.formats[spInfo.mFmt] || 0) + 1;
    if (!spInfo.aExact || !spInfo.mExact) summary.exactLossless = false;
   }

   // Optional detail tiles for tiled large floors
   if (mapInfo.tiled && bakeTiles !== false) {
    const q = 2;
    const U = 512 / q;
    const nx = Math.ceil(mapInfo.fw / U), ny = Math.ceil(mapInfo.fh / U);
    const total = nx * ny;
    if (bakeTiles === true || total <= 64) {
     for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
       const ti = JSON.parse(await d.ev(`(async () => {
        const sc = sceneOf(${JSON.stringify(floorId)}), entry = window.__bdbEntry;
        const q = ${q}, U = TILES.T / q, aPad = TILES.A / q;
        const px = withSceneArt(sc, entry, false, () => paintArea(${ix} * U - aPad, ${iy} * U - aPad, U + 2 * aPad, U + 2 * aPad, q, false, TILES.M));
        const mk = id => { const c = document.createElement('canvas'); c.width = id.width; c.height = id.height; c.getContext('2d').putImageData(id, 0, 0); return c; };
        const ca = mk(px.a), cm = mk(px.m);
        const a = await window.__bdbEncode(ca, false, ${quality});
        const m = await window.__bdbEncode(cm, true, 1.0);
        window.__bdbA = a.url; window.__bdbM = m.url;
        const info = { w: ca.width, h: ca.height, aBytes: a.bytes, mBytes: m.bytes, mExact: m.exact };
        ca.width = cm.width = 0;
        return JSON.stringify(info);
       })()`));
       const tA = await readLargeString(d, 'window.__bdbA');
       const tM = await readLargeString(d, 'window.__bdbM');
       await d.ev('window.__bdbA = window.__bdbM = ""');
       records[`tile/${floorId}/${q}/${ix}/${iy}`] = { a: tA, m: tM, w: ti.w, h: ti.h, meta: null };
       summary.tiles++;
       summary.totalImageBytes += ti.aBytes + ti.mBytes;
       if (!ti.mExact) summary.exactLossless = false;
      }
     }
    }
   }

   if (!quiet) {
    console.log(`Baked floor ${floorId} (${mapInfo.w}x${mapInfo.h}${mapInfo.tiled ? ' tiled' : ''}, ${mapInfo.sprites.length} sprites) in ${Date.now() - tf} ms`);
   }
  }
 } finally {
  await d.close();
  fs.rmSync(tmp, { recursive: true, force: true });
 }

 const prepared = {
  version: 1,
  quality,
  bakedAt: new Date().toISOString(),
  records
 };
 const result = build(dir, out, { write: true, prepared });
 const elapsedMs = Date.now() - tStart;
 if (!quiet) {
  console.log(`Built baked adventure: ${result.out}`);
  console.log(`Size: ${(result.bytes / 1048576).toFixed(2)} MB | Floors: ${summary.floors} | Sprites: ${summary.sprites} | Tiles: ${summary.tiles} | Formats: ${JSON.stringify(summary.formats)} | Verified lossless: ${summary.exactLossless} | ${elapsedMs} ms`);
 }
 return { ...result, summary, elapsedMs };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
 const args = process.argv.slice(2);
 const positional = args.filter(a => !a.startsWith('--'));
 if (!positional[0]) {
  console.error('Usage: node scripts/bake.mjs <dungeon-folder> [output.html] [--tiles] [--no-tiles] [--quality=0.9]');
  process.exit(2);
 }
 const qArg = args.find(a => a.startsWith('--quality='));
 const quality = qArg ? Number(qArg.split('=')[1]) : 0.9;
 const bakeTiles = args.includes('--tiles') ? true : args.includes('--no-tiles') ? false : 'auto';
 await bake(positional[0], positional[1], { quality, bakeTiles });
}
