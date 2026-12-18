// Build-time procedural artwork compiler for Beholden Dungeon Builder.
//   node scripts/bake.mjs <dungeon-folder> [output.html] [--overview-only|--no-tiles] [--all-levels] [--quality=0.85] [--clean]
// Paints static floor maps, room/layer sprites, and detail tiles once in headless Chrome
// through the engine's own paint path, encodes colour as WebP (default q85) and material/sprites
// as pixel-exact optimal lossless (smaller of verified lossless WebP or adaptive-filter PNG level 9),
// deduplicates identical blobs, and packages a self-contained offline HTML adventure.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ENCODE_HELPER,readLargeString,finalizeLossless} from './artwork-codec.mjs';
import { pathToFileURL } from 'node:url';
import { build, captureBuild, bakeOptions, DEFAULT_COLOUR_QUALITY, validateColourQuality } from './build.mjs';
import { launch } from './browser.mjs';

export async function bake(dir, out, { quality = DEFAULT_COLOUR_QUALITY, bakeTiles = true, allLevels = false, quiet = false, clean = false } = {}) {
 validateColourQuality(quality);
 dir = path.resolve(dir);
 const tStart = Date.now();
 const bundle = captureBuild(dir);
 if (bundle.adventure) {
  const {bakeAdventure}=await import('./incremental.mjs');
  return bakeAdventure(bundle,out,{quality,bakeTiles,allLevels,quiet,clean,tStart});
 }
 const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bdb-bake-'));
 const staging = build(dir, path.join(tmp, 'unbaked.html'),{bundle});
 const d = await launch(staging.out, { shots: tmp });
 const records = {};
 const blobs = [];
 const blobIndex = new Map();
 const tileLevels = {};
 const summary = { floors: 0, sprites: 0, tiles: 0, deduped: 0, totalImageBytes: 0, formats: {}, exactLossless: true };

 const intern = url => {
  if (url == null) return null;
  const h = crypto.createHash('sha256').update(url).digest('hex');
  if (blobIndex.has(h)) { summary.deduped++; return blobIndex.get(h); }
  const idx = blobs.length;
  blobs.push(url);
  blobIndex.set(h, idx);
  return idx;
 };

 try {
  await d.ev(ENCODE_HELPER);
  const floorIds = await d.ev(`SCENES.filter(sc => sc.cfg.cacheArtwork !== false).map(sc => sc.id)`);

  for (const floorId of floorIds) {
   const tf = Date.now();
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
    const a = await window.__bdbEncodeColour(L.a.canvas, ${quality});
    const m = await window.__bdbEncodeLossless(L.m.canvas);
    window.__bdbA = a.url;
    window.__bdbM = JSON.stringify(m);
    const info = {
     w: L.a.canvas.width, h: L.a.canvas.height, tiled: entry.tiled, q: entry.q,
     fw: entry.w, fh: entry.h,
     meta: { q: entry.q, walls: entry.walls, plan: entry.plan },
     aBytes: a.bytes, aFmt: a.format,
     sprites: sc.rooms.flatMap(r => {
      const names = [...Object.keys(r.sprites || {}), ...Object.keys(r.lazySprites || {})];
      if (new Set(names).size !== names.length) throw new Error('Room ' + r.id + ' names a sprite in both sprites and lazySprites');
      return names.map(name => [r.id, name]);
     })
    };
    L.a.canvas.width = L.m.canvas.width = 0;
    window.__bdbEntry = entry;
    return JSON.stringify(info);
   })()`));

   const mapA = await readLargeString(d, 'window.__bdbA');
   const mapMLossless = finalizeLossless(JSON.parse(await readLargeString(d, 'window.__bdbM')));
   await d.ev('window.__bdbA = window.__bdbM = ""');
   records[`map/${floorId}`] = { a: intern(mapA), m: intern(mapMLossless.url), w: mapInfo.w, h: mapInfo.h, meta: mapInfo.meta };
   summary.floors++;
   summary.totalImageBytes += mapInfo.aBytes + mapMLossless.bytes;
   summary.formats[mapInfo.aFmt] = (summary.formats[mapInfo.aFmt] || 0) + 1;
   summary.formats[mapMLossless.format] = (summary.formats[mapMLossless.format] || 0) + 1;

   // Paint and encode all room/layer sprites (pixel-exact optimal lossless)
   for (const [roomId, spriteName] of mapInfo.sprites) {
    await d.ev(`(async () => {
     const sc = sceneOf(${JSON.stringify(floorId)}), r = sc.rooms.find(x => x.id === ${JSON.stringify(roomId)});
     const S = withSceneArt(sc, window.__bdbEntry, false, () => { setRoom(r); reseed(40); return (r.sprites?.[${JSON.stringify(spriteName)}] || r.lazySprites[${JSON.stringify(spriteName)}])(); });
     const a = await window.__bdbEncodeLossless(S.a.canvas);
     const m = S.m ? await window.__bdbEncodeLossless(S.m.canvas) : null;
     window.__bdbRow = JSON.stringify({ w: S.a.canvas.width, h: S.a.canvas.height, a, m });
     S.a.canvas.width = 0; if (S.m) S.m.canvas.width = 0;
     return 1;
    })()`);
    const sp = JSON.parse(await readLargeString(d, 'window.__bdbRow'));
    await d.ev('window.__bdbRow = ""');
    const spA = finalizeLossless(sp.a);
    const spM = sp.m ? finalizeLossless(sp.m) : null;
    records[`sprite/${floorId}/${roomId}/${spriteName}`] = { a: intern(spA.url), m: spM ? intern(spM.url) : null, w: sp.w, h: sp.h, meta: null };
    summary.sprites++;
    summary.totalImageBytes += spA.bytes + (spM ? spM.bytes : 0);
    summary.formats[spA.format] = (summary.formats[spA.format] || 0) + 1;
    if (spM) summary.formats[spM.format] = (summary.formats[spM.format] || 0) + 1;
   }

   // Detail-chunk baking for tiled large floors: single optimal detail level (q=2 if <=256 tiles, else q=1)
   if (mapInfo.tiled && bakeTiles !== false) {
    let levels = [];
    if (allLevels) {
     for (let q = mapInfo.q * 2; q <= 2 + 1e-9; q *= 2) levels.push(q);
    } else {
     const q2Count = Math.ceil(mapInfo.fw / 256) * Math.ceil(mapInfo.fh / 256);
     const targetQ = q2Count <= 256 ? 2 : Math.max(mapInfo.q * 2, 1);
     levels = [targetQ];
    }
    tileLevels[floorId] = levels;
    for (const q of levels) {
     const tq = Date.now();
     const U = 512 / q;
     const nx = Math.ceil(mapInfo.fw / U), ny = Math.ceil(mapInfo.fh / U);
     let levelTiles = 0;
     for (let iy = 0; iy < ny; iy++) {
      await d.ev(`(async () => {
       const sc = sceneOf(${JSON.stringify(floorId)}), entry = window.__bdbEntry;
       const q = ${q}, U = TILES.T / q, aPad = TILES.A / q;
       const mk = id => { const c = document.createElement('canvas'); c.width = id.width; c.height = id.height; c.getContext('2d').putImageData(id, 0, 0); return c; };
       const row = [];
       for (let ix = 0; ix < ${nx}; ix++) {
        const px = withSceneArt(sc, entry, false, () => paintArea(ix * U - aPad, ${iy} * U - aPad, U + 2 * aPad, U + 2 * aPad, q, false, TILES.M));
        const ca = mk(px.a), cm = mk(px.m);
        const a = await window.__bdbEncodeColour(ca, ${quality});
        const m = await window.__bdbEncodeLossless(cm);
        row.push({ ix, iy: ${iy}, w: ca.width, h: ca.height, a, m });
        ca.width = cm.width = 0;
       }
       window.__bdbRow = JSON.stringify(row);
       return row.length;
      })()`);
      const row = JSON.parse(await readLargeString(d, 'window.__bdbRow'));
      await d.ev('window.__bdbRow = ""');
      for (const ti of row) {
       const tM = finalizeLossless(ti.m);
       records[`tile/${floorId}/${q}/${ti.ix}/${ti.iy}`] = { a: intern(ti.a.url), m: intern(tM.url), w: ti.w, h: ti.h, meta: null };
       summary.tiles++;
       levelTiles++;
       summary.totalImageBytes += ti.a.bytes + tM.bytes;
       summary.formats[ti.a.format] = (summary.formats[ti.a.format] || 0) + 1;
       summary.formats[tM.format] = (summary.formats[tM.format] || 0) + 1;
      }
     }
     if (!quiet) {
      console.log(`  Baked detail tiles for ${floorId} q=${q} (${nx}x${ny} = ${levelTiles} tiles) in ${Date.now() - tq} ms`);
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
  version: 2,
  quality,
  tilesBaked: bakeTiles !== false,
  tileLevels,
  bakedAt: new Date().toISOString(),
  blobs,
  records
 };
 const result = build(dir, out, { write: true, prepared, bundle });
 const elapsedMs = Date.now() - tStart;
 if (!quiet) {
  console.log(`Built baked adventure: ${result.out}`);
  console.log(`Size: ${(result.bytes / 1048576).toFixed(2)} MB | Floors: ${summary.floors} | Sprites: ${summary.sprites} | Tiles: ${summary.tiles} | Deduped: ${summary.deduped} | Formats: ${JSON.stringify(summary.formats)} | Verified lossless: ${summary.exactLossless} | ${elapsedMs} ms`);
 }
 return { ...result, summary, elapsedMs };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
 const args = process.argv.slice(2);
 const positional = args.filter(a => !a.startsWith('--'));
 if (!positional[0]) {
  console.error('Usage: node scripts/bake.mjs <dungeon-folder> [output.html] [--overview-only|--no-tiles] [--all-levels] [--quality=0.85] [--clean]');
  process.exit(2);
 }
 let options;
 try { options = bakeOptions(args); } catch (error) { console.error(error.message); process.exit(2); }
 await bake(positional[0], positional[1], options);
}
