// Shows which way a flowing board flows: each lane is one unbroken ribbon, with
// arrows where it turns, and doorways lit where familiars go home.
import { colOf, rowOf } from '../core/board.js';
import { HEADINGS, isCorner } from '../core/flow.js';
import { prefersLessMotion } from './motion.js';

const GAP = 4; // pixels between lanes
const ARROW = 0.1; // half the width of an arrow, in cells
const CURVE = 0.23; // how widely the arrow at a corner sweeps round it, in cells: small enough to clear the piece
const HEAD = 0.07; // half the width of that arrow's head
const WAVE = { cells: 5, ms: 1500, faint: 0.35 }; // brightness runs down the lane, a crest every few cells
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

// Three arrows to each corner: as a piece comes in, a curved one as it turns,
// and as it leaves. A lane that never turns has one where pieces come in.
// Each is { x, y, turn, at }, `at` being how far along its lane it is. A curved
// one is placed by the point it sweeps round, and bends right (1) or left (-1).
export const arrowsOf = board => board.flow.lanes.flatMap(lane => {
  const corners = lane.flatMap((i, at) => (isCorner(board.flow, i) ? [at] : []));
  if (!corners.length) return [arrowBy(board, lane[0], headingOf(board, lane[0]), -0.5, 0)];
  return corners.flatMap(at => {
    const into = headingOf(board, lane[at - 1]), out = headingOf(board, lane[at]), [x, y] = middle(board, lane[at]);
    return [
      arrowBy(board, lane[at], into, -0.5, at),
      { x: x + (out[0] - into[0]) / 2, y: y + (out[1] - into[1]) / 2, turn: Math.atan2(into[1], into[0]), bend: into[0] * out[1] - into[1] * out[0], at: at + 0.5 },
      arrowBy(board, lane[at], out, 0.5, at + 1),
    ];
  });
});

// An arrow pointing along a heading, `along` cells that way from a cell's middle.
function arrowBy(board, i, [dc, dr], along, at) {
  const [x, y] = middle(board, i);
  return { x: x + dc * along, y: y + dr * along, turn: Math.atan2(dr, dc), at };
}

export function drawArrows(ctx, arrows, cell, theme, now) {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { x, y, turn, bend, at } of arrows) {
    const wave = prefersLessMotion() ? 0.5 : Math.max(0, Math.cos(((at / WAVE.cells) - (now / WAVE.ms)) * Math.PI * 2));
    ctx.save();
    ctx.globalAlpha = WAVE.faint + (1 - WAVE.faint) * wave;
    ctx.translate(x * cell, y * cell);
    ctx.rotate(turn);
    ctx.scale(cell, cell);
    ctx.beginPath();
    if (bend) traceCurve(ctx, bend);
    else traceArrow(ctx);
    for (const [colour, width] of [[theme.outline, 0.09], [theme.moonlight, 0.045]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

// Both are traced in cells, for a piece heading right.
function traceArrow(ctx) {
  ctx.moveTo(-ARROW / 2, -ARROW);
  ctx.lineTo(ARROW / 2, 0);
  ctx.lineTo(-ARROW / 2, ARROW);
}

function traceCurve(ctx, bend) {
  ctx.moveTo(0, -bend * CURVE);
  ctx.quadraticCurveTo(CURVE, -bend * CURVE, CURVE, 0);
  ctx.moveTo(CURVE - HEAD, -bend * HEAD);
  ctx.lineTo(CURVE, 0);
  ctx.lineTo(CURVE + HEAD, -bend * HEAD);
}
