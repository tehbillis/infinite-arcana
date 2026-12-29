// A bubbling pot on the page: fed until it bursts, with the game going on after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../js/core/play.js';
import { opensAt } from '../../js/levels/introductions.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, centreOf, closeBrowser, openBrowser, openGame, settled } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('a pot is fed four times, bursts, and leaves its cells to the pieces', async () => {
  const n = opensAt('pot'), { page, errors } = await openGame({ player: aPlayer({ unlocked: n, powerups: { athame: 9 } }) });
  await page.click('#playNext');
  await settled(page, 0);
  assert.match(await page.locator('.sc-badges').innerText(), /[12] bubbling pots?/);
  await begin(page);
  let state = startLevel(level(n), 1);
  const held = Number(await page.locator('[data-power=athame] .power-count').innerText());
  const at = state.blockers.findIndex(blocker => blocker?.type === 'pot');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pot-1.png` });
  for (let fed = 1; fed <= 4; fed++) {
    await page.click('[data-power=athame]');
    await page.mouse.click(...await centreOf(page, state, at + 1));
    await page.waitForSelector(`[data-power=athame] .power-count:text-is("${held - fed}")`); // a feed alone is over in a moment
    if (process.env.SHOTS && fed === 4) {
      await page.waitForTimeout(330);
      await page.screenshot({ path: `${process.env.SHOTS}/pot-3.png` });
    }
    await settled(page, 0);
    state = play(state, { type: 'athame', at: at + 1 }).state;
    await assertShows(page, state);
    if (process.env.SHOTS && fed === 3) await page.screenshot({ path: `${process.env.SHOTS}/pot-2.png` });
  }
  assert.ok(!state.blockers[at] && state.pieces[at]);
  assert.deepEqual(errors, []);
  await page.close();
});
