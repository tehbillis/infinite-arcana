// A newer release goes up while the game is open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const NOTICE = '.update-notice', HOUR = 60 * 60 * 1000;

// The game loads as it is; every later look finds another release, put up `age` ago.
const withNewer = (age, prepare = () => {}) => async page => {
  let loaded = false;
  await prepare(page);
  await page.route('**/js/release.js', route => {
    if (!loaded) return (loaded = true, route.continue());
    const now = Date.now();
    return route.fulfill({ contentType: 'text/javascript', headers: { date: new Date(now).toUTCString(), 'last-modified': new Date(now - age).toUTCString() }, body: 'export const RELEASE = \'newer\';' });
  });
};

test('a notice offers the new version on the menus, never in a level, and tapping it reloads', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, stardust: 77 }), prepare: withNewer(HOUR) });
  await page.waitForSelector(NOTICE);
  await page.click('#playNext');
  await page.waitForSelector('#play:not([hidden])');
  assert.equal(await page.locator(NOTICE).isVisible(), false);
  await page.click('.sc-begin');
  await page.locator('.sc').waitFor({ state: 'hidden' });
  assert.equal(await page.locator(NOTICE).isVisible(), false);
  await page.close();

  const menu = await openGame({ player: aPlayer({ unlocked: 12, stardust: 77 }), prepare: withNewer(HOUR) });
  await menu.page.evaluate(() => { window.before = true; });
  await Promise.all([menu.page.waitForEvent('load'), menu.page.click(NOTICE)]);
  await menu.page.waitForSelector('#playNext');
  assert.equal(await menu.page.evaluate(() => window.before), undefined, 'a fresh page');
  assert.equal((await savedPlayer(menu.page)).stardust, 77);
  assert.deepEqual([...errors, ...menu.errors], []);
  await menu.page.close();
});

test('nothing is said while the newest version is being played, or its files are still going up', async () => {
  const same = await openGame({ player: aPlayer({ unlocked: 12 }) });
  await same.page.waitForTimeout(500);
  assert.equal(await same.page.locator(NOTICE).isVisible(), false);
  await same.page.close();
  const { page } = await openGame({ player: aPlayer({ unlocked: 12 }), prepare: withNewer(0, page => page.clock.install()) });
  await page.waitForTimeout(500);
  assert.equal(await page.locator(NOTICE).isVisible(), false);
  await page.clock.runFor(3 * 60 * 1000);
  await page.waitForSelector(NOTICE);
  await page.close();
});

test('it looks again when the game comes back into view', async () => {
  let newer = false;
  const { page } = await openGame({ player: aPlayer({ unlocked: 12 }), prepare: async page => {
    await page.clock.install();
    await page.route('**/js/release.js', route => (newer ? route.fulfill({ contentType: 'text/javascript', body: 'export const RELEASE = \'newer\';' }) : route.continue()));
  } });
  newer = true;
  await page.clock.runFor(2 * 60 * 1000);
  assert.equal(await page.locator(NOTICE).isVisible(), false);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.clock.runFor(100);
  await page.waitForSelector(NOTICE);
  await page.close();
});
