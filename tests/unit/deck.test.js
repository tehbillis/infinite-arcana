import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK, countPainted, isPainted, levelOfCard } from '../../js/economy/deck.js';
import { TAROT } from '../../js/economy/fortune.js';

test('each Full Moon paints the next card, until the deck is whole', () => {
  assert.deepEqual([0, 1, DECK.length - 1].map(levelOfCard), [10, 20, 220]);
  assert.deepEqual([0, 1, DECK.length - 1].map(i => DECK[i].name), ['The Fool', 'The Magician', 'The World']);
});

test('Full Moons beaten before there was a deck count', () => {
  const player = { levels: { 9: { stars: 3 }, 10: { stars: 1 }, 20: { stars: 2 } } };
  assert.equal(countPainted(player), 2);
  assert.ok(isPainted(player, 1) && !isPainted(player, 2));
  assert.equal(countPainted({ levels: {} }), 0);
});

test('the Daily Fortune draws its nine from the deck', () => {
  assert.equal(TAROT.length, 9);
  assert.ok(TAROT.every(card => DECK.includes(card)));
});
