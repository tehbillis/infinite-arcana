// Every theme must be able to draw everything on the board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKERS } from '../../js/core/blockers.js';
import { SPECIALS } from '../../js/core/specials.js';
import { KINDS } from '../../js/config.js';
import { POWERUPS } from '../../js/economy/powerups.js';
import { THEMES, themeOf } from '../../js/view/pieceArt.js';

const NEEDED = [...KINDS, ...Object.keys(SPECIALS), ...Object.keys(BLOCKERS), ...POWERUPS.map(({ id }) => id), 'cat', 'owl', 'seal'];

for (const { id, name, art } of THEMES) {
  test(`${name} draws every piece`, () => assert.deepEqual(NEEDED.filter(piece => typeof art[piece] !== 'function'), [], id));
}

test('Tarot foil is what players see until they choose, or if their theme has gone', () => {
  assert.equal(themeOf(null).id, 'tarot');
  assert.equal(themeOf('no longer here').id, 'tarot');
  assert.equal(themeOf('bakery').id, 'bakery');
});
