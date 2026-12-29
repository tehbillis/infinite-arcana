// Tarot foil: engraved plates in rich flat colour, each bound in ink and gilt.
import { beaten, dot, down, glow, star, within } from '../paint.js';

const YELLOW = { light: '#fff6a8', base: '#ffdc3e', dark: '#f5b01f', ink: '#4a2806' };
const BLUE = { light: '#9fdcff', base: '#2f8df0', dark: '#1450bd', ink: '#07194e' };
const GREEN = { light: '#9df2ae', base: '#22b765', dark: '#0a7449', ink: '#03301f' };
const RED = { light: '#ff8a80', base: '#e5283f', dark: '#a01036', ink: '#3f0418' };
const ORANGE = { light: '#ffb157', base: '#f8761a', dark: '#c9450c', ink: '#471302' };
const PURPLE = { light: '#c99dff', base: '#8743e0', dark: '#511da6', ink: '#1f0748' };
const IVORY = { light: '#fffef6', base: '#fbeecb', dark: '#dfbd85', ink: '#3a2140' };
const NIGHT = { light: '#4a57a0', base: '#25296a', dark: '#141542', ink: '#0a0826' };
const GILT = { light: '#fff6cb', base: '#f3c75f', dark: '#b87a28', ink: '#43230a' };
const FUR = { light: '#77759f', base: '#434168', dark: '#272544', ink: '#100d24' };
const FEATHER = { light: '#e8c79c', base: '#bd8a5c', dark: '#83553a', ink: '#33190f' };
const STONE = { light: '#cdd0e4', base: '#9298b8', dark: '#5f6488', ink: '#1d1d3c' };
const LEAF = { light: '#6fb3a0', base: '#2f7a70', dark: '#154a4c', ink: '#061f26' };
const STEEL = { light: '#ffffff', base: '#c9d6f0', dark: '#8291c4', ink: '#1c2252' };
const GLOW = { light: '#ffffff', base: '#fffbe8', dark: '#ffe29a', ink: '#5a3216' };

// ---- The material -------------------------------------------------------

// Gold leaf: bands of bright and deep gold, slanting with the light.
function foil(ctx, r = 48) {
  const g = ctx.createLinearGradient(-r, -r, r, r);
  [[0, '#fffbe0'], [0.2, '#f7d580'], [0.36, '#d1923a'], [0.47, '#fff3bd'], [0.6, '#f2c662'], [0.8, '#bd7d2c'], [1, '#ffe7a4']].forEach(([at, c]) => g.addColorStop(at, c));
  return g;
}

function tint(ctx, t, r = 44) {
  const g = ctx.createLinearGradient(-r * 0.55, -r, r * 0.55, r);
  g.addColorStop(0, t.light); g.addColorStop(0.46, t.base); g.addColorStop(1, t.dark);
  return g;
}

// The gilt edge round a whole piece: one stroke for all its parts, so they are one object.
function mount(ctx, ...shapes) {
  const all = new Path2D(), s = ctx.getTransform().a || Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
  shapes.forEach(d => all.addPath(new Path2D(d)));
  ctx.save();
  ctx.shadowColor = 'rgba(4, 0, 24, 0.6)';
  ctx.shadowBlur = Math.abs(s) * 4; ctx.shadowOffsetY = Math.abs(s) * 2;
  ctx.strokeStyle = foil(ctx); ctx.lineWidth = 7.6; ctx.lineJoin = 'round';
  ctx.stroke(all);
  ctx.restore();
}

// What lies inside a shape but outside the same shape moved by (dx, dy).
function sliver(ctx, path, dx, dy, fill) {
  const p = new Path2D();
  p.rect(-120, -120, 240, 240);
  p.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  ctx.fillStyle = fill;
  ctx.fill(p, 'evenodd');
}

// One plate: ink edge, soft colour, engraving, a shaded side and a lit one.
function plate(ctx, d, t, engrave = () => {}, { depth = 5, r = 44, edge = 4.4, shine = 0.75 } = {}) {
  const path = new Path2D(d);
  ctx.strokeStyle = t.ink; ctx.lineWidth = edge; ctx.stroke(path);
  ctx.fillStyle = tint(ctx, t, r); ctx.fill(path);
  within(ctx, path, () => {
    ctx.save(); ctx.globalAlpha = 0.5;
    sliver(ctx, path, -depth, -depth * 1.15, t.dark);
    ctx.globalAlpha = 0.28;
    sliver(ctx, path, -depth * 0.45, -depth * 0.5, t.ink);
    ctx.restore();
    engrave(path);
    sliver(ctx, path, 1.5, 1.7, `rgba(255, 255, 255, ${shine})`);
  });
}

// An engraver's stroke: it swells in the middle and dies away at both ends.
function cut(ctx, colour, w, ...strokes) {
  ctx.fillStyle = colour;
  for (const [x0, y0, cx, cy, x1, y1, k = 1] of strokes) {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / len) * w * k, ny = ((x1 - x0) / len) * w * k;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx + nx, cy + ny, x1, y1);
    ctx.quadraticCurveTo(cx - nx, cy - ny, x0, y0);
    ctx.fill();
  }
}
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i, n > 1 ? i / (n - 1) : 0));
const mirrored = strokes => strokes.flatMap(s => [s, s.map((v, i) => (i < 6 && i % 2 === 0 ? -v : v))]);

function at(ctx, x, y, turn, paint, sx = 1, sy = sx) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(sx, sy); paint(); ctx.restore();
}
function shape(ctx, d, fill) { ctx.fillStyle = fill; ctx.fill(new Path2D(d)); }
function stroke(ctx, d, colour, width) { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke(new Path2D(d)); }

// A four-pointed foil star with hollow sides.
const SPARK = r => `M0 ${-r}Q${r * 0.14} ${-r * 0.14} ${r} 0Q${r * 0.14} ${r * 0.14} 0 ${r}Q${-r * 0.14} ${r * 0.14} ${-r} 0Q${-r * 0.14} ${-r * 0.14} 0 ${-r}Z`;
const spark = (ctx, x, y, r, fill = '#fff4c4') => at(ctx, x, y, 0, () => shape(ctx, SPARK(r), fill));
const ring = (r, x = 0, y = 0) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const crescent = r => `M${r * 0.6} ${-r * 0.8}A${r} ${r} 0 1 0 ${r * 0.6} ${r * 0.8}A${r * 0.83} ${r * 0.83} 0 1 1 ${r * 0.6} ${-r * 0.8}Z`;

// A foil ray: a slim blade standing out from the centre.
const ray = (a, r0, r1, half) => {
  const p = (r, b) => `${(r * Math.cos(b)).toFixed(2)} ${(r * Math.sin(b)).toFixed(2)}`;
  return `M${p(r0, a - half)}L${p(r1, a)}L${p(r0, a + half)}Z`;
};

// A sprig of leaves along a curve, all in foil.
function sprig(ctx, points, size, fill) {
  points.forEach(([x, y, turn, k = 1]) => at(ctx, x, y, turn, () => shape(ctx, 'M0 0C-4 -3 -4 -8 0 -12C4 -8 4 -3 0 0Z', fill), size * k));
}

// ---- The six kinds ------------------------------------------------------

const MOON = 'M26 -36A42 42 0 1 0 27 35C16 36 9 32 10 27C10.6 24 7.6 23 6.6 21C6 19 9.2 19.4 9.6 17.4C9.8 15.4 8 14.6 6 14C8 13.6 10.8 13.4 10.6 11.6C10.2 9.8 6.8 9.6 6.8 8C10 8.2 14.6 7.4 13.4 4.4C10.6 0.6 4.4 -3 2.4 -7.4C3 -10.4 1 -12.6 1 -17C1.2 -26 12 -33.6 26 -36Z';

function moon(ctx) {
  at(ctx, 6.6, 0.4, 0, () => {
    const rays = many(17, (i, t) => {
      const a = Math.PI * (0.52 + 0.96 * t), long = i % 2 === 0;
      return ray(a, 38, long ? 54.5 : 50.5, long ? 0.115 : 0.075);
    });
    at(ctx, 4, 0, 0, () => {
      stroke(ctx, rays.join(''), '#3a1c08', 2.6);
      shape(ctx, rays.join(''), glow(ctx, 0, 0, 54, '#e8a93a', '#e8a93a', '#e8a93a', '#fff3b4'));
    });
    mount(ctx, MOON);
    plate(ctx, MOON, YELLOW, () => {
      const ink = 'rgba(122, 66, 8, 0.62)';
      dot(ctx, -9, 11, 10, glow(ctx, -9, 11, 10, 'rgba(255, 128, 40, 0.42)', 'rgba(255, 128, 40, 0)'));
      // Engraving that runs with the curve of the crescent.
      const arc = (r, a0, a1, k) => {
        const p = (q, a) => [4 + q * Math.cos(a), q * Math.sin(a)], m = (a0 + a1) / 2;
        return [...p(r, a0), ...p(r / Math.cos((a1 - a0) / 2), m), ...p(r, a1), k];
      };
      cut(ctx, ink, 1.5, arc(37.5, 2.05, 3.5, 1.2), arc(34, 1.95, 3.1, 1.1), arc(30.6, 1.9, 2.72, 1), arc(27.4, 1.85, 2.4, 0.9));
      cut(ctx, ink, 1.3, arc(37.5, 3.75, 4.7), arc(34, 3.95, 4.72, 0.9), arc(30.8, 4.15, 4.7, 0.8));
    });
    // The face: a lowered lid, a calm brow, the corner of a smile.
    const line = '#5b2f08';
    cut(ctx, line, 2.6, [1.4, -1.4, -5, 5.6, -13, -0.6]);
    cut(ctx, line, 1.5, [-3, 2, -3, 4.4, -1.6, 5.8], [-6.6, 2.4, -7.4, 5, -6.8, 6.6], [-10, 1.4, -12, 3.4, -12.4, 5]);
    cut(ctx, line, 1.9, [1.2, -8.6, -6, -13, -15, -7.6]);
    cut(ctx, line, 1.2, [0.6, -4.8, -5, -5.8, -11.6, -3.4]);
    cut(ctx, line, 1.7, [7, 14, 3.4, 14.6, 1.4, 12.4]);
    cut(ctx, line, 1.4, [7.4, 7.6, 5.4, 5.6, 7.4, 4.4]);
    // The drop-shaped star at its brow.
    const drop = 'M21 -25Q22 -16.4 29.4 -14.6Q22.6 -12.6 21 1Q19.4 -12.6 12.6 -14.6Q20 -16.4 21 -25Z';
    stroke(ctx, drop, '#3a1c08', 3.4);
    shape(ctx, drop, '#fff3bf');
    dot(ctx, 21, 5.6, 1.5, '#ffe08a');
  }, 0.9);
}

