import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// Pure-Node PNG generator producing crisp BiteCraft Kitchen brand icons
// (including safe-zone padded maskable icon for Android adaptive shapes).

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderIcon(size, maskable = false) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const bg = [194, 65, 12, 255]; // #C2410C
  const fg = [250, 249, 246, 255]; // #FAF9F6
  const accent = [253, 224, 198, 255];

  const cx = size / 2;
  const cy = size / 2;
  const scale = maskable ? 0.66 : 0.82;
  const rCorner = maskable ? 0 : size * 0.22;

  function insideRoundedRect(x, y, w, h, r) {
    if (r <= 0) return true;
    const nx = Math.max(r - x, 0, x - (w - r));
    const ny = Math.max(r - y, 0, y - (h - r));
    return nx * nx + ny * ny <= r * r;
  }

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      let color = [0, 0, 0, 0];

      if (maskable || insideRoundedRect(x, y, size, size, rCorner)) {
        color = bg;

        // Normalize coordinates centered at (0,0) in [-1, 1] scaled by icon scale
        const u = (x - cx) / (cx * scale);
        const v = (y - cy) / (cy * scale);

        // Top dome cloche / bowl lid
        const domeDist = Math.hypot(u, v - 0.08);
        const inDome = v <= 0.08 && v >= -0.46 && domeDist <= 0.54;

        // Top handle knob
        const inKnob = Math.hypot(u, v + 0.54) <= 0.095;

        // Bottom bowl base
        const inBowl =
          v >= 0.16 &&
          v <= 0.56 &&
          Math.abs(u) <= 0.60 * Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.16) / 0.44, 2)));

        // Rim bar
        const inRim = v >= 0.14 && v <= 0.21 && Math.abs(u) <= 0.62;

        // Subtle steam / garnish dots inside dome
        const cut1 = Math.hypot(u + 0.21, v + 0.11) <= 0.068;
        const cut2 = Math.hypot(u, v + 0.20) <= 0.068;
        const cut3 = Math.hypot(u - 0.21, v + 0.11) <= 0.068;

        // Outer soft ring for 'any' icon
        const ringDist = Math.hypot(u, v);
        const inSoftRing = !maskable && ringDist >= 0.88 && ringDist <= 0.91;

        if (inDome || inKnob || inBowl || inRim) {
          color = cut1 || cut2 || cut3 ? bg : fg;
        } else if (inSoftRing) {
          color = [accent[0], accent[1], accent[2], 65];
          // Blend onto bg
          const a = 0.22;
          color = [
            Math.round(bg[0] * (1 - a) + fg[0] * a),
            Math.round(bg[1] * (1 - a) + fg[1] * a),
            Math.round(bg[2] * (1 - a) + fg[2] * a),
            255,
          ];
        }
      }

      raw[idx] = color[0];
      raw[idx + 1] = color[1];
      raw[idx + 2] = color[2];
      raw[idx + 3] = color[3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

const outDir = path.resolve('public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIcon(180, true));
console.log('Generated PWA PNG icons in /public');
