import test from 'node:test';
import assert from 'node:assert/strict';
import { SCORE } from '../../js/config.js';
import { suggestMove } from '../../js/core/moves.js';
import { withTodaysTasks } from '../../js/economy/tasks.js';
import { calibrate } from '../../js/levels/calibrate.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { readClock } from '../../js/services/clock.js';
import { aPlayer, after, assertShows, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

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
  await page.click('.victory .card-pic'); // brings the count and the rewards in at once
  assert.equal(await page.locator('#finalScore').textContent(), game.ending.score.toLocaleString());
  assert.equal(await page.locator('.v-star.lit').count(), game.ending.stars);
  assert.equal(await page.locator('.v-spare b').textContent(), `+${(game.ending.movesLeft * SCORE.spareMove).toLocaleString()} points`);
  assert.equal(await page.locator('dialog .v-wait').count(), 0);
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

test('a level past the baked ones is worked out in the background, then picked up at once', async () => {
  const n = 301, tuning = calibrate(n), state = startLevel(level(n, tuning), 1);
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: n, gifted: ['athame', 'broom', 'cauldron'] }) });
  await page.click('#playNext');
  await settled(page, 0);
  await assertShows(page, state);
  assert.deepEqual((await savedPlayer(page)).current.tuning, tuning);
  const move = suggestMove(state);
  await swipe(page, state, move);
  await settled(page, 1);
  await page.reload();
  await settled(page, 1);
  await assertShows(page, after(state, move));
  assert.deepEqual(errors, []);
  await page.close();
});

test('a finished Moon Task can be claimed on the victory screen, and the level played again', async () => {
  const game = endingWith(12, 'won'), player = withTodaysTasks(aPlayer({ unlocked: 14, gifted: ['athame', 'broom'], current: game.current }), readClock());
  player.tasks.list[0].progress = 999;
  const { page, errors } = await openGame({ player });
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog.win');
  await page.click('.victory .card-pic');
  const { stardust } = await savedPlayer(page);
  await page.click('.v-ledger .mc-claim >> nth=0');
  assert.ok((await savedPlayer(page)).stardust > stardust);
  await page.click('dialog >> text=Play again');
  await settled(page, 0);
  assert.equal((await savedPlayer(page)).current.n, 12);
  assert.deepEqual(errors, []);
  await page.close();
});
