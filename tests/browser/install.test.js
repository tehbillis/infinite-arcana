import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, openBrowser, openGame } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const openIt = (options = {}) => openGame({ player: aPlayer({ unlocked: 12 }), ...options });
const press = async page => {
  await page.click('[aria-label=Settings]');
  await page.click('dialog >> text=Install the game');
};
// What Chrome sends when the game can be installed.
const offer = (page, outcome) => page.evaluate(answer => {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  window.asked = 0;
  event.prompt = async () => { window.asked += 1; };
  event.userChoice = Promise.resolve({ outcome: answer });
  dispatchEvent(event);
}, outcome);

test('Settings installs the game with the browser’s own question', async () => {
  const { page, errors } = await openIt();
  await offer(page, 'accepted');
  await press(page);
  await page.waitForSelector('dialog[open] >> text=golden infinity');
  assert.equal(await page.evaluate(() => window.asked), 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('saying no is the end of it, and the steps are there next time', async () => {
  const { page, errors } = await openIt();
  await offer(page, 'dismissed');
  await press(page);
  await page.waitForFunction(() => window.asked === 1);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await press(page);
  await page.waitForSelector('dialog[open] >> text=your browser’s menu');
  assert.deepEqual(errors, []);
  await page.close();
});

test('an iPhone shows its own steps', async () => {
  const { page, errors } = await openIt({ width: 360, height: 640, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  await press(page);
  await page.waitForSelector('dialog[open] >> text=Tap the Share button');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the installed game does not offer to install itself', async () => {
  const { page } = await openIt({ prepare: page => page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true })) });
  await page.click('[aria-label=Settings]');
  await page.waitForSelector('dialog[open] >> text=How to play');
  assert.equal(await page.locator('text=Install the game').count(), 0);
  await page.close();
});
