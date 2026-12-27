import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { opensAt } from '../../js/levels/introductions.js';
import { aPlayer, after, assertShows, begin, closeBrowser, openBrowser, openGame, settled, startLevelFromHome, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('the first flowing board explains itself, and plays by swiping', async () => {
  const n = opensAt('flow'), { page, errors } = await openGame({ player: aPlayer({ unlocked: n }) });
  let state = await startLevelFromHome(page, n);
  assert.match(await page.locator('#tip').textContent(), /moonbeams/);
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

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`moonbeams ${reducedMotion === 'reduce' ? 'stand still for those who prefer less motion' : 'sweep round a flowing board'}`, async () => {
    const { page, errors } = await openGame({ reducedMotion, player: aPlayer({ unlocked: opensAt('flow') }) });
    await page.click('#playNext');
    await settled(page, 0);
    await begin(page);
    await page.waitForTimeout(600);
    const look = () => page.evaluate(() => document.querySelector('#board').toDataURL());
    const before = await look();
    await page.waitForTimeout(300);
    assert.equal(await look() === before, reducedMotion === 'reduce');
    assert.deepEqual(errors, []);
    await page.close();
  });
}
