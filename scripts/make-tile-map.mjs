// Builds public/assets/tile-map.jpg: the shared world-map background of the
// homepage section tiles, WITHOUT the burned-in section names.
//
// How: the seven original tiles share the same map background and differ only in
// the dark section name. For every tile we mark the pixels covered by its text
// (dark pixels, grown by a few pixels to include JPEG halos around the letters).
// Each output pixel is the average of the tiles that have NO text at that spot.
// Where every tile has text (the first letters), the gap is filled from the
// surrounding clean pixels, layer by layer from the edge inwards (simple inpainting).
//
// Run: node scripts/make-tile-map.mjs   (uses sharp, which Astro already installs)
import sharp from 'sharp';

const names = ['business', 'data-tools', 'events', 'media', 'people', 'policy', 'research'];
const DARK = 110; // luma below this = letter stroke (map and lines are much lighter)
const GROW = 8; // px around each stroke that also count as text (JPEG halos)

const tiles = await Promise.all(
  names.map((n) => sharp(`public/assets/section-${n}.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true })),
);
const { width, height, channels } = tiles[0].info;

// Text mask per tile.
const masks = tiles.map(({ data }) => {
  const dark = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * channels;
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    if (luma < DARK) dark[p] = 1;
  }
  const grown = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!dark[y * width + x]) continue;
      for (let dy = -GROW; dy <= GROW; dy++)
        for (let dx = -GROW; dx <= GROW; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < height && xx >= 0 && xx < width) grown[yy * width + xx] = 1;
        }
    }
  return grown;
});

const out = Buffer.alloc(width * height * channels);
const known = new Uint8Array(width * height);
let fallback = 0;
for (let p = 0; p < width * height; p++) {
  const clean = tiles.filter((_, k) => !masks[k][p]);
  for (let c = 0; c < channels; c++) {
    const i = p * channels + c;
    if (clean.length > 0) out[i] = Math.round(clean.reduce((sum, t) => sum + t.data[i], 0) / clean.length);
  }
  if (clean.length > 0) known[p] = 1;
  else fallback++;
}

// Inpaint: repeatedly give each unknown pixel the average of its known neighbours.
let remaining = fallback;
while (remaining > 0) {
  const next = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (known[p]) continue;
      const sum = [0, 0, 0];
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy, xx = x + dx;
          if ((dx || dy) && yy >= 0 && yy < height && xx >= 0 && xx < width && known[yy * width + xx]) {
            for (let c = 0; c < 3; c++) sum[c] += out[(yy * width + xx) * channels + c];
            n++;
          }
        }
      if (n > 0) next.push([p, sum.map((v) => Math.round(v / n))]);
    }
  for (const [p, rgb] of next) {
    for (let c = 0; c < 3; c++) out[p * channels + c] = rgb[c];
    known[p] = 1;
  }
  remaining -= next.length;
  if (next.length === 0) break;
}

await sharp(out, { raw: { width, height, channels } })
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile('public/assets/tile-map.jpg');
console.log(`public/assets/tile-map.jpg ${width}×${height}; ${fallback} pixel(s) had text in every tile`);
