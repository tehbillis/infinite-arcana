// An installed game on a phone: its own bars lie over the page's edges, and
// its back button goes back a step, leaving the game only from home.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aPlayer, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const TOP = 32, BOTTOM = 48; // an Android phone with three buttons along the bottom
const atHome = '#home:not([hidden])';

async function withBars(page) {
  const phone = await page.context().newCDPSession(page);
  await phone.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: TOP, topMax: TOP, bottom: BOTTOM, bottomMax: BOTTOM } });
}
// Buttons that lie even partly under one of the phone's bars.
const covered = (page, within) => page.evaluate(([root, top, bottom]) => [...document.querySelectorAll(`${root} button`)].filter(node => node.checkVisibility())
  .filter(node => node.getBoundingClientRect().top < top || node.getBoundingClientRect().bottom > innerHeight - bottom).map(node => node.textContent || node.getAttribute('aria-label')), [within, TOP, BOTTOM]);
const back = page => page.evaluate(() => new Promise(done => {
  addEventListener('popstate', () => setTimeout(done, 50), { once: true });
  history.back();
}));
// Whether a press of back would stay in the game.
const keeps = page => page.evaluate(() => history.state?.back === 1);

const busy = (n, game) => aPlayer({ unlocked: n, streak: 3, levels: Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, { stars: 3, score: 900 }])), current: game.current });
async function win(page, game) {
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog.win');
  await page.click('.victory .card-pic'); // all the rewards at once
  await page.waitForTimeout(400);
}

for (const [width, height] of [[360, 740], [412, 860]]) {
  test(`the victory screen keeps its buttons clear of the phone's own at ${width} x ${height}`, async () => {
    const game = endingWith(387, 'won'), { page } = await openGame({ width, height, player: busy(387, game) });
    await withBars(page);
    await win(page, game);
    assert.equal(await page.locator('dialog.win .sheet-actions button').count(), 3);
    assert.deepEqual(await covered(page, 'dialog.win .sheet-actions'), []);
    await page.close();
  });

  test(`so do the other windows at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: aPlayer({ unlocked: 60 }) });
    await withBars(page);
    for (const [open, within] of [['.sh-shop', '.market .mk-top'], ['.sh-decks', '.hand-of-decks .hd-top'], ['.sh-forge', '.forge .sheet-actions'], ['[aria-label=Settings]', '.settings .sheet-actions']]) {
      await page.click(open);
      await page.waitForTimeout(450);
      assert.ok(await page.locator(`${within} button`).count(), `${open} has its buttons`);
      assert.deepEqual(await covered(page, within), [], open);
      await back(page);
    }
    await page.click('#playNext');
    await page.waitForTimeout(1300);
    assert.ok(await page.evaluate(bottom => document.querySelector('.sc-card').getBoundingClientRect().bottom <= innerHeight - bottom, BOTTOM), 'the opening card');
    await page.close();
  });
}

test('back on the victory screen goes home', async () => {
  const game = endingWith(12, 'won'), { page, errors } = await openGame({ player: aPlayer({ unlocked: 14, current: game.current }) });
  await win(page, game);
  await back(page);
  await page.waitForSelector(atHome);
  assert.equal(await page.locator('dialog').count(), 0);
  await page.waitForFunction(() => history.state?.back !== 1); // the next press leaves the game
  assert.equal((await savedPlayer(page)).levels[12].stars, game.ending.stars);
  assert.deepEqual(errors, []);
  await page.close();
});

test('back closes a window, and goes home from the Star Map', async () => {
  const { page } = await openGame({ player: aPlayer({ unlocked: 14 }) });
  assert.ok(!await keeps(page), 'at home back leaves');
  await page.click('.sh-shop');
  await page.waitForSelector('dialog.market');
  await back(page);
  assert.equal(await page.locator('dialog').count(), 0);
  await page.click('.sh-map');
  await page.waitForSelector('#map:not([hidden])');
  assert.ok(await keeps(page));
  await back(page);
  await page.waitForSelector(atHome);
  await page.waitForFunction(() => history.state?.back !== 1);
  await page.close();
});

test('back in a level asks first, and again keeps playing', async () => {
  const game = endingWith(12, 'won'), { page } = await openGame({ player: aPlayer({ unlocked: 14, current: game.current }) });
  await settled(page, game.state.moves);
  await back(page);
  await page.waitForSelector('dialog >> text=Leave this level?');
  await back(page);
  assert.equal(await page.locator('dialog').count(), 0);
  assert.ok(await page.locator('#play').isVisible());
  assert.ok((await savedPlayer(page)).current, 'the level is still there');
  await page.close();
});

// Closing a window also takes back its history entry, and the browser drops a
// reload that meets one: a backup code would be taken and not shown.
for (const [when, waits] of [['as', false], ['just after', true]]) {
  test(`the game can start again ${when} a window closes`, async () => {
    for (let i = 0; i < 5; i++) {
      const { page } = await openGame({ player: aPlayer({ unlocked: 14 }) });
      await page.click('[aria-label=Settings]');
      await page.waitForFunction(() => history.state?.back === 1);
      await page.evaluate(async late => {
        const { reload } = await import('/js/services/back.js');
        window.before = true;
        [...document.querySelectorAll('dialog .sheet-actions button')].at(-1).click();
        if (late) await new Promise(done => { queueMicrotask(() => queueMicrotask(done)); });
        reload();
      }, waits).catch(() => {}); // the page may go before it can answer
      await page.waitForFunction(() => !window.before && document.querySelector('#home:not([hidden])'), null, { timeout: 4000 });
      await page.close();
    }
  });
}

test('back never answers for a lost level', async () => {
  const game = endingWith(12, 'lost'), { page } = await openGame({ player: aPlayer({ unlocked: 14, current: game.current }) });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog >> text=Out of moves');
  await back(page);
  assert.ok(await page.locator('dialog >> text=Out of moves').isVisible());
  assert.ok(await keeps(page), 'nor does another press leave the game');
  await page.close();
});
