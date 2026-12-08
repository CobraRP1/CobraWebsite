// Header photos for the Policy and Business pages and the policy area pages
// (CC0, Wikimedia Commons; licence checked by this script). Output:
// public/assets/photos/<name>-{800,1200,2400}.jpg (800 only for areas: their
// cards on the Policy page) and the sources in SOURCES-hero.txt.
// The request goes from this machine, never from a visitor's browser:
//   node scripts/make-hero-photos.mjs
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const OUT = 'public/assets/photos';
const UA = { 'User-Agent': 'site-build-script/1.0' };
const PHOTOS = [
  { name: 'hero-policy', file: 'File:Reichstag 2015 02.jpg' },
  { name: 'hero-business', file: 'File:Frankfurt Skyline at night (Unsplash).jpg' },
  // Policy areas (policy.yaml, areas -> photo)
  { name: 'area-taxation', file: 'File:Glass building corner (Unsplash).jpg', small: true },
  { name: 'area-esg', file: 'File:Wind turbines at Heidehof 2022-01-21 30.jpg', small: true },
  { name: 'area-markets', file: 'File:Frankfurt Börse IHK.jpg', small: true },
  { name: 'area-multinational', file: 'File:Aahus port container terminal.JPG', small: true },
  { name: 'area-governance', file: 'File:Elegant boardroom (Unsplash).jpg', small: true },
];

const lines = ['# Source and licence of each header photo (made by scripts/make-hero-photos.mjs)'];
for (const p of PHOTOS) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=2400&titles=${encodeURIComponent(p.file)}`;
  const page = Object.values((await (await fetch(u, { headers: UA })).json()).query.pages)[0];
  const ii = page.imageinfo[0];
  const licence = ii.extmetadata?.LicenseShortName?.value;
  if (licence !== 'CC0') throw new Error(`${p.file}: licence ${licence}, not CC0`);
  const src = Buffer.from(await (await fetch(ii.thumburl ?? ii.url, { headers: UA })).arrayBuffer());
  for (const w of p.small ? [800, 1200, 2400] : [1200, 2400]) {
    // Area photos: EXIF orientation applied, cropped to 3:2 like the headers.
    const img = p.small ? sharp(src).rotate().resize({ width: w, height: Math.round((w * 2) / 3), fit: 'cover' }) : sharp(src).resize({ width: w });
    await img.jpeg({ quality: 74, mozjpeg: true }).toFile(`${OUT}/${p.name}-${w}.jpg`);
  }
  lines.push(`${p.name}-*.jpg\tCC0\t${ii.descriptionurl}`);
  await new Promise((r) => setTimeout(r, 8000));
}
await writeFile(`${OUT}/SOURCES-hero.txt`, lines.join('\n') + '\n');
console.log('[hero] done');
