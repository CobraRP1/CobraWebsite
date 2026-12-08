// Header photos for the Policy and Business pages and the policy area pages
// (CC0, Wikimedia Commons; licence checked by this script). Output:
// public/assets/photos/<name>-{800,1200,2400}.jpg (800 only for areas: their
// cards on the Policy page) and the sources in SOURCES-hero.txt.
// Area photos get a drawn layer (fine MBS-green strokes with white accents,
// as in scripts/make-photos.mjs), so they read as the site's own pictures.
// The request goes from this machine, never from a visitor's browser:
//   node scripts/make-hero-photos.mjs              (all)
//   node scripts/make-hero-photos.mjs area-esg     (only these)
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';

const OUT = 'public/assets/photos';
// Downloaded originals are kept here between runs (not part of the site).
const CACHE = `${tmpdir()}/cobra-hero-cache`;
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

// ---- Drawn layers, in a 1200 × 800 canvas (the 3:2 photo). No text. ----
const G = '#afca0b';
const W = '#ffffff';
const NAVY = '#003056';
const line = (d, w, c = G, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const ring = (x, y, r = 8, sw = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}" stroke="${G}" stroke-width="${sw}"/>`;
// A marked point: soft outer ring and a filled centre.
const mark = (x, y, r = 22) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${G}" stroke-width="3" opacity="0.85"/>` +
  `<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${G}" stroke="${W}" stroke-width="4"/>`;
const f = (n) => n.toFixed(1);

const OVERLAYS = {
  // Taxation & Transparency: a measuring staff along the edge of the glass
  // facade (a rate scale), a dashed guide beside it, the top point marked.
  'area-taxation': (() => {
    const [x0, y0, x1, y1] = [178, 640, 584, 262];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
    const [nx, ny] = [uy, -ux].map((v) => -v); // normal towards the sky
    let ticks = '';
    for (let k = 0; k <= 16; k++) {
      const x = x0 + ux * (len * k) / 16, y = y0 + uy * (len * k) / 16;
      const l = k % 4 === 0 ? 30 : 16;
      ticks += line(`M${f(x)} ${f(y)} l${f(nx * l)} ${f(ny * l)}`, k % 4 === 0 ? 4 : 2.5, k % 4 === 0 ? G : W);
    }
    return line(`M${x0} ${y0} L${x1} ${y1}`, 4) + ticks +
      line(`M${f(x0 + nx * 58)} ${f(y0 + ny * 58)} L${f(x1 + nx * 58)} ${f(y1 + ny * 58)}`, 2, W, 'stroke-dasharray="2 10"') +
      ring(x0, y0) + mark(x1, y1);
  })(),
  // ESG: a turning arrow around the rotor of the big turbine, with a dotted
  // ring outside it.
  'area-esg': (() => {
    const [cx, cy, r] = [642, 156, 132];
    const pt = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
    const [sx, sy] = pt(200), [ex, ey] = pt(-60);
    // Arrowhead at the end, along the clockwise tangent.
    const t = (-60 * Math.PI) / 180;
    const [tx, ty] = [Math.sin(t), Math.cos(t)]; // clockwise direction on screen
    const [px, py] = [-ty, tx];
    const head = `M${f(ex - tx * 26 + px * 16)} ${f(ey - ty * 26 + py * 16)} L${f(ex)} ${f(ey)} L${f(ex - tx * 26 - px * 16)} ${f(ey - ty * 26 - py * 16)}`;
    return line(`M${f(sx)} ${f(sy)} A ${r} ${r} 0 1 1 ${f(ex)} ${f(ey)}`, 5) + line(head, 5) +
      `<circle cx="${cx}" cy="${cy}" r="${r + 20}" fill="none" stroke="${W}" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/>` +
      ring(f(sx), f(sy));
  })(),
  // Financial markets: a candlestick chart in the sky above the stock
  // exchange, rising along the roofline.
  'area-markets': (() => {
    // Candles follow the roofline (y ≈ 340 - 0.6·(x - 200)) and stay in the sky.
    let out = '';
    for (let i = 0; i < 8; i++) {
      const x = 176 + 54 * i;
      const base = 340 - 0.6 * (x - 200) - 45;
      const up = i % 3 !== 1;
      const [open, close] = up ? [base + 10, base - 48] : [base - 40, base - 8];
      const top = Math.min(open, close), h = Math.abs(open - close);
      out += line(`M${x} ${f(top - 20)} V${f(top + h + 18)}`, 3, W);
      out += `<rect x="${x - 15}" y="${f(top)}" width="30" height="${f(h)}" rx="4" fill="${up ? G : 'none'}" stroke="${up ? G : W}" stroke-width="4"/>`;
    }
    return out;
  })(),
  // Multinational firms: a dashed route over the container yard from one
  // stack to the other, with a waypoint at the top and an arrow at the end.
  'area-multinational': (() => {
    const d = 'M118 168 Q 590 -70 1052 126';
    // Tangent at the end of the quadratic: end - control.
    const [tx, ty] = [1052 - 590, 126 + 70].map((v, _, a) => v / Math.hypot(a[0], a[1]));
    const [px, py] = [-ty, tx];
    const head = `M${f(1052 - tx * 26 + px * 15)} ${f(126 - ty * 26 + py * 15)} L1052 126 L${f(1052 - tx * 26 - px * 15)} ${f(126 - ty * 26 - py * 15)}`;
    return line(d, 5, G, 'stroke-dasharray="18 14"') + line('M118 196 Q 590 -42 1052 154', 2, W, 'stroke-dasharray="2 10"') +
      line(head, 5) + ring(118, 168, 10) + mark(588, 49, 20);
  })(),
  // Corporate governance: a small organisation chart on the white wall.
  'area-governance': (() => {
    const top = [250, 52], kids = [[110, 142], [250, 142], [390, 142]];
    const lines = line(`M250 52 V98 M110 98 H390 M110 98 V142 M250 98 V142 M390 98 V142`, 5, NAVY);
    const node = ([x, y], r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}" stroke="${G}" stroke-width="5"/>`;
    return lines + kids.map((k) => node(k, 17)).join('') + mark(top[0], top[1], 30);
  })(),
};

await mkdir(CACHE, { recursive: true });
const only = process.argv.slice(2);
const old = (await readFile(`${OUT}/SOURCES-hero.txt`, 'utf8').catch(() => '')).split('\n');
const lines = ['# Source and licence of each header photo (made by scripts/make-hero-photos.mjs)'];
for (const p of PHOTOS) {
  if (only.length > 0 && !only.includes(p.name)) {
    lines.push(...old.filter((l) => l.startsWith(`${p.name}-*`)));
    continue;
  }
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=2400&titles=${encodeURIComponent(p.file)}`;
  const page = Object.values((await (await fetch(u, { headers: UA })).json()).query.pages)[0];
  const ii = page.imageinfo[0];
  const licence = ii.extmetadata?.LicenseShortName?.value;
  if (licence !== 'CC0') throw new Error(`${p.file}: licence ${licence}, not CC0`);
  const cached = `${CACHE}/${p.name}.img`;
  let src = await readFile(cached).catch(() => null);
  if (!src) {
    src = Buffer.from(await (await fetch(ii.thumburl ?? ii.url, { headers: UA })).arrayBuffer());
    await writeFile(cached, src);
  }
  for (const w of p.small ? [800, 1200, 2400] : [1200, 2400]) {
    let img;
    if (p.small) {
      // Area photos: EXIF orientation applied, cropped to 3:2 like the
      // headers, then the drawn layer on top.
      const h = Math.round((w * 2) / 3);
      const base = await sharp(src).rotate().resize({ width: w, height: h, fit: 'cover' }).toBuffer();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1200 800">${OVERLAYS[p.name] ?? ''}</svg>`;
      img = sharp(base).composite([{ input: Buffer.from(svg) }]);
    } else {
      img = sharp(src).resize({ width: w });
    }
    await img.jpeg({ quality: 74, mozjpeg: true }).toFile(`${OUT}/${p.name}-${w}.jpg`);
  }
  lines.push(`${p.name}-*.jpg\tCC0\t${ii.descriptionurl}`);
  await new Promise((r) => setTimeout(r, 8000));
}
await writeFile(`${OUT}/SOURCES-hero.txt`, lines.join('\n') + '\n');
console.log('[hero] done');
