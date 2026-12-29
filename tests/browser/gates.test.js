// Moon gates on the page: shut until the moon is full, and a Moon Charm will do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { opensAt } from '../../js/levels/introductions.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, centreOf, closeBrowser, openBrowser, openGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('a Moon Charm opens the gates, and the game goes on behind them', async () => {
  const n = opensAt('gate'), { page, errors } = await openGame({ player: aPlayer({ unlocked: n }) });
  await page.click('#playNext');
  await settled(page, 0);
  assert.match(await page.locator('.sc-badges').innerText(), /\d+ moon gates/);
  await begin(page);
  let state = startLevel(level(n), 1);
  const gate = state.blockers.findIndex(blocker => blocker?.type === 'gate'), at = state.pieces.findIndex(piece => piece?.kind);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/gates-shut.png` });
  await page.click('[data-power=moonCharm]');
  const [x, y] = await centreOf(page, state, at);
  await page.mouse.click(x, y);
  await page.waitForSelector('#board[data-settled=false]');
  await settled(page, 0);
  state = play(state, { type: 'moonCharm', at }).state;
  assert.ok(gate >= 0 && !state.blockers[gate] && state.pieces[gate]);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/gates-open.png` });
  for (let turn = 1; turn <= 2; turn++) {
    const move = suggestMove(state);
    await swipe(page, state, move);
    state = play(state, { type: 'swap', ...move }).state;
    await settled(page, turn);
    await assertShows(page, state);
  }
  assert.deepEqual(errors, []);
  await page.close();
});
