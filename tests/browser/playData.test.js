// Anonymous play data, against a stand-in for the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { newRace } from '../../js/economy/race.js';
import { aPlayer, closeBrowser, endingWith, openBrowser, openGame, reopen, savedPlayer, settled, swipe } from './harness.js';

let server, address;
const calls = [];
test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    calls.push({ route: new URL(req.url, 'http://x').searchParams.get('r'), body: JSON.parse(text) });
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end('{"ok":true}');
  });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  address = `http://127.0.0.1:${server.address().port}/`;
});
test.after(async () => {
  server.close();
  await closeBrowser();
});
test.beforeEach(() => { calls.length = 0; });

const race = { ...newRace(), asked: true };
const openIt = (over = {}) => openGame({ player: aPlayer({ unlocked: 12, race, ...over }), asksAboutData: true, prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address) });
const called = async (page, route) => {
  for (let i = 0; i < 120 && !calls.some(call => call.route === route); i++) await page.waitForTimeout(100);
  return calls.find(call => call.route === route)?.body;
};
const winLevel = async (page, game) => {
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog.win');
};

test('nothing is collected before the notice; after it, a win is sent with no name; turning it off deletes it', async () => {
  const game = endingWith(12, 'won');
  const { page, errors } = await openIt({ stardust: 200 });
  await page.waitForSelector('dialog >> text=Helping to tune the game');
  assert.equal(await page.evaluate(() => localStorage.getItem('infiniteArcana.playData')), null);
  await page.click('text=That’s fine');
  const id = await page.evaluate(() => JSON.parse(localStorage.getItem('infiniteArcana.playData')).id);
  await page.evaluate(current => {
    const save = JSON.parse(localStorage.getItem('infiniteArcana.save'));
    save.player.current = current;
    localStorage.setItem('infiniteArcana.save', JSON.stringify(save));
  }, game.current);
  await reopen(page);
  calls.length = 0;
  await winLevel(page, game);
  const body = await called(page, 'played'), [attempt] = body.attempts;
  assert.match(id, /^[0-9a-f]{16}$/);
  assert.equal(body.anon, id);
  assert.deepEqual([attempt.level, attempt.ended, attempt.done, attempt.used, attempt.replay], [12, 'won', 100, game.ending.moves, false]);
  assert.match(attempt.key, /^[0-9a-z]{10}$/);
  const earned = body.counts.filter(({ kind }) => kind === 'earn');
  assert.equal(earned.reduce((sum, { total }) => sum + total, 0), (await savedPlayer(page)).stardust - 200);
  assert.ok(!JSON.stringify(body).includes('tester'), 'the save’s own id stays here');
  assert.deepEqual(body.errors, []);

  await page.click('dialog.win >> text=Home');
  assert.equal(await page.locator('text=Helping to tune the game').count(), 0, 'told once');
  await page.click('[aria-label=Settings]');
  await page.uncheck('[name=playData]');
  assert.deepEqual(await called(page, 'forget_played'), { anon: id });
  assert.deepEqual(errors, []);
  await page.close();
});

test('someone who says no sends nothing', async () => {
  const { page, errors } = await openIt();
  await page.click('text=No thanks');
  await page.click('.sh-shop');
  await page.waitForTimeout(8600);
  assert.deepEqual(calls, []);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the notice waits until the game has been met, and never shows without a server', async () => {
  const { page } = await openIt({ unlocked: 2 });
  await page.waitForTimeout(300);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.close();
  const alone = await openGame({ player: aPlayer({ unlocked: 12 }), asksAboutData: true });
  await alone.page.waitForTimeout(300);
  assert.equal(await alone.page.locator('dialog[open]').count(), 0);
  await alone.page.click('[aria-label=Settings]');
  assert.equal(await alone.page.locator('[name=playData]').count(), 0);
  await alone.page.close();
});
