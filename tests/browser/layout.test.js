import test from 'node:test';
import assert from 'node:assert/strict';
import { isFlowing } from '../../js/core/flow.js';
import { level } from '../../js/levels/levels.js';
import { aPlayer, closeBrowser, openBrowser, openGame, settled, startLevelFromHome } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

// Everything showing that runs off the screen, or whose text is cut short. What
// scrolls may run on below, and decoration may spread past its box.
const cutOff = (page, within) => page.evaluate(root => [...document.querySelectorAll(`${root} *`)]
  .filter(node => node.checkVisibility() && !node.classList.contains('visually-hidden') && !node.closest('svg, [aria-hidden=true], .fo-card') && !node.matches('.play-btn, .orb-stage, .power, .ribbon'))
  .filter(node => {
    const box = node.getBoundingClientRect(), scrolls = node.closest('.home, .sheet-body, .map-list');
    return box.left < 0 || box.right > innerWidth + 0.5 || !scrolls && (box.top < 0 || box.bottom > innerHeight + 0.5) || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline';
  })
  .map(node => node.id || node.className || node.tagName), within);
const smallControls = page => page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.checkVisibility() && (b.offsetHeight < 44 || b.offsetWidth < 44)).map(b => b.textContent));

// The flowing level with familiars and another goal that has the most kinds of blocker.
const FULLEST = Array.from({ length: 280 }, (_, i) => ({ n: i + 21, ...level(i + 21) }))
  .filter(({ layout, goals }) => isFlowing(layout.flow) && goals.length > 1 && goals.some(goal => goal.type === 'familiars'))
  .map(({ n, layout }) => ({ n, kinds: new Set(layout.blockers.filter(Boolean)).size }))
  .reduce((best, one) => (one.kinds > best.kinds ? one : best)).n;

for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1280, 720]]) {
  test(`nothing is cut off at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: 9 }) });
    assert.deepEqual(await cutOff(page, '#home'), []);
    assert.deepEqual(await smallControls(page), []);
    for (const name of ['fortune', 'shop']) {
      await page.click(`.sh-${name}`);
      assert.deepEqual(await cutOff(page, 'dialog'), [], name);
      assert.deepEqual(await smallControls(page), [], name);
      await page.click('dialog >> text=/^(Close|Later)$/');
    }
    await page.click('.sh-map');
    assert.deepEqual(await cutOff(page, '#map'), []);
    assert.deepEqual(await smallControls(page), []);
    await page.click('#mapBack');
    await startLevelFromHome(page, 9); // the longest tip and two goals
    assert.deepEqual(await cutOff(page, '#play'), []);
    assert.deepEqual(await smallControls(page), []);
    await page.close();
  });

  test(`the fullest opening card fits at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: FULLEST, streak: 12, gifted: ['athame', 'broom', 'cauldron'] }) });
    assert.deepEqual(await cutOff(page, '#home'), []);
    assert.deepEqual(await smallControls(page), []);
    await page.click('#playNext');
    await settled(page, 0);
    await page.waitForTimeout(1300); // dealt and turned over
    assert.match(await page.locator('.sc').textContent(), /lit doorways.*12 wins in a row/);
    assert.deepEqual(await cutOff(page, '.sc'), []);
    await page.close();
  });

  test(`the wordiest lesson fits at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: 1, lessons: ['match', 'comet', 'bomb', 'prism'] }) });
    await page.click('#playNext');
    await page.waitForSelector('.sc >> text=Moves to spare');
    await page.waitForTimeout(1300);
    assert.deepEqual(await cutOff(page, '.sc'), []);
    assert.deepEqual(await smallControls(page), []);
    await page.close();
  });

  test(`choosing the pieces fits at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: 12 }) });
    await page.click('[aria-label=Settings]');
    await page.waitForTimeout(500);
    assert.deepEqual(await cutOff(page, 'dialog[open]'), []);
    await page.click('text=Choose your pieces');
    await page.waitForTimeout(500);
    assert.deepEqual(await cutOff(page, 'dialog[open]'), []);
    assert.deepEqual(await smallControls(page), []);
    await page.close();
  });
}
