import test from 'node:test';
import assert from 'node:assert/strict';
import { RACE } from '../../js/config.js';
import { winLevel } from '../../js/economy/journey.js';
import { newPlayer } from '../../js/economy/player.js';
import { cleanName, joinRace, leaveRace, thisWeek, untilNextWeek, weekOf } from '../../js/economy/race.js';

const at = text => Date.parse(`${text}Z`);
const time = text => ({ now: at(text), today: text.slice(0, 10) });
const racer = { id: 7, key: 'k', name: 'Moth', emblem: 'cat', global: true };

test('weeks are named as the server names them, over the turn of a year', () => {
  for (const [day, week] of [['2026-12-27T23:59', '2026-W52'], ['2026-12-28T00:00', '2026-W53'], ['2027-01-03T12:00', '2026-W53'], ['2027-01-04T00:00', '2027-W01'], ['2024-12-30T08:00', '2025-W01'], ['2021-01-01T08:00', '2020-W53'], ['2026-06-10T08:00', '2026-W24']]) {
    assert.equal(weekOf(at(day)), week, day);
  }
  assert.equal(untilNextWeek(at('2026-12-27T23:00')), 60 * 60 * 1000);
});

test('new stars count towards the week they were won in, joined or not', () => {
  const win = (player, n, stars, when) => winLevel({ ...player, current: { n, attempt: 1, actions: [], bought: 0 } }, { stars, score: 1 }, time(when)).player;
  let player = win(newPlayer('me', { now: 0 }), 1, 2, '2026-12-28T10:00');
  player = win(player, 1, 3, '2026-12-29T10:00'); // one star more than before
  player = win(player, 1, 3, '2026-12-29T11:00'); // and nothing new
  assert.deepEqual(thisWeek(player, at('2026-12-30T10:00')), { stars: 3, wins: 3 });
  assert.deepEqual(thisWeek(player, at('2027-01-05T10:00')), { stars: 0, wins: 0 }, 'a new week starts from nothing');
  player = win(player, 2, 1, '2027-01-05T10:00');
  assert.deepEqual(thisWeek(player, at('2027-01-05T10:00')), { stars: 1, wins: 1 });
});

test('joining brings its gift once, however often a player leaves and comes back', () => {
  const start = { ...newPlayer('me', { now: 0 }), unlocked: RACE.from };
  const first = joinRace(start, racer);
  assert.deepEqual(first.given, { ...RACE.gift, lives: 0 });
  assert.equal(first.player.stardust, start.stardust + RACE.gift.stardust);
  const again = joinRace(leaveRace(first.player), racer);
  assert.equal(again.given, null);
  assert.equal(again.player.stardust, first.player.stardust);
  assert.deepEqual(again.player.race.racer, racer);
});

test('names keep only what the server takes', () => {
  assert.equal(cleanName('  <b>Zoë  O’Moon</b> ✨', 16), 'bZoë OMoonb');
  assert.equal(cleanName('Ærøskøbing-the-Great-Witch', 16), 'Ærøskøbing-the-G');
  assert.equal(cleanName('✨✨', 16), '');
});
