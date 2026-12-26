import zlib from 'node:zlib';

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

export const ENCODE_HELPER = `
window.__bwbToB64 = u8 => {
 let s = '';
 for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768));
 return btoa(s);
};
window.__bwbBlobUrl = blob => new Promise((res, rej) => {
 const r = new FileReader();
 r.onload = () => res(r.result);
 r.onerror = () => rej(r.error);
 r.readAsDataURL(blob);
});
/* Chrome adds a 456-byte colour profile to every WebP: plain sRGB, which the runtime assumes anyway. This is the same picture without it */
window.__bwbPlain = async blob => {
 const d = new Uint8Array(await blob.arrayBuffer()), v = new DataView(d.buffer), name = i => String.fromCharCode(...d.subarray(i, i + 4));
 if (blob.type !== 'image/webp' || name(12) !== 'VP8X') return blob;
 const kept = [], flags = d[20] & ~0x20;
 for (let i = 30; i < d.length;) { const n = 8 + v.getUint32(i + 4, true) + (v.getUint32(i + 4, true) & 1); if (name(i) !== 'ICCP') kept.push(d.subarray(i, i + n)); i += n; }
 const simple = kept.length === 1 && (!flags || name(kept[0].byteOffset) === 'VP8L');
 const head = new Uint8Array(simple ? 12 : 30); head.set(d.subarray(0, head.length)); if (!simple) head[20] = flags;
 new DataView(head.buffer).setUint32(4, head.length - 8 + kept.reduce((n, c) => n + c.length, 0), true);
 return new Blob([head, ...kept], { type: 'image/webp' });
};
window.__bwbToWebp = (canvas, quality) => new Promise(r => canvas.toBlob(r, 'image/webp', quality)).then(window.__bwbPlain);
window.__bwbWebp = (canvas, quality, step = 4) => quality < 1 && step && window.__bwbSheer(canvas, quality, step) || window.__bwbToWebp(canvas, quality);
/* A picture with see-through parts, stored as an ordinary WebP a quarter smaller. Colour under a faint pixel is rounding noise, and WebP
   spends most of its bytes on it: here the solid colours spread under it instead. Transparency itself is lossless in WebP, so it is
   rounded to every step-th level first. Returns null for an opaque picture. */
window.__bwbSheer = (canvas, quality, step) => {
 const w = canvas.width, h = canvas.height, p = canvas.getContext('2d').getImageData(0, 0, w, h).data;
 let sheer = false;
 for (let i = 3; i < p.length; i += 4) if (p[i] < 255) { sheer = true; break; }
 if (!sheer) return null;
 // the average colour of ever larger squares, weighted by opacity
 const first = new Float32Array(w * h * 4), levels = [{ w, h, d: first }];
 for (let i = 0; i < first.length; i += 4) { const k = p[i + 3] < step / 2 ? 0 : Math.min(1, p[i + 3] / 128); for (let c = 0; c < 3; c++) first[i + c] = p[i + c] * k; first[i + 3] = k; }
 for (let s = levels[0]; s.w > 1 || s.h > 1; levels.push(s)) {
  const W = Math.ceil(s.w / 2), H = Math.ceil(s.h / 2), d = new Float32Array(W * H * 4);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = (y * s.w + x) * 4, j = ((y >> 1) * W + (x >> 1)) * 4; for (let c = 0; c < 4; c++) d[j + c] += s.d[i + c] / 4; }
  s = { w: W, h: H, d };
 }
 const top = levels[levels.length - 1].d; for (let c = 0; c < 3; c++) top[c] /= top[3] || 1;
 for (let n = levels.length - 2; n >= 0; n--) {
  const s = levels[n], t = levels[n + 1];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
   const i = (y * s.w + x) * 4, j = ((y >> 1) * t.w + (x >> 1)) * 4, own = s.d[i + 3], k = Math.min(1, own * (n ? 4 : 1));
   for (let c = 0; c < 3; c++) s.d[i + c] = (own ? s.d[i + c] / own * k : 0) + t.d[j + c] * (1 - k);
  }
 }
 const colour = new ImageData(w, h), cover = new ImageData(w, h);
 for (let i = 0; i < p.length; i += 4) { for (let c = 0; c < 3; c++) colour.data[i + c] = first[i + c]; colour.data[i + 3] = 255; cover.data[i + 3] = Math.min(255, Math.round(p[i + 3] / step) * step); }
 const part = async (px, name) => {
  const c = window.__bwbCanvas(px), d = new Uint8Array(await (await window.__bwbToWebp(c, quality)).arrayBuffer()), v = new DataView(d.buffer); c.width = 0;
  for (let i = 12; i < d.length;) { const n = 8 + v.getUint32(i + 4, true) + (v.getUint32(i + 4, true) & 1); if (String.fromCharCode(...d.subarray(i, i + 4)) === name) return d.subarray(i, i + n); i += n; }
  return null;
 };
 return Promise.all([part(cover, 'ALPH'), part(colour, 'VP8 ')]).then(parts => {
  if (!parts[1]) throw Error('WebP colour data is missing');
  const extended = !!parts[0], chunks = parts.filter(Boolean), size = chunks.reduce((n, c) => n + c.length, 0), head = new Uint8Array(extended ? 30 : 12), v = new DataView(head.buffer), put = (s, i) => { for (let k = 0; k < 4; k++) head[i + k] = s.charCodeAt(k); };
  put('RIFF', 0); v.setUint32(4, head.length - 8 + size, true); put('WEBP', 8);
  if (extended) { put('VP8X', 12); v.setUint32(16, 10, true); head[20] = 16; for (const [at, n] of [[24, w - 1], [27, h - 1]]) for (let k = 0; k < 3; k++) head[at + k] = n >> 8 * k; }
  return new Blob([head, ...chunks], { type: 'image/webp' });
 });
};
window.__bwbEncodeColour = async (canvas, quality, step) => {
 const blob = await window.__bwbWebp(canvas, quality, step);
 return { url: await window.__bwbBlobUrl(blob), bytes: blob.size, format: 'webp-q' + Math.round(quality * 100) };
};
window.__bwbEncodeLossless = async (canvas) => {
 const refCtx = canvas.getContext('2d', { willReadFrequently: true });
 const ref = refCtx.getImageData(0, 0, canvas.width, canvas.height).data;
 const webp = await window.__bwbWebp(canvas, 1);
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
  webpUrl: exact ? await window.__bwbBlobUrl(webp) : null,
  webpBytes: exact ? webp.size : Infinity,
  rawDeflateB64: window.__bwbToB64(comp)
 };
};
window.__bwbHalf = canvas => {
 const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(canvas.width / 2)); c.height = Math.max(1, Math.round(canvas.height / 2));
 c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
 return c;
};
window.__bwbEncodeMaterial = async (canvas, step) => {
 const c = window.__bwbHalf(canvas), { width: w, height: h } = c, blob = await window.__bwbWebp(c, 0.82, step);
 c.width = 0;
 return { url: await window.__bwbBlobUrl(blob), bytes: blob.size, format: 'webp-mat-q82', w, h };
};
window.__bwbCanvas = id => {
 const c = document.createElement('canvas');
 c.width = id.width; c.height = id.height; c.getContext('2d').putImageData(id, 0, 0);
 return c;
};
window.__bwbPair = async (a, m, quality) => {
 const ca = window.__bwbCanvas(a), cm = window.__bwbCanvas(m);
 const out = { w: a.width, h: a.height, a: await window.__bwbEncodeColour(ca, quality, 0), m: await window.__bwbEncodeMaterial(cm, 0) };   // step 0: a floor is stored as it is, its few see-through pixels included
 ca.width = cm.width = 0;
 return out;
};
/* a picture of a repeating ground: plate = {ground, x, y, w, h, q} in units, x and y within one repeat */
window.__bwbPlates = new Map();
window.__bwbPlate = p => {
 const id = JSON.stringify(p), kept = window.__bwbPlates;
 let px = kept.get(id);
 if (px) kept.delete(id); else px = paintGround(p.ground, p.x, p.y, p.w, p.h, p.q);
 kept.set(id, px);
 if (kept.size > 40) kept.delete(kept.keys().next().value);
 return px;
};
/* the blocks of 16 pixels in which an area shows this plate: no value more than 6 levels off and 1.6 on average, less than
   the encoding itself changes. The faint end of a soft shadow or shore then still counts as open ground */
window.__bwbSameBlocks = (a, m, back, [ox, oy]) => {
 const { width: w, height: h } = a, bw = back.a.width, bh = back.a.height, cols = Math.ceil(w / 16), rows = Math.ceil(h / 16), blocks = [];
 for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const x0 = i * 16, y0 = j * 16, x1 = Math.min(w, x0 + 16), y1 = Math.min(h, y0 + 16);
  let equal = true;
  for (const [s, b] of [[a.data, back.a.data], [m.data, back.m.data]]) {
   let off = 0;
   for (let y = y0; equal && y < y1; y++) {
    const row = (y + oy) % bh * bw;
    for (let x = x0; equal && x < x1; x++) {
     const k = (y * w + x) * 4, n = (row + (x + ox) % bw) * 4;
     for (let c = 0; c < 4; c++) { const d = Math.abs(s[k + c] - b[n + c]); if (d > 6) { equal = false; break; } off += d; }
    }
   }
   if (off > 1.6 * 3 * (x1 - x0) * (y1 - y0)) equal = false;
   if (!equal) break;
  }
  if (equal) blocks.push([j * cols + i, x0, y0, x1, y1]);
 }
 return { blocks, all: cols * rows };
};
/* Empties the blocks the ground will cover: one flat colour, which costs next to nothing. A block beside kept artwork takes its
   own average instead, so that the encoder does not carry a strange colour over the edge. */
window.__bwbBlank = (images, taken, cols, all) => {
 const beside = n => [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => {
  const i = n % cols + dx, m = n + dy * cols + dx;
  return i >= 0 && i < cols && m >= 0 && m < all && !taken.has(m);
 }));
 for (const { data, width: w } of images) {
  const mean = areas => {
   const sum = [0, 0, 0]; let count = 0;
   for (const [x0, y0, x1, y1] of areas) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++, count++) for (let c = 0; c < 3; c++) sum[c] += data[(y * w + x) * 4 + c];
   return sum.map(v => v / count);
  };
  const flat = mean(taken.values());
  for (const [n, area] of taken) {
   const colour = beside(n) ? mean([area]) : flat, [x0, y0, x1, y1] = area;
   for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) data[(y * w + x) * 4 + c] = colour[c];
  }
 }
};
/* Encodes a painted area as it is and, where it shows repeating grounds, also without them: over lists the ways to do so, with all
   of those grounds or only some. chooseBackdrops() picks among them once it knows which grounds are worth storing. */
window.__bwbEncodeArea = async ({ a, m }, x, y, q, quality, whole, floor) => {
 const out = await window.__bwbPair(a, m, quality), w = a.width, h = a.height, mod = (v, n) => (v % n + n) % n, found = [], stamps = window.__bwbStamps[floor], laid = [];
 for (const { at, ...ground } of REUSE.grounds) {
  // a floor of up to 512 units is one picture, wherever it is laid from; a larger ground is stored as the parts tiles show
  const size = GROUNDS[ground.kind].size, P = size || GROUND_REPEAT, pad = whole ? 0 : TILES.A / q, phase = v => mod(v + pad, P) - pad;
  const plate = whole || size ? { ground, x: 0, y: 0, w: P, h: P, q } : { ground, x: phase(x), y: phase(y), w: w / q, h: h / q, q };
  const offset = whole || size ? [x, y].map((v, i) => mod((v - (at ? at[i] : 0)) * q, P * q)) : [0, 0];
  if (plate.w * q % 16 || plate.h * q % 16 || offset.some(v => !Number.isInteger(v))) continue;
  if (stamps && (!whole || plate.w * plate.h * q * q < w * h * .9)) laid.push({ plate, offset });
  const same = window.__bwbSameBlocks(a, m, window.__bwbPlate(plate), offset);
  // a whole map uses a picture alone, so it must show more of the ground than the picture holds
  if (same.blocks.length && (!whole || same.blocks.length * 256 > plate.w * plate.h * q * q * 1.1)) found.push({ plate, offset, size, ...same });
 }
 if (stamps) out.over = await window.__bwbStampWays({ a, m }, x, y, q, quality, laid, stamps);
 if (!found.length) return out;
 const n = found.length, sets = n < 4 ? Array.from({ length: 2 ** n - 1 }, (_, i) => found.filter((_, j) => i + 1 >> j & 1))
  : [found, ...found.map(f => found.filter(g => g !== f)), ...found.map(f => [f])];
 out.over ??= [];
 for (const set of sets) {
  const under = [], taken = new Map(), all = found[0].all;   // a block goes to the first ground that matches it
  for (const { plate, offset, blocks } of set) {
   const bits = new Uint8Array(Math.ceil(all / 8)), mine = blocks.filter(([n]) => !taken.has(n));
   if (!mine.length) continue;
   for (const [n, ...area] of mine) { taken.set(n, area); bits[n >> 3] |= 1 << (n & 7); }
   under.push({ plate, offset, k: window.__bwbToB64(bits) });
  }
  const way = { under, full: !whole && !set[0].size && set.length === 1 && taken.size === all };
  if (!way.full) {
   const over = [a, m].map(s => new ImageData(new Uint8ClampedArray(s.data), w, h));
   window.__bwbBlank(over, taken, Math.ceil(w / 16), all);
   Object.assign(way, await window.__bwbPair(over[0], over[1], quality));
  }
  out.over.push(way);
 }
 return out;
};
/* ---- stamps: the artwork a floor shows again and again, each picture stored once (engine/resources.js puts the floor together) ---- */
window.__bwbStamps = {}; window.__bwbPics = new Map();
/* every reusable picture a floor places, in painting order, from one small painting of the whole floor: [{id, s, m, box} or {wall}], with near = its reach */
window.__bwbStampList = floor => {
 const sc = sceneOf(floor), entry = { ...sceneArtLayout(sc), walls: [], plan: { i: 0, seeds: [], next: [], record: false } };
 if (sc.solo) return [];
 STAMPS.rec = [];
 try {
  const L = withSceneArt(sc, entry, false, () => paintArea(0, 0, entry.w, entry.h, .25, true, 0)); L.a.canvas.width = L.m.canvas.width = 0;
  return STAMPS.rec.map(({ v, s = 0, m, wall }) => {
   if (v && !window.__bwbPics.has(v.id)) window.__bwbPics.set(v.id, v);
   const op = wall ? { wall: wall.map(r => r.map(n => Math.round(n * 100) / 100)) } : { id: v.id, s, m, box: s ? v.sbox : v.box };
   return { ...op, near: stampBox(op) };
  });
 } finally { STAMPS.rec = null; }
};
/* one picture as it is stored. res: the pixels a unit of the most detailed floor picture. The relief is softened here, as finishMap() softens a floor's */
window.__bwbEncodeStamp = async (id, res) => {
 const v = window.__bwbPics.get(id), round = b => b && b.map(n => Math.round(n * 100) / 100), p = 8, f = 2 / res;
 const scaled = (img, pad, filter) => {
  const c = document.createElement('canvas'), w = Math.ceil((img.width + 2 * pad) / f / 2) * 2, h = Math.ceil((img.height + 2 * pad) / f / 2) * 2, x = c.getContext('2d');
  c.width = w; c.height = h; if (filter) x.filter = filter; x.drawImage(img, pad / f, pad / f, img.width / f, img.height / f);
  return { c, box: [v.box[0] - pad / 2, v.box[1] - pad / 2, w * f / 2, h * f / 2] };
 };
 const a = scaled(v.a, 0), m = scaled(v.m, p, 'blur(' + 1.6 / f + 'px)');
 return { w: a.c.width, h: a.c.height, a: await window.__bwbEncodeColour(a.c, .9), m: await window.__bwbEncodeMaterial(m.c), s: v.s && await window.__bwbEncodeColour(v.s, .8),
  box: round(a.box), mbox: round(m.box), sbox: round(v.sbox) || undefined };
};
window.__bwbLoadStamps = async (floor, ops, pics) => {
 const load = async p => p && decodePreparedImage(p.url), art = {};
 for (const [id, e] of Object.entries(pics)) art[id] = { a: await load(e.a), m: await load(e.m), s: await load(e.s), box: e.box, mbox: e.mbox, sbox: e.sbox };
 window.__bwbStamps[floor] = ops.map(op => ({ ...op, art: art[op.id] }));
};
window.__bwbGroundArt = new Map();
/* The ways to store an area as grounds, shade and stamps, with its own pixels only where that does not come out as painted. Everything
   is compared as the runtime will draw it, from the stored stamps. */
window.__bwbStampWays = async ({ a, m }, x, y, q, quality, laid, stamps) => {
 const w = a.width, h = a.height, cols = Math.ceil(w / 16), rows = Math.ceil(h / 16), all = cols * rows, ops = stampsIn(stamps, x, y, w / q, h / q);
 if (!ops.length) return [];
 const cpu = { willReadFrequently: true }, dark = [8, 4, 12], A = a.data;
 const cover = new OffscreenCanvas(w, h).getContext('2d', cpu); layStamps(cover, 'a', ops, q, x, y);
 const cov = cover.getImageData(0, 0, w, h).data;
 const grounds = laid.map(({ plate, offset }) => {
  const id = JSON.stringify(plate), kept = window.__bwbGroundArt; let art = kept.get(id);
  if (!art) { const px = window.__bwbPlate(plate); art = { px: px.a, img: { a: settled(window.__bwbCanvas(px.a)), m: window.__bwbHalf(window.__bwbCanvas(px.m)) } }; kept.set(id, art); if (kept.size > 40) kept.delete(kept.keys().next().value); }
  return { ...art, plate, w: art.px.width, h: art.px.height, o: offset };
 });
 // how dark a ground lies in a square, from the pixels no stamp covers: [pixels, share of it that shows, average error]
 const fit = (g, x0, y0, side) => {
  const B = g.px.data, x1 = Math.min(w, x0 + side), y1 = Math.min(h, y0 + side); let sa = 0, sb = 0, n = 0, e = 0;
  const each = f => { for (let j = y0; j < y1; j++) { const row = (j + g.o[1]) % g.h * g.w; for (let i = x0; i < x1; i++) { const k = (j * w + i) * 4; if (cov[k + 3] <= 6) f(k, (row + (i + g.o[0]) % g.w) * 4); } } };
  each((k, b) => { n++; for (let c = 0; c < 3; c++) { const u = B[b + c] - dark[c]; sa += (A[k + c] - dark[c]) * u; sb += u * u; } });
  if (!n) return [0, 1, 0];
  const v = Math.max(0, Math.min(1, sa / (sb || 1)));
  each((k, b) => { for (let c = 0; c < 3; c++) e += Math.abs(A[k + c] - dark[c] - (B[b + c] - dark[c]) * v); });
  return [n, v, e / n];
 };
 const beside = (n, cw, ch) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => [n % cw + dx, Math.floor(n / cw) + dy]).filter(([i, j]) => i >= 0 && j >= 0 && i < cw && j < ch).map(([i, j]) => j * cw + i);
 // which ground lies under each block: the one that fits, or where stamps hide it the one next to it
 const pick = new Int8Array(all).fill(-1);
 for (let n = 0; n < all; n++) { let best = 6; grounds.forEach((g, i) => { const [seen, , e] = fit(g, n % cols * 16, Math.floor(n / cols) * 16, 16); if (seen >= 40 && e < best) { best = e; pick[n] = i; } }); }
 const spread = (list, cw, ch, value) => { for (let more = true; more;) { more = false; const was = list.slice(); for (let n = 0; n < list.length; n++) if (was[n] < 0) { const near = beside(n, cw, ch).map(i => was[i]).filter(v => v >= 0); if (near.length) { list[n] = value(near); more = true; } } } };
 spread(pick, cols, rows, near => near[0]);
 // the soft shadows on the ground, one value for each 8 pixels
 const sw = Math.ceil(w / 8), sh = Math.ceil(h / 8), light = new Float32Array(sw * sh).fill(-1);
 for (let n = 0; n < light.length; n++) { const i = n % sw, j = Math.floor(n / sw), g = grounds[pick[(j >> 1) * cols + (i >> 1)]]; if (!g) continue; const [seen, v] = fit(g, i * 8, j * 8, 8); if (seen >= 6) light[n] = v; }
 spread(light, sw, sh, near => near.reduce((s, v) => s + v, 0) / near.length);
 const shades = new ImageData(sw, sh); let any = false;
 light.forEach((v, n) => { let alpha = v < 0 ? 0 : Math.round((1 - v) * 255 / 3) * 3; if (alpha < 6) alpha = 0; else any = true; shades.data.set([...dark, alpha], n * 4); });
 const shade = any ? await window.__bwbEncodeColour(window.__bwbCanvas(shades), .8, 3) : null, shadeArt = shade && await decodePreparedImage(shade.url);
 const area = { w, h, at: [x, y, q], shade: shadeArt, ops, grounds: grounds.map((g, i) => ({ ...g, on: n => pick[n] === i })) };
 const shown = (ch, k) => { const c = new OffscreenCanvas(Math.round(w * k), Math.round(h * k)).getContext('2d', cpu); layArea(c, ch, area, k); return c.getImageData(0, 0, c.canvas.width, c.canvas.height); };
 const got = shown('a', 1), gotM = shown('m', .5), halfM = window.__bwbHalf(window.__bwbCanvas(m)), wantM = halfM.getContext('2d').getImageData(0, 0, halfM.width, halfM.height);
 // a block is rebuilt if it is as close to the painting as ordinary encoding: overall, in every 4 x 4 pixels, and in its relief
 const close = (P, G, x0, y0, side, rms, cell) => {
  const x1 = Math.min(P.width, x0 + side), y1 = Math.min(P.height, y0 + side), sums = new Float32Array(48), count = new Uint8Array(16); let e = 0, n = 0;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const k = (j * P.width + i) * 4, z = (j - y0 >> 2) * 4 + (i - x0 >> 2); if (G.data[k + 3] < 250) return false; n++; count[z]++; for (let c = 0; c < 3; c++) { const d = P.data[k + c] - G.data[k + c]; e += d * d; sums[z * 3 + c] += d; } }
  return e <= rms * rms * 3 * n && (!cell || sums.every((s, i) => Math.abs(s) <= cell * count[i / 3 | 0]));
 };
 const built = [];
 for (let n = 0; n < all; n++) { const i = n % cols, j = Math.floor(n / cols); if (close(a, got, i * 16, j * 16, 16, 6, 9) && close(wantM, gotM, i * 8, j * 8, 8, 9)) built.push(n); }
 const used = grounds.map((_, i) => i).filter(i => built.some(n => pick[n] === i)), sets = [used, ...(used.length > 1 ? used.map(i => used.filter(j => j !== i)) : []), ...(used.length ? [[]] : [])], ways = [];
 const bitsOf = list => { const bits = new Uint8Array(Math.ceil(all / 8)); for (const n of list) bits[n >> 3] |= 1 << (n & 7); return window.__bwbToB64(bits); };
 for (const set of sets) {
  const mine = built.filter(n => pick[n] < 0 || set.includes(pick[n]));
  if (mine.length < 4) continue;
  const over = [a, m].map(s => new ImageData(new Uint8ClampedArray(s.data), w, h));
  if (mine.length === all) for (const s of over) s.data.fill(128).forEach((_, i) => { if ((i & 3) === 3) s.data[i] = 255; });
  else window.__bwbBlank(over, new Map(mine.map(n => { const x0 = n % cols * 16, y0 = Math.floor(n / cols) * 16; return [n, [x0, y0, Math.min(w, x0 + 16), Math.min(h, y0 + 16)]]; })), cols, all);
  ways.push({ under: set.map(i => ({ plate: grounds[i].plate, offset: grounds[i].o, k: bitsOf(mine.filter(n => pick[n] === i)) })), stamped: { b: bitsOf(mine), at: [x, y, q], shade: set.length ? shade : null }, ...await window.__bwbPair(over[0], over[1], quality) });
 }
 return ways;
};
window.__bwbEncodePlate = (p, quality) => { const px = window.__bwbPlate(p); return window.__bwbPair(px.a, px.m, quality); };
`;

