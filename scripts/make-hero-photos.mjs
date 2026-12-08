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
  // Taxation & Transparency: a rate dial in the sky beside the glass facade:
  // a scale ring with ticks (every 2.5 %), a green outer arc (one rate) and a
  // shorter white inner arc (a lower one), the end of the green arc marked.
  'area-taxation': (() => {
    const [cx, cy] = [268, 292];
    const at = (r, pct) => {
      const a = ((pct * 360 - 90) * Math.PI) / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    const arc = (r, pct) => {
      const [x, y] = at(r, pct);
      return `M${cx} ${cy - r} A ${r} ${r} 0 ${pct > 0.5 ? 1 : 0} 1 ${f(x)} ${f(y)}`;
    };
    let ticks = '';
    for (let k = 0; k < 40; k++) {
      const major = k % 4 === 0;
      const [x0, y0] = at(170, k / 40), [x1, y1] = at(major ? 190 : 180, k / 40);
      ticks += line(`M${f(x0)} ${f(y0)} L${f(x1)} ${f(y1)}`, major ? 3 : 1.5, W, 'opacity="0.9"');
    }
    const [ex, ey] = at(150, 0.3);
    return `<circle cx="${cx}" cy="${cy}" r="150" fill="none" stroke="${W}" stroke-width="2" opacity="0.7"/>` +
      `<circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="${W}" stroke-width="1.5" stroke-dasharray="2 8" stroke-linecap="round" opacity="0.8"/>` +
      ticks +
      `<path d="${arc(150, 0.3)}" fill="none" stroke="${G}" stroke-width="16"/>` +
      `<path d="${arc(124, 0.18)}" fill="none" stroke="${W}" stroke-width="8"/>` +
      mark(f(ex), f(ey), 20) +
      `<circle cx="${cx}" cy="${cy}" r="6" fill="${G}"/>`;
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
  // slim candles along the roofline, a smooth moving average, and a dashed
  // event line after which prices move up.
  'area-markets': (() => {
    let out = '';
    const closes = [];
    for (let i = 0; i < 8; i++) {
      const x = 180 + 46 * i;
      const roof = 340 - 0.6 * (x - 200);
      const after = i >= 4;
      const base = roof - 52 - (after ? (i - 3) * 5 : 0);
      const up = after ? i !== 6 : i % 2 === 0;
      const [open, close] = up ? [base + 6, base - (after ? 34 : 20)] : [base - 24, base - 4];
      const top = Math.min(open, close), h = Math.abs(open - close);
      out += line(`M${x} ${f(top - 16)} V${f(top + h + 14)}`, 2, W);
      out += `<rect x="${x - 9}" y="${f(top)}" width="18" height="${f(h)}" rx="2" fill="${up ? G : 'rgb(255 255 255 / 0.15)'}" stroke="${up ? G : W}" stroke-width="2.5"/>`;
      closes.push([x, close]);
    }
    // Moving average: a smooth curve a little above the closes.
    const ma = closes.map(([x, y], i, a) => [x, (a[Math.max(0, i - 1)][1] + y + a[Math.min(a.length - 1, i + 1)][1]) / 3 - 26]);
    let d = `M${ma[0][0]} ${f(ma[0][1])}`;
    for (let i = 1; i < ma.length; i++) {
      const [x0, y0] = ma[i - 1], [x1, y1] = ma[i];
      d += ` C${f(x0 + 18)} ${f(y0)} ${f(x1 - 18)} ${f(y1)} ${x1} ${f(y1)}`;
    }
    const ex = 180 + 46 * 3.5;
    return line(`M${f(ex)} 40 V${f(340 - 0.6 * (ex - 200) - 8)}`, 2, W, 'stroke-dasharray="3 8"') +
      out + line(d, 2.5, W, 'opacity="0.95"') + mark(f(ex), 40, 16);
  })(),
  // Multinational firms: a network of routes over the container yard:
  // ringed hubs, thin white arcs between them, one green route with an arrow.
  'area-multinational': (() => {
    const hubs = { a: [118, 170], b: [400, 128], c: [760, 64], d: [1052, 128], e: [960, 30] };
    const arcPath = (p, q, k = 0.28) => {
      const [mx, my] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const lift = Math.hypot(q[0] - p[0], q[1] - p[1]) * k;
      return [`M${p[0]} ${p[1]} Q ${f(mx)} ${f(my - lift)} ${q[0]} ${q[1]}`, [mx, my - lift]];
    };
    let out = '';
    for (const [u, v] of [['a', 'b'], ['b', 'c'], ['a', 'c'], ['c', 'd'], ['b', 'e'], ['c', 'e'], ['e', 'd']]) {
      out += line(arcPath(hubs[u], hubs[v])[0], 2, W, 'opacity="0.85"');
    }
    const [main, ctrl] = arcPath(hubs.a, hubs.d, 0.22);
    const [qx, qy] = hubs.d;
    const n = Math.hypot(qx - ctrl[0], qy - ctrl[1]);
    const [tx, ty] = [(qx - ctrl[0]) / n, (qy - ctrl[1]) / n], [px, py] = [-ty, tx];
    const head = `M${f(qx - tx * 24 + px * 13)} ${f(qy - ty * 24 + py * 13)} L${qx} ${qy} L${f(qx - tx * 24 - px * 13)} ${f(qy - ty * 24 - py * 13)}`;
    return out + line(main, 5) + line(head, 5) +
      Object.entries(hubs).map(([k, [x, y]]) => (k === 'a' ? mark(x, y, 18) : ring(x, y, 7, 3.5))).join('');
  })(),
  // Corporate governance: a balance (checks and accountability) hanging from
  // the ceiling rod above the table.
  'area-governance': (() => {
    const beamY = 132, [l, r] = [462, 728], panY = 222;
    const pan = (x) =>
      line(`M${x} ${beamY} L${x - 46} ${panY} M${x} ${beamY} L${x + 46} ${panY}`, 2.5, NAVY) +
      `<path d="M${x - 54} ${panY} Q ${x} ${panY + 40} ${x + 54} ${panY} Z" fill="${G}" fill-opacity="0.35" stroke="${G}" stroke-width="5" stroke-linejoin="round"/>`;
    return line(`M595 ${beamY - 34} L595 ${beamY}`, 3, NAVY) +
      line(`M${l} ${beamY} L${r} ${beamY}`, 6, NAVY) +
      line(`M${l} ${beamY} L${r} ${beamY}`, 2, G) +
      `<path d="M581 ${beamY + 18} L595 ${beamY - 2} L609 ${beamY + 18} Z" fill="${NAVY}"/>` +
      pan(l) + pan(r) + mark(595, beamY - 40, 16);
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
