// Drawing helpers for the interface's painted pieces: small sums that turn
// into SVG path data. Colours come from the theme's CSS variables, never from
// here. '@' in an id stands for a suffix that `uniq` makes unique on the page,
// so the same drawing can appear twice. From Infinite Bubble.
import { CONSTELLATIONS } from './constellations.js';

export const r2 = n => Math.round(n * 100) / 100;
const rad = d => (d * Math.PI) / 180;
// A point at radius r from (cx, cy), deg clockwise from straight up.
export const pol = (cx, cy, r, deg) => [r2(cx + r * Math.sin(rad(deg))), r2(cy - r * Math.cos(rad(deg)))];
// A four-pointed star; w its waist.
export const s4 = (x, y, r, w = r * 0.24) =>
  `M${r2(x)} ${r2(y - r)}L${r2(x + w)} ${r2(y - w)}L${r2(x + r)} ${r2(y)}L${r2(x + w)} ${r2(y + w)}L${r2(x)} ${r2(y + r)}L${r2(x - w)} ${r2(y + w)}L${r2(x - r)} ${r2(y)}L${r2(x - w)} ${r2(y - w)}Z`;
// A five-pointed star; inner its waist, turn in degrees.
export const s5 = (x, y, r, inner = r * 0.45, turn = 0) =>
  Array.from({ length: 10 }, (_, i) => `${i ? 'L' : 'M'}${pol(x, y, i % 2 ? inner : r, turn + i * 36).join(' ')}`).join('') + 'Z';
