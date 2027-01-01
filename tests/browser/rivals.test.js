// Duel and Rank on the home screen, against a stand-in for the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { newRace, weekOf } from '../../js/economy/race.js';
import { readClock } from '../../js/services/clock.js';
import { aPlayer, closeBrowser, openBrowser, openGame } from './harness.js';

let server, address, circles, rival, overall;
const calls = [];
const who = (id, name, emblem) => ({ id, name, emblem, level: 40, you: id === 7 });
const member = (id, name, emblem, stars) => ({ ...who(id, name, emblem), now: { stars }, last: {} });
const ROUTES = {
  circles: () => ({ circles }),
  board: () => ({ top: [], you: overall, racers: 1280 }),
  charms: () => ({ charms: [], sent: [] }),
  duel: () => ({ rival, offer: null, challengers: [], others: 0, friends: [], last: null }),
};
test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    for await (const part of req) void part;
    const route = new URL(req.url, 'http://x').searchParams.get('r');
    calls.push(route);
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, ...ROUTES[route]?.() }));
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
  circles = [{ id: 1, name: 'The Coven', code: 'ABC234', owner: true, members: [member(7, 'Moth', 'cat', 18), member(2, 'Hazel', 'owl', 21), member(3, 'Rook', 'raven', 18), member(4, 'Bramble', 'fox', 2)] }];
  rival = { ...who(3, '<i>Rook</i>', 'raven'), value: 7800, friend: true };
  overall = { value: 18, rank: 1012 };
});

const openIt = (race = {}, options = {}) => openGame({
  player: aPlayer({ unlocked: 51, race: { ...newRace(), racer: { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'cat', global: true }, asked: true, gifted: true, week: weekOf(readClock().now), stars: 18, wins: 7, weekly: 9150, ...race } }),
  prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address), reducedMotion: 'reduce', ...options,
});
const says = (page, half) => page.locator(`.rv-${half}`).innerText().then(text => text.split(/\s*\n\s*/).join('|'));

test('Duel says how the duel stands, Rank the place in the group, and each opens there', async () => {
  const { page, errors } = await openIt();
  await page.waitForSelector('.rv-rank >> text=The Coven');
  assert.match(await says(page, 'duel'), /^Duel\|.*1,350 ahead$/);
  assert.match(await says(page, 'rank'), /^Rank\|2nd\|of 4 in The Coven$/, 'sharing second with someone level');
  assert.equal(calls.includes('board'), false, 'everyone’s board is not asked for when the group answers');
  for (const [half, place] of [['duel', 'Duel'], ['rank', 'The Coven']]) {
    await page.click(`.rv-${half}`);
    await page.waitForSelector('.vl-seat');
    assert.equal(await page.locator('.vl-way[aria-pressed=true]').innerText(), place);
    await page.click('.sheet-actions >> text=Close');
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('without a group, Rank is the place among everyone', async () => {
  circles = [];
  rival = { ...who(8, 'Nettle', 'kitsune'), value: 21350 };
  const { page, errors } = await openIt();
  await page.waitForSelector('.rv-rank >> text=players');
  assert.match(await says(page, 'rank'), /^Rank\|1012th\|of 1,280 players$/);
  assert.match(await says(page, 'duel'), /12,200 behind/);
  await page.click('.rv-rank');
  await page.waitForSelector('.vl-everyone .rc-row');
  assert.equal(await page.locator('.vl-way[aria-pressed=true]').innerText(), 'Everyone');
  assert.deepEqual(errors, []);
  await page.close();
});

test('before joining it invites, and asks the server nothing', async () => {
  const { page, errors } = await openIt({ racer: null });
  await page.waitForTimeout(400);
  assert.match(await says(page, 'duel'), /Challenge a friend$/);
  assert.match(await says(page, 'rank'), /See where you stand$/);
  assert.deepEqual(calls, []);
  await page.click('.rv-duel');
  await page.waitForSelector('dialog[open] >> text=Join in');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
  test(`both halves fit at ${width} x ${height}`, async () => {
    circles[0].name = 'The Midnight Coven Club';
    rival = { ...who(3, 'Wolfeschlegelst', 'raven'), value: 0, friend: true };
    const { page } = await openIt({}, { width, height });
    await page.waitForSelector('.rv-rank >> text=Midnight');
    const out = await page.evaluate(() => [...document.querySelectorAll('.luck-tile *, .rv-half *')].filter(node => !node.closest('svg') && node.closest('.luck-tile, .rv-half').getBoundingClientRect().right < node.getBoundingClientRect().right + 2).map(node => node.className || node.tagName));
    assert.deepEqual(out, []);
    await page.close();
  });
}
