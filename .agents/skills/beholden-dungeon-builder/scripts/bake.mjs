// Build-time procedural artwork compiler for Beholden Dungeon Builder.
//   node scripts/bake.mjs <dungeon-folder> [output.html] [--overview-only|--no-tiles] [--all-levels] [--quality=0.85]
// Paints static floor maps, room/layer sprites, and detail tiles once in headless Chrome
// through the engine's own paint path, encodes colour as WebP (default q85) and material/sprites
// as pixel-exact optimal lossless (smaller of verified lossless WebP or adaptive-filter PNG level 9),
// deduplicates identical blobs, and packages a self-contained offline HTML adventure.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { build } from './build.mjs';
import { launch } from './browser.mjs';

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
 let c = n;
 for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
 CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
 let c = 0xffffffff;
 for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
 return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
 const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
 const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
 const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
 return Buffer.concat([len, body, crc]);
}
function paeth(a, b, c) {
 const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
 return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
// Exact pixel-accurate PNG encoder: RGB-24 when opaque else RGBA-32, per-scanline adaptive filter, zlib level 9.
function encodePngOptimal(rgba, w, h) {
 let opaque = true;
 for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) { opaque = false; break; }
 const bpp = opaque ? 3 : 4, stride = w * bpp;
 const raw = Buffer.alloc((stride + 1) * h);
 const prev = Buffer.alloc(stride);
 const curr = Buffer.alloc(stride);
 const c0 = Buffer.alloc(stride), c1 = Buffer.alloc(stride), c2 = Buffer.alloc(stride), c3 = Buffer.alloc(stride), c4 = Buffer.alloc(stride);
 const cands = [c0, c1, c2, c3, c4];
 for (let y = 0; y < h; y++) {
  const rowOff = y * w * 4;
  if (opaque) {
   for (let x = 0, si = rowOff, di = 0; x < w; x++, si += 4, di += 3) {
    curr[di] = rgba[si]; curr[di + 1] = rgba[si + 1]; curr[di + 2] = rgba[si + 2];
   }
  } else {
   curr.set(rgba.subarray(rowOff, rowOff + stride), 0);
  }
  for (let i = 0; i < stride; i++) {
   const x = curr[i], a = i >= bpp ? curr[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
   c0[i] = x;
   c1[i] = (x - a) & 255;
   c2[i] = (x - b) & 255;
   c3[i] = (x - ((a + b) >> 1)) & 255;
   c4[i] = (x - paeth(a, b, c)) & 255;
  }
  let bestF = 4, bestSum = Infinity;
  for (let f = 0; f < 5; f++) {
   let s = 0; const buf = cands[f];
   for (let i = 0; i < stride; i++) s += buf[i] < 128 ? buf[i] : 256 - buf[i];
   if (s < bestSum) { bestSum = s; bestF = f; }
  }
  const outOff = y * (stride + 1);
  raw[outOff] = bestF;
  cands[bestF].copy(raw, outOff + 1);
  curr.copy(prev);
 }
 const ihdr = Buffer.alloc(13);
 ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
 ihdr[8] = 8; ihdr[9] = opaque ? 2 : 6;
 const idat = zlib.deflateSync(raw, { level: 9 });
 return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

const ENCODE_HELPER = `
window.__bdbToB64 = u8 => {
 let s = '';
 for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768));
 return btoa(s);
};
window.__bdbBlobUrl = blob => new Promise((res, rej) => {
 const r = new FileReader();
 r.onload = () => res(r.result);
 r.onerror = () => rej(r.error);
 r.readAsDataURL(blob);
});
window.__bdbEncodeColour = async (canvas, quality) => {
 const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality));
 return { url: await window.__bdbBlobUrl(blob), bytes: blob.size, format: 'webp-q' + Math.round(quality * 100) };
};
window.__bdbEncodeLossless = async (canvas) => {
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
     if ((i & 3) === 3 ? got[i] !== ref[i] : (ref[(i & ~3) + 3] > 0 && got[i] !== ref[i])) { exact = false; break; }
    }
   }
   c2.width = 0;
  } catch { exact = false; }
 }
 // Return verified WebP plus raw RGBA (deflated in Chrome) so Node can pick min(webp-lossless, adaptive PNG-9)
 const comp = new Uint8Array(await new Response(new Blob([ref]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 return {
  w: canvas.width, h: canvas.height,
  webpUrl: exact ? await window.__bdbBlobUrl(webp) : null,
  webpBytes: exact ? webp.size : Infinity,
  rawDeflateB64: window.__bdbToB64(comp)
 };
};
`;

async function readLargeString(d, expr) {
 const len = await d.ev(`(window.__bdbStr = (${expr})).length`);
 let out = '';
 for (let i = 0; i < len; i += 6e6) out += await d.ev(`window.__bdbStr.slice(${i}, ${i + 6e6})`);
 await d.ev('window.__bdbStr = ""');
 return out;
}

function finalizeLossless(item) {
 const rgba = zlib.inflateSync(Buffer.from(item.rawDeflateB64, 'base64'));
 const pngBuf = encodePngOptimal(rgba, item.w, item.h);
 if (item.webpUrl && item.webpBytes <= pngBuf.length) {
  return { url: item.webpUrl, bytes: item.webpBytes, format: 'webp-lossless', exact: true };
 }
 return { url: 'data:image/png;base64,' + pngBuf.toString('base64'), bytes: pngBuf.length, format: 'png-opt-9', exact: true };
}

export async function bake(dir, out, { quality = 0.85, bakeTiles = true, allLevels = false, quiet = false } = {}) {
 dir = path.resolve(dir);
 const tStart = Date.now();
 const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bdb-bake-'));
 const staging = build(dir, path.join(tmp, 'unbaked.html'));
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
     sprites: sc.rooms.flatMap(r => Object.keys(r.sprites || {}).map(name => [r.id, name]))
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
     const S = withSceneArt(sc, window.__bdbEntry, false, () => { setRoom(r); reseed(40); return r.sprites[${JSON.stringify(spriteName)}](); });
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
 const result = build(dir, out, { write: true, prepared });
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
  console.error('Usage: node scripts/bake.mjs <dungeon-folder> [output.html] [--overview-only|--no-tiles] [--all-levels] [--quality=0.85]');
  process.exit(2);
 }
 const qArg = args.find(a => a.startsWith('--quality='));
 const quality = qArg ? Number(qArg.split('=')[1]) : 0.85;
 const bakeTiles = (args.includes('--no-tiles') || args.includes('--overview-only')) ? false : true;
 const allLevels = args.includes('--all-levels');
 await bake(positional[0], positional[1], { quality, bakeTiles, allLevels });
}
