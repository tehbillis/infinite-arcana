// Boards whose blockers shut everything past them out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD } from '../../js/config.js';
import { openCells } from '../../js/core/board.js';
import { legalMoves } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { createRng } from '../../js/core/rng.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { draw, ofType } from './helpers.js';

const athame = (state, at) => play(state, { type: 'athame', at });
const gaps = state => openCells(state).filter(i => !state.pieces[i] && !state.blockers[i]);
const arrivals = events => ofType(events, 'spawned')[0].pieces.map(p => [p.past, p.entrance, p.height, ...p.path]);
const walled = cells => Object.fromEntries(cells.map(i => [i, 'tombstone']));

test('a small gap behind a wall is left for the player to open', () => {
  const { state, events } = athame(draw(['cpua', '    ', 'uapc', 'cpua'], { blockers: walled([4, 5, 6, 7]) }), 13);
  assert.deepEqual(gaps(state), [9]);
  assert.deepEqual(ofType(events, 'spawned'), []);
});

test('once too much is sealed off, new pieces come in just past the wall', () => {
  const { state, events } = athame(draw(['cpua', '    ', ' apc', 'c ua'], { blockers: walled([4, 5, 6, 7]) }), 15);
  assert.deepEqual(gaps(state), []);
  assert.deepEqual(arrivals(events).sort((a, b) => a[1] - b[1]), [[4, 8, 1, 8], [5, 9, 1, 9], [7, 11, 1, 11]], 'each from the blocker before it, after the rest have fallen');
  assert.deepEqual([4, 5, 6, 7].map(i => state.blockers[i].type), Array(4).fill('tombstone'), 'and the wall still stands');
});

test('pieces that come in the usual way have nothing to come past', () => {
  assert.deepEqual(arrivals(athame(draw(['cpua', 'uapc', 'cpua']), 4).events), [[null, 0, 1, 0]]);
});

test('past a wall they follow the lane from there, starting with the corner they come in by', () => {
  // Pieces slide round the wall at 5, but nothing reaches 12 and 13 past the one at 8.
  const rows = ['cp..', 'u ..', '    ', '    '], arrows = ['vv..', 'vv..', 'v>>>', '>>>>'];
  const { state, events } = athame(draw(rows, { arrows, blockers: walled([5, 8]) }), 0);
  assert.deepEqual(gaps(state), []);
  assert.deepEqual(arrivals(events).filter(([past]) => past !== null), [[8, 12, 1, 12, 13], [8, 12, 2, 12]]);
});

test('past a wall in front of a mirror they come out of the other one', () => {
  const { state, events } = athame(draw(['cp.x', 'ua. ', 'pc. ', ' e. ', 'Xp. '], { blockers: walled([12]) }), 0);
  assert.deepEqual(gaps(state), []);
  assert.deepEqual(arrivals(events), [[null, 0, 1, 0], [12, 7, 1, 19], [12, 7, 2, 15], [12, 7, 3, 11], [12, 7, 4, 7]]);
});

// Levels that used to lose most of their boards: winding ones with few ways in.
for (const n of [359, 494]) {
  test(`level ${n} never stays mostly empty`, () => {
    const rng = createRng(n);
    for (let game = 0; game < 4; game++) {
      let state = startLevel(level(n), game + 1);
      while (state.status === 'playing') {
        state = play(state, { type: 'swap', ...rng.pick(legalMoves(state)) }).state;
        assert.ok(gaps(state).length <= openCells(state).length * BOARD.mostSealed, `${gaps(state).length} gaps after move ${state.moves}`);
      }
    }
  });
}
