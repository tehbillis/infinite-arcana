// The game as an installed app: it opens and plays with no connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, after, closeBrowser, openBrowser, openGame, settled, startLevelFromHome, swipe } from './harness.js';
import { suggestMove } from '../../js/core/moves.js';

test.before(openBrowser);
test.after(closeBrowser);

test('once opened, the game plays without a connection and keeps progress', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12 }), serviceWorkers: 'allow' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector('#playNext');
  assert.equal(await page.evaluate(() => document.fonts.check('20px "IM Fell English SC"')), true, 'its own lettering');
  const state = await startLevelFromHome(page, 11), move = suggestMove(state);
  await swipe(page, state, move);
  await settled(page, after(state, move).moves);
  assert.deepEqual(errors, []);
  await page.close();
});
