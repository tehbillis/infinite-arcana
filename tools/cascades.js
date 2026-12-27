#!/usr/bin/env node
// How lively boards are with each number of kinds, with and without the moon dial.
//   npm run cascades [-- games]
import { KINDS } from '../js/config.js';
import { parseLayout } from '../js/levels/layout.js';
import { legalMoves } from '../js/core/moves.js';
import { createGame, play } from '../js/core/play.js';
import { createRng } from '../js/core/rng.js';

const games = Number(process.argv[2] || 200), MOVES = 32;
const layout = parseLayout(Array(9).fill('########'));

console.log('kinds  moon  legal moves  steps/move  5+ steps  longest  cleared/move  specials/move  reshuffles');
for (const count of [4, 5, 6]) {
  for (const moonDial of [false, true]) {
    const sum = { legal: 0, steps: 0, long: 0, longest: 0, cleared: 0, made: 0, shuffled: 0 };
    for (let seed = 1; seed <= games; seed++) {
      let state = createGame({ layout, kinds: KINDS.slice(0, count), boardSeed: seed, fallSeed: seed, moonDial });
      const choose = createRng(seed * 7919);
      for (let n = 0; n < MOVES; n++) {
        const legal = legalMoves(state);
        const result = play(state, { type: 'swap', ...choose.pick(legal) });
        const clears = result.events.filter(e => e.type === 'cleared');
        sum.legal += legal.length;
        sum.steps += clears.length;
        sum.long += clears.length >= 5 ? 1 : 0;
        sum.longest = Math.max(sum.longest, clears.length);
        sum.cleared += clears.reduce((n2, e) => n2 + e.cells.length, 0);
        sum.made += result.events.filter(e => e.type === 'made').reduce((n2, e) => n2 + e.pieces.length, 0);
        sum.shuffled += result.events.some(e => e.type === 'shuffled') ? 1 : 0;
        state = result.state;
      }
    }
    const total = games * MOVES, per = v => (v / total).toFixed(2);
    console.log([
      String(count).padEnd(5), (moonDial ? 'on' : 'off').padEnd(4), per(sum.legal).padStart(11), per(sum.steps).padStart(10),
      `${(100 * sum.long / total).toFixed(1)}%`.padStart(8), String(sum.longest).padStart(7), per(sum.cleared).padStart(12), per(sum.made).padStart(13), String(sum.shuffled).padStart(10),
    ].join('  '));
  }
}
