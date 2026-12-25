// Build-time procedural artwork compiler for Beholden Dungeon Builder.
// Run through scripts/build.mjs.
// Paints static floor maps, room/layer sprites, and detail tiles once in headless Chrome
// through the engine's own paint path and deduplicates identical blobs. Colour is WebP (DEFAULT_COLOUR_QUALITY),
// or q90 for sprites that carry a material; material maps are WebP q82, at half size for floors and tiles;
// sprites that are only a mask are lossless (scripts/artwork-codec.mjs). The result goes into a .bdb package or a standalone page.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ENCODE_HELPER,readLargeString,finalizeLossless,roundWalls,chooseBackdrops,sharedStamps,artRecord} from './artwork-codec.mjs';
import { build, captureBuild, DEFAULT_COLOUR_QUALITY, validateColourQuality } from './build.mjs';
import { launch } from './browser.mjs';

/* Compiles an adventure's artwork once, then writes a .bdb package for the runtime, a standalone HTML page, or both. */
export async function bake(dir, out, { quality = DEFAULT_COLOUR_QUALITY, bakeTiles = true, allLevels = false, quiet = false, clean = !!process.env.BDB_FRESH, cacheAs = null, format = out?.endsWith('.bdb') ? 'bdb' : 'html', sharedArt = true } = {}) {
 validateColourQuality(quality);
 dir = path.resolve(dir);
 const tStart = Date.now();
 const bundle = { ...captureBuild(dir), cacheAs }, options = { quality, bakeTiles, allLevels, quiet, clean };
 const { compileAdventure, wholeArtwork } = await import('./incremental.mjs');
 const { prepared, summary, identity, report, reused } = bundle.adventure ? await compileAdventure(bundle, options)
  : await wholeArtwork(bundle, { quality, bakeTiles, allLevels }, clean, noted => compileLegacy(noted, options));
 const results = [];
 if (format !== 'bdb') results.push(build(dir, out, { write: true, prepared, bundle }));
 if (format !== 'html') {
  const { pack } = await import('./pack.mjs');
  results.push(await pack(bundle, { prepared, identity }, format === 'both' ? undefined : out, { sharedArt }));
 }
 const elapsedMs = Date.now() - tStart;
 if (!quiet) {
  for (const r of results) console.log(`Built ${r.out}\n  ${(r.bytes / 1048576).toFixed(2)} MB${r.note ? ', ' + r.note : ''}`);
  console.log(`${report}${reused ? ' Nothing in it changed, so the kept artwork was used.' : ''} ${elapsedMs} ms`);
 }
 return { ...results[0], outputs: results, summary, elapsedMs, prepared };
}