function crystal(ctx) {
  const gem = 'M0 -46L25 -21L29 8L0 46L-29 8L-25 -21Z', wide = 1.1;
  for (const side of [-1, 1]) at(ctx, 0, 0, 0, () => {
    const leaves = [[9, 46, 1.35, 0.8], [18, 42.5, 1.9, 0.9], [20, 40.5, 0.45, 0.95], [28.5, 34, 1.7, 1], [29.5, 31, 0.2, 1], [36.8, 21.5, 0.75, 1.15]];
    stroke(ctx, 'M4 47Q28 42 38 21', '#0a1236', 4);
    ctx.save(); ctx.strokeStyle = '#0a1236'; ctx.lineWidth = 3;
    leaves.forEach(([x, y, turn, k]) => at(ctx, x, y, turn, () => ctx.stroke(new Path2D('M0 0C-4 -3 -4 -8 0 -12C4 -8 4 -3 0 0Z')), k * 0.86));
    ctx.restore();
    stroke(ctx, 'M4 47Q28 42 38 21', foil(ctx), 1.6);
    sprig(ctx, leaves, 0.86, foil(ctx, 40));
  }, side, 1);
  ctx.save(); ctx.scale(wide, 1);
  mount(ctx, gem);
  plate(ctx, gem, BLUE, () => {
    // Facets: a table in the middle, sides turned to and from the light.
    shape(ctx, 'M0 -46L-25 -21L-11 -17Z', '#c9f0ff');
    shape(ctx, 'M0 -46L-11 -17H11Z', '#8fd4ff');
    shape(ctx, 'M0 -46L25 -21L11 -17Z', '#3f9cf3');
    shape(ctx, 'M-25 -21L-11 -17L-13 11L-29 8Z', '#7cc8ff');
    shape(ctx, 'M-11 -17H11L13 11H-13Z', down(ctx, -17, 11, '#4aa8fb', '#2478e4'));
    shape(ctx, 'M11 -17L25 -21L29 8L13 11Z', '#195cc9');
    shape(ctx, 'M-29 8L-13 11L0 46Z', '#3d97f2');
    shape(ctx, 'M-13 11H13L0 46Z', '#1a62d2');
    shape(ctx, 'M13 11L29 8L0 46Z', '#0f3f9f');
    cut(ctx, 'rgba(5, 22, 90, 0.6)', 1.3, ...many(6, (i, t) => [26.6 + t * 1.6, -14 + t * 20, 21, -11 + t * 20, 15.6 - t, -9.5 + t * 19, 1]));
    cut(ctx, 'rgba(5, 22, 90, 0.55)', 1.2, ...many(6, (i, t) => [23 - t * 15, 16 + t * 20, 17 - t * 11, 17.5 + t * 20, 11.8 - t * 9.4, 15.6 + t * 21]));
    cut(ctx, 'rgba(5, 22, 90, 0.4)', 1.1, ...many(4, (i, t) => [9.6 - t * 5, 19 + t * 12, 5 - t * 3, 20.4 + t * 12, 0, 20 + t * 12]));
    stroke(ctx, 'M0 -46L-11 -17L-25 -21M0 -46L11 -17L25 -21M-11 -17H11L13 11L29 8M-11 -17L-13 11L-29 8M-13 11H13L0 46Z', 'rgba(226, 247, 255, 0.85)', 1.2);
    cut(ctx, '#ffffff', 3, [-20, -15, -21, -5, -23, 4]);
  }, { depth: 0.1 });
  ctx.restore();
  spark(ctx, 0, -3, 9.5, '#fff6cf');
}

function potion(ctx) {
  const glass = 'M-8.5 -27V-14C-10 -2 -39 14 -39 31C-39 41 -31 44.5 -22 44.5H22C31 44.5 39 41 39 31C39 14 10 -2 8.5 -14V-27Z';
  const lip = 'M-13 -31.5Q-13 -34 -10.5 -34H10.5Q13 -34 13 -31.5V-28.5Q13 -26 10.5 -26H-10.5Q-13 -26 -13 -28.5Z';
  const stopper = 'M0 -46.5C7 -43.5 9.5 -39 6 -33H-6C-9.5 -39 -7 -43.5 0 -46.5Z';
  mount(ctx, glass, lip, stopper);
  plate(ctx, stopper, GREEN, () => cut(ctx, '#e5ffe9', 2, [-2.6, -44, -5, -40, -3.4, -36]), { r: 48 });
  plate(ctx, glass, { ...GREEN, light: '#d6ffe0', base: '#7fe3a0', dark: '#1c9c5e' }, () => {
    const brew = 'M-60 13Q-18 5 0 11T60 9V60H-60Z';
    ctx.fillStyle = down(ctx, 6, 46, '#3fd47f', '#14a558', '#086a42');
    ctx.fill(new Path2D(brew));
    cut(ctx, '#d2ffd9', 2.4, [-31, 11.5, -16, 6.4, 0, 10.8], [0, 10.8, 14, 14.6, 30, 10.4]);
    const ink = 'rgba(2, 56, 36, 0.62)';
    cut(ctx, ink, 1.5, ...many(6, (i, t) => [37.5 - t * 1.5, 19 + t * 20, 32 - t * 3, 23.5 + t * 19, 26 - t * 7 + (i % 2) * 2, 24 + t * 18.5]));
    cut(ctx, ink, 1.3, ...many(5, (i, t) => [-14 + t * 32, 42.6, -10 + t * 27, 40.4, -8 + t * 24, 36.6 + (i % 2)]));
    cut(ctx, 'rgba(2, 70, 44, 0.5)', 1.2, ...many(4, (i, t) => [8.6, -21 + t * 14, 5, -19.4 + t * 14, 2.6, -20 + t * 14]));
    cut(ctx, '#ffffff', 4.2, [-15.5, 0, -30, 11, -33.4, 26]);
    dot(ctx, -32.6, 32, 1.9, '#ffffff');
    cut(ctx, '#ffffff', 2.2, [-5.4, -24, -5.8, -17, -6.4, -10]);
  });
  // A gilt sprig steeping in the brew.
  stroke(ctx, 'M0 39V16', '#04422c', 4);
  const leaves = [[0, 36, -1.05, 0.95], [0, 36, 1.05, 0.95], [0, 29, -0.95, 0.9], [0, 29, 0.95, 0.9], [0, 22.5, -0.85, 0.72], [0, 22.5, 0.85, 0.72], [0, 18, 0, 0.85]];
  leaves.forEach(([x, y, a, k]) => at(ctx, x, y, a, () => stroke(ctx, 'M0 0C-4 -3 -4 -8 0 -12C4 -8 4 -3 0 0Z', '#04422c', 2.8), k));
  sprig(ctx, leaves, 1, foil(ctx, 34));
  stroke(ctx, 'M0 39V16', foil(ctx, 34), 1.4);
  [[-19, 21, 2], [18, 19, 1.7], [23, 31, 2.2], [-22, 34, 1.5]].forEach(([x, y, r]) => dot(ctx, x, y, r, '#e3ffd9'));
  plate(ctx, lip, GILT, () => cut(ctx, 'rgba(80, 40, 6, 0.6)', 1.1, ...many(5, (i, t) => [-7 + t * 17, -34, -6 + t * 17, -30, -7 + t * 17, -26])), { r: 20, depth: 2 });
}

function mushroom(ctx) {
  const cap = 'M-45 5C-44 -10 -33 -17 -23 -29C-14 -40 -7 -47 3 -47C13 -47 18 -38 25 -28C33 -16 45 -9 46 5C46 11 41 13 35 12.6C22 9 -20 9 -34 12.6C-40 13 -45 11 -45 5Z';
  const gills = 'M-36 10C-22 4 24 4 37 10C28 18 13 20 0 20S-27 18 -36 10Z';
  const stem = 'M-9 14C-9 26 -13 34 -17 40Q-20 46.5 -12 46.5H14Q22 46.5 19 40C14 33 11 25 11 14Z';
  mount(ctx, stem, gills, cap);
  plate(ctx, stem, IVORY, () => {
    cut(ctx, 'rgba(96, 50, 60, 0.55)', 1.5, [7, 20, 9, 34, 15, 44], [3.4, 24, 5, 36, 9, 45, 0.9], [0, 29, 0.6, 38, 3, 45.6, 0.7]);
    shape(ctx, 'M-12 16H14V24Q0 29 -12 24Z', 'rgba(110, 50, 70, 0.28)');
  }, { depth: 4 });
  plate(ctx, gills, { light: '#e9b9a4', base: '#d08f86', dark: '#8c4458', ink: RED.ink }, () => {
    cut(ctx, 'rgba(80, 14, 40, 0.75)', 1.6, ...many(13, (i, t) => [-32 + t * 65, 9.6, -20 + t * 41, 15, -8 + t * 17, 20.4]));
  }, { depth: 1 });
  plate(ctx, cap, RED, () => {
    const ink = 'rgba(82, 2, 30, 0.6)';
    cut(ctx, ink, 1.7, [12, -44, 27, -20, 42, 8, 0.9], [9, -40, 23, -14, 35, 9.4], [22, -13, 27, -2, 28, 9.4, 0.9], [18, -5, 21, 2, 21.6, 8.6, 0.8]);
    cut(ctx, ink, 1.3, [-40, 8, -38, 2, -34, -4], [-34, 9.6, -32, 4, -29, 0], [-28, 9, -27, 5, -25, 1.4]);
    cut(ctx, '#ffd9cf', 4, [-6, -39, -21, -26, -31, -13]);
    dot(ctx, -34.6, -8, 1.7, '#ffd9cf');
  }, { depth: 6 });
  // Ivory spots, foreshortened toward the edge, each with a gilt star or ring.
  for (const [x, y, rx, ry, a, big] of [[1, -13, 11, 10.4, 0, 1], [-23, -5, 6.6, 6.4, -0.5, 0], [25.6, -5, 6, 7, 0.55, 0], [7, -34, 5.6, 4.8, 0.35, 0], [-8, 4.6, 4, 2.4, 0, 0], [36.6, 5, 2.6, 3.4, 0.5, 0]]) {
    at(ctx, x, y, a, () => {
      const p = new Path2D(ring(1));
      ctx.save(); ctx.scale(rx, ry); ctx.fillStyle = '#6d0526'; ctx.fill(new Path2D(ring(1 + 1.5 / rx))); ctx.fillStyle = '#fff3d8'; ctx.fill(p);
      ctx.clip(p); sliver(ctx, p, -0.18, -0.2, 'rgba(214, 140, 110, 0.55)'); ctx.restore();
      if (big) { shape(ctx, SPARK(8), '#b87420'); shape(ctx, SPARK(6.6), '#ffcf5e'); }
    });
  }
}

