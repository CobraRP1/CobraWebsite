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
// fine MBS-green strokes with white accents, in a 1280 × 800 canvas. No text.
const G = '#afca0b';
const W = '#ffffff';
const line = (d, w = 14, c = G) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r = 14) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}" stroke="${G}" stroke-width="8"/>`;
const OVERLAYS = {
  // A fine line chart across the price board: soft green area under the line,
  // small ringed points, a "live" point at the end.
  data: (() => {
    const pts = [[60, 640], [330, 560], [560, 600], [800, 430], [1040, 470], [1200, 250]];
    const d = 'M' + pts.map((p) => p.join(' ')).join(' L');
    return `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${G}" stop-opacity="0.45"/><stop offset="1" stop-color="${G}" stop-opacity="0"/></linearGradient></defs>` +
      `<path d="${d} L1200 760 L60 760 Z" fill="url(#area)"/>` +
      line('M60 760 H1220', 2, W) +
      line(d, 6) +
      pts.slice(1, -1).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${W}" stroke="${G}" stroke-width="4"/>`).join('') +
      `<circle cx="1200" cy="250" r="26" fill="none" stroke="${G}" stroke-width="3" opacity="0.7"/>` +
      `<circle cx="1200" cy="250" r="11" fill="${G}" stroke="${W}" stroke-width="4"/>`;
  })(),
  // A slim magnifying glass: thin ring with an inner rim and glint, green
  // collar, dark handle with a light edge.
  research: `<circle cx="760" cy="370" r="150" fill="${W}" fill-opacity="0.12" stroke="${G}" stroke-width="8"/>` +
    `<circle cx="760" cy="370" r="136" fill="none" stroke="${W}" stroke-width="2" opacity="0.8"/>` +
    line('M668 318 A 106 106 0 0 1 742 266', 5, W) +
    line('M870 480 L900 510', 26) +
    line('M904 514 L1030 640', 22, '#003056') +
    line('M912 514 L1032 634', 3, W),
  // A fine double arch around the dome with small points along it.
  policy: line('M200 470 A 440 420 0 0 1 1080 470', 5) +
    `<path d="M160 470 A 480 460 0 0 1 1120 470" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 14"/>` +
    [[-0.75], [-0.4], [0.4], [0.75]].map(([t]) => {
      const x = 640 + 440 * Math.sin(t), y = 470 - 420 * Math.cos(t);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${W}" stroke="${G}" stroke-width="3"/>`;
    }).join('') +
    `<circle cx="640" cy="50" r="10" fill="${G}" stroke="${W}" stroke-width="4"/>`,
  // Slender rising bars with light caps and a thin trend line.
  business: [80, 130, 190, 250, 330].map((h, i) => {
      const x = 900 + i * 64;
      return `<rect x="${x}" y="${740 - h}" width="36" height="${h}" rx="3" fill="${G}" fill-opacity="0.9"/>` +
        line(`M${x + 4} ${740 - h} H${x + 32}`, 4, W);
    }).join('') +
    line('M880 740 H1220', 2, W) +
    line('M870 630 L1176 370', 4, W) +
    line('M1140 368 L1180 366 L1176 406', 4, W),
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
