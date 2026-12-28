import test from 'node:test';
import assert from 'node:assert/strict';
import { MOON, SCORE } from '../../js/config.js';
import { play } from '../../js/core/play.js';
import { legalMoves } from '../../js/core/moves.js';
import { hitValue } from '../../js/core/worth.js';
import { familiarsHome } from '../../js/core/goals.js';
import { findGroups } from '../../js/core/matching.js';
import { createRng } from '../../js/core/rng.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { clearedCells, draw, firstClear, ofType } from './helpers.js';

const swap = (state, a, b) => play(state, { type: 'swap', a, b });
// Swapping 6 and 7 matches 4, 5 and 6.
const ROWS = ['cpua', 'mmcm', 'cpua', 'uapc'];

test('a thorned piece cannot be swapped, and matching it frees the cell', () => {
  assert.equal(swap(draw(ROWS, { blockers: { 7: 'thorns' } }), 6, 7).events[0].type, 'rejected');
  const { state, events } = swap(draw(ROWS, { blockers: { 5: 'thorns' } }), 6, 7);
  assert.deepEqual(clearedCells(firstClear(events)), [4, 5, 6]);
  assert.deepEqual(firstClear(events).blockers, [{ index: 5, type: 'thorns', layers: 0 }]);
  assert.equal(state.blockers[5], null);
});

test('a thorned piece does not fall, and pieces stop above it', () => {
  const { events } = swap(draw(['cpua', 'uapc', 'mmcm', 'cpua'], { blockers: { 5: 'thorns' } }), 10, 11);
  const moved = ofType(events, 'fell')[0].falls;
  assert.ok(!moved.some(f => f.from === 5 || f.from === 1), 'it holds, and holds up what is above');
});

test('a tombstone crumbles when a match is made beside it', () => {
  const { state, events } = swap(draw(['cpua', 'mmcm', 'cp a', 'uapc'], { blockers: { 10: 'tombstone' } }), 6, 7);
  assert.deepEqual(firstClear(events).blockers, [{ index: 10, type: 'tombstone', layers: 0 }]);
  assert.ok(state.pieces[10], 'the freed cell fills');
});

test('a shell takes two matches, and keeps its piece until then', () => {
  const start = draw(ROWS, { blockers: { 9: 'shell' } });
  const { state, events } = swap(start, 6, 7);
  assert.deepEqual(firstClear(events).blockers, [{ index: 9, type: 'shell', layers: 1 }]);
  assert.equal(state.pieces[9].id, start.pieces[9].id);
  start.blockers[9].layers = 1;
  assert.equal(firstClear(swap(start, 6, 7).events).blockers[0].layers, 0);
});

test('a piece in a shell cannot be matched', () => {
  assert.equal(findGroups(draw(['mmm'], { blockers: { 1: 'shell' } })).length, 0);
  assert.equal(findGroups(draw(['mmm'], { blockers: { 1: 'thorns' } })).length, 1);
});

test('nightshade creeps after a move that spares it, and not after one that cuts it', () => {
  const spared = swap(draw(['cpua', 'mmcm', 'cpua', 'uap '], { blockers: { 15: 'nightshade' } }), 6, 7);
  const [crept] = ofType(spared.events, 'crept');
  assert.ok(crept && spared.state.blockers[crept.to].type === 'nightshade');
  assert.equal(spared.state.pieces[crept.to], null);
  const cut = swap(draw(['cpua', 'mmcm', 'c ua', 'uapc'], { blockers: { 9: 'nightshade' } }), 6, 7);
  assert.equal(ofType(cut.events, 'crept').length, 0);
});

test('powerups do not make nightshade creep, or use a move, or turn the moon', () => {
  const state = draw(['cpua', 'mmcm', 'cpua', 'uap '], { blockers: { 15: 'nightshade' }, moonDial: true });
  const { state: after, events } = play(state, { type: 'athame', at: 0 });
  assert.equal(ofType(events, 'crept').length, 0);
  assert.equal(after.movesLeft, state.movesLeft);
  assert.equal(after.moon, state.moon);
});

test('the Athame removes a piece, breaks a layer, and leaves familiars alone', () => {
  const state = draw(ROWS, { blockers: { 9: 'shell' }, familiars: [2] });
  assert.deepEqual(clearedCells(firstClear(play(state, { type: 'athame', at: 0 }).events)), [0]);
  assert.equal(firstClear(play(state, { type: 'athame', at: 9 }).events).blockers[0].layers, 1);
  assert.equal(play(state, { type: 'athame', at: 2 }).events[0].type, 'rejected');
});

test('the Broom sweeps a row, and the Cauldron moves pieces without losing any', () => {
  const state = draw(ROWS);
  assert.deepEqual(clearedCells(firstClear(play(state, { type: 'broom', at: 9 }).events)), [8, 9, 10, 11]);
  const { state: stirred } = play(state, { type: 'cauldron' });
  const ids = s => s.pieces.map(p => p.id).sort((a, b) => a - b);
  assert.deepEqual(ids(stirred), ids(state));
  assert.notDeepEqual(stirred.pieces, state.pieces);
});

