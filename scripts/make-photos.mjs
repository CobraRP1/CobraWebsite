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
const NAVY = '#003056';
const G_DARK = '#7f9408';
const G_LIGHT = '#dbe79c';
// Soft shadow for the floating cards.
const DEFS = `<defs><filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="14"/></filter></defs>`;
// A floating white card with a soft shadow; inner content in card coordinates.
const card = (x, y, w, h, inner) =>
  `<rect x="${x + 6}" y="${y + 18}" width="${w}" height="${h}" rx="20" fill="#001a30" opacity="0.45" filter="url(#sh)"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="${W}"/>` +
  `<g transform="translate(${x} ${y})">${inner}</g>`;
// Thin connector from a card to a point in the photo, ending in a ringed dot.
const pin = (x1, y1, x2, y2) =>
  line(`M${x1} ${y1} L${x2} ${y2}`, 3, W) +
  `<circle cx="${x2}" cy="${y2}" r="24" fill="none" stroke="${G}" stroke-width="3" opacity="0.85"/>` +
  `<circle cx="${x2}" cy="${y2}" r="10" fill="${G}" stroke="${W}" stroke-width="4"/>`;
// Isometric box: front, side and top faces (3D look).
const C30 = Math.cos(Math.PI / 6), S30 = Math.sin(Math.PI / 6);
const prism = (x, base, w, d, h, front, side, top) => {
  const dx = d * C30, dy = d * S30, t = base - h;
  return `<path d="M${x} ${t} h${w} v${h} h${-w} Z" fill="${front}"/>` +
    `<path d="M${x + w} ${t} l${dx} ${-dy} v${h} l${-dx} ${dy} Z" fill="${side}"/>` +
    `<path d="M${x} ${t} h${w} l${dx} ${-dy} h${-w} Z" fill="${top}"/>`;
};
// Isometric flat plate (rhombus with a thin edge).
const plate = (cx, cy, r, thick, top, edge) => {
  const dx = r * C30, dy = r * S30;
  return `<path d="M${cx - dx} ${cy} L${cx} ${cy + dy} L${cx + dx} ${cy} v${thick} L${cx} ${cy + dy + thick} L${cx - dx} ${cy + thick} Z" fill="${edge}"/>` +
    `<path d="M${cx} ${cy - dy} L${cx + dx} ${cy} L${cx} ${cy + dy} L${cx - dx} ${cy} Z" fill="${top}"/>`;
};

const OVERLAYS = {
  // A fine line chart across the price board: soft green area under the line,
  // small ringed points, a "live" point at the end.
  data: (() => {
    const pts = [[60, 640], [330, 560], [560, 600], [800, 430], [1040, 470], [1200, 250]];
    const d = 'M' + pts.map((p) => p.join(' ')).join(' L');
    return `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${G}" stop-opacity="0.45"/><stop offset="1" stop-color="${G}" stop-opacity="0"/></linearGradient></defs>` +
      `<path d="${d} L1200 760 L60 760 Z" fill="url(#area)"/>` +
      line(d, 6) +
      pts.slice(1, -1).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${W}" stroke="${G}" stroke-width="4"/>`).join('') +
      `<circle cx="1200" cy="250" r="26" fill="none" stroke="${G}" stroke-width="3" opacity="0.7"/>` +
      `<circle cx="1200" cy="250" r="11" fill="${G}" stroke="${W}" stroke-width="4"/>`;
  })(),
  // Research: a callout card with a scatter plot, a fitted line and its
  // confidence band (empirical research), pinned to a book on the shelf.
  research: DEFS + (() => {
    // Points scattered around the fitted line y = 196 - 0.4235 (x - 40).
    const noise = [18, -14, 6, -22, 12, -8, 20, -16, 4, -20, 14, -6, 10, -12];
    const pts = noise.map((n, i) => { const x = 56 + i * 23; return [x, 196 - 0.4235 * (x - 40) + n]; });
    return pin(500, 250, 860, 470) + card(80, 100, 420, 300,
      line('M36 40 V236 H390', 3, NAVY) +
      `<path d="M40 214 L380 70 L380 34 L40 178 Z" fill="${G}" opacity="0.25"/>` +
      line('M40 196 L380 52', 5) +
      pts.map(([x, y], i) => `<circle cx="${x}" cy="${y.toFixed(1)}" r="6.5" fill="${i % 4 === 3 ? G_DARK : NAVY}"/>`).join('') +
      [100, 180, 260, 340].map((x) => line(`M${x} 236 v8`, 3, NAVY)).join('') +
      [80, 140, 200].map((y) => line(`M28 ${y} h8`, 3, NAVY)).join(''));
  })(),
  // Policy: layers of rules (isometric plates) above a small block (a firm),
  // linked by a dashed arrow; pinned to the dome.
  policy: DEFS + pin(470, 470, 640, 190) + card(70, 400, 400, 330,
    plate(200, 90, 120, 10, G, G_DARK) +
    plate(200, 140, 120, 10, G_LIGHT, '#b6c46a') +
    plate(200, 190, 120, 10, W, '#c9d0d8') +
    `<path d="M${200 - 120 * C30} 190 L200 ${190 + 60} L${200 + 120 * C30} 190" fill="none" stroke="${NAVY}" stroke-width="2"/>` +
    `<path d="M${200 - 120 * C30} 190 L200 ${190 - 60} L${200 + 120 * C30} 190" fill="none" stroke="${NAVY}" stroke-width="2" opacity="0.3"/>` +
    line('M330 70 V250', 3, NAVY) +
    `<path d="M330 70 V250" stroke="${W}" stroke-width="3" stroke-dasharray="6 10"/>` +
    line('M318 238 L330 254 L342 238', 3, NAVY) +
    prism(306, 300, 40, 30, 36, NAVY, '#2c5680', '#4f79a3')),
  // Business: an isometric 3D bar chart on a card, pinned to the towers.
  business: DEFS + pin(840, 480, 600, 230) + card(810, 380, 400, 340,
    `<path d="M40 290 H300 l${90 * C30} ${-90 * S30}" fill="none" stroke="${NAVY}" stroke-width="2"/>` +
    [[60, 70], [125, 120], [190, 170], [255, 235]].map(([x, h]) =>
      prism(x, 290, 44, 34, h, G, G_DARK, G_LIGHT)).join('') +
    line('M82 205 L147 158 L212 110 L277 46', 3, NAVY) +
    [[82, 205], [147, 158], [212, 110], [277, 46]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="7" fill="${W}" stroke="${NAVY}" stroke-width="3"/>`).join('')),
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
