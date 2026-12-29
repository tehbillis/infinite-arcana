// Gilded enamel: lockets and brooches. Glassy colour over engraved metal, held
// in a rounded gold rim, with gold wire laid in it and a few pearls.
import { beaten, dot, down, fillPath, glow, oval, star, within } from '../paint.js';

// --- Materials -----------------------------------------------------------

const GOLD = { shine: '#fffbe0', light: '#ffe48c', base: '#eeae38', dark: '#96530f', hi: '#fff0a8', deep: '#b8701a', line: '#3f1c06' };
const WHITE_GOLD = { shine: '#ffffff', light: '#ffffff', base: '#fff3d2', dark: '#cfae7c', line: '#5a3c2c' };
const ICE = { shine: '#ffffff', light: '#eefaff', base: '#a9cdea', dark: '#5479ad', line: '#142a57' };

const E = {
  moon: { hi: '#ffee4a', base: '#ffd800', deep: '#ffbe00', line: '#8f4a00' },
  crescent: { hi: '#fffcd0', base: '#fff07a', deep: '#ffd62e', line: '#8f4a00' },
  crystal: { hi: '#7fe4ff', base: '#1e97fb', deep: '#0b49c4', line: '#071d5c' },
  potion: { hi: '#8dffb0', base: '#17c767', deep: '#04813f', line: '#02371f' },
  mushroom: { hi: '#ff7a78', base: '#f0203f', deep: '#a90629', line: '#480314' },
  cream: { hi: '#ffffff', base: '#fff0d8', deep: '#e0b88c', line: '#48200c' },
  candle: { hi: '#ffb04a', base: '#ff7410', deep: '#d44300', line: '#521800' },
  flame: { hi: '#fff08a', base: '#ffa51e', deep: '#ff6a08', line: '#521800' },
  eye: { hi: '#d69bff', base: '#9239f0', deep: '#5712b4', line: '#25055a' },
  night: { hi: '#6a5aa8', base: '#352a68', deep: '#17102f', line: '#0d0820' },
  cocoa: { hi: '#d9a180', base: '#99604a', deep: '#5b2f2a', line: '#2a120e' },
  ivory: { hi: '#ffffff', base: '#ffffff', deep: '#fff8ea', line: '#5a3c2c' },
  stone: { hi: '#c9c5dd', base: '#8f89ab', deep: '#575072', line: '#1f1935' },
  leaf: { hi: '#5fb79a', base: '#23705f', deep: '#0d3d3a', line: '#051f20' },
  plum: { hi: '#e58ac4', base: '#a8387f', deep: '#5e1450', line: '#2a0626' },
  briar: { hi: '#d98a96', base: '#8a3a52', deep: '#4c1730', line: '#22081a' },
  steel: { hi: '#ffffff', base: '#c3d3ee', deep: '#7f93c0', line: '#1f2850' },
  wood: { hi: '#e09a68', base: '#b0623a', deep: '#75381c', line: '#2a1208' },
};

const RECT = 'M-90 -90H90V90H-90Z';
const disc = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;

// Metal as it goes round: brightest upper left, a dark band beside it, and a
// second, softer reflection at the lower right.
function sheen(ctx, x, y, m) {
  const g = ctx.createConicGradient(0, x, y);
  [[0, m.base], [0.1, m.light], [0.16, m.light], [0.25, m.dark], [0.38, m.base], [0.47, m.dark], [0.56, m.light], [0.625, m.shine], [0.7, m.light],
    [0.79, m.dark], [0.88, m.light], [0.95, m.base], [1, m.base]].forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
}

function stroke(ctx, path, style, width, dx = 0, dy = 0) {
  ctx.save();
  ctx.translate(dx, dy);
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(path);
  ctx.restore();
}

// A rounded rail of metal along a path.
function rail(ctx, path, w, { x = 0, y = 0, metal = GOLD } = {}) {
  stroke(ctx, path, metal.dark, w);
  stroke(ctx, path, sheen(ctx, x, y, metal), w * 0.84, -w * 0.05, -w * 0.07);
  ctx.save();
  ctx.globalAlpha = 0.9;
  stroke(ctx, path, metal.shine, w * 0.2, -w * 0.13, -w * 0.16);
  ctx.restore();
}

// Fine wire laid in the enamel.
function wire(ctx, d, w = 1.9, metal = GOLD) {
  const path = new Path2D(d);
  stroke(ctx, path, 'rgba(30, 5, 20, 0.42)', w + 1.1, 0.5, 0.8);
  stroke(ctx, path, metal.light, w);
  stroke(ctx, path, metal.shine, w * 0.4, -0.3, -0.35);
}

function lifted(ctx, paint) {
  const k = ctx.getTransform().a;
  ctx.save();
  ctx.shadowColor = 'rgba(4, 0, 20, 0.6)';
  ctx.shadowBlur = Math.abs(k) * 4;
  ctx.shadowOffsetY = Math.abs(k) * 2;
  paint();
  ctx.restore();
}

// Light engraved lines under the glass, turning about a point.
function engrave(ctx, x, y, count, alpha = 0.16, r = 80) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count, half = Math.PI / count / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * Math.cos(a - half), r * Math.sin(a - half));
    ctx.lineTo(r * Math.cos(a + half), r * Math.sin(a + half));
    ctx.fill();
  }
  ctx.restore();
}

// The gloss: a band of white that follows the upper left of the outline.
function gloss(ctx, path, x, y, r, strength = 0.8, inset = 0.8) {
  const edge = new Path2D(RECT);
  edge.addPath(path);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(inset, inset);
  ctx.translate(-x, -y);
  ctx.clip(path);
  ctx.translate(r * 0.13, r * 0.19);
  ctx.clip(edge, 'evenodd');
  const g = ctx.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.5, y + r * 0.35);
  g.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
  g.addColorStop(0.45, `rgba(255, 255, 255, ${strength * 0.55})`);
  g.addColorStop(0.75, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-90, -90, 180, 180);
  ctx.restore();
}

// One cell of enamel in its rim. x, y, r say where the light gathers.
function set(ctx, d, tone, { x = 0, y = 0, r = 44, w = 5.6, metal = GOLD, shine = 0.8, inset = 0.8, shade = tone.line, inlay = () => {} } = {}) {
  const path = new Path2D(d);
  lifted(ctx, () => stroke(ctx, path, tone.line, w + 3.2));
  ctx.fillStyle = glow(ctx, x + r * 0.16, y + r * 0.3, r * 1.25, tone.hi, tone.base, tone.base, tone.deep);
  ctx.fill(path);
  within(ctx, path, () => {
    inlay();
    // The rim's shadow falls on the glass at the upper left; light pools opposite.
    const k = Math.abs(ctx.getTransform().a) + Math.abs(ctx.getTransform().b);
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.shadowColor = shade;
    ctx.shadowBlur = k * 4.5;
    ctx.shadowOffsetX = k * 0.8;
    ctx.shadowOffsetY = k * 1.6;
    stroke(ctx, path, shade, w);
    ctx.restore();
  });
  if (shine) gloss(ctx, path, x, y, r, shine, inset);
  rail(ctx, path, w, { x, y, metal });
}

