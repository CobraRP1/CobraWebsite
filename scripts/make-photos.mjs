// Downloads the homepage story photos from Wikimedia Commons and gives them the
// site's own two-colour look (MBS dark blue in the shadows, a light green-white
// in the highlights), so photos from different sources read as one set.
//
// Only CC0 files are used (no attribution required; source kept below anyway).
// The request goes from the machine that runs this script, never from a
// visitor's browser: the results are committed to public/assets/photos/.
//
// Run by hand when the list changes: node scripts/make-photos.mjs
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = 'public/assets/photos';
const UA = { 'User-Agent': 'site-build-script/1.0' };

// name -> Commons file (licence checked: CC0 1.0).
const PHOTOS = {
  data: 'File:Stockmarket.jpg',
  research: 'File:Uppsala Library (Unsplash).jpg',
  policy: 'File:Reichstag (28764267615).jpg',
  business: 'File:Skyline Frankfurt am Main 2019.jpg',
  media: 'File:Person reading a newspaper (Unsplash).jpg',
  podcast: 'File:Elegant steel microphone (Unsplash).jpg',
};

// Drawn layer on top of each photo (photo + drawing = the site's own look):
// thick MBS-green strokes with white accents, in a 1280 × 800 canvas. No text.
const G = '#afca0b';
const W = '#ffffff';
const line = (d, w = 14, c = G) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}" stroke="${G}" stroke-width="8"/>`;
const OVERLAYS = {
  // A rising line chart across the price board.
  data: line('M60 660 L330 560 L560 610 L800 420 L1040 470 L1220 230') +
    [[330, 560], [560, 610], [800, 420], [1040, 470]].map(([x, y]) => dot(x, y)).join('') +
    line('M1150 230 L1220 230 L1220 300'),
  // A magnifying glass over the shelves.
  research: `<circle cx="760" cy="370" r="150" fill="rgba(255,255,255,0.12)" stroke="${G}" stroke-width="18"/>` +
    line('M868 478 L1010 620', 34) + line('M690 310 A 90 90 0 0 1 790 270', 8, W),
  // An arch drawn around the dome.
  policy: line('M200 470 A 440 420 0 0 1 1080 470', 14) + line('M150 470 A 490 470 0 0 1 1130 470', 6, W) + dot(640, 52, 16),
  // Rising bars with an arrow.
  business: [[960, 120], [1050, 210], [1140, 310]]
      .map(([x, h]) => `<rect x="${x}" y="${740 - h}" width="64" height="${h}" rx="6" fill="${G}"/>`).join('') +
    line('M880 640 L1220 330', 12, W) + line('M1150 330 L1220 330 L1220 400', 12, W),
  // A speech bubble.
  media: line('M110 90 H470 a40 40 0 0 1 40 40 V280 a40 40 0 0 1 -40 40 H230 L160 390 L170 320 H110 a40 40 0 0 1 -40 -40 V130 a40 40 0 0 1 40 -40 Z', 14) +
    line('M140 170 H440', 12, W) + line('M140 240 H360', 12, W),
  // Sound waves next to the microphone.
  podcast: [110, 190, 270].map((r, i) =>
    line(`M${720 + r * Math.cos(-0.7)} ${400 + r * Math.sin(-0.7)} A ${r} ${r} 0 0 1 ${720 + r * Math.cos(0.7)} ${400 + r * Math.sin(0.7)}`, 16 - i * 3, i === 2 ? W : G)).join(''),
};

// Duotone ends: shadows -> dark blue, highlights -> light green-white.
const DARK = [0x00, 0x30, 0x56];
const LIGHT = [0xf2, 0xf5, 0xe1];

async function info(title) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({
    action: 'query', format: 'json', titles: title, prop: 'imageinfo',
    iiprop: 'url|extmetadata', iiurlwidth: '1600',
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const page = Object.values((await (await fetch(u, { headers: UA })).json()).query.pages)[0];
  const ii = page.imageinfo[0];
  return { url: ii.thumburl, page: ii.descriptionurl, license: ii.extmetadata?.LicenseShortName?.value };
}

await mkdir(OUT, { recursive: true });
const credits = [];
for (const [name, title] of Object.entries(PHOTOS)) {
  await new Promise((r) => setTimeout(r, 2000)); // be polite to the API
  const meta = await info(title);
  if (meta.license !== 'CC0') throw new Error(`${title}: licence is ${meta.license}, expected CC0`);
  const src = Buffer.from(await (await fetch(meta.url, { headers: UA })).arrayBuffer());
  // Grey, slight contrast lift, then map grey 0..255 onto DARK..LIGHT.
  const { data, info: i } = await sharp(src)
    .resize(1280, 800, { fit: 'cover', position: 'attention' })
    .grayscale()
    .linear(1.15, -15)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgb = Buffer.alloc(i.width * i.height * 3);
  for (let p = 0; p < i.width * i.height; p++) {
    const t = data[p] / 255;
    for (let c = 0; c < 3; c++) rgb[p * 3 + c] = Math.round(DARK[c] + (LIGHT[c] - DARK[c]) * t);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${i.width}" height="${i.height}" viewBox="0 0 1280 800">${OVERLAYS[name] ?? ''}</svg>`;
  await sharp(rgb, { raw: { width: i.width, height: i.height, channels: 3 } })
    .composite([{ input: Buffer.from(svg) }])
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(`${OUT}/${name}.jpg`);
  credits.push(`${name}.jpg\t${meta.license}\t${meta.page}`);
  console.log(`[photos] ${name}.jpg <- ${title}`);
}
await writeFile(`${OUT}/SOURCES.txt`, `# Source and licence of each photo (made by scripts/make-photos.mjs)\n${credits.join('\n')}\n`);
