// Header photos for the Policy and Business pages (CC0, Wikimedia Commons;
// licence checked by this script). Output: public/assets/photos/hero-<key>-
// {1200,2400}.jpg and the sources in SOURCES-hero.txt.
// The request goes from this machine, never from a visitor's browser:
//   node scripts/make-hero-photos.mjs
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const OUT = 'public/assets/photos';
const UA = { 'User-Agent': 'site-build-script/1.0' };
const PHOTOS = [
  { key: 'policy', file: 'File:Reichstag 2015 02.jpg' },
  { key: 'business', file: 'File:Frankfurt Skyline at night (Unsplash).jpg' },
];

const lines = ['# Source and licence of each header photo (made by scripts/make-hero-photos.mjs)'];
for (const p of PHOTOS) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=2400&titles=${encodeURIComponent(p.file)}`;
  const page = Object.values((await (await fetch(u, { headers: UA })).json()).query.pages)[0];
  const ii = page.imageinfo[0];
  const licence = ii.extmetadata?.LicenseShortName?.value;
  if (licence !== 'CC0') throw new Error(`${p.file}: licence ${licence}, not CC0`);
  const src = Buffer.from(await (await fetch(ii.thumburl ?? ii.url, { headers: UA })).arrayBuffer());
  for (const w of [1200, 2400]) {
    await sharp(src).resize({ width: w }).jpeg({ quality: 74, mozjpeg: true }).toFile(`${OUT}/hero-${p.key}-${w}.jpg`);
  }
  lines.push(`hero-${p.key}-*.jpg\tCC0\t${ii.descriptionurl}`);
  await new Promise((r) => setTimeout(r, 4000));
}
await writeFile(`${OUT}/SOURCES-hero.txt`, lines.join('\n') + '\n');
console.log('[hero] done');