function pearl(ctx, x, y, r) {
  dot(ctx, x, y, r + 1.3, 'rgba(50, 14, 30, 0.85)');
  dot(ctx, x, y, r, glow(ctx, x - r * 0.3, y - r * 0.35, r * 1.45, '#ffffff', '#fffaf5', '#ecd6e2', '#a98bb0'));
  oval(ctx, x + r * 0.3, y + r * 0.5, r * 0.4, r * 0.18, -0.6, 'rgba(255, 236, 214, 0.9)');
  dot(ctx, x - r * 0.34, y - r * 0.38, r * 0.25, '#fff');
}

function gem(ctx, x, y, r, tone, metal = GOLD) {
  const path = new Path2D(disc(x, y, r));
  stroke(ctx, path, tone.line, r * 0.36 + 2.6);
  dot(ctx, x, y, r, glow(ctx, x + r * 0.2, y + r * 0.4, r * 1.3, tone.hi, tone.base, tone.deep));
  within(ctx, path, () => {
    engrave(ctx, x, y, 8, 0.24, r);
    oval(ctx, x - r * 0.28, y - r * 0.4, r * 0.42, r * 0.24, -0.6, 'rgba(255, 255, 255, 0.95)');
  });
  rail(ctx, path, r * 0.36, { x, y, metal });
}

// A stem of enamel edged with gold.
function stem(ctx, d, w, tone, metal = GOLD) {
  const path = new Path2D(d);
  lifted(ctx, () => stroke(ctx, path, tone.line, w + 3));
  stroke(ctx, path, metal.dark, w);
  stroke(ctx, path, metal.light, w * 0.88, -w * 0.04, -w * 0.06);
  stroke(ctx, path, tone.deep, w * 0.6);
  stroke(ctx, path, tone.base, w * 0.42, -w * 0.05, -w * 0.06);
  stroke(ctx, path, 'rgba(255, 255, 255, 0.7)', w * 0.12, -w * 0.11, -w * 0.13);
}

const turned = (ctx, angle, paint, x = 0, y = 0) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  paint();
  ctx.restore();
};
const halo = (ctx, strength = 0.8) => dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, `rgba(255, 255, 255, ${strength})`, `rgba(255, 250, 232, ${strength * 0.7})`, `rgba(255, 246, 222, ${strength * 0.3})`, `rgba(255, 244, 216, ${strength * 0.08})`, 'rgba(255, 240, 210, 0)'));

// --- The six kinds -------------------------------------------------------

