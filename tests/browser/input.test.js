import test from 'node:test';
import assert from 'node:assert/strict';
import { isLegalSwap, legalMoves, suggestMove } from '../../js/core/moves.js';
import { areNeighbours } from '../../js/core/board.js';
import { play } from '../../js/core/play.js';
import { assertScore, centreOf, closeBrowser, openBrowser, openGame, sameGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const after = (state, move) => play(state, { type: 'swap', ...move }).state;

test('tapping one piece and then its neighbour swaps them', async () => {
  const { page, errors } = await openGame();
  const state = sameGame(7), move = legalMoves(state)[0];
  await page.touchscreen.tap(...await centreOf(page, state, move.a));
  await page.touchscreen.tap(...await centreOf(page, state, move.b));
  await settled(page, 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a swap that makes nothing costs nothing', async () => {
  const { page, errors } = await openGame();
  const state = sameGame(7);
  const a = state.pieces.findIndex((_, i) => areNeighbours(state, i, i + 1) && !isLegalSwap(state, i, i + 1));
  await swipe(page, state, { a, b: a + 1 });
  await settled(page, 0);
  await swipe(page, state, suggestMove(state));
  await settled(page, 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a swap made while the board is settling is played afterwards', async () => {
  const { page, errors } = await openGame();
  const state = sameGame(7);
  // Two moves at the bottom of the board that leave each other alone.
  const pair = legalMoves(state).flatMap(first => {
    const next = after(state, first);
    return legalMoves(next)
      .filter(({ a, b }) => state.pieces[a].id === next.pieces[a].id && state.pieces[b].id === next.pieces[b].id)
      .map(second => [first, second]);
  })[0];
  await swipe(page, state, pair[0]);
  await swipe(page, state, pair[1]);
  await settled(page, 2);
  await assertScore(page, after(after(state, pair[0]), pair[1]));
  assert.deepEqual(errors, []);
  await page.close();
});

test('the board can be played by keyboard', async () => {
  const { page, errors } = await openGame();
  const state = sameGame(7), { a, b } = legalMoves(state)[0];
  await page.focus('#board');
  await page.keyboard.press('ArrowRight'); // shows the cursor in the first cell
  for (let row = 0; row < Math.floor(a / state.cols); row++) await page.keyboard.press('ArrowDown');
  for (let col = 0; col < a % state.cols; col++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press(b === a + 1 ? 'ArrowRight' : 'ArrowDown');
  await settled(page, 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a new board mid-animation starts clean', async () => {
  const { page, errors } = await openGame();
  const state = sameGame(7);
  await swipe(page, state, suggestMove(state));
  await page.click('#newBoard');
  await page.waitForTimeout(900);
  assert.equal(await page.locator('#board').getAttribute('data-moves'), '0');
  assert.equal(await page.locator('#score').textContent(), '0');
  assert.deepEqual(errors, []);
  await page.close();
});
