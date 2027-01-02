// The Market: one door to the Apothecary, the themes and the familiars.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const lit = page => page.locator('.mk-sign[aria-selected=true]').innerText();
const back = page => page.click('.market [aria-label=Back]');

test('each way in opens the Market at its own sign', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12 }) });
  for (const [door, sign] of [['.sh-shop', 'Apothecary'], ['[aria-label=Stardust]', 'Apothecary'], ['#familiars', 'Familiars']]) {
    await page.click(door);
    assert.equal(await lit(page), sign, door);
    await back(page);
    await page.waitForSelector('dialog', { state: 'detached' });
  }
  await page.click('[aria-label=Settings]');
  await page.click('text=Choose your pieces');
  assert.equal(await lit(page), 'Themes');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the signs change the stall, by tap or by arrow key, from its top', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 60 }) });
  await page.click('.sh-shop');
  await page.click('[data-sign=familiars]');
  await page.locator('.fm-tile').last().scrollIntoViewIfNeeded();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await lit(page), 'Themes');
  assert.equal(await page.evaluate(() => document.querySelector('.mk-goods').scrollTop), 0);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('[data-recipe]').count(), 5);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  assert.deepEqual(errors, []);
  await page.close();
});

test('the purse follows what is spent at every stall', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 60, stardust: 9000, lives: 2 }) });
  const purse = async () => Number((await page.locator('.mk-purse').innerText()).replace(/\D/g, ''));
  await page.click('.sh-shop');
  await page.click('[aria-label^="Buy Lives"]');
  assert.equal(await purse(), (await savedPlayer(page)).stardust);
  assert.equal(await page.locator('.cd-hearth .life.on').count(), 5);
  await page.click('[data-sign=themes]');
  await page.click('[aria-label^="Buy Storybook friends"]');
  await page.click('text=Buy it?');
  assert.equal(await purse(), (await savedPlayer(page)).stardust);
  await page.click('[data-sign=familiars]');
  await page.click('[data-familiar=silver]');
  await page.click('[aria-label^="Buy Silver wolf"]');
  await page.click('text=Buy it?');
  await page.click('dialog.fm-one >> text=Done');
  const { stardust, familiars } = await savedPlayer(page);
  assert.deepEqual([await purse(), familiars.owned], [stardust, ['silver']]);
  assert.deepEqual(errors, []);
  await page.close();
});

// Words wider than what holds them, things off the side, and the last of the
// goods left behind the doorstep.
const faults = page => page.evaluate(() => {
  const goods = document.querySelector('.mk-goods');
  const wide = [...document.querySelectorAll('.market *')].filter(node => node.checkVisibility() && !node.closest('svg, [aria-hidden=true], .visually-hidden') && getComputedStyle(node).display !== 'inline')
    .filter(node => node.scrollWidth > node.clientWidth + 1 || node.getBoundingClientRect().right > innerWidth + 0.5).map(node => `${node.className || node.tagName}: ${node.textContent.slice(0, 24)}`);
  const small = [...document.querySelectorAll('.market button')].filter(node => node.offsetHeight < 44 || node.offsetWidth < 44).map(node => node.textContent);
  goods.scrollTop = goods.scrollHeight;
  const last = [...goods.querySelectorAll('.mk-card, .fm-tile')].at(-1).getBoundingClientRect().bottom, step = document.querySelector('.mk-step').getBoundingClientRect();
  return { wide, small, hidden: step.height > 0 && last > step.top + 1, room: goods.clientHeight > 130 };
});
const FINE = { wide: [], small: [], hidden: false, room: true };

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [844, 390], [1280, 720]]) {
  test(`every stall fits at ${width} x ${height}`, async () => {
    const { page, errors } = await openGame({ width, height, player: aPlayer({ unlocked: 12, stardust: 123456, lives: 1 }) });
    await page.click('.sh-shop');
    for (const sign of ['apothecary', 'themes', 'familiars']) {
      await page.click(`[data-sign=${sign}]`);
      assert.deepEqual(await faults(page), FINE, sign);
    }
    assert.deepEqual(errors, []);
    await page.close();
  });
}