const KINDS = {
  // A medallion: a crescent asleep before the sun's rays.
  moon(ctx) {
    set(ctx, disc(0, 0, 43.5), E.moon, { r: 46, w: 4.8, inset: 0.86, shade: '#ff8a00', inlay: () => {
      engrave(ctx, 2, -2, 18, 0.5);
      dot(ctx, 2, -2, 40, glow(ctx, 2, -2, 40, 'rgba(255, 250, 150, 0.7)', 'rgba(255, 240, 80, 0)'));
    } });
    set(ctx, 'M8 -29A30 30 0 1 0 29 8A22.6 22.6 0 1 1 8 -29Z', E.crescent, { x: -8, y: 8, r: 30, w: 2.8, shine: 0, shade: '#ffa000' });
    const brown = '#8a4a00';
    stroke(ctx, new Path2D('M-23 -4Q-18.5 .5 -14 -3.5'), brown, 2.3);
    stroke(ctx, new Path2D('M-12 12Q-9 14 -7 11.5'), brown, 2.1);
    oval(ctx, -18.5, 7, 3.6, 2.5, 0.3, 'rgba(255, 120, 40, 0.55)');
    stroke(ctx, new Path2D('M-24 -13A28 28 0 0 1 -11 -24'), 'rgba(255, 255, 255, 0.95)', 3);
    turned(ctx, 0.2, () => {
      star(ctx, 5, 10, 4.8);
      ctx.strokeStyle = E.crescent.line; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = down(ctx, -10, 10, '#ffffff', '#fff6cf'); ctx.fill();
    }, 13, -9);
  },

  // A long-cut sapphire, each facet its own cell.
  crystal(ctx) {
    set(ctx, 'M0 -43L43 -11L0 43L-43 -11Z', E.crystal, { r: 46, shine: 0, inlay: () => {
      fillPath(ctx, 'M0 -44L-15 -3L-44 -11Z', 'rgba(214, 248, 255, 0.85)');
      fillPath(ctx, 'M0 -44L15 -3L0 5L-15 -3Z', 'rgba(150, 228, 255, 0.62)');
      fillPath(ctx, 'M0 -44L44 -11L15 -3Z', 'rgba(20, 110, 240, 0.55)');
      fillPath(ctx, 'M-44 -11L-15 -3L0 44Z', 'rgba(90, 195, 255, 0.5)');
      fillPath(ctx, 'M44 -11L15 -3L0 44Z', 'rgba(4, 34, 150, 0.62)');
      fillPath(ctx, 'M-15 -3L0 5V44Z', 'rgba(20, 130, 255, 0.35)');
      fillPath(ctx, 'M15 -3L0 5V44Z', 'rgba(6, 60, 205, 0.5)');
      fillPath(ctx, 'M-30 -7L-15 -3L0 44Z', 'rgba(170, 232, 255, 0.4)');
      fillPath(ctx, 'M30 -7L15 -3L0 44Z', 'rgba(70, 150, 255, 0.35)');
      dot(ctx, 9, 20, 17, glow(ctx, 9, 20, 17, 'rgba(110, 236, 255, 0.75)', 'rgba(90, 220, 255, 0)'));
      fillPath(ctx, 'M-34 -12L-6 -34L-11 -21L-22 -9Z', 'rgba(255, 255, 255, 0.9)');
      wire(ctx, 'M0 -43L-15 -3L0 43L15 -3ZM-43 -11L-15 -3L0 5L15 -3L43 -11', 1.6);
    } });
    turned(ctx, 0, () => { star(ctx, 4, 8, 1.8); ctx.fillStyle = '#fff'; ctx.fill(); }, -15, -4);
  },

  // A tall scent bottle with a jewel for its stopper.
  potion(ctx) {
    set(ctx, 'M-8 -23H8C8 -15 13 -12 20 -8C30 -2 34 6 33 14C32 27 20 33 17 42H-17C-20 33 -32 27 -33 14C-34 6 -30 -2 -20 -8C-13 -12 -8 -15 -8 -23Z', E.potion, { y: 12, r: 36, inset: 0.78, inlay: () => {
      engrave(ctx, 0, 46, 36, 0.15, 90);
      fillPath(ctx, 'M-40 2Q-20 -5 0 2T40 2V-30H-40Z', 'rgba(222, 255, 232, 0.55)');
      wire(ctx, 'M-40 2Q-20 -5 0 2T40 2', 1.7);
      wire(ctx, 'M0 38V20M0 32C-12 32 -20 24 -17 16C-14 10 -6 13 -9 19M0 32C12 32 20 24 17 16C14 10 6 13 9 19', 2);
    } });
    pearl(ctx, 0, 15, 5.2);
    set(ctx, 'M-19 43H19', GOLD, { w: 6, shine: 0 });
    set(ctx, 'M0 -45C6 -41 10 -37 10 -33C10 -28 6 -26 0 -26S-10 -28 -10 -33C-10 -37 -6 -41 0 -45Z', E.potion, { y: -35, r: 10, w: 3.6, shine: 0.95 });
    set(ctx, 'M-12 -22H12', GOLD, { y: -20, w: 5, shine: 0 });
  },

  // A toadstool with pearls for spots.
  mushroom(ctx) {
    set(ctx, 'M-11 4C-10 18 -12 27 -18 34C-23 43 -10 43 0 43S23 43 18 34C12 27 10 18 11 4Z', E.cream, { y: 22, r: 26, w: 5, shine: 0, inlay: () => {
      fillPath(ctx, 'M-20 0H20V16Q0 22 -20 16Z', 'rgba(150, 60, 50, 0.4)');
      wire(ctx, 'M-3 20Q-3 30 -7 38M4 20Q4 30 8 38', 1.5);
    } });
    set(ctx, 'M-43 3C-44 -20 -24 -43 0 -43S44 -20 43 3C37 10 28 10 21.5 6C15 13 6 13 0 8C-6 13 -15 13 -21.5 6C-28 10 -37 10 -43 3Z', E.mushroom, { y: -14, r: 42, inset: 0.82, inlay: () => {
      engrave(ctx, 0, -46, 44, 0.12);
      wire(ctx, 'M-46 -5Q-32 3 -21.5 -5Q-11 4 0 -3Q11 4 21.5 -5Q32 3 46 -5', 1.9);
    } });
    for (const [x, y, r] of [[3, -22, 8.2], [-22, -14, 5.8], [25, -15, 6], [-10, -33, 3.6], [19, -32, 3.4]]) pearl(ctx, x, y, r);
  },

  // A chamberstick with a finger ring, its flame tall.
  candle(ctx) {
    const x = -5;
    dot(ctx, x, -27, 23, glow(ctx, x, -27, 23, 'rgba(255, 170, 60, 0.75)', 'rgba(255, 120, 20, 0)'));
    set(ctx, disc(37, 21, 8), E.candle, { x: 37, y: 21, r: 8, w: 4.4, shine: 0 });
    dot(ctx, 37, 21, 5.6, '#2a1430');
    ctx.save();
    ctx.translate(x, 0);
    set(ctx, 'M-20 -10Q0 -15 20 -10V30H-20Z', E.candle, { y: 10, r: 30, w: 4.6, inset: 0.76, inlay: () => {
      fillPath(ctx, 'M-22 -17H22V-4C17 4 12 3 11 -3C9 -7 4 -6 3 0C2 9 -6 9 -7 0C-8 -6 -11 -5 -12 -3C-14 3 -19 2 -22 -4Z', '#ffe2ae');
      wire(ctx, 'M-22 -4C-19 2 -14 3 -12 -3C-11 -5 -8 -6 -7 0C-6 9 2 9 3 0C4 -6 9 -7 11 -3C12 3 17 4 22 -4', 1.7);
      wire(ctx, 'M-18 24Q0 24 18 13', 1.7);
    } });
    set(ctx, 'M0 -46C10 -36 14 -31 12 -24C9 -15 -9 -15 -12 -24C-14 -32 -5 -36 0 -46Z', E.flame, { y: -26, r: 16, w: 3, shine: 0 });
    fillPath(ctx, 'M0 -34C5 -28 6 -25 5 -22C3 -18 -3 -18 -5 -22C-6 -26 -3 -29 0 -34Z', '#fffbd2');
    ctx.restore();
    set(ctx, 'M-43 20C-28 27 20 27 33 20C35 37 18 43 -5 43S-45 37 -43 20Z', E.candle, { x: -5, y: 31, r: 34, w: 3.8, shine: 0, inlay: () => {
      engrave(ctx, -5, 0, 60, 0.18);
      fillPath(ctx, 'M-44 25Q-5 34 34 25V28Q-5 38 -44 28Z', 'rgba(255, 255, 255, 0.35)');
    } });
  },

  // An amethyst eye crowned with lashes.
  eye(ctx) {
    for (const [a, long] of [[-1.08, 45], [-0.56, 46], [0, 47], [0.56, 46], [1.08, 45]]) {
      turned(ctx, a, () => set(ctx, `M0 ${-long + 3}C8 ${-long + 12} 11 -23 8 -14H-8C-11 -23 -8 ${-long + 12} 0 ${-long + 3}Z`, E.eye, { y: -28, r: 13, w: 3.6, shine: 0 }), 0, 1);
    }
    set(ctx, 'M-44 8C-32 -13 -16 -21 0 -21S32 -13 44 8C32 31 16 38 0 38S-32 31 -44 8Z', E.eye, { y: 7, r: 40, inset: 0.86, inlay: () => engrave(ctx, 0, 7, 40, 0.2) });
    set(ctx, 'M-29 8C-19 -6 -9 -10 0 -10S19 -6 29 8C19 21 9 25 0 25S-19 21 -29 8Z', { hi: '#ffffff', base: '#fbf4ff', deep: '#d9bdf5', line: '#25055a' }, { y: 8, r: 26, w: 2.6, shine: 0 });
    dot(ctx, 0, 7.5, 15.5, E.eye.line);
    dot(ctx, 0, 7.5, 14, glow(ctx, 1, 14, 17, '#f3a8ff', '#a43cff', '#4d10aa'));
    within(ctx, new Path2D(disc(0, 7.5, 14)), () => engrave(ctx, 0, 7.5, 18, 0.22, 14));
    oval(ctx, 0, 7.5, 4.6, 9, 0, '#1b0440');
    dot(ctx, -5, 1.5, 4.3, '#fff');
    dot(ctx, 5.5, 13, 1.9, 'rgba(255, 255, 255, 0.9)');
    pearl(ctx, 0, 41, 6);
  },
};

// --- Friends -------------------------------------------------------------

function jewelEye(ctx, x, y, r, slit) {
  dot(ctx, x, y, r + 2, '#140a22');
  dot(ctx, x, y, r, glow(ctx, x, y + r * 0.6, r * 1.5, '#fff6a0', '#ffc928', '#e07c08'));
  oval(ctx, x, y, slit, r * 0.78, 0, '#140a22');
  dot(ctx, x - r * 0.32, y - r * 0.38, r * 0.34, '#fff');
  dot(ctx, x + r * 0.32, y + r * 0.42, r * 0.16, '#fff');
}

