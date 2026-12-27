import test from 'node:test';
import assert from 'node:assert/strict';
import { TAROT } from '../../js/economy/fortune.js';
import { ARCANA, arcanaArt, paints } from '../../js/view/art/cardArt.js';

test('every card of the Daily Fortune is painted, with paints that are on the page', () => {
  assert.deepEqual(TAROT.map(({ name }) => name).sort(), Object.keys(ARCANA).sort());
  for (const name of Object.keys(ARCANA)) {
    for (const [, paint] of arcanaArt(name).matchAll(/url\(#(\w+)\)/g)) assert.ok(paints.includes(`id="${paint}"`), `${name} needs ${paint}`);
    assert.doesNotMatch(arcanaArt(name), /NaN|undefined/, name);
  }
});
