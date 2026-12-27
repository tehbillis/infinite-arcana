import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, openBrowser, openGame, startLevelFromHome } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

// Everything showing that runs off the screen, or whose text is cut short.
const cutOff = (page, within) => page.evaluate(root => [...document.querySelectorAll(`${root} *`)]
  .filter(node => node.checkVisibility() && !node.classList.contains('visually-hidden') && !node.closest('svg'))
  .filter(node => {
    const box = node.getBoundingClientRect();
    return box.left < 0 || box.top < 0 || box.right > innerWidth + 0.5 || box.bottom > innerHeight + 0.5 || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline';
  })
  .map(node => node.id || node.className || node.tagName), within);
const smallControls = page => page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.checkVisibility() && (b.offsetHeight < 44 || b.offsetWidth < 44)).map(b => b.textContent));

for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1280, 720]]) {
  test(`nothing is cut off at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: 9 }) });
    assert.deepEqual(await cutOff(page, '#home'), []);
    assert.deepEqual(await smallControls(page), []);
    for (const name of ['Daily Fortune', 'Moon Tasks', 'Apothecary']) {
      await page.click(`.daily >> text=${name}`);
      assert.deepEqual(await cutOff(page, 'dialog'), [], name);
      await page.click('dialog >> text=Close');
    }
    await startLevelFromHome(page, 9); // the longest tip and two goals
    assert.deepEqual(await cutOff(page, '#play'), []);
    assert.deepEqual(await smallControls(page), []);
    await page.close();
  });
}
