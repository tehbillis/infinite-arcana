// The tarot deck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, endingWith, openBrowser, openGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const won = to => Object.fromEntries(Array.from({ length: to }, (_, i) => [i + 1, { stars: 2, score: 900 }]));
const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });

test('a Full Moon paints a card on the victory screen, and it is in the deck', async () => {
  const game = endingWith(20, 'won');
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 20, levels: won(19), current: game.current }) });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('.dk-new:not(.v-wait)');
  assert.match(await page.locator('.dk-new').innerText(), /The Magician\s+joins your tarot deck, 2 of 22/);
  await page.waitForTimeout(900);
  await shot(page, 'deck-win');
  await page.click('dialog.win >> text=Home');
  await page.click('.sh-map');
  await page.waitForSelector('#map:not([hidden])');
  assert.match(await page.locator('.map-deck').innerText(), /2\/22/);
  await page.click('.map-deck');
  assert.equal(await page.locator('.dk-place.painted').count(), 2);
  await page.click('.dk-place >> text=The Magician');
  await page.waitForSelector('text=Everything you need is already in your hand.');
  await page.click('dialog >> text=Back');
  await page.waitForSelector('.dk-grid');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 780], [1280, 720]]) {
  test(`the deck and a card fit at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: 221, levels: won(220) }) });
    await page.click('.sh-map');
    await page.waitForSelector('#map:not([hidden])');
    await shot(page, `deck-map-${width}`);
    await page.click('.map-deck');
    const cut = () => page.evaluate(() => [...document.querySelectorAll('dialog *')].filter(node => node.checkVisibility() && !node.closest('svg, .card-pic') && (node.getBoundingClientRect().right > innerWidth + 0.5 || node.getBoundingClientRect().left < -0.5)).map(node => node.className || node.tagName));
    assert.deepEqual(await cut(), []);
    await shot(page, `deck-${width}`);
    await page.click('.dk-place >> text=Wheel of Fortune');
    assert.deepEqual(await cut(), []);
    await shot(page, `deck-card-${width}`);
    await page.close();
  });
}
