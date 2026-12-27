// level(n): everything about level n, always the same for everyone. The first
// ten are made by hand, the next few hundred were worked out ahead of time
// (baked.js), and any after that are worked out when needed, which is slow:
// the game asks for those in the background (services/levelMaker.js).
import { MOON } from '../config.js';
import { BAKED } from './baked.js';
import { calibrate, generatedLevel } from './calibrate.js';
import { HANDMADE } from './handmade.js';
import { opensAt } from './introductions.js';
import { kindsUpTo, parseLayout } from './layout.js';

function handmadeLevel(n) {
  const def = HANDMADE[n - 1];
  return {
    n, deal: def.deal, layout: parseLayout(def.rows, def.specials), kinds: def.palette || kindsUpTo(def.kinds), goals: def.goals, tips: def.tips,
    moveLimit: def.limit, starScores: def.stars, moonDial: MOON.enabled && n >= opensAt('moonDial'), moonStart: def.moonStart || 0,
  };
}

function bakedTuning(n) {
  const entry = BAKED[n - HANDMADE.length - 1];
  return entry && { roll: entry[0], limit: entry[1], stars: [entry[2], entry[3]] };
}

export const FIRST_GENERATED = HANDMADE.length + 1;
export const isReady = n => n < FIRST_GENERATED || !!bakedTuning(n);

// tuning: from calibrate(n), when it has been worked out elsewhere.
export function level(n, tuning = null) {
  if (n < FIRST_GENERATED) return handmadeLevel(n);
  return generatedLevel(n, bakedTuning(n) || tuning || calibrate(n));
}
