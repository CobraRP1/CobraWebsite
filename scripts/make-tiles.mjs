// Builds the homepage tile graphics: public/assets/tiles/<section>.svg
//
// Design rules (plan v2, reviewed 2026-12-07):
// - Shared grammar: two mild-green planes meeting at the same "horizon" (62 % of
//   the height) in every tile, ONE large dark-blue form cropped by the frame,
//   at most one small MBS-green accent. Flat fills only: no strokes as drawing,
//   no gradients, no shadows, no text, nothing that reads as an icon.
// - The top quarter stays light (the first row of tiles sits on the dark hero).
// - Purely decorative (alt=""). Colours match the tokens in src/styles/global.css.
//
// Run: node scripts/make-tiles.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const W = 640;
const H = 360;
const HORIZON = Math.round(H * 0.62);
const C = {
  sky: '#f2f5e1', // --color-band
  ground: '#e6edc6', // --color-band-2
  tint: '#d4e08c', // one step darker (decoration only)
  tint2: '#c3d46a',
  navy: '#003056', // --color-primary-dark
  green: '#afca0b', // --color-deco
};

const base = `<rect width="${W}" height="${H}" fill="${C.sky}"/><rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="${C.ground}"/>`;
const circle = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;

const tiles = {
  // Origin: a huge dark circle rising from the bottom-left, one green dot.
  about: [circle(150, 360, 250, C.navy), circle(440, 168, 16, C.green)],

  // Slabs rising to the right and bleeding off the bottom; the last is dark.
  'data-tools': [
    rect(210, 262, 96, 120, C.tint),
    rect(318, 214, 96, 160, C.tint2),
    rect(426, 160, 96, 220, C.tint),
    rect(534, 112, 120, 260, C.navy),
    rect(534, 98, 120, 14, C.green),
  ],

  // A thick ring cropped by the right edge; inside it the plane is darker.
  research: [circle(530, 250, 170, C.navy), circle(530, 250, 118, C.tint), circle(300, 150, 13, C.green)],

  // One wide arch cut into a dark block, green keystone.
  policy: [
    `<path d="M200 ${H} V250 A120 120 0 0 1 440 250 V${H} Z" fill="${C.navy}"/>`,
    `<path d="M262 ${H} V262 A58 58 0 0 1 378 262 V${H} Z" fill="${C.ground}"/>`,
    rect(306, 118, 28, 22, C.green),
  ],

  // Three wide steps climbing to the right; the top one is dark.
  business: [rect(180, 286, 460, 80, C.tint), rect(330, 220, 310, 140, C.tint2), rect(470, 150, 170, 210, C.navy)],

  // Concentric quarter bands spreading from the bottom-left corner.
  media: [circle(0, H, 330, C.navy), circle(0, H, 268, C.tint2), circle(0, H, 206, C.tint), circle(0, H, 144, C.ground), circle(500, 130, 12, C.green)],

  // Stepped half-rings around the bottom centre, one green spot.
  events: [circle(320, H, 280, C.navy), circle(320, H, 222, C.tint2), circle(320, H, 164, C.tint), circle(320, H, 106, C.ground), circle(118, 236, 14, C.green)],

  // Three large touching forms along the bottom; the middle one is dark.
  people: [circle(150, 350, 128, C.tint2), circle(500, 360, 122, C.tint), circle(330, 318, 136, C.navy), circle(560, 140, 12, C.green)],

  // Two overlapping discs, cropped right and bottom.
  podcast: [circle(300, 330, 150, C.tint2), circle(500, 270, 160, C.navy), circle(170, 150, 12, C.green)],
};

await mkdir('public/assets/tiles', { recursive: true });
for (const [name, shapes] of Object.entries(tiles)) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice">` +
    base +
    shapes.join('') +
    `</svg>\n`;
  await writeFile(`public/assets/tiles/${name}.svg`, svg);
}
console.log(`public/assets/tiles/: ${Object.keys(tiles).length} tiles`);
