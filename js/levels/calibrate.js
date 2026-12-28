// Sets a generated level's move limit and star scores by having the bot play
// it many times. If no sensible limit gives the target win rate, the board is
// rolled again.
import { CALIBRATION, MOON } from '../config.js';
import { playLevel } from './bot.js';
import { starMisses, targetWinRate } from './difficulty.js';
import { generateBoard } from './generator.js';
import { opensAt } from './introductions.js';

export const generatedLevel = (n, { roll, limit, stars }) => ({
  n, ...generateBoard(n, roll), moveLimit: limit, starScores: stars, moonDial: MOON.enabled, moonStart: 0, squares: n >= opensAt('raven'),
});

const attempts = count => Array.from({ length: count }, (_, i) => i + 1);

// The limit whose share of wins is nearest the target.
// range: the shortest and longest limit it may set. The level must end by the longest.
export function fitLimit(def, target, games, [shortest, longest] = [CALIBRATION.shortest, CALIBRATION.longest]) {
  const needed = attempts(games).map(attempt => playLevel(def, attempt)).map(end => (end.status === 'won' ? end.moves : Infinity));
  let best = null;
  for (let limit = shortest; limit <= longest; limit++) {
    const wins = needed.filter(moves => moves <= limit).length / games, miss = Math.abs(wins - target);
    if (!best || miss < best.miss) best = { limit, miss, wins };
  }
  return best;
}

export function fitStars(def, games) {
  const scores = attempts(games).map(attempt => playLevel(def, attempt)).filter(end => end.status === 'won').map(end => end.score).sort((a, b) => a - b);
  return starMisses(def.n).map(share => Math.round((scores[Math.floor(scores.length * share)] || 0) / 100) * 100);
}

// { roll, limit, stars } for level n.
export function calibrate(n, games = CALIBRATION.games) {
  const target = targetWinRate(n);
  let best = null;
  for (let roll = 0; roll < CALIBRATION.maxRolls; roll++) {
    const fit = fitLimit(generatedLevel(n, { roll, limit: CALIBRATION.longest, stars: [0, 0] }), target, games);
    if (!best || fit.miss < best.miss) best = { roll, ...fit };
    if (best.miss <= CALIBRATION.closeEnough) break;
  }
  const { roll, limit } = best;
  return { roll, limit, stars: fitStars(generatedLevel(n, { roll, limit, stars: [0, 0] }), Math.ceil(games * CALIBRATION.starGames)) };
}
