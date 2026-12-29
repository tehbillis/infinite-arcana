// Witch's bakery: iced biscuits, sweets and little cakes.
// Shapes are lists of points, so that a border can be piped along any of them.
import { beaten } from '../paint.js';

const TAU = Math.PI * 2;
const at = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

/* ---------- shapes ---------- */
// Reads absolute M, L, Q and C into closely spaced points.
function trace(d) {
  const out = [];
  let from = [0, 0];
  for (const [, letter, rest] of d.matchAll(/([MLQC])([^MLQCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) || []).map(Number), step = { M: 2, L: 2, Q: 4, C: 6 }[letter];
    for (let i = 0; i < n.length; i += step) {
      const p = [from];
      for (let j = 0; j < step; j += 2) p.push([n[i + j], n[i + j + 1]]);
      const to = p[p.length - 1];
      if (letter === 'M') out.push(to);
      else for (let s = 1; s <= 24; s++) {
        const t = s / 24, u = 1 - t;
        const w = letter === 'L' ? [u, t] : letter === 'Q' ? [u * u, 2 * u * t, t * t] : [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
        out.push([0, 1].map(axis => w.reduce((sum, k, q) => sum + k * p[q][axis], 0)));
      }
      from = to;
    }
  }
  return out;
}
const arc = (cx, cy, r, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => at(cx, cy, r, a0 + ((a1 - a0) * i) / n));
const ring = (cx, cy, r) => arc(cx, cy, r, 0, TAU, 72).slice(0, -1);
const spiral = (cx, cy, r0, r1, a0, turns) => Array.from({ length: 70 }, (_, i) => at(cx, cy, r0 + ((r1 - r0) * i) / 69, a0 + (turns * TAU * i) / 69));
const move = (pts, dx, dy, turn = 0, size = 1) => pts.map(([x, y]) => [dx + size * (x * Math.cos(turn) - y * Math.sin(turn)), dy + size * (x * Math.sin(turn) + y * Math.cos(turn))]);
const mirror = pts => pts.map(([x, y]) => [-x, y]);
function starPts(cx, cy, points, outer, inner, turn = 0) { // with soft corners
  const corner = Array.from({ length: points * 2 }, (_, i) => at(cx, cy, i % 2 ? inner : outer, turn - Math.PI / 2 + (i * Math.PI) / points));
  return round(corner, 0.24);
}
function round(corners, k) {
  const n = corners.length, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], out = [];
  corners.forEach((c, i) => {
    const a = mix(c, corners[(i + n - 1) % n], k), b = mix(c, corners[(i + 1) % n], k);
    for (let s = 0; s <= 8; s++) out.push(mix(mix(a, c, s / 8), mix(c, b, s / 8), s / 8));
  });
  return out;
}
function path(pts, closed = true) {
  const p = new Path2D();
  pts.forEach(([x, y]) => p.lineTo(x, y));
  if (closed) p.closePath();
  return p;
}
const join = (...lists) => { const p = new Path2D(); lists.forEach(l => p.addPath(path(l))); return p; };
const normal = (pts, i, closed) => {
  const n = pts.length, a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [-dy / l, dx / l];
};
function spaced(pts, count, closed = true) {
  const all = closed ? [...pts, pts[0]] : pts, far = [0];
  for (let i = 1; i < all.length; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const total = far[far.length - 1];
  return Array.from({ length: count }, (_, i) => {
    const want = (total * i) / (closed ? count : count - 1);
    let j = 1;
    while (j < far.length - 1 && far[j] < want) j++;
    const t = (want - far[j - 1]) / (far[j] - far[j - 1] || 1);
    return [all[j - 1][0] + (all[j][0] - all[j - 1][0]) * t, all[j - 1][1] + (all[j][1] - all[j - 1][1]) * t];
  });
}
// A band along a line whose width is a function of how far along it is.
function band(pts, width) {
  const left = [], right = [];
  pts.forEach((p, i) => {
    const [x, y] = normal(pts, i, false), w = width(i / (pts.length - 1)) / 2;
    left.push([p[0] + x * w, p[1] + y * w]); right.unshift([p[0] - x * w, p[1] - y * w]);
  });
  return [...left, ...right];
}

/* ---------- ingredients ---------- */
const LEMON = { light: '#fff88f', base: '#ffe02c', dark: '#fbbb06', deep: '#c87a00', pale: '#fffbd0' };
const BLUE = { light: '#8fe3ff', base: '#2b9dff', dark: '#1363e4', deep: '#0a3299', pale: '#d9f6ff' };
const GREEN = { light: '#a6f9a4', base: '#33d268', dark: '#0c9f4c', deep: '#045a34', pale: '#dcffd8' };
const RED = { light: '#ff8c8c', base: '#f42d3f', dark: '#cb0f30', deep: '#78041f', pale: '#ffd9d9' };
const ORANGE = { light: '#ffb45a', base: '#ff7a12', dark: '#e54f00', deep: '#942900', pale: '#ffe2c0' };
const PURPLE = { light: '#d6a4ff', base: '#9a48f2', dark: '#6c22d0', deep: '#38088a', pale: '#f0dcff' };
const WHITE = { light: '#ffffff', base: '#fffaf0', dark: '#f6e4dc', deep: '#c99c9c', pale: '#ffffff' };
const VANILLA = { light: '#fffaea', base: '#ffeec9', dark: '#f3cf98', deep: '#b57a45', pale: '#ffffff' };
const TOFFEE = { light: '#ffcf86', base: '#ec9a42', dark: '#c97024', deep: '#8f430f', pale: '#fff0d0' };
const CARAMEL = { light: '#ffc37a', base: '#d98a3d', dark: '#ab5c20', deep: '#6b310c', pale: '#ffe5bd' };
const COCOA = { light: '#a06a58', base: '#6b3c33', dark: '#472421', deep: '#200c10', pale: '#d9a994' };
const GOLD = { light: '#fff3b0', base: '#f7c64b', dark: '#d18f1c', deep: '#7e4a06', pale: '#fffbe0' };
const PINK = { light: '#ffd3e6', base: '#ff94c0', dark: '#e8609a', deep: '#94275c', pale: '#fff0f7' };
const GREY = { light: '#f1eef9', base: '#c3bcd6', dark: '#9389ae', deep: '#4f456e', pale: '#ffffff' };
const LEAF = { light: '#8fce7a', base: '#3f9450', dark: '#23663d', deep: '#0c3325', pale: '#d6f5c6' };
const BERRY = { pale: '#d6c8ff', light: '#6d55ac', base: '#3a2670', dark: '#1a0e3c' };
const CHOCOLATE = '#3d1526';

const scaleOf = ctx => { const t = ctx.getTransform(); return Math.hypot(t.a, t.b); };
const shade = (ctx, colour, dx, dy, blur) => {
  const k = scaleOf(ctx);
  ctx.shadowColor = colour; ctx.shadowBlur = blur * k; ctx.shadowOffsetX = dx * k; ctx.shadowOffsetY = dy * k;
};
const noShade = ctx => { ctx.shadowColor = 'transparent'; };
const slant = (ctx, r, ...colours) => {
  const g = ctx.createLinearGradient(-r * 0.55, -r, r * 0.55, r);
  colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
  return g;
};
const ball = (ctx, x, y, r, t) => {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, r * 0.05, x, y, r * 1.08);
  g.addColorStop(0, t.pale); g.addColorStop(0.32, t.light); g.addColorStop(0.68, t.base); g.addColorStop(1, t.dark);
  return g;
};
const within = (ctx, shape, paint) => { ctx.save(); ctx.clip(shape); paint(); ctx.restore(); };
const disc = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const egg = (ctx, x, y, rx, ry, turn, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill(); };

// Soft light or shade that creeps in from a shape's edge. The mask is drawn far off
// to one side and only its shadow falls here, so no hard fringe is left.
function creep(ctx, shape, colour, dx, dy, blur) {
  const t = ctx.getTransform(), k = scaleOf(ctx), away = 400, hole = new Path2D();
  hole.rect(-150, -150, 300, 300); hole.addPath(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.shadowColor = colour; ctx.shadowBlur = blur * k;
  ctx.shadowOffsetX = away * t.a + dx * k; ctx.shadowOffsetY = away * t.b + dy * k;
  ctx.translate(-away, 0);
  ctx.fillStyle = '#000';
  ctx.fill(hole, 'evenodd');
  ctx.restore();
}

// The biscuit under the icing: only a thin line of dark chocolate shows round it.
function bake(ctx, shape, line = 2) {
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  shade(ctx, 'rgba(8, 0, 24, 0.65)', 0, 2.2, 4);
  ctx.strokeStyle = ctx.fillStyle = CHOCOLATE; ctx.lineWidth = line * 2; ctx.stroke(shape); ctx.fill(shape);
  ctx.restore();
}

// Thick flooded icing: domed at the edges, with a wet rim of light.
function flood(ctx, pts, t, r = 44, thick = 1) {
  const shape = pts instanceof Path2D ? pts : path(pts);
  ctx.save();
  ctx.fillStyle = slant(ctx, r, t.light, t.base, t.base, t.dark); ctx.fill(shape);
  creep(ctx, shape, t.deep, -2.4 * thick, -3.2 * thick, 7 * thick);
  creep(ctx, shape, t.light, -0.7 * thick, -0.9 * thick, 0.8 * thick);
  creep(ctx, shape, t.dark, -1.5 * thick, -1.9 * thick, 1.6 * thick);
  creep(ctx, shape, 'rgba(255, 255, 255, 0.95)', 1.3 * thick, 1.6 * thick, 1.8 * thick);
  ctx.restore();
}
// A raised piece of icing that sits on top of something else.
function raised(ctx, pts, t, r = 20, thick = 0.5) {
  const shape = path(pts);
  ctx.save();
  shade(ctx, 'rgba(50, 10, 20, 0.6)', 0.7, 1.4, 1.6);
  ctx.fillStyle = t.base; ctx.fill(shape);
  ctx.restore();
  flood(ctx, shape, t, r, thick);
}
// A bright wet reflection, tapering to nothing at both ends.
function shine(ctx, pts, wide, strength = 0.9) {
  ctx.fillStyle = `rgba(255, 255, 255, ${strength})`;
  ctx.fill(path(band(pts, t => wide * Math.sin(Math.PI * t) ** 0.6)));
}
// Icing squeezed from a bag, with a round back that catches the light.
function pipe(ctx, pts, wide, t, closed = false) {
  const shape = path(pts, closed);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  shade(ctx, 'rgba(50, 10, 20, 0.6)', 0.5, 1.2, 1.4);
  ctx.strokeStyle = t.dark; ctx.lineWidth = wide; ctx.stroke(shape);
  noShade(ctx);
  ctx.translate(-wide * 0.07, -wide * 0.1); ctx.strokeStyle = t.base; ctx.lineWidth = wide * 0.72; ctx.stroke(shape);
  ctx.translate(-wide * 0.08, -wide * 0.11); ctx.strokeStyle = t.light; ctx.lineWidth = wide * 0.38; ctx.stroke(shape);
  ctx.restore();
}
function pearl(ctx, x, y, r, t = WHITE) {
  ctx.save();
  shade(ctx, 'rgba(50, 10, 20, 0.65)', r * 0.15, r * 0.35, r * 0.6);
  disc(ctx, x, y, r, t.dark);
  noShade(ctx);
  disc(ctx, x, y, r, ball(ctx, x, y, r, t));
  egg(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.2, -0.6, '#fff');
  ctx.restore();
}
const pearls = (ctx, pts, r, t) => pts.forEach(([x, y], i) => pearl(ctx, x, y, typeof r === 'function' ? r(i / Math.max(1, pts.length - 1)) : r, t));
function sprinkle(ctx, x, y, turn, t, size = 1) {
  const end = 2.6 * size, dx = Math.cos(turn) * end, dy = Math.sin(turn) * end;
  pipe(ctx, [[x - dx, y - dy], [x + dx, y + dy]], 3 * size, t);
}
// Coarse sugar, scattered evenly but not in rows, the same way every time.
function sand(ctx, shape, count, colours, size = 1, box = 46) {
  within(ctx, shape, () => {
    for (let i = 1; i <= count; i++) {
      const x = ((i * 0.7548777) % 1) * box * 2 - box, y = ((i * 0.5698403) % 1) * box * 2 - box, s = size * (0.7 + ((i * 0.381966) % 1) * 0.6);
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * 2.4);
      ctx.fillStyle = 'rgba(40, 0, 40, 0.22)'; ctx.fillRect(-s + 0.3, -s + 0.5, s * 2, s * 2);
      ctx.fillStyle = colours[i % colours.length]; ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.restore();
    }
  });
}
function iceStar(ctx, x, y, r, t = WHITE, turn = 0, line = 1.4) {
  const pts = starPts(x, y, 5, r, r * 0.56, turn);
  bake(ctx, path(pts), line);
  flood(ctx, pts, t, r, Math.min(0.6, r / 22));
}

/* ---------- kinds ---------- */
// A crescent with round tips, each tip a small circle touching both curves.
function crescent([ox, oy, R], [ix, iy, r], tip) {
  const dx = ix - ox, dy = iy - oy, d = Math.hypot(dx, dy), a = (d * d + (R - tip) ** 2 - (r + tip) ** 2) / (2 * d), h = Math.sqrt((R - tip) ** 2 - a * a);
  const tips = [1, -1].map(s => [ox + (a * dx - s * h * dy) / d, oy + (a * dy + s * h * dx) / d]);
  const angle = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]), wrap = (from, to, way) => { while ((to - from) * way < 0) to += way * TAU; return to; };
  const [low, high] = tips, o = [ox, oy], i = [ix, iy];
  const a0 = angle(o, low), a1 = wrap(a0, angle(o, high), 1), b0 = angle(high, i), b1 = angle(i, high), c1 = wrap(b1, angle(i, low), -1), e0 = angle(low, i);
  return [...arc(ox, oy, R, a0, a1, 90), ...arc(...high, tip, a1, wrap(a1, b0, 1), 14), ...arc(ix, iy, r, b1, c1, 70), ...arc(...low, tip, e0, wrap(e0, a0, 1), 14)];
}
function moon(ctx) {
  const pts = crescent([-1, 1, 42], [15, -10, 28], 3.6), shape = path(pts);
  bake(ctx, shape);
  flood(ctx, pts, LEMON);
  shine(ctx, arc(-1, 1, 37.4, 3.5, 4.55), 3.2);
  within(ctx, shape, () => {
    pipe(ctx, trace('M-28 14 C-31.5 0 -28 -14 -22 -20 C-17 -24 -13.5 -19 -17.5 -16.5'), 3.2, WHITE);
    pipe(ctx, [...spiral(-19, 14, 1.5, 10.5, Math.PI / 2 + 1.75 * TAU, -1.75), ...trace('M-19 24.5 C-7 24.5 5 35 19 28 C26 24 24 17.5 19.5 19.5')], 3.5, WHITE);
  });
  [[-16.5, -28, 2.1], [-31.5, 20, 2.3], [-23, 31, 2.8], [-10, 36.5, 2.5], [31, 21.5, 1.9]].forEach(p => pearl(ctx, ...p));
  iceStar(ctx, 21, -11, 13, { ...LEMON, light: '#fffef0', base: '#fff6b8', dark: '#ffe36a', deep: '#eeb030' }, 0.2);
  pearl(ctx, 21, -10.5, 2.5);
}