const FLAME = 'M1 -48C3 -39 13 -34 13 -22C13 -13 7 -8 0 -8S-13 -13 -13 -22C-13 -29 -8 -31 -6 -37C-4 -35 -3 -34 -3 -32C0 -36 1 -41 1 -48Z';
function candle(ctx) {
  const wax = 'M-20 0Q-20 -5 -15 -5H15Q20 -5 20 0V34H-20Z';
  const dish = 'M-45 29Q-46 26 -42 26H32Q36 26 35 29C32 40 22 45.5 10 45.5H-20C-32 45.5 -42 40 -45 29Z';
  const loop = `${ring(11.6, 34.6, 26)}M29.4 26A5.2 5.2 0 1 0 39.8 26A5.2 5.2 0 1 0 29.4 26Z`;
  dot(ctx, 0, -22, 27, glow(ctx, 0, -22, 27, 'rgba(255, 150, 50, 0.5)', 'rgba(255, 120, 30, 0)'));
  const rays = many(9, (i, t) => ray(-Math.PI * (1.06 - 1.12 * t), 18.5, i % 2 ? 23 : 27, i % 2 ? 0.045 : 0.075)).filter((_, i) => i !== 4);
  at(ctx, 0, -21.5, 0, () => { stroke(ctx, rays.join(''), '#3d1404', 2.4); shape(ctx, rays.join(''), foil(ctx, 28)); });
  mount(ctx, FLAME, wax, dish, loop);
  plate(ctx, loop, ORANGE, undefined, { depth: 2 });
  plate(ctx, wax, ORANGE, () => {
    cut(ctx, 'rgba(100, 24, 0, 0.62)', 1.6, ...many(8, (i, t) => [20, 2 + t * 23, 15, 5 + t * 23, 8 + (i % 2) * 2.4, 5.4 + t * 23]));
    // Wax running down from the rim.
    const drip = 'M-20 -8H20V6C20 11 14.6 11 14.4 6.6C14 3.6 10.6 3.6 10.4 7V14C10.2 19 4.6 19 4.4 14V8C4 4.6 0 4.6 -0.4 8V10C-0.8 13.6 -5.2 13.6 -5.6 10C-6 7 -9.2 7 -9.4 10V21C-9.8 26 -15.4 26 -15.6 21V6H-20Z';
    ctx.scale(1.18, 1);
    stroke(ctx, drip, 'rgba(110, 28, 0, 0.75)', 2.6);
    shape(ctx, drip, down(ctx, -6, 26, '#ffe0a6', '#ffb75c'));
    cut(ctx, '#fffbe8', 1.8, [-13, 4, -13.6, 12, -13, 20], [6.4, 5, 6, 9, 6.6, 14]);
  }, { depth: 6 });
  stroke(ctx, 'M0 -5Q-1.4 -9 0 -13', '#3d1404', 2.8);
  plate(ctx, FLAME, { light: '#ffc154', base: '#ff8a1f', dark: '#ee4e10', ink: ORANGE.ink }, () => {
    shape(ctx, 'M1 -34C3 -28 7.6 -26 7.4 -19.6C7.2 -13.4 4 -10.4 0 -10.4S-7.4 -13.6 -7.4 -19.4C-7.2 -24 -3 -25 1 -34Z', '#ffd873');
    shape(ctx, 'M0 -24C1 -20 4 -19 3.8 -15.6C3.6 -12.4 2 -11 0 -11S-3.8 -12.6 -3.8 -15.6C-3.6 -18.6 -1 -20 0 -24Z', '#fffdf0');
    cut(ctx, 'rgba(150, 40, 0, 0.55)', 1.2, [4, -38, 10, -31, 10.4, -21], [2.6, -34.6, 8, -29, 8.6, -23, 0.8]);
  }, { depth: 2.4 });
  stroke(ctx, 'M0 -7V-11', '#5a1c04', 2.4);
  plate(ctx, dish, { ...ORANGE, light: '#ffa045', base: '#e35f12', dark: '#a83408' }, () => {
    ctx.fillStyle = 'rgba(90, 20, 0, 0.42)'; ctx.beginPath(); ctx.ellipse(-3, 26, 28, 5.4, 0, 0, 7); ctx.fill();
    cut(ctx, 'rgba(90, 20, 0, 0.6)', 1.5, ...many(6, (i, t) => [34 - t * 24, 33 + t * 11, 26 - t * 18, 35.4 + t * 8, 20 - t * 14, 33.6 + t * 8]));
    cut(ctx, '#ffe2b4', 2.2, [-35, 32, -31, 39.5, -20, 42]);
    many(5, i => dot(ctx, -25 + i * 10, 36.4 + (i % 4 ? 0.8 : 0), i % 2 ? 1.5 : 2.3, '#ffe49a'));
  }, { depth: 3 });
}

function eye(ctx) {
  const PETAL = 'M0 0C-12 -8 -12.4 -20 0 -31C12.4 -20 12 -8 0 0Z';
  const up = [[-28, -9, -0.92, 0.8], [28, -9, 0.92, 0.8], [-16.5, -13, -0.46, 0.95], [16.5, -13, 0.46, 0.95], [0, -14, 0, 1.02]];
  const low = [[-17, 20, Math.PI + 0.5, 0.66], [17, 20, Math.PI - 0.5, 0.66], [0, 21, Math.PI, 0.8]];
  const all = new Path2D();
  [...up, ...low].forEach(([x, y, a, k]) => all.addPath(new Path2D(PETAL), new DOMMatrix().translate(x, y).rotate((a * 180) / Math.PI).scale(k, k)));
  ctx.strokeStyle = foil(ctx); ctx.lineWidth = 7.4; ctx.stroke(all);
  mount(ctx, 'M-46 2C-34 -17 -18 -25 0 -25S34 -17 46 2C34 20 18 27 0 27S-34 20 -46 2Z');
  [...low, ...up].forEach(([x, y, a, k]) => at(ctx, x, y, a, () => plate(ctx, PETAL, { ...PURPLE, light: '#c493ff', base: '#a25cf4', dark: '#6428bd' }, () => {
    cut(ctx, 'rgba(38, 6, 88, 0.62)', 1.7, [0, -5, 0.6, -16, 0, -26], [3, -7, 5, -14, 3.6, -20, 0.8], [-3, -7, -5, -14, -3.6, -20, 0.8]);
  }, { depth: 1.6, r: 36, edge: 4.6 }), k));
  plate(ctx, 'M-46 2C-34 -17 -18 -25 0 -25S34 -17 46 2C34 20 18 27 0 27S-34 20 -46 2Z', PURPLE, () => {
    cut(ctx, 'rgba(30, 4, 78, 0.65)', 1.5, ...mirrored(many(6, (i, t) => [7 + t * 28, -24 + t * 13.4, 6.4 + t * 26, -20.4 + t * 13, 5 + t * 24.6, -17.6 + t * 13])));
  }, { depth: 3 });
  const ball = 'M-36 2C-26 -11 -14 -17 0 -17S26 -11 36 2C26 14 14 20 0 20S-26 14 -36 2Z';
  stroke(ctx, ball, PURPLE.ink, 4); stroke(ctx, ball, foil(ctx), 1.8);
  const white = new Path2D(ball);
  ctx.fillStyle = down(ctx, -17, 20, '#d9c6f5', '#fdf8ff', '#efe3ff'); ctx.fill(white);
  within(ctx, white, () => {
    cut(ctx, 'rgba(98, 50, 170, 0.5)', 1.1, ...mirrored([[31, 1, 25, 1, 20, 2.4], [28, 6, 24, 5, 19.6, 6.6], [28, -4, 24, -2.6, 19.6, -2]]));
    dot(ctx, 0, 1.4, 17.6, PURPLE.ink);
    dot(ctx, 0, 1.4, 15.8, glow(ctx, -3, 7, 21, '#d6a5ff', '#9145ec', '#4a149c'));
    for (let i = 0; i < 20; i++) at(ctx, 0, 1.4, (i * Math.PI) / 10, () => cut(ctx, i % 2 ? 'rgba(255, 226, 150, 0.95)' : 'rgba(40, 4, 96, 0.7)', 1.3, [0, -8, 0.2, -11, 0, i % 2 ? -13 : -15]));
    dot(ctx, 0, 1.4, 8, '#17042f');
    sliver(ctx, white, 0, 4, 'rgba(50, 14, 110, 0.34)');
  });
  dot(ctx, -5.6, -4.6, 3.8, '#ffffff'); dot(ctx, 5, 6.6, 1.7, '#e9d3ff');
}

// ---- Familiars ----------------------------------------------------------

function cat(ctx) {
  const tail = 'M14 45C36 49 50 38 47 20C45 9 33 8 32 17C31.6 22 37 21 36.6 26C36 33 26 35 12 33Z';
  const body = 'M-14 2C-26 14 -31 31 -28 43Q-27 47 -22 47H20Q25 47 26 43C29 31 23 14 12 2Z';
  const head = 'M-32 -47C-25 -45 -18 -40 -14 -36Q-1 -39 12 -36C16 -40 23 -45 30 -47C34 -38 34 -28 33 -20C36 -11 33 -3 27 3C19 10 9 12 -1 12S-21 10 -29 3C-35 -3 -38 -11 -35 -20C-36 -28 -36 -38 -32 -47Z';
  mount(ctx, tail, body, head);
  const ink = 'rgba(16, 12, 40, 0.7)', silver = 'rgba(206, 208, 244, 0.72)';
  plate(ctx, tail, FUR, () => cut(ctx, silver, 1.2, [22, 41, 34, 42, 41, 32], [40, 30, 43, 24, 41, 17]), { depth: 3 });
  plate(ctx, body, FUR, () => {
    shape(ctx, 'M-12 8C-12 20 -8 28 -1 33C6 28 10 20 10 8Z', '#f3ecff');
    cut(ctx, 'rgba(110, 96, 160, 0.7)', 1.3, [-6, 18, -4, 25, -1, 29], [4, 18, 3, 25, -1, 29], [-1, 17, -1.6, 22, -1, 27]);
    cut(ctx, ink, 2.4, [-9, 47, -11, 40, -8, 33], [7, 47, 9, 40, 6, 33], [-1, 47, -1.4, 41, -1, 35]);
    cut(ctx, silver, 1.2, [-24, 40, -25, 32, -20, 22], [-20.6, 41, -21, 34, -17, 26, 0.9], [22, 40, 22, 32, 18, 22, 0.7]);
  }, { depth: 5 });
  plate(ctx, head, FUR, () => {
    for (const s of [-1, 1]) at(ctx, -1, 0, 0, () => {
      shape(ctx, 'M29 -41C31 -35 31 -31 30 -25C27 -30 23 -33 18.6 -35C22 -38 26 -40 29 -41Z', '#ef9fb8');
      cut(ctx, 'rgba(120, 30, 80, 0.55)', 1.1, [28.4, -38, 26, -35, 24, -33], [29.6, -33, 27.6, -31.6, 26, -31]);
      cut(ctx, silver, 1.3, [31, -8, 30, -1, 24, 3.4], [28, -7, 27, -2, 22.6, 1.6, 0.9]);
    }, s, 1);
    shape(ctx, 'M-1 -4C5 -4 11 1 11 6C11 11 5 13 -1 13S-13 11 -13 6C-13 1 -7 -4 -1 -4Z', '#efe8ff');
  }, { depth: 5 });
  for (const s of [-1, 1]) at(ctx, -1, 0, 0, () => {
    const lids = 'M4.6 -12C5.4 -19.6 11 -23 16.6 -22C22.4 -21 25.6 -16.6 25 -11.4C24.2 -5.6 19.6 -2.4 14 -3C8 -3.6 4.2 -7 4.6 -12Z';
    stroke(ctx, lids, '#0c0920', 4);
    const p = new Path2D(lids);
    ctx.fillStyle = down(ctx, -21, -3, '#f2b52f', '#ffe06a', '#fff6b8'); ctx.fill(p);
    within(ctx, p, () => { ctx.fillStyle = '#120b26'; ctx.beginPath(); ctx.ellipse(14.4, -12, 6.8, 8.2, 0, 0, 7); ctx.fill(); });
  }, s, 1);
  [[-18, -16], [10.8, -16]].forEach(([x, y]) => { dot(ctx, x, y, 3, '#fff'); dot(ctx, x + 5, y + 7.4, 1.3, '#ffeeb0'); });
  shape(ctx, 'M-1 4C-4.6 1.6 -5 -0.4 -3 -0.8H1C3 -0.4 2.6 1.6 -1 4Z', '#e8608a');
  cut(ctx, '#2a1c48', 1.8, [-1, 3.4, -2, 8.4, -7, 7], [-1, 3.4, 0, 8.4, 5, 7]);
  cut(ctx, '#ffe9ac', 1.4, [-12, 4, -24, 2, -34, 5], [-12, 7, -22, 7.4, -31, 12], [10, 4, 22, 2, 32, 5], [10, 7, 20, 7.4, 29, 12]);
  // A gilt moon on the brow, a star at the throat.
  at(ctx, -1.4, -28, -0.35, () => shape(ctx, crescent(5), '#ffdf80'));
  at(ctx, -1, 19, 0, () => { shape(ctx, SPARK(9.6), '#4a260a'); shape(ctx, SPARK(7.4), '#ffd466'); });
}

