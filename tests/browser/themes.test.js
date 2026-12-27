// Choosing how the pieces look.
import test, { after as afterAll, before } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../../js/view/pieceArt.js';
import { aPlayer, begin, closeBrowser, openBrowser, openGame, savedPlayer, settled } from './harness.js';

before(openBrowser);
afterAll(closeBrowser);

const picture = (page, canvas) => page.evaluate(selector => document.querySelector(selector).toDataURL(), canvas);

test('a theme goes on at once, everywhere, and is kept', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12 }) });
  const orb = await picture(page, '.orb-piece canvas');
  const seen = new Set([orb]);
  for (const { id, name } of THEMES.slice(1)) {
    await page.click('[aria-label=Settings]');
    await page.click('text=Choose your pieces');
    await page.click(`.theme:has-text("${name}")`);
    await page.click('text=Done');
    seen.add(await picture(page, '.orb-piece canvas'));
    assert.equal((await savedPlayer(page)).theme, id);
  }
  assert.equal(seen.size, THEMES.length, 'the home screen wears each one');
  await page.reload();
  await page.waitForSelector('main:not([hidden])');
  assert.ok(seen.has(await picture(page, '.orb-piece canvas')) && await picture(page, '.orb-piece canvas') !== orb);
  await page.click('[aria-label=Settings]');
  await page.click('text=Choose your pieces');
  assert.equal(await page.locator('[name=theme]:checked').getAttribute('value'), THEMES.at(-1).id);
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
