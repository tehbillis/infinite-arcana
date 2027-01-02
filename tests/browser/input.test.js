import test from 'node:test';
import assert from 'node:assert/strict';
import { isLegalSwap, legalMoves, suggestMove } from '../../js/core/moves.js';
import { areNeighbours } from '../../js/core/board.js';
import { INPUT } from '../../js/config.js';
import { RULES, play } from '../../js/core/play.js';
import { editionOf, level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { after, aPlayer, assertShows, begin, centreOf, closeBrowser, openBrowser, openGame, reopen, savedPlayer, settled, startLevelFromHome, swipe, tapTwice } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const LEVEL = 12;
async function openLevel(options = {}, n = LEVEL) {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 17, gifted: ['athame', 'broom', 'cauldron'], powerups: { athame: 1, broom: 1, cauldron: 1 } }), ...options });
  return { page, errors, state: await startLevelFromHome(page, n) };
}

test('tapping one piece and then its neighbour swaps them', async () => {
  const { page, errors, state } = await openLevel();
  const move = legalMoves(state)[0];
  await page.touchscreen.tap(...await centreOf(page, state, move.a));
  await page.touchscreen.tap(...await centreOf(page, state, move.b));
  await settled(page, 1);
  await assertShows(page, after(state, move));
  assert.deepEqual(errors, []);
  await page.close();
});

// Level 13 after one move, with a Comet, a Moon Bomb and a Prism on the board.
function withSpecials() {
  const luck = { pieces: ['comet', 'bomb', 'prism'] }, start = startLevel(level(13), 1, luck), swap = { type: 'swap', ...legalMoves(start).find(({ a, b }) => !start.pieces[a].special && !start.pieces[b].special) };
  const state = play(start, swap).state, at = state.pieces.findIndex(piece => piece?.special === 'bomb');
  return { state, at, player: aPlayer({ unlocked: 14, gifted: ['athame', 'broom'], current: { n: 13, attempt: 1, actions: [swap], bought: 0, rules: RULES, edition: editionOf(13), luck } }) };
}

test('two quick taps set a special piece off for one move, and two slow ones do not', async () => {
  const { state, at, player } = withSpecials(), { page, errors } = await openGame({ player });
  await settled(page, 1);
  await tapTwice(page, state, at, INPUT.doubleTap + 200);
  await page.waitForTimeout(300);
  await settled(page, 1);
  await assertShows(page, state);
  await page.waitForTimeout(INPUT.doubleTap);
  await tapTwice(page, state, at);
  await settled(page, 2);
  const next = play(state, { type: 'setOff', at }).state;
  await assertShows(page, next);
  assert.deepEqual((await savedPlayer(page)).current.actions.at(-1), { type: 'setOff', at });
  await reopen(page);
  await settled(page, 2);
  await assertShows(page, next);
  assert.deepEqual(errors, []);
  await page.close();
});

test('by keyboard, Enter twice sets a special piece off and Escape puts it down', async () => {
  const { state, at, player } = withSpecials(), { page, errors } = await openGame({ player });
  await settled(page, 1);
  await page.focus('#board');
  await page.keyboard.press('ArrowRight');
  for (let row = 0; row < Math.floor(at / state.cols); row++) await page.keyboard.press('ArrowDown');
  const here = async () => page.locator('#play [aria-live]').last().textContent();
  for (let n = 0; n < state.cols && !/moon bomb/.test(await here()); n++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await settled(page, 1);
  await page.keyboard.press('Enter');
  assert.match(await here(), /Enter again sets it off/);
  await page.keyboard.press('Enter');
  await settled(page, 2);
  await assertShows(page, play(state, { type: 'setOff', at }).state);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a swap that makes nothing costs nothing', async () => {
  const { page, errors, state } = await openLevel();
  const a = state.pieces.findIndex((_, i) => state.pieces[i] && state.pieces[i + 1] && areNeighbours(state, i, i + 1) && !isLegalSwap(state, i, i + 1));
  await swipe(page, state, { a, b: a + 1 });
  await settled(page, 0);
  await assertShows(page, state);
  assert.equal((await savedPlayer(page)).current.actions.length, 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a swap made while the board is settling is played afterwards', async () => {
  const { page, errors, state } = await openLevel();
  // Two moves that leave each other's pieces where they are.
  const [first, second] = legalMoves(state).flatMap(one => {
    const next = after(state, one);
    return legalMoves(next).filter(({ a, b }) => state.pieces[a]?.id === next.pieces[a].id && state.pieces[b]?.id === next.pieces[b].id).map(two => [one, two]);
  })[0];
  await swipe(page, state, first);
  await swipe(page, state, second);
  await settled(page, 2);
  await assertShows(page, after(after(state, first), second));
  assert.deepEqual(errors, []);
  await page.close();
});

test('the board can be played by keyboard', async () => {
  const { page, errors, state } = await openLevel({}, 1);
  const { a, b } = legalMoves(state)[0];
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

test('each powerup works, uses one up, and never uses a move', async () => {
  const { page, errors, state: start } = await openLevel();
  let state = start;
  const at = state.pieces.findIndex((piece, i) => piece && !state.blockers[i]);
  for (const type of ['athame', 'broom', 'cauldron']) {
    await page.click(`[data-power=${type}]`);
    await page.mouse.click(...await centreOf(page, state, at));
    await page.waitForSelector('#board[data-settled=false]');
    await settled(page, 0);
    state = play(state, { type, at }).state;
    await assertShows(page, state);
  }
  const player = await savedPlayer(page);
  assert.deepEqual(player.powerups, { athame: 0, broom: 0, cauldron: 0, moonCharm: 0, wands: 0 });
  assert.equal(player.current.actions.length, 3);
  assert.deepEqual(errors, []);
  await page.close();
});

test('each powerup has a card: how many are left, face down when there are none or it is still locked', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 17, gifted: ['athame', 'broom'], powerups: { ...aPlayer().powerups, athame: 2 } }) });
  await page.click('#playNext');
  await settled(page, 0);
  await begin(page);
  assert.deepEqual(await page.locator('.power').evaluateAll(cards => cards.map(card => [card.innerText.split(/\s*\n\s*/).filter(Boolean).join(' '), card.classList.contains('down'), card.disabled])),
    [['2 Athame', false, false], ['+ Broom', true, false], ['Level 34', true, true]]);
  await page.click('[data-power=athame]');
  assert.equal(await page.locator('[data-power=athame]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#play, #play *')].filter(node => node.scrollTop).map(node => node.className)), [], 'nothing slides up to show the rest of a card');
  await page.click('[data-power=athame]'); // put back
  await page.click('[data-power=broom]');
  await page.waitForSelector('dialog[open] >> text=Witch’s Broom');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the game plays with motion reduced', async () => {
  const { page, errors, state } = await openLevel({ reducedMotion: 'reduce' });
  const move = suggestMove(state);
  await swipe(page, state, move);
  await settled(page, 1);
  await assertShows(page, after(state, move));
  assert.deepEqual(errors, []);
  await page.close();
});
