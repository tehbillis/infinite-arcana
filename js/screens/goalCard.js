// What the level asks, in words, over the board as it opens. It never blocks
// the board: the first touch, or a few seconds, clears it away.
import { FEEL } from '../config.js';
import { el } from '../view/dom.js';
import { goalIcon, goalText } from './goals.js';

const ICON = 44;

export function createGoalCard() {
  const root = el('div', { class: 'goal-card', role: 'status', hidden: true });
  let timer = null;

  function hide() {
    clearTimeout(timer);
    root.hidden = true;
  }

  return {
    root, hide,
    show(state, n) {
      root.replaceChildren(
        el('h2', {}, `Level ${n}`),
        ...state.goals.map(goal => el('p', { class: 'goal-line' }, goalIcon(goal, ICON), goalText(goal, state))),
        el('p', { class: 'muted' }, `in ${state.movesLeft} moves`));
      root.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(hide, FEEL.goalCard);
    },
  };
}
