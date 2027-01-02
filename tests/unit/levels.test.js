import test from 'node:test';
import assert from 'node:assert/strict';
import { CALIBRATION, GENERATOR, LONGER } from '../../js/config.js';
import { isFlowing, turnsIn } from '../../js/core/flow.js';
import { legalMoves } from '../../js/core/moves.js';
import { playLevel } from '../../js/levels/bot.js';
import { luckFor } from '../../js/economy/streak.js';
import { calibrate } from '../../js/levels/calibrate.js';
import { CHAPTER_LENGTH, isFullMoonLevel, levelsIn } from '../../js/levels/chapters.js';
import { movesRange, stretch, targetThreeStars, targetWinRate } from '../../js/levels/difficulty.js';
import { generateBoard } from '../../js/levels/generator.js';
import { opensAt } from '../../js/levels/introductions.js';
import { FIRST_GENERATED, isReady, level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';

const LAST_BAKED = 3000;
const blockersOf = state => [...new Set(state.blockers.filter(Boolean).map(b => b.type))];

test('every generated level can be started, asks for something, and offers a move', () => {
  for (let n = FIRST_GENERATED; n <= LAST_BAKED; n++) {
    const state = startLevel(level(n), 1);
    assert.ok(state.goals.every(goal => goal.left > 0), `level ${n} has something to do for each goal`);
    assert.ok(state.goals.every(goal => goal.type !== 'collect' || state.kinds.includes(goal.kind)), `level ${n} deals what it asks for`);
    assert.ok(legalMoves(state).length, `level ${n} has a move`);
    assert.ok(level(n).starScores[0] <= level(n).starScores[1]);
  }
});

test('no blocker appears before it is introduced, and each first comes alone', () => {
  const met = new Set();
  for (let n = FIRST_GENERATED; n <= LAST_BAKED; n++) {
    const types = blockersOf(startLevel(level(n), 1));
    for (const type of types) assert.ok(n >= opensAt(type), `${type} on level ${n}`);
    const fresh = types.filter(type => !met.has(type));
    if (fresh.length) {
      assert.deepEqual(types, fresh);
      assert.equal(n, opensAt(fresh[0]), `${fresh[0]} is explained when it first appears`);
      assert.ok(level(n).tips.length);
    }
    types.forEach(type => met.add(type));
  }
  assert.deepEqual([...met].sort(), ['gate', 'ghost', 'lantern', 'nightshade', 'pot', 'shell', 'thorns', 'tombstone']);
});

test('boards flow from their lesson on, turn more corners later, and always at a Full Moon', () => {
  const lesson = opensAt('flow'), most = {};
  for (let n = 1; n <= LAST_BAKED; n++) {
    const { layout: { flow }, tips } = level(n);
    if (n < lesson) assert.ok(!isFlowing(flow), `level ${n} only falls`);
    if (n === lesson) assert.ok(turnsIn(flow) === 1 && tips.length, 'the first one turns a corner, and says so');
    if (n > lesson && isFullMoonLevel(n)) assert.ok(isFlowing(flow), `level ${n} flows`);
    const turns = turnsIn(flow);
    if (turns) assert.ok(n >= GENERATOR.turnsFrom[turns], `${turns} turns on level ${n}`);
    most[turns] = (most[turns] || 0) + 1;
  }
  for (const turns of GENERATOR.turnsFrom.keys()) assert.ok(most[turns], `some level turns ${turns} corners`);
});

test('mirrors come with their lesson, one pair at first and more later', () => {
  const lesson = opensAt('mirrors'), pairs = n => level(n).layout.flow.mirrors.length, seen = new Set();
  for (let n = 1; n <= LAST_BAKED; n++) {
    const count = pairs(n);
    if (n < lesson) assert.equal(count, 0, `level ${n}`);
    if (count) assert.ok(n >= GENERATOR.mirrorsFrom[count], `${count} pairs on level ${n}`);
    seen.add(count);
  }
  assert.equal(pairs(lesson), 1);
  assert.deepEqual([...seen].sort(), [...GENERATOR.mirrorsFrom.keys()]);
});

test('the tide comes with its lesson, never with familiars or mirrors, and leaves both ends of a lane clear', () => {
  const lesson = opensAt('tide'), tidal = Array.from({ length: LAST_BAKED }, (_, i) => i + 1).filter(n => level(n).layout.ebb);
  assert.equal(tidal[0], lesson);
  assert.ok(tidal.length > 15, `${tidal.length} levels`);
  for (const n of tidal) {
    const { layout: { flow, ebb, familiars, blockers } } = level(n);
    assert.deepEqual([flow.mirrors.length, familiars.length], [0, 0], `level ${n}`);
    for (const lane of flow.lanes) assert.ok(!blockers[lane[0]], `level ${n}: a way in is blocked`);
    for (const lane of ebb.lanes) assert.ok(!blockers[lane[0]] || blockers[lane[0]] === 'gate', `level ${n}: a way in is blocked once the tide turns`); // gates are open by then
  }
});

test('a level is the same every time, with new falls on each attempt', () => {
  assert.deepEqual(generateBoard(1234, 2), generateBoard(1234, 2));
  const cells = attempt => startLevel(level(42), attempt).pieces.map(p => p?.kind);
  assert.deepEqual(cells(1), cells(2));
  assert.notEqual(startLevel(level(42), 1).rng, startLevel(level(42), 2).rng);
});

test('levels ask more through a chapter, peak at the Full Moon, then ease off', () => {
  assert.ok(targetWinRate(31) > targetWinRate(35) && targetWinRate(35) > targetWinRate(39) && targetWinRate(39) > targetWinRate(40));
  assert.ok(targetWinRate(41) > targetWinRate(40));
});

test('levels get harder up to level 150, where two thirds of all tries still earn three stars, and then no harder', () => {
  const mean = chapter => levelsIn(chapter).reduce((sum, n) => sum + targetThreeStars(n), 0) / CHAPTER_LENGTH;
  for (let chapter = 2; chapter <= 14; chapter++) assert.ok(mean(chapter) < mean(chapter - 1), `chapter ${chapter}`);
  assert.ok(Math.abs(mean(15) - 2 / 3) < 0.01, `${mean(15)}`);
  assert.equal(mean(500), mean(15));
});

test('levels last longer from level 500, by a step every hundred levels, until level 1,500', () => {
  assert.deepEqual([1, 300, 499].map(stretch), [0, 0, 0]);
  assert.deepEqual(movesRange(499), [CALIBRATION.shortest, CALIBRATION.longest]);
  for (let n = 500; n <= 1500; n += 100) {
    assert.ok(stretch(n) > stretch(n - 1), `a step at level ${n}`);
    if (n < 1500) assert.equal(stretch(n + 99), stretch(n));
  }
  assert.deepEqual([1500, 1600, 9000].map(stretch), [1, 1, 1]);
  assert.deepEqual(movesRange(1500), [LONGER.shortest, LONGER.longest]);
});

test('longer levels have more goals, never the same one twice, and allow more moves', () => {
  const span = (from, to) => {
    const levels = Array.from({ length: to - from }, (_, i) => level(from + i)), mean = of => levels.reduce((sum, def) => sum + of(def), 0) / levels.length;
    return { goals: mean(({ goals }) => goals.length), moves: mean(({ moveLimit }) => moveLimit) };
  };
  const spans = [[300, 500], [500, 800], [800, 1100], [1100, 1400], [1500, 2000]].map(([from, to]) => span(from, to));
  for (const [i, { goals, moves }] of spans.entries()) {
    if (!i) continue;
    assert.ok(goals > spans[i - 1].goals, `goals: ${spans.map(one => one.goals)}`);
    assert.ok(moves > spans[i - 1].moves, `moves: ${spans.map(one => one.moves)}: run npm run bake`);
  }
  assert.ok(Math.abs(spans.at(-1).moves - 33) < 3, `${spans.at(-1).moves} moves at the longest: run npm run bake`);
  for (let n = 500; n <= LAST_BAKED; n++) {
    const { goals, moveLimit } = level(n), [shortest, longest] = movesRange(n);
    assert.equal(new Set(goals.map(({ type, kind }) => kind || type)).size, goals.length, `level ${n} asks for two of the same`);
    assert.ok(goals.length <= LONGER.mostGoals);
    assert.ok(moveLimit >= shortest && moveLimit <= longest, `level ${n} allows ${moveLimit}: run npm run bake`);
  }
});

// Fails when the rules, bot or generator have changed and the levels were not baked again.
test('the baked levels still win, and earn three stars, about as often as they should', () => {
  const sample = [11, 20, 37, 58, 74, 90, 108, 125, 143, 160], games = 60;
  const gaps = sample.map(n => {
    const ends = Array.from({ length: games }, (_, i) => playLevel(level(n), 5000 + i)), share = test => ends.filter(test).length / games;
    return [share(end => end.status === 'won') - targetWinRate(n), share(end => end.stars === 3) - targetThreeStars(n)];
  });
  for (const [i, what] of ['wins', 'three stars'].entries()) {
    const average = gaps.reduce((sum, gap) => sum + Math.abs(gap[i]), 0) / gaps.length;
    assert.ok(average < 0.1, `${what}: average gap ${average}: run npm run bake`);
  }
});

test('later levels win as often as they should with a streak’s gift, and are no wall without it', () => {
  const sample = [161, 199, 240, 281, 420, 666, 905, 1150, 1390, 1650, 1900, 2160, 2430, 2710, 3000], games = 50, won = { gift: 0, none: 0 }, target = sample.reduce((sum, n) => sum + targetWinRate(n), 0) / sample.length;
  for (const n of sample) {
    const luck = luckFor({ streak: 3, unlocked: n, levels: {} }, n);
    const share = gift => Array.from({ length: games }, (_, i) => playLevel(level(n), 5000 + i, undefined, gift)).filter(end => end.status === 'won').length / games;
    const without = share(null);
    assert.ok(without > targetWinRate(n) - CALIBRATION.giftWorth - 0.15, `level ${n} without a gift: ${without}`);
    won.gift += share(luck) / sample.length;
    won.none += without / sample.length;
  }
  assert.ok(Math.abs(won.gift - target) < 0.06, `with a gift ${won.gift}, wanted ${target}: run npm run bake`);
  assert.ok(won.none > target - CALIBRATION.giftWorth, `without: ${won.none}`);
});

test('a level past the baked ones is worked out the same way each time', () => {
  assert.ok(isReady(LAST_BAKED) && !isReady(LAST_BAKED + 1));
  const tuning = calibrate(3777, 20), [shortest, longest] = movesRange(3777);
  assert.deepEqual(calibrate(3777, 20), tuning);
  assert.ok(tuning.limit >= shortest && tuning.limit <= longest);
  assert.equal(level(3777, tuning).moveLimit, tuning.limit);
});
