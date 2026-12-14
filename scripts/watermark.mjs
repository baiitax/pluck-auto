#!/usr/bin/env node
/**
 * Watermark + derivative pipeline for product photography.
 *
 * Usage:
 *   node scripts/watermark.mjs <input-dir> [output-dir]
 *
 * For every image in <input-dir> this produces, in public/products/derived/:
 *   - a watermarked WebP derivative (bottom-right Pluck watermark, low opacity)
 *   - originals are never modified (they stay in place for reprocessing)
 *
 * Watermark rules enforced here:
 *   - bottom-right placement at ~16% of image width, 3-4% padding
 *   - never covers the centre of the image
 *   - original aspect ratio preserved
 *
 * Only run this on images you own or are licensed to use. The Phase 01 seed
 * catalogue intentionally ships placeholders instead, because supplier photo
 * permissions have not been granted yet.
 */
import sharp from "sharp";
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";

const inputDir = process.argv[2];
const outputDir = process.argv[3] ?? "public/products/derived";

if (!inputDir) {
  console.error("Usage: node scripts/watermark.mjs <input-dir> [output-dir]");
  process.exit(1);
}

const MARK = path.resolve("public/brand/watermark-mark.png");
const SUPPORTED = /\.(jpe?g|png|webp|avif)$/i;

await mkdir(outputDir, { recursive: true });
const markBuffer = await sharp(MARK).png().toBuffer();

const files = (await readdir(inputDir)).filter((f) => SUPPORTED.test(f));
let count = 0;

for (const file of files) {
  const src = path.join(inputDir, file);
  if ((await stat(src)).isDirectory()) continue;

  // Normalise orientation and cap width at 1600px (no enlargement).
  const base = await sharp(src)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .png()
    .toBuffer();
  const { width: bw, height: bh } = await sharp(base).metadata();

  const markW = Math.max(80, Math.round(bw * 0.16));
  const scaledMark = await sharp(markBuffer).resize({ width: markW }).png().toBuffer();
  const { width: mw, height: mh } = await sharp(scaledMark).metadata();

  const left = Math.max(0, bw - mw - Math.round(bw * 0.03));
  const top = Math.max(0, bh - mh - Math.round(bh * 0.04));

  const out = path.join(outputDir, `${file.replace(SUPPORTED, "")}.webp`);
  await sharp(base)
    .composite([{ input: scaledMark, left, top, blend: "over" }])
    .webp({ quality: 82, effort: 4 })
    .toFile(out);

  count++;
  console.log(`✓ ${file} → ${out} (original preserved)`);
}

console.log(`\n${count} watermarked derivative(s) written to ${outputDir}`);
console.log("Originals were not modified.");
