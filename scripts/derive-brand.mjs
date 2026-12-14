#!/usr/bin/env node
/**
 * Derives Pluck Automobile brand assets from uploads/Logo.png.
 * - Full lockup (nav / footer)
 * - Horse emblem mark (compact / favicon / watermark)
 * - Favicons
 * Original source file is never modified.
 */
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const SRC = path.resolve("uploads/Logo.png");
const OUT = path.resolve("public/brand");
const APP_ICONS = path.resolve("src/app");

const alphaBBox = async () => {
  const { data, info } = await sharp(SRC)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width;
  let minx = W,
    maxx = 0,
    miny = info.height,
    maxy = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] > 20) {
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
      }
    }
  }
  return { left: minx, top: miny, width: maxx - minx + 1, height: maxy - miny + 1 };
};

await mkdir(OUT, { recursive: true });
await mkdir(APP_ICONS, { recursive: true });

const bbox = await alphaBBox();
console.log("source bbox:", bbox);

// 1. Full lockup
await sharp(SRC)
  .extract(bbox)
  .resize({ width: 960 })
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT, "pluck-logo.png"));

// Small variant for compact usage
await sharp(SRC)
  .extract(bbox)
  .resize({ width: 420 })
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT, "pluck-logo-sm.png"));

// 2. Horse emblem only: rows 40..602 of the source (above the PLUCK wordmark)
const markRegion = { left: 0, top: 40, width: 1536, height: 562 };
{
  const { data, info } = await sharp(SRC)
    .extract(markRegion)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width;
  let minx = W,
    maxx = 0,
    miny = info.height,
    maxy = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] > 20) {
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
      }
    }
  }
  markRegion.left = minx;
  markRegion.top = miny + markRegion.top;
  markRegion.width = maxx - minx + 1;
  markRegion.height = maxy - miny + 1;
}
const markTrimmed = await sharp(SRC)
  .extract(markRegion)
  .png()
  .toBuffer();

const markMeta = await sharp(markTrimmed).metadata();
console.log("mark:", markMeta.width, "x", markMeta.height);

await sharp(markTrimmed).png({ compressionLevel: 9 }).toFile(path.join(OUT, "pluck-mark.png"));

// Watermark derivative: mark only, full opacity file (opacity applied by CSS overlay)
await sharp(markTrimmed)
  .resize({ width: 360 })
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT, "watermark-mark.png"));

// 3. Favicons — square canvas, emblem centred
const squareify = async (size, file) => {
  const m = await sharp(markTrimmed).metadata();
  const pad = Math.round(Math.max(m.width, m.height) * 0.06);
  const side = Math.max(m.width, m.height) + pad * 2;
  const canvas = await sharp({
    create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: markTrimmed, gravity: "center" }])
    .png()
    .toBuffer();
  await sharp(canvas)
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(file);
};

await squareify(32, path.join(OUT, "favicon-32.png"));
await squareify(180, path.join(OUT, "apple-touch-icon.png"));
await squareify(512, path.join(OUT, "favicon-512.png"));
await squareify(180, path.join(APP_ICONS, "icon.png"));
await squareify(180, path.join(APP_ICONS, "apple-icon.png"));

console.log("Brand derivatives written to public/brand and src/app icons.");