function shard(ctx, pts, t) {
  const [bl, br, r, tip, l] = pts, mid = k => [bl[0] + (br[0] - bl[0]) * k, bl[1] + (br[1] - bl[1]) * k], top = k => [l[0] + (r[0] - l[0]) * k, l[1] + (r[1] - l[1]) * k];
  const lift = ([x, y], k) => [x + (bl[0] - l[0]) * k, y + (bl[1] - l[1]) * k], shape = path(pts);
  const il = lift(top(0.3), 0.12), ir = lift(top(0.74), 0.12);
  const face = (list, c) => { ctx.fillStyle = c; ctx.fill(path(list)); };
  ctx.save();
  face(pts, t.base);
  within(ctx, shape, () => {
    face([bl, mid(0.3), il, l], t.light);
    face([mid(0.74), br, r, ir], t.dark);
    face([l, il, tip], t.pale);
    face([il, ir, tip], t.light);
    face([ir, r, tip], t.base);
    const g = ctx.createLinearGradient(...mid(0.5), ...top(0.5));
    g.addColorStop(0, t.deep); g.addColorStop(0.5, 'rgba(20, 60, 200, 0)'); ctx.globalAlpha = 0.65; ctx.fillStyle = g; ctx.fill(shape); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(235, 252, 255, 0.85)'; ctx.lineWidth = 0.9; ctx.lineJoin = 'round';
    [[mid(0.3), il, tip, ir, mid(0.74)], [l, il, ir, r]].forEach(list => ctx.stroke(path(list, false)));
  });
  creep(ctx, shape, t.deep, -1, -1.2, 2.2);
  creep(ctx, shape, '#fff', 0.9, 1, 1);
  ctx.restore();
}
function crystal(ctx) {
  const tall = (w, h) => [[-w * 0.72, 0], [w * 0.72, 0], [w, -h * 0.68], [0.12 * w, -h], [-w, -h * 0.72]];
  const left = move(tall(12, 63), -9, 35, -0.62), right = move(tall(12, 57), 9, 35, 0.66), mid = move(tall(15.5, 78), 0, 35);
  const base = trace('M-23 33 C-23 22 23 22 23 33 C23 43 -23 43 -23 33');
  bake(ctx, join(left, right, mid, base));
  shard(ctx, left, BLUE); shard(ctx, right, BLUE);
  const sugar = ['#fff', '#d8f5ff', '#a8e2ff'];
  const crust = (w, h, x, turn) => path(move([[-w, 0], [w, 0], [w, -h], [w * 0.4, -h * 0.7], [0, -h * 1.05], [-w * 0.5, -h * 0.75], [-w, -h * 0.95]], x, 35, turn));
  const coat = (pts, shape, n) => within(ctx, path(pts), () => sand(ctx, shape, n, sugar, 0.85));
  coat(left, crust(12, 24, -9, -0.62), 1100); coat(right, crust(12, 23, 9, 0.66), 1100);
  shine(ctx, move([[-7, -38], [-6, -22]], -9, 35, -0.62), 2); shine(ctx, move([[-7, -34], [-6, -20]], 9, 35, 0.66), 2);
  ctx.save(); shade(ctx, 'rgba(4, 16, 80, 0.75)', 0, 0, 4); ctx.fillStyle = BLUE.deep; ctx.fill(path(mid)); ctx.restore();
  shard(ctx, mid, BLUE);
  coat(mid, crust(15.5, 20, 0, 0), 1100);
  shine(ctx, [[-3, -14], [-3, 8]], 3);
  // Whipped sugar at the foot, piped in shells.
  [[-20, 32, 5.5], [20, 32, 5.5], [-11, 35.5, 6.8], [11, 35.5, 6.8], [0, 36, 7.8]].forEach(p => pearl(ctx, ...p, { light: '#e4f8ff', base: '#a5ddff', dark: '#5aa5f0', deep: '#1c4fae', pale: '#fff' }));
}

