// Familiars: bought in the shop, there for a victory, and worn in Multiplayer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { FAMILIARS, familiar } from '../../js/economy/familiars.js';
import { newRace } from '../../js/economy/race.js';
import { THEMES } from '../../js/view/pieceArt.js';
import { aPlayer, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

let server, address;
const calls = [];
test.before(async () => {
  await openBrowser();
  // A server from before there were familiars.
  server = createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    const route = new URL(req.url, 'http://x').searchParams.get('r'), body = JSON.parse(text), refused = body.emblem && body.emblem !== 'cat';
    calls.push({ route, body });
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end(JSON.stringify(refused ? { ok: false, error: 'bad_emblem' } : { ok: true, circles: [], charms: [], sent: [] }));
  });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  address = `http://127.0.0.1:${server.address().port}/`;
});
test.after(async () => {
  server.close();
  await closeBrowser();
});

const { price } = familiar('silver');
const sheetText = page => page.locator('dialog[open]').last().innerText();
const allDrawn = page => page.waitForFunction(() => [...document.querySelectorAll('img')].every(img => img.complete && img.naturalWidth > 0));
const door = page => page.locator('#familiars img, #familiars canvas').first();

test('a familiar is bought once sure, and comes to the home screen and the victory', async () => {
  const game = endingWith(12, 'won'), { page, errors } = await openGame({ player: aPlayer({ unlocked: 12, stardust: price + 10 }) });
  await page.click('#familiars');
  assert.equal(await page.locator('.fm-tile').count(), FAMILIARS.length + 1);
  await allDrawn(page);
  await page.click('[data-familiar=dragon]');
  assert.match(await sheetText(page), /2,490 short/);
  await page.click('dialog.fm-one >> text=Done');
  await page.click('[data-familiar=silver]');
  await page.click('[aria-label^="Buy Silver wolf"]');
  await page.click('text=Buy it?');
  const player = await savedPlayer(page);
  assert.deepEqual([player.stardust, player.familiars], [10, { owned: ['silver'], chosen: 'silver' }]);
  await page.waitForSelector('[aria-pressed=true] >> text=Victory screen');
  await page.click('dialog.fm-one >> text=Done');
  assert.match(await page.locator('[data-familiar=silver]').innerText(), /With you/);
  await page.click('dialog.familiars >> text=Done');
  assert.match(await door(page).getAttribute('src'), /^data:image/);
  assert.deepEqual(errors, []);
  await page.close();

  const second = await openGame({ player: { ...player, current: game.current } });
  await settled(second.page, game.state.moves);
  await swipe(second.page, game.state, game.last);
  await second.page.waitForSelector('dialog.win .card-piece img', { timeout: 20000 });
  assert.deepEqual(second.errors, []);
  await second.page.close();
});

test('the cat and owl can be asked back', async () => {
  const { page } = await openGame({ player: aPlayer({ unlocked: 12, familiars: { owned: ['silver'], chosen: 'silver' } }) });
  await page.click('#familiars');
  await page.click('[data-familiar=home]');
  await page.click('text=Victory screen');
  assert.equal((await savedPlayer(page)).familiars.chosen, null);
  await page.close();
});

test('every familiar is drawn in every theme, and the shop fits a small phone', async () => {
  for (const { id } of THEMES) {
    const { page, errors } = await openGame({ width: 320, height: 568, player: aPlayer({ unlocked: 12, stardust: 123456, theme: id, themes: { owned: [id], tried: [], trying: null } }) });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('[aria-label=Settings]').getBoundingClientRect().right <= innerWidth), 'the top of the home screen fits');
    await page.click('#familiars');
    await allDrawn(page);
    assert.ok(await page.evaluate(() => { const body = document.querySelector('.familiars .sheet-body'); return body.scrollWidth <= body.clientWidth; }), id);
    assert.deepEqual(errors, []);
    await page.close();
  }
});

test('a familiar is an emblem in Multiplayer, even while the server does not know it yet', async () => {
  const racer = { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'cat', global: true };
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 16, familiars: { owned: ['silver'], chosen: null }, race: { ...newRace(), racer, asked: true, gifted: true } }), prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address) });
  await page.click('#familiars');
  await page.click('[data-familiar=silver]');
  await page.click('text=Multiplayer emblem');
  assert.equal((await savedPlayer(page)).race.racer.emblem, 'silver');
  await page.click('dialog.fm-one >> text=Done');
  await page.click('dialog.familiars >> text=Done');
  calls.length = 0;
  await page.click('.sh-race');
  await page.waitForSelector('text=My race card');
  await page.waitForSelector('text=Start a circle');
  await page.click('text=My race card');
  assert.equal(await page.locator('[name=emblem]:checked').getAttribute('value'), 'silver');
  assert.equal(await page.locator('[name=emblem]').count(), 9);
  assert.ok(calls.some(({ route, body }) => route === 'send' && body.emblem === 'cat'), 'their stars still go up');
  assert.deepEqual(errors, []);
  await page.close();
});
