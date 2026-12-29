// The Weekly Moon, from its place in Multiplayer to its score on the boards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WEEKLY } from '../../js/config.js';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { newRace, weekOf } from '../../js/economy/race.js';
import { startWeekly } from '../../js/levels/weekly.js';
import { readClock } from '../../js/services/clock.js';
import { aPlayer, assertShows, begin, closeBrowser, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const week = () => weekOf(readClock().now), sent = [];
const person = (id, name, value) => ({ id, name, emblem: 'owl', level: 80, you: id === 7, value });
const REPLIES = { board: { top: [person(2, 'Hazel', 12400)], you: { value: 0, rank: null }, racers: 2 }, circles: { circles: [] }, send: {} };

async function openMoon({ weekly, isUsed, ...options } = {}) {
  sent.length = 0;
  const race = { ...newRace(), racer: { id: 7, key: 'a'.repeat(48), name: 'Moth', emblem: 'cat', global: true }, asked: true, gifted: true, week: week(), stars: 6, wins: 3, ...(weekly && { weekly }), ...(isUsed && { tries: { week: week(), day: readClock().today } }) };
  const game = await openGame({ player: aPlayer({ unlocked: 16, lives: 3, race }), ...options, async prepare(page) {
    await page.addInitScript(() => { window.ARCANA_SERVER = 'https://race.test/'; });
    await page.route('https://race.test/**', route => {
      const what = new URL(route.request().url()).searchParams.get('r');
      sent.push({ what, body: JSON.parse(route.request().postData()) });
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { ok: true, ...REPLIES[what] } });
    });
  } });
  await game.page.click('.sh-race');
  await game.page.click('.vl-way >> text=Duel');
  return game;
}
const start = page => page.click('.du-card .primary');

test('a turn’s score is the week’s best at once, and touches nothing else', async () => {
  const { page, errors } = await openMoon();
  await page.waitForSelector('.vl-duel .rc-row >> text=12,400');
  const before = await savedPlayer(page);
  await start(page);
  const state = startWeekly(week()), move = suggestMove(state), next = play(state, { type: 'swap', ...move }).state;
  await swipe(page, state, move);
  await settled(page, 1);
  await assertShows(page, next);
  assert.equal(await page.locator('.power:visible, .marks:visible').count(), 0);
  const saved = await savedPlayer(page);
  assert.deepEqual(saved, { ...before, race: { ...before.race, weekly: next.score, tries: { week: week(), day: readClock().today } } });
  await page.click('#back');
  await page.waitForSelector(`.vl-duel .rc-row.you >> text=${next.score.toLocaleString()}`);
  await page.waitForTimeout(300);
  assert.equal(sent.filter(({ what }) => what === 'send').at(-1).body.scores.weekly, next.score);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the last move brings the score, and trying again deals the same board', async () => {
  const { page, errors } = await openMoon({ weekly: 5, reducedMotion: 'reduce' });
  await start(page);
  await begin(page);
  let state = startWeekly(week());
  for (let n = 1; n <= WEEKLY.moves; n++) {
    const move = suggestMove(state);
    await swipe(page, state, move);
    state = play(state, { type: 'swap', ...move }).state;
    await settled(page, n);
  }
  await page.waitForSelector('dialog[open] >> text=New best!');
  assert.equal(await page.locator('#weeklyScore').innerText(), state.score.toLocaleString());
  await page.click('text=Play for fun');
  await settled(page, 0);
  await assertShows(page, startWeekly(week()));
  assert.match(await page.locator('#tip').innerText(), new RegExp(state.score.toLocaleString()));
  const move = suggestMove(startWeekly(week()));
  await swipe(page, startWeekly(week()), move);
  await settled(page, 1);
  assert.equal((await savedPlayer(page)).race.weekly, state.score, 'a lower score leaves the best alone');
  assert.deepEqual(errors, []);
  await page.close();
});

test('after the day’s try it is for fun, and no longer counts', async () => {
  const { page, errors } = await openMoon({ weekly: 5, isUsed: true, reducedMotion: 'reduce' });
  await page.click('.vl-duel >> text=Play for fun');
  assert.match(await page.locator('.sc-face').innerText(), /had today’s try/);
  await begin(page);
  const state = startWeekly(week());
  await swipe(page, state, suggestMove(state));
  await settled(page, 1);
  assert.match(await page.locator('#tip').innerText(), /doesn’t count/);
  const { race } = await savedPlayer(page);
  assert.deepEqual([race.weekly, race.tries.day], [5, readClock().today]);
  assert.deepEqual(errors, []);
  await page.close();
});

for (const [width, height] of [[360, 640], [390, 844], [1280, 720]]) {
  test(`the Weekly Moon fits at ${width} x ${height}`, async () => {
    const { page } = await openMoon({ weekly: 123456, width, height });
    const cut = () => page.evaluate(() => [...document.querySelectorAll('dialog *, .sc-face, .sc-face *')].filter(node => node.checkVisibility() && !node.closest('svg, .card-pic, [aria-hidden=true]') && !node.matches('.ribbon') && !node.closest('.vl-place:not(.vl-duel), .vl-way'))
      .filter(node => !node.matches('.valley') && ( node.getBoundingClientRect().right > innerWidth + 0.5 || node.getBoundingClientRect().left < 0 || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline')).map(node => node.className || node.tagName));
    await page.waitForTimeout(700); // it slides there
    assert.deepEqual(await cut(), []);
    await start(page);
    await page.waitForTimeout(1300);
    assert.deepEqual(await cut(), []);
    const ribbon = await page.locator('.sc-face .ribbon').boundingBox(), words = await page.locator('.wk-text').boundingBox();
    assert.ok(words.y >= ribbon.y + ribbon.height + 11, 'the words start below the ends of the ribbon');
    const box = await page.locator('.sc-begin').boundingBox();
    assert.ok(box.y + box.height <= height, 'the way to begin is on the screen');
    await page.close();
  });
}
