// A raven on its way across the board: it rises on a curve, wings beating, and
// comes down on the cell it has chosen. With less motion it only fades from one
// place to the other.
import { FEEL } from '../config.js';
import { ease } from './timeline.js';
import { prefersLessMotion } from './motion.js';
import { WING_BEAT } from './sprites.js';

const RISE = 0.28; // how far the path bows, as a share of its length
const SWELL = 0.45; // how much nearer it looks half way
const LOAD = 0.62; // the size of what it carries

// Where it is at t from 0 to 1: always bowing up, or sideways on a straight climb.
function along([x0, y0], [x1, y1], t) {
  const bow = Math.sin(t * Math.PI) * RISE, dx = x1 - x0, dy = y1 - y0, side = dx < 0 ? -1 : 1;
  return [x0 + dx * t + dy * bow * side, y0 + dy * t - Math.abs(dx) * bow];
}

// Down and up again, one picture at a time.
function beatAt(age) {
  const last = WING_BEAT.length - 1, step = Math.floor((age / FEEL.wingBeat) * last * 2) % (last * 2);
  return step > last ? last * 2 - step : step;
}

export function drawFlight(ctx, cell, { from, to, carries, age, life }, sprites) {
  const t = Math.min(1, age / life), still = prefersLessMotion();
  const [x, y] = still ? (t < 0.5 ? from : to) : along(from, to, ease.inOut(t));
  const size = cell * (still ? 1 : 1.05 + Math.sin(t * Math.PI) * SWELL);
  ctx.save();
  if (still) ctx.globalAlpha = Math.abs(1 - t * 2);
  ctx.translate(x * cell, y * cell);
  if (carries) ctx.drawImage(sprites.piece({ kind: null, special: carries, familiar: null }), (-size * LOAD) / 2, size * 0.12, size * LOAD, size * LOAD);
  if (to[0] < from[0]) ctx.scale(-1, 1); // it is drawn facing right
  ctx.drawImage(sprites.raven(still ? 0 : beatAt(age)), -size / 2, -size / 2, size, size);
  ctx.restore();
}
