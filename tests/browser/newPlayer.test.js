import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { LIVES } from '../../js/config.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, after, assertShows, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, skipLesson, swipe, worstMove } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

test('a new player plays from the first tap to level 2', async () => {
  const { page, errors } = await openGame();
  await page.click('#playNext');
  await skipLesson(page, 'All lessons');
  await page.waitForSelector('.sc >> text="Level 1"');
  await settled(page, 0);
  let state = startLevel(level(1), 1), move = { a: 27, b: 21 }; // the one the lesson shows
  assert.match(await page.locator('#tip').textContent(), /Swipe a potion/);
  assert.match(await page.locator('.sc').textContent(), /Gather 12 potions.*in 10 moves/);
  for (let n = 1; ; n++) {
    await swipe(page, state, move);
    state = after(state, move);
    if (state.status !== 'playing') break;
    await settled(page, n);
    await assertShows(page, state);
    move = suggestMove(state);
  }
  assert.equal(state.status, 'won');
  await page.click('dialog .button.primary');
  await settled(page, 0);
  assert.match(await page.locator('#tip').textContent(), /Comet/);
  const player = await savedPlayer(page);
  assert.deepEqual([player.unlocked, player.lives, player.levels[1].score], [2, LIVES.max, state.score]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the goal is spelled out again when moves run low', async () => {
  const { current, state } = endingWith(13, 'lost', worstMove);
  const { page } = await openGame({ player: aPlayer({ unlocked: 13, current }) });
  assert.equal(state.movesLeft, 1);
  assert.match(await page.locator('#tip').textContent(), /^Last move\. Still to go: /);
  await page.close();
});

test('a touch beside the opening card sends it away, and one on it does not play the board', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, levels: { 11: { stars: 2, score: 4321 } } }) });
  await page.click('.sh-map');
  await page.click('[data-level="11"]');
  await settled(page, 0);
  assert.match(await page.locator('.sc').textContent(), /Your best4,321/);
  const card = await page.locator('.sc-card').boundingBox();
  await page.waitForTimeout(1200); // dealt and turned over
  await page.mouse.click(card.x + card.width / 2, card.y + 60);
  assert.ok(await page.locator('.sc').isVisible());
  const board = await page.locator('#board').boundingBox();
  await page.mouse.click(board.x + 3, board.y + board.height / 2);
  await page.waitForSelector('.sc', { state: 'hidden' });
  assert.deepEqual(errors, []);
  await page.close();
});
