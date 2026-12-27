import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { opensAt } from '../../js/levels/introductions.js';
import { after, aPlayer, assertShows, closeBrowser, openBrowser, openGame, settled, startLevelFromHome, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('the first flowing board explains itself, and plays by swiping', async () => {
  const n = opensAt('flow'), { page, errors } = await openGame({ player: aPlayer({ unlocked: n }) });
  let state = await startLevelFromHome(page, n);
  assert.match(await page.locator('#tip').textContent(), /arrows/);
  for (let move = 1; move <= 3; move++) {
    const next = suggestMove(state);
    await swipe(page, state, next);
    state = after(state, next);
    await settled(page, move);
    await assertShows(page, state);
  }
  assert.deepEqual(errors, []);
  await page.close();
});
