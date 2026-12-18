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

export async function readLargeString(d, expr) {
 const len = await d.ev(`(window.__bdbStr = (${expr})).length`);
 let out = '';
 for (let i = 0; i < len; i += 6e6) out += await d.ev(`window.__bdbStr.slice(${i}, ${i + 6e6})`);
 await d.ev('window.__bdbStr = ""');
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
