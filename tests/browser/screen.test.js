import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { assertScore, closeBrowser, openBrowser, openGame, sameGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const after = (state, move) => play(state, { type: 'swap', ...move }).state;

test('every option deals or applies without errors', async () => {
  const { page, errors } = await openGame();
  await page.click('#openOptions');
  await page.uncheck('[name=moonDial]');
  await page.uncheck('[name=sound]');
  for (const shape of ['cauldron', 'ring', 'small']) await page.selectOption('[name=shape]', shape);
  await page.selectOption('[name=kinds]', '6');
  await page.click('#options .button');
  assert.equal(await page.locator('#dial').isVisible(), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the game plays with motion reduced', async () => {
  const { page, errors } = await openGame({ reducedMotion: 'reduce' });
  const state = sameGame(7), move = suggestMove(state);
  await swipe(page, state, move);
  await settled(page, 1);
  await assertScore(page, after(state, move));
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1280, 720]]) {
  test(`nothing is cut off at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height });
    const cut = await page.evaluate(() => [...document.querySelectorAll('#play *')]
      .filter(el => el.checkVisibility() && !el.classList.contains('visually-hidden') && !el.closest('svg'))
      .filter(el => {
        const box = el.getBoundingClientRect();
        return box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight || el.scrollWidth > el.clientWidth + 1;
      })
      .map(el => el.id || el.className));
    assert.deepEqual(cut, []);
    const small = await page.evaluate(() => [...document.querySelectorAll('#play button')].filter(b => b.offsetHeight < 44).length);
    assert.equal(small, 0);
    await page.close();
  });
}
