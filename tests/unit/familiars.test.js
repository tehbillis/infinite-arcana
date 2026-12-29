// Familiars: bought, chosen, and drawn in every theme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIARS, buyFamiliar, chooseFamiliar, familiar, familiarToShow, ownsFamiliar } from '../../js/economy/familiars.js';
import { newPlayer, repairPlayer } from '../../js/economy/player.js';
import { EMBLEMS } from '../../js/screens/raceBoard.js';
import { PAINTERS, drawFamiliar } from '../../js/view/familiars/index.js';
import { THEMES } from '../../js/view/pieceArt.js';

const time = { now: 1e12, today: '2027-01-10' };
const rich = { ...newPlayer('a', time), stardust: 2000 };

test('a familiar is paid for once and comes along', () => {
  const bought = buyFamiliar(rich, 'silver');
  assert.deepEqual([bought.stardust, familiarToShow(bought), ownsFamiliar(bought, 'silver')], [2000 - familiar('silver').price, 'silver', true]);
  assert.throws(() => buyFamiliar(bought, 'silver'), /already/);
  assert.throws(() => buyFamiliar(rich, 'dragon'), /stardust/);
  assert.throws(() => chooseFamiliar(rich, 'silver'), /bought/);
});

test('the cat and the owl are there until another is chosen, and can come back', () => {
  assert.deepEqual([familiarToShow(rich), familiarToShow(rich, true)], ['cat', 'owl']);
  const bought = buyFamiliar(rich, 'silver');
  assert.equal(familiarToShow(bought, true), 'silver');
  assert.equal(familiarToShow(chooseFamiliar(bought, null), true), 'owl');
});

test('a save that shows a familiar it has not bought is mended', () => {
  assert.equal(familiarToShow(repairPlayer({ ...rich, familiars: { owned: [], chosen: 'dragon' } }, 'a', time)), 'cat');
});

test('every familiar has a price, and a drawing of its own in every theme', () => {
  assert.equal(FAMILIARS.length, 50);
  assert.deepEqual(FAMILIARS.map(({ id }) => id).sort(), Object.keys(PAINTERS).sort());
  assert.ok(FAMILIARS.every(({ price, name, words }) => price > 0 && name && words));
  const drawn = FAMILIARS.flatMap(({ id }) => THEMES.map(theme => drawFamiliar(id, theme.id)));
  assert.equal(new Set(drawn).size, FAMILIARS.length * THEMES.length);
  for (const art of drawn) assert.doesNotMatch(art, /NaN|undefined/);
});

test('the server takes every emblem the game offers, and each fits its column', () => {
  const list = readFileSync(new URL('../../server/index.php', import.meta.url), 'utf8').match(/const EMBLEMS = \[([^\]]*)\]/)[1];
  assert.deepEqual([...list.matchAll(/'(\w+)'/g)].map(([, id]) => id), Object.keys(EMBLEMS));
  assert.ok(Object.keys(EMBLEMS).every(id => id.length <= 12));
});
