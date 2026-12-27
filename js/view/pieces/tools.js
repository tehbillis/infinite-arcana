// The powerups, painted like the pieces they work on.
import { body, dot, fillPath, glow, line, oval } from './paint.js';

const STEEL = { light: '#ffffff', base: '#cfdcf4', dark: '#8b9cc8', line: '#28305c' };
const GOLD = { light: '#fff0a8', base: '#eeb13f', dark: '#b06d1c', line: '#54290a' };
const WOOD = { light: '#d89a62', base: '#a5683a', dark: '#6e3f20', line: '#3a1c0c' };
const STRAW = { light: '#ffe9a0', base: '#efb944', dark: '#c07d20', line: '#5c300a' };
const IRON = { light: '#7a6aa8', base: '#43356b', dark: '#241a40', line: '#120a24' };
const RUBY = { light: '#ff9db0', base: '#ee2f55', dark: '#a50f38', line: '#54290a' };

function tilted(ctx, turn, paint) {
  ctx.save();
  ctx.rotate(turn);
  paint();
  ctx.restore();
}

export const TOOLS = {
  athame: ctx => tilted(ctx, 0.62, () => {
    body(ctx, 'M0 -50L11 -34L8 12H-8L-11 -34Z', STEEL, () => fillPath(ctx, 'M0 -50L11 -34L8 12H0Z', 'rgba(50, 70, 150, 0.32)'));
    body(ctx, 'M-6 16H6L7 38H-7Z', { light: '#a56be0', base: '#6b35ad', dark: '#411a78', line: '#200a44' }, () => line(ctx, 'M-8 24L8 20M-8 32L8 28', 'rgba(255, 220, 140, 0.7)', 2.4));
    body(ctx, 'M-24 8Q0 16 24 8Q27 18 20 19Q0 22 -20 19Q-27 18 -24 8Z', GOLD);
    body(ctx, 'M-8 43A8 8 0 1 1 8 43A8 8 0 1 1 -8 43Z', RUBY);
  }),
  broom: ctx => tilted(ctx, 0.62, () => {
    body(ctx, 'M-4 -50H4V8H-4Z', WOOD);
    body(ctx, 'M-10 6H10C15 20 24 32 25 45Q14 41 9 47Q0 41 -9 47Q-14 41 -25 45C-24 32 -15 20 -10 6Z', STRAW, () => line(ctx, 'M-6 14L-14 40M0 14V42M6 14L14 40', 'rgba(130, 70, 10, 0.55)', 2.6));
    body(ctx, 'M-12 2Q0 6 12 2L14 13Q0 18 -14 13Z', RUBY);
  }),
  cauldron(ctx) {
    dot(ctx, 0, -14, 34, glow(ctx, 0, -14, 34, 'rgba(110, 255, 180, 0.6)', 'rgba(60, 220, 140, 0)'));
    body(ctx, 'M-27 32L-32 46H-20L-15 36ZM27 32L32 46H20L15 36Z', IRON);
    body(ctx, 'M-35 -12C-48 14 -36 40 0 40S48 14 35 -12Z', IRON);
    body(ctx, 'M-41 -14A41 9.5 0 1 1 41 -14A41 9.5 0 1 1 -41 -14Z', GOLD);
    oval(ctx, 0, -14, 33, 6, 0, '#0f8f5c');
    oval(ctx, 0, -13, 30, 4.4, 0, '#4df0a0');
    for (const [x, y, r] of [[-15, -22, 7], [5, -27, 9.5], [19, -18, 5], [-4, -42, 4.4]]) {
      dot(ctx, x, y, r, '#0c6b48');
      dot(ctx, x, y, r - 1.8, glow(ctx, x - r * 0.3, y - r * 0.3, r, '#e4fff2', '#5cf0aa', '#25c982'));
    }
    fillPath(ctx, 'M0 4L4 14L14 18L4 22L0 32L-4 22L-14 18L-4 14Z', '#ffd977');
  },
};