function potion(ctx) {
  const pts = trace('M-10 -27 L-10 -13 C-10 -3 -41 14 -41 29 C-41 38 -35 42 -27 42 L27 42 C35 42 41 38 41 29 C41 14 10 -3 10 -13 L10 -27 Q0 -29 -10 -27'), shape = path(pts);
  const cork = trace('M-9 -28 L-11 -40 Q-11 -44 -7 -44 L7 -44 Q11 -44 11 -40 L9 -28 Q0 -26 -9 -28');
  bake(ctx, join(pts, cork));
  flood(ctx, cork, CARAMEL, 40, 0.6);
  [[-5, -38], [2, -35], [6, -40], [-2, -41]].forEach(([x, y]) => egg(ctx, x, y, 1.3, 0.9, 0.4, 'rgba(95, 42, 10, 0.6)'));
  flood(ctx, pts, { ...GREEN, light: '#d4ffc9', base: '#8df09a', dark: '#4fd67f' });
  const wave = 'M-46 14 C-36 7 -27 7 -17 13 C-7 19 4 19 14 12 C24 6 36 7 46 14';
  within(ctx, shape, () => {
    const liquid = path(trace(`${wave} L46 60 L-46 60 L-46 14`));
    ctx.fillStyle = slant(ctx, 40, '#4fe07a', GREEN.base, GREEN.dark); ctx.fill(liquid);
    creep(ctx, shape, GREEN.deep, -2.4, -3.4, 7);
    creep(ctx, shape, '#8bf5a6', -0.8, -1, 0.9); creep(ctx, shape, GREEN.dark, -1.7, -2, 1.5);
    creep(ctx, shape, 'rgba(255, 255, 255, 0.95)', 1.3, 1.6, 1.7);
    pipe(ctx, trace(wave), 4, WHITE);
  });
  const pale = { ...GREEN, pale: '#fff', light: '#e6ffdf', base: '#aef7ac', dark: '#5ed47f' };
  [[-19, 30, 5.6], [2, 27, 4], [15, 32.5, 6.5], [-4, 36, 2.8], [27, 23, 3], [-30, 24, 2.7]].forEach(p => pearl(ctx, ...p, pale));
  shine(ctx, trace('M-6.5 -17 C-6 -5 -18 0 -28 9'), 3.2);
  pipe(ctx, trace('M-13 -25 Q0 -21 13 -25'), 6.5, WHITE);
}

function mushroom(ctx) {
  const cap = trace('M-43 3 C-44 -23 -25 -44 0 -44 C25 -44 44 -23 43 3 C43 12 34 13 31 7 C29 4 25 5 24 9 C22 18 11 18 9 10 C8 6 3 6 2 9 C0 15 -9 14 -11 8 C-12 5 -17 5 -18 9 C-20 18 -30 16 -31 9 C-33 5 -35 10 -38 9 C-41 8 -43 6 -43 3');
  const cup = trace('M-27 6 L-19 40 Q-18 43 -14 43 L14 43 Q18 43 19 40 L27 6 L-27 6'), cupShape = path(cup);
  bake(ctx, join(cap, cup));
  ctx.fillStyle = VANILLA.base; ctx.fill(cupShape);
  within(ctx, cupShape, () => { // a pleated paper case
    for (let i = -4; i < 4; i++) {
      const a = i * 7.2, b = a + 7.2, k = 0.66;
      ctx.fillStyle = i % 2 ? '#fff6df' : '#f7c9b0'; ctx.fill(path([[a, 4], [b, 4], [b * k, 45], [a * k, 45]]));
      ctx.fillStyle = i % 2 ? 'rgba(180, 90, 60, 0.28)' : 'rgba(150, 50, 40, 0.35)'; ctx.fill(path([[a + 4.5, 4], [b, 4], [b * k, 45], [(a + 4.5) * k, 45]]));
    }
    const g = ctx.createLinearGradient(-24, 0, 26, 0);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.35)'); g.addColorStop(0.5, 'rgba(255, 255, 255, 0)'); g.addColorStop(1, 'rgba(120, 30, 20, 0.5)');
    ctx.fillStyle = g; ctx.fillRect(-40, 0, 80, 60);
    ctx.save(); shade(ctx, 'rgba(90, 10, 20, 0.9)', 0, 4, 5); ctx.fillStyle = RED.deep; ctx.fill(path(cap)); ctx.restore();
  });
  pipe(ctx, trace('M-18 40.5 L18 40.5'), 3.2, VANILLA);
  flood(ctx, cap, RED, 40, 1.15);
  const spot = (x, y, rx, ry, turn) => raised(ctx, move(ring(0, 0, 1).map(([u, v]) => [u * rx, v * ry]), x, y, turn), WHITE, 30, Math.min(0.75, ry / 13));
  spot(1, -24, 11.5, 10, 0); spot(-26, -10, 8, 9, 0.35); spot(27, -11, 7.5, 9, -0.35); spot(-2, 0, 5.5, 4.5, 0); spot(-14, -37, 4, 2.8, -0.4); spot(18, -34, 4, 3, 0.5);
  shine(ctx, trace('M-37 -12 C-35 -24 -29 -32 -22 -36'), 3.4);
  [[-13, -10, 0.5], [12, -5, -0.6], [15, -21, 1.2], [-16, -23, -0.9], [33, 1, 1], [-35, 3, 0.3]].forEach(([x, y, a]) => sprinkle(ctx, x, y, a, { ...PINK, base: '#ffc2d2', light: '#fff0f3' }, 0.72));
}

function candle(ctx) {
  const side = trace('M-39 11 C-39 1 39 1 39 11 L39 32 C39 43 -39 43 -39 32 L-39 11');
  const stick = trace('M-9 -13 Q0 -16 9 -13 L9 11 Q0 14 -9 11 L-9 -13');
  const flame = trace('M2 -44 C4 -36 14 -32 13 -23 C12 -15 6 -12 0 -12 C-7 -12 -13 -16 -13 -23 C-13 -31 0 -34 2 -44');
  bake(ctx, join(side, stick, flame));
  // Sponge below, thick orange icing poured over it.
  flood(ctx, side, { ...ORANGE, light: '#ffd596', base: '#ffb050', dark: '#ee8424' }, 40);
  within(ctx, path(side), () => { [[-34, 31], [-13, 36], [-9, 31], [9, 34], [13, 30], [35, 30], [31, 34]].forEach(([x, y]) => egg(ctx, x, y, 1.5, 1, 0.3, 'rgba(130, 60, 15, 0.55)')); });
  const pour = trace('M-39 11 C-39 1 39 1 39 11 L39 26 C38 33 30 33 29 27 C28 23 23 23 22 28 C21 36 9 36 8 29 C7 24 1 24 0 28 C-1 34 -10 34 -11 28 C-12 24 -17 24 -18 29 C-19 37 -30 36 -31 28 C-32 25 -34 30 -37 28 C-39 27 -39 24 -39 11');
  raised(ctx, pour, ORANGE, 34, 1);
  const top = move(ring(0, 0, 1).map(([x, y]) => [x * 35, y * 6.5]), 0, 10.5);
  within(ctx, path(pour), () => { ctx.save(); ctx.fillStyle = slant(ctx, 40, '#ffc680', '#ff9838', '#ff7f1c'); ctx.fill(path(top)); ctx.restore(); });
  creep(ctx, path(top), 'rgba(255, 255, 255, 0.8)', 0.6, 0.9, 1);
  egg(ctx, 2, 12, 12, 3, 0, 'rgba(150, 40, 0, 0.55)');
  shine(ctx, [[-33.5, 17], [-33, 24]], 2.4);
  // Candle, wound with white.
  flood(ctx, stick, ORANGE, 24, 0.6);
  within(ctx, path(stick), () => { [-13, -5, 3, 11].forEach(y => pipe(ctx, [[-12, y + 4], [12, y - 4]], 2.6, WHITE)); });
  creep(ctx, path(stick), 'rgba(120, 30, 0, 0.6)', -1.6, 0, 2.5);
  shine(ctx, [[-5.4, -10], [-5.4, 7]], 2, 0.75);
  flood(ctx, flame, { ...ORANGE, light: '#ffa63a', base: '#ff7410', dark: '#f04e00' }, 30, 0.6);
  raised(ctx, trace('M0.5 -32 C2 -28 6.5 -26 6 -21 C5.5 -17 2 -15.5 0 -15.5 C-3 -15.5 -6 -17 -6 -21 C-6 -25 0 -27 0.5 -32'), { ...LEMON, light: '#fffbe0', base: '#ffe486', dark: '#ffc04a', deep: '#f08a10' }, 26, 0.35);
  pearls(ctx, [-34, -25.5, -17, -8.5, 0, 8.5, 17, 25.5, 34].map(x => [x, 42 - (x * x) / 190]), 4, WHITE);
}

