// The top of the play screen: goals, moves left, the moon dial and the score.
import { FEEL } from '../config.js';
import { isFullMoon } from '../core/moon.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { createMoonDial } from '../view/moonDial.js';
import { prefersLessMotion } from '../view/motion.js';
import { goalIcon, goalText, goalVerb } from './goals.js';

export function createHud({ onBack, sound }) {
  const goals = el('div', { class: 'goals', role: 'group', 'aria-label': 'Goals' });
  const moves = el('div', { class: 'moves-count', id: 'moves' }), movesBox = el('div', { class: 'moves' }, moves, el('small', {}, 'moves'));
  const dial = el('div', { class: 'dial' }), showDial = createMoonDial(dial);
  const score = el('span', { class: 'score-value', id: 'score' }), levelName = el('span', { class: 'muted' });
  const marks = [0, 1, 2].map(() => el('span', { class: 'mark' }, icon('star')));
  const filled = el('i', {});
  const root = el('header', { class: 'hud' },
    el('div', { class: 'hud-row' }, el('button', { class: 'round', type: 'button', id: 'back', 'aria-label': 'Leave the level', onclick: onBack }, icon('back')), goals, movesBox),
    el('div', { class: 'hud-row' }, dial, el('div', { class: 'score' }, el('div', {}, levelName, ' ', score), el('div', { class: 'marks' }, el('i', { class: 'marks-bar' }, filled), marks))));

  let chips = [], points = 0, thresholds = [];

  function bump(node) {
    if (!prefersLessMotion()) node.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 180);
  }

  function setGoal(i, left) {
    const { count, box } = chips[i];
    count.textContent = left ? String(left) : '✓';
    box.classList.toggle('met', left === 0);
  }

  // How far along the bar a score is; its three stars are evenly spaced.
  function towardsStars(value) {
    const [two, three] = thresholds;
    if (!value) return 0;
    return value < two ? (1 + value / two) / 3 : Math.min(1, (2 + (value - two) / (three - two)) / 3);
  }

  function setScore(value) {
    points = value;
    score.textContent = points.toLocaleString();
    filled.style.width = `${100 * towardsStars(points)}%`;
    marks.forEach((mark, i) => mark.classList.toggle('on', points >= [1, ...thresholds][i]));
  }

  // A picture of the piece flies from the board to its goal. The count drops
  // as each one lands.
  function flyToGoal(index, fromPoints, left) {
    const { box, goal } = chips[index], to = box.getBoundingClientRect();
    if (prefersLessMotion()) return setGoal(index, left);
    const flying = fromPoints.slice(0, FEEL.goalFlightMax);
    flying.forEach(([x, y], n) => {
      const picture = goalIcon(goal, 34);
      picture.className = 'flying';
      document.body.append(picture);
      const flight = picture.animate([
        { transform: `translate(${x - 17}px, ${y - 17}px) scale(1.1)` },
        { transform: `translate(${(x + to.x) / 2 + 24}px, ${(y + to.y) / 2}px) scale(1.3)`, offset: 0.45 },
        { transform: `translate(${to.x + to.width / 2 - 17}px, ${to.y + to.height / 2 - 17}px) scale(0.7)` },
      ], { duration: FEEL.goalFlight, delay: n * 40, easing: 'ease-in', fill: 'both' });
      const landed = chips;
      flight.finished.then(() => {
        picture.remove();
        if (landed !== chips) return; // another level has started
        setGoal(index, Math.min(shownLeft(index), left + flying.length - 1 - n));
        bump(box);
        sound.goal();
      });
    });
  }

  const shownLeft = i => Number(chips[i].count.textContent) || 0;

  return {
    root,
    setMoves(left) {
      moves.textContent = left;
      movesBox.classList.toggle('few', left <= FEEL.fewMoves);
    },
    setMoon(state) {
      dial.style.visibility = state.moonDial ? 'visible' : 'hidden';
      showDial(state.moon, !!state.ebb);
      return state.moonDial && isFullMoon(state.moon);
    },
    addScore: value => setScore(points + value),
    flyToGoal,
    // Show a state exactly. title: shown where there are no goals.
    show(state, name, title = '') {
      thresholds = state.starScores;
      levelName.textContent = name;
      chips = state.goals.map(goal => {
        const count = el('span', { class: 'goal-count' });
        return { goal, count, box: el('div', { class: 'goal', role: 'img', 'aria-label': goalText(goal, state) }, goalIcon(goal), el('div', {}, el('small', {}, goalVerb(goal)), count)) };
      });
      goals.replaceChildren(...(chips.length ? chips.map(chip => chip.box) : [el('span', { class: 'hud-title' }, title)]));
      state.goals.forEach((goal, i) => setGoal(i, goal.left));
      this.setMoves(state.movesLeft);
      this.setMoon(state);
      setScore(state.score);
    },
  };
}
