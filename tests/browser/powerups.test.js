// The powerups that are swiped or swapped, and the charms on a level's card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { OPENINGS } from '../../js/economy/openings.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, centreOf, closeBrowser, openBrowser, openGame, reopen, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const N = 58, ALL = ['athame', 'broom', 'cauldron', 'moonCharm', 'wands'];
const stocked = over => aPlayer({ unlocked: N, gifted: ALL, powerups: Object.fromEntries(ALL.map(id => [id, 1])), stardust: 200, ...over });
const shot = async (page, name) => {
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};
async function openLevel(options = {}, over = {}) {
  const { page, errors } = await openGame({ player: stocked(over), ...options });
  await page.click('#playNext');
  await settled(page, 0);
  return { page, errors, state: startLevel(level(N), 1) };
}

test('the Broom goes the way it is swiped, and the Wands swap what makes nothing', async () => {
  const { page, errors, state: start } = await openLevel({}, { powerups: { ...stocked().powerups, broom: 2 } });
  await begin(page);
  let state = start;
  const plain = i => state.pieces[i]?.kind && !state.blockers[i];
  const use = async (action, gesture) => {
    await page.click(`[data-power=${action.type}]`);
    await gesture();
    await page.waitForSelector('#board[data-settled=false]');
    await settled(page, 0);
    state = play(state, action).state;
    await assertShows(page, state);
    assert.deepEqual((await savedPlayer(page)).current.actions.at(-1), action);
  };
  const pull = (at, dx, dy) => async () => {
    const [x, y] = await centreOf(page, state, at);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
    await page.mouse.up();
  };
  const at = state.pieces.findIndex((_, i) => plain(i));
  await use({ type: 'broom', at, down: true }, pull(at, 4, 60));
  const row = state.pieces.findIndex((_, i) => plain(i));
  await use({ type: 'broom', at: row }, pull(row, 60, 4));
  const a = state.pieces.findIndex((piece, i) => plain(i) && (i + 1) % state.cols && plain(i + 1) && piece.kind !== state.pieces[i + 1].kind);
  await use({ type: 'wands', a, b: a + 1 }, () => swipe(page, state, { a, b: a + 1 }));
  await use({ type: 'moonCharm', at }, () => centreOf(page, state, at).then(([x, y]) => page.mouse.click(x, y)));
  await swipe(page, state, suggestMove(state)); // an ordinary swap again
  await settled(page, 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('charms chosen on the card are paid for when the level begins, and are there after a reload', async () => {
  const { page, errors, state } = await openLevel();
  const [comet, bomb, prism] = OPENINGS;
  await page.click('[data-charm=comet]');
  await page.click('[data-charm=prism]');
  assert.ok(await page.locator('[data-charm=bomb]').isDisabled(), 'not enough stardust left for all three');
  await page.click('[data-charm=prism]');
  await page.click('[data-charm=bomb]');
  assert.equal((await savedPlayer(page)).stardust, 200, 'choosing costs nothing');
  await begin(page);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('infiniteArcana.save')).player.current.actions.length);
  await settled(page, 0);
  const player = await savedPlayer(page), action = { type: 'opening', gifts: ['comet', 'bomb'] };
  assert.ok(prism);
  assert.deepEqual([player.stardust, player.current.actions], [200 - comet.price - bomb.price, [action]]);
  await reopen(page);
  await page.waitForSelector('main:not([hidden])');
  if (await page.locator('#playNext').isVisible()) await page.click('#playNext');
  await settled(page, 0);
  assert.equal(await page.locator('.oc').count(), 0, 'they are not sold twice');
  await begin(page);
  const opened = play(state, action).state, move = suggestMove(opened);
  await swipe(page, opened, move);
  await settled(page, 1);
  await assertShows(page, play(opened, { type: 'swap', ...move }).state);
  assert.deepEqual(errors, []);
  await page.close();
});

test('touching the board instead leaves the charms unbought', async () => {
  const { page } = await openLevel();
  await page.click('[data-charm=comet]');
  await page.mouse.click(195, 740 - 160);
  await page.waitForTimeout(400);
  const player = await savedPlayer(page);
  assert.deepEqual([player.stardust, player.current.actions], [200, []]);
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 844], [1280, 720]]) {
  test(`the card with its charms, and all five powerups, fit at ${width} x ${height}`, async () => {
    const { page } = await openLevel({ width, height }, { streak: 3 });
    await page.evaluate(() => Promise.all(document.querySelector('.sc').getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished))); // the card is dealt and turned
    await shot(page, `opening-${width}`);
    const spilt = selector => page.evaluate(chosen => [...document.querySelectorAll(chosen)].filter(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect();
      return left < 0 || right > innerWidth || top < 0 || bottom > innerHeight || node.scrollWidth > node.clientWidth + 1;
    }).map(node => `${node.className} ${node.textContent}`), selector);
    assert.deepEqual(await spilt('.sc-goals, .oc-charm, .oc-says, .sc-begin'), []);
    await begin(page);
    assert.equal(await page.locator('.power:visible').count(), 5);
    assert.deepEqual(await spilt('.power-name'), []);
    await shot(page, `powers-${width}`);
    await page.close();
  });
}