function eye(ctx) {
  const lid = trace('M-44 9 C-27 -25 27 -25 44 9 C27 45 -27 45 -44 9'), lash = trace('M-5 4 C-6 -6 -6 -14 0 -19 C6 -14 6 -6 5 4 L-5 4');
  const lashes = [[-30, -5, -0.85, 0.9], [-16, -14, -0.42, 1.08], [0, -18, 0, 1.25], [16, -14, 0.42, 1.08], [30, -5, 0.85, 0.9]].map(([x, y, turn, size]) => move(lash, x, y, turn, size));
  bake(ctx, join(lid, ...lashes));
  lashes.forEach(pts => { flood(ctx, pts, PURPLE, 34, 0.6); });
  lashes.forEach(pts => { const [x, y] = pts[24], [u, v] = [pts[0], pts[48]].reduce((s, p) => [s[0] + p[0] / 2, s[1] + p[1] / 2], [0, 0]); pearl(ctx, x + (u - x) * 0.42, y + (v - y) * 0.42, 2.2); });
  raised(ctx, lid, PURPLE, 34, 1);
  const white = trace('M-33 10 C-18 -13 18 -13 33 10 C18 32 -18 32 -33 10'), shape = path(white);
  ctx.fillStyle = WHITE.base; ctx.fill(shape);
  creep(ctx, shape, '#c9a8e8', 1.5, 4, 5);
  within(ctx, shape, () => {
    disc(ctx, 0, 9.5, 18, PURPLE.deep);
    const g = ctx.createRadialGradient(0, 16, 1, 0, 9.5, 17);
    g.addColorStop(0, '#f3c6ff'); g.addColorStop(0.45, '#b45cff'); g.addColorStop(1, '#6a1ed0');
    disc(ctx, 0, 9.5, 16.5, g);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(246, 214, 255, 0.7)'; ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) ctx.stroke(path([at(0, 9.5, 10, i * TAU / 14), at(0, 9.5, 14, i * TAU / 14 + 0.16)], false));
    disc(ctx, 0, 9.5, 8.6, '#210548');
  });
  pipe(ctx, white, 3, { ...PURPLE, light: '#fff', base: '#f0d8ff', dark: '#c08cf0' }, true);
  disc(ctx, -5.5, 3.5, 4.4, '#fff'); disc(ctx, 5, 14.5, 2, 'rgba(255, 255, 255, 0.9)');
  shine(ctx, trace('M-37 3 C-30 -8 -20 -13 -10 -15'), 2.6);
  pearls(ctx, [[-22, 29], [-11.5, 33.5], [0, 35], [11.5, 33.5], [22, 29]], 2.3, WHITE);
}

/* ---------- familiars ---------- */
function cat(ctx) {
  const head = trace('M-37 -8 C-39 -20 -40 -33 -37 -41 Q-35 -46 -30 -42 L-16 -32 C-6 -35 6 -35 16 -32 L30 -42 Q35 -46 37 -41 C40 -33 39 -20 37 -8 C37 11 20 20 0 20 C-20 20 -37 11 -37 -8');
  const trunk = trace('M-19 10 C-27 24 -27 43 -17 43 L17 43 C27 43 27 24 19 10 L-19 10');
  const tail = band(trace('M14 38 C32 45 43 36 40 25 C38 18 32 19 32 24'), t => 10 - 2 * t);
  const tip = ring(32, 23.5, 4.2);
  bake(ctx, join(head, trunk, tail, tip));
  flood(ctx, tail, COCOA, 40, 0.7); raised(ctx, tip, WHITE, 40, 0.5);
  flood(ctx, trunk, COCOA, 40, 0.8);
  raised(ctx, trace('M-10 18 L10 18 C13 28 8 36 0 36 C-8 36 -13 28 -10 18'), WHITE, 40, 0.6);
  [-10, 10].forEach(x => raised(ctx, move(ring(0, 0, 1).map(([u, v]) => [u * 8, v * 5]), x, 40), WHITE, 44, 0.5));
  raised(ctx, head, COCOA, 40, 1);
  [1, -1].forEach(s => {
    const ear = trace('M-31 -33.5 Q-30 -35 -28 -33 L-19.5 -26 C-24 -23 -28 -19 -30.5 -14.5 C-32.5 -21 -32.5 -28 -31 -33.5');
    raised(ctx, s > 0 ? ear : mirror(ear), PINK, 36, 0.5);
  });
  shine(ctx, trace('M-13 -29 C-6 -31 2 -31 8 -30'), 2.3, 0.8);
  // Muzzle, eyes, nose.
  raised(ctx, trace('M0 -1 C5 -1 14 1 14 8 C14 14 7 16 0 16 C-7 16 -14 14 -14 8 C-14 1 -5 -1 0 -1'), WHITE, 20, 0.6);
  [-17.5, 17.5].forEach(x => {
    ctx.save(); shade(ctx, 'rgba(20, 0, 10, 0.8)', 0, 1, 2); egg(ctx, x, -7, 10, 11, 0, '#1d0a0c'); ctx.restore();
    const g = ctx.createLinearGradient(0, -17, 0, 4); g.addColorStop(0, '#d8850c'); g.addColorStop(0.5, '#ffc531'); g.addColorStop(1, '#fff3a0');
    egg(ctx, x, -7, 8.6, 9.6, 0, g);
    egg(ctx, x * 0.96, -7.5, 5.4, 7.6, 0, '#1b080c');
    disc(ctx, x - 3, -11.5, 3.1, '#fff'); disc(ctx, x + 2.8, -3, 1.5, 'rgba(255, 255, 255, 0.9)');
    egg(ctx, x * 1.55, 6.5, 4.4, 2.7, 0, 'rgba(255, 130, 160, 0.65)');
  });
  raised(ctx, trace('M-4 2 Q0 0.5 4 2 C4.5 5 1.5 7 0 7.5 C-1.5 7 -4.5 5 -4 2'), PINK, 8, 0.35);
  ctx.save(); ctx.strokeStyle = '#6b3038'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  ctx.stroke(path(trace('M-6 9.5 C-5 13 -0.5 13 0 9 C0.5 13 5 13 6 9.5'), false)); ctx.restore();
  // A piped collar with a gold bell.
  pipe(ctx, trace('M-16 19.5 Q0 26 16 19.5'), 4.2, PINK);
  pearl(ctx, 0, 25, 4.6, GOLD); egg(ctx, 0, 26.5, 1.8, 0.9, 0, '#7e4a06');
  iceStar(ctx, 0, -23.5, 6.5, GOLD, 0, 0.9);
}

function owl(ctx) {
  const shape = trace('M-36 -40 Q-36 -46 -30 -43 C-20 -36 20 -36 30 -43 Q36 -46 36 -40 C35 -34 39 -20 39 0 C39 28 24 41 0 41 C-24 41 -39 28 -39 0 C-39 -20 -35 -34 -36 -40'), outline = path(shape);
  bake(ctx, outline);
  flood(ctx, shape, VANILLA);
  // Breast feathers in scallops, laid from the bottom up.
  within(ctx, outline, () => {
    [[35, 3], [28, 4], [21, 3]].forEach(([y, n]) => { for (let i = 0; i < n; i++) raised(ctx, trace('M-6 -6 L6 -6 C7 2 3 6 0 6 C-3 6 -7 2 -6 -6').map(([x, v]) => [x + (i - (n - 1) / 2) * 11, v + y]), y === 28 ? VANILLA : { ...TOFFEE, light: '#ffe0ae', base: '#ffc47c', dark: '#eaa050' }, 30, 0.4); });
  });
  const wing = trace('M-38 0 C-31 -2 -24 6 -23 16 C-22 26 -25 33 -30 34 C-37 27 -40 14 -38 0');
  [wing, mirror(wing)].forEach((w, i) => {
    raised(ctx, w, TOFFEE, 40, 0.7);
    const s = i ? -1 : 1;
    [[-31, 9], [-29.5, 17], [-28.5, 25]].forEach(([x, y]) => pipe(ctx, [[-4, -1.5], [0, 2], [4, -1.5]].map(([u, v]) => [s * (x + u), y + v]), 2.2, VANILLA));
  });
  // Caramel brow running into the ear tufts.
  raised(ctx, trace('M-34 -41 C-20 -33 20 -33 34 -41 C35 -30 24 -23 12 -22 C6 -21 3 -16 0 -11 C-3 -16 -6 -21 -12 -22 C-24 -23 -35 -30 -34 -41'), TOFFEE, 38, 0.8);
  [-16.5, 16.5].forEach(x => {
    for (let i = 0; i < 14; i++) pearl(ctx, ...at(x, -7, 14.6, (i * TAU) / 14), 3.3, WHITE);
    ctx.save(); disc(ctx, x, -7, 13.6, WHITE.base); ctx.restore();
    disc(ctx, x, -7, 11.3, '#6b310c');
    const g = ctx.createLinearGradient(0, -18, 0, 4); g.addColorStop(0, '#b55a10'); g.addColorStop(0.55, '#f5a52a'); g.addColorStop(1, '#ffe08a');
    disc(ctx, x, -7, 10, g); disc(ctx, x * 0.95, -7, 7.2, '#23090a');
    disc(ctx, x - 3.2, -10.5, 3.3, '#fff'); disc(ctx, x + 2.8, -3.5, 1.6, 'rgba(255, 255, 255, 0.9)');
  });
  raised(ctx, trace('M-5 -3 Q0 -7 5 -3 C5 3 2 8 0 10 C-2 8 -5 3 -5 -3'), { ...GOLD, base: '#ffb52e', dark: '#e58a10' }, 14, 0.45);
  shine(ctx, trace('M-28 -36 C-18 -31 -8 -30 2 -30'), 2.3, 0.8);
  iceStar(ctx, 0, -27, 5, WHITE, 0, 0.9);
  [-11, 11].forEach(x => [-4.5, 0, 4.5].forEach(d => pearl(ctx, x + d, 41.5 - Math.abs(d) * 0.2, 3, GOLD)));
}

