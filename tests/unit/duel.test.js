import test from 'node:test';
import assert from 'node:assert/strict';
import { duelNews, hasNews, hasTry, hidePerson, isHidden, sawDuel, showEverybody, useTry } from '../../js/economy/duel.js';
import { newPlayer } from '../../js/economy/player.js';
import { countWin, recordWeekly } from '../../js/economy/race.js';

const time = { now: Date.UTC(2026, 11, 30), today: '2026-12-30' }, later = { now: time.now + 7 * 86400000, today: '2027-01-06' };
const fresh = () => newPlayer('test', time);
const someone = (id, value, name = `P${id}`) => ({ id, value, name });
const duel = (over = {}) => ({ rival: null, challengers: [], others: 0, friends: [], last: null, ...over });

test('one try a day counts, and a new week has one waiting', () => {
  const at = (date, today) => ({ now: Date.parse(date), today });
  const sunday = at('2026-12-27T20:00Z', '2026-12-27'), newWeek = at('2026-12-28T01:00Z', '2026-12-27'), monday = at('2026-12-28T20:00Z', '2026-12-28'), tuesday = at('2026-12-29T20:00Z', '2026-12-29');
  let player = newPlayer('me', sunday);
  assert.ok(hasTry(player, sunday));
  player = countWin(useTry(player, sunday), 3, sunday);
  assert.ok(!hasTry(player, sunday), 'and a win leaves it used');
  assert.ok(hasTry(player, newWeek), 'a new board, though it is still Sunday here');
  player = useTry(player, monday);
  assert.ok(!hasTry(player, monday));
  assert.ok(hasTry(player, tuesday));
});

test('being passed is news once, and only for someone with a score', () => {
  const now = time.now;
  assert.equal(hasNews(duelNews(fresh(), duel({ friends: [someone(2, 900)] }), now)), false);
  let player = sawDuel(recordWeekly(fresh(), 1000, time), duel({ friends: [someone(2, 900), someone(3, 1500)] }), time);
  const after = duel({ friends: [someone(2, 1100), someone(3, 1500)], rival: someone(4, 2000) });
  assert.deepEqual(duelNews(player, after, now).passed.map(({ id }) => id), [2, 4]);
  player = sawDuel(player, after, time);
  assert.equal(hasNews(duelNews(player, after, now)), false);
});

test('a friend’s challenge and last week’s result are each told once', () => {
  const now = time.now, told = duel({ challengers: [someone(2, 0)], last: { ...someone(5, 700), mine: 900 } });
  const news = duelNews(fresh(), told, now);
  assert.deepEqual([news.by.length, news.result.id], [1, 5]);
  const player = sawDuel(fresh(), told, time);
  assert.equal(hasNews(duelNews(player, told, now)), false);
  assert.equal(duelNews(player, told, later.now).result.id, 5);
  assert.equal(hasNews(duelNews(player, null, now)), false, 'a server without duels has no news');
});

test('someone hidden makes no news, until everybody is shown again', () => {
  const told = duel({ challengers: [someone(2, 0)], friends: [someone(2, 5000)] });
  const player = hidePerson(hidePerson(recordWeekly(fresh(), 10, time), 2), 2);
  assert.deepEqual([player.race.hidden, isHidden(player, 2), hasNews(duelNews(player, told, time.now))], [[2], true, false]);
  assert.equal(hasNews(duelNews(showEverybody(player), told, time.now)), true);
});