/* The pictures worth storing once: placed at least three times in the adventure (a picture used twice costs about what it saves). lists: {floor: __bwbStampList()} */
export function sharedStamps(lists) {
 const placed = new Map();
 for (const op of Object.values(lists).flat()) if (op.id && !op.s) placed.set(op.id, (placed.get(op.id) || 0) + 1);
 return Object.fromEntries(Object.entries(lists).map(([floor, ops]) => [floor, ops.filter(op => op.wall || placed.get(op.id) > 2)]).filter(([, ops]) => ops.some(op => op.id)));
}
/* those within reach of an area [x, y, w, h] in units */
export const stampsNear = (ops, [x, y, w, h]) => ops.filter(({ near: n }) => n[2] > x && n[0] < x + w && n[3] > y && n[1] < y + h);

/* items: [{id, w, h, a, m, meta, over}], as __bwbEncodeArea returns them. Stores each piece of repeating ground once and lays
   the tiles over it. Starting with every ground in use, drops the one that costs most beyond what it saves, until each pays.
   encodePlate(plate) gives {w, h, a, m}. book: {floors: {id: ops}, art: {id: __bwbEncodeStamp()}}: a floor uses its stamps if they save
   more than their pictures cost. Returns the stamps to store: {floor: {pics, ops}} (engine/resources.js) */
