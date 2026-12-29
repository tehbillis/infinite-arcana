// The powerups that came later: the Moon Charm, the Crossed Wands, the Star
// Quill, the Broom swept downwards, and the charms a level can open with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isFullMoon } from '../../js/core/moon.js';
import { play } from '../../js/core/play.js';
import { newPlayer } from '../../js/economy/player.js';
import { isUnderway, recordAction } from '../../js/economy/journey.js';
import { openingPrice } from '../../js/economy/openings.js';
import { shownPowerups } from '../../js/economy/powerups.js';
import { clearedCells, draw, firstClear, madeSpecials, ofType } from './helpers.js';

const BOARD = ['mcpu', 'cpum', 'pumc', 'umcp'];
const ROWS = ['mcpum', 'cpumc', 'mmcum', 'cpmpu', 'pucmc']; // moving the moon at (2, 3) up lines up three

test('the Broom sweeps a row, or a column when swept down', () => {
  assert.deepEqual(clearedCells(firstClear(play(draw(BOARD), { type: 'broom', at: 5 }).events)), [4, 5, 6, 7]);
  assert.deepEqual(clearedCells(firstClear(play(draw(BOARD), { type: 'broom', at: 5, down: true }).events)), [1, 5, 9, 13]);
});

test('the Moon Charm makes the next move a Full Moon, and only that one', () => {
  const state = draw(ROWS, { moonDial: true, moon: 1 }), { state: charmed } = play(state, { type: 'moonCharm' });
  assert.ok(isFullMoon(charmed.moon));
  assert.deepEqual([charmed.movesLeft, charmed.moves], [state.movesLeft, 0]);
  assert.equal(play(charmed, { type: 'moonCharm' }).events[0].type, 'rejected', 'not when it is full already');
  const { state: after, events } = play(charmed, { type: 'swap', a: 17, b: 12 });
  assert.deepEqual(madeSpecials(ofType(events, 'made')[0]), ['cometRow']);
  assert.ok(!isFullMoon(after.moon));
  assert.equal(play(draw(ROWS), { type: 'moonCharm' }).events[0].type, 'rejected', 'not without a dial');
});

test('the Crossed Wands swap neighbours that make nothing, without a move or a turn of the moon', () => {
  const state = draw(ROWS, { moonDial: true, moon: 3 }), { state: after } = play(state, { type: 'wands', a: 3, b: 4 });
  assert.deepEqual([after.pieces[3].kind, after.pieces[4].kind], ['moon', 'mushroom']);
  assert.deepEqual([after.movesLeft, after.moves, after.moon], [50, 0, 3]);
  for (const [a, b] of [[0, 2], [0, 6], [4, 5]]) assert.equal(play(state, { type: 'wands', a, b }).events[0].type, 'rejected');
  assert.equal(play(draw(BOARD, { blockers: { 0: 'thorns' } }), { type: 'wands', a: 0, b: 1 }).events[0].type, 'rejected', 'thorns hold');
  assert.equal(play(draw(['mmcp', 'cpum', 'pucm', 'umpc']), { type: 'wands', a: 0, b: 1 }).events[0].type, 'rejected', 'two of a kind change nothing');
});

test('a match the Wands make clears, but no Full Moon blesses it', () => {
  const { events } = play(draw(ROWS, { moonDial: true, moon: 7 }), { type: 'wands', a: 17, b: 12 });
  assert.deepEqual(clearedCells(firstClear(events)), [10, 11, 12]);
  assert.deepEqual(ofType(events, 'made'), []);
});

test('a special piece the Wands move does not go off, so it can be set up beside another', () => {
  for (const special of ['bomb', 'cometRow', 'raven', 'prism']) {
    for (const [a, b] of [[3, 4], [4, 3]]) { // whichever of the two was swiped
      const { state, events } = play(draw(ROWS, { specials: { 3: special } }), { type: 'wands', a, b });
      assert.equal(state.pieces[4].special, special);
      assert.deepEqual(ofType(events, 'cleared'), []);
    }
  }
  const { state, events } = play(draw(ROWS, { specials: { 12: 'bomb' } }), { type: 'wands', a: 17, b: 12 });
  assert.deepEqual(clearedCells(firstClear(events)), [10, 11, 12], 'the other piece can still make a match');
  assert.equal(state.pieces[17].special, 'bomb');
});

test('two special pieces the Wands swap still combine', () => {
  const { state, events } = play(draw(ROWS, { specials: { 3: 'bomb', 4: 'prism' } }), { type: 'wands', a: 3, b: 4 });
  assert.ok(ofType(events, 'cleared').length);
  assert.equal(state.movesLeft, 50, 'and it costs no move');
});

test('the Wands can swap a familiar to its door, and it goes home', () => {
  const { state, events } = play(draw(BOARD, { familiars: [9], goals: [{ type: 'familiars', left: 1 }] }), { type: 'wands', a: 9, b: 13 });
  assert.equal(ofType(events, 'wentHome').length, 1);
  assert.equal(state.status, 'won');
});

test('the Star Quill turns a plain piece into a Comet flying the way asked, and it counts as gathered', () => {
  const state = draw(BOARD, { goals: [{ type: 'collect', kind: 'potion', left: 3 }] });
  const across = play(state, { type: 'quill', at: 5 }).state, down = play(state, { type: 'quill', at: 5, down: true }).state;
  assert.deepEqual([across.pieces[5].special, down.pieces[5].special], ['cometRow', 'cometCol']);
  assert.deepEqual([across.goals[0].left, across.movesLeft], [2, 50]);
  assert.equal(play(across, { type: 'quill', at: 5 }).events[0].type, 'rejected', 'not a special');
});

test('opening charms are placed before the first move, and count towards nothing', () => {
  const state = draw(BOARD, { goals: [{ type: 'collect', kind: 'moon', left: 4 }] }), action = { type: 'opening', gifts: ['comet', 'bomb', 'prism'] };
  const { state: after } = play(state, action), specials = after.pieces.map(p => p.special).filter(Boolean).map(s => s.replace(/Row|Col/, '')).sort();
  assert.deepEqual(specials, ['bomb', 'comet', 'prism']);
  assert.equal(after.goals[0].left, 4);
  assert.equal(play({ ...state, moves: 1 }, action).events[0].type, 'rejected');
});

test('opening charms are paid for as the level begins, all at once or not at all', () => {
  const time = { now: 1e12, today: '2027-01-01' }, action = { type: 'opening', gifts: ['comet', 'prism'] }, price = openingPrice(action.gifts);
  const player = { ...newPlayer('a', time), stardust: price + 5, current: { n: 20, attempt: 1, actions: [], bought: 0 } };
  const after = recordAction(player, action, [], time);
  assert.equal(after.stardust, 5);
  assert.ok(isUnderway(after));
  assert.throws(() => recordAction({ ...player, stardust: price - 1 }, action, [], time), /stardust/);
});

test('a player sees the powerups they have met and the next to come', () => {
  const ids = unlocked => shownPowerups({ ...newPlayer('a', { now: 0 }), unlocked }).map(({ id }) => id);
  assert.deepEqual(ids(1), ['athame']);
  assert.deepEqual(ids(17), ['athame', 'broom', 'cauldron']);
  assert.equal(ids(200).length, 6);
});
