// Downloads the homepage story photos from Wikimedia Commons and gives them the
// site's own two-colour look (MBS dark blue in the shadows, a light green-white
// in the highlights), so photos from different sources read as one set.
//
// Only CC0 files are used (no attribution required; source kept below anyway).
// The request goes from the machine that runs this script, never from a
// visitor's browser: the results are committed to public/assets/photos/.
//
// Own photos can go through the same filter: give 'local:<path>' as source.
//
// Run by hand when the list changes: node scripts/make-photos.mjs
// Only some pictures: node scripts/make-photos.mjs students data
// (SOURCES.txt keeps the lines of the others).
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const OUT = 'public/assets/photos';
const UA = { 'User-Agent': 'site-build-script/1.0' };

// name -> Commons file (licence checked: CC0 1.0).
const PHOTOS = {
  data: 'File:Stockmarket.jpg',
  research: 'File:Uppsala Library (Unsplash).jpg',
  // Research page header: the same picture in the darker tones (fades into the blue).
  'research-hero': 'File:Uppsala Library (Unsplash).jpg',
  policy: 'File:Reichstag (28764267615).jpg',
  business: 'File:Skyline Frankfurt am Main 2019.jpg',
  media: 'File:Person reading a newspaper (Unsplash).jpg',
  podcast: 'File:Elegant steel microphone (Unsplash).jpg',
  // Teaser pictures of news items without own photos (homepage spotlight).
  'news-ai-clinic': 'File:Light Work (Unsplash).jpg',
  'news-projects': 'File:Plan a lifetime adventure (Unsplash).jpg',
  // About, "Who we serve" – Students & Early-Career Researchers: own photo of
  // the COBRA Summer School (same picture as on /events/).
  students: 'local:public/assets/event-summer-school.jpg',
  // About, core activities: own photo of the COBRA soft launch.
  'about-activities': 'local:public/assets/softlaunch-05.jpg',
  // Research, seminars and conferences: own photo of the soft launch.
  'research-seminars': 'local:public/assets/softlaunch-06.jpg',
  // People page: group picture below the header (soft launch, no logos).
  'people-hero': 'local:public/assets/softlaunch-04.jpg',
  // Research, pre-doc placements: one picture per university (round, decorative).
  'place-chicago': 'File:Swift Hall at the University of Chicago.jpg',
  'place-cambridge': 'File:The Backs - Cambridge (7195564782).jpg',
  'place-unc': 'File:Lecture Hall on the Quad at UNC Chapel Hill, North Carolina (Howell Hall).jpg',
  'place-lbs': 'File:LBS Quad.JPG',
  'place-amsterdam': 'File:Reflecting glass architecture at the campus Roeterseiland; free photo Amsterdam, Fons Heijnsbroek 10-2021.jpg',
  // Research, publications: a picture for the topic of each paper (decorative).
  'paper-communism': 'File:Berlin Wall section April 2024.jpg',
  'paper-tax-shields': 'File:Calculator-385506 1280.jpg',
  'paper-anti-avoidance': 'File:Town hall Wasungen.jpg',
  // About hero: Mannheim Palace (home of the University and of Mannheim
  // Business School), behind the page title.
  'about-hero': 'File:Landappbw 744183 1818 Schloss Mannheim Mannheim.jpg',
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
// Short radial tick marks along an ellipse arc (a measuring scale).
const ticks = (cx, cy, rx, ry, from, to, step, len) => {
  let out = '';
  for (let a = from; a <= to + 1e-9; a += step) {
    const t = (a * Math.PI) / 180;
    const x = cx + rx * Math.cos(t), y = cy - ry * Math.sin(t);
    const nx = Math.cos(t) / rx, ny = -Math.sin(t) / ry, n = Math.hypot(nx, ny);
    const major = Math.round(a) % 30 === 0;
    const l = major ? len * 1.8 : len;
    out += line(`M${x.toFixed(1)} ${y.toFixed(1)} l${((nx / n) * l).toFixed(1)} ${((ny / n) * l).toFixed(1)}`, major ? 4 : 2.5, major ? G : W);
  }
  return out;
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
  // Research: the lens itself is drawn by LENSES below (a real enlargement
  // of the shelf); here only its thin rim and a slim handle.
  research: `<circle cx="820" cy="360" r="168" fill="none" stroke="${G}" stroke-width="6"/>` +
    `<circle cx="820" cy="360" r="160" fill="none" stroke="${W}" stroke-width="2" opacity="0.9"/>` +
    line('M716 290 A 124 124 0 0 1 790 240', 4, W) +
    line('M940 480 L962 502', 18) +
    line('M966 506 L1070 610', 16, NAVY) +
    line('M972 506 L1072 606', 2.5, W),
  // Policy: a measuring arc around the dome, with a scale of ticks and a
  // marked top point.
  policy: line('M222 400 A 383 316 0 0 1 988 400', 4) +
    ticks(605, 400, 383, 316, 0, 180, 10, 12) +
    `<path d="M200 400 A 405 338 0 0 1 1010 400" fill="none" stroke="${W}" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/>` +
    `<circle cx="605" cy="84" r="22" fill="none" stroke="${G}" stroke-width="3" opacity="0.85"/>` +
    `<circle cx="605" cy="84" r="9" fill="${G}" stroke="${W}" stroke-width="3.5"/>`,
  // Business: the skyline read as a chart: a fine line over the roofs of the
  // towers, ringed points on the tops, the highest roof marked.
  business: (() => {
    const tops = [[30, 512], [155, 505], [265, 358], [365, 388], [458, 400], [527, 335], [604, 212],
      [672, 253], [716, 300], [836, 293], [880, 333], [940, 407], [990, 402], [1050, 470], [1115, 520], [1240, 497]];
    const d = 'M' + tops.map((p) => p.join(' ')).join(' L');
    return line(d, 4) +
      tops.filter((_, i) => i !== 6).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${W}" stroke="${G}" stroke-width="3.5"/>`).join('') +
      `<circle cx="604" cy="212" r="24" fill="none" stroke="${G}" stroke-width="3" opacity="0.85"/>` +
      `<circle cx="604" cy="212" r="10" fill="${G}" stroke="${W}" stroke-width="4"/>`;
  })(),
  // About hero: the palace roofline traced as a fine line with ringed corner
  // points, and a dashed measuring staff with a scale beside the right wing.
  'about-hero': (() => {
    const pts = [[115, 297], [440, 297], [490, 340], [497, 262], [745, 262], [752, 340], [790, 302], [1130, 302], [1185, 340]];
    const d = 'M' + pts.map((p) => p.join(' ')).join(' L');
    const ring = ([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${W}" stroke="${G}" stroke-width="3"/>`;
    let scale = '';
    for (let y = 556; y >= 302; y -= 25.4) scale += line(`M1046 ${y.toFixed(1)} h${(556 - y) % 127 < 1 ? 22 : 12}`, 2.5, W);
    return line(d, 3) +
      [0, 1, 3, 4, 6, 7].map((k) => ring(pts[k])).join('') +
      `<path d="M1046 556 V302" fill="none" stroke="${W}" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>` +
      scale +
      `<circle cx="1046" cy="302" r="16" fill="none" stroke="${G}" stroke-width="3" opacity="0.85"/>` +
      `<circle cx="1046" cy="302" r="7" fill="${G}" stroke="${W}" stroke-width="3"/>`;
  })(),
  // A speech bubble.
  media: line('M110 90 H470 a40 40 0 0 1 40 40 V280 a40 40 0 0 1 -40 40 H230 L160 390 L170 320 H110 a40 40 0 0 1 -40 -40 V130 a40 40 0 0 1 40 -40 Z', 14) +
    line('M140 170 H440', 12, W) + line('M140 240 H360', 12, W),
  // Sound waves next to the microphone.
  podcast: [110, 190, 270].map((r, i) =>
    line(`M${720 + r * Math.cos(-0.7)} ${400 + r * Math.sin(-0.7)} A ${r} ${r} 0 0 1 ${720 + r * Math.cos(0.7)} ${400 + r * Math.sin(0.7)}`, 16 - i * 3, i === 2 ? W : G)).join(''),
};

// Real magnifying lenses: [centre x, centre y, radius, zoom] in 1280 × 800.
OVERLAYS['research-hero'] = OVERLAYS.research;

const LENSES = {
  research: [820, 360, 160, 1.8],
  'research-hero': [820, 360, 160, 1.8],
};

// Final crop of the 1280 × 800 picture, where only a part is wanted
// [left, top, width, height]. students: square without the roll-up banners
// (they carry the MBS logo, which does not appear on this site).
const CROPS = {
  students: [560, 200, 600, 600],
  // The Backs: college front, tree and river with punts (left part).
  'place-cambridge': [40, 0, 800, 800],
  // Seminars: without the bright wall at the top edge (16:10 kept).
  'research-seminars': [64, 72, 1152, 720],
};

// Duotone ends: shadows -> dark blue, highlights -> light green-white.
const DARK = [0x00, 0x30, 0x56];
const LIGHT = [0xf2, 0xf5, 0xe1];
const SOFT_BLUE = [[0x1c, 0x26, 0x33], [0xf1, 0xf4, 0xf9]];
// Marker in TONES: keep the original colours (only resized and cropped).
const NATURAL = 'natural';
// Darker ends for pictures with white text on top: the lightest tone
// (#7e96ac) still has 3:1 contrast to white (large text, WCAG 1.4.3).
const TONES = {
  'about-hero': [DARK, [0x7e, 0x96, 0xac]],
  'research-hero': [DARK, [0x7e, 0x96, 0xac]],
  // Research page: the seminars picture in a soft, nearly neutral tone with
  // a light blue cast.
  'research-seminars': SOFT_BLUE,
  'people-hero': SOFT_BLUE,
  // Paper pictures: original colours, no tone (see NATURAL below).
  'paper-communism': NATURAL,
  'paper-tax-shields': NATURAL,
  'paper-anti-avoidance': NATURAL,
};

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
const only = process.argv.slice(2);
const credits = [];
for (const [name, title] of Object.entries(PHOTOS)) {
  if (only.length > 0 && !only.includes(name)) continue;
  let meta, src;
  if (title.startsWith('local:')) {
    src = await readFile(title.slice(6));
    meta = { license: 'own photo (COBRA)', page: title.slice(6) };
  } else {
    await new Promise((r) => setTimeout(r, 2000)); // be polite to the API
    meta = await info(title);
    if (meta.license !== 'CC0') throw new Error(`${title}: licence is ${meta.license}, expected CC0`);
    src = Buffer.from(await (await fetch(meta.url, { headers: UA })).arrayBuffer());
  }
  // Grey, slight contrast lift, then map grey 0..255 onto DARK..LIGHT
  // (or keep the original colours for NATURAL).
  const natural = TONES[name] === NATURAL;
  const base = sharp(src).resize(1280, 800, { fit: 'cover', position: 'attention' });
  const { data, info: i } = natural
    ? await base.removeAlpha().raw().toBuffer({ resolveWithObject: true })
    : await base.grayscale().linear(1.15, -15).raw().toBuffer({ resolveWithObject: true });
  let rgb = data;
  if (!natural) {
    const [lo, hi] = TONES[name] ?? [DARK, LIGHT];
    rgb = Buffer.alloc(i.width * i.height * 3);
    for (let p = 0; p < i.width * i.height; p++) {
      const t = data[p] / 255;
      for (let c = 0; c < 3; c++) rgb[p * 3 + c] = Math.round(lo[c] + (hi[c] - lo[c]) * t);
    }
  }
  const layers = [];
  const lens = LENSES[name];
  if (lens) {
    const [cx, cy, r, zoom] = lens;
    const side = Math.round((2 * r) / zoom);
    const zoomed = await sharp(rgb, { raw: { width: i.width, height: i.height, channels: 3 } })
      .extract({ left: Math.round(cx - side / 2), top: Math.round(cy - side / 2), width: side, height: side })
      .resize(2 * r, 2 * r)
      .modulate({ brightness: 1.06 })
      .composite([{ input: Buffer.from(`<svg width="${2 * r}" height="${2 * r}"><circle cx="${r}" cy="${r}" r="${r}"/></svg>`), blend: 'dest-in' }])
      .png()
      .toBuffer();
    // Soft shadow under the glass, then the enlarged view.
    layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800"><defs><filter id="b"><feGaussianBlur stdDeviation="12"/></filter></defs><circle cx="${cx + 8}" cy="${cy + 14}" r="${r + 6}" fill="#001a30" opacity="0.55" filter="url(#b)"/></svg>`) });
    layers.push({ input: zoomed, left: cx - r, top: cy - r });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${i.width}" height="${i.height}" viewBox="0 0 1280 800">${OVERLAYS[name] ?? ''}</svg>`;
  let out = await sharp(rgb, { raw: { width: i.width, height: i.height, channels: 3 } })
    .composite([...layers, { input: Buffer.from(svg) }])
    .png()
    .toBuffer();
  if (CROPS[name]) {
    const [left, top, width, height] = CROPS[name];
    out = await sharp(out).extract({ left, top, width, height }).toBuffer();
  }
  await sharp(out).jpeg({ quality: 78, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
  credits.push(`${name}.jpg\t${meta.license}\t${meta.page}`);
  console.log(`[photos] ${name}.jpg <- ${title}`);
}
// Keep the lines of pictures that were not made in this run, in list order.
if (only.length > 0) {
  const old = (await readFile(`${OUT}/SOURCES.txt`, 'utf8').catch(() => '')).split('\n');
  credits.unshift(...old.filter((l) => l && !l.startsWith('#') && !only.includes(l.split('.jpg')[0])));
  const order = Object.keys(PHOTOS);
  credits.sort((a, b) => order.indexOf(a.split('.jpg')[0]) - order.indexOf(b.split('.jpg')[0]));
}
await writeFile(`${OUT}/SOURCES.txt`, `# Source and licence of each photo (made by scripts/make-photos.mjs)\n${credits.join('\n')}\n`);
