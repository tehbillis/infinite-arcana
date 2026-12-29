import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../../js/config.js';
import { cellAt, colOf, openCells, rowOf } from '../../js/core/board.js';
import { HEADINGS, isFlowing, turnsIn } from '../../js/core/flow.js';
import { findGroups } from '../../js/core/matching.js';
import { legalMoves } from '../../js/core/moves.js';
import { createGame, play } from '../../js/core/play.js';
import { createRng } from '../../js/core/rng.js';
import { parseLayout } from '../../js/levels/layout.js';
import { FLOWING, LOOKING_GLASS, SHAPES, mirrored } from '../../js/levels/shapes.js';
import { draw, ofType } from './helpers.js';

const swap = (state, a, b) => play(state, { type: 'swap', a, b });

// Falls down the left two columns, then turns right along the bottom two rows.
const BEND = ['vv..', 'vv..', 'v>>>', '>>>>'];

test('on an ordinary board every column is a lane, passing over gaps', () => {
  const { lanes } = draw(['cpu', 'm.a', 'cpu']).flow;
  assert.deepEqual(lanes.map(lane => [...lane]).sort((a, b) => a[0] - b[0]), [[0, 3, 6], [1, 7], [2, 5, 8]]);
});

test('lanes turn corners', () => {
  const { flow } = draw(['cp..', 'mu..', 'cpua', 'uapc'], { arrows: BEND });
  assert.deepEqual(flow.lanes, [[0, 4, 8, 12, 13, 14, 15], [1, 5, 9, 10, 11]]);
  assert.equal(turnsIn(flow), 1);
});

test('pieces follow a lane round its corner, and new ones come in at its start', () => {
  // Swapping 11 and 15 lines up three moons along the bottom row.
  const { events } = swap(draw(['cp..', 'eu..', 'cpum', 'ammc'], { arrows: BEND }), 11, 15);
  const [{ falls }] = ofType(events, 'fell'), [{ pieces }] = ofType(events, 'spawned');
  assert.deepEqual(falls.map(f => [f.from, ...f.path]), [[12, 15], [8, 12, 14], [4, 12, 13], [0, 12]], 'the corner is on the way');
  assert.deepEqual(pieces.map(p => [p.entrance, p.height, ...p.path]), [[0, 1, 8], [0, 2, 4], [0, 3, 0]]);
});

test('a familiar goes home at the end of its lane, not the bottom of the board', () => {
  const options = { arrows: BEND, familiars: [14], goals: [{ type: 'familiars', left: 1 }] };
  const { state, events } = play(draw(['cp..', 'eu..', 'cpum', 'amec'], options), { type: 'athame', at: 15 });
  assert.deepEqual(ofType(events, 'wentHome')[0].familiars.map(f => f.index), [15]);
  assert.equal(state.status, 'won');
});

test('beneath a blocker, pieces slide in from the lane beside', () => {
  const rows = ['cpua', 'uapc', 'mcpu'], arrows = ['>>>>', '>>>>', '>>>>'];
  const state = draw(rows, { arrows, blockers: { 5: 'thorns' } });
  const { state: after } = play(state, { type: 'athame', at: 6 });
  assert.ok(after.pieces[6], 'the cell past the thorns filled');
  assert.equal(after.pieces[5].id, state.pieces[5].id);
});

test('a flow that goes in a circle, or joins two lanes, is refused', () => {
  assert.throws(() => draw(['cp', 'ua'], { arrows: ['>v', '^<'] }), /Bad flow/);
  assert.throws(() => draw(['cp', 'ua'], { arrows: ['>v', '>>'] }), /Bad flow/);
});

test('lanes that meet head on both end there', () => {
  assert.deepEqual(draw(['cpua'], { arrows: ['>><<'] }).flow.lanes, [[0, 1], [3, 2]]);
});

// The left lane runs into the mirror at its foot and on down the right one.
const MIRRORS = ['cp.x', 'uauc', 'pcpm', 'aeua', 'Xpcm'];

test('what runs into one mirror comes out of the other', () => {
  const { flow } = draw(MIRRORS);
  assert.deepEqual(flow.lanes, [[0, 4, 8, 12, 7, 11, 15, 19], [1, 5, 9, 13, 17], [6, 10, 14, 18]]);
  assert.deepEqual(flow.mirrors, [{ into: 16, out: 3, from: 12, to: 7 }]);
  assert.equal(turnsIn(flow), 0, 'it is no corner');
  assert.ok(isFlowing(flow), 'though everything falls');
});

test('clearing below one mirror brings pieces through the pair, with both on their path', () => {
  const { events } = play(draw(MIRRORS), { type: 'athame', at: 19 });
  const [{ falls }] = ofType(events, 'fell'), [{ pieces }] = ofType(events, 'spawned');
  assert.deepEqual(falls.map(f => [f.from, ...f.path]), [[15, 19], [11, 15], [7, 11], [12, 16, 3, 7], [8, 12], [4, 8], [0, 4]]);
  assert.deepEqual(pieces.map(p => [p.entrance, ...p.path]), [[0, 0]], 'new ones come in only where the first lane starts');
});

