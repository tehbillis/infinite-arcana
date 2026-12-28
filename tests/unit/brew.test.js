import test from 'node:test';
import assert from 'node:assert/strict';
import { BREW, LIVES } from '../../js/config.js';
import { fullest, fullness, gatheredThisWeek, marksReached, partLeft, prizeWaiting, stir, takePrize } from '../../js/economy/brew.js';
import { recordAction } from '../../js/economy/journey.js';
import { newPlayer, repairPlayer } from '../../js/economy/player.js';
import { powerup } from '../../js/economy/powerups.js';

const time = text => ({ now: Date.parse(`${text}Z`), today: text.slice(0, 10) });
const monday = time('2026-12-28T10:00'), nextWeek = time('2027-01-04T10:00'), later = time('2027-01-11T10:00');
const cleared = n => [{ type: 'cleared', step: 1, seals: [], blockers: [], cells: Array.from({ length: n }, () => ({ kind: 'moon' })) }];
const start = { ...newPlayer('me', monday), unlocked: 100 };
const [first, second, third, last] = BREW.marks;

test('a turn’s pieces go in with the turn, and a Prism’s targets count once', () => {
  const events = [{ type: 'transformed', pieces: [{ was: 'moon' }, { was: null }] }, { type: 'cleared', step: 1, seals: [], blockers: [], cells: [{ kind: 'moon' }, { kind: 'eye' }, { kind: null }] }];
  const player = recordAction({ ...start, current: { n: 5, attempt: 1, actions: [], bought: 0 } }, { type: 'swap', a: 0, b: 1 }, events, monday);
  assert.equal(gatheredThisWeek(player, monday.now), 3);
  assert.equal(stir(player, [{ type: 'won' }], monday), player);
  assert.equal(gatheredThisWeek(stir(player, cleared(BREW.most), monday), monday.now), BREW.most, 'no more than the server takes');
});

test('each week starts afresh, and only this one and the last are kept', () => {
  let player = stir(start, cleared(700), monday);
  player = stir(player, cleared(5), nextWeek);
  assert.equal(gatheredThisWeek(player, nextWeek.now), 5);
  assert.deepEqual(Object.keys(player.brew), ['2026-W53', '2027-W01']);
  assert.deepEqual(Object.keys(stir(player, cleared(5), later).brew), ['2027-W01', '2027-W02']);
});

test('the cauldron fills evenly from mark to mark', () => {
  assert.deepEqual([0, first.at - 1, first.at, second.at, last.at, last.at * 9].map(marksReached), [0, 0, 1, 2, 4, 4]);
  assert.deepEqual([0, first.at / 2, first.at, (first.at + second.at) / 2, last.at, last.at * 9].map(fullness), [0, 0.125, 0.25, 0.375, 1, 1]);
});

test('the fullest of a player’s circles counts, not all of them together', () => {
  const circle = (...people) => ({ members: people.map(([now, before]) => ({ now: now ? { gathered: now } : {}, last: before ? { gathered: before } : {} })) });
  assert.deepEqual(fullest([circle([100, 5], [50, 0]), circle([120, 0], [0, 40])]), { now: 150, last: 40 });
  assert.deepEqual(fullest([]), { now: 0, last: 0 });
});

test('each mark’s prize is given once, and later marks as they are reached', () => {
  const player = { ...stir(start, cleared(BREW.share), monday), lives: LIVES.max };
  assert.equal(prizeWaiting(player, { now: first.at - 1, last: 0 }, monday), null);
  const one = takePrize(player, { now: second.at, last: 0 }, monday);
  assert.equal(one.player.stardust, player.stardust + first.prize.stardust + second.prize.stardust);
  assert.equal(one.player.powerups.athame, 1);
  assert.equal(prizeWaiting(one.player, { now: second.at, last: 0 }, monday), null);
  assert.throws(() => takePrize(one.player, { now: second.at, last: 0 }, monday));
  assert.equal(prizeWaiting(one.player, { now: 10, last: 0 }, monday), null, 'even if someone leaves and it sinks');
  assert.deepEqual(prizeWaiting(one.player, { now: third.at, last: 0 }, monday), { stardust: 0, powerups: {}, lives: 0, ...third.prize });
});

test('only those who gathered their part have a share', () => {
  const player = stir(start, cleared(BREW.share - 1), monday), totals = { now: first.at, last: 0 };
  assert.equal(prizeWaiting(player, totals, monday), null);
  assert.equal(partLeft(player, totals, monday.now), 1);
  assert.equal(partLeft(player, { now: 0, last: 0 }, monday.now), 0, 'nothing is said before there is a prize');
  assert.ok(prizeWaiting(stir(player, cleared(1), monday), totals, monday));
});

test('last week’s prizes can still be taken, and then they are gone', () => {
  const player = takePrize(stir(start, cleared(900), monday), { now: first.at, last: 0 }, monday).player;
  const totals = { now: 0, last: second.at };
  assert.deepEqual(prizeWaiting(player, totals, nextWeek), { stardust: 0, powerups: {}, lives: 0, ...second.prize });
  assert.equal(prizeWaiting(takePrize(player, totals, nextWeek).player, totals, nextWeek), null);
  assert.equal(prizeWaiting(player, totals, later), null);
});

test('the prizes are real powerups at rising marks, and a damaged count costs only itself', () => {
  BREW.marks.forEach(({ at, prize }, i) => {
    assert.ok(!i || at > BREW.marks[i - 1].at);
    Object.keys(prize.powerups || {}).forEach(id => assert.ok(powerup(id)));
  });
  assert.deepEqual(repairPlayer({ ...start, brew: { '2026-W53': { gathered: 'lots', taken: 0 } } }, 'x', monday), { ...start, brew: {} });
});
