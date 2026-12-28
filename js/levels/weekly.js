// The Weekly Moon's board: made from the week's name alone, so everybody gets
// the same pieces and the same falls, however often they try. There is no goal
// but the score. It holds nothing met later than the level that opens it.
import { KINDS, MOON, WEEKLY } from '../config.js';
import { createRng, hash } from '../core/rng.js';
import { parseLayout } from './layout.js';
import { SHAPES } from './shapes.js';
import { startLevel } from './startLevel.js';

export function startWeekly(week) {
  const rng = createRng(hash(`weekly ${week}`));
  const def = {
    n: week, layout: parseLayout(rng.pick(SHAPES)), kinds: rng.shuffle(KINDS).slice(0, WEEKLY.kinds), goals: [],
    moveLimit: WEEKLY.moves, starScores: [0, 0], moonDial: MOON.enabled, moonStart: MOON.cycle - 1, squares: true, // it opens on a Full Moon
  };
  return startLevel(def, 0, { pieces: rng.pick(WEEKLY.openings) });
}
