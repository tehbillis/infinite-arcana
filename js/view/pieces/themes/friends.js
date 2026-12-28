// Storybook friends: every piece is a small chubby character. Shapes are soft
// and rounded, lit from the upper left, with a coloured light coming back up
// from the lower right; faces are few, large marks so they read when tiny.
import { beaten, dot, down, glow, line, oval, star, within } from '../paint.js';

const TONES = {
  moon: { light: '#fffbc4', base: '#ffdb3a', dark: '#f7ae14', line: '#8a5200', shade: '#e08a00', rim: '#fff6a0', ink: '#6b3a00', blush: '#ff8a4a' },
  cap: { light: '#fffef4', base: '#fff3bf', dark: '#f3cf6a', line: '#8a5200', shade: '#dba02c', rim: '#fffbe0' },
  crystal: { light: '#c8f6ff', base: '#4cc0ff', dark: '#1f7cf0', line: '#0b2f86', shade: '#1048c4', rim: '#8ff0ff', ink: '#0a1f5c', blush: '#ff8fd0' },
  potion: { light: '#d6ffe0', base: '#36dc86', dark: '#0ea160', line: '#04513a', shade: '#067a4c', rim: '#b4ffc4', ink: '#04382c', blush: '#ff9d8a' },
  glass: { light: '#f4fff8', base: '#c4f7dc', dark: '#7fdcb0', line: '#04513a', shade: '#2ca878', rim: '#f0fff4' },
  mushroom: { light: '#ff9a94', base: '#f92f4c', dark: '#c80d3a', line: '#6b0424', shade: '#96002f', rim: '#ff9aa0' },
  stem: { light: '#fffdf4', base: '#ffeed2', dark: '#f0c79c', line: '#6b0424', shade: '#d08a6a', rim: '#fffaf0', ink: '#4d1420', blush: '#ff6f7c' },
  candle: { light: '#ffb869', base: '#ff7d1c', dark: '#dd4c08', line: '#6e1e00', shade: '#b83200', rim: '#ffc27a', ink: '#5a1600', blush: '#ff4a3a' },
  wax: { light: '#ffe2b4', base: '#ffb35c', dark: '#ff8f33', line: '#6e1e00', shade: '#e8661a', rim: '#ffe6bc' },
  copper: { light: '#ffc08c', base: '#d8662c', dark: '#a03c14', line: '#541402', shade: '#6c1e06', rim: '#ff9c5c' },
  eye: { light: '#e2c2ff', base: '#a457fa', dark: '#6f28d6', line: '#35087c', shade: '#4f14b0', rim: '#e6a6ff', ink: '#2a0660', blush: '#ff6fc8' },
  gold: { light: '#fffdf0', base: '#ffe6a0', dark: '#eeb64e', line: '#7a4a10', shade: '#d0892a', rim: '#fff8dc', ink: '#5c3410', blush: '#ffae86' },
  pearl: { light: '#ffffff', base: '#fffaea', dark: '#f1dcae', line: '#7a4a10', shade: '#d8ae6a', rim: '#ffffff', ink: '#5c3410', blush: '#ffae86' },
  night: { light: '#6f66b8', base: '#38307c', dark: '#1d1650', line: '#120a38', shade: '#0e0730', rim: '#a08cff' },
  cat: { light: '#8c86ac', base: '#565174', dark: '#38334f', line: '#1c1830', shade: '#242038', rim: '#b6b0dc', ink: '#1c1830', blush: '#ff8fae' },
  cream: { light: '#ffffff', base: '#fff4e4', dark: '#ecd4bc', line: '#3a2a34', shade: '#cfa88e', rim: '#ffffff', ink: '#3a1f1a', blush: '#ff9c8c' },
  owl: { light: '#d8b08e', base: '#a4755a', dark: '#74493a', line: '#3c1f18', shade: '#54301f', rim: '#eccaa6', ink: '#33190f', blush: '#ff9c8c' },
  beak: { light: '#ffe08c', base: '#ffb53c', dark: '#e2801c', line: '#5c2c08', shade: '#c05c10', rim: '#ffe6a4' },
  vine: { light: '#c89aa4', base: '#8d5668', dark: '#5c3248', line: '#26101f', shade: '#3e1c32', rim: '#e4b4b4', ink: '#26101f', blush: '#ff7f8c' },
  thorn: { light: '#ffffff', base: '#ffe9d4', dark: '#e0b09c', line: '#26101f', shade: '#b87c74', rim: '#ffffff' },
  leaf: { light: '#9fc08c', base: '#52875f', dark: '#2c5748', line: '#0e2824', shade: '#1a3c36', rim: '#b6dca4' },
  stone: { light: '#ece8f4', base: '#aaa5bf', dark: '#76708f', line: '#2a2540', shade: '#544d70', rim: '#dcd6f2', ink: '#2a2540', blush: '#d490a8' },
  ghost: { light: '#ffffff', base: '#efeaff', dark: '#bdb2f0', line: '#3a2c7c', shade: '#8f80d8', rim: '#ffffff', ink: '#2a1c66', blush: '#ff8fbc' },
  berry: { light: '#8a5a94', base: '#43224f', dark: '#210d2c', line: '#0e0414', shade: '#12051a', rim: '#d07ccc', ink: '#0e0414', blush: '#c0409a' },
  steel: { light: '#ffffff', base: '#d8e0f0', dark: '#97a3c4', line: '#262c50', shade: '#6d789e', rim: '#ffffff', ink: '#262c50', blush: '#ff9aa8' },
  wood: { light: '#d8a06c', base: '#a0683e', dark: '#6c3e22', line: '#321606', shade: '#4c2610', rim: '#f0c290' },
  straw: { light: '#ffeeb0', base: '#eec064', dark: '#c48832', line: '#4c2606', shade: '#a06018', rim: '#fff0b4', ink: '#4c2606', blush: '#ff8a6a' },
  ribbon: { light: '#ff9ab8', base: '#e0447c', dark: '#a81c56', line: '#4c0428', shade: '#7c0c3c', rim: '#ffb4cc' },
  iron: { light: '#9a94c4', base: '#5a5488', dark: '#37315e', line: '#151030', shade: '#221c44', rim: '#b8aef0', ink: '#0e0a24', blush: '#ff86b4' },
  red: { light: '#ff9a96', base: '#ea3350', dark: '#b81238', line: '#380412', shade: '#8a0628', rim: '#ffa8a4' },
  goldwax: { light: '#fff6c8', base: '#ffcf52', dark: '#e59a1e', line: '#4a2202', shade: '#c0740c', rim: '#fff0b0' },
};

/* ---- Shapes ---- */
const f = v => v.toFixed(2);
// A smooth closed curve through points.
function blob(points) {
  const n = points.length, p = i => points[(i + n) % n];
  let d = `M${f(p(0)[0])} ${f(p(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}
// The same, given only the right-hand side from top to bottom.
const even = half => blob([...half, ...half.filter(([x]) => x > 0).reverse().map(([x, y]) => [-x, y])]);
// Straight sides with softened corners.
function soft(points, r) {
  const n = points.length;
  let d = '';
  points.forEach((b, i) => {
    const a = points[(i + n - 1) % n], c = points[(i + 1) % n];
    const step = to => { const l = Math.hypot(to[0] - b[0], to[1] - b[1]), t = Math.min(r / l, 0.5); return `${f(b[0] + (to[0] - b[0]) * t)} ${f(b[1] + (to[1] - b[1]) * t)}`; };
    d += `${i ? 'L' : 'M'}${step(a)}Q${f(b[0])} ${f(b[1])} ${step(c)}`;
  });
  return `${d}Z`;
}
const starShape = (n, outer, inner, r, x = 0, y = 0, turn = 0) => soft(Array.from({ length: n * 2 }, (_, i) => {
  const a = turn + (i * Math.PI) / n - Math.PI / 2, l = i % 2 ? inner : outer;
  return [x + l * Math.cos(a), y + l * Math.sin(a)];
}), r);
const ball = (x, y, rx, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`;
// A cord along a curve, w(t) wide at t from 0 to 1, with round ends.
function cord([x0, y0, x1, y1, x2, y2, x3, y3], w) {
  const left = [], right = [], N = 18;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, at = (a, b, c, e) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * e;
    const slope = (a, b, c, e) => u * u * (b - a) + 2 * u * t * (c - b) + t * t * (e - c);
    const x = at(x0, x1, x2, x3), y = at(y0, y1, y2, y3), sx = slope(x0, x1, x2, x3), sy = slope(y0, y1, y2, y3), l = Math.hypot(sx, sy) || 1, h = w(t) / 2;
    left.push([x - (sy / l) * h, y + (sx / l) * h]);
    right.unshift([x + (sy / l) * h, y - (sx / l) * h]);
  }
  const join = list => list.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');
  const a = f(w(1) / 2), b = f(w(0) / 2);
  return `M${join(left)}A${a} ${a} 0 0 0 ${f(right[0][0])} ${f(right[0][1])}L${join(right)}A${b} ${b} 0 0 0 ${f(left[0][0])} ${f(left[0][1])}Z`;
}

/* ---- Material ---- */
const scaleOf = ctx => { const m = ctx.getTransform(); return Math.hypot(m.a, m.b); };
const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

