import test from 'node:test';
import assert from 'node:assert/strict';
import { opensAt } from '../../js/levels/introductions.js';
import { PRICES } from '../../js/config.js';
import { powerup } from '../../js/economy/powerups.js';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const close = page => page.click('dialog >> text=Close');

test('the Daily Fortune is drawn once, and stays drawn after reloading', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 17 }) });
  await page.click('text=Daily Fortune');
  await page.click('.card >> nth=1');
  assert.equal(await page.locator('.card.chosen').count(), 1);
  const drawn = await savedPlayer(page);
  await page.reload();
  await page.click('text=Daily Fortune');
  assert.equal(await page.locator('.card.back').count(), 0);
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
  await page.reload();
  await page.click('text=Moon Tasks');
  for (let i = 0; i < 3; i++) await page.click('.task .button >> nth=0');
  const claimed = (await savedPlayer(page)).stardust;
  await page.click('text=Open the bonus gift');
  const player = await savedPlayer(page);
  assert.ok(claimed >= 60 && player.stardust > claimed && player.tasks.bonusClaimed);
  assert.equal(await page.locator('.task .button').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the Apothecary sells what the player can afford and has met', async () => {
  const { price } = powerup('athame');
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 10, stardust: price + 5, lives: 4 }) });
  await page.click('.daily >> text=Apothecary');
  assert.match(await page.locator('.shelf').textContent(), new RegExp(`Level ${opensAt('broom')}`));
  await page.click('[aria-label^="Buy Silver Athame"]');
  assert.ok(await page.locator('[aria-label^="Buy Silver Athame"]').isDisabled());
  assert.ok(PRICES.lives > 5 && await page.locator('[aria-label^="Buy Lives"]').isDisabled());
  const player = await savedPlayer(page);
  assert.deepEqual([player.stardust, player.powerups.athame], [5, 1]);
  await close(page);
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
  await page.reload();
  await page.click('[aria-label=Settings]');
  assert.equal(await page.isChecked('[name=music]'), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a damaged save still starts the game', async () => {
  const { page } = await openGame({ player: { stardust: 'heaps', unlocked: 6, levels: [] } });
  assert.match(await page.locator('#playNext').textContent(), /level 6/);
  await page.close();
});