function owl(ctx) {
  const body = 'M0 -47C21 -48 35 -37 35 -21C35 -13 31 -9 32 0C34 22 22 41 0 42C-22 41 -34 22 -32 0C-31 -9 -35 -13 -35 -21C-35 -37 -21 -48 0 -47Z';
  const wing = 'M29 -3C43 6 45 28 24 43C13 34 13 12 21 0Z';
  const left = 'M-29 -3C-43 6 -45 28 -24 43C-13 34 -13 12 -21 0Z';
  const perch = 'M-45 41C-30 37 28 42 45 38Q48 42 45 45C28 48 -30 44 -43 47Q-48 44 -45 41Z';
  mount(ctx, perch, body, wing, left);
  plate(ctx, perch, { light: '#b08b6c', base: '#7c5640', dark: '#4d3026', ink: FEATHER.ink }, () => cut(ctx, 'rgba(40, 18, 10, 0.6)', 1.2, [-38, 43, -26, 41, -14, 43], [16, 44, 28, 43.4, 40, 42]), { depth: 2 });
  plate(ctx, body, { light: '#f3d9b0', base: '#d6a876', dark: '#9b6b48', ink: FEATHER.ink }, () => {
    shape(ctx, 'M-19 2H19C22 22 14 40 0 40S-22 22 -19 2Z', '#fff4dd');
    cut(ctx, 'rgba(120, 66, 30, 0.6)', 1.3, ...mirrored([[8, -44.6, 20, -43, 28, -33], [14, -41, 23, -37.6, 28.4, -29.4]]));
    for (const [x, y] of [[-8, 15], [0, 12], [8, 15], [-4, 21], [4, 21], [-8, 27], [0, 28], [8, 27], [-3.6, 34], [3.6, 34]]) cut(ctx, '#c58a3c', 1.9, [x - 2.8, y - 1.2, x - 0.6, y + 1, x, y + 2.4], [x + 2.8, y - 1.2, x + 0.6, y + 1, x, y + 2.4]);
  }, { depth: 4 });
  for (const [d, s] of [[left, -1], [wing, 1]]) plate(ctx, d, FEATHER, () => {
    cut(ctx, 'rgba(50, 22, 10, 0.72)', 1.9, ...[[36, 6, 27, 12, 18, 9], [39, 14, 28, 20, 16, 17], [39, 22, 28, 28, 16, 25], [36, 30, 27, 35, 18, 32]].map(q => q.map((v, i) => (i % 2 ? v : v * s))));
    [[26, 5], [22, 14], [31, 13.6], [22, 22], [31, 21.6], [25, 30]].forEach(([x, y]) => dot(ctx, x * s, y - 0.6, 1.4, '#ffe3a0'));
  }, { depth: 3 });
  const face = 'M0 -31C-6 -42 -28 -42 -29 -23C-29 -9 -13 0 0 6C13 0 29 -9 29 -23C28 -42 6 -42 0 -31Z';
  stroke(ctx, face, '#5d3218', 4.2); stroke(ctx, face, foil(ctx, 34), 1.8);
  const mask = new Path2D(face);
  ctx.fillStyle = down(ctx, -40, 6, '#fffdf6', '#fff5e2', '#f3d9b8'); ctx.fill(mask);
  within(ctx, mask, () => {
    cut(ctx, 'rgba(170, 110, 66, 0.6)', 1.1, ...mirrored(many(7, (i, t) => { const a = -1.5 + t * 2.5, c = Math.cos(a), n = Math.sin(a); return [13 + 15.4 * c, -21 + 15.4 * n, 13 + 13 * c, -21 + 13 * n, 13 + 10.6 * c, -21 + 10.6 * n]; })));
    cut(ctx, 'rgba(196, 128, 80, 0.5)', 2.4, [0, -31, -1.6, -24, -3, -17], [0, -31, 1.6, -24, 3, -17]);
  });
  for (const s of [-1, 1]) {
    dot(ctx, 13 * s, -20, 9.4, '#2c1410');
    dot(ctx, 13 * s, -20, 7.8, glow(ctx, 13 * s, -15, 11, '#a9602c', '#4e2417', '#1c0c12'));
    dot(ctx, 13 * s, -20, 4.8, '#140810');
    dot(ctx, 13 * s - 3, -23.4, 2.9, '#fff'); dot(ctx, 13 * s + 3, -16, 1.4, '#ffdfa6');
  }
  plate(ctx, 'M0 -16C4 -14 5 -8 0 -1C-5 -8 -4 -14 0 -16Z', GILT, undefined, { depth: 1.6, r: 14, edge: 3 });
  for (const x of [-8, 8]) plate(ctx, `M${x - 5} 39Q${x - 5} 36 ${x - 2.6} 36.4Q${x} 34.6 ${x + 2.6} 36.4Q${x + 5} 36 ${x + 5} 39Q${x + 4} 44 ${x + 2.4} 41.6Q${x} 45 ${x - 2.4} 41.6Q${x - 4} 44 ${x - 5} 39Z`, GILT, undefined, { depth: 1, r: 40, edge: 3 });
}

// Flying, with a star held to its breast.
const PLUME = { light: '#a99bff', base: '#5a43c8', dark: '#2c1a80', ink: '#0d0630' };
const WING = 'M16 8C12 -12 -6 -34 -30 -47C-33 -38 -31 -31 -26 -25C-32 -26 -38 -24 -42 -20C-37 -12 -31 -8 -25 -6C-30 -4 -34 -1 -36 4C-22 18 4 22 16 8Z';
const FAR_WING = 'M22 0C20 -18 10 -36 -4 -47C-10 -38 -8 -20 4 0Z';
function raven(ctx, lift = 1) {
  const tail = 'M-18 14L-47 28L-39 33L-44 41L-32 40L-8 32Z', beak = 'M36 -23C42 -23 47 -19 49 -13C44 -11 39 -10 34 -11Z';
  const body = 'M-26 20C-24 2 -8 -8 10 -12C12 -28 26 -34 36 -26C44 -18 41 -4 34 10C26 30 4 40 -14 33C-23 30 -27 26 -26 20Z';
  const near = beaten(WING, 8, lift), far = beaten(FAR_WING, 0, lift);
  mount(ctx, far, tail, body, beak, near);
  plate(ctx, far, { ...PLUME, light: '#7c6ae0', base: '#3c2a98' }, undefined, { depth: 3 });
  plate(ctx, tail, NIGHT, () => cut(ctx, 'rgba(180, 190, 255, 0.7)', 1.2, [-42, 29, -28, 25, -14, 20], [-40, 38, -26, 34, -12, 28]), { depth: 3 });
  plate(ctx, beak, GILT, () => cut(ctx, 'rgba(84, 42, 8, 0.8)', 1.2, [35, -16, 41, -17, 48, -13]), { depth: 2, r: 20, edge: 3.4 });
  plate(ctx, body, NIGHT, () => cut(ctx, 'rgba(180, 190, 255, 0.65)', 1.3, [34, -6, 32, 6, 25, 15], [30, -4, 27, 6, 21, 13], [-16, 29, -4, 34, 8, 30]), { depth: 5 });
  plate(ctx, near, PLUME, () => {
    const quills = [[8, 5, -8, -22, -28, -42], [4, 7, -16, -14, -38, -20], [2, 10, -16, 2, -33, 4]].map(q => q.map((v, i) => (i % 2 ? 8 + (v - 8) * lift : v)));
    cut(ctx, 'rgba(10, 4, 50, 0.7)', 2, ...quills);
    cut(ctx, 'rgba(255, 226, 150, 0.85)', 1.2, ...quills.map(q => q.map((v, i) => (i % 2 ? v - 3 : v))));
  }, { depth: 4 });
  dot(ctx, 28, -18, 6, '#0a0826'); dot(ctx, 28, -18, 4.6, '#ffd84a'); dot(ctx, 28.8, -18, 2.5, '#120b26'); dot(ctx, 26.8, -19.8, 1.4, '#fff');
  spark(ctx, 16, 24, 15, '#4a260a'); spark(ctx, 16, 24, 12, '#ffe9a4');
}

// ---- Specials: white gold, and no kind's colour ---------------------------

const starPath = (n, R, r, turn = -Math.PI / 2) => `M${many(n * 2, i => { const q = i % 2 ? r : R, a = turn + (i * Math.PI) / n; return `${(q * Math.cos(a)).toFixed(2)} ${(q * Math.sin(a)).toFixed(2)}`; }).join('L')}Z`;

function comet(ctx, turn) {
  const tail = 'M0 -20C13 -19 23 -13.4 36 -16.4C31.5 -12 29.6 -9.6 28.4 -6.8C35 -6.4 42 -3.6 48 0C42 3.6 35 6.4 28.4 6.8C29.6 9.6 31.5 12 36 16.4C23 13.4 13 19 0 20Z';
  const back = 'M0 -20C-13 -19 -23 -13.4 -36 -16.4C-31.5 -12 -29.6 -9.6 -28.4 -6.8C-35 -6.4 -42 -3.6 -48 0C-42 3.6 -35 6.4 -28.4 6.8C-29.6 9.6 -31.5 12 -36 16.4C-23 13.4 -13 19 0 20Z';
  at(ctx, 0, 0, turn, () => {
    at(ctx, 0, 0, 0, () => dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 236, 180, 0.75)', 'rgba(255, 226, 150, 0.3)', 'rgba(255, 220, 140, 0)')), 1, 0.72);
    const both = new Path2D(tail + back);
    ctx.strokeStyle = foil(ctx); ctx.lineWidth = 6.8; ctx.stroke(both);
    for (const [d, s] of [[tail, 1], [back, -1]]) plate(ctx, d, GLOW, path => {
      const g = ctx.createLinearGradient(0, 0, 47 * s, 0);
      g.addColorStop(0.3, '#f0b558'); g.addColorStop(0.62, '#ffe09a'); g.addColorStop(1, '#fffdf0');
      ctx.fillStyle = g; ctx.fill(path);
      cut(ctx, 'rgba(120, 72, 30, 0.7)', 1.6, ...[[14, -14, 23, -10.6, 31, -13.4], [16, -8, 22, -7, 27, -8.4], [18, -2.6, 30, -2.8, 42, -1], [18, 2.6, 30, 2.8, 42, 1], [16, 8, 22, 7, 27, 8.4], [14, 14, 23, 10.6, 31, 13.4]].map(q => q.map((v, i) => (i % 2 ? v : v * s))));
    }, { depth: 1 });
  });
  const head = starPath(5, 25, 13);
  mount(ctx, head);
  plate(ctx, head, GLOW, () => {
    for (let i = 0; i < 5; i++) at(ctx, 0, 0, (i * Math.PI * 2) / 5, () => {
      shape(ctx, 'M0 0L0 -30L8.6 -11.8Z', 'rgba(243, 190, 92, 0.6)');
      cut(ctx, 'rgba(120, 72, 30, 0.55)', 1, [1, -15, 3, -15.2, 6, -16], [1, -19, 2.4, -19.2, 4.4, -19.8], [1, -23, 1.8, -23.2, 2.8, -23.6]);
    });
  }, { depth: 1 });
  spark(ctx, 0, 0.6, 10.6, '#c98a34'); spark(ctx, 0, 0.6, 8.2, '#ffffff');
}