const FAMILIARS = {
  cat(ctx) {
    stem(ctx, 'M18 36C40 42 46 24 38 12', 10, E.night);
    set(ctx, 'M-17 10C-25 26 -25 36 -23 43H23C25 36 25 26 17 10Z', E.night, { y: 28, r: 24, w: 4.6, shine: 0, inlay: () => {
      oval(ctx, 0, 30, 10, 13, 0, 'rgba(190, 175, 255, 0.3)');
    } });
    for (const x of [-10, 10]) oval(ctx, x, 41, 7.4, 4.6, 0, '#cfc2f5');
    set(ctx, 'M-33 -42C-28 -45 -18 -36 -12 -32Q0 -35 12 -32C18 -36 28 -45 33 -42C37 -34 38 -22 38 -12C38 8 20 17 0 17S-38 8 -38 -12C-38 -22 -37 -34 -33 -42Z', E.night, { y: -10, r: 40, w: 5, inset: 0.86, shine: 0.45, inlay: () => {
      fillPath(ctx, 'M-31 -40L-17 -28L-31 -18ZM31 -40L17 -28L31 -18Z', '#ff9fc0');
      oval(ctx, 0, 6, 15, 10, 0, 'rgba(200, 185, 255, 0.28)');
    } });
    jewelEye(ctx, -16, -8, 10, 3);
    jewelEye(ctx, 16, -8, 10, 3);
    fillPath(ctx, 'M3 -30A6.5 6.5 0 1 0 6 -20A5.5 5.5 0 0 1 3 -30Z', GOLD.light);
    fillPath(ctx, 'M-4 2Q0 0 4 2Q3 6 0 6.5Q-3 6 -4 2Z', '#ff9fc0');
    stroke(ctx, new Path2D('M0 6.5Q-3 11 -7 8M0 6.5Q3 11 7 8'), '#efe6ff', 1.9);
    stroke(ctx, new Path2D('M-20 7L-32 5M-19 11L-30 12M20 7L32 5M19 11L30 12'), GOLD.light, 1.4);
    stroke(ctx, new Path2D('M-16 19Q0 26 16 19'), E.mushroom.line, 7);
    stroke(ctx, new Path2D('M-16 19Q0 26 16 19'), '#e8305a', 4.4);
    gem(ctx, 0, 25, 5, { hi: '#ffffff', base: '#ffe58a', deep: '#e0a030', line: '#3f1c06' });
  },

  owl(ctx) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      set(ctx, 'M-30 -8C-46 2 -48 24 -36 36C-26 32 -22 14 -30 -8Z', E.cocoa, { x: -36, y: 14, r: 22, w: 4.4, shine: 0, inlay: () => wire(ctx, 'M-48 12Q-36 18 -26 8M-46 24Q-36 28 -26 20', 1.6) });
      ctx.restore();
    }
    set(ctx, 'M-31 -43C-24 -40 -18 -36 -11 -36Q0 -38 11 -36C18 -36 24 -40 31 -43C36 -32 35 -20 34 -8C36 20 24 39 0 39S-36 20 -34 -8C-35 -20 -36 -32 -31 -43Z', E.cocoa, { y: 0, r: 42, w: 5, shine: 0, inlay: () => {
      oval(ctx, 0, 26, 20, 19, 0, '#ffe9cc');
      wire(ctx, 'M-18 18Q-12 25 -6 18Q0 25 6 18Q12 25 18 18M-12 27Q-6 34 0 27Q6 34 12 27', 1.8);
      fillPath(ctx, 'M0 -38L9 -28L0 -14L-9 -28Z', E.cocoa.hi);
      dot(ctx, -15, -11, 17, '#fff1da');
      dot(ctx, 15, -11, 17, '#fff1da');
    } });
    jewelEye(ctx, -15, -11, 11, 5.6);
    jewelEye(ctx, 15, -11, 11, 5.6);
    set(ctx, 'M-5 -3Q0 -6 5 -3L0 8Z', GOLD, { y: 0, r: 7, w: 1.6, shine: 0 });
    gem(ctx, 0, -28, 4.4, { hi: '#d5fff8', base: '#4fd8d0', deep: '#137f8c', line: '#2a120e' });
    set(ctx, 'M-26 42Q0 45 26 42', GOLD, { y: 40, w: 5, shine: 0 });
    for (const x of [-9, 9]) for (const dx of [-3.4, 0, 3.4]) oval(ctx, x + dx, 40.5, 2, 4, 0, dx ? GOLD.base : GOLD.light);
  },
};

// --- Specials: white gold, ivory and diamonds -----------------------------

const DIAMOND = { hi: '#ffffff', base: '#f4fbff', deep: '#bcd2ee', line: '#4a3a5c' };

function comet(ctx, angle) {
  turned(ctx, angle, () => {
    ctx.save();
    ctx.scale(1, 0.8);
    halo(ctx, 1);
    halo(ctx, 0.7);
    ctx.restore();
    // Three plumes a side, the middle one longest.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      const plume = { w: 2.6, metal: WHITE_GOLD, x: 24, r: 26, shine: 0, shade: '#ead8b8' };
      for (const y of [-1, 1]) set(ctx, `M7 ${y * 9}C10 ${y * 20} 24 ${y * 21} 41 ${y * 19}C32 ${y * 14} 24 ${y * 10} 14 ${y * 7}Z`, E.ivory, plume);
      set(ctx, 'M4 -12C22 -12 35 -6 48.5 0C35 6 22 12 4 12Z', E.ivory, plume);
      ctx.restore();
    }
  });
  set(ctx, 'M0 -33L9 -12L31 -10L14 5L19.5 27L0 15L-19.5 27L-14 5L-31 -10L-9 -12Z', E.ivory, { r: 32, w: 3.6, metal: WHITE_GOLD, shine: 0, shade: '#ead8b8', inlay: () => {
    for (let i = 0; i < 5; i++) turned(ctx, (i * Math.PI * 2) / 5, () => fillPath(ctx, 'M0 -34L0 0L10 -13Z', 'rgba(236, 222, 200, 0.5)'));
  } });
  gem(ctx, 0, 0, 8.4, DIAMOND, WHITE_GOLD);
}

const HUES = [['#ff8a86', '#f4213f'], ['#ffc06a', '#ff7a14'], ['#fff48a', '#ffd21a'], ['#90ffb8', '#1cc96c'], ['#8ee6ff', '#1f98fb'], ['#dcaaff', '#9440f0']];

const RAVEN = { hi: '#6f86e8', base: '#2b2f86', deep: '#11103f', line: '#070620' };
const PINION = { hi: '#b69bff', base: '#6a48dc', deep: '#34189a', line: '#12063f' };

