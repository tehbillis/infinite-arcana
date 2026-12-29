import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARMS, LIVES } from '../../js/config.js';
import { charmsToSend, charmsWaiting, lifeWaitsFor, sendCharm, takeCharm } from '../../js/economy/charms.js';
import { newPlayer } from '../../js/economy/player.js';

const clock = { now: 1e12, today: '2026-12-28' };
const player = { ...newPlayer('a', { now: 1e12 }), gifted: ['broom'], powerups: { athame: 0, broom: 2, cauldron: 0 } };

test('a life is free to send, a powerup comes from the sender’s own', () => {
  assert.deepEqual(charmsToSend(player), ['life', 'broom']);
  assert.deepEqual(sendCharm(player, 'life'), player);
  assert.equal(sendCharm(player, 'broom').powerups.broom, 1);
  assert.throws(() => sendCharm(player, 'athame'));
});

test('a charm is paid once', () => {
  const charm = { id: 5, what: 'broom' }, { player: after } = takeCharm(player, charm, clock);
  assert.equal(after.powerups.broom, 3);
  assert.deepEqual(charmsWaiting(after, [charm, { id: 6, what: 'life' }, { id: 7, what: 'something newer' }]).map(({ id }) => id), [6]);
  assert.throws(() => takeCharm(after, charm, clock));
});

test('a Star Quill sent before they were taken out of the game arrives as a Broom', () => {
  const [charm] = charmsWaiting(player, [{ id: 8, what: 'quill', name: 'Hazel' }]);
  assert.deepEqual(charm, { id: 8, what: 'broom', name: 'Hazel' });
  assert.equal(takeCharm(player, charm, clock).player.powerups.broom, 3);
});

test('a life waits for room, and never turns into stardust', () => {
  assert.throws(() => takeCharm({ ...player, lives: LIVES.max }, { id: 1, what: 'life' }, clock));
  const { player: after } = takeCharm({ ...player, lives: 3 }, { id: 1, what: 'life' }, clock);
  assert.deepEqual([after.lives, after.stardust], [4, player.stardust]);
});

test('only so many lives can be taken from friends in a day, and any number of powerups', () => {
  let p = player;
  for (let id = 1; id <= CHARMS.livesADay; id++) p = takeCharm({ ...p, lives: 0 }, { id, what: 'life' }, clock).player;
  p = { ...p, lives: 0 };
  assert.equal(lifeWaitsFor(p, clock), 'limit');
  assert.throws(() => takeCharm(p, { id: 50, what: 'life' }, clock));
  assert.equal(takeCharm(p, { id: 51, what: 'broom' }, clock).player.powerups.broom, 3);
  const tomorrow = { now: clock.now + 864e5, today: '2026-12-29' };
  assert.deepEqual(takeCharm(p, { id: 50, what: 'life' }, tomorrow).player.charms.lives, { day: '2026-12-29', count: 1 });
});
