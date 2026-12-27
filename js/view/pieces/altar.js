// The Play button's altar: a crystal ball in a golden crescent between candles.
// Drawn in a box ALTAR.w by ALTAR.h; the ball's inside is left to playOrb.js.
import { drawPiece } from '../pieceArt.js';
import { body, dot, down, fillPath, glow, line, oval, star } from './paint.js';

export const ALTAR = { w: 360, h: 232, ball: { x: 180, y: 90, r: 82 } };
const { x: X, y: Y, r: R } = ALTAR.ball;
const GOLD = ['#fff3b8', '#f0b945', '#a8641c'], GOLD_LINE = '#3d1d08';
const VIOLET = { light: '#d3a6ff', base: '#8f49de', dark: '#5a22a6', line: '#250a50' };

function placed(ctx, what, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  drawPiece(ctx, { kind: null, special: null, familiar: null, ...what }, size);
  ctx.restore();
}

function outlined(ctx, d, fill, width = 7) {
  line(ctx, d, GOLD_LINE, width);
  fillPath(ctx, d, fill);
}

// Everything behind the glass and beside it.
export function paintAltar(ctx) {
  // The table and what stands on it, a little lower than the ball.
  ctx.save();
  ctx.translate(0, 10);
  oval(ctx, 180, 203, 176, 17, 0, 'rgba(0, 0, 0, 0.4)');
  outlined(ctx, 'M10 192A170 17 0 0 1 350 192C350 206 280 214 180 214S10 206 10 192Z', down(ctx, 190, 214, ...GOLD));
  oval(ctx, 180, 191, 165, 13.5, 0, down(ctx, 178, 206, '#7a2c86', '#43145f'));
  for (const x of [52, 308]) dot(ctx, x, 128, 50, glow(ctx, x, 128, 50, 'rgba(255, 176, 74, 0.42)', 'rgba(255, 140, 60, 0.12)', 'rgba(255, 140, 60, 0)'));
  placed(ctx, { kind: 'candle' }, 50, 146, 92);
  placed(ctx, { kind: 'candle' }, 310, 146, 92);
  placed(ctx, { kind: 'crystal' }, 88, 168, 52);
  placed(ctx, { kind: 'mushroom' }, 272, 169, 50);
  // The foot that holds it all up.
  outlined(ctx, 'M136 176C150 188 146 196 128 203H232C214 196 210 188 224 176Z', down(ctx, 174, 204, ...GOLD));
  ctx.restore();
  // The dark inside of the ball.
  dot(ctx, X, Y, R + 4, '#170632');
  dot(ctx, X, Y, R, glow(ctx, X, Y + 6, R * 1.05, '#c04fd8', '#7a2cc0', '#43188c', '#220a58'));
  oval(ctx, X - 26, Y + 34, 52, 17, -0.4, 'rgba(255, 130, 200, 0.16)');
  oval(ctx, X + 24, Y - 34, 48, 15, -0.4, 'rgba(120, 190, 255, 0.16)');
}

// The glass's shine, and the golden crescent that holds it.
export function paintGlass(ctx) {
  dot(ctx, X, Y, R, glow(ctx, X, Y - 8, R + 9, 'rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0)', 'rgba(230, 190, 255, 0.12)', 'rgba(240, 215, 255, 0.6)'));
  fillPath(ctx, `M${X - 66} ${Y - 14}A67 67 0 0 1 ${X - 6} ${Y - 71}C${X - 34} ${Y - 60} ${X - 52} ${Y - 42} ${X - 66} ${Y - 14}Z`, 'rgba(255, 255, 255, 0.72)');
  oval(ctx, X + 13, Y - 70, 9, 3.4, 0.2, 'rgba(255, 255, 255, 0.6)');
  line(ctx, `M${X + 30} ${Y + 66}A72 72 0 0 0 ${X + 68} ${Y + 24}`, 'rgba(255, 225, 255, 0.5)', 4);
  // A crescent moon lying on its back, its horns round the ball.
  const crescent = `M${X - 87} ${Y - 16}A88 88 0 1 0 ${X + 87} ${Y - 16}A87.6 87.6 0 0 1 ${X - 87} ${Y - 16}Z`;
  outlined(ctx, crescent, down(ctx, Y - 16, Y + 88, ...GOLD));
  line(ctx, `M${X - 85} ${Y + 14}A86 86 0 0 0 ${X - 50} ${Y + 70}`, 'rgba(255, 255, 255, 0.55)', 2.4);
}

// A ribbon rosette, for a prize waiting to be won. Drawn as a board piece is.
export function paintRosette(ctx) {
  body(ctx, 'M-26 14L-34 50L-19 43L-9 52L0 20L9 52L19 43L34 50L26 14Z', VIOLET);
  const edge = Array.from({ length: 72 }, (_, i) => {
    const a = (i * Math.PI) / 36, r = 41 + 2.6 * Math.cos(a * 14);
    return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a) - 6).toFixed(1)}`;
  }).join('L');
  body(ctx, `M${edge}Z`, VIOLET);
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -6, 34, 0, Math.PI * 2);
  ctx.stroke();
}

export function paintSparkle(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  star(ctx, 4, r, r * 0.24);
  ctx.fillStyle = '#fff6d8';
  ctx.fill();
  ctx.restore();
}
