// Small square logo tiles for the CV on the profile pages
// (public/assets/institutions/<key>.png, 192 × 192, white background).
// Sources: Wikimedia Commons, each marked public domain (text logos), checked
// 2026-12-08; files are downloaded by hand into a folder given as argument
// (the request goes from this machine, never from a visitor's browser).
// For wide word marks only the emblem is cut out (crop = share of width/height).
//   node scripts/make-institution-logos.mjs <folder with the downloaded files>
// TODO(Cobra): trademark use of institution logos (TEAM_FRAGEN 48).
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const IN = process.argv[2];
const OUT = 'public/assets/institutions';
const SIZE = 192;
const PAD = 22;

const LOGOS = [
  { key: 'uni-mannheim', file: 'University_of_Mannheim.svg', src: 'https://commons.wikimedia.org/wiki/File:University_of_Mannheim.svg', crop: { x: 0, y: 0, w: 0.232, h: 1 } },
  // COBRA: our own logo (word mark only).
  { key: 'cobra', path: 'public/assets/cobra-logo.png', src: 'own logo (public/assets/cobra-logo.png)', crop: { x: 0, y: 0, w: 1, h: 0.56 } },
  { key: 'lbs', file: 'London_Business_School_logo.svg', src: 'https://commons.wikimedia.org/wiki/File:London_Business_School_logo.svg', pad: 0 },
  { key: 'stanford-gsb', file: 'Stanford_GSB_Logo.png', src: 'https://commons.wikimedia.org/wiki/File:Stanford_GSB_Logo.png' },
  { key: 'zew', file: 'Logo_ZEW.jpg', src: 'https://commons.wikimedia.org/wiki/File:Logo_ZEW.jpg', crop: { x: 0, y: 0, w: 1, h: 0.62 } },
  { key: 'unc', file: 'University_of_North_Carolina_at_Chapel_Hill_logo_2025.svg', src: 'https://commons.wikimedia.org/wiki/File:University_of_North_Carolina_at_Chapel_Hill_logo,_2025.svg', crop: { x: 0, y: 0, w: 0.32, h: 1 } },
];

await mkdir(OUT, { recursive: true });
const lines = ['# Source and licence of each logo (made by scripts/make-institution-logos.mjs)'];
for (const l of LOGOS) {
  const raster = await sharp(l.path ?? `${IN}/${l.file}`, { density: 600 }).flatten({ background: '#ffffff' }).png().toBuffer();
  const { width, height } = await sharp(raster).metadata();
  // (sharp would trim before it cuts within one pipeline: two steps.)
  let img = sharp(raster);
  if (l.crop) {
    img = img.extract({ left: Math.round(l.crop.x * width), top: Math.round(l.crop.y * height), width: Math.round(l.crop.w * width), height: Math.round(l.crop.h * height) });
  }
  img = sharp(await img.png().toBuffer());
  const pad = l.pad ?? PAD;
  const inner = await img.trim({ background: '#ffffff', threshold: 20 }).resize(SIZE - 2 * pad, SIZE - 2 * pad, { fit: 'contain', background: '#ffffff' }).png().toBuffer();
  await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#ffffff' } })
    .composite([{ input: inner, left: pad, top: pad }])
    .png({ compressionLevel: 9, palette: true })
    .toFile(`${OUT}/${l.key}.png`);
  lines.push(`${l.key}.png\t${l.path ? 'COBRA (own logo)' : 'Public domain (Wikimedia Commons)'}\t${l.src}`);
}
await writeFile(`${OUT}/SOURCES.txt`, lines.join('\n') + '\n');
console.log(`[logos] ${LOGOS.length} tiles in ${OUT}`);
