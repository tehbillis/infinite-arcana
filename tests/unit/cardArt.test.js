import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK } from '../../js/economy/deck.js';
import { ARCANA, arcanaArt } from '../../js/view/art/arcana.js';
import { paints } from '../../js/view/art/cardArt.js';

test('every card of the tarot deck is painted, with paints that are on the page', () => {
  assert.deepEqual(DECK.map(({ name }) => name).sort(), Object.keys(ARCANA).sort());
  for (const name of Object.keys(ARCANA)) {
    for (const [, paint] of arcanaArt(name).matchAll(/url\(#(\w+)\)/g)) assert.ok(paints.includes(`id="${paint}"`), `${name} needs ${paint}`);
    assert.doesNotMatch(arcanaArt(name), /NaN|undefined/, name);
  }
});

test('the deck is in the order of the numbers on its cards', () => {
  const value = roman => [...roman].reduce((sum, c, i, all) => { const v = { 0: 0, I: 1, V: 5, X: 10 }, next = v[all[i + 1]] || 0; return sum + (v[c] < next ? -v[c] : v[c]); }, 0);
  assert.deepEqual(DECK.map(({ name }) => value(ARCANA[name].num)), DECK.map((_, i) => i));
});
