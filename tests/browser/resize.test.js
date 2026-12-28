import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, openBrowser, openGame, startLevelFromHome } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

// The board changes size when the words under it do. Changing a canvas's size
// wipes it, so it has to be drawn again before the player sees it.
test('the board never blinks when it changes size', async () => {
  const { page } = await openGame({ player: aPlayer({ unlocked: 12 }) });
  await startLevelFromHome(page, 11);
  const blank = await page.evaluate(async () => {
    const board = document.querySelector('#board'), seen = [];
    const isBlank = () => board.getContext('2d', { willReadFrequently: true }).getImageData(0, board.height / 2, board.width, 1).data.every(value => value === 0);
    // Made after the game's own, so told after it, in the same frame.
    const watcher = new ResizeObserver(() => seen.push(isBlank()));
    watcher.observe(board);
    for (const height of [300, 320, 340]) {
      board.style.height = `${height}px`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    }
    return seen;
  });
  assert.ok(blank.length >= 3, 'it changed size');
  assert.ok(blank.every(was => !was), `blank at ${blank}`);
  await page.close();
});
