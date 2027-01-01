// Shows which way a flowing board flows: each lane is one unbroken ribbon, with
// moonbeams sweeping round where it turns or goes through mirrors, and doorways lit where familiars go home.
import { IDLE } from '../config.js';
import { colOf, rowOf } from '../core/board.js';
import { HEADINGS, isCorner, mirrorsTo } from '../core/flow.js';
import { prefersLessMotion } from './motion.js';

const GAP = 4; // pixels between lanes
const SPILL = 0.7; // how far a beam reaches before and after its corner, in cells
// A front of light with a tail behind it. peak: how solid it is at its brightest.
// They come in slow waves with quiet between, so as not to draw the eye from
// the pieces: a beam takes `sweep` ms, sets off `lane` ms after the one in the
// lane before and `along` ms later for each cell further on, and comes again
// after `every` ms.
export const BEAM = { sweep: 4800, every: IDLE.every, lane: 180, along: 260, tail: 1.5, soft: 0.35, peak: 0.6 };
const STOPS = 8; // colour stops across each part of a beam
const DOOR = { depth: 0.55, sill: 5 }; // how far the light reaches into the cell, and the sill's pixels

const middle = (board, i) => [colOf(board, i) + 0.5, rowOf(board, i) + 0.5];
const headingOf = (board, i) => HEADINGS[board.flow.headings[i]];

const touch = (board, i, j) => Math.abs(colOf(board, i) - colOf(board, j)) + Math.abs(rowOf(board, i) - rowOf(board, j)) === 1;

// A lane in the stretches between its mirrors, and between gaps in the board's shape.
export function stretches(board, lane) {
  const starts = [0, ...lane.flatMap((i, at) => (at && (mirrorsTo(board.flow, i) || !touch(board, lane[at - 1], i)) ? [at] : []))];
  return starts.map((start, n) => lane.slice(start, starts[n + 1]));
}