// Soft light or shade creeping in from the edge of a shape; dx, dy push it.
function creep(ctx, path, colour, blur, dx, dy) {
  const k = scaleOf(ctx), frame = new Path2D('M-160 -160H160V160H-160Z');
  frame.addPath(path);
  ctx.save();
  ctx.clip(path);
  ctx.shadowColor = colour;
  ctx.shadowBlur = blur * k;
  ctx.fillStyle = '#000';
  // The frame itself is pushed out of sight, so that only its shadow lands.
  const m = ctx.getTransform();
  ctx.shadowOffsetX = dx * k - 400 * m.a;
  ctx.shadowOffsetY = dy * k - 400 * m.b;
  ctx.translate(400, 0);
  ctx.fill(frame, 'evenodd');
  ctx.restore();
}

function lift(ctx, path, colour, width) {
  const k = scaleOf(ctx);
  ctx.save();
  ctx.shadowColor = 'rgba(6, 0, 24, 0.6)';
  ctx.shadowBlur = 5 * k;
  ctx.shadowOffsetY = 2.4 * k;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke(path);
  ctx.restore();
}

// One plump volume. at: [x, y, r] is roughly where it sits and how big it is.
function puff(ctx, d, tone, at = [0, 0, 46], details = null, { edge = 5.4, depth = 1, raised = true } = {}) {
  const path = new Path2D(d), [x, y, r] = at, s = (r / 46) * depth;
  if (raised) lift(ctx, path, tone.line, edge);
  else { ctx.strokeStyle = tone.line; ctx.lineWidth = edge; ctx.stroke(path); }
  const fill = ctx.createRadialGradient(x - r * 0.36, y - r * 0.46, r * 0.05, x - r * 0.1, y - r * 0.12, r * 1.25);
  fill.addColorStop(0, tone.light);
  fill.addColorStop(0.42, tone.base);
  fill.addColorStop(1, tone.dark);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (details) within(ctx, path, details);
  creep(ctx, path, alpha(tone.shade, 0.85), 15 * s, -6 * s, -7.5 * s);
  creep(ctx, path, alpha(tone.rim, 0.9), 2.4 * Math.sqrt(s), -1.7 * Math.sqrt(s), -2 * Math.sqrt(s));
  creep(ctx, path, 'rgba(255, 255, 255, 0.75)', 4.5 * s, 1.8 * s, 2.6 * s);
}

