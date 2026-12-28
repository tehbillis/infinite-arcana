// A move the game shows must do just what the words beside it say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../js/core/play.js';
import { HANDMADE } from '../../js/levels/handmade.js';
import { LESSONS, moveFor, startLesson } from '../../js/levels/lessons.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';

// What the first move shown makes, and from how many pieces. Any other makes nothing, from three.
const COMET = ['cometRow', 'cometCol'];
const MAKES = { comet: [COMET, 4], bomb: [['bomb'], 5], prism: [['prism'], 5], raven: [['raven'], 4], 2: [COMET, 4], 4: [['bomb'], 5], 6: [['prism'], 5] };

function check(name, state, [from, to]) {
  const [a, b] = [from, to].map(([col, row]) => row * state.cols + col);
  if (state.pieces[a].special) return []; // setting one off, not making a match
  const { events } = play(state, { type: 'swap', a, b }), [specials, size] = MAKES[name] || [[], 3];
  const chain = events.slice(0, events.findIndex(({ type }) => type === 'won' || type === 'settled')).filter(({ type }) => type === 'cleared');
  const made = events[events.indexOf(chain[0]) + 1];
  assert.equal(chain[0].cells.length, size, 'how many are cleared');
  if (specials.length) assert.ok(made.type === 'made' && made.pieces.length === 1 && specials.includes(made.pieces[0].piece.special), 'what they leave');
  else assert.notEqual(made.type, 'made');
  return chain;
}

for (const lesson of LESSONS.filter(({ steps }) => steps[0].move && !steps[0].power)) {
  test(`the move shown in the lesson on ${lesson.id} does only what it says`, () => {
    const chain = check(lesson.id, startLesson(lesson), lesson.steps[0].move);
    assert.ok(chain.length <= 1, 'no chain follows to muddle it');
  });
}

HANDMADE.forEach(({ tips }, i) => {
  if (tips[0].move) test(`the move shown on level ${i + 1} does only what it says`, () => { check(i + 1, startLevel(level(i + 1), 1), tips[0].move); });
});

test('after the Full Moon lesson’s first move, a match of three is there to be made', () => {
  const lesson = LESSONS.find(({ id }) => id === 'moonDial');
  let state = startLesson(lesson);
  state = play(state, { type: 'swap', ...moveFor(lesson.steps[0], state) }).state;
  const { events } = play(state, { type: 'swap', ...moveFor(lesson.steps[1], state) });
  assert.equal(events.find(({ type }) => type === 'made').pieces[0].piece.special.slice(0, 5), 'comet');
  assert.equal(events.find(({ type }) => type === 'cleared').cells.length, 3);
});
