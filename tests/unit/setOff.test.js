// Setting a special piece off where it stands, by tapping it twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { canSetOff } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { clearedCells, draw, firstClear, ofType } from './helpers.js';

const QUIET = ['mcpuae', 'uaemcp', 'cpmaeu', 'aeucpm', 'pmceua', 'euapmc'];
const quiet = options => draw(QUIET, { squares: true, ...options });
const setOff = (state, at) => play(state, { type: 'setOff', at });

test('each special does its own work where it stands, and uses a move', () => {
  const reach = { cometRow: [12, 13, 14, 15, 16, 17], cometCol: [2, 8, 14, 20, 26, 32], bomb: [7, 8, 9, 13, 14, 15, 19, 20, 21] };
  for (const [special, cells] of Object.entries(reach)) {
    const { state, events } = setOff(quiet({ specials: { 14: special } }), 14);
    assert.equal(events[0].type, 'setOff');
    assert.deepEqual(clearedCells(firstClear(events)), cells, special);
    assert.deepEqual([state.moves, state.movesLeft], [1, 49]);
  }
});

test('a Prism takes the kind there is most of', () => {
  const rows = ['mcpuae', 'uaemcp', 'cpmaeu', 'aeucpm', 'pmceua', 'euapem'], board = draw(rows, { specials: { 14: 'prism' } });
  const counts = Object.groupBy(board.pieces.filter(piece => piece.kind), piece => piece.kind), most = Math.max(...Object.values(counts).map(list => list.length));
  const { cells } = firstClear(setOff(board, 14).events), kinds = new Set(cells.map(cell => cell.kind).filter(Boolean));
  assert.equal(kinds.size, 1);
  assert.deepEqual([cells.length, counts[[...kinds][0]].length], [most + 1, most]);
});

test('a Raven bursts, then flies to what helps most', () => {
  const [blast] = firstClear(setOff(quiet({ specials: { 14: 'raven' }, seals: { 35: 1 }, goals: [{ type: 'seals', left: 1 }] }), 14).events).blasts;
  assert.deepEqual([...blast.cells].sort((a, b) => a - b), [8, 13, 14, 15, 20]);
  assert.deepEqual(blast.flights.map(({ to }) => to), [35]);
});

test('it turns the moon as any move does', () => {
  const { state, events } = setOff(quiet({ specials: { 14: 'bomb' }, moonDial: true, moon: 2 }), 14);
  assert.equal(state.moon, 3);
  assert.equal(ofType(events, 'moonTurned').length, 1);
});

test('only a special piece that is free and in play can be set off', () => {
  const board = quiet({ specials: { 14: 'bomb', 20: 'bomb' }, blockers: { 20: 'thorns' }, familiars: [0] });
  assert.deepEqual([14, 20, 0, 1].map(at => canSetOff(board, at)), [true, false, false, false]);
  for (const at of [20, 0, 1, -1]) {
    const { state, events } = setOff(board, at);
    assert.equal(events[0].type, 'rejected');
    assert.equal(state, board);
  }
  assert.equal(setOff({ ...board, status: 'lost' }, 14).events[0].type, 'rejected');
});
