import test from 'node:test';
import assert from 'node:assert/strict';
import { legalMoves, suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { LESSONS, TUTORIAL, isLearnt, moveFor, startLesson, stepAt, targetOf } from '../../js/levels/lessons.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, centreOf, closeBrowser, openBrowser, openGame, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const MANY_MIRRORS = Array.from({ length: 200 }, (_, i) => 101 + i).find(n => level(n).layout.flow.mirrors.length > 1);
const others = ids => LESSONS.map(({ id }) => id).filter(id => !ids.includes(id));

// Do what the lesson says, from its card to its cheer.
async function follow(page, lesson) {
  await page.waitForSelector(`.sc:not([hidden]) >> text=${lesson.title}`);
  await begin(page);
  let state = startLesson(lesson);
  for (let done = 0; !isLearnt(lesson, state, done); done++) {
    const step = stepAt(lesson, done);
    await settled(page, state.moves);
    assert.equal(await page.locator('#tip').textContent(), step.text);
    if (step.power) {
      const how = step.move ? moveFor(step, state) : { at: targetOf(step, state) ?? 0 };
      await page.click(`[data-power=${step.power}]`);
      if (step.move) await swipe(page, state, how);
      else await page.mouse.click(...await centreOf(page, state, how.at));
      state = play(state, { type: step.power, ...how }).state;
    } else {
      const move = moveFor(step, state);
      await swipe(page, state, move);
      state = play(state, { type: 'swap', ...move }).state;
    }
  }
  await page.waitForSelector(`.cheer >> text=${lesson.cheer}`, { timeout: 15000 });
}

test('a new player is taught the basics, one board at a time, and then plays level 1', async () => {
  const { page, errors } = await openGame();
  await page.click('#playNext');
  for (const lesson of TUTORIAL) await follow(page, lesson);
  await page.waitForSelector('.sc >> text=Level 1');
  const player = await savedPlayer(page);
  assert.deepEqual(player.lessons, TUTORIAL.map(({ id }) => id));
  assert.deepEqual([player.stardust, player.levels, player.attempts], [(await savedPlayer(page)).stardust, {}, {}], 'nothing is counted');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const id of ['raven', 'athame', 'broom', 'cauldron', 'flow', 'mirrors', 'tide']) {
  test(`the lesson on ${id} comes before its level, and uses up nothing of the player's`, async () => {
    const lesson = LESSONS.find(one => one.id === id), { page, errors } = await openGame({ player: aPlayer({ unlocked: lesson.from, lessons: others([id]) }) });
    const { lives, stardust, powerups } = await savedPlayer(page);
    await page.click('#playNext');
    await follow(page, lesson);
    await page.waitForSelector(`.sc >> text=Level ${lesson.from}`);
    const now = await savedPlayer(page), gift = now.gifted.includes(id) ? 2 : 0;
    assert.deepEqual([now.lives, now.stardust, now.powerups[id]], [lives, stardust, powerups[id] === undefined ? undefined : powerups[id] + gift]);
    assert.deepEqual(errors, []);
    await page.close();
  });
}

test('a board with mirrors says so on its card, and shows what the rules say', async () => {
  const n = MANY_MIRRORS, { page, errors } = await openGame({ player: aPlayer({ unlocked: n, lessons: others([]) }) });
  let state = startLevel(level(n), 1);
  await page.click('#playNext');
  await page.waitForSelector(`.sc-badges >> text=${state.flow.mirrors.length} pairs of mirrors`);
  await begin(page);
  for (let turn = 0; turn < 3; turn++) {
    const move = suggestMove(state);
    await swipe(page, state, move);
    ({ state } = play(state, { type: 'swap', ...move }));
    await settled(page, state.moves);
    await assertShows(page, state);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test('a lesson takes only the swap it shows, and comes again if it is left', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 5, lessons: others(['seals']) }) });
  const lesson = LESSONS.find(({ id }) => id === 'seals'), state = startLesson(lesson);
  await page.click('#playNext');
  await page.waitForSelector('.sc:not([hidden])');
  await swipe(page, state, { a: 0, b: 1 });
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#board').getAttribute('data-moves'), '0');
  await page.click('#back');
  await page.click('#playNext');
  await page.waitForSelector('.sc >> text=Wax seals');
  await page.click('text=Skip this lesson');
  await page.waitForSelector('.sc >> text=Level 5');
  assert.deepEqual(errors, []);
  await page.close();
});

test('running out of moves in a lesson starts it again, and How to Play is where it came from', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 12 }) });
  await page.click('[aria-label=Settings]');
  await page.click('text=How to play');
  await page.click('[aria-label="Practise Tombstones"]');
  const lesson = LESSONS.find(({ id }) => id === 'tombstone'), stones = board => board.blockers.filter(Boolean).length;
  let state = startLesson(lesson);
  await page.waitForSelector('.sc:not([hidden])');
  for (let done = 0; state.status === 'playing'; done++) {
    await settled(page, state.moves);
    const step = stepAt(lesson, done), swap = move => play(state, { type: 'swap', ...move }).state;
    const move = step.move ? moveFor(step, state) : legalMoves(state).find(one => stones(swap(one)) === stones(state));
    await swipe(page, state, move);
    state = swap(move);
  }
  assert.equal(state.status, 'lost');
  await page.waitForSelector('#tip >> text=/try that again/', { timeout: 15000 });
  await settled(page, 0);
  await page.click('#back');
  await page.waitForSelector('dialog.how-to');
  assert.deepEqual(errors, []);
  await page.close();
});