// A circle as path data, so many can share one path.
export const circ = (cx, cy, r) => `M${r2(cx - r)} ${r2(cy)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(2 * r)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-2 * r)} 0Z`;
// A small seeded random, so a drawing comes out the same every time.
export const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// A wobbly closed shape (a drop of wax): n points about (cx, cy), radius r ± amp, smoothed.
export const blob = (cx, cy, r, n, amp, seed) => {
  const rnd = rng(seed);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, rr = r + (rnd() - 0.5) * 2 * amp;
    return [cx + rr * Math.sin(a), cy - rr * Math.cos(a)];
  });
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r2(c1[0])} ${r2(c1[1])} ${r2(c2[0])} ${r2(c2[1])} ${r2(p2[0])} ${r2(p2[1])}`;
  }
  return d + 'Z';
};
const stops = (color, o0, mid) => `<stop offset="0" style="stop-color:${color};stop-opacity:${o0}"/>`
  + (mid ? `<stop offset="${mid[0]}" style="stop-color:${color};stop-opacity:${mid[1]}"/>` : '')
  + `<stop offset="1" style="stop-color:${color};stop-opacity:0"/>`;
// Light fading out from (cx, cy) over r; mid: [offset, opacity] on the way.
export const rg = (id, cx, cy, r, color, o0 = 1, mid = null) =>
  `<radialGradient id="${id}@" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops(color, o0, mid)}</radialGradient>`;
// The same, fitted to whatever shape it fills.
export const rgo = (id, color, o0 = 1, mid = null) => `<radialGradient id="${id}@">${stops(color, o0, mid)}</radialGradient>`;
// A linear gradient through [[offset, colour, opacity?], …].
export const lg = (id, x1, y1, x2, y2, list) =>
  `<linearGradient id="${id}@" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">`
  + list.map(([o, c, a = 1]) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`).join('') + '</linearGradient>';
// The night sky, top to bottom.
export const sky = (id, y1, y2) => lg(id, 0, y1, 0, y2, [[0, 'var(--sky-top)'], [0.55, 'var(--sky-mid)'], [1, 'var(--sky-low)']]);

// A star for each of a chapter's first nine levels (the tenth is its Full
// Moon): the constellation's own stars in the order its lines first reach
// them. A sign with fewer than nine gets small stars halfway along its
// longest lines. stars: { x, y (0-1), minor }; levels: the star for each level.
const levelCache = new Map();
export const levelStars = signId => {
  if (levelCache.has(signId)) return levelCache.get(signId);
  const c = CONSTELLATIONS[signId];
  const stars = c.stars.map(([x, y]) => ({ x, y, minor: false }));
  const lines = c.lines.map(l => [...l]);
  const order = [];
  for (const [a, b] of lines) for (const i of [a, b]) if (!order.includes(i)) order.push(i);
  stars.forEach((_, i) => { if (!order.includes(i)) order.push(i); });
  while (order.length < 9) {
    let best = 0, bl = -1;
    lines.forEach(([a, b], i) => { const d = Math.hypot(stars[a].x - stars[b].x, stars[a].y - stars[b].y); if (d > bl) { bl = d; best = i; } });
    const [a, b] = lines[best], m = stars.length;
    stars.push({ x: (stars[a].x + stars[b].x) / 2, y: (stars[a].y + stars[b].y) / 2, minor: true });
    lines.splice(best, 1, [a, m], [m, b]);
    order.splice(Math.min(order.indexOf(a), order.indexOf(b)) + 1, 0, m);
  }
  const out = { stars, lines, levels: order.slice(0, 9) };
  levelCache.set(signId, out);
  return out;
};

let uid = 0;
// A drawing's '@'s made unique on the page.
export const uniq = svg => svg.replaceAll('@', `-a${++uid}`);

// ---- A waxing moon (the Moon Tasks' cards) ----
// Its lit part, lit on the right, k of its face lit: the terminator is a
// half-ellipse of x-radius r·|1 - 2k|, which lights exactly k of the disc.
const lit = (cx, cy, r, k) => {
  k = Math.max(0, Math.min(1, k));
  if (k < 0.004) return `M${r2(cx)} ${r2(cy - r)}Z`;
  if (k > 0.996) return circ(cx, cy, r);
  const rx = Math.max(0.01, r * Math.abs(1 - 2 * k));
  return `M${r2(cx)} ${r2(cy - r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(cx)} ${r2(cy + r)}A${r2(rx)} ${r2(r)} 0 0 ${k < 0.5 ? 0 : 1} ${r2(cx)} ${r2(cy - r)}Z`;
};
const CRATERS = [[-0.34, -0.22, 0.2], [0.26, 0.12, 0.24], [0.02, 0.5, 0.13], [0.42, -0.4, 0.11], [-0.3, 0.38, 0.1], [0.08, -0.5, 0.08]];
// Its dark disc, its lit part, craters on the lit part, a rim (styled by .mn-* in css/style.css).
export const moon = (cx, cy, r, k) => `<g class="mn"><clipPath id="mnc@"><path d="${lit(cx, cy, r, k)}"/></clipPath>`
  + `<circle class="mn-dk" cx="${cx}" cy="${cy}" r="${r}"/><path class="mn-lt" d="${lit(cx, cy, r, k)}"/>`
  + `<path class="mn-cr" clip-path="url(#mnc@)" d="${CRATERS.map(([x, y, c]) => circ(cx + x * r, cy + y * r, c * r)).join('')}"/><circle class="mn-rim" cx="${cx}" cy="${cy}" r="${r}"/></g>`;

// A heart, s wide, centred at (x, y).
export const heart = (x, y, s) => {
  const k = s / 17, P = (px, py) => `${r2(x + (px - 12) * k)} ${r2(y + (py - 13) * k)}`;
  return `M${P(12, 20.5)}C${P(8, 18)} ${P(3.5, 14.2)} ${P(3.5, 9.2)}A${r2(4.6 * k)} ${r2(4.6 * k)} 0 0 1 ${P(12, 6.6)}A${r2(4.6 * k)} ${r2(4.6 * k)} 0 0 1 ${P(20.5, 9.2)}C${P(20.5, 14.2)} ${P(16, 18)} ${P(12, 20.5)}Z`;
};
