// Cuts single portraits out of the group pictures of the old site:
// public/assets/people-*.jpg  ->  public/assets/people/<name>.jpg (360 × 360)
//
// The group pictures are rows of round portraits on white with the name under
// each. The circles are found automatically (large connected non-white areas);
// the names below were checked by eye on 2026-12-07 and are listed here in
// reading order (left to right, top to bottom). people.yaml points `photo:` at
// the files. Rights: same pictures as before (TODO(Cobra) in people.yaml).
//
// Run: node scripts/make-portraits.mjs
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const groups = {
  'core-team': ['Marcel Olbert', 'Christian Fischer', 'Trias Kolokitha-Schmitz', 'Sophie Ockert'],
  'academic-co-directors': ['Oliver Spalt', 'Eckhard Janeba', 'Barbara Stage'],
  researchers: [
    'Matti Boie-Wegener', 'Johannes Gaul', 'Jonathan Sattler', 'Carolina Grande',
    'Juan Camilo Obando', 'Chelvi Rodge', 'Bao Ky Anna Doan', 'Jovana Mileusnic', 'Luca Caprari',
  ],
  'advisory-board': [
    'Matthias Breuer', 'Hans Christensen', 'Lisa De Simone', 'Jonas Heese', 'Jeff Hoopes', 'Simon Jäger',
    'Dominika Langenmayr', 'Kelvin Law', 'Rebecca Lester', 'Ludovic Phalippou', 'Nora Pankratz',
    'Dina Pomeranz', 'Juan Carlos Suárez Serrato', 'Ahmed Tahoun', 'Christina Zhu',
  ],
  interns: ['Rebeca Lazo Noriega', 'Dominic Wassermann'],
};

export const slug = (name) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Connected areas that clearly differ from white and are large and filled.
function findCircles(data, W, H) {
  const mask = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    const i = p * 3;
    if (765 - data[i] - data[i + 1] - data[i + 2] > 45) mask[p] = 1;
  }
  const seen = new Uint8Array(W * H);
  const found = [];
  for (let p = 0; p < W * H; p++) {
    if (!mask[p] || seen[p]) continue;
    let minx = W, miny = H, maxx = 0, maxy = 0, count = 0;
    const stack = [p];
    seen[p] = 1;
    while (stack.length) {
      const q = stack.pop();
      const x = q % W, y = (q / W) | 0;
      count++;
      minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const r = yy * W + xx;
        if (mask[r] && !seen[r]) { seen[r] = 1; stack.push(r); }
      }
    }
    const w = maxx - minx + 1, h = maxy - miny + 1;
    if (w > 60 && h > 60 && count > w * h * 0.5) found.push({ x: minx, y: miny, w, h });
  }
  // Rows (top to bottom), then left to right.
  found.sort((a, b) => (Math.abs(a.y - b.y) > 40 ? a.y - b.y : a.x - b.x));
  const rows = [];
  for (const c of found) {
    const row = rows.find((r) => Math.abs(r[0].y - c.y) <= 40);
    row ? row.push(c) : rows.push([c]);
  }
  // A portrait with a very light background is detected a little too small:
  // take the row's full circle size; fix x from the regular spacing and y from
  // the row's well-detected circles.
  return rows.flatMap((row) => {
    const S = Math.max(...row.map((c) => Math.max(c.w, c.h)));
    const ok = (v) => Math.abs(v - S) <= 4;
    const goodX = row.map((c, i) => [i, c]).filter(([, c]) => ok(c.w));
    const step = goodX.length > 1 ? (goodX.at(-1)[1].x - goodX[0][1].x) / (goodX.at(-1)[0] - goodX[0][0]) : S + 20;
    const goodY = row.filter((c) => ok(c.h)).map((c) => c.y);
    const rowY = goodY.length ? Math.round(goodY.reduce((a, b) => a + b) / goodY.length) : row[0].y;
    return row.map((c, i) => {
      let x = c.x;
      if (!ok(c.w)) {
        const [j, ref] = goodX.reduce((best, g) => (Math.abs(g[0] - i) < Math.abs(best[0] - i) ? g : best), goodX[0] ?? [i, c]);
        x = Math.round(ref.x + (i - j) * step);
      }
      return { x, y: ok(c.h) ? c.y : rowY, size: S };
    });
  });
}

await mkdir('public/assets/people', { recursive: true });
for (const [file, names] of Object.entries(groups)) {
  const src = `public/assets/people-${file}.jpg`;
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const circles = findCircles(data, info.width, info.height);
  if (circles.length !== names.length) {
    throw new Error(`${src}: found ${circles.length} portraits, expected ${names.length}`);
  }
  for (const [k, c] of circles.entries()) {
    const pad = 2; // stay inside the circle edge
    await sharp(src)
      .extract({ left: c.x + pad, top: c.y + pad, width: c.size - 2 * pad, height: c.size - 2 * pad })
      .resize(360, 360)
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(`public/assets/people/${slug(names[k])}.jpg`);
  }
  console.log(`${src}: ${names.length} portraits`);
}
