// Duels on the week's puzzle, against a stand-in for the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { newRace, weekOf } from '../../js/economy/race.js';
import { readClock } from '../../js/services/clock.js';
import { aPlayer, closeBrowser, openBrowser, openGame, savedPlayer } from './harness.js';

let server, address, rival, extra;
const calls = [];
const PEOPLE = { 2: ['Hazel', 'silver', 80, 21, 12400], 3: ['<i>Rook</i>', 'raven', 44, 12, 9800], 4: ['Bramble', 'fennec', 31, 5, 0], 8: ['Nettle', 'kitsune', 164, 38, 21350], 9: ['Wolfeschlegelst', 'hare', 97, 27, 7400], 7: ['Moth', 'stag', 51, 18, 9150] };
const who = id => ({ id, name: PEOPLE[id][0], emblem: PEOPLE[id][1], level: PEOPLE[id][2], you: id === 7 });
const scored = id => ({ ...who(id), value: PEOPLE[id][4] });
const board = at => ({ top: Object.keys(PEOPLE).map(Number).filter(id => PEOPLE[id][at]).sort((a, b) => PEOPLE[b][at] - PEOPLE[a][at]).map(id => ({ ...who(id), value: PEOPLE[id][at], won: id === 8 })), you: { value: PEOPLE[7][at], rank: 4 }, racers: 24 });
const ROUTES = {
  circles: () => ({ circles: [{ id: 1, name: 'The Coven', code: 'ABC234', owner: true, members: [7, 2, 3, 4].map(id => ({ ...who(id), owner: id === 7, now: { stars: PEOPLE[id][3], weekly: PEOPLE[id][4], gathered: 900 }, last: {} })) }] }),
  board: ({ what }) => board(what === 'stars' ? 3 : 4),
  charms: () => ({ charms: [], sent: [] }),
  duel(body) {
    if (body.rival) rival = { id: body.rival, picked: true };
    return { rival: { ...scored(rival.id), friend: rival.id < 5, mutual: rival.id === 3, picked: rival.picked }, offer: PEOPLE[rival.id][4] ? null : { ...scored(3), friend: true, mutual: false },
      challengers: [scored(3), scored(4)], others: 3, friends: [scored(2), scored(3)], last: null, ...extra };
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
  rival = { id: 2, picked: false };
  extra = {};
});

