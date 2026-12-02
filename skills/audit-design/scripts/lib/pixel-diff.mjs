import fs from 'node:fs';
import zlib from 'node:zlib';

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

/**
 * Decodes an 8-bit RGB or RGBA PNG buffer into uncompressed scanlines.
 * Replaces unreliable compressed PNG byte-length comparisons for motion visibility checks.
 */
export function decodePngScanlines(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  const bpp = colorType === 2 ? 3 : 4;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = Buffer.alloc(width * height * bpp);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    const prevOff = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const r = raw[srcOff + x];
      const a = x >= bpp ? out[dstOff + x - bpp] : 0;
      const b = y > 0 ? out[prevOff + x] : 0;
      const c = x >= bpp && y > 0 ? out[prevOff + x - bpp] : 0;
      let val = r;
      if (f === 1) val = (r + a) & 255;
      else if (f === 2) val = (r + b) & 255;
      else if (f === 3) val = (r + ((a + b) >> 1)) & 255;
      else if (f === 4) val = (r + paeth(a, b, c)) & 255;
      out[dstOff + x] = val;
    }
  }
  return { width, height, bpp, data: out };
}

export function diffRawRgbaBuffers(a, b, channelThreshold = 4) {
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  const totalPixels = w * h;
  let changedPixels = 0;
  let sumDelta = 0;
  let maxRgbDelta = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ia = (y * a.width + x) * a.bpp;
      const ib = (y * b.width + x) * b.bpp;
      const dr = Math.abs(a.data[ia] - b.data[ib]);
      const dg = Math.abs(a.data[ia + 1] - b.data[ib + 1]);
      const db = Math.abs(a.data[ia + 2] - b.data[ib + 2]);
      const m = Math.max(dr, dg, db);
      if (m > channelThreshold) changedPixels++;
      sumDelta += dr + dg + db;
      if (m > maxRgbDelta) maxRgbDelta = m;
    }
  }
  return {
    changedPixels,
    totalPixels,
    changedPct: Math.round((changedPixels * 100000) / Math.max(1, totalPixels)) / 1000,
    meanRgbDelta: Math.round((sumDelta * 1000) / Math.max(1, totalPixels * 3)) / 1000,
    maxRgbDelta,
  };
}

export function diffPngFiles(pathA, pathB, channelThreshold = 4) {
  const a = decodePngScanlines(fs.readFileSync(pathA));
  const b = decodePngScanlines(fs.readFileSync(pathB));
  return diffRawRgbaBuffers(a, b, channelThreshold);
}