const SPECIALS = {
  // A brooch of a raven in flight, a diamond star at its breast.
  raven(ctx, lift = 1) {
    halo(ctx, 0.9);
    const w = { w: 3.8, metal: WHITE_GOLD, shine: 0 };
    set(ctx, beaten('M22 0C20 -18 10 -34 -3 -44C-10 -36 -8 -18 4 0Z', 0, lift), PINION, { ...w, x: 6, y: -20, r: 24 });
    set(ctx, 'M-16 14L-44 27L-37 32L-41 39L-30 38L-8 30Z', RAVEN, { ...w, x: -28, y: 28, r: 20 });
    set(ctx, 'M35 -23C41 -23 46 -19 47 -13C43 -11 39 -10 34 -11Z', GOLD, { x: 40, y: -16, r: 8, w: 2.2, shine: 0 });
    set(ctx, 'M-25 20C-23 2 -8 -8 10 -12C12 -27 26 -33 35 -25C43 -17 40 -4 33 10C25 29 4 38 -14 32C-22 29 -26 26 -25 20Z', RAVEN, { ...w, x: 8, y: 6, r: 34, shine: 0.6 });
    set(ctx, beaten('M15 8C11 -12 -6 -32 -28 -43C-31 -36 -29 -30 -24 -24C-30 -25 -36 -23 -40 -19C-35 -12 -30 -8 -24 -6C-29 -4 -32 -1 -34 4C-21 17 4 20 15 8Z', 8, lift), PINION, { ...w, x: -14, y: -10, r: 30, inlay: () => {
      wire(ctx, beaten('M8 5Q-8 -20 -24 -38M4 7Q-14 -12 -34 -18M2 10Q-14 3 -30 4', 8, lift), 1.8);
    } });
    jewelEye(ctx, 27, -17, 5.6, 2.6);
    ctx.save();
    ctx.translate(16, 23);
    star(ctx, 5, 15.5, 7);
    ctx.fillStyle = '#1a1030';
    ctx.fill();
    star(ctx, 5, 13, 5.6);
    ctx.fillStyle = down(ctx, -13, 13, '#ffffff', '#fff3d2', '#e6c68e');
    ctx.fill();
    ctx.restore();
    gem(ctx, 16, 23, 3.6, DIAMOND, WHITE_GOLD);
  },

  cometRow: ctx => comet(ctx, 0),
  cometCol: ctx => comet(ctx, Math.PI / 2),

  // A full moon of mother-of-pearl in a ring of diamonds.
  bomb(ctx) {
    halo(ctx, 1);
    set(ctx, disc(0, 0, 42), E.night, { w: 6.4, metal: WHITE_GOLD, shine: 0 });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const px = 34 * Math.cos(a), py = 34 * Math.sin(a);
      dot(ctx, px, py, i % 3 ? 2.2 : 3.6, '#ffffff');
    }
    dot(ctx, 0, 0, 34, glow(ctx, 0, 0, 34, 'rgba(255, 255, 255, 1)', 'rgba(255, 255, 255, 0.9)', 'rgba(255, 250, 235, 0)'));
    set(ctx, disc(0, 0, 26), { hi: '#ffffff', base: '#fffdf6', deep: '#e9dcc6', line: '#4a2c14' }, { r: 28, w: 3.8, metal: WHITE_GOLD, shine: 1, inlay: () => {
      for (const [x, y, r] of [[8, -6, 6.6], [-7, 6, 5], [8, 12, 4], [-5, -13, 3], [17, 5, 2.4]]) {
        dot(ctx, x, y, r, 'rgba(196, 170, 150, 0.6)');
        dot(ctx, x + 0.8, y + 1, r - 1, '#f4e8d8');
      }
    } });
  },

  // A star of six enamels about a diamond.
  prism(ctx) {
    halo(ctx, 1);
    HUES.forEach((_, i) => turned(ctx, (i * Math.PI) / 3 + Math.PI / 6, () => set(ctx, 'M0 -43L6.5 -34L0 -25L-6.5 -34Z', DIAMOND, { y: -34, r: 12, w: 2.6, metal: WHITE_GOLD, shine: 0 })));
    HUES.forEach(([hi, base], i) => turned(ctx, (i * Math.PI) / 3, () => {
      set(ctx, 'M0 -45L13.5 -23L0 0L-13.5 -23Z', { hi, base, deep: base, line: '#3a2450' }, { y: -22, r: 24, w: 3.4, metal: WHITE_GOLD, shine: 0, inlay: () => {
        fillPath(ctx, 'M0 -45L-14 -23L0 0Z', 'rgba(255, 255, 255, 0.36)');
      } });
    }));
    dot(ctx, 0, 0, 22, glow(ctx, 0, 0, 22, '#ffffff', 'rgba(255, 255, 255, 0.7)', 'rgba(255, 255, 255, 0)'));
    gem(ctx, 0, 0, 11, DIAMOND, WHITE_GOLD);
  },
};

// --- Obstacles -----------------------------------------------------------

const leafShape = 'M0 0C-13 -7 -12 -20 0 -30C12 -20 13 -7 0 0Z';
const leaf = (ctx, x, y, turn, size, tone = E.leaf) => turned(ctx, turn, () => {
  ctx.scale(size, size);
  set(ctx, leafShape, tone, { y: -14, r: 15, w: 2.8 / size, shine: 0, inlay: () => wire(ctx, 'M0 0V-22M0 -9L-6 -14M0 -9L6 -14', 1.3 / size) });
}, x, y);

