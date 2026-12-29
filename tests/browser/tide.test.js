import test from 'node:test';
import assert from 'node:assert/strict';
import { isFullMoon } from '../../js/core/moon.js';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { opensAt } from '../../js/levels/introductions.js';
import { LESSONS } from '../../js/levels/lessons.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, closeBrowser, openBrowser, openGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('a tidal board counts down to the turn, and plays on the other way after it', async () => {
  const n = opensAt('tide'), { page, errors } = await openGame({ player: aPlayer({ unlocked: n, lessons: LESSONS.map(({ id }) => id) }) });
  let state = startLevel(level(n), 1);
  const swap = async () => {
    const move = suggestMove(state);
    await swipe(page, state, move);
    ({ state } = play(state, { type: 'swap', ...move }));
    await settled(page, state.moves);
    await assertShows(page, state);
  };
  await page.click('#playNext');
  await page.waitForSelector('.sc-badges >> text=The tide turns at each Full Moon');
  await begin(page);
  assert.equal(await page.locator('.dial-title').textContent(), 'Tide turns in 7');
  const first = state.flow;
  while (!isFullMoon(state.moon)) await swap();
  assert.notDeepEqual(state.flow, first);
  await swap();
  await swap();
  assert.deepEqual(errors, []);
  await page.close();
});
