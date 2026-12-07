// Builds the homepage tile graphics: public/assets/tiles/<section>.svg
//
// Design rules (v3, 2026-12-07 — v2 abstract shapes were rejected as saying
// nothing): one clear, recognisable motif per section, drawn flat and large in
// the site colours — dark blue as the main ink, light greens as secondary
// fills, ONE small MBS-green accent. White "sky" and a light-green ground plane
// at the same horizon (62 %) in every tile, so the set reads as one family.
// No text, no gradients, no shadows. Purely decorative (alt="").
// Colours match the tokens in src/styles/global.css.
//
// Run: node scripts/make-tiles.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const W = 640;
const H = 360;
const HORIZON = Math.round(H * 0.62);
const C = {
  sky: '#ffffff',
  ground: '#e6edc6', // --color-plane-2
  tint: '#d4e08c', // decoration only
  tint2: '#b9cc5a',
  navy: '#003056', // --color-primary-dark
  navy2: '#2c5680', // lighter blue for side faces (depth)
  shade: '#d3dea6', // soft ground shadow
  green: '#afca0b', // --color-deco
  white: '#ffffff',
};

const base = `<rect width="${W}" height="${H}" fill="${C.sky}"/><rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="${C.ground}"/>`;
const circle = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const ellipse = (cx, cy, rx, ry, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const rect = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
// Soft flat shadow on the ground under an object (gives depth without blur).
const shadow = (cx, w) => ellipse(cx, 300, w / 2, 16, C.shade);
const arc = (d, stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;

// Data & Tools: a stack of three database cylinders.
const cylinders = [shadow(330, 300)];
for (const [i, top] of [[2, 300], [1, 222], [0, 144]]) {
  cylinders.push(rect(200, top, 240, 64, C.navy), ellipse(320, top + 64, 120, 28, C.navy), ellipse(320, top, 120, 28, i === 0 ? C.tint : C.tint2));
}
cylinders.push(ellipse(320, 144, 34, 9, C.green));

// Business: three office towers with window grids.
const windows = (x0, y0, cols, rows, fill, skip = -1) => {
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) out.push(rect(x0 + c * 28, y0 + r * 32, 16, 20, r * cols + c === skip ? C.green : fill, 2));
  return out;
};

// People: three round figures with eyes.
const person = (x, headY, fill, eyes) => [
  circle(x, H + 20, 92, fill),
  circle(x, headY, 52, fill),
  circle(x - 17, headY - 6, 7, eyes),
  circle(x + 17, headY - 6, 7, eyes),
];

const tiles = {
  // About: a large "i" (information) in a dark disc.
  about: [
    circle(320, 236, 196, C.tint),
    circle(320, 236, 168, C.navy),
    circle(320, 150, 24, C.white),
    rect(298, 192, 44, 124, C.white, 10),
    circle(520, 96, 12, C.green),
  ],

  'data-tools': cylinders,

  // Research: a magnifying glass over three small bars.
  research: [
    shadow(350, 330),
    arc('M372 238 L470 336', C.navy, 46),
    arc('M420 286 L470 336', C.navy2, 46),
    circle(290, 158, 108, C.navy),
    circle(290, 158, 80, C.white),
    rect(236, 150, 24, 52, C.tint2, 3),
    rect(270, 116, 24, 86, C.green, 3),
    rect(304, 136, 24, 66, C.tint2, 3),
  ],

  // Policy: a classical public building (pediment, four columns, steps).
  policy: [
    shadow(320, 420),
    `<polygon points="150,134 320,58 490,134" fill="${C.navy}"/>`,
    `<polygon points="196,124 320,70 444,124" fill="${C.navy2}"/>`,
    circle(320, 110, 11, C.green),
    rect(166, 134, 308, 22, C.navy),
    ...[188, 256, 344, 412].flatMap((x) => [rect(x, 156, 40, 136, C.navy, 4), rect(x + 26, 156, 14, 136, C.navy2)]),
    rect(156, 292, 328, 24, C.navy),
    rect(136, 316, 368, 50, C.navy),
  ],

  // Business: office towers.
  business: [
    shadow(330, 440),
    rect(140, 168, 116, 200, C.tint2),
    rect(236, 168, 20, 200, C.tint),
    ...windows(158, 186, 3, 5, C.white),
    rect(272, 84, 124, 290, C.navy),
    rect(370, 84, 26, 290, C.navy2),
    rect(316, 64, 36, 20, C.navy),
    ...windows(292, 104, 3, 8, C.tint, 13),
    rect(412, 196, 104, 170, C.tint2),
    ...windows(428, 214, 3, 4, C.white),
  ],

  // Media: a newspaper page.
  media: [
    shadow(330, 340),
    `<rect x="206" y="58" width="288" height="320" rx="12" fill="${C.tint}" transform="rotate(6 350 218)"/>`,
    rect(176, 70, 288, 320, C.navy, 12),
    rect(204, 98, 232, 28, C.white, 3),
    rect(204, 144, 104, 78, C.green, 3),
    ...[148, 170, 192, 214].map((y) => rect(324, y, 112, 10, C.white, 3)),
    ...[244, 266, 288, 310].map((y) => rect(204, y, 232, 10, C.white, 3)),
  ],

  // Events: a calendar sheet with one highlighted day.
  events: [
    shadow(320, 340),
    rect(184, 92, 272, 290, C.white, 16),
    `<rect x="184" y="92" width="272" height="290" rx="16" fill="none" stroke="${C.navy}" stroke-width="10"/>`,
    rect(184, 92, 272, 62, C.navy, 16),
    rect(184, 130, 272, 24, C.navy),
    rect(234, 66, 18, 50, C.navy, 9),
    rect(388, 66, 18, 50, C.navy, 9),
    ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => rect(214 + c * 56, 176 + r * 46, 40, 30, r === 1 && c === 2 ? C.green : C.tint, 5))),
  ],

  // People: three round figures with eyes; the middle one dark.
  people: [...person(176, 192, C.tint2, C.navy), ...person(464, 192, C.tint2, C.navy), ...person(320, 168, C.navy, C.white)],

  // Podcast: a loudspeaker with sound waves.
  podcast: [
    shadow(250, 220),
    rect(160, 140, 66, 92, C.navy, 6),
    rect(160, 140, 20, 92, C.navy2),
    `<polygon points="222,140 318,78 318,294 222,232" fill="${C.navy}"/>`,
    arc('M360 136 A72 72 0 0 1 360 236', C.green, 18),
    arc('M398 104 A118 118 0 0 1 398 268', C.tint2, 18),
    arc('M436 72 A164 164 0 0 1 436 300', C.tint, 18),
  ],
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
