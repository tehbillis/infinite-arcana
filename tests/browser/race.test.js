// The Star Race, against a stand-in for the server that keeps to its rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readClock } from '../../js/services/clock.js';
import { weekOf } from '../../js/economy/race.js';
import { newRace } from '../../js/economy/race.js';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

let server, address;
const calls = [], KEY = 'a'.repeat(48);
const person = (id, name, emblem, level) => ({ id, name, emblem, level, you: id === 7 });
let circles, down;
const ROUTES = {
  join: () => ({ id: 7, key: KEY }),
  send: () => ({}),
  leave: () => ({}),
  charms: () => ({ ok: false, error: 'no_route' }), // as a server from before there were any
  board: ({ what }) => (what === 'weekly' ? { top: [{ ...person(2, 'Hazel', 'owl', 80), value: 12400 }], you: { value: 0, rank: null }, racers: 3 } : { top: [{ ...person(2, 'Hazel', 'owl', 80), value: 31 }, { ...person(3, '<i>Rook</i>', 'moon', 44), value: 31 }, { ...person(7, 'Moth', 'cat', 16), value: 6 }], you: { value: 6, rank: 3 }, racers: 3 }),
  circles: () => ({ circles }),
  circle_make: ({ name }) => {
    circles = [{ id: 1, name, code: 'ABC234', owner: true, members: [{ ...person(7, 'Moth', 'cat', 16), owner: true, now: { stars: 6 }, last: {} }, { ...person(2, 'Hazel', 'owl', 80), owner: false, now: { stars: 9, weekly: 12400 }, last: { stars: 4 } }] }];
    return { circles };
  },
  circle_join: () => ({ ok: false, error: 'no_circle' }),
  circle_delete: () => ({ circles: circles = [] }),
};

test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    const route = new URL(req.url, 'http://x').searchParams.get('r'), body = JSON.parse(text);
    calls.push({ route, body });
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end(down ? 'not json' : JSON.stringify({ ok: true, ...ROUTES[route](body) }));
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
  circles = [];
  down = false;
});

const week = () => weekOf(readClock().now);
const racer = { id: 7, key: KEY, name: 'Moth', emblem: 'cat', global: true };
const racing = (over = {}) => ({ ...newRace(), racer, asked: true, gifted: true, week: week(), stars: 6, wins: 3, ...over });
const openIt = (over = {}, options = {}) => openGame({ player: aPlayer({ unlocked: 16, ...over }), prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address), ...options });
const text = page => page.locator('dialog[open]').innerText();

test('the race invites a player once, and joining brings the gift and sends their week', async () => {
  const { page, errors } = await openIt({ race: racing({ racer: null, asked: false, gifted: false }), stardust: 5 });
  await page.waitForSelector('dialog[open] >> text=Join the race'); // by itself
  await page.click('text=Join the race');
  assert.match(await text(page), /Give yourself a name first/);
  await page.fill('#raceName', 'Moth!');
  await page.click('.rc-emblem:has([value=owl])');
  await page.click('text=Join the race');
  await page.waitForSelector('text=Welcome! Your gift');
  const player = await savedPlayer(page);
  assert.deepEqual(player.race.racer, { id: 7, key: KEY, name: 'Moth', emblem: 'owl', global: true });
  assert.deepEqual([player.stardust, player.powerups.broom], [105, 1]);
  await page.waitForSelector('text=Start a circle');
  assert.deepEqual(calls.map(call => call.route).filter(route => route !== 'charms'), ['join', 'send', 'circles']);
  assert.equal(calls.filter(({ route }) => route === 'charms').length, 1, 'a server without charms is not asked again and again');
  const { body: sent } = calls.find(({ route }) => route === 'send');
  assert.deepEqual(sent.scores, { stars: 6, wins: 3, weekly: 0, gathered: 0 });
  assert.equal(sent.period, week());
  assert.deepEqual(errors, []);
  await page.close();
});

test('saying not now is remembered, and the race waits on the shelf', async () => {
  const { page } = await openIt({ race: racing({ racer: null, asked: false }) });
  await page.click('dialog[open] >> text=Not now');
  await page.reload();
  await page.waitForSelector('.sh-race');
  await page.waitForTimeout(1300);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.deepEqual(calls, [], 'and nothing is sent about someone who has not joined');
  await page.close();
});

