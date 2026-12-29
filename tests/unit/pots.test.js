// Bubbling pots: four cells wide, fed by matches, and glad to burst.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cornersOf } from '../../js/core/blockers.js';
import { play } from '../../js/core/play.js';
import { goalValue, hitValue } from '../../js/core/worth.js';
import { opensAt } from '../../js/levels/introductions.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { clearedCells, draw, ofType } from './helpers.js';

const potAt = (first, cols) => Object.fromEntries([first, first + 1, first + cols, first + cols + 1].map((cell, corner) => [cell, ['pot', null, corner]]));
const swap = (state, a, b) => play(state, { type: 'swap', a, b });
// Swapping 2 and 7 lines up potions on 5, 6 and 7, along the top of the pot.
const ROWS = ['umpau', 'ppcea', 'm  ce', 'c  um', 'uemac'];
const board = (layers = 4) => {
  const state = draw(ROWS, { blockers: potAt(11, 5) });
  for (const blocker of state.blockers) if (blocker) blocker.layers = layers;
  return state;
};

test('a match that touches a pot along two of its cells feeds it once', () => {
  const [{ blockers }] = ofType(swap(board(), 2, 7).events, 'cleared');
  assert.deepEqual(blockers.map(({ type, layers, cells }) => [type, layers, cells]), [['pot', 3, [11, 12, 16, 17]]]);
});

test('a piece cleared by a blast beside a pot doesn’t feed it', () => {
  const { state, events } = play(board(), { type: 'athame', at: 6 });
  assert.deepEqual(ofType(events, 'cleared')[0].blockers, []);
  assert.deepEqual([11, 12, 16, 17].map(i => state.blockers[i].corner), [0, 1, 2, 3]);
});

test('a full pot bursts along both its rows and both its columns before anything falls', () => {
  const { state, events } = play(board(1), { type: 'athame', at: 17 }), types = events.map(event => event.type);
  const [fed, burst] = ofType(events, 'cleared');
  assert.deepEqual(fed.blockers.map(({ layers }) => layers), [0]);
  assert.deepEqual(burst.blasts.map(({ index, effect }) => [index, effect]), [[11, 'pot']]);
  assert.deepEqual(clearedCells(burst), [1, 2, 6, 7, 10, 13, 14, 15, 18, 19, 21, 22]);
  assert.ok(types.indexOf('fell') > types.indexOf('cleared', types.indexOf('cleared') + 1));
  assert.ok(state.pieces.every(Boolean) && !state.blockers.some(Boolean), 'and its cells are free');
});

test('one burst can fill the next pot, and each bursts once', () => {
  const start = draw(['  cpu  ', '  uap  ', 'cpuapcu'], { blockers: { ...potAt(0, 7), ...potAt(5, 7) } });
  for (const blocker of start.blockers) if (blocker) blocker.layers = 1;
  const bursts = ofType(play(start, { type: 'athame', at: 0 }).events, 'cleared').flatMap(({ blasts }) => blasts).filter(({ effect }) => effect === 'pot');
  assert.deepEqual(bursts.map(({ index }) => index), [0, 5]);
});

test('a blast feeds a pot once however much of it is hit', () => {
  const [{ blockers }] = ofType(play(board(), { type: 'broom', at: 10 }).events, 'cleared');
  assert.deepEqual(blockers.map(({ layers }) => layers), [3]);
});

test('hints count a pot once, and like it best when it is about to burst', () => {
  assert.equal(goalValue(board(), [6, 7]), hitValue(board(), 11));
  assert.ok(hitValue(board(1), 16) > hitValue(board(2), 16) * 3);
});

test('part of a pot is no pot', () => {
  assert.throws(() => cornersOf(['pot', 'pot', 'pot', null], 2), /part of a pot/);
  assert.throws(() => cornersOf([null, 'pot', 'pot', 'pot', 'pot', null], 2), /part of a pot/);
  assert.deepEqual([...cornersOf([null, 'pot', 'pot', null, 'pot', 'pot'], 3)], [[1, 0], [2, 1], [4, 2], [5, 3]]);
});

test('levels have one pot or two, never over the way in or right by a mirror', () => {
  const counts = new Set();
  for (let n = opensAt('pot'); n <= 300; n++) {
    const state = startLevel(level(n), 1), corners = state.blockers.filter(blocker => blocker?.type === 'pot').map(({ corner }) => corner);
    if (!corners.length) continue;
    counts.add(corners.length / 4);
    for (const flow of [state.flow, state.ebb]) for (const [first] of flow?.lanes || []) assert.notEqual(state.blockers[first]?.type, 'pot', `level ${n}`);
    for (const { from, to } of state.flow.mirrors) for (const cell of [from, to]) assert.notEqual(state.blockers[cell]?.type, 'pot', `level ${n}`);
  }
  assert.deepEqual([...counts].sort(), [1, 2]);
});
