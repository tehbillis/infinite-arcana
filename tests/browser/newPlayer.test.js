import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { LIVES } from '../../js/config.js';
import { level, startLevel } from '../../js/levels/levels.js';
import { after, assertShows, closeBrowser, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('a new player plays from the first tap to level 2', async () => {
  const { page, errors } = await openGame();
  await page.click('#playNext');
  await settled(page, 0);
  let state = startLevel(level(1), 1), move = { a: 27, b: 21 }; // the one the lesson shows
  assert.match(await page.locator('#tip').textContent(), /Swipe the potion/);
  for (let n = 1; ; n++) {
    await swipe(page, state, move);
    state = after(state, move);
    if (state.status !== 'playing') break;
    await settled(page, n);
    await assertShows(page, state);
    move = suggestMove(state);
  }
  assert.equal(state.status, 'won');
  await page.click('dialog .button.primary');
  await settled(page, 0);
  assert.match(await page.locator('#tip').textContent(), /Comet/);
  const player = await savedPlayer(page);
  assert.deepEqual([player.unlocked, player.lives, player.levels[1].score], [2, LIVES.max, state.score]);
  assert.deepEqual(errors, []);
  await page.close();
});
