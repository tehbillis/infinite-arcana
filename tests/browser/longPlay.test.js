import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { assertScore, closeBrowser, openBrowser, openGame, sameGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const after = (state, move) => play(state, { type: 'swap', ...move }).state;

test('a swipe makes a move, and the screen agrees with the rules', async () => {
  const { page, errors } = await openGame();
  let state = sameGame(7);
  for (let n = 1; n <= 9; n++) { // through a Full Moon
    const move = suggestMove(state);
    await swipe(page, state, move);
    await settled(page, n);
    state = after(state, move);
    await assertScore(page, state);
  }
  assert.deepEqual(errors, []);
  await page.close();
});