const week = () => weekOf(readClock().now);
const openIt = (race = {}, options = {}) => openGame({
  player: aPlayer({ unlocked: 51, race: { ...newRace(), racer: { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'stag', global: true }, asked: true, gifted: true, week: week(), stars: 18, wins: 7, weekly: 9150, ...race }, familiars: { owned: ['stag'], chosen: 'stag' } }),
  prepare: page => page.addInitScript(url => { window.ARCANA_SERVER = url; }, address), reducedMotion: 'reduce', ...options,
});
const shot = async (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
const duel = page => page.locator('.vl-duel');
const picks = () => calls.filter(({ route, body }) => route === 'duel' && body.rival).map(({ body }) => body.rival);

test('news of the duel lights the way in once, and it opens on the duel', async () => {
  extra = { last: { ...scored(3), friend: true, value: 700, mine: 900 } };
  const { page, errors } = await openIt();
  await page.click('.sh-race.waiting');
  await page.waitForSelector('text=You beat <i>Rook</i> last week!');
  assert.match(await duel(page).innerText(), /Hazel is 3,250 ahead\.[^]*Today’s is ready[^]*Challenging you[^]*<i>Rook<\/i>\s+9,800[^]*3 others are chasing/);
  assert.equal(await page.locator('.vl-way[aria-pressed=true]').innerText(), 'Duel');
  await shot(page, 'duel');
  await page.click('.sheet-actions >> text=Close');
  await page.waitForSelector('.sh-race:not(.waiting)');
  await page.click('.sh-race');
  await page.waitForSelector('.vl-seat');
  assert.equal(await page.locator('.vl-way[aria-pressed=true]').innerText(), 'The Coven');
  assert.deepEqual(errors, []);
  await page.close();
});

test('dueling back makes it mutual, and a stranger can be chosen instead', async () => {
  const { page, errors } = await openIt();
  await page.click('.sh-race');
  await page.click('.vl-way >> text=Duel');
  await page.click('[aria-label="Duel <i>Rook</i> back"]');
  await page.waitForSelector('.du-both >> text=Mutual duel');
  assert.match(await duel(page).innerText(), /mutual duel[^]*<i>Rook<\/i> is 650 ahead/);
  await page.click('text=Choose another rival');
  await page.waitForSelector('text=Picking someone never changes');
  await shot(page, 'rivals');
  await page.click('.rc-row:has-text("Nettle")');
  await page.waitForSelector('.du-says >> text=Nettle is 12,200 ahead.');
  assert.deepEqual(picks(), [3, 8]);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a suggested rival who picked the player is not mutual until picked back', async () => {
  rival = { id: 3, picked: false };
  const { page } = await openIt();
  await page.click('.sh-race');
  await page.click('.vl-way >> text=Duel');
  assert.equal(await page.locator('.du-mid').innerText(), 'versus');
  await page.click('[aria-label="Duel <i>Rook</i> back"]');
  await page.waitForSelector('.du-mid >> text=mutual duel');
  await page.close();
});

test('someone who hasn’t played is no contest yet, so another is offered', async () => {
  rival = { id: 4, picked: true };
  const { page, errors } = await openIt();
  await page.click('.sh-race');
  await page.click('.vl-way >> text=Duel');
  assert.match(await duel(page).innerText(), /Bramble hasn’t played yet/);
  await page.click('text=Duel them instead');
  await page.waitForSelector('text=<i>Rook</i> is 650 ahead');
  assert.deepEqual(errors, []);
  await page.close();
});

test('anyone can be compared with, and hidden until they are wanted back', async () => {
  const { page, errors } = await openIt();
  await page.click('.sh-race');
  await page.click('.vl-way >> text=Everyone');
  await page.waitForTimeout(100);
  await shot(page, 'everyone');
  await page.click('.vl-podium >> text=Nettle');
  assert.match(await page.locator('.du-table').innerText(), /18\s+Stars this week\s+38[^]*Weekly puzzle\s+21,350[^]*51\s+Level\s+164/);
  assert.doesNotMatch(await page.locator('.du-table').innerText(), /Pieces/, 'only friends see those');
  await shot(page, 'compare');
  await page.click('text=Hide this player');
  await page.waitForSelector('.vl-podium');
  assert.equal(await page.locator('.race >> text=Nettle').count(), 0);
  assert.deepEqual((await savedPlayer(page)).race.hidden, [8]);
  assert.deepEqual(calls.filter(({ route }) => route === 'duel').at(-1).body.skip, [8]);
  await page.click('text=My card');
  await page.click('text=Show the people I hid');
  await page.click('.sheet-actions >> text=Back');
  await page.waitForSelector('.vl-podium >> text=Nettle');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the arrow keys walk through the valley', async () => {
  const { page } = await openIt();
  await page.click('.sh-race');
  await page.waitForSelector('.vl-seat');
  await page.locator('.valley').focus(); // on the duel, as there is news of it
  for (const [key, place] of [['ArrowRight', 'The Coven'], ['ArrowRight', 'Everyone'], ['ArrowLeft', 'The Coven'], ['ArrowLeft', 'Duel']]) {
    await page.keyboard.press(key);
    await page.waitForSelector(`.vl-way[aria-pressed=true] >> text=${place}`);
  }
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 844], [1280, 720]]) {
  test(`every part of the valley fits at ${width} x ${height}`, async () => {
    const { page } = await openIt({}, { width, height });
    const cut = place => page.evaluate(where => {
      const box = document.querySelector('.valley').getBoundingClientRect();
      return [...document.querySelectorAll(`.vl-${where} *`)].filter(node => node.checkVisibility() && !node.closest('svg, .vl-pot, [aria-hidden=true]') && !node.matches('.vl-glade, .vl-glade div'))
        .filter(node => node.getBoundingClientRect().right > box.right + 0.5 || node.getBoundingClientRect().left < box.left - 0.5).map(node => node.className || node.tagName);
    }, place);
    await page.click('.sh-race');
    await page.waitForSelector('.vl-seat');
    for (const [name, place] of [['The Coven', 'group'], ['Duel', 'duel'], ['Everyone', 'everyone']]) {
      await page.click(`.vl-way >> text=${name}`);
      await page.waitForTimeout(100);
      assert.deepEqual(await cut(place), []);
      await shot(page, `${place}-${width}`);
    }
    const tags = await page.locator('.vl-tag').evaluateAll(all => all.map(tag => tag.getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left, right, top, bottom })));
    for (const [i, a] of tags.entries()) for (const b of tags.slice(i + 1)) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, 'no two names overlap');
    await page.close();
  });
}