// The wet-looking spot of light at the upper left, and its little echo.
function gloss(ctx, x, y, rx, ry, turn = -0.6, a = 0.9) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = down(ctx, -ry, ry, `rgba(255, 255, 255, ${a})`, `rgba(255, 255, 255, ${a * 0.35})`);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function mist(ctx, x, y, rx, ry, colour, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  dot(ctx, 0, 0, rx, glow(ctx, 0, 0, rx, alpha(colour, a), alpha(colour, a * 0.75), alpha(colour, 0)));
  ctx.restore();
}
function twinkle(ctx, x, y, r, colour = '#ffffff') {
  ctx.save();
  ctx.translate(x, y);
  star(ctx, 4, r, r * 0.26);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

/* ---- Faces ---- */
// A shiny button eye. lit is the colour glowing in its lower half.
function button(ctx, x, y, r, ink, lit, look = 0) {
  const shape = new Path2D(ball(x, y, r * 0.86, r));
  ctx.fillStyle = ink;
  ctx.fill(shape);
  within(ctx, shape, () => {
    mist(ctx, x + look * r * 0.2, y + r * 0.72, r * 0.95, r * 0.8, lit, 1);
  });
  dot(ctx, x - r * 0.24 + look * r * 0.35, y - r * 0.38, r * 0.4, '#ffffff');
  dot(ctx, x + r * 0.34, y + r * 0.34, r * 0.17, 'rgba(255, 255, 255, 0.95)');
}
const cheeks = (ctx, x, y, gap, r, colour, a = 0.75) => [-1, 1].forEach(s => mist(ctx, x + s * gap, y, r, r * 0.72, colour, a));
const smile = (ctx, x, y, w, h, ink, width = 2.8) => line(ctx, `M${x - w} ${y}Q${x} ${y + h * 2} ${x + w} ${y}`, ink, width);
// An open, laughing mouth with a tongue.
function laugh(ctx, x, y, w, h, ink) {
  const shape = new Path2D(`M${x - w} ${y}Q${x} ${y + h * 0.28} ${x + w} ${y}C${x + w} ${y + h * 0.8} ${x + w * 0.55} ${y + h} ${x} ${y + h}S${x - w} ${y + h * 0.8} ${x - w} ${y}Z`);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke(shape);
  ctx.fillStyle = '#7c1030';
  ctx.fill(shape);
  within(ctx, shape, () => oval(ctx, x, y + h * 1.02, w * 0.72, h * 0.5, 0, '#ff7f8e'));
}
const brow = (ctx, d, ink, width = 2.8) => line(ctx, d, ink, width);

/* ---- Kinds ---- */
const MOON_FACE = blob([[-8, -18], [13, -12], [26, 6], [28, 25], [16, 41], [-7, 46.4], [-30, 41], [-43, 25], [-42, 6], [-29, -12]]);
const kinds = {
  // Round-cheeked and fast asleep, in a floppy nightcap with a star on its tip.
  moon(ctx) {
    const t = TONES.moon;
    puff(ctx, MOON_FACE, t, [-7, 15, 38], () => {
      for (const [x, y, rx, ry] of [[-31, 37, 5, 3.6], [15, 37.6, 5.4, 3.8]]) {
        oval(ctx, x, y, rx, ry, 0, 'rgba(226, 138, 0, 0.36)');
        oval(ctx, x + 0.8, y + 1.2, rx * 0.8, ry * 0.75, 0, 'rgba(255, 240, 140, 0.55)');
      }
      line(ctx, 'M-44 7Q-9 -15 30 0', 'rgba(214, 128, 0, 0.4)', 11); // the cap's shade
    });
    cheeks(ctx, -7, 26, 24, 10.5, t.blush, 0.95);
    line(ctx, 'M-31 14Q-23 23.4 -15 14', t.ink, 4);
    line(ctx, 'M1 14Q9 23.4 17 14', t.ink, 4);
    smile(ctx, -7, 27.6, 7, 4, t.ink, 3.4);
    const cap = 'M-36 0C-33 -19 -21 -32 -9 -41C4 -50 22 -50 33 -39C44 -28 46 -13 45.6 0C45.4 5 36.6 5 36.2 0C35.6 -9 32 -17 27 -17C22.6 -16.6 22.6 -10 22 -4Q-7 -17 -36 0Z';
    puff(ctx, cap, TONES.cap, [2, -24, 34], () => {
      ctx.fillStyle = '#ffc93a'; // stripes fanning out from the fold
      ctx.fill(new Path2D('M26 -16L-46 -8L-40 -25ZM26 -16L-24 -46L-4 -58ZM26 -16L18 -60L40 -56ZM28 -17L58 -34L58 -18Z'));
    });
    puff(ctx, cord([-36.4, 3, -22, -10, 4, -16, 22.6, -3.4], () => 11.4), { ...TONES.cap, base: '#fffbe8' }, [-7, -8, 26]);
    puff(ctx, starShape(5, 13.4, 7, 3.8, 37.4, 11.6, 0.2), { ...t, light: '#fffef0', base: '#ffe45a' }, [37, 11, 13], null, { edge: 4.6 });
  },

  // Chest out, eyelids low: this one knows it is the prettiest.
  crystal(ctx) {
    const t = TONES.crystal;
    const shard = [[0, -40], [12.4, -20], [11, 22], [-11, 22], [-12.4, -20]];
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 30, s < 0 ? 22.6 : 27);
      ctx.rotate(s * 0.17);
      ctx.scale(s < 0 ? 1 : 0.86, s < 0 ? 1 : 0.86);
      puff(ctx, soft(shard, 2.4), t, [0, 0, 29], () => {
        ctx.fillStyle = 'rgba(232, 253, 255, 0.72)';
        ctx.fill(new Path2D('M0 -41L13.6 -20L4 -13H-4L-13.6 -20Z'));
        ctx.fillStyle = s < 0 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(16, 70, 214, 0.35)';
        ctx.fill(new Path2D(s < 0 ? 'M-15 -20L-4 -13V23H-15Z' : 'M15 -20L4 -13V23H15Z'));
      });
      ctx.restore();
    }
    puff(ctx, soft([[0, -50], [27, -22], [25, 31], [13, 47], [-13, 47], [-25, 31], [-27, -22]], 6), t, [0, 0, 46], () => {
      const facet = (d, colour) => { ctx.fillStyle = colour; ctx.fill(new Path2D(d)); };
      facet('M0 -52L31 -21L14 -14H-14L-31 -21Z', 'rgba(226, 252, 255, 0.72)');
      facet('M0 -52L-14 -14L-31 -21Z', 'rgba(255, 255, 255, 0.6)');
      facet('M0 -52L14 -14L31 -21Z', 'rgba(60, 160, 255, 0.35)');
      facet('M-31 -21L-14 -14V34L-28 31Z', 'rgba(255, 255, 255, 0.28)');
      facet('M31 -21L14 -14V34L28 31Z', 'rgba(16, 70, 214, 0.32)');
      facet('M-28 30L-14 34H14L28 30L13 48H-13Z', 'rgba(16, 60, 200, 0.4)');
    });
    cheeks(ctx, 0, 16, 18, 7.5, t.blush, 0.85);
    for (const s of [-1, 1]) {
      button(ctx, s * 11.5, 5, 8.6, t.ink, '#3f8cff');
      // A proud, heavy lid.
      within(ctx, new Path2D(ball(s * 11.5, 5, 7.9, 9.1)), () => {
        ctx.fillStyle = '#86dcff';
        ctx.fill(new Path2D(`M${s * 11.5 - 9} -5H${s * 11.5 + 9}V0Q${s * 11.5} -2.4 ${s * 11.5 - 9} 0Z`));
      });
      line(ctx, `M${s * 11.5 - 8.4} 0Q${s * 11.5} -2.6 ${s * 11.5 + 8.4} 0`, t.ink, 2.8);
    }
    line(ctx, 'M-6 19Q2 24 8 16.6', t.ink, 3);
    gloss(ctx, -11, -28, 3.4, 9, 0.66, 0.95);
    twinkle(ctx, 25, -36, 8);
  },

  // So fizzy it has popped its own cork.
  potion(ctx) {
    const t = TONES.potion;
    const flask = 'M-12 -28C-12 -17 -17 -11 -26 -1C-35 9 -40 21 -37.6 31C-35 41 -24 42 0 42S35 41 37.6 31C40 21 35 9 26 -1C17 -11 12 -17 12 -28Z';
    puff(ctx, flask, TONES.glass, [0, 11, 40], () => {
      const fill = new Path2D('M-60 -3Q-34 -12 -10 -5T30 -6T60 -4V40H-60Z');
      ctx.save();
      ctx.clip(new Path2D('M-8 -28C-8 -15 -14 -8 -23 2C-31 11 -36 22 -33.8 30C-31.6 38 -23 38 0 38S31.6 38 33.8 30C36 22 31 11 23 2C14 -8 8 -15 8 -28Z'));
      ctx.fillStyle = glow(ctx, -8, 6, 52, '#7dffae', '#36dc86', '#0c9c5c');
      ctx.fill(fill);
      line(ctx, 'M-60 -3Q-34 -12 -10 -5T30 -6T60 -4', '#dcffe2', 3);
      for (const [x, y, r] of [[-27, 29, 3], [28, 26, 3.4], [23, 33, 2.2], [-21, 34, 2], [3, 0, 2.6], [-6, -2, 1.7]]) dot(ctx, x, y, r, 'rgba(226, 255, 232, 0.8)');
      ctx.restore();
    });
    cheeks(ctx, 0, 21.4, 24, 7.6, t.blush, 0.9);
    button(ctx, -13.6, 11, 9.2, t.ink, '#1fae78');
    button(ctx, 13.6, 11, 9.2, t.ink, '#1fae78');
    laugh(ctx, 0, 18.4, 9, 13.4, t.ink);
    puff(ctx, 'M-14 -32H14C19 -32 19 -23 14 -23H-14C-19 -23 -19 -32 -14 -32Z', TONES.glass, [0, -28, 17], null, { edge: 4.8 });
    ctx.save();
    ctx.translate(3, -40.5);
    ctx.rotate(0.3);
    puff(ctx, soft([[-9, -7], [9, -7], [7.4, 7], [-7.4, 7]], 3.4), TONES.wood, [0, 0, 12], null, { edge: 4.4 });
    ctx.restore();
    for (const [x, y, r] of [[27, -29, 6], [-26, -22, 4.6], [34, -14, 3.4]]) {
      puff(ctx, ball(x, y, r), { ...t, base: '#7df5ae' }, [x, y, r], null, { edge: 3.6 });
      dot(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, '#ffffff');
    }
    gloss(ctx, -24.6, 5, 3, 8, 0.7, 0.85);
  },

  // Hiding under its hat, hands clasped, looking away.
  mushroom(ctx) {
    const t = TONES.stem;
    puff(ctx, even([[0, -4], [23, -2], [27, 14], [32, 33], [22, 45.6], [0, 47.6]]), t, [0, 24, 33], () => {
      ctx.fillStyle = down(ctx, -2, 14, 'rgba(190, 60, 70, 0.75)', 'rgba(220, 110, 100, 0)');
      ctx.fillRect(-40, -4, 80, 24);
    });
    cheeks(ctx, 1, 29, 19.5, 8.6, t.blush, 0.95);
    button(ctx, -10, 18.6, 9.2, t.ink, '#a8505a', 1);
    button(ctx, 13, 18.6, 9.2, t.ink, '#a8505a', 1);
    line(ctx, 'M-4 32.6Q-1.2 30 1.6 32.4T7.2 32.2', t.ink, 3);
    const cap = 'M-48 0C-50 -31 -28 -48 0 -48S50 -31 48 0C47 11 36 12 26 8C17 4.6 9 5.6 0 5.6S-17 4.6 -26 8C-36 12 -47 11 -48 0Z';
    puff(ctx, cap, TONES.mushroom, [0, -14, 46], () => {
      for (const [x, y, rx, ry, turn] of [[-17, -25, 11, 9, -0.35], [15, -34, 7.4, 5.4, 0.3], [27, -9, 9.4, 9, 0.4], [-39, -5, 6, 7.6, 0.2], [1, -9, 7, 5.6, 0]]) {
        oval(ctx, x + 0.8, y + 1.8, rx + 0.6, ry + 0.6, turn, 'rgba(130, 0, 40, 0.5)');
        ctx.save();
        ctx.translate(x, y); ctx.rotate(turn); ctx.scale(1, ry / rx);
        dot(ctx, 0, 0, rx, glow(ctx, -rx * 0.3, -rx * 0.4, rx * 1.5, '#ffffff', '#fff3e2', '#ffc9b4'));
        ctx.restore();
      }
    });
    gloss(ctx, -31, -27, 3.4, 8, 0.75, 0.9);
  },

  // A wink, a grin, and its hair on fire.
  candle(ctx) {
    const t = TONES.candle;
    dot(ctx, 1, -28, 23, glow(ctx, 1, -28, 23, 'rgba(255, 170, 60, 0.6)', 'rgba(255, 120, 30, 0)'));
    // The holder's ring, and its dish.
    lift(ctx, new Path2D(ball(40.6, 29, 6.6)), TONES.copper.line, 9.4);
    ctx.strokeStyle = TONES.copper.base; ctx.lineWidth = 5; ctx.stroke(new Path2D(ball(40.6, 29, 6.6)));
    line(ctx, 'M35.4 25.6A6.6 6.6 0 0 1 42 22.6', TONES.copper.rim, 2);
    puff(ctx, 'M-39 34C-39 31 39 31 39 34C38 43 26 47.6 0 47.6S-38 43 -39 34Z', TONES.copper, [0, 38, 36]);
    puff(ctx, 'M-28 -4C-28 -11 28 -11 28 -4V33C30 37 35 36 35 39C35 43.6 -35 43.6 -35 39C-35 36 -30 37 -28 33Z', t, [0, 14, 38]);
    line(ctx, 'M0 -9V-17', '#4a1604', 3.4);
    // Melted wax over the shoulders.
    puff(ctx, 'M-31 -5C-32 -15.4 -15 -15 0 -15S32 -15.4 31 -5C31 -1 32 7 28 9C22.6 11 22 2 18 1C13 0 13 3.6 8 3.6C3 3.6 3 -1.4 -3 -1.4C-9 -1.4 -9 2 -13.6 2.6C-18 3 -18.6 13 -24.8 13C-32 13 -31 2 -31 -5Z', TONES.wax, [0, -6, 24], null, { edge: 4.6 });
    puff(ctx, 'M0 -14C-15 -14 -18 -27 -9 -34C-3 -39 -1 -42 1 -49C9 -44 18 -35 17 -25C16 -17 9 -14 0 -14Z', { light: '#ffd070', base: '#ff9a26', dark: '#f8640c', line: t.line, shade: '#f04c00', rim: '#ffd87a' }, [1, -27, 20], () => {
      ctx.fillStyle = down(ctx, -34, -13, '#ffdc50', '#fff6b8');
      ctx.fill(new Path2D('M0 -12C-9 -12 -10 -20 -5 -24C-1 -27 1 -30 2 -34C6 -30 10 -26 9.6 -20C9 -14 6 -12 0 -12Z'));
    }, { edge: 4.8 });
    cheeks(ctx, 0, 25, 20, 7.6, '#ff3a30', 0.9);
    button(ctx, -11.4, 16, 9, t.ink, '#c8481c');
    line(ctx, 'M4.6 18Q12 9 19.4 17', t.ink, 4);
    laugh(ctx, 0.5, 24, 8.4, 11, t.ink);
  },

  // One enormous eye, wide open: what is THAT?
  eye(ctx) {
    const t = TONES.eye;
    for (const c of [[-19, -24, -23, -31, -28, -36, -33, -37], [0, -28, 0, -36, 0, -40, 3, -43], [19, -24, 24, -31, 30, -35, 35, -35]]) puff(ctx, cord(c, u => 11.5 - u * 4.5), t, [c[0], c[1] - 6, 14], null, { edge: 4.8 });
    puff(ctx, 'M-45 -9C-35 -10 -27 -33 0 -33S35 -10 45 -9C49.4 -8.6 48 0 45 7C38 28 24 47 0 47S-38 28 -45 7C-48 0 -49.4 -8.6 -45 -9Z', t, [0, 6, 46]);
    const white = new Path2D(ball(0, 1, 27, 26));
    ctx.fillStyle = 'rgba(66, 14, 150, 0.5)';
    ctx.fill(new Path2D(ball(0, 2.6, 29.6, 28.4)));
    ctx.fillStyle = glow(ctx, -5, -4, 38, '#ffffff', '#ffffff', '#cdb4f6');
    ctx.fill(white);
    within(ctx, white, () => {
      dot(ctx, 3, -1.6, 19.4, '#4a12a4');
      dot(ctx, 3, -1.6, 17.4, glow(ctx, 5, 8, 24, '#ffb4ff', '#b85cff', '#6a1cd0'));
      dot(ctx, 3, -1.6, 10.4, '#1d0444');
      mist(ctx, 0, -25, 34, 13, '#4a129c', 0.45);
    });
    ctx.strokeStyle = t.line; ctx.lineWidth = 2.8; ctx.stroke(white);
    dot(ctx, -4.4, -9.4, 6.4, '#ffffff');
    dot(ctx, 11, 7, 3, 'rgba(255, 255, 255, 0.95)');
    cheeks(ctx, 0, 21, 31, 7.6, t.blush, 0.9);
    oval(ctx, 0, 37, 6, 5.2, 0, t.ink);
    oval(ctx, 0, 39.4, 3.8, 2.4, 0, '#ff6f9e');
    gloss(ctx, -29, -15.4, 2.6, 6.6, 0.92, 0.85);
  },
};

