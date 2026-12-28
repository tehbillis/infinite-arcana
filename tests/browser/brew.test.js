// The Shared Cauldron, against a stand-in for the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { BREW } from '../../js/config.js';
import { newRace, weekOf } from '../../js/economy/race.js';
import { readClock } from '../../js/services/clock.js';
import { aPlayer, after, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

let server, address, circles;
const calls = [];
test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    const route = new URL(req.url, 'http://x').searchParams.get('r');
    calls.push({ route, body: JSON.parse(text) });
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, ...(route === 'circles' ? { circles } : {}) }));
  });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  address = `http://127.0.0.1:${server.address().port}/`;
});
test.after(async () => {
  server.close();
  await closeBrowser();
});
test.beforeEach(() => { calls.length = 0; });

const person = (id, name, emblem, now, last = 0) => ({ id, name, emblem, level: 40, you: id === 7, owner: id === 7, now: { gathered: now }, last: { gathered: last } });
const coven = (...members) => ({ id: 1, name: 'The Midnight Coven Club', code: 'ABC234', owner: true, members });
const race = { ...newRace(), racer: { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'cat', global: true }, asked: true, gifted: true };
const week = () => weekOf(readClock().now);
const openIt = (gathered, over = {}, options = {}) => openGame({
  player: aPlayer({ unlocked: 45, race, brew: { [week()]: { gathered, taken: 0 } }, ...over }), prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address), ...options,
});
const [first, second] = BREW.marks;

test('a waiting prize lights the way in, opens on the cauldron, and is given once', async () => {
  circles = [coven(person(7, 'Moth', 'cat', 3000), person(2, '<i>Hazel</i>', 'owl', second.at - 3000, 4100))];
  const { page, errors } = await openIt(3000);
  await page.click('.sh-race.waiting');
  await page.waitForSelector('.bw-prize');
  assert.match(await page.locator('.bw-view').innerText(), new RegExp(`${second.at.toLocaleString()}[^]*third prize[^]*Last week: 4,100`));
  assert.deepEqual(await page.locator('.bw-people li').allInnerTexts().then(all => all.map(text => text.split(/\s*\n\s*/).join('|'))), ['<i>Hazel</i>|9,000', 'Moth|3,000']);
  assert.equal(await page.locator('.bw-marks li.on').count(), 2);
  const before = await savedPlayer(page);
  await page.click('text=Take it');
  await page.waitForSelector('text=Yours!');
  const paid = await savedPlayer(page);
  assert.deepEqual([paid.stardust - before.stardust, paid.powerups.athame - before.powerups.athame], [first.prize.stardust + second.prize.stardust, 1]);
  assert.equal(paid.brew[week()].taken, 2);
  await page.click('text=Weekly Moon');
  await page.click('.rc-contests >> text=Cauldron');
  await page.waitForSelector('.bw-view');
  assert.equal(await page.locator('.bw-prize').count(), 0);
  await page.click('.sheet-actions >> text=Close');
  await page.waitForSelector('.sh-race:not(.waiting)');
  assert.deepEqual(errors, []);
  await page.close();
});

test('someone who has not done their part is told how much is left', async () => {
  circles = [coven(person(7, 'Moth', 'cat', 100), person(2, 'Hazel', 'owl', first.at))];
  const { page, errors } = await openIt(100);
  await page.waitForTimeout(400);
  assert.deepEqual(calls.filter(({ route }) => route === 'circles'), [], 'the server is not asked before there can be a prize');
  await page.click('.sh-race:not(.waiting)');
  await page.click('.rc-contests >> text=Cauldron');
  await page.waitForSelector(`text=Gather ${BREW.share - 100} more yourself`);
  assert.equal(await page.locator('.bw-prize').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a level’s pieces are sent when it ends, not with every move', async () => {
  const game = endingWith(12, 'won');
  const { page, errors } = await openIt(0, { current: game.current, brew: {} });
  await settled(page, game.state.moves);
  await page.waitForTimeout(2800);
  assert.deepEqual(calls, []);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('dialog.win');
  await assert.doesNotReject(async () => { while (!calls.length) await page.waitForTimeout(100); });
  const { brew } = await savedPlayer(page);
  assert.ok(brew[week()].gathered > 0);
  assert.equal(calls[0].body.scores.gathered, brew[week()].gathered);
  assert.equal(after(game.state, game.last).status, 'won');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[360, 640], [390, 844], [1280, 720]]) {
  test(`the cauldron fits at ${width} x ${height}`, async () => {
    circles = [coven(person(7, 'Moth', 'cat', 300000), person(2, 'Wolfeschlegelst', 'owl', 123456, 400000))];
    const { page } = await openIt(300000, {}, { width, height });
    await page.click('.sh-race.waiting');
    await page.waitForSelector('.bw-view');
    const cut = await page.evaluate(() => [...document.querySelectorAll('dialog *')].filter(node => node.checkVisibility() && !node.closest('svg, [aria-hidden=true]') && !node.matches('input'))
      .filter(node => node.getBoundingClientRect().right > innerWidth + 0.5 || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline').map(node => node.className || node.tagName));
    assert.deepEqual(cut, []);
    await page.close();
  });
}