export async function chooseBackdrops(items, encodePlate, register, book = { floors: {}, art: {} }) {
 const size = p => p.a.bytes + p.m.bytes, plateArt = new Map(), ways = new Map(), floorOf = item => item.id.split('/')[1];
 for (const item of items) {
  const list = (item.over || []).map(way => ({ way, keys: way.under.map(u => JSON.stringify(u.plate)),
   saves: size(item) - (way.full ? 0 : size(way) + 200 * way.under.length + (way.stamped ? 200 + (way.stamped.shade?.bytes || 0) : 0)) })).filter(w => w.saves > 0);
  ways.set(item, list.sort((a, b) => b.saves - a.saves));
  for (const { keys } of list) for (const key of keys) if (!plateArt.has(key)) plateArt.set(key, await encodePlate(JSON.parse(key)));
 }
 const stampBytes = id => { const { a, m, s } = book.art[id]; return a.bytes + m.bytes + (s?.bytes || 0) + 250; };
 const plan = floors => {
  const open = new Map(items.map(item => [item, ways.get(item).filter(w => !w.way.stamped || floors.has(floorOf(item)))])), plates = new Map();
  for (const [item, list] of open) for (const { keys } of list) for (const key of keys) { if (!plates.has(key)) plates.set(key, new Set()); plates.get(key).add(item); }
  const best = (item, without) => open.get(item).find(w => w.keys.every(key => key !== without && plates.has(key)));
  for (;;) {
   let worst = null, loss = 0;
   for (const [key, users] of plates) {
    const gain = [...users].reduce((n, i) => n + (best(i)?.saves || 0) - (best(i, key)?.saves || 0), 0) - size(plateArt.get(key));
    if (gain <= loss) { worst = key; loss = gain; }
   }
   if (!worst) break;
   plates.delete(worst);
  }
  // only what a picture put together from stamps really shows is stored
  const chosen = new Map(items.map(item => [item, best(item)])), used = new Map();
  for (const floor of floors) {
   const areas = items.filter(i => floorOf(i) === floor && chosen.get(i)?.way.stamped).map(i => { const [x, y, q] = chosen.get(i).way.stamped.at; return [x, y, i.w / q, i.h / q]; });
   const ops = areas.length ? book.floors[floor].filter(op => areas.some(area => stampsNear([op], area).length)) : [];
   if (ops.length) used.set(floor, ops);
  }
  const pics = new Set([...used.values()].flat().map(op => op.id).filter(Boolean));
  const saves = [...chosen.values()].reduce((n, w) => n + (w?.saves || 0), 0) - [...plates.keys()].reduce((n, key) => n + size(plateArt.get(key)), 0)
   - [...pics].reduce((n, id) => n + stampBytes(id), 0) - [...used.values()].reduce((n, ops) => n + ops.length * 12, 0);
  return { plates, chosen, used, pics, saves };
 };
 let result = plan(new Set(Object.keys(book.floors)));
 for (let more = true; more;) {
  more = false;
  for (const floor of result.used.keys()) { const without = plan(new Set([...result.used.keys()].filter(f => f !== floor))); if (without.saves > result.saves) { result = without; more = true; break; } }
 }
 const { plates, chosen, used, pics } = result, plateIds = new Map(), picIds = new Map();
 for (const key of plates.keys()) {
  const { a, m, w, h } = plateArt.get(key);
  plateIds.set(key, 'ground/' + plateIds.size);
  register(plateIds.get(key), { a: a.url, m: m.url, w, h, meta: null, images: [a, m] });
 }
 for (const id of pics) {
  const { a, m, s, w, h, box, mbox, sbox } = book.art[id];
  picIds.set(id, 'stamp/' + picIds.size);
  register(picIds.get(id), { a: a.url, m: m.url, s: s?.url, w, h, box, mbox, sbox, images: [a, m, ...(s ? [s] : [])] });
 }
 for (const item of items) {
  const { id, w, h, meta = null } = item, laid = chosen.get(item);
  if (!laid) { register(id, { a: item.a.url, m: item.m.url, w, h, meta, images: [item.a, item.m] }); continue; }
  const { way, keys } = laid, o = way.under.map(u => u.offset), on = way.stamped;
  if (way.full) { const { a, m } = plateArt.get(keys[0]); register(id, { a: a.url, m: m.url, w, h, meta }); }
  else register(id, { a: way.a.url, m: way.m.url, w, h, meta, ...(keys.length ? { u: keys.map(key => plateIds.get(key)), ...(on && keys.length === 1 && way.under[0].k === on.b ? {} : { k: way.under.map(u => u.k) }), ...(o.flat().some(Boolean) ? { o } : {}) } : {}),
   ...(on ? { b: on.b, at: on.at, s: on.shade?.url } : {}), images: [way.a, way.m, ...(on?.shade ? [on.shade] : [])] });
 }
 const plain = m => m.slice(0, 4).join() === '1,0,0,1';
 return Object.fromEntries([...used].map(([floor, ops]) => {
  const own = [...new Set(ops.map(op => op.id).filter(Boolean))], at = new Map(own.map((id, i) => [id, i]));
  return [floor, { pics: own.map(id => picIds.get(id)), ops: ops.map(({ wall, id, s, m }) => wall ? [-1, wall] : [2 * at.get(id) + s, m[4], m[5], ...(plain(m) ? [] : m.slice(0, 4))]) }];
 }));
}
/* a record as chooseBackdrops() hands it over, its pictures numbered by intern(url) */
export const artRecord = (intern, { a, m, s, w, h, meta = null, u, k, o, b, at, box, mbox, sbox }) =>
 ({ a: intern(a), m: intern(m), w, h, meta, ...(s ? { s: intern(s) } : {}), ...(u ? { u, ...(k ? { k } : {}), ...(o ? { o } : {}) } : {}), ...(b ? { b, at } : {}), ...(box ? { box, mbox, ...(sbox ? { sbox } : {}) } : {}) });

/* Sight lines to a hundredth of a unit (a 6000th of a square): full precision made them the largest text in a big adventure. */
export const roundWalls = walls => walls.map(w => w.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v));

export async function readLargeString(d, expr) {
 const len = await d.ev(`(window.__bwbStr = (${expr})).length`);
 let out = '';
 for (let i = 0; i < len; i += 6e6) out += await d.ev(`window.__bwbStr.slice(${i}, ${i + 6e6})`);
 await d.ev('window.__bwbStr = ""');
 return out;
}

export function finalizeLossless(item) {
 const rgba = zlib.inflateSync(Buffer.from(item.rawDeflateB64, 'base64'));
 const pngBuf = encodePngOptimal(rgba, item.w, item.h);
 if (item.webpUrl && item.webpBytes <= pngBuf.length) {
  return { url: item.webpUrl, bytes: item.webpBytes, format: 'webp-lossless', exact: true };
 }
 return { url: 'data:image/png;base64,' + pngBuf.toString('base64'), bytes: pngBuf.length, format: 'png-opt-9', exact: true };
}
