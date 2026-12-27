// What gets in the way: blockers, and the wax seals beneath pieces.
import { body, dot, down, fillPath, glow, line, oval, star, within } from './paint.js';

const STONE = { light: '#c9c3de', base: '#928bb0', dark: '#625b82', line: '#2a2342' };
const LEAF = { light: '#8fd06a', base: '#4c9a48', dark: '#24613a', line: '#0f2f24' };
const PETAL = { light: '#d9a8ff', base: '#9a55e6', dark: '#6427b4', line: '#2c0a5c' };
const WAX = { light: '#e8465a', base: '#bb2440', dark: '#84132f', line: '#3f0718', shade: 'rgba(50, 0, 20, 0.35)' };

export const BLOCKER_ART = {
  thorns(ctx) {
    const vines = 'M-47 -30C-16 -52 10 -8 47 -34M-47 30C-10 10 14 52 47 26M-34 -47C-52 -10 -14 14 -36 47M34 -47C16 -14 52 10 32 47';
    line(ctx, vines, '#0f2a1c', 13);
    line(ctx, vines, '#3f8a44', 8);
    line(ctx, vines, 'rgba(190, 245, 150, 0.55)', 2.4);
    for (const [x, y, turn] of [[-18, -36, -0.4], [12, -25, 0.7], [-16, 23, -0.5], [16, 35, 2.8], [-37, -6, -1.6], [36, 4, 1.4], [-27, 26, 1.2], [27, -18, -1.2]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      fillPath(ctx, 'M-6 2L0 -14L6 2Z', '#0f2a1c');
      fillPath(ctx, 'M-3 0L0 -9L3 0Z', '#e8f6c0');
      ctx.restore();
    }
  },

  // Frosted glass over the piece; cracked once struck.
  shell(ctx, layers) {
    const d = 'M-25 -46H25L46 -25V25L25 46H-25L-46 25V-25Z', gem = new Path2D(d);
    ctx.fillStyle = down(ctx, -46, 46, 'rgba(214, 246, 255, 0.55)', 'rgba(140, 205, 255, 0.3)', 'rgba(90, 150, 240, 0.5)');
    ctx.fill(gem);
    within(ctx, gem, () => {
      fillPath(ctx, 'M-25 -46H25L15 -33H-15ZM-46 -25L-25 -46L-15 -33L-33 -15Z', 'rgba(255, 255, 255, 0.62)');
      fillPath(ctx, 'M46 25L25 46L15 33L33 15ZM25 46H-25L-15 33H15Z', 'rgba(30, 80, 190, 0.36)');
      fillPath(ctx, 'M-34 20L10 -46H24L-34 40Z', 'rgba(255, 255, 255, 0.2)');
    });
    line(ctx, d, '#123a78', 7);
    line(ctx, d, '#d6f3ff', 3.4);
    if (layers > 1) return;
    const cracks = 'M-9 -44L2 -18L-14 -2L6 14L-4 44M2 -18L28 -11M6 14L36 25M-14 -2L-41 4';
    line(ctx, cracks, 'rgba(10, 40, 100, 0.65)', 5.4);
    line(ctx, cracks, '#fff', 2.6);
  },

  tombstone(ctx) {
    body(ctx, 'M-32 38V-12C-32 -56 32 -56 32 -12V38Z', STONE, () => {
      const inner = 'M-23 40V-10C-23 -44 23 -44 23 -10V40Z';
      line(ctx, inner, 'rgba(40, 30, 70, 0.4)', 3);
      line(ctx, 'M20 -36L13 -24L19 -16', 'rgba(40, 30, 70, 0.6)', 2.6);
      // A crescent carved in the stone, instead of words.
      fillPath(ctx, 'M4 -27A13 13 0 1 0 12 -8A11 11 0 0 1 4 -27Z', '#453c66');
      line(ctx, 'M-13 14H13M-9 22H9', '#5a5180', 3.4);
    });
    body(ctx, 'M-43 44C-46 32 -34 30 -29 36C-27 26 -15 28 -13 36C-8 27 4 28 6 36C11 28 22 28 25 36C31 28 46 32 43 44Z', LEAF);
  },

  nightshade(ctx) {
    dot(ctx, 0, 0, 49, '#0c1f1c');
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(((i + 0.5) * Math.PI * 2) / 5);
      body(ctx, 'M0 -8C-19 -18 -14 -36 0 -45C14 -36 19 -18 0 -8Z', LEAF);
      line(ctx, 'M0 -38V-14', 'rgba(15, 47, 36, 0.6)', 2);
      ctx.restore();
    }
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      body(ctx, 'M0 0C-16 -10 -13 -26 0 -34C13 -26 16 -10 0 0Z', PETAL);
      ctx.restore();
    }
    dot(ctx, 0, 0, 10, '#5a2c08');
    dot(ctx, 0, 0, 8, glow(ctx, -2, -3, 10, '#fff6b0', '#ffc93c', '#f08a1e'));
  },
};

// A soft square with a wavering edge.
const WAX_SHAPE = `M${Array.from({ length: 48 }, (_, i) => {
  const a = (i * Math.PI) / 24, r = 45 + 1.5 * Math.sin(a * 7), soft = v => Math.sign(v) * Math.abs(v) ** 0.5;
  return `${(r * soft(Math.cos(a))).toFixed(1)} ${(r * soft(Math.sin(a))).toFixed(1)}`;
}).join('L')}Z`;

// A pressed wax seal filling the cell under a piece. A double one has a second
// rim and a gold edge, so it reads as thicker.
export function paintSeal(ctx, layers) {
  body(ctx, WAX_SHAPE, WAX, () => {
    ctx.save();
    ctx.scale(0.78, 0.78);
    line(ctx, WAX_SHAPE, 'rgba(60, 0, 20, 0.5)', 4);
    ctx.translate(0, 2);
    line(ctx, WAX_SHAPE, 'rgba(255, 150, 150, 0.4)', 2);
    ctx.restore();
  });
  star(ctx, 5, 21, 9);
  ctx.fillStyle = 'rgba(255, 140, 140, 0.35)';
  ctx.fill();
  oval(ctx, -27, -28, 8, 3.4, -0.75, 'rgba(255, 255, 255, 0.55)');
  if (layers < 2) return;
  ctx.save();
  ctx.scale(0.86, 0.86);
  line(ctx, WAX_SHAPE, '#ffce5c', 6);
  ctx.restore();
}
