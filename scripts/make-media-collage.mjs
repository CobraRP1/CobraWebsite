// Media page header: a collage of newspaper photos (CC0, Wikimedia Commons),
// laid out like clippings on the MBS dark blue: white border, slightly
// rotated, soft shadow, natural colours. Output: public/assets/photos/
// media-collage.jpg (2400 × 1000) and the sources in SOURCES-media-collage.txt.
//
// The request goes from the machine that runs this script, never from a
// visitor's browser. Run by hand when the list changes:
//   node scripts/make-media-collage.mjs
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const OUT = 'public/assets/photos';
const UA = { 'User-Agent': 'site-build-script/1.0' };
const W = 2400;
const H = 1000;

// Commons file (licence checked: CC0 1.0), size (without border), position of
// the centre, rotation in degrees. Pictures with a readable brand name are
// left out on purpose.
const CLIPS = [
  { file: 'File:Scribbling in a newspaper (Unsplash).jpg', w: 820, h: 540, x: 360, y: 300, r: -5 },
  { file: 'File:Business newspaper (Unsplash).jpg', w: 760, h: 500, x: 980, y: 720, r: 4 },
  { file: 'File:Businessman opening a paper (Unsplash).jpg', w: 800, h: 520, x: 1240, y: 270, r: 3 },
  { file: 'File:Businessman with a newspaper (Unsplash).jpg', w: 720, h: 480, x: 1820, y: 740, r: -4 },
  { file: 'File:Person reading a newspaper (Unsplash).jpg', w: 720, h: 480, x: 2080, y: 280, r: -3 },
];

const BORDER = 16;

async function info(title) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1600&titles=${encodeURIComponent(title)}`;
  const page = Object.values((await (await fetch(u, { headers: UA })).json()).query.pages)[0];
  const ii = page.imageinfo[0];
  return { url: ii.thumburl ?? ii.url, licence: ii.extmetadata?.LicenseShortName?.value, page: ii.descriptionurl };
}

const layers = [];
const credits = [];
for (const c of CLIPS) {
  const meta = await info(c.file);
  if (meta.licence !== 'CC0') throw new Error(`${c.file}: licence ${meta.licence}, not CC0`);
  credits.push(`media-collage.jpg\tCC0\t${meta.page}`);
  const src = Buffer.from(await (await fetch(meta.url, { headers: UA })).arrayBuffer());
  const photo = await sharp(src).resize(c.w, c.h, { fit: 'cover' }).toBuffer();
  // Photo with a white border, rotated; then its shadow below it.
  const framed = await sharp({ create: { width: c.w + 2 * BORDER, height: c.h + 2 * BORDER, channels: 4, background: '#f7f5ef' } })
    .composite([{ input: photo, left: BORDER, top: BORDER }])
    .png()
    .toBuffer();
  const rotated = await sharp(framed).rotate(c.r, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const { width, height } = await sharp(rotated).metadata();
  const shadow = await sharp(rotated)
    .ensureAlpha()
    .linear([0, 0, 0, 0.45], [0, 0, 0, 0])
    .blur(18)
    .png()
    .toBuffer();
  const left = Math.round(c.x - width / 2);
  const top = Math.round(c.y - height / 2);
  layers.push({ input: shadow, left: left + 6, top: top + 16 }, { input: rotated, left, top });
}

// Clips may reach over the edge: draw on a larger canvas, then cut.
const PAD = 300;
// (sharp cuts before it composites within one pipeline: two steps.)
const canvas = await sharp({ create: { width: W + 2 * PAD, height: H + 2 * PAD, channels: 3, background: '#003056' } })
  .composite(layers.map((l) => ({ ...l, left: l.left + PAD, top: l.top + PAD })))
  .png()
  .toBuffer();
await sharp(canvas)
  .extract({ left: PAD, top: PAD, width: W, height: H })
  .jpeg({ quality: 78, mozjpeg: true })
  .toFile(`${OUT}/media-collage.jpg`);

await writeFile(
  `${OUT}/SOURCES-media-collage.txt`,
  `# Source and licence of each photo in media-collage.jpg (made by scripts/make-media-collage.mjs)\n${credits.join('\n')}\n`,
);
console.log(`[collage] ${OUT}/media-collage.jpg`);
