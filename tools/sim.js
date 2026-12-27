#!/usr/bin/env node
// Balance simulator: the bot plays a range of levels many times.
//   npm run sim -- [from] [to] [games]
// `fit` is the move limit that would meet the target, and the star scores that
// suit the limit the level has now.
import { level, LAST_LEVEL, isFullMoonLevel } from '../js/levels/levels.js';
import { playLevel } from '../js/levels/bot.js';

const [from = 1, to = LAST_LEVEL, games = 150] = process.argv.slice(2).map(Number);
const NO_LIMIT = 70;
const targetOf = n => (isFullMoonLevel(n) ? 0.85 : n <= 10 ? 0.95 : 0.8);
const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * share) - 1))];
const percent = share => `${Math.round(share * 100)}%`.padStart(4);

function run(def) {
  const games_ = [];
  for (let attempt = 1; attempt <= games; attempt++) {
    let longest = 0;
    const end = playLevel(def, attempt, events => { longest = Math.max(longest, ...events.filter(e => e.type === 'cleared').map(e => e.step)); });
    games_.push({ won: end.status === 'won', movesLeft: end.movesLeft, moves: end.moves, score: end.score, stars: end.stars, longest });
  }
  return games_;
}

const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);

console.log('level target   won  left  chain  stars 1/2/3     limit  fit limit, stars');
for (let n = from; n <= to; n++) {
  const def = level(n), target = targetOf(n);
  const played = run(def), wins = played.filter(g => g.won);
  const needed = run({ ...def, moveLimit: NO_LIMIT }).map(g => (g.won ? g.moves : Infinity)).sort((a, b) => a - b);
  const fit = at(needed, target);
  const scores = wins.map(g => g.score).sort((a, b) => a - b);
  const round = v => Math.round(v / 100) * 100;
  const stars = [1, 2, 3].map(s => percent(wins.filter(g => g.stars === s).length / (wins.length || 1))).join('');
  console.log([
    String(n).padStart(5), percent(target), percent(wins.length / games).padStart(6), mean(wins.map(g => g.movesLeft)).toFixed(1).padStart(5),
    mean(played.map(g => g.longest)).toFixed(1).padStart(5), stars.padStart(14), String(def.moveLimit).padStart(7), `   ${fit}, [${round(at(scores, 0.35))}, ${round(at(scores, 0.75))}]`,
  ].join('  '));
}
