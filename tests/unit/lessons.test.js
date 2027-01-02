import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../js/core/play.js';
import { newPlayer } from '../../js/economy/player.js';
import { INTRODUCTIONS } from '../../js/levels/introductions.js';
import { LESSONS, TUTORIAL, hasMet, isLearnt, learn, lessonsDue, moveFor, pointsOutMoves, pressFor, skip, skipAll, startLesson, stepAt, suits, targetOf } from '../../js/levels/lessons.js';

const actionFor = (step, state) => (step.tap ? { type: 'setOff', at: pressFor(step, state) } : step.power ? { type: step.power, ...(step.move ? moveFor(step, state) : { at: targetOf(step, state) ?? 0 }) } : { type: 'swap', ...moveFor(step, state) });

for (const lesson of LESSONS) {
  test(`the lesson on ${lesson.id} can be finished by doing as it says`, () => {
    let state = startLesson(lesson), done = 0;
    while (!isLearnt(lesson, state, done)) {
      const step = stepAt(lesson, done);
      if (step.use) assert.ok(state.pieces.some(piece => piece?.special), 'there is a special piece to use');
      const action = actionFor(step, state);
      assert.ok(suits(step, state, action));
      const turn = play(state, action);
      assert.notEqual(turn.events[0].type, 'rejected', `step ${done + 1} is allowed`);
      state = turn.state;
      done++;
      assert.ok(isLearnt(lesson, state, done) || state.status === 'playing', 'moves are left');
    }
    assert.ok(done >= lesson.steps.length, `every step is reached, not only ${done}`);
  });
}

test('everything new has a lesson', () => {
  for (const { id } of INTRODUCTIONS) assert.ok(LESSONS.some(lesson => lesson.id === id), id);
});

test('a step that shows a swap takes no other', () => {
  const comet = LESSONS.find(({ id }) => id === 'comet'), state = startLesson(comet), step = comet.steps[0], { a, b } = moveFor(step, state);
  assert.ok(suits(step, state, { type: 'swap', a: b, b: a }), 'either way round');
  assert.ok(!suits(step, state, { type: 'swap', a, b: a + 1 }));
});

test('a step that waits for two taps takes nothing else, and one that wants a special used takes either way', () => {
  const lesson = LESSONS.find(({ id }) => id === 'doubleTap'), state = startLesson(lesson), [step] = lesson.steps, at = pressFor(step, state);
  assert.ok(!suits(step, state, { type: 'swap', a: at, b: at + 1 }) && !suits(step, state, { type: 'setOff', at: at + 1 }));
  const comet = LESSONS.find(({ id }) => id === 'comet');
  assert.ok(suits(comet.steps[1], state, { type: 'setOff', at }) && !suits(comet.steps[0], state, { type: 'setOff', at }));
});

test('someone far ahead still meets what came late, once', () => {
  const far = { ...newPlayer('p', { now: 0 }), unlocked: 75 }, due = lessonsDue(far, 75);
  assert.deepEqual(due.map(({ id }) => id), ['doubleTap', 'raven', 'opening', 'moonCharm', 'wands', 'lantern', 'ghost', 'gate'], 'but not what is still to come');
  assert.deepEqual(lessonsDue(far, 20), []);
  assert.deepEqual(lessonsDue(learn(far, due), 75), []);
});

test('lessons come once, the first time a level is reached', () => {
  const fresh = newPlayer('p', { now: 0 });
  assert.deepEqual(lessonsDue(fresh, 1), TUTORIAL);
  assert.deepEqual(lessonsDue(learn(fresh, TUTORIAL), 1), []);
  const later = { ...learn(fresh, LESSONS.filter(({ id }) => id === 'doubleTap')), unlocked: 11 };
  assert.deepEqual(lessonsDue(later, 11).map(({ id }) => id), ['tombstone']);
  assert.deepEqual(lessonsDue(later, 5), [], 'an older level is played again without one');
  assert.ok(hasMet(later, TUTORIAL[0]), 'someone past a lesson before lessons came has met it');
});

test('skipping one lesson leaves the rest to come, and skipping all turns them off', () => {
  const fresh = newPlayer('p', { now: 0 }), [first, ...rest] = TUTORIAL;
  const one = skip(fresh, first), all = skipAll(fresh);
  assert.deepEqual([lessonsDue(one, 1), one.settings.lessons], [rest, true]);
  assert.deepEqual([all.settings.lessons, all.settings.hints], [false, true], 'and nothing else');
});

test('levels point out moves only to someone who has skipped no lesson and wants hints', () => {
  const fresh = newPlayer('p', { now: 0 }), withSetting = (player, change) => ({ ...player, settings: { ...player.settings, ...change } });
  assert.ok(pointsOutMoves(fresh) && pointsOutMoves(learn(fresh, TUTORIAL)), 'playing them is not skipping them');
  for (const player of [skip(fresh, TUTORIAL[0]), skipAll(fresh), withSetting(fresh, { hints: false }), withSetting(fresh, { lessons: false })]) assert.ok(!pointsOutMoves(player));
  assert.ok(!pointsOutMoves(withSetting(skipAll(fresh), { lessons: true })), 'turned back on, they still know their way about');
});
