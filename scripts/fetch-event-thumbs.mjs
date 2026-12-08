/**
 * Saves the preview pictures of the event recordings (YouTube links in
 * src/data/events.yaml) as our own files under public/assets/events/, so the
 * Events page shows video previews without any request to YouTube.
 *
 *   node scripts/fetch-event-thumbs.mjs
 *
 * Only recordings with `preview: true` get a picture. Run it after adding a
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
for (const ev of data.items ?? []) {
  for (const r of ev.recordings ?? []) {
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