const OBSTACLES = {
  // Enamelled briars that cross at the corners and leave the middle clear.
  thorns(ctx) {
    const spikes = [[-14, -36, 0.1], [16, -36, 0.2], [-14, 37, 3.2], [16, 36, 3], [-37, -13, -1.5], [-37, 15, -1.7], [37, -14, 1.6], [37, 14, 1.4],
      [0, -32, 3.1], [0, 33, 0], [-32, 0, 1.6], [33, 0, -1.6]];
    for (const [x, y, turn] of spikes) turned(ctx, turn, () => {
      const d = 'M-4 2L0 -11L4 2Z';
      stroke(ctx, new Path2D(d), E.briar.line, 3);
      fillPath(ctx, d, down(ctx, -11, 2, GOLD.shine, GOLD.light, GOLD.dark));
    }, x, y);
    for (const d of ['M-45 -30C-24 -46 -8 -28 4 -33S28 -42 45 -29', 'M-45 30C-26 42 -10 29 2 34S28 42 45 30', 'M-31 -45C-42 -24 -28 -10 -33 2S-42 26 -30 45', 'M31 -45C42 -26 29 -10 34 2S42 26 30 45']) {
      stem(ctx, d, 8, E.briar);
    }
    for (let i = 0; i < 4; i++) turned(ctx, (i * Math.PI) / 2, () => {
      stem(ctx, 'M-32 -34C-22 -24 -14 -28 -8 -36S8 -46 14 -36S26 -26 33 -35', 4.4, E.briar);
    });
    for (const [x, y] of [[-34, -34], [35, -34], [-35, 34], [35, 35]]) gem(ctx, x, y, 5.6, E.mushroom);
  },

  // A crystal cover held by four claws; struck, it cracks.
  shell(ctx, layers) {
    const d = 'M-24 -44H24L44 -24V24L24 44H-24L-44 24V-24Z', glass = new Path2D(d), broken = layers < 2;
    ctx.save();
    if (broken) { // a corner has gone
      const left = new Path2D(RECT);
      left.addPath(new Path2D('M14 -60L16 -40L25 -33L31 -21L60 -13V-60Z'));
      ctx.clip(left, 'evenodd');
    }
    ctx.fillStyle = glow(ctx, 0, 0, 62, 'rgba(190, 236, 255, 0.08)', 'rgba(170, 224, 255, 0.24)', 'rgba(150, 210, 255, 0.75)');
    ctx.fill(glass);
    within(ctx, glass, () => {
      fillPath(ctx, 'M-24 -44H24L18 -34H-18ZM-44 -24L-24 -44L-18 -34L-34 -18Z', 'rgba(255, 255, 255, 0.75)');
      fillPath(ctx, 'M-44 -24L-34 -18V18L-44 24Z', 'rgba(255, 255, 255, 0.42)');
      fillPath(ctx, 'M44 24L24 44L18 34L34 18ZM24 44H-24L-18 34H18Z', 'rgba(20, 70, 180, 0.42)');
      fillPath(ctx, 'M-34 6L6 -34H20L-34 20ZM-34 26L26 -34H30L-34 31Z', 'rgba(255, 255, 255, 0.34)');
      stroke(ctx, new Path2D('M-18 -34H18L34 -18V18L18 34H-18L-34 18V-18Z'), 'rgba(255, 255, 255, 0.6)', 1.4);
    });
    lifted(ctx, () => stroke(ctx, glass, ICE.line, 8));
    rail(ctx, glass, 5.2, { metal: ICE });
    for (const [x, y] of [[-34, -34], [34, -34], [-34, 34], [34, 34]]) if (!broken || x < 0 || y > 0) pearl(ctx, x, y, 4.6);
    ctx.restore();
    if (!broken) return;
    const cracks = new Path2D('M15 -45L16 -40L25 -33L31 -21L45 -17M25 -33L4 -14L10 2L-8 14L-12 44M4 -14L-18 -20L-44 -8M10 2L30 10L44 26M-8 14L-28 20');
    stroke(ctx, cracks, 'rgba(8, 30, 90, 0.8)', 5.4);
    stroke(ctx, cracks, '#ffffff', 2.5);
  },

  // A gothic headstone, its crescent inlaid in gold.
  tombstone(ctx) {
    set(ctx, 'M-33 40V-8C-33 -26 -16 -34 0 -45C16 -34 33 -26 33 -8V40Z', E.stone, { r: 46, w: 5.6, inset: 0.86, shine: 0.6, inlay: () => {
      wire(ctx, 'M-23 42V-6C-23 -18 -11 -25 0 -33C11 -25 23 -18 23 -6V42', 1.8);
      stroke(ctx, new Path2D('M34 -2L24 4L28 12L19 20'), 'rgba(31, 25, 53, 0.8)', 2.4);
    } });
    fillPath(ctx, 'M5 -21A13.5 13.5 0 1 0 13 -1A11 11 0 0 1 5 -21Z', '#2c2448');
    turned(ctx, 0, () => fillPath(ctx, 'M5 -21A13.5 13.5 0 1 0 13 -1A11 11 0 0 1 5 -21Z', down(ctx, -22, 6, GOLD.shine, GOLD.light, GOLD.base)), -1, -1.4);
    wire(ctx, 'M-12 14H12M-8 21H8', 2.6);
    for (const [x, y, turn, size] of [[-28, 40, -0.9, 0.72], [28, 40, 0.9, 0.72], [-22, 43, -0.15, 0.7], [23, 43, 0.2, 0.66]]) leaf(ctx, x, y, turn, size);
    set(ctx, 'M-43 43H43', GOLD, { y: 42, w: 5, shine: 0 });
    pearl(ctx, 0, 40, 4);
  },

  // Tendrils to every side, dark leaves, a wine-coloured star and black berries.
  nightshade(ctx) {
    dot(ctx, 0, 0, 44, glow(ctx, 0, 0, 44, '#04191b', '#04191b', 'rgba(4, 25, 27, 0)'));
    for (let i = 0; i < 4; i++) turned(ctx, (i * Math.PI) / 2, () => {
      stem(ctx, 'M0 -14C-6 -26 -2 -44 12 -44C22 -44 22 -32 14 -33', 5.4, E.leaf);
      leaf(ctx, -9, -20, -0.42, 0.74);
    });
    for (let i = 0; i < 4; i++) turned(ctx, ((i + 0.5) * Math.PI) / 2, () => leaf(ctx, 0, -8, 0, 1.5));
    for (let i = 0; i < 4; i++) turned(ctx, (i * Math.PI) / 2, () => {
      dot(ctx, 5, -33, 7, '#04191b');
      dot(ctx, 5, -33, 5.8, glow(ctx, 6, -31, 8, '#7a4fb0', '#2c1656', '#0d0522'));
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, x = 5 * Math.cos(a) + 33 * Math.sin(a), y = 5 * Math.sin(a) - 33 * Math.cos(a);
      dot(ctx, x - 1.8, y - 2.2, 1.7, '#ffffff');
    }
    set(ctx, `M${Array.from({ length: 5 }, (_, i) => {
      const at = (r, k) => `${(r * Math.sin((k * Math.PI) / 5)).toFixed(1)} ${(-r * Math.cos((k * Math.PI) / 5)).toFixed(1)}`;
      return `${at(10, i * 2 - 1)}Q${at(24, i * 2 - 0.62)} ${at(28, i * 2)}Q${at(24, i * 2 + 0.62)} ${at(10, i * 2 + 1)}`;
    }).join('L')}Z`, E.plum, { r: 28, w: 3.6, shine: 0, inlay: () => {
      for (let i = 0; i < 5; i++) turned(ctx, (i * Math.PI * 2) / 5, () => wire(ctx, 'M0 0V-20', 1.4));
    } });
    gem(ctx, 0, 0, 7, { hi: '#fff3a8', base: '#ffc02a', deep: '#d87a08', line: '#2a0626' });
  },

  // A lined cell: a dark, still well inside a beaded rim.
  seal(ctx, layers) {
    const d = 'M-30 -44H30Q44 -44 44 -30V30Q44 44 30 44H-30Q-44 44 -44 30V-30Q-44 -44 -30 -44Z', cell = new Path2D(d);
    const red = { shine: '#ffd0cc', light: '#ff6d72', base: '#d91c3c', dark: '#86082a', line: '#2b0312' }, metal = layers > 1 ? GOLD : red;
    ctx.fillStyle = glow(ctx, 0, 0, 60, '#2c0d2c', '#2c0d2c', '#4c1434');
    ctx.fill(cell);
    within(ctx, cell, () => {
      ctx.save();
      ctx.globalAlpha = 0.3;
      for (const w of [12, 17]) stroke(ctx, cell, '#14030f', w);
      ctx.restore();
    });
    stroke(ctx, cell, metal.line, 8.4);
    rail(ctx, cell, 6, { metal });
    for (const [x, y] of [[-37, -37], [37, -37], [-37, 37], [37, 37]]) gem(ctx, x, y, 5, layers > 1 ? E.mushroom : { hi: '#ff9a90', base: '#c4142f', deep: '#6d0420', line: '#2b0312' }, metal);
  },
};

// A pot of violet enamel, set with four stones that light as it is fed.
OBSTACLES.pot = (ctx, layers) => {
  const fed = 4 - layers;
  dot(ctx, 0, -20, 32, glow(ctx, 0, -20, 32, `rgba(110, 255, 170, ${0.3 + fed * 0.17})`, 'rgba(60, 220, 140, 0)'));
  for (const x of [-29, 29]) set(ctx, `M${x} 33V44`, GOLD, { y: 38, w: 8, shine: 0 });
  set(ctx, 'M-39 -12C-50 14 -39 41 0 41S50 14 39 -12Z', E.eye, { y: 14, r: 42, w: 5.4, inset: 0.82, shine: 0.6, inlay: () => {
    engrave(ctx, 0, -20, 48, 0.1);
    wire(ctx, 'M-50 0Q-34 8 -17 2T17 2T50 0', 1.8);
  } });
  set(ctx, 'M-44 -16A44 10 0 1 1 44 -16A44 10 0 1 1 -44 -16Z', E.potion, { y: -16, r: 45, w: 5.4, shine: 0 });
  for (const [x, y, r] of [[-17, -21, 6], [18, -20, 5], [2, -28, 8], [-27, -30, 5], [26, -32, 6], [-9, -42, 5], [14, -44, 4]].slice(0, 1 + fed * 2)) {
    dot(ctx, x, y, r + 1.3, E.potion.line);
    dot(ctx, x, y, r, glow(ctx, x + r * 0.2, y + r * 0.5, r * 1.4, '#d6ffe2', '#34d97e', '#079149'));
    dot(ctx, x - r * 0.35, y - r * 0.4, r * 0.28, '#fff');
  }
  [[-27, 15], [-9.5, 23], [9.5, 23], [27, 15]].forEach(([x, y], i) => {
    if (i < fed) dot(ctx, x, y, 14, glow(ctx, x, y, 14, 'rgba(255, 236, 120, 0.9)', 'rgba(255, 210, 60, 0)'));
    gem(ctx, x, y, 6.6, i < fed ? E.moon : E.night);
  });
};

// A locked gate of night enamel and gold bars, with a moonstone seal.
OBSTACLES.gate = ctx => {
  const arch = 'M-41 44V-12C-41 -34 -24 -45 0 -45S41 -34 41 -12V44Z';
  set(ctx, arch, E.night, { y: 0, r: 46, w: 6, shine: 0.4, inlay: () => engrave(ctx, 0, 4, 40, 0.14) });
  ctx.save();
  ctx.clip(new Path2D('M-37 41V-12C-37 -31 -22 -41 0 -41S37 -31 37 -12V41Z'));
  for (const x of [-24, -12, 0, 12, 24]) rail(ctx, new Path2D(`M${x} -46V46`), 4, { x, y: 0 });
  for (const y of [-20, 31]) rail(ctx, new Path2D(`M-42 ${y}H42`), 4, { x: 0, y });
  ctx.restore();
  set(ctx, disc(0, 5, 18), E.eye, { y: 5, r: 19, w: 4.4, shine: 0.5, inlay: () => engrave(ctx, 0, 5, 24, 0.16) });
  turned(ctx, -0.4, () => set(ctx, 'M6.6 -9.6A12 12 0 1 0 6.6 9.6A10 10 0 1 1 6.6 -9.6Z', E.crescent, { r: 12, w: 2.2, shine: 0 }), 0, 5);
  for (const s of [-1, 1]) gem(ctx, s * 32, 37, 3.6, E.crystal);
};

// A ghost in moonstone enamel, hung with pearls.
const MOONSTONE = { hi: '#ffffff', base: '#dcd8ff', deep: '#8f86d8', line: '#2a2068' };
OBSTACLES.ghost = ctx => {
  for (const s of [-1, 1]) set(ctx, `M${s * 29} 6Q${s * 45} 1 ${s * 44} 14Q${s * 40} 23 ${s * 29} 19Z`, MOONSTONE, { x: s * 36, y: 12, r: 12, w: 3.4, shine: 0 });
  set(ctx, 'M-32 40V-8C-32 -30 -18 -44 0 -44S32 -30 32 -8V40Q26 28 20 36Q11 48 4 36Q0 30 -4 36Q-11 48 -20 36Q-26 28 -32 40Z', MOONSTONE, { y: -4, r: 44, w: 5, shine: 0.7, inlay: () => {
    engrave(ctx, 0, -10, 36, 0.3);
    wire(ctx, 'M-22 32Q-24 22 -21 14M22 32Q24 22 21 14M-12 38V28M12 38V28M0 32V25', 1.7);
  } });
  for (const s of [-1, 1]) {
    oval(ctx, s * 11.6, -7, 7.6, 10, 0, E.night.line);
    dot(ctx, s * 11.6 - 2.4, -11, 3, '#fff');
    dot(ctx, s * 11.6 + 2.6, -3, 1.5, '#b9aeff');
    gem(ctx, s * 21, 7, 3.2, E.mushroom);
  }
  oval(ctx, 0, 11, 4.2, 5.4, 0, E.night.line);
  gem(ctx, 0, -29, 4.4, E.moon);
  for (const s of [-1, 1]) pearl(ctx, s * 12, 45, 3);
};

// A jewelled lantern: the piece it wants hangs in lit enamel.
OBSTACLES.lantern = (ctx, layers, kind = 'crystal') => {
  const tone = E[kind];
  rail(ctx, new Path2D('M-12 -36Q-11 -48 0 -48T12 -36'), 4);
  set(ctx, 'M-30 -27H30Q37 6 30 38H-30Q-37 6 -30 -27Z', tone, { y: 6, r: 38, w: 5, shine: 0, inlay: () => {
    dot(ctx, 0, 6, 34, glow(ctx, 0, 6, 34, 'rgba(255, 252, 230, 0.95)', 'rgba(255, 246, 214, 0.55)', 'rgba(255, 240, 200, 0)'));
    engrave(ctx, 0, 6, 24, 0.16);
  } });
  ctx.save();
  ctx.translate(0, 6);
  ctx.scale(0.56, 0.56);
  KINDS[kind](ctx);
  ctx.restore();
  set(ctx, 'M-33 -25Q-24 -38 -10 -39H10Q24 -38 33 -25Z', E.night, { y: -32, r: 28, w: 3.6, shine: 0.5 });
  set(ctx, 'M-33 37H33L29 45H-29Z', E.night, { y: 41, r: 26, w: 3.4, shine: 0 });
  gem(ctx, 0, -32, 4.6, tone);
};

// --- Powerups ------------------------------------------------------------

const TOOLS = {
  athame: ctx => turned(ctx, 0.7, () => {
    set(ctx, 'M0 -51C8 -40 11 -30 8 8H-8C-11 -30 -8 -40 0 -51Z', E.steel, { x: 0, y: -18, r: 32, w: 3.6, metal: WHITE_GOLD, shine: 0, inlay: () => {
      fillPath(ctx, 'M0 -54L14 -36V12H0Z', 'rgba(40, 64, 140, 0.34)');
      wire(ctx, 'M0 -38V2', 1.6);
    } });
    set(ctx, 'M-5.5 14H5.5L7 38H-7Z', E.eye, { y: 26, r: 14, w: 3.4, shine: 0, inlay: () => wire(ctx, 'M-9 24L9 18M-9 33L9 27', 1.8) });
    set(ctx, 'M-23 5C-14 14 14 14 23 5C27 14 14 19 0 19S-27 14 -23 5Z', GOLD, { y: 12, r: 24, w: 2.4, shine: 0 });
    gem(ctx, 0, 12, 5.6, E.mushroom);
    gem(ctx, 0, 43, 6, E.crystal);
  }),
  broom: ctx => turned(ctx, 0.7, () => {
    set(ctx, 'M-3 -48Q0 -51 3 -48V8H-3Z', E.wood, { y: -20, r: 26, w: 3.2, shine: 0 });
    pearl(ctx, 0, -48, 4.6);
    set(ctx, 'M-8 8H8C10 20 22 28 20 42Q13 39 9 46Q4 41 0 47Q-4 41 -9 46Q-13 39 -20 42C-22 28 -10 20 -8 8Z', { hi: '#fff0b0', base: '#f6c85c', deep: '#d08a2a', line: '#3f1c06' }, { y: 28, r: 24, w: 3.8, shine: 0, inlay: () => {
      wire(ctx, 'M-4 14Q-6 28 -12 38M0 14V40M4 14Q6 28 12 38', 1.6);
    } });
    set(ctx, 'M-9 3Q0 7 9 3L11 13Q0 18 -11 13Z', E.mushroom, { y: 8, r: 12, w: 3, shine: 0 });
  }),
  cauldron(ctx) {
    dot(ctx, 0, -20, 30, glow(ctx, 0, -20, 30, 'rgba(110, 255, 170, 0.7)', 'rgba(60, 220, 140, 0)'));
    for (const x of [-24, 24]) set(ctx, `M${x} 32V42`, GOLD, { y: 36, w: 7, shine: 0 });
    set(ctx, 'M-34 -10C-46 14 -34 39 0 39S46 14 34 -10Z', E.night, { y: 14, r: 38, w: 5.4, inset: 0.82, shine: 0.6, inlay: () => {
      engrave(ctx, 0, -20, 44, 0.07);
      wire(ctx, 'M-46 4Q-30 14 -15 6T15 6T46 4', 1.8);
    } });
    set(ctx, 'M-39 -14A39 9 0 1 1 39 -14A39 9 0 1 1 -39 -14Z', E.potion, { y: -14, r: 40, w: 5.4, shine: 0 });
    for (const [x, y, r] of [[-16, -21, 7], [4, -26, 9], [20, -18, 5], [-5, -42, 4.4]]) {
      dot(ctx, x, y, r + 1.3, E.potion.line);
      dot(ctx, x, y, r, glow(ctx, x + r * 0.2, y + r * 0.5, r * 1.4, '#d6ffe2', '#34d97e', '#079149'));
      dot(ctx, x - r * 0.35, y - r * 0.4, r * 0.28, '#fff');
    }
    gem(ctx, 0, 22, 8, E.eye);
  },
  moonCharm(ctx) {
    rail(ctx, new Path2D('M-26 -47Q-20 -27 0 -27T26 -47'), 4.4);
    set(ctx, disc(0, 11, 31), E.night, { y: 11, r: 32, w: 5.4, shine: 0.6, inlay: () => engrave(ctx, 0, 11, 36, 0.12) });
    turned(ctx, -0.35, () => set(ctx, 'M11 -16A20 20 0 1 0 11 16A16.6 16.6 0 1 1 11 -16Z', E.crescent, { r: 20, w: 3, shine: 0 }), -2, 11);
    gem(ctx, 9, 10, 5, E.crystal);
    gem(ctx, 0, -27, 5.6, E.mushroom);
    pearl(ctx, -26, -46, 3.6); pearl(ctx, 26, -46, 3.6);
    pearl(ctx, 0, 45, 4);
  },
  wands(ctx) {
    for (const s of [-1, 1]) {
      turned(ctx, s * 0.7, () => {
        stem(ctx, 'M0 -26V42', 9, s < 0 ? E.eye : E.potion);
        pearl(ctx, 0, 44, 4.4);
        set(ctx, 'M0 -54L5.5 -41L19 -39L9 -29L12 -15L0 -22L-12 -15L-9 -29L-19 -39L-5.5 -41Z', s < 0 ? E.crystal : E.mushroom, { y: -34, r: 20, w: 3.6, shine: 0.5 });
      }, 0, 5);
    }
    gem(ctx, 0, 5, 6.4, E.candle);
  },
  quill: ctx => turned(ctx, 0.62, () => {
    set(ctx, 'M-4.5 30H4.5L3.6 40L0 52L-3.6 40Z', GOLD, { y: 38, r: 12, w: 2.4, shine: 0 });
    set(ctx, 'M0 -51C18 -38 21 -12 12 10L0 28L-12 10C-21 -12 -18 -38 0 -51Z', E.eye, { y: -10, r: 36, w: 4.6, shine: 0.6, inlay: () => {
      fillPath(ctx, 'M0 -54C20 -38 22 -10 12 12L0 30Z', 'rgba(37, 5, 90, 0.28)');
      wire(ctx, 'M0 -46V28M0 -26L11 -35M0 -26L-11 -35M0 -10L14 -20M0 -10L-14 -20M0 6L13 -4M0 6L-13 -4', 1.8);
    } });
    gem(ctx, 0, 28, 5, E.moon);
  }),
};

export default {
  id: 'gilded', name: 'Gilded enamel',
  blurb: 'Lockets and brooches: glassy enamel colours in polished gold rims, laid with gold wire and pearls.',
  art: { ...KINDS, ...FAMILIARS, ...SPECIALS, ...OBSTACLES, ...TOOLS },
};