/* ---------- specials ---------- */
// A blackberry-iced raven with a sugar star.
const PLUM = { light: '#8f7ae6', base: '#4a35a4', dark: '#2a1a70', deep: '#120640', pale: '#d6c8ff' };
const LILAC = { light: '#dcc0ff', base: '#a678f4', dark: '#7446cc', deep: '#3c1690', pale: '#f4e8ff' };
function raven(ctx, lift = 1) {
  const beat = d => trace(beaten(d, 8, lift));
  const tail = trace('M-18 13 L-42 24 Q-45 27 -39 30 Q-44 35 -39 38 L-8 32 Q-10 20 -18 13'), beak = trace('M34 -23 C41 -23 46 -18 46 -12 C42 -9 38 -9 33 -10 L34 -23');
  const trunk = trace('M-25 20 C-23 2 -8 -8 9 -12 C11 -29 26 -34 35 -26 C43 -18 40 -4 33 10 C25 29 4 38 -14 32 C-22 29 -26 26 -25 20');
  const wing = beat('M15 8 C11 -12 -6 -32 -26 -42 Q-32 -43 -30 -36 Q-29 -29 -24 -24 Q-34 -26 -38 -20 Q-36 -11 -25 -6 Q-34 -4 -34 4 C-21 17 4 20 15 8');
  bake(ctx, join(tail, trunk, beak, wing));
  flood(ctx, tail, PLUM, 40, 0.6);
  raised(ctx, beak, { ...GOLD, base: '#ffb52e', dark: '#e58a10' }, 14, 0.5);
  raised(ctx, trunk, PLUM, 40, 1);
  pipe(ctx, trunk, 2.2, LILAC, true);
  shine(ctx, trace('M14 -17 C17 -25 23 -28 30 -26'), 2.4, 0.8);
  raised(ctx, wing, LILAC, 40, 0.8);
  ['M5 4 Q-8 -18 -23 -34', 'M2 7 Q-14 -10 -31 -17', 'M0 11 Q-13 5 -28 4'].forEach(d => pipe(ctx, beat(d), 2.4, WHITE));
  disc(ctx, 27, -16, 6.4, '#1a0838'); disc(ctx, 27, -16, 5, '#ffc531'); disc(ctx, 27.8, -16, 3, '#1b080c'); disc(ctx, 25.4, -18, 1.7, '#fff');
  egg(ctx, 32, -5, 4, 2.6, 0, 'rgba(255, 130, 190, 0.75)');
  iceStar(ctx, 15, 22, 13, LEMON, 0, 1);
}

function comet(ctx) {
  // Three streamers of golden icing run out each way from a white star.
  const tail = trace('M0 -11 C10 -12 22 -15 37 -17 C33 -14 29 -10 27 -7.5 C33 -7 39 -4 44.5 0 C39 4 33 7 27 7.5 C29 10 33 14 37 17 C22 15 10 12 0 11'), both = [...tail, ...tail.map(([x, y]) => [-x, -y])];
  const star = starPts(0, 1, 5, 29.5, 16), g = ctx.createRadialGradient(0, 0, 8, 0, 0, 50);
  g.addColorStop(0, 'rgba(255, 240, 190, 0.65)'); g.addColorStop(1, 'rgba(255, 225, 150, 0)'); ctx.fillStyle = g; ctx.fillRect(-50, -50, 100, 100);
  return { both, star };
}
function paintComet(ctx, upright) {
  const { both, star } = comet(ctx), turn = pts => (upright ? pts.map(([x, y]) => [-y, x]) : pts), tails = turn(both);
  bake(ctx, path(tails));
  flood(ctx, tails, { ...GOLD, light: '#fff6c4', base: '#ffcb4a', dark: '#eda21e', deep: '#a05c08' }, 40, 0.5);
  [1, -1].forEach(s => {
    const side = d => turn(trace(d).map(([x, y]) => [s * x, y]));
    [['M12 0 L42 0', 6.4], ['M12 -9 Q23 -10.5 33 -15', 4.6], ['M12 9 Q23 10.5 33 15', 4.6]].forEach(([d, wide]) => raised(ctx, band(side(d), t => wide * (1 - 0.8 * t)), WHITE, 40, 0.3));
  });
  bake(ctx, path(star));
  flood(ctx, star, WHITE, 40, 1);
  pearl(ctx, 0, 1, 7, GOLD);
  for (let i = 0; i < 5; i++) pearl(ctx, ...at(0, 1, 18, -Math.PI / 2 + (i * TAU) / 5), 2.3, GOLD);
}
const cometRow = ctx => paintComet(ctx, false);
const cometCol = ctx => paintComet(ctx, true);

function bomb(ctx) {
  const scallops = Array.from({ length: 145 }, (_, i) => at(0, 0, 40.5 + 2.5 * Math.abs(Math.sin((i / 144) * 8 * TAU / 1)), (i / 144) * TAU)).slice(0, -1);
  bake(ctx, path(scallops));
  flood(ctx, scallops, WHITE, 42, 0.8);
  const well = path(ring(0, 0, 33));
  ctx.fillStyle = '#3b1d2c'; ctx.fill(well); creep(ctx, well, '#12040f', 1.5, 3, 4);
  for (let i = 0; i < 16; i++) pearl(ctx, ...at(0, 0, 37.2, (i * TAU) / 16), 2.7, GOLD);
  const full = ring(0, 0, 27.5), t = { light: '#fffef2', base: '#fff0c4', dark: '#f0cf8c', deep: '#b07a3a', pale: '#fff' };
  ctx.save(); shade(ctx, 'rgba(255, 226, 140, 0.95)', 0, 0, 7); disc(ctx, 0, 0, 27, t.base); ctx.restore();
  flood(ctx, full, t, 27, 1.3);
  [[8, -9, 6.5], [-9, 6, 7.5], [11, 10, 4.5], [-8, -14, 3.5], [2, 18, 3], [19, -1, 2.6]].forEach(([x, y, r]) => {
    const c = path(ring(x, y, r)); ctx.fillStyle = '#efcf90'; ctx.fill(c); creep(ctx, c, '#b98242', 1, 1.3, 2); creep(ctx, c, '#fffbe6', -0.6, -0.8, 0.7);
  });
  shine(ctx, arc(0, 0, 23, 3.5, 4.6), 3.2);
}

function prism(ctx) {
  // Six swirled petals, one of each icing, round a sugar pearl.
  const petal = trace('M-3 -6 C-17 -16 -16 -36 -1 -43 C4 -42 17 -33 13 -20 C11 -13 5 -9 3 -6 Q0 -4 -3 -6'), all = [RED, ORANGE, LEMON, GREEN, BLUE, PURPLE].map((t, i) => [move(petal, 0, 0, (i * TAU) / 6), t]);
  ctx.save(); const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 50); g.addColorStop(0, 'rgba(255, 255, 255, 0.7)'); g.addColorStop(1, 'rgba(255, 255, 255, 0)'); ctx.fillStyle = g; ctx.fillRect(-50, -50, 100, 100); ctx.restore();
  bake(ctx, join(ring(0, 0, 16), ...all.map(([p]) => p)));
  all.forEach(([pts, t], i) => {
    flood(ctx, pts, t, 60, 0.9);
    pipe(ctx, move(trace('M-1 -14 C-10 -22 -7 -34 1 -34 C7 -33 7 -25 2 -24.5'), 0, 0, (i * TAU) / 6), 2.6, WHITE);
  });
  for (let i = 0; i < 6; i++) pearl(ctx, ...at(0, 0, 13.5, (i * TAU) / 6), 3.2, GOLD);
  pearl(ctx, 0, 0, 11, WHITE);
}

/* ---------- obstacles ---------- */
function lace(ctx, pts, wide) { // a twisted cocoa lace
  const t = { light: '#e0a183', base: '#a05a45', dark: '#6b3029', deep: '#2b0d12' };
  ctx.save(); ctx.lineCap = 'round'; shade(ctx, 'rgba(8, 0, 24, 0.7)', 0, 1.5, 2.5); ctx.strokeStyle = '#2b0d12'; ctx.lineWidth = wide + 2.4; ctx.stroke(path(pts, false)); ctx.restore();
  pipe(ctx, pts, wide, t);
  const n = Math.round(pts.length / 5), marks = spaced(pts, n, false);
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(43, 13, 18, 0.75)'; ctx.lineWidth = 1.2;
  marks.slice(1, -1).forEach(([x, y], i) => { const [u, v] = normal(marks, i + 1, false), w = wide * 0.42; ctx.stroke(path([[x + u * w + v * 1.5, y + v * w - u * 1.5], [x - u * w - v * 1.5, y - v * w + u * 1.5]], false)); });
  ctx.restore();
}
function leaf(ctx, x, y, turn, size, t = LEAF) {
  const pts = move(trace('M0 0 C-8 -5 -8 -16 0 -23 C8 -16 8 -5 0 0'), x, y, turn, size);
  ctx.save(); ctx.strokeStyle = t.deep; ctx.lineWidth = 2; ctx.stroke(path(pts)); ctx.restore();
  raised(ctx, pts, t, 40, 0.5);
  pipe(ctx, move([[0, -3], [0, -17]], x, y, turn, size), 1.4, { ...t, dark: t.dark, base: t.light, light: t.pale });
}
function thorns(ctx) {
  ctx.save();
  ctx.scale(0.965, 0.965);
  const top = trace('M-47 -32 C-28 -44 -14 -30 2 -36 C18 -42 30 -36 46 -41'), side = trace('M33 -47 C42 -28 31 -14 37 0 C43 16 34 30 41 46');
  const low = trace('M47 33 C28 43 14 31 -2 37 C-18 42 -30 34 -46 41'), left = trace('M-34 47 C-42 28 -32 14 -37 0 C-42 -16 -33 -30 -40 -46');
  const spike = (x, y, turn, size = 1) => {
    const pts = move(trace('M-4 2 C-2 -2 -1 -7 1 -12 C2 -6 3 -2 5 2 Q0 4 -4 2'), x, y, turn, size);
    ctx.save(); ctx.strokeStyle = '#2b0d12'; ctx.lineWidth = 2; ctx.stroke(path(pts)); ctx.restore(); flood(ctx, pts, VANILLA, 40, 0.4);
  };
  spike(-17, -37, 0.2, 0.9); spike(14, -39, -0.3, 0.8); spike(-3, -31, 2.9, 0.9); spike(36, -18, -1.4, 0.9); spike(40, 12, 1.5, 0.75);
  spike(17, 38, 3.1, 0.85); spike(-14, 39, 3.4, 0.75); spike(4, 32, 0.2, 0.9); spike(-37, 17, 1.7, 0.9); spike(-40, -9, -1.5, 0.8);
  lace(ctx, top, 6.5); lace(ctx, side, 6.5); lace(ctx, low, 6.5); lace(ctx, left, 6.5);
  // Lap two corners the other way, so the frame is woven.
  [[top, 24, -50], [low, -50, 24]].forEach(([l, x, y]) => { const corner = new Path2D(); corner.rect(x, y, 26, 26); within(ctx, corner, () => lace(ctx, l, 6.5)); });
  leaf(ctx, -34, -36, -0.7, 0.55); leaf(ctx, -34, -36, 1.9, 0.6); leaf(ctx, 37, 38, 2.3, 0.55); leaf(ctx, 37, 38, -1.2, 0.6);
  [[-37, -39], [-31, -36], [-36, -32], [36, 41], [40, 36], [34, 35]].forEach(([x, y]) => { disc(ctx, x, y, 4.2, '#0c0620'); pearl(ctx, x, y, 3.6, BERRY); });
  ctx.restore();
}

