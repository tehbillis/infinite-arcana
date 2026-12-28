import test from 'node:test';
import assert from 'node:assert/strict';
import { FEEL } from '../../js/config.js';
import { findGroups } from '../../js/core/matching.js';
import { legalMoves } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { createRng } from '../../js/core/rng.js';
import { specialFor } from '../../js/core/specials.js';
import { bestTargets } from '../../js/core/worth.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { blastTimes, flightTime } from '../../js/view/blastTimes.js';
import { clearedCells, draw, firstClear, madeSpecials, ofType } from './helpers.js';

// No match anywhere, whatever is swapped: three kinds would repeat along a line.
const QUIET = ['mcpuae', 'uaemcp', 'cpmaeu', 'aeucpm', 'pmceua', 'euapmc'];
const quiet = options => draw(QUIET, { squares: true, ...options });
const earned = rows => findGroups(draw(rows, { squares: true })).map(g => specialFor(g, false));
const swap = (state, a, b) => play(state, { type: 'swap', a, b });

test('four in a square leave a Raven, and only once ravens are met', () => {
  assert.deepEqual(earned(['mm', 'mm']), ['raven']);
  assert.deepEqual(earned(['mmm', 'mmc']), ['raven'], 'a square with a line of three');
  assert.deepEqual(earned(['mmm', 'mmm']), ['raven'], 'two squares that overlap make one');
  assert.equal(findGroups(draw(['mm', 'mm'])).length, 0);
});

test('a longer line or a corner still makes its own special', () => {
  assert.deepEqual(earned(['mmmm', 'mmcp']), ['cometRow']);
  assert.deepEqual(earned(['mmm', 'mmc', 'mcp']), ['bomb']);
  assert.deepEqual(earned(['mmmmm', 'mmcpc']), ['prism']);
});

test('a swap that makes a square is a move, and leaves the Raven where the player moved', () => {
  const ready = draw(['mmpu', 'mcae', 'pmcu'], { squares: true });
  const turn = swap(ready, 9, 5);
  assert.deepEqual(clearedCells(firstClear(turn.events)), [0, 1, 4, 5]);
  assert.deepEqual(madeSpecials(ofType(turn.events, 'made')[0]), ['raven']);
  assert.equal(ofType(turn.events, 'made')[0].pieces[0].index, 5);
  assert.equal(swap({ ...ready, squares: false }, 9, 5).events[0].type, 'rejected');
});

test('a Raven clears what is beside it, then flies to what helps most', () => {
  const state = quiet({ specials: { 14: 'raven' }, seals: { 35: 1 }, goals: [{ type: 'seals', left: 1 }] });
  const { events } = swap(state, 14, 15), [blast] = firstClear(events).blasts;
  assert.equal(blast.effect, 'raven');
  assert.deepEqual([...blast.cells].sort((a, b) => a - b), [9, 14, 15, 16, 21]);
  assert.deepEqual(blast.flights, [{ to: 35, cells: [35], carries: null }]);
  assert.equal(firstClear(events).seals[0].index, 35);
});

test('it breaks an obstacle by landing on it, and never lands on a familiar', () => {
  const { events, state } = swap(quiet({ specials: { 14: 'raven' }, blockers: { 5: 'tombstone' } }), 14, 15);
  assert.equal(firstClear(events).blockers[0].index, 5);
  assert.equal(state.blockers[5], null);
  const board = quiet({ familiars: [0, 1, 2, 3, 4, 5] });
  for (let seed = 0; seed < 30; seed++) assert.ok(bestTargets(board, 3, [], createRng(seed).pick).every(i => i > 5));
});

test('a Raven never lands on another special, whatever lies under it', () => {
  const specials = { 0: 'bomb', 7: 'cometRow', 20: 'prism', 35: 'raven' }, board = quiet({ specials, seals: { 20: 1 }, goals: [{ type: 'seals', left: 1 }] });
  for (let seed = 0; seed < 30; seed++) assert.ok(bestTargets(board, 32, [], createRng(seed).pick).every(i => !specials[i]));
});

test('ravens never share a landing place', () => {
  const targets = bestTargets(quiet({ blockers: { 5: 'tombstone' } }), 8, [0, 1], createRng(3).pick);
  assert.equal(new Set(targets).size, 8);
  assert.equal(targets[0], 5);
  assert.ok(!targets.includes(0) && !targets.includes(1));
  assert.equal(bestTargets(quiet(), 99, [], createRng(1).pick).length, 36, 'and there may be fewer places than ravens');
});

test('the four pairings', () => {
  const pair = other => {
    const { events } = swap(quiet({ specials: { 14: 'raven', 15: other }, blockers: { 5: 'tombstone' } }), 14, 15);
    return { events, blast: firstClear(events).blasts[0] };
  };
  const comet = pair('cometCol').blast.flights, bomb = pair('bomb').blast.flights, two = pair('raven').blast.flights;
  assert.deepEqual([comet.length, comet[0].carries, comet[0].cells.length], [1, 'cometCol', 6]);
  assert.deepEqual([bomb.length, bomb[0].carries], [1, 'bomb']);
  assert.ok(bomb[0].cells.includes(5), 'its blast reaches the tombstone');
  assert.equal(two.length, 3);
  const { events } = pair('prism'), turned = ofType(events, 'transformed')[0].pieces;
  assert.ok(turned.length >= 5 && turned.every(({ piece }) => piece.special === 'raven'));
  assert.equal(firstClear(events).blasts.filter(({ effect }) => effect === 'raven').length, turned.length + 1, 'with the one that was swapped');
});

test('what a Raven lands on goes when it lands', () => {
  const flights = [{ to: 9, cells: [9, 8], carries: 'bomb' }];
  const { cellTimes } = blastTimes({ cells: [0, 1, 8, 9].map(index => ({ index })), blasts: [{ index: 0, cells: [0, 1], flights }] }, 10);
  assert.equal(cellTimes.get(9), FEEL.fuse + flightTime(0, 9, 10));
  assert.ok(cellTimes.get(8) > cellTimes.get(9) && cellTimes.get(1) < cellTimes.get(9));
});

test('squares count from level 14, and thousands of moves there leave a sound board', () => {
  assert.ok(!level(13).squares && !level(5).squares && level(14).squares);
  const rng = createRng(5);
  let made = 0;
  for (const n of [14, 27, 41, 60, 90]) {
    let state = { ...startLevel(level(n), 1), movesLeft: 1000, goals: [{ type: 'collect', kind: level(n).kinds[0], left: 1e6, total: 1e6 }] };
    for (let turn = 0; turn < 150; turn++) {
      const { state: after, events } = play(state, { type: 'swap', ...rng.pick(legalMoves(state)) });
      made += ofType(events, 'made').flatMap(madeSpecials).filter(special => special === 'raven').length;
      assert.equal(findGroups(after).length, 0);
      for (const { pieces } of ofType(events, 'made')) assert.equal(new Set(pieces.map(({ index }) => index)).size, pieces.length);
      assert.ok(after.open.every((open, i) => !open || after.pieces[i] || after.blockers[i] || state.blockers.some(Boolean)));
      state = after;
    }
  }
  assert.ok(made > 50, `${made} ravens`);
});