function bomb(ctx) {
  dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 244, 210, 0.8)', 'rgba(255, 230, 170, 0)'));
  mount(ctx, ring(43));
  plate(ctx, ring(43), NIGHT, () => {
    const straight = many(12, i => ray((i * Math.PI) / 6, 25, 40, 0.13)).join('');
    shape(ctx, straight, foil(ctx, 40));
    for (let i = 0; i < 12; i++) at(ctx, 0, 0, ((i + 0.5) * Math.PI) / 6, () => { dot(ctx, 34.5, 0, 1.7, '#fff0bd'); cut(ctx, '#e9bf66', 1.6, [26, 0, 29, 0, 32, 0]); });
  }, { depth: 5, shine: 0.45 });
  stroke(ctx, ring(41.4), foil(ctx), 1.3);
  stroke(ctx, ring(26), NIGHT.ink, 5); stroke(ctx, ring(26), foil(ctx, 28), 2.4);
  plate(ctx, ring(25), { ...IVORY, light: '#ffffff', base: '#fff6dd', dark: '#e6c48c' }, () => {
    const ink = 'rgba(128, 82, 48, 0.62)';
    cut(ctx, ink, 1.3, [22.5, -7, 23, 9, 11, 21.6], [19.4, 0, 19, 11, 9, 19.4], [16, 7, 14.6, 13, 8, 17, 0.8]);
    [[-15, 4], [13.4, 4]].forEach(([x, y]) => dot(ctx, x, y, 5.4, glow(ctx, x, y, 5.4, 'rgba(240, 150, 110, 0.5)', 'rgba(240, 150, 110, 0)')));
  }, { depth: 4, r: 25, edge: 0.1 });
  const line = '#5a3324';
  cut(ctx, line, 2.4, ...mirrored([[4.4, -3, 9.6, 2.6, 15, -3.4]]));
  cut(ctx, line, 1.6, ...mirrored([[2.6, -8.4, 8, -13.4, 15.4, -9.4]]));
  cut(ctx, line, 1.5, [-2.6, -8.4, -1.4, 0, -3, 5], [-3, 5, 0, 7.6, 3, 5]);
  cut(ctx, line, 2, [-6, 11, 0, 15, 6, 11]);
  cut(ctx, line, 1.1, [-2.4, 15.8, 0, 17, 2.4, 15.8]);
}

function prism(ctx) {
  dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 255, 255, 0.75)', 'rgba(255, 246, 220, 0)'));
  const HUES = [['#ff9a92', '#e62d49'], ['#ffc680', '#f7791f'], ['#fff3a0', '#f7c327'], ['#a8f5ba', '#1fb067'], ['#a4deff', '#2a80ea'], ['#d6b1ff', '#7d3bdb']];
  const lozenge = 'M0 0L-13 -22.5L0 -45L13 -22.5Z', turnBy = i => (i * Math.PI) / 3;
  const rays = many(6, i => ray(turnBy(i), 20, 41, 0.17)).join('');
  stroke(ctx, rays, '#2a1240', 3.4); shape(ctx, rays, '#ffe9a8');
  const outline = starPath(6, 45, 26);
  mount(ctx, outline);
  stroke(ctx, outline, '#2a1240', 4.4);
  HUES.forEach(([light, deep], i) => at(ctx, 0, 0, turnBy(i), () => {
    shape(ctx, lozenge, light); shape(ctx, 'M0 0V-45L13 -22.5Z', deep);
    shape(ctx, 'M0 -8L-6.6 -22.5L0 -36Z', 'rgba(255, 255, 255, 0.5)');
    shape(ctx, 'M0 -8L6.6 -22.5L0 -36Z', 'rgba(255, 255, 255, 0.26)');
    cut(ctx, 'rgba(30, 8, 60, 0.5)', 1.1, ...many(4, (j, t) => [1.6, -40 + t * 13, 3.4, -38 + t * 12, 4 + t * 6.6, -36 + t * 10.6]));
  }));
  stroke(ctx, many(6, i => `M0 0L${26 * Math.cos(turnBy(i))} ${26 * Math.sin(turnBy(i))}`).join(''), foil(ctx, 26), 1.7);
  stroke(ctx, outline, foil(ctx), 1.6);
  dot(ctx, 0, 0, 15, glow(ctx, 0, 0, 15, '#ffffff', 'rgba(255, 255, 255, 0.7)', 'rgba(255, 255, 255, 0)'));
  spark(ctx, 0, 0, 19, '#ffffff'); at(ctx, 0, 0, Math.PI / 4, () => shape(ctx, SPARK(11), '#fff6d8'));
}

// ---- Obstacles ----------------------------------------------------------

// A rounded square, as a function of the angle.
const square = (a, r, k = 0.62) => { const f = v => Math.sign(v) * Math.abs(v) ** k; return [r * f(Math.cos(a)), r * f(Math.sin(a))]; };

function thorns(ctx) {
  const N = 288, WAVES = 5;
  const strand = (phase, from = 0, to = N) => `M${many(to - from + 1, i => { const a = ((from + i) * Math.PI * 2) / N, [x, y] = square(a, 40.5 + 3.8 * Math.sin(a * WAVES + phase)); return `${x.toFixed(2)} ${y.toFixed(2)}`; }).join('L')}`;
  const vine = (d, ink = d) => {
    ctx.lineCap = 'butt';
    [['#1c0716', 8.2], ['#7b3550', 5.4], ['#a8566a', 3]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(new Path2D(w > 8 ? ink : d)); });
    at(ctx, -0.7, -0.9, 0, () => { ctx.strokeStyle = '#f0b3a4'; ctx.lineWidth = 0.9; ctx.stroke(new Path2D(d)); });
  };
  // Thorns first, so the vines grow over their roots.
  ctx.save();
  many(20, i => {
    const a = ((i + 0.5) * Math.PI) / 10, s = i % 2 ? 0 : Math.PI, [x, y] = square(a, 40.5 + 3.8 * Math.sin(a * WAVES + s)), inward = i % 2 === 0;
    const turn = Math.atan2(y, x) + (inward ? -Math.PI / 2 : Math.PI / 2) + (inward ? 0.35 : -0.35), size = inward ? 0.9 : 0.5;
    at(ctx, x, y, turn, () => { const d = 'M-5 0C-2.6 -4 -1 -9 1.6 -15C2.2 -9 3.4 -4 5 0Z'; stroke(ctx, d, '#1c0716', 3); shape(ctx, d, down(ctx, -15, 0, '#fff2c4', '#eab95c', '#a8566a')); }, size);
  });
  vine(strand(0, 0, N + 2)); vine(strand(Math.PI, 0, N + 2));
  // Lift the first strand back over at every other crossing.
  many(WAVES, i => { const mid = Math.round(((i + 0.5) * 2 * N) / (WAVES * 2)); vine(strand(0, mid - 15, mid + 15), strand(0, mid - 13, mid + 13)); });
  ctx.restore();
  const LEAVES = [[-31, -34, -0.9], [32, 34, 2.2], [35, -29, 0.5], [-35, 30, -2.6]];
  LEAVES.forEach(([x, y, a]) => at(ctx, x, y, a, () => plate(ctx, 'M0 4C-8 0 -8 -8 0 -15C8 -8 8 0 0 4Z', { ...LEAF, light: '#8a4f74', base: '#63305a', dark: '#3a1739', ink: '#1c0716' }, () => cut(ctx, '#f0c878', 1.4, [0, 3, 0.4, -5, 0, -13], [0, -2, 2, -4, 4, -6], [0, -2, -2, -4, -4, -6]), { depth: 1.4, r: 14, edge: 3 }), 0.8));
}

