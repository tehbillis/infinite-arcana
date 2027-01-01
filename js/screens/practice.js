// A lesson, as the play screen runs it: a small board that shows one thing at a
// time. Nothing is saved, paid for or lost, and running out of moves only
// starts it again.
import { FEEL } from '../config.js';
import { isLearnt, moveFor, pressFor, startLesson, stepAt, suits, targetOf } from '../levels/lessons.js';
import { lessonCard } from './lessonCard.js';

// kicker: the line above the title. skip: { label, run }. onDone, onLeave: what
// comes after. See play.js for what a session is.
export function practiceBoard(lesson, { kicker, skip, onDone, onLeave }) {
  let done = 0, spent = false;
  const { power } = lesson.steps.find(step => step.power) || {};
  return {
    name: 'Practice',
    title: lesson.title,
    practice: true,
    start: startLesson(lesson),
    gift: power,
    player: () => ({ unlocked: 0, gifted: power ? [power] : [], powerups: { [power]: spent ? 0 : 1 } }),
    card: () => lessonCard(lesson, { kicker, skip }),
    tip(state) {
      const step = stepAt(lesson, done);
      return { text: step.text, move: step.move || step.use ? moveFor(step, state) : null, press: pressFor(step, state), target: targetOf(step, state), wantsPower: step.power };
    },
    allows: (action, state) => suits(stepAt(lesson, done), state, action),
    isOver: state => isLearnt(lesson, state, done),
    onEmpty: () => {},
    save(action) {
      done++;
      spent ||= action.type === power;
    },
    over(state, outcome, { cheer }) {
      cheer(lesson.cheer, FEEL.cheer, onDone);
    },
    lost(state, resume, { say, later, restart }) {
      say('Out of moves. Let’s try that again.');
      later(() => {
        done = 0;
        spent = false;
        restart();
      }, FEEL.tryAgain);
    },
    leave: onLeave,
  };
}
