import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVES, MORE_MOVES, PRICES } from '../../js/config.js';
import { suggestMove } from '../../js/core/moves.js';
import { goalCount, goalText } from '../../js/screens/goals.js';
import { almostOver, aPlayer, closeBrowser, endingWith, openBrowser, openGame, reopen, savedPlayer, settled, swipe, worstMove } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const lostGame = endingWith(13, 'lost', worstMove);
const openAt = (game, over = {}) => openGame({ player: aPlayer({ unlocked: 14, gifted: ['athame', 'broom'], current: game.current, ...over }) });

test('losing offers more moves, and closing the game does not escape it', async () => {
  const { page, errors } = await openAt(lostGame, { stardust: 100 });
  await settled(page, lostGame.state.moves);
  await swipe(page, lostGame.state, lostGame.last);
  await page.waitForSelector('dialog');
  const sheet = await page.locator('dialog').textContent();
  for (const goal of lostGame.ending.goals) assert.ok(sheet.includes(goalText(goal, lostGame.ending)) && (!goal.left || sheet.includes(`${goalCount(goal, goal.left)} to go`)), sheet);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200); // time for a forced close to go through
  await page.waitForSelector('dialog[open]', { timeout: 2000 }); // it must be answered
  await reopen(page);
  await page.waitForSelector('dialog');
  await page.click(`text=${MORE_MOVES} more moves`);
  await page.waitForFunction(count => document.querySelector('#moves').textContent === String(count), MORE_MOVES);
  const player = await savedPlayer(page);
  assert.deepEqual([player.stardust, player.lives], [100 - PRICES.moreMoves, LIVES.max]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('trying again uses a life and starts the next attempt', async () => {
  const { page, errors } = await openAt(lostGame, { stardust: 0 });
  await settled(page, lostGame.state.moves);
  await swipe(page, lostGame.state, lostGame.last);
  await page.click('text=Try again');
  await settled(page, 0);
  const player = await savedPlayer(page);
  assert.deepEqual([player.lives, player.current.attempt], [LIVES.max - 1, lostGame.current.attempt + 1]);
  const [attempt] = await page.evaluate(() => JSON.parse(localStorage.getItem('infiniteArcana.attempts')));
  assert.deepEqual([attempt.level, attempt.won, attempt.movesLeft], [13, false, 0]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('leaving part way asks first; with no lives left the game rests', async () => {
  const { page, errors } = await openAt(lostGame, { lives: 1 });
  await settled(page, lostGame.state.moves);
  await page.click('#back');
  await page.click('dialog .button:has-text("Leave")');
  await page.waitForSelector('#home:not([hidden])');
  assert.equal((await savedPlayer(page)).lives, 0);
  await page.click('.sh-map');
  await page.click('[data-level="13"]');
  assert.match(await page.locator('dialog').textContent(), /Rest a moment/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a level worked out again since it was saved is let go without costing a life or the streak', async () => {
  const { page } = await openAt({ current: { ...almostOver(200, suggestMove).current, edition: undefined } }, { unlocked: 200, streak: 5 });
  await page.waitForSelector('#home:not([hidden])', { timeout: 5000 });
  const player = await savedPlayer(page);
  assert.deepEqual([player.current, player.lives, player.streak], [null, LIVES.max, 5]);
  await page.close();
});

test('a level saved under older rules is let go without costing a life', async () => {
  const { page } = await openAt({ current: { ...lostGame.current, rules: 1 } });
  await page.waitForSelector('#home:not([hidden])');
  const player = await savedPlayer(page);
  assert.deepEqual([player.current, player.lives], [null, LIVES.max]);
  await page.close();
});