const PANE = 'M-33 -46H33Q34 -34 46 -33V33Q34 34 33 46H-33Q-34 34 -46 33V-33Q-34 -34 -33 -46Z';
const INNER = 'M-27 -37H27Q29 -29 37 -27V27Q29 29 27 37H-27Q-29 29 -37 27V-27Q-29 -29 -27 -37Z';
function shell(ctx, layers) {
  const pane = new Path2D(PANE), whole = layers > 1;
  const g = ctx.createLinearGradient(-40, -46, 40, 46);
  [['rgba(236, 250, 255, 0.5)', 0], ['rgba(160, 214, 255, 0.24)', 0.5], ['rgba(90, 140, 235, 0.46)', 1]].forEach(([c, t]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fill(pane);
  within(ctx, pane, () => {
    // The bevel: four mitred sides, bright to dark round the light.
    const cutout = new Path2D(PANE); cutout.addPath(new Path2D(INNER));
    ctx.save(); ctx.clip(cutout, 'evenodd');
    [['M0 0L-60 -60H60Z', 'rgba(255, 255, 255, 0.72)'], ['M0 0L-60 -60V60Z', 'rgba(222, 244, 255, 0.58)'], ['M0 0L60 -60V60Z', 'rgba(84, 134, 226, 0.52)'], ['M0 0L-60 60H60Z', 'rgba(48, 88, 196, 0.56)']].forEach(([d, c]) => shape(ctx, d, c));
    ctx.restore();
    shape(ctx, 'M-37 14L14 -37H25L-37 25Z', 'rgba(255, 255, 255, 0.24)');
    shape(ctx, 'M-37 30L30 -37H33L-37 34Z', 'rgba(255, 255, 255, 0.24)');
  });
  stroke(ctx, INNER, 'rgba(236, 250, 255, 0.85)', 1.2);
  // Ferns of frost, engraved in from the corners.
  for (const [sx, sy] of [[-1, -1], [1, 1], ...(whole ? [[1, -1], [-1, 1]] : [])]) at(ctx, 34 * sx, 34 * sy, 0, () => {
    for (const [c, w] of [['rgba(20, 50, 130, 0.45)', 3.2], ['#f4fcff', 1.9]]) cut(ctx, c, w, [0, 0, -9, -8, -20, -20], ...[4, 8.6, 13].flatMap((p, i) => { const l = 8.6 - i * 2; return [[-p, -p, -p - l * 0.5, -p + 1, -p - l * 1.15, -p - 0.6], [-p, -p, -p + 1, -p - l * 0.5, -p - 0.6, -p - l * 1.15]]; }));
  }, sx, sy);
  stroke(ctx, PANE, '#0f2a68', 7); stroke(ctx, PANE, '#bfe6ff', 3.8); stroke(ctx, PANE, '#ffffff', 1.4);
  if (whole) return;
  // Struck: splinters gone from the rim, and forked cracks across the pane.
  const cracks = 'M20 -46L10 -27L15 -15L-3 -3L-9 14L-25 21L-32 46M15 -15L31 -9L46 -14M-9 14L6 24L11 46M-3 -3L-20 -9L-46 -5M31 -9L34 8M-20 -9L-24 -21M6 24L21 22';
  const chips = 'M13 -49L20 -31L30 -49ZM-49 -11L-34 -5L-49 5ZM4 49L10 34L19 49Z';
  ctx.save(); ctx.lineJoin = 'miter';
  shape(ctx, chips, '#1b1238'); stroke(ctx, 'M13 -48L20 -31L30 -48M-48 -11L-34 -5L-48 5M4 48L10 34L19 48', '#e8f7ff', 1.8);
  stroke(ctx, cracks, 'rgba(10, 32, 96, 0.72)', 4.8); stroke(ctx, cracks, '#ffffff', 2.1);
  ctx.restore();
}

function tombstone(ctx) {
  const stone = 'M-29 37V-10C-29 -29 -14 -36 0 -47C14 -36 29 -29 29 -10V37Z', step = 'M-38 34H38Q41 34 41 37V46H-41V37Q-41 34 -38 34Z';
  mount(ctx, stone, step);
  plate(ctx, stone, STONE, () => {
    const inner = 'M-21 40V-9C-21 -23 -10 -29 0 -37C10 -29 21 -23 21 -9V40Z';
    stroke(ctx, inner, 'rgba(38, 38, 80, 0.75)', 1.8);
    at(ctx, 1.2, 1.3, 0, () => stroke(ctx, inner, 'rgba(255, 255, 255, 0.5)', 1));
    const ink = 'rgba(32, 32, 74, 0.58)';
    cut(ctx, ink, 1.5, ...many(10, (i, t) => [29, -13 + t * 45, 25.6, -11 + t * 45, 22.4, -11 + t * 45 + (i % 2)]));
    cut(ctx, ink, 1.2, ...many(6, (i, t) => [20.4, 0 + t * 30, 16, 2.6 + t * 30, 11 + (i % 2) * 3, 2.4 + t * 30]));
    cut(ctx, ink, 1.8, [-28, -4, -20, 0, -21, 6], [-21, 6, -15, 9, -16, 15, 0.8], [-20.6, 3, -25, 7, -25, 12, 0.7]);
  }, { depth: 6 });
  // A gilt moon and stars let into the stone, and a winged hourglass of dots below.
  at(ctx, 0, -10, 0, () => {
    const rays = many(9, (i, t) => ray(-Math.PI * (1.02 - 1.04 * t), 13.6, i % 2 ? 16.4 : 19, i % 2 ? 0.05 : 0.08)).join('');
    shape(ctx, rays, '#4a3a5c');
    at(ctx, -0.5, -0.6, 0, () => shape(ctx, rays, '#ffe3a0'));
    at(ctx, 0, 0, -0.5, () => { stroke(ctx, crescent(10), '#2f2a55', 3.6); shape(ctx, crescent(10), foil(ctx, 11)); });
  });
  spark(ctx, 4.6, -11, 4, '#fff0ba');
  cut(ctx, '#363462', 2.6, [-13, 10, 0, 9, 13, 10], [-9.6, 16.4, 0, 15.6, 9.6, 16.4]);
  plate(ctx, step, STONE, () => cut(ctx, 'rgba(32, 32, 74, 0.55)', 1.4, ...many(9, (i, t) => [4 + t * 36, 46, 6 + t * 34, 42, 5 + t * 35, 38.6])), { depth: 3 });
  // Ivy creeping up both sides.
  const IVY = 'M0 2C-3 0 -9 1 -8 -5C-12 -7 -7 -12 -4 -10C-3 -14 -1 -16 0 -18C1 -16 3 -14 4 -10C7 -12 12 -7 8 -5C9 1 3 0 0 2Z';
  stroke(ctx, 'M-42 44C-30 42 -34 24 -27 14M40 45C30 42 34 34 28 27', '#0b2b2c', 3.6);
  stroke(ctx, 'M-42 44C-30 42 -34 24 -27 14M40 45C30 42 34 34 28 27', '#5aa08e', 1.5);
  [[-28, 19, 0.2, 0.62], [-34, 30, -0.9, 0.66], [-27, 33, 0.9, 0.62], [-38, 45, -0.6, 0.78], [-25, 47, 0.25, 0.82], [29, 32, 0.2, 0.62], [38, 45.6, 0.35, 0.74], [26, 47, -0.4, 0.74]].forEach(([x, y, a, k]) => at(ctx, x, y, a, () => plate(ctx, IVY, LEAF, () => cut(ctx, '#d6eccb', 1.5, [0, 1, 0, -8, 0, -15], [0, -3, 4, -4, 6, -6], [0, -3, -4, -4, -6, -6]), { depth: 1.6, r: 16, edge: 4 }), k));
}

function nightshade(ctx) {
  const LEAFY = 'M0 3C-11 -2 -13 -13 0 -28C13 -13 11 -2 0 3Z';
  const VINE = 'M0 0C-4 -20 -20 -24 -32 -18C-42 -13 -42 -4 -34 3';
  dot(ctx, 0, 0, 44, glow(ctx, 0, 0, 44, 'rgba(6, 22, 30, 0.95)', 'rgba(8, 26, 34, 0.8)', 'rgba(8, 26, 34, 0)'));
  const four = paint => many(4, i => at(ctx, 0, 0, (i * Math.PI) / 2, paint));
  four(() => { stroke(ctx, VINE, foil(ctx), 7); });
  four(() => { stroke(ctx, VINE, LEAF.ink, 5.2); stroke(ctx, VINE, '#4f9c8c', 2.6); });
  four(() => {
    for (const [x, y, a, k] of [[-27, -20, -0.86, 0.95], [-12, -15, 0.36, 1.05]]) at(ctx, x, y, a, () => {
      stroke(ctx, LEAFY, foil(ctx, 28), 7.2);
      plate(ctx, LEAFY, LEAF, () => cut(ctx, 'rgba(206, 240, 214, 0.85)', 1.5, [0, 2, 0.4, -12, 0, -25], ...mirrored([[0, -3, 4, -5, 7.6, -9.6], [0, -9, 3.4, -11, 6, -15.6], [0, -15, 2, -17, 3.4, -20]])), { depth: 2.4, r: 26 });
    }, k);
  });
  // Black berries, each with its bead of light.
  four(() => {
    for (const [x, y, r] of [[-34, 3, 6.4]]) {
      dot(ctx, x, y, r + 1.5, '#e8b85c'); dot(ctx, x, y, r + 0.4, '#0a0618');
      dot(ctx, x, y, r - 0.6, glow(ctx, x - 2, y - 2, r * 1.5, '#8d6bc4', '#33205e', '#150a30'));
    }
  });
  [[-34, 3], [34, -3], [3, 34], [-3, -34]].forEach(([x, y]) => dot(ctx, x - 2, y - 2.2, 1.7, '#ffffff'));
  // The flower: five swept petals round a gold cone.
  const PETAL = 'M0 0C-11 -7 -13 -17 0 -30C13 -17 11 -7 0 0Z';
  const five = paint => many(5, i => at(ctx, 0, 0, (i * Math.PI * 2) / 5, paint));
  five(() => stroke(ctx, PETAL, foil(ctx, 26), 7));
  five(() => plate(ctx, PETAL, { light: '#e3bcf5', base: '#a964cf', dark: '#6a2f97', ink: '#220a40' }, () => cut(ctx, 'rgba(48, 8, 80, 0.6)', 1.5, [0, -6, 0.3, -14, 0, -23], [3, -8, 5, -12, 3.6, -17, 0.8], [-3, -8, -5, -12, -3.6, -17, 0.8]), { depth: 1.6, r: 26 }));
  shape(ctx, starPath(5, 11, 5), '#3c1206'); shape(ctx, starPath(5, 9, 4.4), '#ffd257');
  dot(ctx, 0, 0, 4.4, '#7a4310'); dot(ctx, 0, 0, 3.4, glow(ctx, -1, -1, 4, '#fffbe0', '#ffd257'));
}

// A great iron pot of green brew. A star lights on it each time it is fed.
function pot(ctx, layers) {
  const fed = 4 - layers, body = 'M-41 -14C-52 12 -42 40 0 40S52 12 41 -14Z', rim = 'M-46 -17A46 10.5 0 1 1 46 -17A46 10.5 0 1 1 -46 -17Z', brew = 'M-39 -18A39 6.6 0 1 1 39 -18A39 6.6 0 1 1 -39 -18Z';
  const feet = 'M-31 29L-35 45Q-31 49 -26 46L-16 36ZM31 29L35 45Q31 49 26 46L16 36Z';
  dot(ctx, 0, -20, 34, glow(ctx, 0, -20, 34, `rgba(120, 255, 170, ${0.3 + fed * 0.16})`, 'rgba(60, 220, 140, 0)'));
  mount(ctx, feet, body, rim);
  plate(ctx, feet, PURPLE, undefined, { depth: 3 });
  plate(ctx, body, PURPLE, () => {
    cut(ctx, 'rgba(31, 7, 72, 0.7)', 1.6, [45, -4, 47, 22, 17, 38], [41, 4, 40, 22, 16, 34]);
    cut(ctx, 'rgba(236, 216, 255, 0.85)', 2.6, [-41, -4, -43, 14, -31, 28]);
  }, { depth: 7 });
  plate(ctx, rim, GILT, undefined, { depth: 1.6, r: 34 });
  stroke(ctx, brew, GREEN.ink, 2.4); shape(ctx, brew, GREEN.base);
  within(ctx, new Path2D(brew), () => shape(ctx, 'M-46 -15Q-10 -22 46 -16V0H-46Z', GREEN.light));
  for (const [x, y, r] of [[-14, -21, 5.6], [16, -20, 4.6], [2, -27, 7.4], [-25, -26, 5], [26, -29, 6], [-9, -38, 5.4], [13, -41, 4.4]].slice(0, 1 + fed * 2)) {
    dot(ctx, x, y, r + 1.2, GREEN.ink); dot(ctx, x, y, r, glow(ctx, x - r * 0.3, y - r * 0.4, r * 1.3, '#ffffff', GREEN.light, GREEN.base));
  }
  STARS.forEach(([x, y], i) => {
    dot(ctx, x, y, 8.6, PURPLE.ink); dot(ctx, x, y, 7.4, i < fed ? glow(ctx, x, y, 7.4, '#fffbe0', '#f7b830') : '#2c0f63');
    spark(ctx, x, y, 7, i < fed ? '#ffffff' : '#6a3fb4');
  });
}
const STARS = [[-28, 9], [-10, 17], [10, 17], [28, 9]];

// A shut gate of night and gilt, with the moon for a lock.
function gate(ctx) {
  const arch = 'M-44 47V-14C-44 -36 -26 -47 0 -47S44 -36 44 -14V47Z', inner = 'M-34 44V-12C-34 -28 -20 -37 0 -37S34 -28 34 -12V44Z';
  mount(ctx, arch);
  plate(ctx, arch, STONE, () => cut(ctx, 'rgba(32, 32, 74, 0.6)', 1.6, ...mirrored([[44, 24, 39, 25, 33, 24], [44, 2, 39, 2, 33, 0], [41, -22, 36, -18, 31, -17], [27, -39, 24, -34, 22, -29], [9, -47, 8, -42, 7, -36]])), { depth: 4 });
  plate(ctx, inner, NIGHT, () => dot(ctx, 0, -4, 40, glow(ctx, 0, -4, 38, 'rgba(150, 130, 255, 0.55)', 'rgba(90, 80, 200, 0)')), { depth: 3, shine: 0.25 });
  within(ctx, new Path2D(inner), () => {
    for (const x of [-25, -12.5, 0, 12.5, 25]) { stroke(ctx, `M${x} -44V48`, '#2c1505', 6); stroke(ctx, `M${x} -44V48`, foil(ctx), 3.4); }
    for (const y of [-19, 30]) { stroke(ctx, `M-40 ${y}H40`, '#2c1505', 6); stroke(ctx, `M-40 ${y}H40`, foil(ctx), 3.4); }
  });
  dot(ctx, 0, 6, 20.6, '#2c1505'); dot(ctx, 0, 6, 18.8, foil(ctx, 20)); dot(ctx, 0, 6, 15.4, NIGHT.ink);
  dot(ctx, 0, 6, 14.4, glow(ctx, -3, 2, 18, '#5a57b8', '#2b2a72', '#141542'));
  at(ctx, -0.6, 6, -0.5, () => shape(ctx, crescent(10.4), '#ffe07a'));
  spark(ctx, 6, 5, 4, '#fff6cf');
}

// A little lost ghost, a moon on its brow.
const SPIRIT = { light: '#ffffff', base: '#e9e6ff', dark: '#a7a2e2', ink: '#231b57' };
function ghost(ctx) {
  const sheet = 'M-34 42V-7C-34 -31 -19 -46 0 -46S34 -31 34 -7V42L22.6 33L11.4 45L0 34L-11.4 45L-22.6 33Z', arm = 'M31 6C39 3 46 8 45 15C44 22 36 23 30 20Z';
  dot(ctx, 0, 2, 49, glow(ctx, 0, 0, 49, 'rgba(190, 180, 255, 0.55)', 'rgba(150, 140, 240, 0.28)', 'rgba(150, 140, 240, 0)'));
  const arms = paint => { for (const s of [-1, 1]) at(ctx, 0, 0, 0, paint, s, 1); };
  arms(() => stroke(ctx, arm, foil(ctx), 7.6));
  mount(ctx, sheet);
  arms(() => plate(ctx, arm, SPIRIT, undefined, { depth: 2 }));
  plate(ctx, sheet, SPIRIT, () => {
    const fold = 'rgba(70, 58, 150, 0.55)';
    cut(ctx, fold, 1.8, ...mirrored([[11.4, 45, 13, 34, 10, 24], [22.6, 34, 24, 27, 22, 20], [29, 40, 30, 32, 29, 26, 0.8]]), [0, 35, 0.6, 30, 0, 25]);
    cut(ctx, 'rgba(255, 255, 255, 0.9)', 1.6, [-28, -8, -27, -28, -12, -38], [-24, -4, -23, -18, -17, -25, 0.8]);
    for (const s of [-1, 1]) dot(ctx, s * 21, 9, 6.4, glow(ctx, s * 21, 9, 6.4, 'rgba(255, 120, 170, 0.75)', 'rgba(255, 120, 170, 0)'));
  }, { depth: 6 });
  for (const s of [-1, 1]) at(ctx, s * 11.6, -5, 0, () => {
    shape(ctx, 'M0 -10.4C5.6 -10.4 8 -5 8 0S5.6 10.4 0 10.4S-8 5 -8 0S-5.6 -10.4 0 -10.4Z', '#1a1243');
    dot(ctx, -2.4, -4.2, 3.2, '#ffffff'); dot(ctx, 2.8, 4, 1.6, '#cfc6ff');
  });
  shape(ctx, 'M0 9.4C3.6 9.4 5 12 5 14.6S3.4 20 0 20S-5 17.4 -5 14.6S-3.6 9.4 0 9.4Z', '#1a1243');
  shape(ctx, 'M0 15.4C2 15.4 3 16.8 2.8 18Q0 20.4 -2.8 18C-3 16.8 -2 15.4 0 15.4Z', '#ff86a8');
  at(ctx, 0, -29, -0.4, () => { stroke(ctx, crescent(6.4), '#43230a', 3.4); shape(ctx, crescent(6.4), '#ffd866'); });
}

// A round-cornered square walked at an even pace: the point at t (0 to 1), and which way is out.
// The piece it wants hangs in the glass.
const WANTED = { moon, crystal, potion, mushroom, candle, eye };
const HUE = { moon: YELLOW, crystal: BLUE, potion: GREEN, mushroom: RED, candle: ORANGE, eye: PURPLE };
function lantern(ctx, layers, kind = 'crystal') {
  const hue = HUE[kind], bail = 'M-13 -36Q-12 -48 0 -48T13 -36', hood = 'M-34 -24Q-26 -37 -12 -39H12Q26 -37 34 -24Z', base = 'M-36 37H36L31 47H-31Z', glass = 'M-31 -25H31Q36 6 31 38H-31Q-36 6 -31 -25Z';
  stroke(ctx, bail, '#43230a', 7); stroke(ctx, bail, '#f3c75f', 3.4);
  mount(ctx, glass, hood, base);
  plate(ctx, glass, { light: hue.dark, base: hue.ink, dark: hue.ink, ink: hue.ink }, () => {
    dot(ctx, 0, 6, 44, glow(ctx, 0, 6, 38, hue.light, hue.base, hue.dark, hue.ink));
  }, { depth: 0, shine: 0.4 });
  at(ctx, 0, 7, 0, () => WANTED[kind](ctx), 0.58);
  for (const s of [-1, 1]) { stroke(ctx, `M${s * 30} -22Q${s * 34.5} 6 ${s * 30} 36`, '#43230a', 6); stroke(ctx, `M${s * 30} -22Q${s * 34.5} 6 ${s * 30} 36`, '#f3c75f', 3); }
  plate(ctx, hood, GILT, () => cut(ctx, 'rgba(84, 42, 8, 0.6)', 1.3, ...mirrored([[4, -38, 7, -31, 8, -25], [12, -38, 17, -31, 20, -25]])), { depth: 3, r: 34 });
  plate(ctx, base, GILT, undefined, { depth: 3, r: 34 });
  dot(ctx, 0, -31, 3.6, hue.ink); dot(ctx, 0, -31, 2.7, hue.base);
}

function card(t, r, corner) {
  const flat = 2 * (r - corner), bend = (Math.PI / 2) * corner, side = Math.floor(t * 4) % 4, along = (t * 4 - Math.floor(t * 4)) * (flat + bend);
  const a = along < flat ? 0 : (along - flat) / corner, nx = Math.sin(a), ny = -Math.cos(a);
  const x = (along < flat ? along - flat / 2 : flat / 2) + corner * nx, y = -flat / 2 + corner * ny;
  const c = [1, 0, -1, 0][side], n = [0, 1, 0, -1][side];
  return [x * c - y * n, x * n + y * c, nx * c - ny * n, nx * n + ny * c];
}

function seal(ctx, layers) {
  const gold = layers > 1;
  // Wax pressed out in soft scallops round a card-shaped well.
  const edge = (r, corner, w = 0) => `M${many(400, i => { const [x, y, nx, ny] = card(i / 400, r, corner), out = w * Math.cos((i / 400) * Math.PI * 88); return `${(x + nx * out).toFixed(2)} ${(y + ny * out).toFixed(2)}`; }).join('L')}Z`;
  const outer = new Path2D(edge(45.4, 15, 0.9)), well = new Path2D(edge(38.8, 10));
  const t = gold ? { light: '#fff3b8', base: '#f6c955', dark: '#c98a2c', ink: '#3a1c08' } : { light: '#ff8b8f', base: '#e23350', dark: '#a81238', ink: '#36041a' };
  ctx.strokeStyle = t.ink; ctx.lineWidth = 3; ctx.stroke(outer);
  ctx.fillStyle = gold ? foil(ctx) : tint(ctx, t); ctx.fill(outer);
  within(ctx, outer, () => {
    for (let i = 0; i < 44; i++) { const [x, y, nx, ny] = card((i + 0.5) / 44, 45.4, 15), p = d => [x - nx * d, y - ny * d]; cut(ctx, gold ? 'rgba(120, 66, 14, 0.6)' : 'rgba(84, 2, 34, 0.55)', 1.2, [...p(5), ...p(3), ...p(0.8)]); }
    sliver(ctx, outer, 1.4, 1.6, 'rgba(255, 255, 255, 0.6)');
  });
  ctx.strokeStyle = t.ink; ctx.lineWidth = 3; ctx.stroke(well);
  ctx.fillStyle = glow(ctx, 0, 0, 56, '#1d0f33', '#1d0f33', gold ? '#33203a' : '#3d0f30'); ctx.fill(well);
  ctx.save(); ctx.globalAlpha = 0.34; ctx.strokeStyle = t.base; ctx.lineWidth = 1.1;
  ctx.stroke(new Path2D(edge(35.2, 8)));
  star(ctx, 8, 27, 12); ctx.stroke();
  ctx.restore();
}

// ---- Powerups -----------------------------------------------------------

function athame(ctx) {
  at(ctx, 1, -1, Math.PI / 4, () => {
    const blade = 'M0 -56C7 -44 11 -32 9 -20C7.6 -12 7 -4 7 8H-7C-7 -4 -7.6 -12 -9 -20C-11 -32 -7 -44 0 -56Z';
    const grip = 'M-5.4 12H5.4C7.4 22 7 30 5 38H-5C-7 30 -7.4 22 -5.4 12Z';
    const guard = 'M-27 -5C-22 5 -12 6 0 6S22 5 27 -5C29 10 17 17 0 17S-29 10 -27 -5Z';
    mount(ctx, blade, grip, guard, ring(7.6, 0, 45));
    plate(ctx, blade, STEEL, () => {
      shape(ctx, 'M0 -58L14 -30V10H0Z', 'rgba(70, 90, 176, 0.42)');
      cut(ctx, 'rgba(24, 32, 96, 0.55)', 1.2, ...many(9, (i, t) => [9.4 - t * 2.4, -30 + t * 34, 6, -28 + t * 34, 2.6, -28 + t * 34]));
      cut(ctx, '#39457f', 1.4, [0, -53, 0, -30, 0, 8]);
    }, { depth: 1 });
    spark(ctx, 0, -28, 6.4, '#4a2a0c'); spark(ctx, 0, -28, 5, '#ffcf5e');
    plate(ctx, grip, NIGHT, () => cut(ctx, '#f0c668', 2.2, ...many(4, (i, t) => [-8, 20 + t * 14.4, 0, 21 + t * 14, 8, 16.6 + t * 14.4])), { depth: 3 });
    plate(ctx, guard, GILT, () => cut(ctx, 'rgba(84, 42, 8, 0.6)', 1.3, ...mirrored(many(5, (i, t) => [6 + t * 17, 16.4 - t * 6, 8 + t * 16, 13 - t * 7, 7 + t * 17, 9.4 - t * 7]))), { depth: 3, r: 24 });
    plate(ctx, ring(7.6, 0, 45), GILT, undefined, { depth: 2.4, r: 40 });
    dot(ctx, 0, 45, 4.6, '#3f0418'); dot(ctx, 0, 45, 3.8, glow(ctx, -1.4, 43.4, 6, '#ffb3b8', '#e5283f', '#8c0c30'));
    dot(ctx, 0, 11, 3.6, '#3f0418'); dot(ctx, 0, 11, 2.8, glow(ctx, -1, 10, 4.4, '#ffb3b8', '#e5283f', '#8c0c30'));
  }, 0.94);
}

function broom(ctx) {
  at(ctx, 1, -1, Math.PI / 4, () => {
    const pole = 'M-3 -57Q0 -60 3 -57C5 -40 1.6 -26 4 6H-4C-6.4 -26 -1 -40 -3 -57Z';
    const brush = 'M-7 4H7C11 14 25 22 23 42C20 40 18 43 16 47C13 43 11 44 8 50C5 45 3 46 0 52C-3 46 -5 45 -8 50C-11 44 -13 43 -16 47C-18 43 -20 40 -23 42C-25 22 -11 14 -7 4Z';
    const band = 'M-9 1Q0 5 9 1L11.4 11Q0 16 -11.4 11Z';
    mount(ctx, pole, brush, band);
    plate(ctx, pole, { light: '#c79a78', base: '#8a5a44', dark: '#553026', ink: '#260f10' }, () => cut(ctx, 'rgba(38, 14, 12, 0.6)', 1.2, [1, -52, 3, -36, 0.6, -20], [0.6, -24, -0.6, -12, 1.4, 0], [-1.6, -40, -1.6, -30, -2.4, -20]), { depth: 2 });
    plate(ctx, brush, { light: '#fbe3ac', base: '#d9a455', dark: '#95602c', ink: '#3a1c0c' }, () => {
      cut(ctx, 'rgba(84, 42, 12, 0.72)', 1.9, ...mirrored([[3.4, 13, 9, 28, 8, 48], [6, 13, 16, 26, 16, 44], [8.6, 13, 21, 24, 21, 38], [1.6, 22, 4, 34, 4, 46, 0.7], [7, 22, 12, 32, 12, 43, 0.7]]), [0, 14, 0.4, 32, 0, 50]);
      cut(ctx, '#fff6d6', 1.6, [-9, 16, -18, 25, -18.6, 37], [-4, 17, -8, 28, -6, 41]);
    }, { depth: 4 });
    plate(ctx, band, NIGHT, () => cut(ctx, '#f6cf72', 2, [-11, 4.6, 0, 9, 11, 4.6], [-11.6, 8.6, 0, 13.4, 11.6, 8.6]), { depth: 2 });
    at(ctx, 0, 25, 0, () => { stroke(ctx, crescent(7), '#3a1c0c', 4); shape(ctx, crescent(7), '#fff0b4'); });
  }, 0.93);
}

function cauldron(ctx) {
  const pot = 'M-36 -13C-47 10 -36 38 0 38S47 10 36 -13Z', rim = 'M-41 -15A41 9 0 1 1 41 -15A41 9 0 1 1 -41 -15Z';
  const feet = 'M-27 27L-31 44Q-28 48 -23 45L-13 34ZM27 27L31 44Q28 48 23 45L13 34Z';
  dot(ctx, 0, -20, 30, glow(ctx, 0, -20, 30, 'rgba(190, 240, 255, 0.55)', 'rgba(150, 210, 255, 0)'));
  // Steam curling up into a star.
  const steam = 'M-12 -18C-24 -28 -8 -34 -14 -44M12 -18C24 -26 10 -32 17 -40';
  stroke(ctx, steam, '#1a2350', 5.4); stroke(ctx, steam, '#d5f6ff', 2.8);
  mount(ctx, feet, pot, rim);
  plate(ctx, feet, NIGHT, undefined, { depth: 3 });
  plate(ctx, pot, { ...NIGHT, light: '#6a78c4', base: '#333a84', dark: '#171a4e' }, () => {
    cut(ctx, 'rgba(6, 4, 30, 0.75)', 1.8, [40, -4, 41, 20, 14, 36], [36, 2, 35, 20, 13, 32], [31.6, 8, 29, 20, 14, 27.6]);
    cut(ctx, 'rgba(190, 206, 255, 0.85)', 3, [-35, -2, -37, 12, -26, 25]);
    cut(ctx, 'rgba(190, 206, 255, 0.6)', 1.3, [-30, 0, -31, 11, -22, 21]);
  }, { depth: 7 });
  plate(ctx, rim, GILT, () => cut(ctx, 'rgba(84, 42, 8, 0.6)', 1.2, ...many(17, (i, t) => [-36 + t * 72, -9 + 4 * Math.sin(Math.PI * t), -36 + t * 72, -11 + 4 * Math.sin(Math.PI * t), -35 + t * 70, -13 + 4.6 * Math.sin(Math.PI * t)])), { depth: 1.6, r: 30 });
  const brew = 'M-34 -16A34 5.8 0 1 1 34 -16A34 5.8 0 1 1 -34 -16Z';
  stroke(ctx, brew, '#0b1440', 2.6); shape(ctx, brew, '#5ab8d8');
  within(ctx, new Path2D(brew), () => { shape(ctx, 'M-40 -13Q-10 -19 40 -14V0H-40Z', '#a4ecf4'); cut(ctx, '#ffffff', 1.8, [-24, -14.6, -8, -17.6, 10, -15]); });
  for (const [x, y, r] of [[-3, -22, 7.4], [11, -18, 4.6], [-17, -18, 3.8]]) { dot(ctx, x, y, r + 1.2, '#14215a'); dot(ctx, x, y, r, glow(ctx, x - r * 0.3, y - r * 0.4, r * 1.3, '#ffffff', '#b8f0f8', '#4fa8d0')); }
  spark(ctx, 1, -40, 9, '#4a260a'); spark(ctx, 1, -40, 7.4, '#ffe49a');
  at(ctx, 0, 14, -0.5, () => { stroke(ctx, crescent(12), '#0a0826', 4); shape(ctx, crescent(12), foil(ctx, 12)); });
  spark(ctx, 6, 12, 5, '#fff0ba');
  [[-22, 9], [22, 9]].forEach(([x, y]) => dot(ctx, x, y, 1.8, '#f6cf72'));
}

function moonCharm(ctx) {
  const chain = 'M-27 -47Q-22 -27 0 -27T27 -47', bail = ring(5.6, 0, -27), face = ring(31, 0, 11);
  stroke(ctx, chain, '#43230a', 7); stroke(ctx, chain, '#f3c75f', 3.6);
  mount(ctx, bail, face);
  plate(ctx, bail, GILT, undefined, { depth: 2, r: 20 });
  plate(ctx, face, NIGHT, () => {
    cut(ctx, 'rgba(190, 206, 255, 0.4)', 1.1, ...many(24, i => { const a = (i * Math.PI) / 12; return [25 * Math.cos(a), 11 + 25 * Math.sin(a), 27 * Math.cos(a), 11 + 27 * Math.sin(a), 30 * Math.cos(a), 11 + 30 * Math.sin(a)]; }));
  }, { r: 34 });
  at(ctx, -1, 11, -0.35, () => { stroke(ctx, crescent(21), '#0a0826', 5); shape(ctx, crescent(21), foil(ctx, 21)); });
  spark(ctx, 11, 9, 9, '#fff4c4');
  for (const [x, y] of [[4, -8], [17, 25], [21, -3]]) dot(ctx, x, y, 1.5, '#ffe9a8');
}

function wands(ctx) {
  const pole = 'M-3.4 -34L3.4 -34L4.6 46Q0 50 -4.6 46Z', cuff = 'M-6 24H6L6.6 32H-6.6Z', wood = { light: '#c79a78', base: '#8a5a44', dark: '#553026', ink: '#260f10' };
  for (const turn of [-0.72, 0.72]) {
    at(ctx, 0, 4, turn, () => {
      mount(ctx, pole, cuff, SPARK(17).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${Number(y) - 39}`));
      plate(ctx, pole, turn < 0 ? NIGHT : wood, () => cut(ctx, 'rgba(255, 240, 210, 0.6)', 1.1, [-1.4, -28, -1, 0, -2, 40]), { depth: 2, r: 40 });
      plate(ctx, cuff, GILT, undefined, { depth: 2 });
      at(ctx, 0, -39, 0, () => { stroke(ctx, SPARK(16), '#43230a', 4); shape(ctx, SPARK(16), foil(ctx, 16)); dot(ctx, 0, 0, 3, turn < 0 ? '#2f8df0' : '#e5283f'); });
    });
  }
  spark(ctx, 0, -34, 6.5); spark(ctx, 0, 41, 5);
}

function quill(ctx) {
  at(ctx, 0, 0, Math.PI / 5, () => {
    const vane = 'M2 -54C20 -40 23 -12 13 8L8 5L9 14L2 24L-4 15L-9 17L-8 8C-22 -10 -16 -38 2 -54Z', nib = 'M-4 32H6L5 41L1 54L-3 41Z';
    mount(ctx, vane, nib);
    plate(ctx, vane, PURPLE, () => {
      cut(ctx, 'rgba(31, 7, 72, 0.65)', 1.3, ...many(9, (i, t) => [2, -32 + t * 48, 10, -36 + t * 46, 20, -44 + t * 48]), ...many(9, (i, t) => [1, -32 + t * 48, -8, -36 + t * 46, -18, -40 + t * 48]));
      cut(ctx, 'rgba(240, 220, 255, 0.8)', 1.6, [-9, -28, -14, -14, -9, 2]);
    }, { depth: 4 });
    stroke(ctx, 'M1.5 -46Q4 0 1 34', '#43230a', 4.6); stroke(ctx, 'M1.5 -46Q4 0 1 34', '#ffe08a', 2.4);
    plate(ctx, nib, GILT, () => cut(ctx, '#43230a', 1.3, [1, 40, 1, 46, 1, 54]), { depth: 2 });
  }, 0.92);
  spark(ctx, -30, 24, 9, '#ffe49a'); spark(ctx, -40, 6, 5); spark(ctx, 31, 30, 6);
}

export default {
  id: 'tarot', name: 'Tarot foil', blurb: 'Like a fine modern tarot deck: rich colour, engraved ink lines and gleaming gold foil.',
  art: {
    moon, crystal, potion, mushroom, candle, eye, cat, owl,
    cometRow: ctx => comet(ctx, 0), cometCol: ctx => comet(ctx, Math.PI / 2), bomb, prism, raven,
    thorns, shell, tombstone, nightshade, lantern, ghost, gate, pot, seal, athame, broom, cauldron, moonCharm, wands, quill,
  },
};
