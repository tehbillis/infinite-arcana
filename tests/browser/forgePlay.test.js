// Playing a level from the Moon Forge, to a win and to a loss.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVES, PAY } from '../../js/config.js';
import { suggestMove } from '../../js/core/moves.js';
import { forgedLevel, toCode, tuneForged } from '../../js/levels/forge.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, after, begin, closeBrowser, openBrowser, openGame, savedPlayer, settled, swipe, worstMove } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const EASY = toCode({ difficulty: 0, flowing: false, goal: 'collect', colours: 4, blockers: [], board: 77, aim: 5 });
const HARD = toCode({ difficulty: 3, flowing: false, goal: 'seals', colours: 6, blockers: ['tombstone'], board: 77, aim: 5 });
const weighed = page => page.waitForFunction(() => /win$|wins$|again\.$/.test(document.querySelector('#forgeVerdict')?.textContent), null, { timeout: 30000 });
const goTo = (page, link) => page.evaluate(hash => { location.hash = hash; }, link);

async function openIt(over = {}, options = {}) {
  const game = await openGame({ player: aPlayer({ unlocked: 45, ...over }), ...options });
  await game.page.click('.sh-forge');
  await game.page.waitForSelector('.forge');
  return game;
}
// The dice always fall the same way, so the falls are those of the first try.
const fixedDice = { reducedMotion: 'reduce', prepare: page => page.addInitScript(() => { Math.random = () => 0; }) };

async function play(page, code) {
  await page.fill('#forgeCode', code);
  await weighed(page);
  await page.click('.forge .sheet-actions .primary');
  await settled(page, 0);
}
// Plays a level to its end, choosing moves by `choose(state)`. Returns how it ended.
async function playOut(page, code, choose) {
  let state = startLevel(forgedLevel(code, tuneForged(code)), 1);
  for (let moves = 1; state.status === 'playing'; moves++) {
    const move = choose(state);
    await swipe(page, state, move);
    state = after(state, move);
    await settled(page, moves);
  }
  await page.waitForSelector('.fg-end');
  return state;
}

test('a win pays once, keeps its score and can beat a friend’s, and leaves the campaign alone', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 45 }), ...fixedDice });
  await goTo(page, `#forge=${EASY}.5`);
  await weighed(page);
  const before = await savedPlayer(page);
  await page.click('.forge .sheet-actions .primary');
  await settled(page, 0);
  assert.equal(await page.locator('.power:visible').count(), 0);
  const { status, score, stars } = await playOut(page, EASY, suggestMove);
  assert.equal(status, 'won');
  assert.match(await page.locator('.fg-end').innerText(), /You beat your friend’s 5/);
  assert.equal(await page.locator('#forgeScore').innerText(), score.toLocaleString());
  const saved = await savedPlayer(page);
  assert.deepEqual(saved, { ...before, stardust: before.stardust + PAY.forge[0], forge: { kept: [], scores: { [EASY]: { stars, score } } } });
  await page.click('text=Back to the Forge');
  await page.waitForSelector(`.fg-facts >> text=Your best: ${score.toLocaleString()}`);
  assert.deepEqual(errors, []);
  await page.close();
});

test('losing costs a life; so does leaving, but only after a move', async () => {
  const { page, errors } = await openIt({}, fixedDice);
  await play(page, HARD);
  await begin(page);
  await page.click('#back');
  await page.waitForSelector('.forge');
  assert.equal((await savedPlayer(page)).lives, LIVES.max);
  await play(page, HARD);
  assert.equal((await playOut(page, HARD, worstMove)).status, 'lost');
  assert.equal((await savedPlayer(page)).lives, LIVES.max - 1);
  await page.click('text=Try again');
  await settled(page, 0);
  const state = startLevel(forgedLevel(HARD, tuneForged(HARD)), 1);
  await swipe(page, state, worstMove(state));
  await settled(page, 1);
  await page.click('#back');
  await page.click('dialog button >> text=uses a life');
  await page.waitForSelector('.forge');
  assert.equal((await savedPlayer(page)).lives, LIVES.max - 2);
  assert.deepEqual(errors, []);
  await page.close();
});
