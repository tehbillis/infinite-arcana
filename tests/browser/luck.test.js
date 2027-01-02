import test from 'node:test';
import assert from 'node:assert/strict';
import { REWARD } from '../../js/config.js';
import { luckFor } from '../../js/economy/streak.js';
import { aPlayer, assertShows, closeBrowser, endingWith, openBrowser, openGame, reopen, savedPlayer, settled, swipe, worstMove } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const onStreak = (n, over = {}) => aPlayer({ unlocked: n, gifted: ['athame', 'broom'], streak: 2, ...over });
const luckOn = n => luckFor(onStreak(n), n);
const lucky = Array.from({ length: 8 }, (_, i) => i + 13).find(n => luckOn(n).pieces), moonlit = lucky % 2 ? lucky - 1 : lucky + 1;
// How far a bar's words are from its middle, in pixels.
const offCentre = (page, selector) => page.locator(selector).evaluate(bar => {
  const words = document.createRange();
  words.selectNodeContents(bar.querySelector('b'));
  const [box, text] = [bar, words].map(thing => thing.getBoundingClientRect());
  return text.x + text.width / 2 - box.x - box.width / 2;
});
const tops = (page, selector) => page.locator(selector).evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));

test('home shows the streak and the Astral Reward, level with each other, and says what they do', async () => {
  const { page, errors } = await openGame({ player: onStreak(lucky, { reward: { stars: 9, opened: 0 } }) });
  assert.match(await page.locator('#streak').textContent(), /2-win streak.*2 special pieces/);
  assert.match(await page.locator('#reward').textContent(), /Astral Reward.*9\/15/);
  const [one, two] = await tops(page, '.luck-tile strong');
  assert.equal(one, two);
  assert.ok(Math.abs(await offCentre(page, '#reward .mc-bar')) < 1, 'the count sits in the middle of its bar');
  await page.click('#streak');
  assert.match(await page.locator('dialog').textContent(), /You start with a Comet and a Moon Bomb/);
  await page.click('dialog >> text=Close');
  await page.click('#reward');
  assert.match(await page.locator('dialog').textContent(), /6 more stars/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('someone still learning sees neither', async () => {
  const { page } = await openGame({ player: aPlayer({ unlocked: 9 }) });
  assert.ok(await page.locator('.luck-row').isHidden());
  await page.close();
});

for (const [n, words] of [[lucky, /a Comet and a Moon Bomb/], [moonlit, /Full Moon comes 4 moves sooner/]]) {
  test(`level ${n}’s card says what the streak brings, and a closed game keeps it`, async () => {
    const { page, errors } = await openGame({ player: onStreak(n) });
    await page.click('#playNext');
    await settled(page, 0);
    assert.match(await page.locator('.sc .luck-strip').textContent(), words);
    const { current } = await savedPlayer(page);
    assert.deepEqual(current.luck, luckOn(n));
    await page.close();
    const game = endingWith(n, 'won', undefined, current.luck), again = await openGame({ player: onStreak(n, { current: game.current }) });
    await settled(again.page, game.state.moves);
    await assertShows(again.page, game.state);
    assert.deepEqual([...errors, ...again.errors], []);
    await again.page.close();
  });
}

test('a win adds to the streak and opens a full Astral Reward, all saved at once', async () => {
  const game = endingWith(lucky, 'won', undefined, luckOn(lucky));
  const { page, errors } = await openGame({ player: onStreak(lucky, { current: game.current, reward: { stars: REWARD.stars - 1, opened: 0 } }) });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  const paid = await savedPlayer(page);
  assert.deepEqual([paid.streak, paid.reward], [3, { stars: game.ending.stars - 1, opened: 1 }]);
  await page.waitForSelector('dialog.win');
  await page.waitForSelector('.luck-won .mc-bar');
  const [streak, reward] = await tops(page, '.luck-won > div > b');
  assert.equal(streak, reward, 'the names are level');
  await page.waitForSelector('.luck-won >> text=Reward opened!', { timeout: 9000 });
  assert.match(await page.locator('.luck-won').textContent(), new RegExp(`3 wins in a row.*\\+${REWARD.gift.stardust}`));
  await reopen(page);
  await page.waitForSelector('#home:not([hidden])');
  assert.deepEqual((await savedPlayer(page)).reward, paid.reward, 'closing neither loses nor repeats it');
  assert.deepEqual(errors, []);
  await page.close();
});

test('running out of moves says the streak is at stake, and stopping ends it', async () => {
  const game = endingWith(lucky, 'lost', worstMove, luckOn(lucky));
  const { page, errors } = await openGame({ player: onStreak(lucky, { current: game.current, stardust: 0 }) });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog');
  assert.match(await page.locator('dialog').textContent(), /2 wins in a row.*ends your streak/);
  assert.equal((await savedPlayer(page)).streak, 2, 'not lost until they stop');
  await page.click('dialog >> text=Home');
  await page.waitForSelector('#home:not([hidden])');
  assert.equal((await savedPlayer(page)).streak, 0);
  assert.match(await page.locator('#streak').textContent(), /No streak/);
  assert.deepEqual(errors, []);
  await page.close();
});
