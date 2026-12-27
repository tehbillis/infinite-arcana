import test from 'node:test';
import assert from 'node:assert/strict';
import { LAST_LEVEL } from '../../js/levels/levels.js';
import { aPlayer, assertShows, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const openAt = (game, over = {}) => openGame({ player: aPlayer({ unlocked: 14, gifted: ['athame', 'broom'], current: game.current, ...over }) });

test('a closed game picks up where it was, and the last move wins it', async () => {
  const game = endingWith(12, 'won');
  const { page, errors } = await openAt(game);
  await settled(page, game.state.moves);
  await assertShows(page, game.state);
  await swipe(page, game.state, game.last);
  const paid = await savedPlayer(page); // before the finale has finished
  assert.equal(paid.levels[12].stars, game.ending.stars);
  assert.equal(paid.current, null);
  await page.waitForSelector('dialog.win');
  assert.equal(await page.locator('dialog .big-number').textContent(), game.ending.score.toLocaleString());
  await page.reload();
  await page.waitForSelector('#home:not([hidden])');
  assert.equal((await savedPlayer(page)).stardust, paid.stardust, 'closing at the finale neither loses nor repeats the reward');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a tap skips the finale', async () => {
  const game = endingWith(2, 'won');
  const { page, errors } = await openAt(game);
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForTimeout(700);
  const start = Date.now();
  await page.mouse.click(200, 400);
  await page.waitForSelector('dialog.win');
  assert.ok(Date.now() - start < 1200, `took ${Date.now() - start} ms`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the last level ends at home', async () => {
  const game = endingWith(LAST_LEVEL, 'won');
  const { page, errors } = await openAt(game, { unlocked: LAST_LEVEL, gifted: ['athame', 'broom', 'cauldron'] });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog.win', { timeout: 20000 });
  await page.click('dialog .button.primary');
  assert.match(await page.locator('#home').textContent(), /Every level so far is won/);
  assert.deepEqual(errors, []);
  await page.close();
});