const pane = k => trace(`M${-k} -30 Q${-k} ${-k} -30 ${-k} L30 ${-k} Q${k} ${-k} ${k} -30 L${k} 30 Q${k} ${k} 30 ${k} L-30 ${k} Q${-k} ${k} ${-k} 30 L${-k} -30`);
function shell(ctx, layers) {
  const pts = pane(43), shape = path(pts), whole = layers > 1;
  const g = slant(ctx, 44, 'rgba(236, 250, 255, 0.5)', 'rgba(190, 226, 250, 0.2)', 'rgba(176, 214, 250, 0.3)', 'rgba(225, 240, 255, 0.45)');
  ctx.fillStyle = g; ctx.fill(shape);
  creep(ctx, shape, 'rgba(255, 255, 255, 0.75)', 2, 2.5, 7); creep(ctx, shape, 'rgba(120, 170, 235, 0.7)', -2, -3, 7);
  within(ctx, shape, () => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)'; ctx.fill(path([[-50, 6], [6, -50], [20, -50], [-50, 20]])); ctx.fill(path([[-50, 27], [27, -50], [32, -50], [-50, 32]]));
  });
  const icing = { light: '#fff', base: '#f3f8ff', dark: '#b7cbe8', deep: '#5e78ab', pale: '#fff' };
  const beads = spaced(pts, 36);
  if (whole) {
    ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = '#5a74aa'; ctx.stroke(shape); ctx.restore();
    pearls(ctx, beads, 4.5, icing);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const x = sx * 37, y = sy * 37;
      for (let i = 0; i < 6; i++) { const p = at(x, y, 5.6, (i * TAU) / 6); disc(ctx, ...p, 4.2, '#5a74aa'); }
      for (let i = 0; i < 6; i++) pearl(ctx, ...at(x, y, 5.6, (i * TAU) / 6), 3.6, icing);
      pearl(ctx, x, y, 3.6, icing);
    });
    return;
  }
  // Cracked: the frame has crumbled in places and the sugar has split.
  const lost = new Set([4, 5, 13, 14, 15, 24, 25, 31]);
  beads.forEach(([x, y], i) => { if (!lost.has(i)) { disc(ctx, x, y, 5.3, '#5a74aa'); } });
  beads.forEach(([x, y], i) => { if (!lost.has(i)) pearl(ctx, x, y, 4.5, icing); });
  const cracks = ['M-44 -14 L-27 -10 L-15 -18 L-2 -6', 'M-2 -6 L6 -22 L2 -31 L10 -44', 'M-2 -6 L13 2 L24 -3 L44 6', 'M-2 -6 L-7 11 L3 22 L-3 44', 'M-7 11 L-22 18 L-27 30 L-38 38', 'M13 2 L20 17 L34 27', 'M-27 -10 L-31 -25'];
  ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
  cracks.forEach(d => { const p = path(trace(d), false); ctx.strokeStyle = 'rgba(30, 45, 105, 0.75)'; ctx.lineWidth = 3.6; ctx.stroke(p); });
  cracks.forEach(d => { const p = path(trace(d), false); ctx.save(); ctx.translate(-0.3, -0.4); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.9; ctx.stroke(p); ctx.restore(); });
  ctx.restore();
  // Loose splinters along the breaks.
  [[-2, -6, 0.2, 1.1], [13, 2, 1.7, 0.8], [-7, 11, 2.6, 0.9], [-27, -10, 0.9, 0.7]].forEach(([x, y, turn, size]) => { const p = path(move([[-5, 2], [1, -5], [5, 3]], x, y, turn, size)); ctx.fillStyle = 'rgba(244, 251, 255, 0.92)'; ctx.fill(p); ctx.strokeStyle = '#5a74aa'; ctx.lineWidth = 0.9; ctx.stroke(p); });
}

function tombstone(ctx) {
  const pts = trace('M-31 38 L-31 -12 C-31 -20 -27 -22 -24 -22 C-22 -36 -12 -44 0 -44 C12 -44 22 -36 24 -22 C27 -22 31 -20 31 -12 L31 38 L-31 38'), shape = path(pts);
  bake(ctx, shape);
  flood(ctx, pts, GREY, 44, 1);
  pipe(ctx, trace('M-24 28 L-24 -11 C-24 -15 -21 -15.5 -18 -16 C-17 -29 -10 -37 0 -37 C10 -37 17 -29 18 -16 C21 -15.5 24 -15 24 -11 L24 28'), 3, WHITE);
  // A little iced bat of cocoa, and a piped flourish.
  const wing = trace('M0 -19 L2.5 -23 L4 -18 C8 -22 14 -22 18 -18 C15 -16 14 -13 14 -10 C11 -12 9 -11 8 -8 C5 -10 3 -8 0 -4');
  raised(ctx, [...wing, ...mirror(wing).reverse()], COCOA, 20, 0.45);
  [-2.3, 2.3].forEach(x => disc(ctx, x, -15.5, 1.1, '#ffe37a'));
  pipe(ctx, trace('M-3 6 C-7 1 -14 3 -13 8 C-12 11 -8 10 -9 7.5'), 2.5, WHITE); pipe(ctx, trace('M3 6 C7 1 14 3 13 8 C12 11 8 10 9 7.5'), 2.5, WHITE);
  pearl(ctx, 0, 7, 2.9, GOLD); pearl(ctx, 0, 16, 2, WHITE); pearl(ctx, -7, 17, 1.7, WHITE); pearl(ctx, 7, 17, 1.7, WHITE);
  shine(ctx, trace('M-19 -29 C-15 -36 -10 -40 -4 -41'), 2.6);
  ctx.save(); ctx.strokeStyle = 'rgba(70, 58, 100, 0.95)'; ctx.lineWidth = 2; ctx.lineJoin = 'miter'; ctx.stroke(path(trace('M30 -5 L23.5 0 L27 6 L19 11'), false)); ctx.restore();
  // Cocoa crumb earth with piped grass.
  const earth = trace('M-45 40 C-46 31 -38 30 -34 32 C-30 25 -20 26 -17 30 C-11 25 -3 26 1 30 C7 25 15 25 19 30 C24 25 32 27 34 32 C40 30 46 32 45 40 C45 47 -45 47 -45 40');
  ctx.save(); shade(ctx, 'rgba(8, 0, 24, 0.6)', 0, 1, 3); ctx.strokeStyle = COCOA.deep; ctx.lineWidth = 3; ctx.stroke(path(earth)); ctx.restore();
  flood(ctx, earth, COCOA, 44, 0.8);
  sand(ctx, path(earth), 260, ['#a8705a', '#5a3029', '#8a5344', '#c08a70'], 1.2);
  [[-38, 38], [-29, 40], [31, 40], [39, 38], [-6, 41], [14, 41]].forEach(([x, y]) => [-0.5, 0, 0.5].forEach(a => pipe(ctx, [[x, y + 2], [x + Math.sin(a) * 9, y - 7 * Math.cos(a)]], 2.8, LEAF)));
  sprinkle(ctx, -18, 38, 0.5, PINK, 0.8); sprinkle(ctx, 4, 37, -0.4, GOLD, 0.8); sprinkle(ctx, 23, 36, 0.9, WHITE, 0.8);
}

function nightshade(ctx) {
  const vines = ['M0 0 C-14 -20 -34 -14 -40 -30 C-43 -42 -30 -46 -28 -37', 'M0 0 C20 -12 14 -34 30 -40 C42 -43 46 -30 37 -28', 'M0 0 C14 18 34 12 40 28 C43 41 30 46 28 37', 'M0 0 C-20 12 -14 34 -30 40 C-42 43 -46 30 -37 28'].map(trace);
  const dark = path(trace('M-30 -44 C-10 -36 10 -36 30 -44 C46 -46 46 -30 44 -28 C36 -10 36 10 44 28 C46 46 30 46 28 44 C10 36 -10 36 -28 44 C-46 46 -46 30 -44 28 C-36 10 -36 -10 -44 -28 C-46 -44 -36 -46 -30 -44'));
  ctx.fillStyle = 'rgba(8, 26, 28, 0.82)'; ctx.fill(dark);
  ctx.save(); ctx.lineCap = 'round'; vines.forEach(v => { ctx.strokeStyle = LEAF.deep; ctx.lineWidth = 7.5; ctx.stroke(path(v, false)); }); ctx.restore();
  vines.forEach(v => pipe(ctx, v, 5, LEAF));
  [[-8, -20, -0.25, 1.05], [20, -8, 1.3, 1.05], [8, 20, 2.9, 1.05], [-20, 8, -1.85, 1.05], [-18, -13, -1.15, 1], [13, -18, 0.42, 1], [18, 13, 1.99, 1], [-13, 18, 3.56, 1]].forEach(l => leaf(ctx, ...l));
  [[-31, -18], [18, -31], [31, 18], [-18, 31]].forEach(([x, y]) => { disc(ctx, x, y, 7.3, '#0c0620'); pearl(ctx, x, y, 6.3, BERRY); });
  const petals = Array.from({ length: 5 }, (_, i) => move(trace('M0 0 C-12 -7 -12 -19 0 -27 C12 -19 12 -7 0 0'), 0, 1, (i * TAU) / 5)), t = { pale: '#fff', light: '#ffffff', base: '#efe4ff', dark: '#c0a4e6', deep: '#6b4a9c' };
  ctx.save(); shade(ctx, 'rgba(4, 0, 16, 0.8)', 0, 1.5, 3); ctx.strokeStyle = '#3a2163'; ctx.lineWidth = 4; ctx.stroke(join(...petals)); ctx.restore();
  petals.forEach((pts, i) => { flood(ctx, pts, t, 30, 0.8); pipe(ctx, move([[0, -9], [0, -19]], 0, 1, (i * TAU) / 5), 2, { light: '#c79bf0', base: '#a873dc', dark: '#8a55c4' }); });
  for (let i = 0; i < 6; i++) pearl(ctx, ...at(0, 1, 5.2, (i * TAU) / 6), 2.5, GOLD);
  pearl(ctx, 0, 1, 4.4, GOLD);
}

