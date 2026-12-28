// The game open twice at one address, as in a browser tab and the installed app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

// A page that can be put away and looked at again, as a phone does.
const hideable = page => page.addInitScript(() => {
  window.away = false;
  Object.defineProperty(document, 'hidden', { get: () => window.away });
  window.lookAway = away => {
    window.away = away;
    document.dispatchEvent(new Event('visibilitychange'));
  };
});
async function openTwice(options = {}) {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, lives: 4 }), ...options });
  const [app] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window.open(location.href); })]);
  await app.waitForSelector('#home:not([hidden])');
  return { page, app, errors };
}
async function turnMusicOff(page) {
  await page.click('[aria-label=Settings]');
  await page.click('.settings [name=music]');
}
const music = async page => (await savedPlayer(page)).settings.music;

test('a tab in sight takes on what the app saved, and never undoes it', async () => {
  const { page, app, errors } = await openTwice();
  await Promise.all([page.waitForEvent('load'), turnMusicOff(app)]);
  await page.waitForSelector('#home:not([hidden])');
  await page.waitForTimeout(2500); // the home screen looks at the time every second
  assert.equal(await music(app), false);
  await page.click('[aria-label=Settings]');
  assert.equal(await page.locator('.settings [name=music]').isChecked(), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a tab out of sight stays quiet, and catches up when looked at', async () => {
  const { page, app, errors } = await openTwice({ prepare: hideable });
  await page.evaluate(() => {
    window.lookAway(true);
    window.same = true;
  });
  await turnMusicOff(app);
  await page.waitForTimeout(2500);
  assert.equal(await page.evaluate(() => window.same), true, 'it does not start again unseen');
  assert.equal(await music(app), false);
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => window.lookAway(false))]);
  await page.waitForSelector('#home:not([hidden])');
  assert.equal(await music(page), false);
  assert.deepEqual(errors, []);
  await page.close();
});
