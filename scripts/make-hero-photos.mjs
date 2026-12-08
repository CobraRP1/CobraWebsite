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

// Real magnifying lenses: [centre x, centre y, radius, zoom] in 1200 × 800.
const LENSES = {
  'area-taxation': [452, 452, 128, 1.9],
};

const OVERLAYS = {
  // Taxation & Transparency: a real magnifying glass over the glass facade
  // (the enlarged view is made by LENSES below); here its rim and handle.
  'area-taxation': (() => {
    const [cx, cy, r] = LENSES['area-taxation'];
    const [hx, hy] = [cx + r * 0.72, cy + r * 0.72];
    return `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" stroke="${G}" stroke-width="7"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r - 4}" fill="none" stroke="${W}" stroke-width="2" opacity="0.9"/>` +
      line(`M${f(cx - r * 0.62)} ${f(cy - r * 0.42)} A ${r * 0.75} ${r * 0.75} 0 0 1 ${f(cx - r * 0.2)} ${f(cy - r * 0.72)}`, 4, W) +
      line(`M${f(hx + 4)} ${f(hy + 4)} L${f(hx + 26)} ${f(hy + 26)}`, 18) +
      line(`M${f(hx + 30)} ${f(hy + 30)} L${f(hx + 120)} ${f(hy + 120)}`, 16, NAVY) +
      line(`M${f(hx + 36)} ${f(hy + 30)} L${f(hx + 122)} ${f(hy + 116)}`, 2.5, W);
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
  // Financial markets: an event study in the sky above the stock exchange:
  // candles along the roofline (kept clear of the top edge, which the
  // headers and cards crop), a moving average, and a dashed event line
  // after which prices move up.
  'area-markets': (() => {
    let out = '';
    const closes = [];
    for (let i = 0; i < 6; i++) {
      const x = 170 + 60 * i;
      const roof = 340 - 0.6 * (x - 200);
      const after = i >= 3;
      const base = roof - 38 - (after ? (i - 2) * 6 : 0);
      const up = after || i === 1;
      const [open, close] = up ? [base + 8, base - (after ? 44 : 26)] : [base - 26, base - 2];
      const top = Math.min(open, close), h = Math.abs(open - close);
      out += line(`M${x} ${f(top - 20)} V${f(top + h + 18)}`, 4, W);
      out += `<rect x="${x - 15}" y="${f(top)}" width="30" height="${f(h)}" rx="4" fill="${up ? G : 'rgb(255 255 255 / 0.25)'}" stroke="${up ? G : W}" stroke-width="4"/>`;
      closes.push([x, close]);
    }
    const ma = closes.map(([x, y], i, a) => [x, (a[Math.max(0, i - 1)][1] + y + a[Math.min(a.length - 1, i + 1)][1]) / 3 - 30]);
    let d = `M${ma[0][0]} ${f(ma[0][1])}`;
    for (let i = 1; i < ma.length; i++) {
      const [x0, y0] = ma[i - 1], [x1, y1] = ma[i];
      d += ` C${f(x0 + 24)} ${f(y0)} ${f(x1 - 24)} ${f(y1)} ${x1} ${f(y1)}`;
    }
    const ex = 170 + 60 * 2.5;
    return line(`M${f(ex)} 70 V${f(340 - 0.6 * (ex - 200) - 10)}`, 3, W, 'stroke-dasharray="4 10"') +
      out + line(d, 4, W) + mark(f(ex), 70, 20);
  })(),
  // Multinational firms: the container on the handler is being scanned
  // (as at a border): green corner brackets around it, a light scan band
  // with a bright scan line.
  'area-multinational': (() => {
    const [x0, y0, x1, y1] = [432, 196, 874, 334];
    const c = 44;
    const corners = `M${x0} ${y0 + c} V${y0} H${x0 + c} M${x1 - c} ${y0} H${x1} V${y0 + c} M${x1} ${y1 - c} V${y1} H${x1 - c} M${x0 + c} ${y1} H${x0} V${y1 - c}`;
    const sx = 690;
    return `<defs><linearGradient id="scan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${W}" stop-opacity="0"/><stop offset="1" stop-color="${W}" stop-opacity="0.38"/></linearGradient></defs>` +
      `<rect x="${x0 + 8}" y="${y0 + 8}" width="${sx - x0 - 8}" height="${y1 - y0 - 16}" fill="url(#scan)"/>` +
      line(`M${sx} ${y0 + 8} V${y1 - 8}`, 5) + line(`M${sx} ${y0 + 8} V${y1 - 8}`, 1.5, W) +
      line(corners, 7, NAVY) + line(corners, 4) +
      mark(x1, y0, 16);
  })(),
  // Corporate governance: the board around the table: a ring on every chair,
  // each linked to the chair at the head of the table (marked).
  'area-governance': (() => {
    const head = [590, 410];
    const seats = [[412, 470], [590, 496], [768, 468], [452, 452], [472, 440], [490, 431], [505, 424], [518, 418],
      [728, 454], [710, 444], [694, 436], [682, 428], [671, 421]];
    return seats.map(([x, y]) => line(`M${x} ${y} L${head[0]} ${head[1]}`, 2, W, 'opacity="0.9"')).join('') +
      seats.map(([x, y]) => ring(x, y, 7, 3.5)).join('') + mark(head[0], head[1], 18);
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
      const layers = [];
      if (LENSES[p.name]) {
        // Enlarged circle of the photo itself, with a soft shadow under it.
        const k = w / 1200;
        const [cx, cy, r, zoom] = LENSES[p.name].map((v, i) => (i < 3 ? Math.round(v * k) : v));
        const side = Math.round((2 * r) / zoom);
        const zoomed = await sharp(base)
          .extract({ left: Math.round(cx - side / 2), top: Math.round(cy - side / 2), width: side, height: side })
          .resize(2 * r, 2 * r)
          .modulate({ brightness: 1.08 })
          .composite([{ input: Buffer.from(`<svg width="${2 * r}" height="${2 * r}"><circle cx="${r}" cy="${r}" r="${r}"/></svg>`), blend: 'dest-in' }])
          .png()
          .toBuffer();
        layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><filter id="b"><feGaussianBlur stdDeviation="${12 * k}"/></filter></defs><circle cx="${cx + 8 * k}" cy="${cy + 14 * k}" r="${r + 6 * k}" fill="#001a30" opacity="0.55" filter="url(#b)"/></svg>`) });
        layers.push({ input: zoomed, left: cx - r, top: cy - r });
      }
      img = sharp(base).composite([...layers, { input: Buffer.from(svg) }]);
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