test('a lantern opens for a match of its own kind beside it, or for any blast', () => {
  const board = kind => draw(ROWS, { blockers: { 9: ['lantern', kind] } });
  assert.deepEqual(firstClear(swap(board('moon'), 6, 7).events).blockers, [{ index: 9, type: 'lantern', layers: 0, kind: 'moon' }]);
  assert.deepEqual(firstClear(swap(board('eye'), 6, 7).events).blockers, []);
  assert.equal(firstClear(play(board('eye'), { type: 'athame', at: 9 }).events).blockers.length, 1);
  assert.equal(firstClear(play(board('eye'), { type: 'broom', at: 9 }).events).blockers.length, 1);
});

test('lanterns want only kinds the level deals, and are the same on every try', () => {
  const [one, two] = [1, 2].map(attempt => startLevel(level(51), attempt)), lanterns = one.blockers.filter(b => b?.type === 'lantern');
  assert.ok(lanterns.length >= 3 && lanterns.every(({ kind }) => one.kinds.includes(kind)));
  assert.deepEqual(one.blockers, two.blockers);
});

test('a ghost drifts to a cell beside it after a move, trading places with the piece there', () => {
  const start = draw(['cpuaep', 'mmcmuc', 'cpuaep', 'uape c', 'cpuaep'], { blockers: { 22: 'ghost' } });
  const { state, events } = swap(start, 8, 9);
  const [{ moves: [{ from, to, id }] }] = ofType(events, 'drifted');
  assert.equal(from, 22);
  assert.ok([16, 21, 23, 28].includes(to));
  assert.equal(state.blockers[to].type, 'ghost');
  assert.deepEqual([state.pieces[from].id, state.pieces[to]], [id, null]);
  assert.equal(ofType(play(start, { type: 'athame', at: 0 }).events, 'drifted').length, 0, 'a powerup is not a move');
});

test('a match beside a ghost catches it, before it can drift, and catching them all wins', () => {
  const board = () => draw(['cpua', 'mmcm', 'c ua', 'uapc'], { blockers: { 9: 'ghost' }, goals: [{ type: 'ghosts', left: 1 }] });
  const { state, events } = swap(board(), 6, 7);
  assert.deepEqual(firstClear(events).blockers, [{ index: 9, type: 'ghost', layers: 0 }]);
  assert.equal(state.status, 'won');
  assert.equal(ofType(events, 'drifted').length, 0);
});

test('nothing breaks a moon gate, and no raven is sent to one', () => {
  const board = draw(['cpua', 'mmcm', 'c  a', 'uapc'], { blockers: { 9: 'gate', 10: 'gate' } });
  assert.deepEqual(firstClear(swap(board, 6, 7).events).blockers, []);
  assert.deepEqual(firstClear(play(board, { type: 'broom', at: 9 }).events).blockers, []);
  assert.equal(play(board, { type: 'athame', at: 9 }).events[0].type, 'rejected');
  assert.equal(hitValue(board, 9), 0);
});

test('moon gates all open as the moon turns full, and stay open', () => {
  const at = moon => draw(['cpua', 'mmcm', 'cpua', 'u  c'], { blockers: { 13: 'gate', 14: 'gate' }, moonDial: true, moon });
  assert.equal(ofType(swap(at(4), 6, 7).events, 'opened').length, 0);
  const { state, events } = swap(at(MOON.cycle - 2), 6, 7);
  assert.deepEqual(ofType(events, 'opened')[0].cells, [13, 14]);
  assert.ok(state.pieces[13] && state.pieces[14] && !state.blockers[13], 'pieces run in');
  assert.equal(ofType(swap(at(MOON.cycle - 1), 6, 7).events, 'opened').length, 1, 'a level that begins under a Full Moon opens them too');
  assert.equal(ofType(play(at(2), { type: 'moonCharm' }).events, 'opened').length, 1, 'and so does the Moon Charm');
});

test('pieces slide in from the side beneath a blocker', () => {
  const state = draw(['cpua', 'uapc', 'mmcm', 'cpua'], { blockers: { 5: 'tombstone' } });
  state.pieces[5] = null;
  state.blockers[1] = { type: 'thorns', layers: 1 };
  const { state: after } = swap(state, 10, 11);
  assert.ok(after.pieces[9], 'the cell under the tombstone filled from beside it');
});

test('goals count down, and the level is won once the board settles', () => {
  const goals = [{ type: 'collect', kind: 'moon', left: 3 }, { type: 'seals', left: 1 }];
  const { state, events } = swap(draw(ROWS, { goals, seals: { 5: 1 }, movesLeft: 3 }), 6, 7);
  assert.equal(state.status, 'won');
  assert.ok(ofType(events, 'goalProgressed').length === 2);
  assert.ok(state.stars >= 1);
  assert.equal(ofType(events, 'transformed')[0].pieces.length, 2, 'the two spare moves join the finale');
  assert.equal(events.at(-1).type, 'settled');
  assert.equal(play(state, { type: 'swap', a: 0, b: 1 }).events[0].type, 'rejected');
});

