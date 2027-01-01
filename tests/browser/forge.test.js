// The Moon Forge: making a level, keeping it and sending it on. Playing one is
// forgePlay.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromCode, nameOf, toCode } from '../../js/levels/forge.js';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const EASY = toCode({ difficulty: 0, way: 'falling', goal: 'collect', colours: 4, blockers: [], board: 77, aim: 5 });
// The first level with the longest name there is.
const LONG_NAME = Array.from({ length: 4000 }, (_, aim) => toCode({ ...fromCode(EASY), board: aim >> 10, aim: aim & 1023 })).find(code => nameOf(code) === 'The Whispering Staircase');
const codeOn = async page => (await page.inputValue('#forgeCode')).replace(' ', '');
const weighed = page => page.waitForFunction(() => /win$|wins$|again\.$/.test(document.querySelector('#forgeVerdict')?.textContent), null, { timeout: 30000 });
const goTo = (page, link) => page.evaluate(hash => { location.hash = hash; }, link);

async function openIt(over = {}, options = {}) {
  const game = await openGame({ player: aPlayer({ unlocked: 45, ...over }), ...options });
  await game.page.click('.sh-forge');
  await game.page.waitForSelector('.forge');
  return game;
}
test('choices change what they name and nothing else, and the bot weighs each level', async () => {
  const { page, errors } = await openIt();
  await weighed(page);
  const first = fromCode(await codeOn(page));
  await page.click('.fg-rack[aria-label=Goal] >> text=Wax seals');
  const second = fromCode(await codeOn(page));
  assert.deepEqual(second, { ...first, goal: 'seals' });
  await page.click('.fg-rack[aria-label=Blockers] >> [aria-label=Thorns]');
  await page.click('.fg-rack[aria-label=Blockers] >> [aria-label=Nightshade]');
  assert.deepEqual(fromCode(await codeOn(page)).blockers, ['thorns', 'nightshade']);
  await page.click('.fg-dice >> text=New goal');
  const third = fromCode(await codeOn(page));
  assert.deepEqual([third.board, third.goal, third.blockers], [first.board, 'seals', ['thorns', 'nightshade']]);
  assert.match(await page.locator('.fg-facts').innerText(), /Break \d+ wax seals/);
  assert.equal(await page.locator('.forge .sheet-actions .primary').isDisabled(), true, 'not before it is weighed');
  await weighed(page);
  assert.equal(await page.locator('.forge .sheet-actions .primary').isDisabled(), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test('later obstacles are locked until they are met, and take a longer code', async () => {
  const early = await openIt();
  assert.equal(await early.page.locator('.fg-rack[aria-label=Blockers] >> [aria-label=Lanterns]').isDisabled(), true);
  assert.equal(await early.page.locator('.fg-rack[aria-label=Board] >> [aria-label=Tide]').isDisabled(), true);
  await early.page.close();
  const { page, errors } = await openIt({ unlocked: 140 });
  await page.click('.fg-rack[aria-label=Goal] >> [aria-label=Familiars]');
  await page.click('.fg-rack[aria-label=Board] >> [aria-label=Tide]');
  await page.click('.fg-rack[aria-label=Blockers] >> [aria-label="Bubbling pots"]');
  const code = await codeOn(page), wish = fromCode(code);
  assert.deepEqual([code.length, wish.way, wish.blockers], [9, 'tide', ['pot']]);
  assert.notEqual(wish.goal, 'familiars', 'which would be home at once when the tide turns');
  await weighed(page);
  await page.click('.fg-dice >> text=Both');
  await page.fill('#forgeCode', code.toLowerCase());
  assert.equal(await codeOn(page), code);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a code typed in brings its level, a slip is said so, and a kept level stays on the shelf', async () => {
  const { page, errors } = await openIt();
  await page.fill('#forgeCode', `${EASY.slice(0, 7)}${EASY[7] === 'A' ? 'B' : 'A'}`);
  const slip = fromCode(`${EASY.slice(0, 7)}${EASY[7] === 'A' ? 'B' : 'A'}`);
  if (!slip) await page.waitForSelector('text=No level has that code');
  await page.fill('#forgeCode', EASY.toLowerCase());
  assert.equal(await codeOn(page), EASY);
  assert.equal(await page.locator('.fg-potion[aria-pressed=true] b').innerText(), 'Gentle');
  await page.click('text=Keep it');
  assert.deepEqual((await savedPlayer(page)).forge.kept, [EASY]);
  await page.click('.fg-dice >> text=Both');
  assert.notEqual(await codeOn(page), EASY);
  await page.click('.fg-kept');
  assert.equal(await codeOn(page), EASY);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a friend’s link opens their level with their score to beat, once', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 20 }) });
  await goTo(page, `#forge=${EASY}.4321`);
  await page.waitForSelector('.forge >> text=A friend scored 4,321');
  assert.equal(await codeOn(page), EASY);
  assert.equal(new URL(page.url()).hash, '');
  await weighed(page);
  await page.click('.forge .sheet-actions .primary');
  await page.waitForSelector('.sc >> text=A friend scored 4,321');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a link reaches someone still learning later, and nonsense in one does no harm', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 4 }) });
  await goTo(page, `#forge=${EASY}`);
  await page.waitForSelector('text=A challenge from a friend');
  assert.deepEqual((await savedPlayer(page)).forge.kept, [EASY]);
  await page.click('text=Lovely');
  await goTo(page, '#forge=<img src=x>');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('dialog').count(), 0);
  assert.equal(await page.locator('.sh-forge').count(), 0, 'and the Forge is not open yet');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[360, 640], [390, 844], [1280, 720]]) {
  test(`the Moon Forge and a full shelf fit at ${width} x ${height}`, async () => {
    const { page } = await openGame({ player: aPlayer({ unlocked: 140 }), width, height, prepare: one => one.addInitScript(() => { window.ARCANA_SERVER = 'http://127.0.0.1:1/'; }) });
    const cut = root => page.evaluate(within => [...document.querySelectorAll(`${within} *`)].filter(node => node.checkVisibility() && !node.closest('svg, [aria-hidden=true]') && !node.matches('.ribbon') && !node.matches('.play-btn, .orb-stage, input'))
      .filter(node => node.getBoundingClientRect().right > innerWidth + 0.5 || node.getBoundingClientRect().left < 0 || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline').map(node => node.id || node.className || node.tagName), root);
    await page.waitForTimeout(1200);
    if (await page.locator('dialog').count()) await page.click('dialog >> text=Not now');
    assert.equal(await page.locator('.shelf .curio, .rv-half').count(), 6);
    assert.deepEqual(await cut('#home'), []);
    await page.click('.sh-forge');
    await weighed(page);
    await page.click('text=Keep it');
    assert.deepEqual(await cut('dialog'), []);
    await page.fill('#forgeCode', LONG_NAME);
    await weighed(page);
    await page.click('.forge .sheet-actions .primary');
    await page.waitForTimeout(1300);
    assert.deepEqual(await cut('.sc'), []);
    const title = await page.locator('.sc .ribbon h2').evaluate(node => {
      const words = document.createRange();
      words.selectNodeContents(node);
      return [words.getBoundingClientRect().width, node.parentElement.clientWidth, words.getClientRects().length];
    });
    assert.ok(title[0] <= title[1] - 8 && title[2] === 1, `the longest name keeps to its ribbon: ${title}`);
    await page.close();
  });
}
