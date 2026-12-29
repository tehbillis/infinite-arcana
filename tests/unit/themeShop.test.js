import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME_PRICES } from '../../js/config.js';
import { beginLevel, endLevel, recordAction } from '../../js/economy/journey.js';
import { newPlayer } from '../../js/economy/player.js';
import { buyTheme, canTry, ownsTheme, themeToWear, tryTheme, wearTheme } from '../../js/economy/themes.js';
import { THEMES } from '../../js/view/pieceArt.js';

const time = { now: 1e12, today: '2027-01-10' };
const rich = { ...newPlayer('a', time), stardust: 6000 };

test('the first theme is free and every other has a price', () => {
  assert.deepEqual(Object.keys(THEME_PRICES), THEMES.slice(1).map(({ id }) => id));
  assert.ok(ownsTheme(rich, THEMES[0].id));
});

test('a theme is paid for once and goes on', () => {
  const bought = buyTheme(rich, 'gilded');
  assert.deepEqual([bought.stardust, bought.theme, ownsTheme(bought, 'gilded')], [1000, 'gilded', true]);
  assert.throws(() => buyTheme(bought, 'gilded'));
  assert.throws(() => buyTheme(rich, 'bakery'), /stardust/);
  assert.throws(() => wearTheme(rich, 'friends'));
});

test('a try lasts until a level that was played ends, and comes once', () => {
  let player = beginLevel(tryTheme(rich, 'friends'), 1).player;
  assert.equal(themeToWear(endLevel(player, time)), 'friends', 'leaving before a move is not a level');
  player = endLevel(recordAction(player, { type: 'swap', a: 0, b: 1 }, [], time), time);
  assert.equal(themeToWear(player), null);
  assert.equal(canTry(player, 'friends'), false);
  assert.throws(() => tryTheme(player, 'friends'));
});
