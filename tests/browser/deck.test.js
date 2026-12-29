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
  await page.click('.sh-fortune');
  assert.match(await page.locator('.fo-deck').innerText(), /2\/22/);
  await page.click('.fo-deck');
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
    await page.click('.sh-fortune');
    await page.waitForSelector('.fo-deck');
    await page.waitForTimeout(700);
    await shot(page, `deck-fortune-${width}`);
    const seen = () => page.locator('.fo-deck').evaluate(node => { const box = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 4)); });
    assert.ok(await seen(), 'the way to the deck is in sight without scrolling');
    await page.click('.fo-card.c1');
    await page.waitForSelector('.fortune.done');
    await page.waitForTimeout(500);
    await shot(page, `deck-drawn-${width}`);
    assert.ok(await seen(), 'and still is once a card is drawn');
    await page.click('.fo-deck');
    const cut = () => page.evaluate(() => [...document.querySelectorAll('dialog *')].filter(node => node.checkVisibility() && !node.closest('svg, .card-pic') && (node.getBoundingClientRect().right > innerWidth + 0.5 || node.getBoundingClientRect().left < -0.5)).map(node => node.className || node.tagName));
    assert.deepEqual(await cut(), []);
    await shot(page, `deck-${width}`);
    await page.click('.dk-place >> text=Wheel of Fortune');
    assert.deepEqual(await cut(), []);
    await shot(page, `deck-card-${width}`);
    await page.close();
  });
}
