// The turning tide: at each Full Moon the whole board flows the other way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOON } from '../../js/config.js';
import { canTurn, turnedFlow } from '../../js/core/flow.js';
import { play } from '../../js/core/play.js';
import { parseLayout } from '../../js/levels/layout.js';
import { FLOWING, LOOKING_GLASS, SHAPES } from '../../js/levels/shapes.js';
import { draw, ofType } from './helpers.js';

const swap = (state, a, b) => play(state, { type: 'swap', a, b });
const ROWS = ['cpua', 'uapc', 'cpua', 'mmcm']; // swapping 14 and 15 lines up three moons
const NEARLY = MOON.cycle - 2; // one move short of the Full Moon

test('every lane of a board that can turn runs back the way it came, and turning twice changes nothing', () => {
  const shapes = [...SHAPES, ...FLOWING, ...LOOKING_GLASS].map(shape => parseLayout(shape)).filter(canTurn);
  assert.ok(shapes.length > SHAPES.length + 5, `${shapes.length} boards can`);
  const inOrder = lanes => lanes.map(lane => lane.join()).sort();
  for (const layout of shapes) {
    const back = turnedFlow(layout);
    assert.deepEqual(inOrder(back.lanes), inOrder(layout.flow.lanes.map(lane => lane.toReversed())));
    assert.deepEqual(turnedFlow({ ...layout, flow: back }), layout.flow);
  }
});

test('lanes that end against each other, or a board that already meets there, can’t turn', () => {
  assert.ok(!canTurn(draw(['cpua'], { arrows: ['>><<'] })));
  assert.ok(canTurn(draw(['cpua'], { arrows: ['<<>>'] })) === true);
});

test('the tide turns as the moon comes full, and the next pieces come in from the other side', () => {
  const start = draw(ROWS, { moonDial: true, moon: NEARLY, tide: true }), { state, events } = swap(start, 14, 15);
  const types = events.map(event => event.type);
  assert.ok(types.indexOf('tideTurned') > types.lastIndexOf('spawned'), 'after everything has landed');
  assert.deepEqual([state.flow, state.ebb], [start.ebb, start.flow]);
  const { events: next } = play(state, { type: 'athame', at: 1 });
  const [{ pieces: [piece] }] = ofType(next, 'spawned');
  assert.equal(piece.entrance, 13, 'at the foot of the column');
  assert.deepEqual(ofType(next, 'fell')[0].falls.map(({ from, path }) => [from, ...path]), [[5, 1], [9, 5], [13, 9]], 'and the rest rise');
});

test('it turns only as the moon comes full, and only where there is a tide', () => {
  const turns = options => ofType(swap(draw(ROWS, { moonDial: true, ...options }), 14, 15).events, 'tideTurned').length;
  assert.equal(turns({ moon: NEARLY, tide: true }), 1);
  assert.equal(turns({ moon: NEARLY }), 0);
  assert.equal(turns({ moon: 2, tide: true }), 0);
  assert.equal(turns({ moon: NEARLY + 1, tide: true }), 0, 'not again on the Full Moon’s own move');
});

test('the Moon Charm turns the tide too', () => {
  const { state, events } = play(draw(ROWS, { moonDial: true, moon: 1, tide: true }), { type: 'moonCharm' });
  assert.equal(ofType(events, 'tideTurned').length, 1);
  assert.equal(state.flow.headings[0], '^');
});

test('a gap that nothing could fall into fills when the tide turns', () => {
  const rows = ['cpua', 'uapc', 'cpua', 'uapc', 'mmcm'].map((row, r) => (r === 3 ? ` ${row.slice(1)}` : row));
  const state = draw(rows, { moonDial: true, moon: 1, tide: true, blockers: { 8: 'tombstone' } });
  state.pieces[8] = null;
  state.flow = { ...state.flow, slides: state.flow.slides.map(() => []) }; // as if nothing were beside it
  const { state: after } = play(state, { type: 'moonCharm' });
  assert.ok(after.pieces[12]);
});

test('a win comes before the turn of the tide', () => {
  const { events } = swap(draw(ROWS, { moonDial: true, moon: NEARLY, tide: true, goals: [{ type: 'collect', kind: 'moon', left: 3 }] }), 14, 15);
  assert.equal(ofType(events, 'won').length, 1);
  assert.equal(ofType(events, 'tideTurned').length, 0);
});

test('a ghost keeps off both ends of a lane where the tide turns, as pieces will come in there', () => {
  const ends = tide => Array.from({ length: 40 }, (_, seed) => {
    const start = draw(['cpua', 'uapc', 'cpua', 'uap ', 'mmcm'], { blockers: { 15: 'ghost' }, moonDial: true, tide, seed: seed + 1 });
    return swap(start, 18, 19).state.blockers.findIndex(blocker => blocker?.type === 'ghost');
  }).filter(at => at >= 16);
  assert.ok(ends(false).length > 0, 'elsewhere it may stop at the end of one');
  assert.deepEqual(ends(true), []);
});

test('moon gates open before the tide turns, so new pieces are never shut out', () => {
  const start = draw(['cpua', 'mmcm', 'cpua', 'u  c'], { blockers: { 13: 'gate', 14: 'gate' }, moonDial: true, moon: NEARLY, tide: true });
  const { state, events } = swap(start, 6, 7), types = events.map(event => event.type);
  assert.ok(types.includes('opened') && types.indexOf('opened') < types.indexOf('tideTurned'));
  assert.ok(state.pieces.every(Boolean) && !state.blockers.some(Boolean));
});
