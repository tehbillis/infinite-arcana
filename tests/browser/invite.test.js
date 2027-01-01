// A friend's link into their group, for everyone who might tap it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { newRace } from '../../js/economy/race.js';
import { aPlayer, closeBrowser, endingWith, openBrowser, openGame, savedPlayer, settled } from './harness.js';

let server, address, down;
const calls = [], KEY = 'a'.repeat(48);
const member = (id, name, emblem) => ({ id, name, emblem, level: 30, you: id === 7, owner: id === 2, now: { stars: 4 }, last: {} });
const COVEN = { id: 5, name: 'The Coven', code: 'ABC234', owner: false, members: [member(2, 'Hazel', 'owl'), member(7, 'Moth', 'cat')] };
const OTHER = { ...COVEN, id: 1, name: 'Old Friends', code: 'ZZZ999' };
const refuse = { ok: false, error: 'no_circle' };
let circles;
const ROUTES = {
  join: () => ({ id: 7, key: KEY }),
  circles: () => ({ circles }),
  circle_peek: ({ code }) => (code === COVEN.code ? { name: 'The Coven', members: 1 } : refuse),
  circle_join: ({ code }) => (code === COVEN.code ? { circles: circles = [...circles, COVEN] } : refuse),
  board: () => ({ top: [], you: { value: 0, rank: null }, racers: 2 }),
  duel: () => ({ ok: false, error: 'no_route' }),
  charms: () => ({ charms: [], sent: [] }),
};
test.before(async () => {
  await openBrowser();
  server = createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    const route = new URL(req.url, 'http://x').searchParams.get('r'), body = JSON.parse(text);
    calls.push(route);
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' }).end(down ? 'not json' : JSON.stringify({ ok: true, ...ROUTES[route]?.(body) }));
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

const racer = { id: 7, key: KEY, name: 'Moth', emblem: 'cat', global: true };
const inRace = { ...newRace(), racer, asked: true, gifted: true };
const follow = (player, hash = '#join=ABC234') => openGame({ player, hash, reducedMotion: 'reduce', prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address) });
const shot = async (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
const joins = () => calls.filter(route => route === 'circle_join').length;
const atTheFire = page => page.waitForSelector('.vl-way[aria-pressed=true]:has-text("The Coven")');
const tutorial = page => page.waitForSelector('#play:not([hidden])');

test('someone who has never played gives a name, is in the group, and starts the tutorial', async () => {
  const { page, errors } = await follow(null);
  await page.waitForSelector('h3 >> text=The Coven');
  await shot(page, 'invited');
  await page.fill('#raceName', 'Moth');
  await page.click('text=Join in');
  await tutorial(page);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await shot(page, 'invited-tutorial');
  const { race, unlocked } = await savedPlayer(page);
  assert.deepEqual([race.racer.name, race.invite, unlocked, joins()], ['Moth', null, 1, 1]);
  assert.equal(new URL(page.url()).hash, '', 'the link is used up');
  assert.deepEqual(errors, []);
  await page.close();
});

test('someone already in Multiplayer is added and shown the group, with nothing to answer', async () => {
  circles = [OTHER];
  const { page, errors } = await follow(aPlayer({ unlocked: 40, race: inRace }), '#join=abc234.');
  await atTheFire(page);
  await page.waitForSelector('text=You are in The Coven!');
  await shot(page, 'invited-group');
  assert.equal((await savedPlayer(page)).race.invite, null);
  assert.equal(joins(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('someone who has played a little only needs a name', async () => {
  const { page, errors } = await follow(aPlayer({ unlocked: 2 }));
  await page.fill('#raceName', 'Moth');
  await page.click('text=Join in');
  await atTheFire(page);
  assert.equal(joins(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a level part way through waits beneath, even through the weekly puzzle', async () => {
  const { current, state } = endingWith(12, 'won');
  const { page, errors } = await follow(aPlayer({ unlocked: 12, current, race: inRace }));
  await atTheFire(page);
  await page.click('.vl-way >> text=Duel');
  await page.click('.du-card .primary');
  await page.click('#back');
  await page.click('.race .sheet-actions >> text=Close');
  await page.click('#playNext');
  await settled(page, state.moves);
  const player = await savedPlayer(page);
  assert.deepEqual([player.current.actions.length, player.lives], [current.actions.length, aPlayer().lives]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a link that no longer works says so, and the game starts all the same', async () => {
  const { page, errors } = await follow(null, '#join=OLD222');
  await page.waitForSelector('text=No group has that code');
  await page.click('.sheet-actions >> text=Play');
  await tutorial(page);
  assert.equal((await savedPlayer(page)).race.invite, null);
  assert.deepEqual(errors, []);
  await page.close();
});

test('without a connection the link is kept, and works the next time', async () => {
  down = true;
  const { page } = await follow(aPlayer({ unlocked: 40, race: inRace }));
  await page.waitForSelector('text=can’t be reached');
  assert.equal((await savedPlayer(page)).race.invite, 'ABC234');
  await page.click('.sheet-actions >> text=Close');
  down = false;
  await page.click('.rv-rank');
  await atTheFire(page);
  assert.equal((await savedPlayer(page)).race.invite, null);
  await page.close();
});
