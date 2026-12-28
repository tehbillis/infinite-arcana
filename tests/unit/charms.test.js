import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVES } from '../../js/config.js';
import { charmsToSend, charmsWaiting, sendCharm, takeCharm } from '../../js/economy/charms.js';
import { newPlayer } from '../../js/economy/player.js';

const player = { ...newPlayer('a', { now: 1e12 }), gifted: ['broom'], powerups: { athame: 0, broom: 2, cauldron: 0 } };

test('a life is free to send, a powerup comes from the sender’s own', () => {
  assert.deepEqual(charmsToSend(player), ['life', 'broom']);
  assert.deepEqual(sendCharm(player, 'life'), player);
  assert.equal(sendCharm(player, 'broom').powerups.broom, 1);
  assert.throws(() => sendCharm(player, 'athame'));
});

test('a charm is paid once', () => {
  const charm = { id: 5, what: 'broom' }, { player: after } = takeCharm(player, charm);
  assert.equal(after.powerups.broom, 3);
  assert.deepEqual(charmsWaiting(after, [charm, { id: 6, what: 'life' }, { id: 7, what: 'something newer' }]).map(({ id }) => id), [6]);
  assert.throws(() => takeCharm(after, charm));
});

test('a life waits for room, and never turns into stardust', () => {
  assert.throws(() => takeCharm({ ...player, lives: LIVES.max }, { id: 1, what: 'life' }));
  const { player: after } = takeCharm({ ...player, lives: 3 }, { id: 1, what: 'life' });
  assert.deepEqual([after.lives, after.stardust], [4, player.stardust]);
});
