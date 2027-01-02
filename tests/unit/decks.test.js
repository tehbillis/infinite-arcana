import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { DECK } from '../../js/economy/deck.js';
import { DECKS, FIRST_DECK, canUseDeck, chooseDeck, deckNamed, incompleteDecks, isComplete, mustChooseDeck, nextCardLevel, paintedIn, useDeck, winCard, workingDeck } from '../../js/economy/decks.js';
import { winLevel } from '../../js/economy/journey.js';
import { newPlayer } from '../../js/economy/player.js';
import { PICTURES, pictureOf } from '../../js/view/deckArt.js';

const time = { now: 1e12, today: '2027-01-02' }, ALL = DECK.length;
const won = to => Object.fromEntries(Array.from({ length: to }, (_, i) => [i + 1, { stars: 2, score: 900 }]));
const at = (unlocked, decks = {}) => { const fresh = newPlayer('p', time); return { ...fresh, unlocked, levels: won(unlocked - 1), decks: { ...fresh.decks, ...decks } }; };
const win = (player, n) => winLevel({ ...player, current: { n, attempt: 1, actions: [], bought: 0 } }, { stars: 2, score: 1000 }, time);
const [, second, third] = DECKS.map(deck => deck.id);

test('the first deck is painted by the first 22 Full Moons', () => {
  assert.equal(workingDeck(at(1)), FIRST_DECK);
  assert.deepEqual(win(at(10), 10).card, { deck: FIRST_DECK, i: 0 });
  const last = win(at(220), 220);
  assert.deepEqual(last.card, { deck: FIRST_DECK, i: ALL - 1 });
  assert.ok(isComplete(last.player, FIRST_DECK) && !mustChooseDeck(last.player), 'nothing to choose until there is a card for it');
});

test('with the deck complete, the next card waits for a deck to be chosen', () => {
  const { player, card } = win(at(230), 230);
  assert.equal(card, null);
  assert.ok(mustChooseDeck(player));
  assert.ok(!incompleteDecks(player).some(deck => deck.id === FIRST_DECK), 'a finished deck is not offered');
  const chosen = chooseDeck(player, second);
  assert.deepEqual(chosen.card, { deck: second, i: 0 });
  assert.deepEqual([workingDeck(chosen.player), paintedIn(chosen.player, second), chosen.player.decks.waiting, mustChooseDeck(chosen.player)], [second, 1, 0, false]);
  assert.deepEqual(win({ ...chosen.player, unlocked: 240 }, 240).card, { deck: second, i: 1 });
});

test('cards won while no deck is chosen all go into the one that is', () => {
  const later = win({ ...win(at(230), 230).player, unlocked: 240 }, 240).player;
  assert.equal(later.decks.waiting, 2);
  assert.equal(paintedIn(chooseDeck(later, second).player, second), 2);
});

test('only a new Full Moon brings a card', () => {
  const player = at(240, { working: second, painted: { [second]: 3 } });
  assert.equal(win(player, 230).card, null, 'played again');
  assert.equal(winCard(player, 239).card, null, 'not a Full Moon');
  assert.equal(paintedIn(win(player, 230).player, second), 3);
});

test('a second deck is finished, used, and followed by a third', () => {
  const done = win(at(450, { working: second, painted: { [second]: ALL - 1 } }), 450);
  assert.deepEqual(done.card, { deck: second, i: ALL - 1 });
  assert.equal(workingDeck(done.player), null);
  assert.equal(useDeck(done.player, second).decks.shown, second);
  const next = win({ ...done.player, unlocked: 460 }, 460).player;
  assert.ok(mustChooseDeck(next));
  assert.throws(() => chooseDeck(next, second), 'it is complete');
  assert.equal(workingDeck(chooseDeck(next, third).player), third);
});

test('a deck is used only once it is complete, except the first', () => {
  const player = at(300, { working: second, painted: { [second]: 5 } });
  assert.ok(canUseDeck(at(1), FIRST_DECK) && !canUseDeck(player, second) && !canUseDeck(player, third));
  assert.throws(() => useDeck(player, second));
  assert.throws(() => chooseDeck(player, third), 'not half way through another');
});

test('with every deck complete, cards wait for decks yet to come', () => {
  const player = win(at(9000, { painted: Object.fromEntries(DECKS.slice(1).map(({ id }) => [id, ALL])) }), 9000).player;
  assert.deepEqual([player.decks.waiting, mustChooseDeck(player)], [1, false]);
});

test('a save that names a deck which is gone falls back', () => {
  assert.equal(deckNamed('gone').id, FIRST_DECK);
  assert.equal(workingDeck(at(300, { working: 'gone' })), null);
});

test('the next card comes at the next Full Moon', () => {
  assert.deepEqual([1, 10, 11, 230, 231].map(unlocked => nextCardLevel({ unlocked })), [10, 10, 20, 230, 240]);
});

test('every deck has all its pictures', async () => {
  for (const { id, stock, sample } of DECKS.slice(1)) {
    assert.match(stock, /^#[0-9a-f]{6}$/, id);
    assert.ok(DECK[sample], id);
    for (const what of PICTURES) await access(new URL(`../../${pictureOf(id, what)}`, import.meta.url));
  }
});