/* ---- The friends to guide home ---- */
const HALO = '#fff2dc';
const halo = (ctx, ...shapes) => { const all = new Path2D(); shapes.forEach(d => all.addPath(new Path2D(d))); lift(ctx, all, HALO, 9.6); };
const THIN = { edge: 3.2, raised: false };

function wideEye(ctx, x, y, r, [glowing, iris, deep], pupil, ink) {
  dot(ctx, x, y, r, ink);
  dot(ctx, x, y, r - 1.7, glow(ctx, x, y + r * 0.6, r * 1.5, glowing, iris, deep));
  oval(ctx, x, y - 0.4, pupil, r * 0.72, 0, '#140a1c');
  dot(ctx, x - r * 0.3, y - r * 0.38, r * 0.33, '#ffffff');
  dot(ctx, x + r * 0.34, y + r * 0.38, r * 0.15, 'rgba(255, 255, 255, 0.95)');
}

const familiars = {
  // A smoke-grey kitten sitting up, bell on its collar.
  cat(ctx) {
    ctx.save();
    ctx.scale(0.96, 0.96);
    const t = TONES.cat, w = TONES.cream;
    const tail = cord([18, 40, 42, 46, 50, 24, 38, 14], u => 11 - u * 1.5);
    const body = even([[0, 12], [16, 16], [23, 34], [18, 45], [0, 46]]);
    const head = blob([[0, -31], [12, -31], [23, -37], [34, -46], [39, -38], [40, -20], [42, -4], [35, 11], [18, 20], [0, 22], [-18, 20], [-35, 11], [-42, -4], [-40, -20], [-39, -38], [-34, -46], [-23, -37], [-12, -31]]);
    halo(ctx, tail, body, head);
    puff(ctx, tail, t, [38, 28, 20], () => mist(ctx, 38, 12, 9, 9, '#fff4e4', 1), THIN);
    puff(ctx, body, t, [0, 32, 24], () => oval(ctx, 0, 34, 11, 14, 0, '#fff4e4'), THIN);
    for (const s of [-1, 1]) puff(ctx, ball(s * 8.6, 42.4, 7.4, 4.8), w, [s * 8.6, 42, 8], null, THIN);
    puff(ctx, head, t, [0, -8, 42], () => {
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#ff9fba';
        ctx.fill(new Path2D(`M${s * 33.4} -39C${s * 36} -32 ${s * 36} -26 ${s * 34} -21L${s * 20} -29C${s * 26} -31 ${s * 30} -35 ${s * 33.4} -39Z`));
      }
      ctx.fillStyle = '#fff4e4'; // a white blaze and muzzle
      ctx.fill(new Path2D('M0 -24C3 -16 3 -6 8 0C20 2 22 14 14 24H-14C-22 14 -20 2 -8 0C-3 -6 -3 -16 0 -24Z'));
    }, THIN);
    cheeks(ctx, 0, 9, 28, 7.6, t.blush, 0.8);
    for (const s of [-1, 1]) wideEye(ctx, s * 17.4, -5, 12.4, ['#eaff9a', '#a8dc3c', '#4f9a24'], 6, t.ink);
    ctx.fillStyle = '#ff7f9c';
    ctx.fill(new Path2D('M-4 5.4Q0 3.8 4 5.4Q3 9.6 0 9.8Q-3 9.6 -4 5.4Z'));
    line(ctx, 'M0 10V11.6M0 11.6Q-3.6 16 -7.6 12.4M0 11.6Q3.6 16 7.6 12.4', t.ink, 2.2);
    line(ctx, 'M-16 22Q0 28 16 22', '#e0447c', 5);
    puff(ctx, ball(0, 27, 5.6), TONES.goldwax, [0, 27, 6], null, { edge: 3, raised: false });
    line(ctx, 'M0 28V30.4', '#4a2202', 1.8);
    ctx.restore();
  },

  // A downy owlet with its wings half up, asking to be carried.
  owl(ctx) {
    ctx.save();
    ctx.scale(0.96, 0.96);
    const t = TONES.owl, w = TONES.cream;
    const body = even([[0, -36], [14, -37], [31, -46], [36, -28], [37, -6], [37, 16], [29, 35], [14, 42.6], [0, 43.6]]);
    const wing = s => blob([[s * 32, -4], [s * 43, -10], [s * 47, -4], [s * 46, 12], [s * 38, 27], [s * 29, 30], [s * 27, 12]]);
    const foot = s => blob([[s * 5, 41], [s * 11, 38], [s * 18, 41], [s * 18, 46], [s * 11, 47], [s * 5, 46]]);
    halo(ctx, body, wing(-1), wing(1), foot(-1), foot(1));
    for (const s of [-1, 1]) puff(ctx, foot(s), TONES.beak, [s * 11, 43, 8], null, THIN);
    puff(ctx, body, t, [0, 0, 44], () => {
      ctx.fillStyle = '#ffe9cc';
      ctx.fill(new Path2D(ball(0, 34, 25, 22)));
      line(ctx, 'M-15 25Q-10 31 -5 25Q0 31 5 25Q10 31 15 25M-10 33.4Q-5 39 0 33.4Q5 39 10 33.4', '#c0906c', 2.6);
      // A pale heart-shaped face.
      const heart = new Path2D('M0 -22C6 -34 34 -32 34 -9C34 8 16 13 0 20C-16 13 -34 8 -34 -9C-34 -32 -6 -34 0 -22Z');
      ctx.fillStyle = 'rgba(70, 34, 20, 0.35)'; ctx.save(); ctx.translate(0, 2); ctx.fill(heart); ctx.restore();
      ctx.fillStyle = down(ctx, -30, 18, '#fffaf0', '#ffe6c8');
      ctx.fill(heart);
    }, THIN);
    for (const s of [-1, 1]) puff(ctx, wing(s), { ...t, base: '#8f6049', dark: '#643b2e' }, [s * 37, 8, 24], () => {
      line(ctx, `M${s * 46} 12Q${s * 40} 16 ${s * 33} 13M${s * 43} 20Q${s * 38} 23 ${s * 32} 20`, 'rgba(255, 224, 190, 0.6)', 2.2);
    }, THIN);
    cheeks(ctx, 0, 6, 25, 7, w.blush, 0.85);
    for (const s of [-1, 1]) wideEye(ctx, s * 15.4, -8, 13.6, ['#ffe89a', '#d8902c', '#7c3c10'], 8, t.ink);
    puff(ctx, blob([[0, 1], [5.6, 4], [3.6, 10], [0, 13.4], [-3.6, 10], [-5.6, 4]]), TONES.beak, [0, 6, 8], null, { edge: 3, raised: false });
    line(ctx, 'M-22 -26Q-16 -29 -11 -26M22 -26Q16 -29 11 -26', '#8f6049', 3);
    ctx.restore();
  },
};