test('everyone’s board ranks ties together, and shows names as plain text', async () => {
  const { page, errors } = await openIt({ race: racing() });
  await page.click('.sh-race');
  await page.click('.rc-tab >> text=Everyone');
  await page.waitForSelector('.rc-row');
  const rows = await page.locator('.rc-row').evaluateAll(all => all.map(row => row.innerText.split(/\s*\n\s*/).join('|')));
  assert.deepEqual(rows, ['1|Hazel|Level 80|31', '1|<i>Rook</i>|Level 44|31', '3|Moth|Level 16|6']);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a circle is made, ranked, and deleted only when sure', async () => {
  const { page, errors } = await openIt({ race: racing() });
  await page.click('.sh-race');
  await page.waitForSelector('text=Join a friend’s circle');
  await page.click('.rc-new button >> text=Join');
  await page.waitForSelector('text=No circle has that code');
  await page.fill('[aria-label="Name for a new circle"]', 'The Coven');
  await page.click('.rc-new button >> text=Start');
  await page.waitForSelector('h3 >> text=The Coven');
  assert.match(await text(page), /1\s+Hazel\s+Won last week\s+9\s+2\s+Moth\s+Level 16\s+6/);
  await page.click('summary');
  await page.click('.line >> text=/^Delete$/');
  assert.equal(circles.length, 1);
  await page.click('.rc-small.sure');
  await page.waitForSelector('text=A circle is a race between friends');
  assert.deepEqual(errors, []);
  await page.close();
});

test('leaving takes the player off, and the game plays on when the race can’t be reached', async () => {
  const { page, errors } = await openIt({ race: racing() });
  down = true;
  await page.click('.sh-race');
  await page.waitForSelector('text=The race can’t be reached just now');
  down = false;
  await page.click('text=My race card');
  await page.click('text=Leave the race');
  await page.click('.sheet-actions >> text=Leave the race');
  await page.waitForSelector('dialog', { state: 'detached' });
  const { race } = await savedPlayer(page);
  assert.deepEqual([race.racer, race.stars], [null, 6]);
  assert.equal(calls.at(-1).route, 'leave');
  assert.deepEqual(errors, []);
  await page.close();
});

test('nothing of the race shows before its level, or without its server', async () => {
  const early = await openIt({ unlocked: 15 }), local = await openGame({ player: aPlayer({ unlocked: 40 }) });
  for (const { page } of [early, local]) {
    await page.waitForTimeout(1200);
    assert.equal(await page.locator('.sh-race, dialog[open]').count(), 0);
    await page.close();
  }
});

for (const [width, height] of [[360, 640], [390, 844], [1280, 720]]) {
  test(`the race fits at ${width} x ${height}`, async () => {
    const { page } = await openIt({ race: racing() }, { width, height });
    const cut = () => page.evaluate(() => [...document.querySelectorAll('#home *, dialog *')].filter(node => node.checkVisibility() && !node.closest('svg, [aria-hidden=true]') && !node.matches('.play-btn, .orb-stage, input'))
      .filter(node => node.getBoundingClientRect().right > innerWidth + 0.5 || node.getBoundingClientRect().left < 0 || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline').map(node => node.className || node.tagName));
    assert.deepEqual(await cut(), []);
    ROUTES.circle_make({ name: 'The Midnight Coven Club' });
    await page.click('.sh-race');
    await page.waitForSelector('.rc-circle');
    assert.deepEqual(await cut(), []);
    await page.click('text=My race card');
    assert.deepEqual(await cut(), []);
    await page.close();
  });
}

test('the way in shows the cat and owl of the theme in use, and changes with it', async () => {
  const { page, errors } = await openIt({ race: racing(), themes: { owned: ['bakery'], tried: [], trying: null } });
  const pictures = () => page.locator('.sh-race image').evaluateAll(all => all.map(image => image.getAttribute('href')));
  const seen = new Set(await pictures());
  await page.click('[aria-label=Settings]');
  await page.click('text=Choose your pieces');
  await page.click('.theme:has-text("bakery")');
  await page.click('text=Done');
  for (const picture of await pictures()) seen.add(picture);
  assert.equal(seen.size, 4);
  assert.deepEqual(errors, []);
  await page.close();
});
