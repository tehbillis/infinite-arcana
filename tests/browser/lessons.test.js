import test from 'node:test';
import assert from 'node:assert/strict';
import { legalMoves, suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { LESSONS, TUTORIAL, isLearnt, moveFor, pressFor, startLesson, stepAt, targetOf } from '../../js/levels/lessons.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, assertShows, begin, centreOf, closeBrowser, isOutlined, openBrowser, openGame, savedPlayer, settled, skipLesson, swipe, tapTwice } from './harness.js';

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
    if (step.tap) {
      const at = pressFor(step, state);
      await tapTwice(page, state, at);
      state = play(state, { type: 'setOff', at }).state;
    } else if (step.power) {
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
  await page.waitForSelector('.sc >> text="Level 1"');
  const player = await savedPlayer(page);
  assert.deepEqual(player.lessons, TUTORIAL.map(({ id }) => id));
  assert.deepEqual([player.stardust, player.levels, player.attempts], [(await savedPlayer(page)).stardust, {}, {}], 'nothing is counted');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const id of ['doubleTap', 'raven', 'athame', 'broom', 'cauldron', 'flow', 'mirrors', 'tide']) {
  test(`the lesson on ${id} comes before its level, and uses up nothing of the player's`, async () => {
    const lesson = LESSONS.find(one => one.id === id), { page, errors } = await openGame({ player: aPlayer({ unlocked: lesson.from, lessons: others([id]) }) });
    const { lives, stardust, powerups } = await savedPlayer(page);
    await page.click('#playNext');
    await follow(page, lesson);
    await page.waitForSelector(`.sc >> text="Level ${lesson.from}"`);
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
  await skipLesson(page, 'Just this one');
  await page.waitForSelector('.sc >> text="Level 5"');
  assert.ok((await savedPlayer(page)).lessons.includes('seals'));
  assert.deepEqual(errors, []);
  await page.close();
});

test('a lesson keeps every other piece still, and the ones it shows go back when moved the wrong way', async () => {
  const { page, errors } = await openGame({ player: aPlayer({ unlocked: 5, lessons: others(['seals']) }), reducedMotion: 'reduce' });
  const lesson = LESSONS.find(({ id }) => id === 'seals'), state = startLesson(lesson), shown = moveFor(stepAt(lesson, 0), state);
  await page.click('#playNext');
  await begin(page);
  await settled(page, 0);
  const cell = (await centreOf(page, state, 1))[0] - (await centreOf(page, state, 0))[0];
  const look = async i => { const [x, y] = await centreOf(page, state, i); return (await page.screenshot({ clip: { x: x - cell / 2 + 4, y: y - cell / 2 + 4, width: cell - 8, height: cell - 8 } })).toString('base64'); };
  const drag = async (i, dx, dy) => { const [x, y] = await centreOf(page, state, i); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx * cell, y + dy * cell, { steps: 3 }); await page.waitForTimeout(80); };
  const away = [shown.b - shown.a, shown.a - shown.b].includes(1) ? [0, 1] : [1, 0]; // across the way it should go
  const resting = async (i, picture, late = Date.now() + 4000) => { // the hint moves the shown piece now and then
    while (await look(i) !== picture) {
      if (Date.now() > late) return false;
      await page.waitForTimeout(100);
    }
    return true;
  };
  const atFirst = { 0: await look(0), [shown.a]: await look(shown.a) };
  for (const [i, dx, dy] of [[0, 1, 0], [0, 0, 1], [shown.a, ...away]]) {
    const before = atFirst[i];
    assert.ok(await resting(i, before));
    await drag(i, dx * 0.2, dy * 0.2);
    if (i !== shown.a) assert.equal(await look(i), before, 'it is not picked up'); // the shown one lifts, but stays
    await page.mouse.up();
    if (i === shown.a) await page.mouse.click(...await centreOf(page, state, i)); // let go without moving, it is selected: this puts it down
    await drag(i, dx * 0.8, dy * 0.8);
    await page.mouse.up();
    assert.ok(await resting(i, before), `piece ${i} is back where it was`);
  }
  assert.equal(await page.locator('#board').getAttribute('data-moves'), '0');
  await swipe(page, state, shown);
  await settled(page, 1);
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

test('skipping asks whether to skip one lesson or all of them', async () => {
  const { page, errors } = await openGame(), [first, second] = TUTORIAL, card = title => page.waitForSelector(`.sc:not([hidden]) >> text=${title}`);
  await page.click('#playNext');
  await skipLesson(page, 'Keep learning');
  await page.waitForSelector('dialog', { state: 'detached' });
  await card(first.title);
  assert.deepEqual((await savedPlayer(page))?.lessons ?? [], [], 'nothing is skipped yet');
  await skipLesson(page, 'Just this one');
  await card(second.title);
  assert.deepEqual((await savedPlayer(page)).lessons, [first.id]);
  await skipLesson(page, 'All lessons');
  await card('"Level 1"');
  assert.deepEqual(errors, []);
  await page.close();
});

// The second is far enough ahead to be owed several lessons at once.
for (const [unlocked, about] of [[5, 'a lesson'], [140, 'several lessons']]) {
  test(`with lessons off, a level that has ${about} due starts at once, and Settings turns them back on`, async () => {
    const player = aPlayer({ unlocked, lessons: [], skippedLesson: true });
    const { page, errors } = await openGame({ player: { ...player, settings: { ...player.settings, lessons: false } } });
    await page.click('#playNext');
    await page.waitForSelector(`.sc >> text="Level ${unlocked}"`);
    if (unlocked === 5) assert.match(await page.locator('#tip').textContent(), /wax seal/, 'its tip still tells what is new');
    await begin(page);
    await page.click('#back');
    await page.waitForSelector('main:not([hidden]) .sh-map');
    await page.click('[aria-label=Settings]');
    await page.click('text=How to play');
    await page.waitForSelector(`dialog >> [aria-label="Practise ${unlocked === 5 ? 'Wax seals' : 'The turning tide'}"]`);
    await page.click('dialog >> text=Close');
    await page.click('[aria-label=Settings]');
    await page.check('[name=lessons]');
    assert.equal((await savedPlayer(page)).settings.lessons, true);
    assert.deepEqual(errors, []);
    await page.close();
  });
}

test('the first levels outline a move, but not for someone who has skipped a lesson or turned hints off', async () => {
  const state = startLevel(level(1), 1), learner = aPlayer({ lessons: TUTORIAL.map(({ id }) => id) });
  const players = [[learner, true], [{ ...learner, skippedLesson: true }, false], [{ ...learner, settings: { ...learner.settings, hints: false } }, false]];
  for (const [player, expected] of players) {
    const { page, errors } = await openGame({ player });
    await page.click('#playNext');
    await page.waitForSelector('.sc >> text="Level 1"');
    await begin(page);
    await settled(page, 0);
    assert.match(await page.locator('#tip').textContent(), /Swipe a potion/, 'the words stay');
    assert.deepEqual([await isOutlined(page, state, 27), await isOutlined(page, state, 21), await isOutlined(page, state, 0)], [expected, expected, false]);
    assert.deepEqual(errors, []);
    await page.close();
  }
});
