// level(n): everything about level n, always the same for everyone.
import { MOON } from '../config.js';
import { hash } from '../core/rng.js';
import { createGame } from '../core/play.js';
import { HANDMADE } from './handmade.js';
import { opensAt } from './introductions.js';
import { kindsUpTo, parseLayout } from './layout.js';

const CHAPTER = 10;
export const LAST_LEVEL = HANDMADE.length;
export const isFullMoonLevel = n => n % CHAPTER === 0;

export function level(n) {
  const def = HANDMADE[n - 1];
  if (!def) throw new Error(`There is no level ${n} yet`);
  return {
    n,
    layout: parseLayout(def.rows, def.specials),
    kinds: def.palette || kindsUpTo(def.kinds),
    goals: def.goals,
    moveLimit: def.limit,
    starScores: def.stars,
    moonDial: MOON.enabled && n >= opensAt('moonDial'),
    moonStart: def.moonStart || 0,
    tips: def.tips || [],
  };
}

// The same board every time, but different falls on each attempt.
export function startLevel(def, attempt) {
  return createGame({ ...def, boardSeed: hash(`board ${def.n}`), fallSeed: hash(`falls ${def.n} ${attempt}`) });
}
