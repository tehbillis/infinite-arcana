// Charms between friends, against a stand-in for the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { newRace } from '../../js/economy/race.js';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

let server, address, waiting, sent;
const calls = [];
const person = (id, name, emblem) => ({ id, name, emblem, level: 40, you: id === 7, owner: id === 7, now: {}, last: {} });
const post = () => ({ charms: waiting, sent });
const ROUTES = {
  circles: () => ({ circles: [{ id: 1, name: 'Coven', code: 'ABC234', owner: true, members: [person(7, 'Moth', 'cat'), person(2, 'Hazel', 'owl'), person(3, 'Wolfeschlegelst', 'moon')] }] }),
  charms: post,
  charm_send: ({ to }) => {
    if (sent.includes(to)) return { ok: false, error: 'already_sent' };
    sent.push(to);
    return post();
  },
  charm_take: ({ charm }) => {
    waiting = waiting.filter(({ id }) => id !== charm);
    return post();
  },
};
test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    const route = new URL(req.url, 'http://x').searchParams.get('r'), body = JSON.parse(text);
    calls.push({ route, body });
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, ...ROUTES[route]?.(body) }));
  });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  address = `http://127.0.0.1:${server.address().port}/`;
});
test.after(async () => {
  server.close();
  await closeBrowser();
});
test.beforeEach(() => {
  calls.length = 0;
  waiting = [];
  sent = [];
});

const race = { ...newRace(), racer: { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'cat', global: true }, asked: true, gifted: true };
const openIt = (over = {}, options = {}) => openGame({
  player: aPlayer({ unlocked: 45, race, gifted: ['athame', 'broom', 'cauldron'], powerups: { ...aPlayer().powerups, broom: 2, cauldron: 1 }, ...over }),
  prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address), ...options,
});
const shot = async (page, name) => {
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};

test('charms light the way in, and each is taken once', async () => {
  waiting = [{ id: 11, what: 'broom', name: '<i>Hazel</i>', emblem: 'owl' }, { id: 12, what: 'life', name: 'Rook', emblem: 'moon' }];
  const { page, errors } = await openIt();
  await page.click('.sh-race.waiting');
  await page.waitForSelector('.ch-box');
  assert.match(await page.locator('.ch-box').innerText(), /<i>Hazel<\/i>\s+sent you a Broom[^]*Rook\s+sent you a life[^]*lives are full/);
  assert.ok(await page.locator('.ch-box li:has-text("Rook") button').isDisabled());
  await page.click('.ch-box li:has-text("Hazel") button');
  const player = await savedPlayer(page);
  assert.deepEqual([player.powerups.broom, player.charms.taken], [3, [11]]);
  await page.waitForTimeout(200);
  assert.deepEqual(calls.filter(({ route }) => route === 'charm_take').map(({ body }) => body.charm), [11]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a powerup sent leaves the sender’s stock, once a day to each friend', async () => {
  const { page, errors } = await openIt();
  await page.click('.sh-race');
  await page.click('text=Send a charm to a friend');
  assert.deepEqual(await page.locator('.ch-pick b').allTextContents(), ['Life', 'Broom', 'Cauldron']);
  await page.click('.ch-pick:has-text("Broom")');
  await shot(page, 'charms');
  await page.click('[aria-label="Send a charm to Hazel"]');
  await page.waitForSelector('text=Sent today');
  assert.equal((await savedPlayer(page)).powerups.broom, 1);
  assert.deepEqual(calls.filter(({ route }) => route === 'charm_send').map(({ body }) => [body.to, body.what]), [[2, 'broom']]);
  sent.push(3); // from another copy of the game
  await page.click('[aria-label="Send a charm to Wolfeschlegelst"]');
  await page.waitForSelector('text=You have sent them a charm today');
  assert.equal((await savedPlayer(page)).powerups.broom, 1, 'a refused one costs nothing');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 844], [1280, 720]]) {
  test(`charms fit at ${width} x ${height}`, async () => {
    waiting = [{ id: 11, what: 'cauldron', name: 'Wolfeschlegelst', emblem: 'owl' }];
    const { page } = await openIt({ lives: 4 }, { width, height });
    const cut = () => page.evaluate(() => [...document.querySelectorAll('dialog *')]
      .filter(node => node.checkVisibility() && !node.closest('svg') && (node.getBoundingClientRect().right > innerWidth + 0.5 || node.getBoundingClientRect().left < -0.5)).map(node => node.className || node.tagName));
    await page.click('.sh-race');
    await page.waitForSelector('.ch-box');
    assert.deepEqual(await cut(), []);
    await shot(page, `charmbox-${width}`);
    await page.click('text=Send a charm to a friend');
    assert.deepEqual(await cut(), []);
    await page.close();
  });
}
