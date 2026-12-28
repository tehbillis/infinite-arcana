// The mirrors that stand in pairs on some boards. A pair shares a colour and a
// numeral. Pieces go into the one with a dark heart and come out of the bright one.
import { colOf, rowOf } from '../core/board.js';
import { down, glow, line, oval } from './pieces/paint.js';

const BOX = 104; // drawn in a box from -50 to 50, as the pieces are
const GILT = ['#ffe7a0', '#d2a64a', '#8a5a1e'], EDGE = '#3a1f08';
const STEP = 11; // between the strokes of a numeral
// Each stroke is drawn from its own left edge, and `wide` is in steps.
const STROKES = { I: { wide: 1, d: 'M0 -11V11' }, V: { wide: 1.6, d: 'M-6 -11L1 11L8 -11' } };
const NUMERALS = [['I'], ['I', 'I'], ['I', 'I', 'I'], ['I', 'V']];

function numeral(ctx, n) {
  const strokes = NUMERALS[n].map(name => STROKES[name]), width = strokes.reduce((sum, { wide }) => sum + wide * STEP, 0);
  for (const [colour, thick] of [['rgba(20, 8, 40, 0.85)', 10], ['#fff6df', 4.5]]) {
    let x = -width / 2;
    for (const { wide, d } of strokes) {
      ctx.save();
      ctx.translate(x + (wide * STEP) / 2, 0);
      line(ctx, d, colour, thick);
      ctx.restore();
      x += wide * STEP;
    }
  }
}

// n: which pair, from 0. isOut: whether pieces come out of it.
export function drawMirror(ctx, n, isOut, size, colours) {
  const colour = colours[n];
  ctx.save();
  ctx.scale(size / BOX, size / BOX);
  oval(ctx, 0, 1, 40, 48, 0, EDGE);
  oval(ctx, 0, 0, 37, 45, 0, down(ctx, -45, 45, ...GILT));
  for (const [x, y] of [[0, -44], [0, 44], [-37, 0], [37, 0]]) {
    oval(ctx, x, y, 6.5, 6.5, 0, EDGE);
    oval(ctx, x, y, 4.2, 4.2, 0, colour);
  }
  oval(ctx, 0, 0, 30, 38, 0, EDGE);
  oval(ctx, 0, 0, 27, 35, 0, isOut ? glow(ctx, 0, 0, 36, '#ffffff', colour, colour) : glow(ctx, 0, 0, 34, '#160a2c', '#2b1552', colour, colour));
  ctx.globalAlpha = 0.5;
  line(ctx, 'M-17 4Q-18 -15 -5 -26', '#ffffff', 4); // a gleam on the glass
  ctx.globalAlpha = 1;
  numeral(ctx, n);
  ctx.restore();
}

// Every mirror on a board, on its canvas.
export function paintMirrors(g, board, cell, theme) {
  board.flow.mirrors.forEach(({ into, out }, n) => {
    for (const i of [into, out]) {
      g.save();
      g.translate((colOf(board, i) + 0.5) * cell, (rowOf(board, i) + 0.5) * cell);
      drawMirror(g, n, i === out, cell, theme.mirrors);
      g.restore();
    }
  });
}