test('every move left over adds to the score, however the finale goes', () => {
  const goals = [{ type: 'collect', kind: 'moon', left: 3 }];
  for (const left of [1, 4, 20]) {
    const { state, events } = swap(draw(ROWS, { goals, movesLeft: left + 1 }), 6, 7);
    const [won] = ofType(events, 'won'), cleared = ofType(events, 'cleared').reduce((sum, e) => sum + e.points, 0);
    assert.equal(won.movesLeft, left);
    assert.equal(won.points, left * SCORE.spareMove);
    assert.equal(state.score, cleared + won.points, 'the events add up to the score');
  }
});

test('a cascade on the last move can still win', () => {
  let won = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const goals = [{ type: 'collect', kind: 'moon', left: 4 }];
    const { state, events } = swap(draw(ROWS, { goals, movesLeft: 1, seed }), 6, 7);
    const step = events.filter(e => e.type === 'cleared').findIndex(e => e.cells.some(c => c.kind === 'moon' && !firstClear(events).cells.includes(c)));
    if (state.status === 'won') {
      won++;
      assert.ok(step > 0);
    } else assert.equal(state.status, 'lost');
  }
  assert.ok(won > 0);
});

test('running out of moves loses, and more moves carry on', () => {
  const { state } = swap(draw(ROWS, { goals: [{ type: 'collect', kind: 'moon', left: 90 }], movesLeft: 1 }), 6, 7);
  assert.equal(state.status, 'lost');
  const more = play(state, { type: 'moreMoves', count: 5 }).state;
  assert.deepEqual([more.status, more.movesLeft], ['playing', 5]);
  assert.equal(play(more, { type: 'moreMoves', count: 5 }).events[0].type, 'rejected');
});

test('a familiar goes home from the lowest cell of its column', () => {
  const goals = [{ type: 'familiars', left: 1 }];
  const { state, events } = swap(draw(['cpua', 'uapc', 'cpua', 'mmcm'], { familiars: [8], goals }), 14, 15);
  assert.deepEqual(ofType(events, 'wentHome')[0].familiars.map(f => f.index), [12]);
  assert.equal(state.status, 'won');
});

test('blasts pass over a familiar', () => {
  const state = draw(['cpua', 'uapc', 'cpua', 'uapc'], { familiars: [5] });
  const { events } = play(state, { type: 'broom', at: 4 });
  assert.deepEqual(clearedCells(firstClear(events)), [4, 6, 7]);
});

// Every open cell is filled unless nothing can reach it.
function assertFilled(state) {
  const { feeds, slides } = state.flow, free = c => state.pieces[c] && !state.blockers[c];
  state.open.forEach((open, i) => {
    if (!open) return assert.equal(state.pieces[i], null);
    if (state.pieces[i] || state.blockers[i]) return;
    assert.ok(!slides[i].some(free), 'nothing could slide in');
    assert.ok(feeds[i] >= 0 && !free(feeds[i]), 'nothing could run in');
  });
}

// The teaching levels, the first of each blocker, of flowing boards, of
// mirrors and of the tide, and a spread of the rest. The later Full Moons all flow.
const PLAYED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 22, 25, 28, 41, 60, 61, 71, 80, 91, 100, 111, 115, 131, 140, 153, 175, 180, 220, 260, 300];

function aPower(choose, state) {
  const type = choose.pick(['athame', 'broom', 'cauldron', 'moonCharm', 'wands', 'quill']), at = choose.below(state.open.length);
  return type === 'wands' ? { type, a: at, b: at + choose.pick([1, state.cols]) } : { type, at, down: !choose.below(2) };
}

test('levels hold together through hundreds of random turns', () => {
  for (const n of PLAYED) {
    for (let attempt = 1; attempt <= 9; attempt++) {
      const choose = createRng(n * 1000 + attempt);
      let state = startLevel({ ...level(n), moveLimit: 40 }, attempt), twin = state;
      assert.equal(findGroups(state).length, 0);
      while (state.status === 'playing') {
        const legal = legalMoves(state);
        assert.ok(legal.length, `level ${n} has a move`);
        const action = choose.below(8) ? { type: 'swap', ...choose.pick(legal) } : aPower(choose, state);
        const frozen = JSON.stringify(state);
        const result = play(state, action);
        assert.equal(JSON.stringify(state), frozen, 'the state passed in is untouched');
        twin = play(twin, action).state;
        state = result.state;
        assert.equal(findGroups(state).length, 0);
        assertFilled(state);
        for (const { moves } of ofType(result.events, 'drifted')) {
          assert.equal(new Set(moves.flatMap(({ from, to }) => [from, to])).size, moves.length * 2, 'no cell changes hands twice');
          assert.ok(moves.every(({ to }) => !state.flow.lanes.some(([first]) => first === to)), 'the start of every lane stays clear');
        }
        assert.equal(familiarsHome(state).length, 0, 'no familiar is left at the end of its lane');
      }
      assert.deepEqual(state, twin);
    }
  }
});
