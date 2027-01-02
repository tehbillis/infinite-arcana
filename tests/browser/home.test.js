import test from 'node:test';
import assert from 'node:assert/strict';
import { opensAt } from '../../js/levels/introductions.js';
import { FEEL, PRICES } from '../../js/config.js';
import { describeTasks } from '../../js/economy/tasks.js';
import { powerup } from '../../js/economy/powerups.js';
import { aPlayer, closeBrowser, openBrowser, openGame, reopen, savedPlayer, startLevelFromHome } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);


test('the Daily Fortune is drawn once, and stays drawn after reloading', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 17 }) });
  await page.click('.sh-fortune');
  await page.click('.fo-card >> nth=1');
  assert.equal(await page.locator('.fo-card.picked').count(), 1);
  const drawn = await savedPlayer(page);
  await reopen(page);
  await page.click('.sh-fortune');
  assert.equal(await page.locator('.fo-card:enabled').count(), 0);
  assert.equal((await savedPlayer(page)).stardust, drawn.stardust);
  assert.deepEqual(errors, []);
  await page.close();
});

test('finished Moon Tasks pay once, then the bonus', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 17, stardust: 0 }) });
  const { tasks } = await savedPlayer(page);
  tasks.list.forEach(task => { task.progress = 999; });
  await page.evaluate(done => {
    const save = JSON.parse(localStorage.getItem('infiniteArcana.save'));
    save.player.tasks = done;
    localStorage.setItem('infiniteArcana.save', JSON.stringify(save));
  }, tasks);
  await reopen(page);
  const pays = [];
  for (let i = 0; i < 3; i++) {
    await page.click('.mc-claim >> nth=0');
    pays.push((await savedPlayer(page)).stardust);
  }
  const player = await savedPlayer(page);
  const [first, second, third] = describeTasks({ tasks }).map(task => task.pays);
  assert.deepEqual(pays.slice(0, 2), [first, first + second]);
  assert.ok(player.tasks.bonusClaimed && player.stardust > first + second + third, 'the bonus came with the last claim');
  assert.equal(await page.locator('.mc-claim').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the Apothecary sells what the player can afford and has met', async () => {
  const { price } = powerup('athame');
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 10, stardust: price + 5, lives: 4 }) });
  await page.click('.sh-shop');
  assert.match(await page.locator('.mk-goods').textContent(), new RegExp(`Level ${opensAt('broom')}`));
  await page.click('[aria-label^="Buy Silver Athame"]');
  assert.ok(await page.locator('[aria-label^="Buy Silver Athame"]').isDisabled());
  assert.ok(PRICES.lives > 5 && await page.locator('[aria-label^="Buy Lives"]').isDisabled());
  const player = await savedPlayer(page);
  assert.deepEqual([player.stardust, player.powerups.athame], [5, 1]);
  assert.match(await page.locator('.mk-purse').textContent(), /^5 /);
  await page.click('.market [aria-label=Back]');
  assert.equal(await page.locator('#dust').textContent(), '5');
  assert.deepEqual(errors, []);
  await page.close();
});

test('settings are kept, and play data can be saved', async () => {
  const { page, errors } = await openGame();
  await page.click('[aria-label=Settings]');
  await page.uncheck('[name=music]');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('text=Save my play data')]);
  assert.equal(download.suggestedFilename(), 'infinite-arcana-play.json');
  await reopen(page);
  await page.click('[aria-label=Settings]');
  assert.equal(await page.isChecked('[name=music]'), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a damaged save still starts the game', async () => {
  const { page } = await openGame({ player: { stardust: 'heaps', unlocked: 6, levels: [] } });
  assert.match(await page.locator('#playNext').textContent(), /Level 6/);
  await page.close();
});

test('the Star Map opens at the current chapter, plays won levels and locks the rest', async () => {
  const levels = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, { stars: 2, score: 900 }]));
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 25, levels }) });
  await page.click('.sh-map');
  const next = await page.locator('[data-level="25"]').boundingBox();
  assert.ok(next.y > 0 && next.y < 780, 'the next level is on screen');
  assert.ok(await page.locator('[data-level="26"]').isDisabled());
  await page.click('#mapBack');
  await page.click('.sh-map');
  await page.click('[data-level="24"]');
  await page.waitForSelector('#play:not([hidden])');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the page names an icon and a manifest that load', async () => {
  const { page } = await openGame();
  const missing = await page.evaluate(async () => {
    const manifest = document.querySelector('link[rel=manifest]').href, { icons } = await (await fetch(manifest)).json();
    const files = [document.querySelector('link[rel=apple-touch-icon]').href, ...icons.map(({ src }) => new URL(src, manifest).href)];
    const found = await Promise.all(files.map(async file => (await fetch(file)).ok));
    return files.filter((file, i) => !found[i]);
  });
  assert.deepEqual(missing, []);
  await page.close();
});

test('a move is hinted at after a while, unless hints are off', async () => {
  for (const hints of [true, false]) {
    const player = aPlayer({ unlocked: 12 });
    const { page, errors } = await openGame({ player: { ...player, settings: { ...player.settings, hints } }, prepare: page => page.clock.install() });
    const board = () => page.evaluate(() => document.querySelector('#board').toDataURL());
    await startLevelFromHome(page, 12);
    await page.clock.runFor(2000);
    const still = await board();
    await page.clock.runFor(FEEL.hintIdle - 3000);
    assert.equal(await board(), still, 'nothing stirs before then');
    let stirred = false;
    for (let i = 0; i < 12; i++) {
      await page.clock.runFor(200);
      stirred ||= await board() !== still;
    }
    assert.equal(stirred, hints);
    assert.deepEqual(errors, []);
    await page.close();
  }
});