test('a familiar goes through the mirrors and home at the end of the second lane', () => {
  const goals = [{ type: 'familiars', left: 1 }], options = { familiars: [12], goals };
  let state = draw(MIRRORS, options);
  for (let hit = 0; hit < 4; hit++) {
    assert.equal(state.status, 'playing');
    state = play(state, { type: 'athame', at: 19 }).state;
  }
  assert.equal(state.status, 'won');
});

test('a mirror needs its twin, and one lane each to take from and give to', () => {
  assert.throws(() => parseLayout(['v', 'X']), /on its own/);
  assert.throws(() => parseLayout(['vx', 'Xv', '^.']), /Bad flow/, 'two lanes run into one');
  assert.throws(() => parseLayout(['vx', 'X.']), /Bad flow/, 'the other leads nowhere');
  assert.throws(() => parseLayout(['x', 'v', 'X']), /circle/, 'it feeds itself');
});

const BOTH_WAYS = [...FLOWING, ...LOOKING_GLASS].flatMap(shape => [shape, mirrored(shape)]);

test('every flowing shape brings pieces in from outside it and reaches every cell', () => {
  for (const shape of BOTH_WAYS) {
    const layout = parseLayout(shape), { lanes, headings } = layout.flow, name = shape.join('/');
    assert.ok(layout.cols <= 8 && layout.rows <= 9, name);
    assert.deepEqual(lanes.flat().sort((a, b) => a - b), openCells(layout), name);
    for (const [entrance] of lanes) {
      const [dc, dr] = HEADINGS[headings[entrance]];
      assert.equal(cellAt(layout, colOf(layout, entrance) - dc, rowOf(layout, entrance) - dr), -1, `${name}: ${entrance} comes in from outside`);
    }
  }
});

test('the flowing shapes run from no turns to several, and none is there twice', () => {
  const turns = FLOWING.map(shape => turnsIn(parseLayout(shape).flow));
  for (const count of [0, 1, 2, 3, 4]) assert.ok(turns.includes(count), `${count} turns`);
  const names = FLOWING.map(shape => shape.join('/'));
  assert.equal(new Set(names).size, names.length);
});

test('the boards with mirrors have one pair to four, and use each mirror once', () => {
  const counts = LOOKING_GLASS.map(shape => parseLayout(shape).flow.mirrors.length);
  assert.deepEqual([...new Set(counts)], [1, 2, 3, 4], 'fewest first');
});

test('hundreds of random moves leave every flowing board sound', () => {
  for (const [n, shape] of BOTH_WAYS.entries()) {
    for (let seed = 1; seed <= 6; seed++) {
      const options = { layout: parseLayout(shape), kinds: KINDS.slice(0, 4 + (seed % 3)), boardSeed: seed, fallSeed: seed };
      let state = createGame(options), twin = createGame(options);
      const choose = createRng(seed * 31 + n);
      for (let move = 0; move < 14; move++) {
        const legal = legalMoves(state);
        assert.ok(legal.length, 'a legal move exists');
        const action = { type: 'swap', ...choose.pick(legal) };
        const result = play(state, action);
        twin = play(twin, action).state;
        state = result.state;
        assert.equal(findGroups(state).length, 0, 'no match left uncleared');
        state.open.forEach((open, i) => assert.equal(!!state.pieces[i], open, `${shape.join('/')}: cell ${i}`));
        assert.equal(new Set(state.pieces.filter(Boolean).map(p => p.id)).size, openCells(state).length, 'ids are unique');
      }
      assert.deepEqual(state, twin);
    }
  }
});

globalThis.matchMedia ||= () => ({ matches: false }); // lanes.js asks about motion
const { BEAM, beamsOf, stretches } = await import('../../js/view/lanes.js');

test('moonbeams come in waves, with quiet between them on every shape', () => {
  for (const shape of BOTH_WAYS) {
    const wave = Math.max(...beamsOf(parseLayout(shape)).map(beam => beam.wait)) + BEAM.sweep;
    assert.ok(wave < BEAM.every * 0.75, `${Math.round(wave)} ms of ${BEAM.every} on ${shape.join('/')}`);
  }
});

test('a lane is drawn in one ribbon only where its cells touch, never across a gap or a mirror', () => {
  assert.deepEqual(stretches(draw(['cpu', 'm.a', 'cpu']), [1, 7]), [[1], [7]]);
  for (const layout of [...SHAPES, ...FLOWING, ...LOOKING_GLASS].map(shape => parseLayout(shape))) {
    for (const lane of layout.flow.lanes) {
      const ribbons = stretches(layout, lane);
      assert.deepEqual(ribbons.flat(), lane, 'every cell once, in order');
      for (const ribbon of ribbons) {
        for (const [at, i] of ribbon.slice(1).entries()) {
          const before = ribbon[at];
          assert.equal(Math.abs(colOf(layout, i) - colOf(layout, before)) + Math.abs(rowOf(layout, i) - rowOf(layout, before)), 1);
        }
      }
    }
  }
});
