// Sets a generated level's move limit and star scores by having the bot play
// it many times. If no sensible limit gives the target win rate, the board is
// rolled again.
import { CALIBRATION, MOON, STREAK } from '../config.js';
import { luckFor } from '../economy/streak.js';
import { playLevel } from './bot.js';
import { starMisses, targetWinRate } from './difficulty.js';
import { generateBoard } from './generator.js';
import { opensAt } from './introductions.js';

export const generatedLevel = (n, { roll, limit, stars }) => ({
  n, ...generateBoard(n, roll), moveLimit: limit, starScores: stars, moonDial: MOON.enabled, moonStart: 0, squares: n >= opensAt('raven'),
});

const attempts = count => Array.from({ length: count }, (_, i) => i + 1);

// How many moves each try took to win: Infinity for those that never did.
// luck: a gift every try starts with.
const movesNeeded = (def, games, luck = null) => attempts(games).map(attempt => playLevel(def, attempt, undefined, luck)).map(end => (end.status === 'won' ? end.moves : Infinity));
const wonBy = (needed, limit) => needed.filter(moves => moves <= limit).length / needed.length;

function nearest(needed, target, [shortest, longest]) {
  let best = null;
  for (let limit = shortest; limit <= longest; limit++) {
    const wins = wonBy(needed, limit), miss = Math.abs(wins - target);
    if (!best || miss < best.miss) best = { limit, miss, wins };
  }
  return best;
}

// The limit whose share of wins is nearest the target.
// range: the shortest and longest limit it may set. The level must end by the longest.
export const fitLimit = (def, target, games, range = [CALIBRATION.shortest, CALIBRATION.longest]) => nearest(movesNeeded(def, games), target, range);

// The same with a full winning streak's gift, but never so few moves that
// someone whose streak has just ended meets a wall.
function fitWithGift(def, target, games) {
  const needed = movesNeeded(def, games, luckFor({ streak: STREAK.moon.length, unlocked: def.n, levels: {} }, def.n));
  let { limit } = nearest(needed, target, [CALIBRATION.shortest, CALIBRATION.longest]);
  const without = movesNeeded(def, Math.ceil(games * CALIBRATION.starGames));
  while (limit < CALIBRATION.longest && wonBy(without, limit) < target - CALIBRATION.giftWorth) limit++;
  const wins = wonBy(needed, limit), short = Math.max(0, target - CALIBRATION.giftWorth - wonBy(without, limit));
  return { limit, wins, miss: Math.abs(wins - target) + short };
}

export function fitStars(def, games) {
  const scores = attempts(games).map(attempt => playLevel(def, attempt)).filter(end => end.status === 'won').map(end => end.score).sort((a, b) => a - b);
  return starMisses(def.n).map(share => Math.round((scores[Math.floor(scores.length * share)] || 0) / 100) * 100);
}

// { roll, limit, stars } for level n. The star scores are always set without a
// gift, which is where real players' scores put them.
export function calibrate(n, games = CALIBRATION.games) {
  const target = targetWinRate(n);
  let best = null;
  for (let roll = 0; roll < CALIBRATION.maxRolls; roll++) {
    const fit = (n < CALIBRATION.giftsFrom ? fitLimit : fitWithGift)(generatedLevel(n, { roll, limit: CALIBRATION.longest, stars: [0, 0] }), target, games);
    if (!best || fit.miss < best.miss) best = { roll, ...fit };
    if (best.miss <= CALIBRATION.closeEnough) break;
  }
  const { roll, limit } = best;
  return { roll, limit, stars: fitStars(generatedLevel(n, { roll, limit, stars: [0, 0] }), Math.ceil(games * CALIBRATION.starGames)) };
}