function seal(ctx, layers) {
  const t = layers > 1 ? GOLD : { ...RED, light: '#ff7a88', base: '#f03350', dark: '#b81236' };
  const pts = pane(42.5), shape = path(pts), deep = layers > 1 ? '#38200f' : '#3a0a1c';
  ctx.save(); ctx.strokeStyle = layers > 1 ? '#5a3206' : '#4a0418'; ctx.lineWidth = 9.5; ctx.stroke(shape); ctx.restore();
  ctx.fillStyle = slant(ctx, 44, deep, layers > 1 ? '#4a2b16' : '#4d1026', deep); ctx.fill(shape);
  creep(ctx, shape, 'rgba(10, 0, 10, 0.8)', 1.5, 3, 7);
  // A piped rope with fat beads of icing set along it.
  pipe(ctx, pts, 7.5, t, true);
  spaced(pts, 28).forEach(([x, y], i) => { const r = i % 2 ? 3.3 : 4.6; disc(ctx, x, y, r + 0.7, t.deep); pearl(ctx, x, y, r, t); });
}

// A cake pot of green icing. A sugar star goes on each time it is fed.
function pot(ctx, layers) {
  const fed = 4 - layers;
  const body = trace('M-39 -12 C-51 10 -45 41 -16 42 L16 42 C45 41 51 10 39 -12 L-39 -12'), rim = trace('M-45 -13 C-45 -24 45 -24 45 -13 C45 -2 -45 -2 -45 -13'), feet = [[-27, 42], [27, 42]].map(([x, y]) => ring(x, y, 6));
  const froth = [[-26, -22, 8], [26, -22, 8], [0, -26, 11], [-13, -33, 9], [15, -34, 9], [1, -42, 7]].slice(0, 2 * fed), balls = froth.map(([x, y, r]) => ring(x, y, r));
  bake(ctx, join(body, rim, ...feet, ...balls));
  feet.forEach(foot => flood(ctx, foot, PURPLE, 46, 0.6));
  flood(ctx, body, PURPLE, 44, 1.2);
  froth.forEach(([x, y, r]) => pearl(ctx, x, y, r, GREEN));
  raised(ctx, rim, GREEN, 32, 0.8);
  raised(ctx, trace('M-40 -12 C-30 -6 30 -6 40 -12 C41 -2 35 2 31 -1 C28 8 18 7 16 0 C13 -3 8 -2 7 2 C4 10 -6 9 -7 1 C-9 -3 -14 -2 -16 2 C-19 9 -28 7 -30 -1 C-35 2 -41 -2 -40 -12'), GREEN, 26, 0.7);
  [[-30, 17], [-10.5, 26], [10.5, 26], [30, 17]].forEach(([x, y], i) => (i < fed ? iceStar(ctx, x, y, 9, LEMON, 0, 0.9) : pearl(ctx, x, y, 3.4, COCOA)));
  shine(ctx, trace('M-41 4 C-43 14 -39 25 -33 32'), 3, 0.75);
}

// A chocolate gate with bars of candy cane, and a lemon moon to lock it.
function gate(ctx) {
  const wall = trace('M-44 45 L-44 -14 C-44 -36 -26 -47 0 -47 C26 -47 44 -36 44 -14 L44 45 L-44 45'), inner = trace('M-33 42 L-33 -12 C-33 -28 -19 -36 0 -36 C19 -36 33 -28 33 -12 L33 42 L-33 42'), opening = path(inner);
  bake(ctx, path(wall));
  flood(ctx, wall, COCOA, 46, 1);
  ctx.fillStyle = '#1c0a1a'; ctx.fill(opening);
  within(ctx, opening, () => {
    for (const x of [-22, -7.4, 7.4, 22]) {
      pipe(ctx, [[x, -40], [x, 48]], 7, WHITE);
      ctx.save(); ctx.beginPath(); ctx.rect(x - 3.2, -40, 6.4, 90); ctx.clip();
      ctx.strokeStyle = RED.base; ctx.lineWidth = 4;
      for (let y = -46; y < 52; y += 11) { ctx.beginPath(); ctx.moveTo(x - 5, y + 5); ctx.lineTo(x + 5, y - 3); ctx.stroke(); }
      ctx.restore();
    }
  });
  pipe(ctx, inner, 3.6, WHITE, true);
  const lock = ring(0, 6, 18);
  bake(ctx, path(lock));
  raised(ctx, lock, PURPLE, 24, 0.8);
  raised(ctx, move(trace('M6 -11 C-3 -13 -12 -8 -12 1 C-12 10 -3 15 6 12 C0 9 -3 5 -3 0 C-3 -5 0 -9 6 -11'), 0, 6), LEMON, 14, 0.6);
  iceStar(ctx, 7, 6, 4.6, LEMON, 0, 0.8);
  [[-38, 38], [38, 38], [-38, 14], [38, 14], [-38, -10], [38, -10], [0, -41.5]].forEach(([x, y]) => pearl(ctx, x, y, 2.6));
}

// A meringue ghost, dipped in sprinkles.
function ghost(ctx) {
  const sheet = trace('M0 -46 C20 -46 33 -30 34 -8 C35 10 40 22 37 38 C35 46 27 46 22 38 C18 46 8 48 4 39 C2 36 -2 36 -4 39 C-8 48 -18 46 -22 38 C-27 46 -35 46 -37 38 C-40 22 -35 10 -34 -8 C-33 -30 -20 -46 0 -46'), t = { ...WHITE, base: '#fdf6ff', dark: '#d9cdf0', deep: '#7a68a8' };
  bake(ctx, path(sheet));
  flood(ctx, sheet, t, 46, 1.1);
  for (const s of [-1, 1]) raised(ctx, trace(`M${s * 25} 10 C${s * 32} 4 ${s * 42} 8 ${s * 41} 16 C${s * 40} 24 ${s * 30} 23 ${s * 25} 18`), t, 20, 0.6);
  shine(ctx, trace('M-24 -14 C-23 -28 -14 -36 -5 -38'), 3.4);
  for (const x of [-12, 12]) {
    egg(ctx, x, -6, 7.6, 10, 0, CHOCOLATE);
    disc(ctx, x - 2.5, -10, 3, '#fff'); disc(ctx, x + 2.6, -1.8, 1.5, 'rgba(255, 255, 255, 0.85)');
    egg(ctx, x * 1.85, 7, 5.2, 3.4, 0, 'rgba(255, 120, 165, 0.65)');
  }
  egg(ctx, 0, 10.5, 4.6, 5.6, 0, CHOCOLATE); egg(ctx, 0, 13, 2.8, 2.4, 0, '#ff86a8');
  [[-27, 30, 0.6, PINK], [-14, 33, -0.5, BLUE], [2, 29, 0.9, LEMON], [14, 34, 0.3, GREEN], [27, 29, -0.7, PURPLE], [-6, 24, -1, ORANGE], [18, 24, 1.2, PINK], [-20, 23, 0.1, LEMON]].forEach(([x, y, a, c]) => sprinkle(ctx, x, y, a, c, 0.9));
}

// A gingerbread lantern with a window of boiled sugar.
const SUGAR = { moon: LEMON, crystal: BLUE, potion: GREEN, mushroom: RED, candle: ORANGE, eye: PURPLE };
function lantern(ctx, layers, kind = 'crystal') {
  const wanted = { moon, crystal, potion, mushroom, candle, eye }, t = SUGAR[kind];
  const house = trace('M-34 -24 C-26 -38 -14 -40 0 -40 C14 -40 26 -38 34 -24 C41 0 40 24 34 42 Q30 46 24 46 L-24 46 Q-30 46 -34 42 C-40 24 -41 0 -34 -24'), pane0 = ring(0, 6, 29);
  pipe(ctx, trace('M-10 -38 C-10 -50 10 -50 10 -38'), 5, RED);
  bake(ctx, path(house));
  flood(ctx, house, TOFFEE, 46, 1);
  flood(ctx, pane0, { ...t, light: t.pale, base: t.light, dark: t.base }, 30, 0.6);
  ctx.save();
  ctx.translate(0, 6);
  ctx.scale(0.54, 0.54);
  wanted[kind](ctx);
  ctx.restore();
  pipe(ctx, pane0, 4.4, WHITE, true);
  [[-28, 38], [28, 38], [-24, -25], [24, -25]].forEach(([x, y]) => pearl(ctx, x, y, 3, t));
  pearls(ctx, [[-10, -32], [0, -33.5], [10, -32]], 2.2);
}

