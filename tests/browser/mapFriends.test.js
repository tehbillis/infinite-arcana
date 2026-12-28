// Friends on the Star Map, against a stand-in for the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { newRace } from '../../js/economy/race.js';
import { aPlayer, closeBrowser, openBrowser, openGame } from './harness.js';

let server, address, circles;
const calls = [];
test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    const route = new URL(req.url, 'http://x').searchParams.get('r');
    calls.push(route);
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

const person = (id, name, emblem, level) => ({ id, name, emblem, level, you: id === 7, owner: id === 7, now: {}, last: {} });
const coven = (id, ...members) => ({ id, name: 'Coven', code: 'ABC234', owner: true, members: [person(7, 'Moth', 'cat', 25), ...members] });
const race = { ...newRace(), racer: { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'cat', global: true }, asked: true, gifted: true };
const openMap = async (over = {}, options = {}) => {
  const game = await openGame({ player: aPlayer({ unlocked: 25, race, ...over }), prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address), ...options });
  await game.page.click('.sh-map');
  return game;
};
const hazel = person(2, '<i>Hazel</i>', 'owl', 24);

test('friends stand at the levels they have reached, once each, and leave those levels playable', async () => {
  circles = [coven(1, hazel, person(3, 'Theo', 'moon', 33), person(4, 'Isla', 'comet', 33)), coven(2, hazel, person(5, 'Omar', 'potion', 140))];
  const { page, errors } = await openMap();
  await page.waitForSelector('.map-further');
  assert.equal(await page.locator('.map-friends').count(), 2);
  assert.equal(await page.locator('[data-level="24"] .map-who').textContent(), '<i>Hazel</i>');
  assert.equal(await page.locator('[data-level="33"] .map-who').textContent(), '2 friends');
  assert.match(await page.locator('[data-level="33"]').getAttribute('aria-label'), /^Level 33, locked\. Here: Theo, Isla$/);
  assert.match(await page.locator('.map-further').innerText(), /Omar\s+Level 140/);
  await page.click('#mapBack');
  await page.click('.sh-map');
  assert.equal(await page.locator('.map-friends').count(), 2, 'known friends are there at once');
  assert.equal(calls.filter(route => route === 'circles').length, 1, 'the server is asked only now and then');
  await page.click('[data-level="24"]');
  await page.waitForSelector('#play:not([hidden])');
  assert.deepEqual(errors, []);
  await page.close();
});

test('someone who has not joined has no friends on the map, and the server is not asked', async () => {
  const { page, errors } = await openMap({ race: { ...newRace(), asked: true } });
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.map-friends, .map-further').count(), 0);
  assert.deepEqual(calls, []);
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 780], [1280, 720]]) {
  test(`friends side by side do not cover each other at ${width} x ${height}`, async () => {
    circles = [coven(1, ...[21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map((level, i) => person(10 + i, 'Wolfeschlegelst', 'owl', level)))];
    const { page } = await openMap({}, { width, height });
    await page.waitForSelector('.map-friends');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/map-${width}.png` });
    const covering = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.map-friends')].map(node => node.getBoundingClientRect()), signs = [...document.querySelectorAll('.chapter h2')].map(node => node.getBoundingClientRect());
      const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      return boxes.filter((box, i) => box.left < 0 || box.right > innerWidth || [...boxes.slice(i + 1), ...signs].some(other => meet(box, other))).length;
    });
    assert.equal(covering, 0);
    await page.close();
  });
}
