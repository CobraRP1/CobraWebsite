/**
 * Saves the preview pictures of the event recordings (YouTube links in
 * src/data/events.yaml) as our own files under public/assets/events/, so the
 * Events page shows video previews without any request to YouTube.
 *
 *   node scripts/fetch-event-thumbs.mjs
 *
 * Recordings with `tile: <text>` get a drawn tile instead (dark blue, the
 * event title and the tile text, a green code symbol): tile-<video id>.jpg.
 * Only recordings with `preview: true` get YouTube's picture. Run it after adding a
 * recording; existing pictures are kept. The pictures are YouTube's preview
 * images of the center's own videos, resized to 16:9. Check each new picture
 * before setting preview: true (no MBS logos or seals, no third-party images).
 */
import { readFile, mkdir, access } from 'node:fs/promises';
import yaml from 'js-yaml';
import sharp from 'sharp';

const OUT = 'public/assets/events';
const data = yaml.load(await readFile('src/data/events.yaml', 'utf8'), { schema: yaml.CORE_SCHEMA });
const ids = new Set();
const tiles = [];
for (const ev of data.items ?? []) {
  for (const r of ev.recordings ?? []) {
    if (r.tile) {
      const t = r.url.match(/(?:youtu\.be\/|[?&]v=)([\w-]{11})/);
      if (t) tiles.push({ id: t[1], title: ev.title, text: r.tile });
    }
    if (!r.preview) continue;
    const m = r.url.match(/(?:youtu\.be\/|[?&]v=)([\w-]{11})/);
    if (m) ids.add(m[1]);
  }
}

await mkdir(OUT, { recursive: true });
for (const id of ids) {
  const file = `${OUT}/yt-${id}.jpg`;
  try {
    await access(file);
    continue; // already saved
  } catch {}
  let done = false;
  for (const size of ['maxresdefault', 'hqdefault']) {
    const res = await fetch(`https://i.ytimg.com/vi/${id}/${size}.jpg`);
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    // hqdefault is 4:3 with black bars: cropping to 16:9 removes them.
    await sharp(buf).resize(960, 540, { fit: 'cover' }).jpeg({ quality: 80, mozjpeg: true }).toFile(file);
    done = true;
    break;
  }
  console.log(done ? `[events] ${file}` : `[events] no picture for ${id}`);
}

// Drawn tiles: always rebuilt (cheap, no download).
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const t of tiles) {
  const short = t.title.replace(/ for Research and Teaching$/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540">
  <rect width="960" height="540" fill="#003056"/>
  <g fill="none" stroke="#afca0b" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
    <path d="M700 190 L620 270 L700 350"/>
    <path d="M820 190 L900 270 L820 350"/>
    <path d="M785 160 L735 380"/>
  </g>
  <path d="M80 400 C 260 380, 420 420, 560 396" fill="none" stroke="#afca0b" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 16"/>
  <text x="80" y="230" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="40" fill="#dce4f1">${esc(short)}</text>
  <text x="80" y="330" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="92" font-weight="700" fill="#ffffff">${esc(t.text)}</text>
</svg>`;
  const file = `${OUT}/tile-${t.id}.jpg`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 85, mozjpeg: true }).toFile(file);
  console.log(`[events] ${file}`);
}