/* ---------- powerups ---------- */
function athame(ctx) {
  ctx.save();
  ctx.rotate(Math.PI / 4); // point to the upper right
  const blade = trace('M-8.5 10 L-9.5 -30 C-9 -42 -3 -50 0 -54 C3 -50 9 -42 9.5 -30 L8.5 10 L-8.5 10');
  const guard = trace('M-23 9 C-26 4 -20 1 -17 5 C-10 10 10 10 17 5 C20 1 26 4 23 9 C18 18 8 18 6 18 L-6 18 C-8 18 -18 18 -23 9'), grip = trace('M-6 16 L-5 38 L5 38 L6 16 L-6 16'), knob = ring(0, 44, 8);
  bake(ctx, join(blade, guard, grip, knob));
  flood(ctx, blade, { ...GREY, light: '#fff', base: '#e6ecfa', dark: '#b3bfe0', deep: '#6675a8' }, 40, 0.8);
  within(ctx, path(blade), () => { ctx.fillStyle = 'rgba(110, 128, 185, 0.4)'; ctx.fill(path([[0, -56], [14, -30], [12, 12], [0, 12]])); });
  pipe(ctx, [[0, -40], [0, 2]], 2.2, WHITE);
  shine(ctx, [[-5.5, -34], [-5, 2]], 2.2);
  flood(ctx, grip, COCOA, 40, 0.5);
  [21, 27, 33].forEach(y => pipe(ctx, [[-5.5, y + 2], [5.5, y - 1.5]], 2.6, PINK));
  raised(ctx, guard, GOLD, 24, 0.7);
  pearl(ctx, 0, 11.5, 4.5, PINK);
  [-11, 11].forEach(x => pearl(ctx, x, 10.5, 1.9));
  raised(ctx, knob, GOLD, 48, 0.6); pearl(ctx, 0, 44, 4.2, PINK);
  ctx.restore();
}

function broom(ctx) {
  ctx.save();
  ctx.rotate(Math.PI / 4);
  const stick = trace('M-4 2 L-4 -50 Q-4 -54 0 -54 Q4 -54 4 -50 L4 2 L-4 2');
  const brush = trace('M-9 2 C-11 14 -23 22 -23 40 Q-23 45 -18 43 Q-13 50 -8 46 Q0 54 8 46 Q13 50 18 43 Q23 45 23 40 C23 22 11 14 9 2 L-9 2');
  bake(ctx, join(stick, brush));
  flood(ctx, stick, COCOA, 50, 0.6);
  [[-1.5, -46], [1.5, -40], [-1, -33], [1.6, -27], [-1.5, -20], [1, -13]].forEach(([x, y]) => pearl(ctx, x, y, 1.4));
  flood(ctx, brush, { ...GOLD, light: '#ffe9a0', base: '#f7bd4a', dark: '#dd8f22' }, 48, 1);
  within(ctx, path(brush), () => {
    ['M-5 4 C-7 18 -16 26 -17 42', 'M-2 4 C-3 20 -7 30 -8 46', 'M2 4 C3 20 7 30 8 46', 'M5 4 C7 18 16 26 17 42', 'M0 4 L0 50'].forEach((d, i) => pipe(ctx, trace(d), 2.8, i % 2 ? CARAMEL : { ...VANILLA, base: '#ffe3a0', dark: '#dc9a3c' }));
  });
  pipe(ctx, trace('M-9.5 3 Q0 7 9.5 3'), 6.5, PINK); pipe(ctx, trace('M-11 10 Q0 14.5 11 10'), 5, PINK);
  iceStar(ctx, 0, 7, 7, WHITE, 0, 0.9);
  ctx.restore();
}

function cauldron(ctx) {
  const pot = trace('M-33 -12 C-44 6 -40 38 -14 39 L14 39 C40 38 44 6 33 -12 L-33 -12'), feet = [[-21, 39], [21, 39]].map(([x, y]) => ring(x, y, 5));
  const froth = [[-23, -18, 9], [23, -18, 9], [-9, -25, 12], [11, -26, 11], [1, -36, 8]].map(([x, y, r]) => ring(x, y, r)), rim = trace('M-37 -11 C-37 -20 37 -20 37 -11 C37 -2 -37 -2 -37 -11');
  bake(ctx, join(pot, ...feet, ...froth, rim));
  feet.forEach(f => flood(ctx, f, COCOA, 44, 0.6));
  flood(ctx, pot, COCOA, 40, 1.2);
  raised(ctx, rim, { ...COCOA, light: '#c08a74', base: '#85503f' }, 30, 0.7);
  [[-23, -18, 9], [23, -18, 9], [1, -36, 8], [11, -26, 11], [-9, -25, 12]].forEach(([x, y, r]) => pearl(ctx, x, y, r, PINK));
  raised(ctx, trace('M-30 -15 C-20 -20 20 -20 30 -15 C31 -10 27 -9 25 -5 C23 3 15 3 14 -4 C13 -8 8 -8 7 -4 C5 8 -5 7 -6 -2 C-7 -7 -12 -7 -13 -3 C-15 4 -23 3 -24 -5 C-25 -9 -31 -10 -30 -15'), PINK, 24, 0.7);
  [[-15, -21, 0.5, LEMON], [-4, -30, -0.7, WHITE], [12, -24, 0.9, BLUE], [21, -16, -0.3, LEMON], [-24, -15, 1.4, GREEN], [3, -17, 0.1, GREEN], [4, -39, 0.3, WHITE], [-10, -13, -0.5, BLUE]].forEach(([x, y, a, t]) => sprinkle(ctx, x, y, a, t, 0.85));
  iceStar(ctx, 0, 21, 10, GOLD, 0, 0.9);
  shine(ctx, trace('M-33 4 C-34 14 -31 23 -26 29'), 3, 0.75);
  [[-17, 25], [17, 25], [-22, 14], [22, 14]].forEach(([x, y]) => pearl(ctx, x, y, 2));
}

function moonCharm(ctx) {
  const disc0 = ring(0, 9, 33), loop = trace('M-25 -47 C-20 -28 -8 -26 0 -26 C8 -26 20 -28 25 -47');
  bake(ctx, join(disc0, ring(0, -25, 6)));
  pipe(ctx, loop, 5, PINK);
  flood(ctx, disc0, { ...BLUE, light: '#6f7ee6', base: '#3a45b4', dark: '#262c84', deep: '#12164e' }, 40, 1);
  spaced(ring(0, 9, 27.5), 22).forEach(([x, y]) => pearl(ctx, x, y, 1.8));
  raised(ctx, move(crescent([0, 0, 20], [8, -3, 16], 0.5), -3, 9), LEMON, 22, 0.8);
  iceStar(ctx, 11, 6, 7, WHITE, 0, 0.9);
  pearl(ctx, 0, -25, 5.4, PINK);
}

function wands(ctx) {
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(0, 5);
    ctx.rotate(s * 0.7);
    const stick = trace('M-4.5 -24 L4.5 -24 L4.5 42 Q0 47 -4.5 42 L-4.5 -24'), tip = starPts(0, -32, 5, 20, 10);
    bake(ctx, join(stick, tip));
    flood(ctx, stick, s < 0 ? COCOA : VANILLA, 44, 0.6);
    [-12, -3, 6, 15, 24, 33].forEach(y => pipe(ctx, [[-4.5, y + 3], [4.5, y - 2]], 2.4, s < 0 ? PINK : RED));
    raised(ctx, tip, s < 0 ? BLUE : PINK, 24, 0.9);
    pearl(ctx, 0, -32, 4.2, LEMON);
    ctx.restore();
  }
  iceStar(ctx, 0, 5, 8, LEMON, 0, 0.9);
}

function quill(ctx) {
  ctx.save();
  ctx.rotate(0.62);
  const vane = trace('M0 -53 C18 -42 22 -14 12 10 L0 30 L-12 10 C-22 -14 -18 -42 0 -53'), nib = trace('M-4.5 28 L4.5 28 L3.5 40 L0 52 L-3.5 40 L-4.5 28');
  bake(ctx, join(vane, nib));
  flood(ctx, nib, COCOA, 40, 0.5);
  flood(ctx, vane, PURPLE, 44, 1);
  within(ctx, path(vane), () => {
    for (const y of [-28, -15, -2, 11]) for (const s of [-1, 1]) pipe(ctx, [[0, y + 6], [s * 9, y], [s * 15, y - 8]], 2.6, { ...PURPLE, light: '#f0dcff', base: '#d6a4ff', dark: '#9a48f2' });
  });
  pipe(ctx, [[0, -44], [1, 0], [0, 30]], 3.4, WHITE);
  shine(ctx, [[-10, -34], [-13, -18], [-12, -4]], 2.6, 0.7);
  pearl(ctx, 0, 29, 4.4, LEMON);
  ctx.restore();
  iceStar(ctx, -31, 27, 8, LEMON, 0, 0.9);
  sprinkle(ctx, 32, 32, 0.5, PINK, 0.9); sprinkle(ctx, -36, 4, -0.6, BLUE, 0.9);
}

// Drawn a little larger than on the page, up to the edge of its square.
const FILL = 1.06;
const larger = paint => (ctx, ...how) => {
  ctx.save();
  ctx.scale(FILL, FILL);
  paint(ctx, ...how);
  ctx.restore();
};
const baked = { moon, crystal, potion, mushroom, candle, eye, cat, owl, cometRow, cometCol, bomb, prism, raven, tombstone, athame, broom, cauldron, moonCharm, wands, quill };

export default {
  id: 'bakery', name: 'Witch’s bakery', blurb: 'Biscuits, sweets and little cakes under thick, glossy icing, finished with piping and sugar pearls.',
  art: { ...Object.fromEntries(Object.entries(baked).map(([name, paint]) => [name, larger(paint)])), thorns, shell, nightshade, lantern, ghost, gate, pot, seal },
};
