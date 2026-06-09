import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from './cli-entrypoint.mjs';

export { isCliEntrypoint } from './cli-entrypoint.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const assetsDir = path.join(repoRoot, 'assets');
const defaultIconPath = path.join(assetsDir, 'icon.ico');

export function createPixelBuffer(size) {
  const pixels = Buffer.alloc(size * size * 4, 0);
  const center = (size - 1) / 2;
  const outerRadius = size * 0.47;
  const ringRadius = size * 0.37;
  const strokeWidth = size * 0.09;

  const colors = {
    transparent: [0, 0, 0, 0],
    navy: [26, 32, 62, 255],
    gold: [226, 179, 64, 255],
    goldLight: [242, 208, 116, 255],
  };

  const wSegments = [
    { x1: -0.42, y1: -0.34, x2: -0.20, y2: 0.36 },
    { x1: -0.20, y1: 0.36, x2: 0.0, y2: -0.06 },
    { x1: 0.0, y1: -0.06, x2: 0.20, y2: 0.36 },
    { x1: 0.20, y1: 0.36, x2: 0.42, y2: -0.34 },
  ];

  function setPixel(x, y, rgba) {
    const index = (y * size + x) * 4;
    pixels[index] = rgba[2];
    pixels[index + 1] = rgba[1];
    pixels[index + 2] = rgba[0];
    pixels[index + 3] = rgba[3];
  }

  function distanceToSegment(px, py, segment) {
    const vx = segment.x2 - segment.x1;
    const vy = segment.y2 - segment.y1;
    const wx = px - segment.x1;
    const wy = py - segment.y1;
    const c1 = vx * wx + vy * wy;

    if (c1 <= 0) {
      return Math.hypot(px - segment.x1, py - segment.y1);
    }

    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) {
      return Math.hypot(px - segment.x2, py - segment.y2);
    }

    const t = c1 / c2;
    const projectionX = segment.x1 + t * vx;
    const projectionY = segment.y1 + t * vy;
    return Math.hypot(px - projectionX, py - projectionY);
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x - center) / center;
      const ny = (y - center) / center;
      const distance = Math.hypot(nx, ny);

      let color = colors.transparent;

      if (distance <= outerRadius / center) {
        color = colors.navy;
      }
      if (distance <= outerRadius / center && distance >= ringRadius / center) {
        color = ny < -0.2 ? colors.goldLight : colors.gold;
      }
      if (distance < ringRadius / center) {
        color = colors.navy;
      }

      const letterDistance = Math.min(
        ...wSegments.map((segment) => distanceToSegment(nx, ny, segment)),
      );

      if (distance < ringRadius / center && letterDistance <= strokeWidth / center) {
        color = colors.gold;
      }

      setPixel(x, y, color);
    }
  }

  return pixels;
}

export function createIcoBuffer(size) {
  const pixelData = createPixelBuffer(size);
  const andMaskRowSize = Math.ceil(size / 32) * 4;
  const andMaskSize = andMaskRowSize * size;
  const bitmapHeaderSize = 40;
  const imageDataSize = bitmapHeaderSize + pixelData.length + andMaskSize;
  const totalSize = 6 + 16 + imageDataSize;
  const file = Buffer.alloc(totalSize);

  file.writeUInt16LE(0, 0);
  file.writeUInt16LE(1, 2);
  file.writeUInt16LE(1, 4);

  file.writeUInt8(size >= 256 ? 0 : size, 6);
  file.writeUInt8(size >= 256 ? 0 : size, 7);
  file.writeUInt8(0, 8);
  file.writeUInt8(0, 9);
  file.writeUInt16LE(1, 10);
  file.writeUInt16LE(32, 12);
  file.writeUInt32LE(imageDataSize, 14);
  file.writeUInt32LE(22, 18);

  const imageOffset = 22;
  file.writeUInt32LE(bitmapHeaderSize, imageOffset);
  file.writeInt32LE(size, imageOffset + 4);
  file.writeInt32LE(size * 2, imageOffset + 8);
  file.writeUInt16LE(1, imageOffset + 12);
  file.writeUInt16LE(32, imageOffset + 14);
  file.writeUInt32LE(0, imageOffset + 16);
  file.writeUInt32LE(pixelData.length + andMaskSize, imageOffset + 20);
  file.writeInt32LE(2835, imageOffset + 24);
  file.writeInt32LE(2835, imageOffset + 28);
  file.writeUInt32LE(0, imageOffset + 32);
  file.writeUInt32LE(0, imageOffset + 36);

  const xorOffset = imageOffset + bitmapHeaderSize;
  const rowSize = size * 4;
  for (let row = 0; row < size; row += 1) {
    const sourceStart = (size - 1 - row) * rowSize;
    const targetStart = xorOffset + row * rowSize;
    pixelData.copy(file, targetStart, sourceStart, sourceStart + rowSize);
  }

  return file;
}

export function writeIcon(iconPath, options = {}) {
  const size = options.size ?? 256;
  mkdirSync(path.dirname(iconPath), { recursive: true });
  writeFileSync(iconPath, createIcoBuffer(size));
}

export function runIconGeneration(options = {}) {
  const iconPath = options.iconPath ?? defaultIconPath;
  writeIcon(iconPath, { size: options.size });
  const log = options.log ?? console.log;
  log(`Generated icon: ${iconPath}`);
}

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  runIconGeneration();
}
