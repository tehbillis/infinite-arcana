import test from 'node:test';
import assert from 'node:assert/strict';
import { PAIRINGS, SPECIALS } from '../../js/core/specials.js';
import { PAIRS, SPELLS, reach } from '../../js/screens/spells.js';

test('How to Play explains every special piece and every pairing', () => {
  const families = new Set(Object.values(SPECIALS).map(({ family }) => family));
  assert.deepEqual(new Set(SPELLS.map(({ of }) => SPECIALS[of].family)), families);
  assert.deepEqual(PAIRS.map(({ of }) => of).sort(), Object.keys(PAIRINGS).sort());
});

test('its pictures show what its words say', () => {
  const sizes = Object.fromEntries(['cometRow', 'bomb', 'comet+comet', 'bomb+comet', 'bomb+bomb', 'prism+prism'].map(name => [name, reach(name).length]));
  assert.deepEqual(sizes, { cometRow: 7, bomb: 9, 'comet+comet': 13, 'bomb+comet': 33, 'bomb+bomb': 25, 'prism+prism': 49 });
});
