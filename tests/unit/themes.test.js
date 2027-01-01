// Every theme must be able to draw everything on the board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKERS } from '../../js/core/blockers.js';
import { SPECIALS } from '../../js/core/specials.js';
import { KINDS } from '../../js/config.js';
import { POWERUPS } from '../../js/economy/powerups.js';
import { CHARMS } from '../../js/view/charm.js';
import { draw } from '../../js/view/charms/kit.js';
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

test('every theme draws its own streak and Astral Reward, a different one at each stage', () => {
  for (const { id } of THEMES) {
    const stages = [[0], [1], [2], [3]].map(how => draw(id, g => CHARMS[id].streak(g, ...how))).concat([[0, false], [1, false], [1, true]].map(how => draw(id, g => CHARMS[id].reward(g, ...how))));
    assert.equal(new Set(stages).size, 7, id);
    for (const stage of stages) assert.doesNotMatch(stage, /NaN|undefined/, id);
  }
});