export function paintLanes(g, board, cell, theme) {
  g.save();
  g.lineJoin = 'round';
  g.lineWidth = cell - GAP;
  for (const lane of board.flow.lanes.flatMap(whole => stretches(board, whole))) {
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

// A wave of light running down every lane at once, as the tide turns. t: 0 to 1.
const WAVE = 3; // how long its tail is, in cells
export function drawWave(ctx, board, cell, theme, t) {
  const longest = Math.max(...board.flow.lanes.map(lane => lane.length)), front = t * (longest + WAVE);
  ctx.save();
  ctx.fillStyle = theme.moonbeam;
  for (const lane of board.flow.lanes) {
    lane.forEach((i, at) => {
      const behind = front - at;
      if (behind <= 0 || behind >= WAVE) return;
      ctx.globalAlpha = 0.75 * Math.min(1, behind) * (1 - behind / WAVE);
      ctx.fillRect(colOf(board, i) * cell + GAP / 2, rowOf(board, i) * cell + GAP / 2, cell - GAP, cell - GAP);
    });
  }
  ctx.restore();
}

// Where moonbeams show which way pieces go: round each corner a lane turns, into
// each mirror and out of its twin, or at the way in to a lane with neither. Each beam is { parts, wait }, `wait`
// being how many ms behind the first it runs. A beam is measured by u: a corner
// is from 0, coming in, to 1, going out.
export const beamsOf = board => board.flow.lanes.flatMap((lane, n) => {
  const shown = lane.flatMap((i, at) => (isCorner(board.flow, i) || mirrorsTo(board.flow, i) ? [at] : []));
  if (!shown.length) return [{ parts: [straight(board, lane[0], headingOf(board, lane[0]), -0.5, 0, 1 + SPILL)], wait: n * BEAM.lane }];
  return shown.map(at => {
    const into = headingOf(board, lane[at - 1]), out = headingOf(board, lane[at]);
    return {
      parts: mirrorsTo(board.flow, lane[at])
        ? [straight(board, lane[at - 1], into, 0.5, -SPILL, 0), straight(board, lane[at], out, -0.5, 1, 1 + SPILL)]
        : [straight(board, lane[at], into, -0.5, -SPILL, 0), bend(board, lane[at], into, out), straight(board, lane[at], out, 0.5, 1, 1 + SPILL)],
      wait: n * BEAM.lane + at * BEAM.along,
    };
  });
});

// Light along a heading. It is at `from` when `along` cells that way from the
// middle of cell i, except before a corner, where it is at `to`.
function straight(board, i, [dc, dr], along, from, to) {
  const [x, y] = middle(board, i), start = from < 0 ? along + from : along;
  return { x: x + dc * start, y: y + dr * start, turn: Math.atan2(dr, dc), from, to };
}

// Light sweeping round the inner corner of cell i, to the right (1) or left (-1).
function bend(board, i, into, out) {
  const [x, y] = middle(board, i), side = into[0] * out[1] - into[1] * out[0];
  const openX = out[0] - into[0], openY = out[1] - into[1]; // towards the two sides the lane passes through
  // The lit floor, for roundRect: inset by the gap on its two closed sides, and
  // rounded where they meet.
  const floor = inset => {
    const size = 1 - inset, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    return [x - 0.5 + (openX > 0 ? inset : 0), y - 0.5 + (openY > 0 ? inset : 0), size, size, corners.map(([cx, cy]) => (cx === -openX && cy === -openY ? size / 2 : 0))];
  };
  return { pivot: [x + openX / 2, y + openY / 2], floor, side, start: Math.atan2(into[1], into[0]) - side * Math.PI / 2, from: 0, to: 1 };
}

// How bright a beam is at u when its front has reached `front`.
function brightness(u, front) {
  const behind = front - u, edge = Math.min(1, Math.max(0, (u + SPILL) / SPILL), Math.max(0, (1 + SPILL - u) / SPILL));
  return behind < 0 ? edge * Math.max(0, 1 + behind / BEAM.soft) : edge * Math.max(0, 1 - behind / BEAM.tail) ** 1.4;
}

// age: ms since the board appeared, when the first wave sets off.
export function drawBeams(ctx, beams, cell, theme, age) {
  const width = 1 - GAP / cell, first = -SPILL - BEAM.soft, last = 1 + SPILL + BEAM.tail;
  const shine = (gradient, { from, to }, front, place) => {
    for (let k = 0; k <= STOPS; k++) {
      const alpha = Math.round(BEAM.peak * brightness(from + (to - from) * k / STOPS, front) * 255);
      gradient.addColorStop(place(k / STOPS), theme.moonbeam + alpha.toString(16).padStart(2, '0'));
    }
    ctx.fillStyle = gradient;
  };
  ctx.save();
  ctx.scale(cell, cell);
  for (const { parts, wait } of beams) {
    // Standing still, it is brightest where pieces go.
    const since = age - wait, front = prefersLessMotion() ? 1.2 : first + (last - first) * (since % BEAM.every) / BEAM.sweep;
    if (since < 0 && !prefersLessMotion() || front > last) continue;
    for (const part of parts) {
      if (front < part.from - BEAM.soft || front > part.to + BEAM.tail) continue;
      ctx.save();
      if (part.pivot) {
        // A conic gradient always runs clockwise, so a left turn is laid in backwards.
        const { side, start, pivot, floor } = part;
        shine(ctx.createConicGradient(side > 0 ? start : start - Math.PI / 2, ...pivot), part, front, k => (side > 0 ? k : 1 - k) / 4);
        ctx.beginPath();
        ctx.roundRect(...floor(GAP / cell / 2));
        ctx.fill();
      } else {
        const length = part.to - part.from;
        ctx.translate(part.x, part.y);
        ctx.rotate(part.turn);
        shine(ctx.createLinearGradient(0, 0, length, 0), part, front, k => k);
        ctx.fillRect(0, -width / 2, length, width);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
