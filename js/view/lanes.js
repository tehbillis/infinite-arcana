// Shows which way a flowing board flows: each lane is one unbroken ribbon,
// with arrows running along it, and doorways lit where familiars go home.
import { colOf, rowOf } from '../core/board.js';
import { HEADINGS } from '../core/flow.js';
import { prefersLessMotion } from './motion.js';

const GAP = 4; // pixels between lanes
const ARROW = 0.1; // half the width of an arrow, in cells
const WAVE = { cells: 5, ms: 1500, faint: 0.35 }; // a brighter arrow every few cells, moving down the lane
const DOOR = { depth: 0.55, sill: 5 }; // how far the light reaches into the cell, and the sill's pixels

const middle = (board, i) => [colOf(board, i) + 0.5, rowOf(board, i) + 0.5];
const headingOf = (board, i) => HEADINGS[board.flow.headings[i]];

export function paintLanes(g, board, cell, theme) {
  g.save();
  g.lineJoin = 'round';
  g.lineWidth = cell - GAP;
  for (const lane of board.flow.lanes) {
    const [first, last] = [lane[0], lane.at(-1)], [[inX, inY], [outX, outY]] = [first, last].map(i => headingOf(board, i));
    const [startX, startY] = middle(board, first), [endX, endY] = middle(board, last);
    g.strokeStyle = (colOf(board, first) + rowOf(board, first)) % 2 ? theme.cellDark : theme.cellLight;
    g.beginPath();
    g.moveTo((startX - inX / 2) * cell, (startY - inY / 2) * cell);
    for (const i of lane) {
      const [x, y] = middle(board, i);
      g.lineTo(x * cell, y * cell);
    }
    g.lineTo((endX + outX / 2) * cell, (endY + outY / 2) * cell);
    g.stroke();
  }
  g.restore();
}

// Light spilling in from the way out of each lane.
export function paintDoors(g, board, cell, theme) {
  for (const lane of board.flow.lanes) {
    const [x, y] = middle(board, lane.at(-1)), [dc, dr] = headingOf(board, lane.at(-1));
    g.save();
    g.translate(x * cell, y * cell);
    g.rotate(Math.atan2(dr, dc));
    const light = g.createLinearGradient(cell / 2, 0, cell / 2 - DOOR.depth * cell, 0);
    light.addColorStop(0, theme.moonlight);
    light.addColorStop(1, 'transparent');
    g.fillStyle = light;
    g.fillRect(cell / 2 - DOOR.depth * cell, -cell / 2 + GAP / 2, DOOR.depth * cell, cell - GAP);
    g.fillStyle = theme.moonlight;
    g.fillRect(cell / 2 - DOOR.sill / 2, -cell / 2 + GAP / 2, DOOR.sill, cell - GAP);
    g.restore();
  }
}

// One arrow on the way into each cell: { x, y, turn, at }, `at` being how far
// along its lane it is.
export const arrowsOf = board => board.flow.lanes.flatMap(lane => lane.map((i, at) => {
  const [dc, dr] = headingOf(board, at ? lane[at - 1] : i), [x, y] = middle(board, i);
  return { x: x - dc / 2, y: y - dr / 2, turn: Math.atan2(dr, dc), at };
}));

export function drawArrows(ctx, arrows, cell, theme, now) {
  const size = ARROW * cell;
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { x, y, turn, at } of arrows) {
    const wave = prefersLessMotion() ? 0.5 : Math.max(0, Math.cos(((at / WAVE.cells) - (now / WAVE.ms)) * Math.PI * 2));
    ctx.save();
    ctx.globalAlpha = WAVE.faint + (1 - WAVE.faint) * wave;
    ctx.translate(x * cell, y * cell);
    ctx.rotate(turn);
    ctx.beginPath();
    ctx.moveTo(-size / 2, -size);
    ctx.lineTo(size / 2, 0);
    ctx.lineTo(-size / 2, size);
    for (const [colour, width] of [[theme.outline, 0.09], [theme.moonlight, 0.045]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * cell;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
