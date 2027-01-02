// Choosing how the pieces look.
import test, { after as afterAll, before } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../js/view/pieceArt.js';
import { THEME_PRICES } from '../../js/config.js';
import { aPlayer, begin, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

before(openBrowser);
afterAll(closeBrowser);

const picture = (page, canvas) => page.evaluate(selector => document.querySelector(selector).toDataURL(), canvas);

test('a theme goes on at once, everywhere, and is kept', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, themes: { owned: THEMES.map(({ id }) => id), tried: [], trying: null } }) });
  const orb = await picture(page, '.orb-piece canvas');
  const seen = new Set([orb]);
  for (const { id, name } of THEMES.slice(1)) {
    await page.click('[aria-label=Settings]');
    await page.click('text=Choose your pieces');
    await page.click(`[aria-label="Put on ${name}"]`);
    await page.click('.market [aria-label=Back]');
    seen.add(await picture(page, '.orb-piece canvas'));
    assert.equal((await savedPlayer(page)).theme, id);
  }
  assert.equal(seen.size, THEMES.length, 'the home screen wears each one');
  await page.reload();
  await page.waitForSelector('main:not([hidden])');
  assert.ok(seen.has(await picture(page, '.orb-piece canvas')) && await picture(page, '.orb-piece canvas') !== orb);
  await page.click('[aria-label=Settings]');
  await page.click('text=Choose your pieces');
  assert.equal(await page.locator('.th-card.on').getAttribute('data-theme'), THEMES.at(-1).id);
  const shown = await Promise.all(THEMES.map(({ id }) => picture(page, `[data-theme=${id}] canvas`)));
  assert.equal(new Set(shown).size, THEMES.length, 'each card shows its own pieces');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the board wears the chosen theme', async () => {
  const boards = await Promise.all(THEMES.map(async ({ id }) => {
    const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, theme: id }) });
    await page.click('#playNext');
    await settled(page, 0);
    await begin(page);
    const board = await picture(page, '#board');
    assert.deepEqual(errors, []);
    await page.close();
    return board;
  }));
  assert.equal(new Set(boards).size, THEMES.length);
});

const openThemes = async page => {
  await page.click('[aria-label=Settings]');
  await page.click('text=Choose your pieces');
};
const cost = THEME_PRICES.friends;

test('a theme is tried until a level ends, then offered, and bought', async () => {
  const game = endingWith(12, 'won'), mine = aPlayer({ unlocked: 12, stardust: cost + 10, current: game.current });
  const { page, errors } = await openGame({ player: { ...mine, themes: { owned: [], tried: ['friends'], trying: 'friends' } } });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.click('dialog.win >> text=Home');
  await page.waitForSelector('dialog >> text=Keep Storybook friends?');
  const without = await picture(page, '.orb-piece canvas');
  const { stardust } = await savedPlayer(page);
  await page.click('dialog >> text=Keep it');
  assert.notEqual(await picture(page, '.orb-piece canvas'), without);
  const player = await savedPlayer(page);
  assert.deepEqual([stardust - player.stardust, player.theme, player.themes], [cost, 'friends', { owned: ['friends'], tried: ['friends'], trying: null }]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('themes not bought can be tried once, and buying asks first', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, stardust: cost }) });
  const orb = await picture(page, '.orb-piece canvas');
  await openThemes(page);
  assert.equal(await page.locator('.th-card .mk-buy:disabled').count(), 2, 'the dearer two are out of reach');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/themes.png` });
  await page.click('[aria-label="Try Gilded enamel for a level"]');
  assert.equal(await page.locator('[aria-label="Try Gilded enamel for a level"]').count(), 0);
  assert.notEqual(await picture(page, '.orb-piece canvas'), orb);
  await page.click('[aria-label="Put on Tarot foil"]');
  assert.equal(await picture(page, '.orb-piece canvas'), orb);
  assert.equal(await page.locator('[aria-label="Try Gilded enamel for a level"]').count(), 0, 'one try each');
  await page.click(`[aria-label="Buy Storybook friends for ${cost} stardust"]`);
  assert.equal((await savedPlayer(page)).stardust, cost);
  await page.click('text=Buy it?');
  const player = await savedPlayer(page);
  assert.deepEqual([player.stardust, player.theme], [0, 'friends']);
  assert.deepEqual(errors, []);
  await page.close();
});
