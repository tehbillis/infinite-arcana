// Ghosts on the page: they drift with each move, and catching them counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { opensAt } from '../../js/levels/introductions.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, closeBrowser, openBrowser, openGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const N = opensAt('ghost');
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };

test('ghosts drift and are caught on the page as in the rules', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: N }) });
  await page.click('#playNext');
  await settled(page, 0);
  let state = startLevel(level(N), 1), drifts = 0;
  await page.waitForTimeout(process.env.SHOTS ? 1200 : 0);
  await shot(page, 'ghosts-card');
  assert.match(await page.locator('.sc-goals').innerText(), /Catch \d+ ghosts/);
  await begin(page);
  const total = state.goals[0].left;
  // The page keeps up only if every swap is where the rules have it, ghosts and all.
  for (let turn = 1; turn <= 5 && state.status === 'playing'; turn++) {
    const move = suggestMove(state);
    await swipe(page, state, move);
    const next = play(state, { type: 'swap', ...move });
    drifts += next.events.filter(({ type }) => type === 'drifted').length;
    state = next.state;
    if (state.status !== 'playing') break;
    await settled(page, turn);
    await assertShows(page, state);
  }
  await shot(page, 'ghosts-play');
  assert.ok(drifts > 0 && state.goals[0].left < total, 'some drifted, and some were caught');
  assert.deepEqual(errors, []);
  await page.close();
});