/* ---- Specials ---- */
// A little star at full tilt; its tails stream along the line it will clear.
function comet(ctx, angle) {
  const g = TONES.gold;
  dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 244, 206, 0.7)', 'rgba(255, 236, 190, 0.25)', 'rgba(255, 230, 180, 0)'));
  ctx.save();
  ctx.rotate(angle);
  for (const s of [-1, 1]) {
    const m = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${s * x} ${y}`);
    puff(ctx, m('M6 -13C12 -14 16 -17 17 -23C17.6 -29 22 -31 26.6 -27.6C35 -21 42 -12 47.6 -3C49 -1 49 1 47.6 3C42 12 35 21 26.6 27.6C22 31 17.6 29 17 23C16 17 12 14 6 13Z'), { ...g, base: '#ffd36c', dark: '#e59c34' }, [s * 26, 0, 30], () => {
      line(ctx, m('M24 -20Q35 -11 41 0') + m('M41 0Q35 11 24 20'), 'rgba(255, 255, 255, 0.85)', 4);
    }, { edge: 5 });
  }
  ctx.restore();
  const t = TONES.pearl;
  puff(ctx, starShape(5, 32, 19.5, 11, 0, 1.6), t, [0, 0, 30], null, { edge: 5.6 });
  cheeks(ctx, 0, 9, 14, 6, t.blush, 0.95);
  button(ctx, -8, 1.6, 6.8, t.ink, '#c08030');
  button(ctx, 8, 1.6, 6.8, t.ink, '#c08030');
  laugh(ctx, 0, 7.4, 5, 7, t.ink);
}

// A plump young raven, flapping hard, hugging a star that is a bit too big for it.
const RAVEN = { light: '#8f86e0', base: '#4a3fa0', dark: '#2a2070', line: '#140b40', shade: '#170e50', rim: '#b4a6ff', ink: '#140b40', blush: '#ff7fb0' };
function raven(ctx, lift = 1) {
  const wing = { ...RAVEN, light: '#c3a6ff', base: '#7c5ae0', dark: '#4b30a8' };
  const tail = blob([[-22, 14], [-42, 16], [-47, 23], [-40, 28], [-43, 36], [-34, 39], [-16, 34]]);
  const body = blob([[8, -30], [28, -30], [41, -16], [42, 6], [34, 28], [12, 40], [-12, 38], [-27, 24], [-24, 4], [-8, -14]]);
  const crest = blob([[8, -26], [2, -38], [-6, -43], [8, -43], [13, -38], [14, -46], [23, -38], [26, -27]]);
  const beak = blob([[34, -6], [42, -8], [49, -3], [48, 3], [41, 7], [34, 4]]);
  const near = beaten(blob([[4, 12], [-6, -8], [-18, -26], [-32, -42], [-39, -38], [-38, -27], [-46, -22], [-44, -12], [-46, -3], [-38, 7], [-20, 18]]), 10, lift);
  halo(ctx, tail, crest, body, beak, near);
  puff(ctx, tail, RAVEN, [-32, 27, 18], null, THIN);
  puff(ctx, crest, RAVEN, [10, -36, 14], null, THIN);
  puff(ctx, body, RAVEN, [8, 4, 40], () => mist(ctx, 20, 26, 22, 16, '#a89cf0', 0.9), THIN);
  puff(ctx, near, wing, [-20, -12, 28], () => {
    for (const [x, y, u, v] of [[-34, -26, -14, -8], [-40, -8, -16, 4]]) line(ctx, beaten(`M${x} ${y}L${u} ${v}`, 10, lift), 'rgba(40, 16, 110, 0.5)', 3);
  }, THIN);
  mist(ctx, 6, 6, 7, 5, RAVEN.blush, 0.95);
  wideEye(ctx, 12, -8, 10.4, ['#ffe89a', '#f0a52c', '#a4540c'], 5.4, RAVEN.ink);
  puff(ctx, beak, TONES.beak, [42, 0, 9], null, THIN);
  wideEye(ctx, 31, -12, 8.6, ['#ffe89a', '#f0a52c', '#a4540c'], 4.6, RAVEN.ink);
  puff(ctx, starShape(5, 17, 9.6, 6, 18, 26), TONES.goldwax, [18, 26, 16], null, { edge: 4, raised: false });
}

const specials = {
  raven,
  cometRow: ctx => comet(ctx, 0),
  cometCol: ctx => comet(ctx, Math.PI / 2),

  // A pearly full moon holding its breath inside a crystal ball.
  bomb(ctx) {
    const t = TONES.pearl;
    dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 246, 214, 0.9)', 'rgba(255, 240, 200, 0.8)', 'rgba(255, 236, 190, 0)'));
    puff(ctx, ball(0, 0, 44), TONES.gold, [0, 0, 44], null, { depth: 0.6 });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, x = 40 * Math.cos(a), y = 40 * Math.sin(a);
      dot(ctx, x, y, i % 3 ? 1.7 : 3, '#a8691c');
      dot(ctx, x - 0.4, y - 0.5, i % 3 ? 1.1 : 2.2, '#ffffff');
    }
    puff(ctx, ball(0, 0, 35.4), TONES.night, [0, 0, 36], () => {
      for (const [x, y, r] of [[-27, 14, 3], [27, -16, 3.4], [18, 27, 2.6], [-20, -24, 2.4]]) twinkle(ctx, x, y, r * 1.4, '#fff3c4');
    }, { edge: 3, raised: false });
    dot(ctx, 0, 1, 34, glow(ctx, 0, 1, 34, 'rgba(255, 246, 210, 0.95)', 'rgba(255, 240, 196, 0.7)', 'rgba(255, 236, 190, 0)'));
    puff(ctx, ball(0, 1, 25.4), t, [0, 1, 26], () => {
      for (const [x, y, r] of [[-14, -14, 4], [12, -16, 5.4], [17, 14, 3], [-6, 21, 3.4]]) dot(ctx, x, y, r, 'rgba(216, 170, 100, 0.34)');
    }, { edge: 3.6, raised: false });
    cheeks(ctx, 0, 8.6, 16, 6.6, t.blush, 1);
    button(ctx, -9, 0, 6.8, t.ink, '#c08030');
    button(ctx, 9, 0, 6.8, t.ink, '#c08030');
    brow(ctx, 'M-14 -10.4L-6.6 -8.4M14 -10.4L6.6 -8.4', t.ink, 2.6);
    line(ctx, 'M-4 9.6Q1 13.6 6 8.4', t.ink, 2.8);
    line(ctx, 'M-31 -10A33 33 0 0 1 -12 -30', 'rgba(255, 255, 255, 0.9)', 4);
    dot(ctx, -4.6, -32.2, 2, 'rgba(255, 255, 255, 0.9)');
  },

  // A blossom with a petal for each friend, delighted with all of them.
  prism(ctx) {
    dot(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, 'rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.4)', 'rgba(255, 240, 255, 0)'));
    const petals = [['#ffb0b4', '#ff4560', '#d8143e'], ['#ffd0a0', '#ff8c2c', '#e4580c'], ['#fff8c0', '#ffd93c', '#f2a816'], ['#c4ffd8', '#3cdc8a', '#10a464'], ['#c4f2ff', '#40b6ff', '#1a72e8'], ['#e6ccff', '#aa60fc', '#7430da']];
    const shape = even([[0, -47], [13, -42], [16, -27], [10, -10], [0, -4]]);
    const all = new Path2D();
    petals.forEach((_, i) => all.addPath(new Path2D(shape), new DOMMatrix().rotate(i * 60)));
    lift(ctx, all, '#ffffff', 8);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.stroke(all);
    petals.forEach(([light, base, dark], i) => {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      puff(ctx, shape, { light, base, dark, line: '#ffffff', shade: dark, rim: light }, [0, -28, 20], null, { edge: 2.6, raised: false });
      ctx.restore();
    });
    const t = TONES.pearl;
    puff(ctx, ball(0, 0, 23), { ...t, line: '#8a6aa8', shade: '#c9a6e8', dark: '#f4e4ff' }, [0, 0, 23], null, { edge: 3.4 });
    cheeks(ctx, 0, 7.6, 14, 6, '#ff8fb0', 1);
    button(ctx, -8.4, -1, 7, '#3a1c58', '#a860e0');
    button(ctx, 8.4, -1, 7, '#3a1c58', '#a860e0');
    laugh(ctx, 0, 6, 5.4, 7.6, '#3a1c58');
  },
};

/* ---- Obstacles ---- */
const WAX = `M${Array.from({ length: 96 }, (_, i) => {
  const a = (i * Math.PI) / 48, r = 44.4 + 0.5 * Math.sin(a * 8 + 0.6) + 0.3 * Math.sin(a * 12), bend = v => Math.sign(v) * Math.abs(v) ** 0.48;
  return `${f(r * bend(Math.cos(a)))} ${f(r * bend(Math.sin(a)))}`;
}).join('L')}Z`;

const obstacles = {
  // Brambles wound round the edge, and one cross little bud keeping watch.
  thorns(ctx) {
    ctx.save();
    ctx.scale(0.96, 0.96);
    const t = TONES.vine;
    const spike = (x, y, turn, s = 1) => {
      ctx.save();
      ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
      puff(ctx, 'M-5.4 4C-4 -1 -2.4 -6 -0.8 -9.4Q0 -11 0.8 -9.4C2.4 -6 4 -1 5.4 4Z', TONES.thorn, [0, -2, 8], null, { edge: 4 });
      ctx.restore();
    };
    for (const [x, y, turn, s] of [[-13, -33, 3, 1.05], [13, -30, 3.4, 1], [31, -14, -1.8, 1.05], [34, 12, -1.3, 1], [-31, 13, 1.8, 1.05], [-34, -12, 1.3, 1], [-13, 32, -0.2, 1.05], [12, 35, 0.3, 1]]) spike(x, y, turn, s);
    const cords = [[-45, -26, -22, -62, 16, -12, 45, -41], [41, -45, 12, -16, 62, 16, 36, 45], [45, 30, 22, 62, -16, 14, -45, 40], [-38, 45, -14, 16, -62, -16, -34, -45]];
    cords.forEach(c => puff(ctx, cord(c, u => 9.4 - 2.6 * Math.abs(u - 0.5)), t, [(c[0] + c[6]) / 2, (c[1] + c[7]) / 2, 30], null, { depth: 0.45, edge: 4.8, raised: true }));
    // The first cord goes over the last again, so that they are truly wound.
    ctx.save();
    ctx.beginPath(); ctx.rect(-50, -50, 26, 32); ctx.clip();
    puff(ctx, cord(cords[0], u => 9.4 - 2.6 * Math.abs(u - 0.5)), t, [0, -31, 30], null, { depth: 0.45, edge: 4.8 });
    ctx.restore();
    const leaf = (x, y, turn) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
      puff(ctx, 'M0 5C-9 1 -9 -9 0 -15C9 -9 9 1 0 5Z', TONES.leaf, [0, -4, 11], () => line(ctx, 'M0 3V-9', 'rgba(14, 40, 36, 0.5)', 1.6), { edge: 4 });
      ctx.restore();
    };
    leaf(-35, -33, -1); leaf(-32, -35, 0.7); leaf(37, -33, 1.2); leaf(35, -34, -0.4); leaf(-35, 34, -2.4);
    puff(ctx, ball(35, 36, 12.4, 11.6), { ...t, light: '#dca4b0', base: '#a86278' }, [35, 36, 13], null, { edge: 4.6 });
    puff(ctx, blob([[35, 26.6], [40, 21], [42, 27], [36, 30], [28, 28], [29, 21.4]]), TONES.leaf, [35, 25, 8], null, { edge: 3, raised: false });
    for (const s of [-1, 1]) {
      button(ctx, 35 + s * 4.6, 36.6, 3.4, t.ink, '#7a3448');
      line(ctx, `M${35 + s * 8} 31.6L${35 + s * 2.4} 33.8`, t.ink, 2);
    }
    line(ctx, 'M32.4 43Q35 40.6 37.6 43', t.ink, 2);
    ctx.restore();
  },

  // A block of clear ice with a thick frosted edge. layers 1: struck and cracked.
  shell(ctx, layers) {
    const cracked = layers < 2;
    const out = cracked
      ? soft([[-46, -46], [22, -46], [28, -36], [36, -33], [46, -20], [46, 46], [-24, 46], [-31, 37], [-46, 31]], 9)
      : soft([[-46, -46], [46, -46], [46, 46], [-46, 46]], 19);
    const path = new Path2D(out);
    lift(ctx, path, '#1c4a90', 4.6);
    ctx.fillStyle = down(ctx, -46, 46, 'rgba(226, 250, 255, 0.32)', 'rgba(150, 214, 255, 0.08)', 'rgba(110, 176, 250, 0.28)');
    ctx.fill(path);
    creep(ctx, path, 'rgba(224, 250, 255, 1)', 11, 0, 0);
    creep(ctx, path, 'rgba(60, 130, 230, 0.8)', 8, -3, -4);
    creep(ctx, path, 'rgba(255, 255, 255, 1)', 3.4, -1.4, -1.6);
    creep(ctx, path, 'rgba(255, 255, 255, 1)', 5, 3, 3.6);
    within(ctx, path, () => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.fill(new Path2D('M-50 16L10 -50H26L-50 34ZM-50 42L34 -50H39L-50 48Z'));
      if (!cracked) return;
      const lines = 'M27 -36L15 -20L20 -7L3 4L8 18L-9 25L-14 36L-31 37M15 -20L-7 -27L-20 -47M3 4L-19 -2L-28 6L-47 1M8 18L27 21L47 13';
      line(ctx, lines, 'rgba(18, 66, 150, 0.8)', 5);
      line(ctx, lines, '#ffffff', 2.6);
    });
    line(ctx, 'M-37 -17V-26Q-37 -37 -26 -37H-14', 'rgba(255, 255, 255, 0.95)', 5);
    dot(ctx, -5, -37, 2.5, 'rgba(255, 255, 255, 0.95)');
    if (cracked) for (const [d, x, y] of [[[[32, -47], [44, -45], [41, -36]], 39, -43], [[[-46, 38], [-35, 42], [-43, 47]], -41, 43]]) puff(ctx, soft(d, 2.5), { light: '#ffffff', base: '#cdeeff', dark: '#7cc0f8', line: '#1c4a90', shade: '#5a9ce8', rim: '#ffffff' }, [x, y, 7], null, { edge: 3.4 });
  },

  // An old stone woken from its nap.
  tombstone(ctx) {
    const t = TONES.stone;
    puff(ctx, 'M-37 42C-38 22 -38 4 -37 -10C-35 -34 -20 -46 0 -46S35 -34 37 -10C38 4 38 22 37 42Z', t, [0, 0, 46], () => {
      line(ctx, 'M-27 40C-28 20 -28 6 -27 -8C-25 -26 -14 -35 0 -35S25 -26 27 -8C28 6 28 20 27 40', 'rgba(70, 62, 100, 0.35)', 3);
      line(ctx, 'M-25.6 41C-26.6 20 -26.6 7 -25.6 -7C-24 -24 -13 -33 0 -33', 'rgba(255, 255, 255, 0.4)', 1.8);
      line(ctx, 'M37 -20L29 -16L31 -8L24 -4', 'rgba(50, 42, 80, 0.75)', 2.8);
      ctx.fillStyle = 'rgba(74, 66, 106, 0.85)';
      ctx.fill(new Path2D('M2 -29A8 8 0 1 0 8 -17A7.4 7.4 0 0 1 2 -29Z'));
    });
    cheeks(ctx, 0, 14, 21, 7, t.blush, 0.8);
    for (const s of [-1, 1]) {
      const x = s * 12.4;
      button(ctx, x, 4, 8.4, t.ink, '#7a70a4');
      within(ctx, new Path2D(ball(x, 4, 7.8, 9)), () => {
        ctx.fillStyle = '#c2bdd4';
        ctx.fill(new Path2D(`M${x - 9.4} -6H${x + 9.4}V${s < 0 ? 2 : -1}L${x - 9.4} ${s < 0 ? -1 : 2}Z`));
      });
      line(ctx, `M${x - 8.6} ${s < 0 ? -0.8 : 2.2}L${x + 8.6} ${s < 0 ? 2.2 : -0.8}`, t.ink, 3.2);
    }
    line(ctx, 'M-7 19.6Q0 14.6 7 19.6', t.ink, 3.2);
    const moss = 'M-38 -14C-39 -34 -22 -49 -2 -48C6 -48 12 -47 16 -44C18 -39 12 -36 8 -39C4 -41 3 -34 -2 -35C-7 -36 -8 -40 -12 -37C-16 -34 -13 -27 -18 -26C-23 -25 -24 -30 -27 -25C-29 -20 -28 -11 -33 -9C-36 -8 -38 -10 -38 -14Z';
    puff(ctx, moss, TONES.leaf, [-16, -34, 22], null, { edge: 4 });
    puff(ctx, 'M-47 46C-49 36 -41 30 -35 35C-32 25 -21 27 -20 35C-15 29 -7 31 -6 37C-1 31 8 31 10 37C13 28 24 28 26 35C31 28 43 30 42 37C48 37 49 43 47 46Z', TONES.leaf, [0, 38, 36], null, { edge: 4.6 });
    for (const [x, y] of [[-28, 39], [33, 40]]) {
      for (let i = 0; i < 5; i++) dot(ctx, x + 3.6 * Math.cos(i * 1.257 - 1.57), y + 3.6 * Math.sin(i * 1.257 - 1.57), 2.8, '#fff4fa');
      dot(ctx, x, y, 2.2, '#ffc84a');
    }
  },

  // A deadly nightshade berry, up to no good, feeling its way outward.
  nightshade(ctx) {
    const t = TONES.berry, g = TONES.leaf;
    const bed = new Path2D(soft([[-48, -48], [48, -48], [48, 48], [-48, 48]], 18));
    ctx.fillStyle = glow(ctx, 0, 0, 62, '#1d3a38', '#12282c', '#0b181f');
    ctx.fill(bed);
    for (let i = 0; i < 4; i++) { // tendrils curling into every corner
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      puff(ctx, cord([18, -22, 26, -48, 48, -46, 44, -34], u => 6.4 - u * 2), g, [34, -36, 20], null, { edge: 4, depth: 0.6 });
      puff(ctx, cord([44, -34, 42, -28, 34, -30, 36, -36], u => 4.4 - u * 1.4), g, [40, -34, 9], null, { edge: 3, depth: 0.6, raised: false });
      ctx.restore();
    }
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(((i + 0.5) * Math.PI * 2) / 5 + Math.PI);
      puff(ctx, 'M0 -12C-22 -20 -18 -36 0 -48C18 -36 22 -20 0 -12Z', { ...g, base: '#5f9a66' }, [0, -30, 24], () => line(ctx, 'M0 -14V-41M0 -22L-9 -30M0 -22L9 -30M0 -30L-7 -37M0 -30L7 -37', 'rgba(14, 44, 38, 0.45)', 1.8), { edge: 4.6 });
      ctx.restore();
    }
    for (const [x, y, r] of [[-38, -8, 7], [37, 14, 6.4]]) {
      puff(ctx, ball(x, y, r), t, [x, y, r + 1], null, { edge: 3.6 });
      dot(ctx, x - r * 0.35, y - r * 0.4, r * 0.28, '#ffffff');
    }
    puff(ctx, ball(0, 3, 28.6, 27.4), t, [0, 3, 30]);
    // The green cap it hung from.
    puff(ctx, blob([[0, -33], [4, -27], [16, -25], [22, -15], [11, -17], [5, -11], [0, -17], [-6, -11], [-11, -17], [-22, -15], [-16, -25], [-4, -27]]), { ...g, base: '#6aa868' }, [0, -21, 18], null, { edge: 3.8 });
    cheeks(ctx, 0, 14, 18, 6.6, t.blush, 0.95);
    for (const s of [-1, 1]) {
      const lid = new Path2D(`M${s * 3} 4L${s * 19.6} -3.4C${s * 21} 8 ${s * 16} 12.6 ${s * 11} 12.4C${s * 6} 12 ${s * 3} 9 ${s * 3} 4Z`);
      ctx.fillStyle = down(ctx, -3, 12, '#e8ff9c', '#fff8b4');
      ctx.fill(lid);
      within(ctx, lid, () => oval(ctx, s * 10 - 1, 5.4, 3.7, 5.4, 0, '#240a2c'));
      dot(ctx, s * 10 - 2.4, 3.6, 1.5, '#ffffff');
      line(ctx, `M${s * 2.4} 3.6L${s * 20} -4.2`, t.line, 3.2);
    }
    const grin = new Path2D('M-9 17Q0 21 10 15.4Q8 25 0 25.4T-9 17Z');
    ctx.fillStyle = '#fff6ec';
    ctx.fill(grin);
    line(ctx, 'M-4 18V24.6M0.6 18V25.4M5.4 17V24', '#5a2c5c', 1.4);
    gloss(ctx, -19, -7, 3, 5.6, 0.7, 0.85);
  },

  // Poured wax: a fat bright rim round a dark, quiet well.
  seal(ctx, layers) {
    const t = layers > 1 ? TONES.goldwax : TONES.red;
    puff(ctx, WAX, { ...t, light: t.base, dark: t.base }, [0, 0, 56], null, { depth: 0.24, edge: 4.4 }); // as bright all the way round
    const well = new Path2D(WAX.replace(/-?[\d.]+/g, v => f(v * 0.82)));
    ctx.fillStyle = layers > 1 ? '#3a1c22' : '#380d24';
    ctx.fill(well);
    creep(ctx, well, 'rgba(12, 0, 14, 0.95)', 9, 3, 4);
    ctx.strokeStyle = t.line; ctx.lineWidth = 2.4; ctx.stroke(well);
    line(ctx, 'M40.6 12Q41.6 30 37.4 37.2Q30 41.4 12 40.6', alpha(t.rim, 0.85), 2.2);
    ctx.save();
    ctx.strokeStyle = alpha(t.base, 0.22); ctx.lineWidth = 3;
    ctx.stroke(new Path2D(starShape(5, 25, 13, 6)));
    ctx.restore();
    line(ctx, 'M-40.8 -16Q-41.8 -32 -37.6 -37.4Q-32 -41.6 -15 -40.8', 'rgba(255, 255, 255, 0.92)', 2.8);
    dot(ctx, -8.6, -40.8, 1.5, 'rgba(255, 255, 255, 0.92)');
  },
};

// A pot with a big appetite: happier each time it is fed.
obstacles.pot = (ctx, layers) => {
  const fed = 4 - layers, iron = TONES.eye, brew = TONES.potion;
  for (const x of [-26, 26]) puff(ctx, ball(x, 40, 8, 7), iron, [x, 40, 9]);
  puff(ctx, blob([[0, -18], [32, -17], [46, 4], [41, 30], [20, 43], [-20, 43], [-41, 30], [-46, 4], [-32, -17]]), iron, [0, 12, 48]);
  for (const [x, y, r] of [[-27, -23, 7], [27, -23, 7], [0, -26, 9], [-14, -30, 8], [15, -32, 7], [-3, -40, 6], [-26, -38, 5]].slice(0, 1 + fed * 2)) puff(ctx, ball(x, y, r), brew, [x, y, r]);
  puff(ctx, ball(0, -17, 43, 8.5), brew, [0, -17, 40]);
  const starry = i => starShape(5, 6.6, 3.2, 1.6, [-29, -10, 10, 29][i], [28, 35, 35, 28][i]);
  for (let i = 0; i < 4; i++) {
    line(ctx, starry(i), iron.line, 3);
    ctx.fillStyle = i < fed ? '#ffe14a' : '#4a1c9c';
    ctx.fill(new Path2D(starry(i)));
  }
  cheeks(ctx, 0, 13, 23, 6, iron.blush, 0.95);
  for (const s of [-1, 1]) {
    if (fed > 2) line(ctx, `M${s * 21} 7Q${s * 14.5} -1 ${s * 8} 7`, iron.ink, 3.4);
    else { dot(ctx, s * 14, 5, 5.4, iron.ink); dot(ctx, s * 14 - 1.6, 3, 2, '#fff'); }
  }
  if (fed) dot(ctx, 0, 14, 3 + fed * 1.5, iron.ink);
  else smile(ctx, 0, 13, 4.4, 2.4, iron.ink);
};

// A dozing gatekeeper, who only wakes for the Full Moon.
obstacles.gate = ctx => {
  const stone = TONES.stone, lock = TONES.moon, inner = new Path2D('M-31 44V-10C-31 -26 -18 -34 0 -34S31 -26 31 -10V44Z');
  puff(ctx, blob([[0, -47], [26, -42], [42, -24], [45, 4], [45, 38], [38, 46], [0, 46], [-38, 46], [-45, 38], [-45, 4], [-42, -24], [-26, -42]]), stone, [0, 0, 50]);
  ctx.fillStyle = '#17103c';
  ctx.fill(inner);
  within(ctx, inner, () => {
    for (const x of [-21, -7, 7, 21]) { line(ctx, `M${x} -40V50`, '#4c2606', 8); line(ctx, `M${x} -40V50`, '#eec064', 5); line(ctx, `M${x - 1} -40V50`, '#fff0b4', 1.6); }
  });
  puff(ctx, ball(0, 6, 22), lock, [0, 6, 24]);
  cheeks(ctx, 0, 12, 13, 5, lock.blush, 0.95);
  for (const s of [-1, 1]) line(ctx, `M${s * 13} 4Q${s * 8.4} 9 ${s * 4} 4`, lock.ink, 3);
  smile(ctx, 0, 13, 3.6, 2, lock.ink);
  gloss(ctx, -10, -7, 5.4, 3);
};

// A shy ghost who only wants to be caught.
obstacles.ghost = ctx => {
  const t = TONES.ghost;
  dot(ctx, 0, 2, 49, glow(ctx, 0, 0, 49, 'rgba(200, 190, 255, 0.5)', 'rgba(170, 156, 250, 0)'));
  for (const s of [-1, 1]) puff(ctx, blob([[s * 28, 6], [s * 38, 3], [s * 45, 10], [s * 40, 18], [s * 29, 19]]), t, [s * 36, 10, 11]);
  puff(ctx, blob([[0, -45], [21, -39], [33, -20], [35, 8], [36, 34], [31, 43], [22, 35], [12, 44], [0, 36], [-12, 44], [-22, 35], [-31, 43], [-36, 34], [-35, 8], [-33, -20], [-21, -39]]), t, [0, -2, 46]);
  cheeks(ctx, 0, 11, 23, 8, t.blush, 0.95);
  for (const s of [-1, 1]) button(ctx, s * 12, -3, 8.8, t.ink, '#a894ff');
  laugh(ctx, 0, 9, 5.6, 8, t.ink);
  gloss(ctx, -18, -26, 8, 4.6);
};

// A round paper lantern, holding up a picture of its favourite thing.
obstacles.lantern = (ctx, layers, kind = 'crystal') => {
  const t = TONES[kind];
  puff(ctx, cord([-11, -38, -10, -49, 10, -49, 11, -38], () => 5.4), TONES.wood, [0, -44, 14], null, { edge: 4 });
  puff(ctx, blob([[0, -36], [26, -31], [41, -8], [41, 16], [26, 39], [0, 43], [-26, 39], [-41, 16], [-41, -8], [-26, -31]]), t, [0, 4, 46], () => {
    line(ctx, 'M-24 -36Q-48 4 -24 44M24 -36Q48 4 24 44', alpha(t.shade, 0.5), 2.6);
    mist(ctx, 0, 5, 36, 36, '#fff8dc', 0.95);
  });
  ctx.save();
  ctx.translate(0, 5);
  ctx.scale(0.6, 0.6);
  kinds[kind](ctx);
  ctx.restore();
  for (const y of [-34, 42]) puff(ctx, soft([[-19, y - 5], [19, y - 5], [19, y + 5], [-19, y + 5]], 4), TONES.gold, [0, y, 18], null, { edge: 4.4, depth: 0.7 });
};

/* ---- Powerups ---- */
const tools = {
  // A stout little blade, very brave.
  athame(ctx) {
    ctx.save();
    ctx.rotate(0.62);
    const t = TONES.steel;
    puff(ctx, 'M-6 18H6L7 36H-7Z', TONES.ribbon, [0, 27, 14], () => line(ctx, 'M-9 26L9 21M-9 33L9 28', 'rgba(255, 220, 232, 0.8)', 2.4));
    puff(ctx, ball(0, 40, 8.4), TONES.gold, [0, 40, 9]);
    dot(ctx, 0, 40, 4, glow(ctx, -1, 38.6, 5, '#ffd0e0', '#e8387c', '#a0144c'));
    puff(ctx, soft([[0, -56], [18, -31], [16, 16], [-16, 16], [-18, -31]], 8), t, [0, -16, 36], () => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill(new Path2D('M0 -60V-24L-20 -14V-60Z'));
      ctx.fillStyle = 'rgba(110, 124, 172, 0.35)';
      ctx.fill(new Path2D('M0 -60V-24L20 -14V-60Z'));
    });
    puff(ctx, blob([[0, 10], [14, 11], [24, 6], [31, 9], [28, 17], [16, 22], [0, 23], [-16, 22], [-28, 17], [-31, 9], [-24, 6], [-14, 11]]), TONES.gold, [0, 15, 26]);
    cheeks(ctx, 0, -2, 12, 5.4, t.blush, 0.95);
    for (const s of [-1, 1]) {
      button(ctx, s * 7.6, -9, 6.4, t.ink, '#6474b8');
      line(ctx, `M${s * 12.6} -18.6L${s * 4.4} -16`, t.ink, 2.8);
    }
    smile(ctx, 0, -0.4, 4.2, 2, t.ink, 2.6);
    ctx.restore();
  },

  // Bristles like a grass skirt, sweeping for the joy of it.
  broom(ctx) {
    ctx.save();
    ctx.rotate(0.6);
    const t = TONES.straw;
    puff(ctx, cord([1, -8, -3, -24, 3, -38, 0, -52], () => 8.6), TONES.wood, [0, -32, 22], null, { depth: 0.8 });
    puff(ctx, 'M-11 -6C-14 6 -27 14 -28 32C-28 38 -23 38 -21 35C-19 43 -12 44 -10 39C-7 47 2 47 4 40C7 45 15 44 16 37C19 41 27 39 27 33C27 14 14 6 11 -6Z', t, [0, 18, 32], () => {
      line(ctx, 'M-8 -2C-11 8 -21 18 -21 34M-3 0C-4 4 -5 6 -6 8M4 0C5 4 6 6 6 8M8 -2C11 8 20 18 21 34M-10 40C-10 36 -9 34 -8 32M4 41C4 37 4 35 3 33', 'rgba(150, 86, 20, 0.5)', 2.2);
    });
    cheeks(ctx, 0, 23.4, 14.6, 6, t.blush, 0.9);
    button(ctx, -8.6, 16, 7, t.ink, '#b0701c');
    button(ctx, 8.6, 16, 7, t.ink, '#b0701c');
    laugh(ctx, 0, 22.4, 5.6, 8, t.ink);
    puff(ctx, soft([[-13, -12], [13, -12], [14, 0], [-14, 0]], 4), TONES.ribbon, [0, -6, 14], null, { edge: 4.6 });
    line(ctx, 'M-9 -6.4Q0 -4.4 9 -6.4', 'rgba(255, 226, 236, 0.8)', 2);
    ctx.restore();
  },

  // A pot-bellied pot, humming as it simmers.
  cauldron(ctx) {
    const t = TONES.iron, p = TONES.potion;
    for (const [x, y, r] of [[-12, -31, 8], [7, -37, 10], [22, -28, 6]]) {
      puff(ctx, ball(x, y, r), { ...p, base: '#62ec9e' }, [x, y, r], null, { edge: 4.2 });
      dot(ctx, x - r * 0.32, y - r * 0.38, r * 0.26, '#ffffff');
    }
    for (const s of [-1, 1]) puff(ctx, blob([[s * 17, 34], [s * 28, 32], [s * 30, 44], [s * 24, 47.4], [s * 18, 45]]), t, [s * 24, 40, 10]);
    puff(ctx, even([[0, -22], [30, -19], [43, 2], [41, 24], [25, 40], [0, 43.6]]), t, [0, 10, 46]);
    puff(ctx, 'M-35 -28C-20 -33 20 -33 35 -28C43 -26 43 -14 35 -13C20 -9 -20 -9 -35 -13C-43 -14 -43 -26 -35 -28Z', { ...t, base: '#6c659e' }, [0, -20, 38], () => {
      oval(ctx, 0, -23.6, 32, 5.4, 0, '#0a5038');
      oval(ctx, 0, -22.6, 30, 4.2, 0, '#5cf09c');
    }, { depth: 0.6 });
    puff(ctx, 'M-25 -22C-25 -26 -16 -27 -9 -26C0 -28 14 -27 21 -25C28 -24 27 -20 25 -18C24 -14 25 -6 21 -5C16 -4 17 -12 14 -14C11 -16 -16 -15 -19 -16C-23 -17 -25 -19 -25 -22Z', p, [0, -20, 22], null, { edge: 3.6, raised: false });
    cheeks(ctx, 0, 19, 27, 8.6, t.blush, 0.95);
    for (const s of [-1, 1]) button(ctx, s * 15, 8, 9.4, t.ink, '#8c7cf0');
    laugh(ctx, 0, 16.6, 8.4, 11.6, t.ink);
    gloss(ctx, -31, 2, 3.4, 8.4, 0.35, 0.75);
  },

  // A sleepy little moon on a ribbon, dreaming of being full.
  moonCharm(ctx) {
    const t = TONES.moon;
    puff(ctx, cord([-24, -47, -18, -30, 18, -30, 24, -47], () => 6.4), TONES.ribbon, [0, -38, 24], null, { depth: 0.7 });
    puff(ctx, ball(0, -29, 7), TONES.gold, [0, -29, 8]);
    puff(ctx, ball(0, 10, 34), t, [0, 10, 38], () => {
      dot(ctx, -19, -6, 5.4, 'rgba(224, 138, 0, 0.3)');
      dot(ctx, 22, 26, 6.4, 'rgba(224, 138, 0, 0.3)');
      dot(ctx, 20, -10, 3.4, 'rgba(224, 138, 0, 0.3)');
    });
    cheeks(ctx, 0, 18, 18, 7, t.blush, 0.95);
    for (const s of [-1, 1]) line(ctx, `M${s * 17} 8Q${s * 11} 14 ${s * 5} 8`, t.ink, 3.4);
    smile(ctx, 0, 18, 5, 2.6, t.ink);
    gloss(ctx, -17, -11, 8, 4.4);
  },

  // Two wands who are the best of friends.
  wands(ctx) {
    for (const s of [-1, 1]) {
      const tip = s < 0 ? TONES.crystal : TONES.mushroom;
      ctx.save();
      ctx.translate(0, 6);
      ctx.rotate(s * 0.66);
      puff(ctx, 'M-4 -22H4L5 40Q0 45 -5 40Z', TONES.wood, [0, 10, 28], null, { depth: 0.8 });
      puff(ctx, soft([[-7, 20], [7, 20], [7, 29], [-7, 29]], 3), TONES.gold, [0, 24, 9], null, { edge: 4 });
      puff(ctx, starShape(5, 20, 11, 5, 0, -30, s * -0.66 - Math.PI / 2), { ...tip, blush: '#ff8a9c' }, [0, -30, 22]);
      ctx.translate(0, -30);
      ctx.rotate(s * -0.66);
      button(ctx, -4.8, -1, 3.8, tip.line, tip.rim);
      button(ctx, 4.8, -1, 3.8, tip.line, tip.rim);
      smile(ctx, 0, 4, 2.6, 1.4, tip.line, 2);
      ctx.restore();
    }
    twinkle(ctx, 0, -34, 7, '#fff4b8');
    twinkle(ctx, 0, 40, 5.6, '#fff4b8');
  },

  // A plump feather with a story to tell.
  quill(ctx) {
    const t = TONES.eye;
    ctx.save();
    ctx.rotate(0.6);
    puff(ctx, 'M-4 26H4L3.4 40L0 53L-3.4 40Z', TONES.gold, [0, 38, 12], () => line(ctx, 'M0 42V52', TONES.gold.line, 2), { edge: 4.6 });
    puff(ctx, blob([[0, -54], [16, -42], [22, -20], [18, 6], [9, 20], [0, 32], [-10, 20], [-20, 6], [-22, -18], [-14, -42]]), t, [0, -10, 40], () => {
      line(ctx, 'M0 -50Q3 -30 1 34', 'rgba(255, 240, 255, 0.7)', 3);
      line(ctx, 'M-2 -34L-13 -42M3 -34L14 -40M-1 20L-12 10M2 20L13 10', 'rgba(79, 20, 176, 0.45)', 2.6);
    });
    cheeks(ctx, 0, -1, 13, 5.6, t.blush, 0.95);
    for (const s of [-1, 1]) button(ctx, s * 8, -9, 6.6, t.ink, '#d08cff');
    laugh(ctx, 0, -2, 4.6, 6.4, t.ink);
    ctx.restore();
    twinkle(ctx, -34, 26, 8, '#fff4b8');
    twinkle(ctx, 32, 32, 6, '#fff4b8');
  },
};

export default {
  id: 'friends',
  name: 'Storybook friends',
  blurb: 'Every piece is a small, chubby character with shiny eyes, rosy cheeks and a mood of its own.',
  art: { ...kinds, ...familiars, ...specials, ...obstacles, ...tools },
};
