// Updates the podcast episode list and cover from the podcast's public RSS feed.
// Runs before every build ("prebuild" in package.json) and therefore also on the
// weekly scheduled deploy (.github/workflows/deploy.yml), so new episodes appear
// without manual edits.
//
// Writes:
//   src/data/podcast-feed.json        latest episodes (title, date, link, duration)
//   public/assets/podcast/cover.jpg   podcast cover, served from our own host
//
// Privacy: the request goes from the BUILD machine to the feed, never from a
// visitor's browser. Episode descriptions are NOT copied (they contain ads and
// tracking links). If the feed cannot be read, the files from the last
// successful run (committed in the repo) stay in place and the build continues.
//
// Run by hand: node scripts/fetch-podcast.mjs
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import yaml from 'js-yaml';

const MAX_EPISODES = 6;
const TIMEOUT_MS = 20000;
const OUT_JSON = 'src/data/podcast-feed.json';
const OUT_COVER = 'public/assets/podcast/cover.jpg';

class Skip extends Error {}
const fail = (why) => {
  throw new Skip(why);
};

try {
  await main();
} catch (e) {
  // Never break the build: keep the last saved files.
  console.warn(`[podcast] feed not updated (${e.message}); keeping the last saved episode list.`);
}

async function main() {

const config = yaml.load(await readFile('src/data/podcast.yaml', 'utf8'), { schema: yaml.CORE_SCHEMA });
const rss = config.platforms?.find((p) => p.label === 'RSS feed')?.url;
if (!rss) fail('no "RSS feed" entry in src/data/podcast.yaml');

const get = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
};

let xml;
try {
  xml = await (await get(rss)).text();
} catch (e) {
  fail(e.message);
}

const decode = (s) =>
  s
    .trim()
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
const tag = (block, name) => {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : null;
};
const attr = (block, name, attribute) => {
  const m = block.match(new RegExp(`<${name}[^>]*\\s${attribute}="([^"]+)"`));
  return m ? decode(m[1]) : null;
};

// Short teaser: the FIRST paragraph of the episode description only (verbatim),
// as plain text. The rest is skipped on purpose (sponsor notes, tracking links).
function teaserOf(html) {
  // The summary is HTML-escaped inside the XML: unescape first, then split.
  const first = decode(html).split(/<\/p>/i)[0] ?? '';
  const text = decode(first.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  return text && !/https?:\/\//.test(text) ? text : null;
}

const firstItem = xml.indexOf('<item>');
if (firstItem < 0) fail('no episodes in the feed');
const channel = xml.slice(0, firstItem);
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);

const episodes = items
  .map((it) => ({
    title: tag(it, 'title'),
    date: (() => {
      const d = new Date(tag(it, 'pubDate') ?? '');
      return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
    })(),
    link: tag(it, 'link'),
    duration: tag(it, 'itunes:duration'),
    number: tag(it, 'itunes:episode'),
    image: attr(it, 'itunes:image', 'href'),
    teaser: teaserOf(tag(it, 'itunes:summary') ?? tag(it, 'description') ?? ''),
  }))
  .filter((ep) => ep.title && ep.date && ep.link?.startsWith('https://'))
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, MAX_EPISODES);
if (episodes.length === 0) fail('no usable episodes in the feed');

// Episode pictures come from the YouTube playlist (the audio feed only has the
// show cover). Public playlist feed: video id, title with "# <episode number>",
// date. Thumbnails are downloaded HERE, at build time, and saved as our own
// 16:9 files — visitors never load anything from YouTube. If YouTube fails, the
// episodes simply show the cover.
const saveThumb = async (videoId, file) => {
  for (const size of ['maxresdefault', 'hqdefault']) {
    try {
      const buf = Buffer.from(await (await get(`https://i.ytimg.com/vi/${videoId}/${size}.jpg`)).arrayBuffer());
      // hqdefault is 4:3 with black bars: cropping to 16:9 removes them.
      await sharp(buf).resize(640, 360, { fit: 'cover' }).jpeg({ quality: 80, mozjpeg: true }).toFile(file);
      return true;
    } catch {
      // try the next size
    }
  }
  return false;
};

let latestVideo = null;
for (const ep of episodes) ep.image = null;
const ytPlaylist = config.platforms?.find((p) => p.label === 'YouTube')?.url?.match(/[?&]list=([\w-]+)/)?.[1];
if (ytPlaylist) {
  try {
    const yt = await (await get(`https://www.youtube.com/feeds/videos.xml?playlist_id=${ytPlaylist}`)).text();
    const videos = [...yt.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
      .map((m) => ({
        id: tag(m[1], 'yt:videoId'),
        title: tag(m[1], 'title'),
        date: tag(m[1], 'published')?.slice(0, 10) ?? null,
      }))
      .filter((v) => v.id && /^[\w-]{6,20}$/.test(v.id))
      .map((v) => ({ ...v, number: v.title?.match(/#\s*(\d+)\s*$/)?.[1] ?? null }));
    for (const ep of episodes) {
      const video = videos.find((v) => v.number && v.number === ep.number);
      if (!video) continue;
      ep.youtube = `https://www.youtube.com/watch?v=${video.id}`;
      if (await saveThumb(video.id, `public/assets/podcast/episode-${ep.number}.jpg`)) {
        ep.image = `/assets/podcast/episode-${ep.number}.jpg`;
      }
    }
    const newest = [...videos].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))[0];
    if (newest && (await saveThumb(newest.id, 'public/assets/podcast/latest-video.jpg'))) {
      latestVideo = {
        title: newest.title.replace(/\s*\|\s*Prof of Concept\s*#\s*\d+\s*$/i, ''),
        number: newest.number,
        date: newest.date,
        url: `https://www.youtube.com/watch?v=${newest.id}`,
        image: '/assets/podcast/latest-video.jpg',
      };
    }
  } catch (e) {
    console.warn(`[podcast] YouTube pictures not updated (${e.message}).`);
  }
}

// Cover: download once per build, resize, save as our own file.
const coverUrl = attr(channel, 'itunes:image', 'href');
let cover = null;
if (coverUrl?.startsWith('https://')) {
  try {
    const buf = Buffer.from(await (await get(coverUrl)).arrayBuffer());
    await sharp(buf).resize(1000, 1000, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toFile(OUT_COVER);
    cover = '/assets/podcast/cover.jpg';
  } catch (e) {
    console.warn(`[podcast] cover not updated (${e.message}); keeping the saved one.`);
    cover = '/assets/podcast/cover.jpg';
  }
}

const out = { source: rss, fetched: new Date().toISOString().slice(0, 10), cover, latestVideo, episodes };
await writeFile(OUT_JSON, JSON.stringify(out, null, 2) + '\n');
console.log(`[podcast] ${episodes.length} episodes saved (newest: ${episodes[0].date}).`);
}
