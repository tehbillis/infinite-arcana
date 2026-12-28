#!/usr/bin/env node
// Balance simulator: the bot plays a range of levels many times. Its falls are
// not the ones the levels were tuned on, so this is a fair check of them.
//   npm run sim -- [from] [to] [games] [streak]
// streak: wins in a row behind each try, for the gifts they bring.
import { luckFor } from '../js/economy/streak.js';
import { level } from '../js/levels/levels.js';
import { playLevel } from '../js/levels/bot.js';
import { startLevel } from '../js/levels/startLevel.js';
import { targetThreeStars, targetWinRate } from '../js/levels/difficulty.js';

const [from = 1, to = 60, games = 200, streak = 0] = process.argv.slice(2).map(Number);
const FRESH_FALLS = 100000, NEAR = 0.1;
const percent = share => `${Math.round(share * 100)}%`.padStart(5);
const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);

const gaps = [], threes = [];
console.log('level target   won   gap  limit  left  chain   stars 1/2/3     goals');
for (let n = from; n <= to; n++) {
  const def = level(n), target = targetWinRate(n), luck = luckFor({ streak, unlocked: n, levels: {} }, n), ends = [], chains = [];
  for (let i = 1; i <= games; i++) {
    let longest = 0;
    ends.push(playLevel(def, FRESH_FALLS + i, events => { longest = Math.max(longest, ...events.filter(e => e.type === 'cleared').map(e => e.step)); }, luck));
    chains.push(longest);
  }
  const wins = ends.filter(end => end.status === 'won'), rate = wins.length / games;
  gaps.push(rate - target);
  threes.push(wins.filter(end => end.stars === 3).length / games);
  console.log([
    String(n).padStart(5), percent(target), percent(rate), percent(rate - target), String(def.moveLimit).padStart(5),
    mean(wins.map(end => end.movesLeft)).toFixed(1).padStart(5), mean(chains).toFixed(1).padStart(5),
    [1, 2, 3].map(s => percent(mean(wins.map(end => Number(end.stars === s))))).join(''),
    `  ${def.goals.map(g => g.kind || g.type).join('+')} ${[...new Set(startLevel(def, 1).blockers.filter(Boolean).map(b => b.type))].join('+')}`,
  ].join(' '));
}
const far = gaps.filter(gap => Math.abs(gap) > NEAR).length;
console.log(`average gap ${percent(mean(gaps.map(Math.abs))).trim()}; ${far} of ${gaps.length} levels more than ${percent(NEAR).trim()} from their target`);
const wanted = threes.map((_, i) => targetThreeStars(from + i));
console.log(`three stars on ${percent(mean(threes)).trim()} of all tries; the target is ${percent(mean(wanted)).trim()}`);