async function compileLegacy(bundle, { quality, bakeTiles, allLevels, quiet }) {
 const dir = bundle.dir;
 const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bdb-bake-'));
 const staging = build(dir, path.join(tmp, 'unbaked.html'),{bundle});
 const d = await launch(staging.out, { shots: tmp });
 const records = {};
 const blobs = [];
 const blobIndex = new Map();
 const tileLevels = {}, areas = [];
 let identity, ran, stamps = {};
 const summary = { floors: 0, sprites: 0, tiles: 0, deduped: 0, totalImageBytes: 0, formats: {} };

 const count = ({ bytes, format }) => {
  summary.totalImageBytes += bytes;
  summary.formats[format] = (summary.formats[format] || 0) + 1;
 };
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
  identity = JSON.parse(await d.ev(`JSON.stringify({id:CFG.id,title:CFG.title,subtitle:CFG.subtitle,stateVersion:CFG.stateVersion||1})`));
  const floorIds = await d.ev(`SCENES.filter(sc => sc.cfg.cacheArtwork !== false).map(sc => sc.id)`);

  // artwork a floor repeats is stored once and placed by the runtime
  const lists = {}, book = { floors: {}, art: {} };
  for (const id of floorIds) lists[id] = JSON.parse(await readLargeString(d, `JSON.stringify(window.__bdbStampList(${JSON.stringify(id)}))`));
  book.floors = sharedStamps(lists);
  const res = await d.ev(`Math.max(1, ...SCENES.filter(sc => sc.cfg.cacheArtwork !== false).map(sc => { const { w, h, q, tiled } = sceneArtLayout(sc); return !tiled || ${bakeTiles === false} ? q : Math.ceil(w / 256) * Math.ceil(h / 256) <= 256 || ${allLevels} ? 2 : Math.max(q * 2, 1); }))`);
  for (const id of new Set(Object.values(book.floors).flat().map(op => op.id).filter(Boolean))) {
   await d.ev(`(async () => { window.__bdbRow = JSON.stringify(await window.__bdbEncodeStamp(${JSON.stringify(id)}, ${res})); return 1; })()`);
   book.art[id] = JSON.parse(await readLargeString(d, 'window.__bdbRow'));
  }
  for (const [id, ops] of Object.entries(book.floors)) await d.ev(`window.__bdbLoadStamps(${JSON.stringify(id)}, ${JSON.stringify(ops)}, ${JSON.stringify(Object.fromEntries(ops.filter(op => op.id).map(op => [op.id, book.art[op.id]])))}).then(() => 1)`);

  for (const floorId of floorIds) {
   const tf = Date.now();
   const mapInfo = JSON.parse(await d.ev(`(async () => {
    const sc = sceneOf(${JSON.stringify(floorId)}), entry = makeSceneEntry(sc);
    let L;
    REUSE.grounds = [];
    if (entry.tiled) {
     L = withSceneArt(sc, entry, true, () => paintArea(0, 0, entry.w, entry.h, entry.q, true, 0));
    } else {
     L = layer(entry.w, entry.h);
     const steps = paintFloorSteps(sc, L);
     let s;
     do { s = withSceneArt(sc, entry, true, () => steps.next()); } while (!s.done);
     finishMap(L);
    }
    const px = c => c.getContext('2d').getImageData(0, 0, c.width, c.height);
    const image = await window.__bdbEncodeArea({ a: px(L.a.canvas), m: px(L.m.canvas) }, 0, 0, entry.q, ${quality}, true, entry.tiled ? null : sc.id);
    window.__bdbM = JSON.stringify(image);
    const info = {
     w: L.a.canvas.width, h: L.a.canvas.height, tiled: entry.tiled, q: entry.q,
     fw: entry.w, fh: entry.h,
     meta: { q: entry.q, walls: entry.walls, plan: entry.plan },
     sprites: sc.rooms.flatMap(r => {
      const names = [...Object.keys(r.sprites || {}), ...Object.keys(r.lazySprites || {})];
      if (new Set(names).size !== names.length) throw new Error('Room ' + r.id + ' names a sprite in both sprites and lazySprites');
      return names.filter(name => !damagedObject(name)).map(name => [r.id, name]);   // the runtime makes damaged objects from the whole one
     })
    };
    L.a.canvas.width = L.m.canvas.width = 0;
    window.__bdbEntry = entry;
    return JSON.stringify(info);
   })()`));

   const image = JSON.parse(await readLargeString(d, 'window.__bdbM'));
   await d.ev('window.__bdbM = ""');
   areas.push({ ...image, id: `map/${floorId}`, meta: { ...mapInfo.meta, walls: roundWalls(mapInfo.meta.walls) } });
   summary.floors++;

   // Paint and encode all room/layer sprites (pixel-exact optimal lossless)
   for (const [roomId, spriteName] of mapInfo.sprites) {
    await d.ev(`(async () => {
     const sc = sceneOf(${JSON.stringify(floorId)}), r = sc.rooms.find(x => x.id === ${JSON.stringify(roomId)});
     const S = withSceneArt(sc, window.__bdbEntry, false, () => { setRoom(r); reseed(40); return (r.sprites?.[${JSON.stringify(spriteName)}] || r.lazySprites[${JSON.stringify(spriteName)}])(); });
     const a = S.m ? await window.__bdbEncodeColour(S.a.canvas, 0.85) : await window.__bdbEncodeLossless(S.a.canvas);
     const m = S.m ? await window.__bdbEncodeMaterial(S.m.canvas) : null;
     window.__bdbRow = JSON.stringify({ w: S.a.canvas.width, h: S.a.canvas.height, a, m });
     S.a.canvas.width = 0; if (S.m) S.m.canvas.width = 0;
     return 1;
    })()`);
    const sp = JSON.parse(await readLargeString(d, 'window.__bdbRow'));
    await d.ev('window.__bdbRow = ""');
    const spA = sp.a.url ? sp.a : finalizeLossless(sp.a);
    const spM = sp.m ? (sp.m.url ? sp.m : finalizeLossless(sp.m)) : null;
    records[`sprite/${floorId}/${roomId}/${spriteName}`] = { a: intern(spA.url), m: spM ? intern(spM.url) : null, w: sp.w, h: sp.h, meta: null };
    summary.sprites++;
    count(spA);
    if (spM) count(spM);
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
       const row = [];
       for (let ix = 0; ix < ${nx}; ix++) {
        REUSE.grounds = [];
        const px = withSceneArt(sc, entry, false, () => paintArea(ix * U - aPad, ${iy} * U - aPad, U + 2 * aPad, U + 2 * aPad, q, false, TILES.M));
        row.push({ id: 'tile/' + sc.id + '/' + q + '/' + ix + '/${iy}', ...await window.__bdbEncodeArea(px, ix * U - aPad, ${iy} * U - aPad, q, ${quality}, false, sc.id) });
       }
       window.__bdbRow = JSON.stringify(row);
       return row.length;
      })()`);
      const row = JSON.parse(await readLargeString(d, 'window.__bdbRow'));
      await d.ev('window.__bdbRow = ""');
      for (const ti of row) {
       areas.push(ti);
       summary.tiles++;
       levelTiles++;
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
  // floors and tiles: ground that repeats is stored once
  stamps = await chooseBackdrops(areas, async plate => {
   await d.ev(`(async () => { window.__bdbRow = JSON.stringify(await window.__bdbEncodePlate(${JSON.stringify(plate)}, ${quality})); return 1; })()`);
   return JSON.parse(await readLargeString(d, 'window.__bdbRow'));
  }, (id, { images = [], ...record }) => {
   images.forEach(count);
   records[id] = artRecord(intern, record);
  }, book);
  ran = await d.ev('Array.from(__used).flatMap((v, i) => v ? [i] : [])');   // the code this page used (paint-trace.mjs)
 } finally {
  await d.close();
  fs.rmSync(tmp, { recursive: true, force: true });
 }

 const prepared = {
  version: 2,
  quality,
  tilesBaked: bakeTiles !== false,
  tileLevels,
  blobs,
  records,
  ...(Object.keys(stamps).length ? { stamps } : {})
 };
 const report = `Floors: ${summary.floors} | Sprites: ${summary.sprites} | Tiles: ${summary.tiles} | Deduped: ${summary.deduped} | Formats: ${JSON.stringify(summary.formats)}.`;
 return { prepared, summary, identity, report, ran };
}
