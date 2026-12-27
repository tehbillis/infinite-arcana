// What follows a level: the win and lose sheets, and leaving part way.
import { MORE_MOVES } from '../config.js';
import { costsLife } from '../economy/lives.js';
import { moreMovesPrice } from '../economy/shop.js';
import { describeTasks } from '../economy/tasks.js';
import { canAfford } from '../economy/wallet.js';
import { LAST_LEVEL, isFullMoonLevel } from '../levels/levels.js';
import { el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { taskMoon } from './moonTasks.js';
import { goalCount, goalIcon, goalText } from './goals.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const STARS = 3, STAR_GAP = 160;

export function showWin({ profile, sound }, { n, state, lines, newBest }, { onNext, onHome }) {
  const stars = el('div', { class: 'stars', role: 'img', 'aria-label': `${state.stars} of ${STARS} stars` },
    Array.from({ length: STARS }, (_, i) => el('span', { class: i < state.stars ? 'earned' : '', style: { '--delay': `${i * STAR_GAP}ms` } }, icon('star'))));
  for (let i = 0; i < state.stars; i++) setTimeout(() => sound.star(i), i * STAR_GAP);
  const tasks = describeTasks(profile.player);
  openSheet({
    title: isFullMoonLevel(n) ? 'Full Moon conquered' : `Level ${n} complete`,
    mustChoose: true,
    className: 'win',
    body: [
      stars,
      el('p', { class: 'big-number' }, state.score.toLocaleString()),
      newBest && el('p', { class: 'muted' }, 'A new best'),
      ...lines.map(({ label, stardust }) => el('div', { class: 'line' }, label, price(stardust))),
      el('div', { class: 'task-strip' }, tasks.map(task => el('div', {}, taskMoon(task), el('small', {}, `${task.progress}/${task.goal}`)))),
    ],
    actions: [
      n < LAST_LEVEL ? { label: 'Next level', primary: true, run: onNext } : { label: 'Home', primary: true, run: onHome },
      n < LAST_LEVEL && { label: 'Home', run: onHome },
    ].filter(Boolean),
  });
}

// Each goal counts the same, so one still untouched is never glossed over.
function nearness(goals) {
  const shares = goals.map(({ total, left }) => (total - left) / total);
  return Math.floor((100 * shares.reduce((sum, share) => sum + share, 0)) / goals.length);
}

export function showLoss({ profile, sound }, { n, state }, { onMore, onRetry, onHome }) {
  const { player } = profile, cost = moreMovesPrice(player), affordable = canAfford(player, cost);
  const life = costsLife(n) ? 'uses a life' : 'costs nothing';
  sound.lose();
  openSheet({
    title: 'Out of moves',
    mustChoose: true,
    body: [
      el('p', {}, `The moves ran out ${nearness(state.goals)}% of the way to the goal.`),
      ...state.goals.map(goal => el('div', { class: 'line goal-result' }, goalIcon(goal), el('div', {}, el('strong', {}, goalText(goal)),
        el('small', { class: goal.left ? 'short' : 'done' }, goal.left ? `${goalCount(goal, goal.left)} to go` : 'Done')))),
      el('p', { class: 'muted' }, `You have ${player.stardust} stardust${costsLife(n) ? ` and ${player.lives} ${player.lives === 1 ? 'life' : 'lives'}` : ''}.`),
    ],
    actions: [
      { label: `${MORE_MOVES} more moves`, note: `${cost} stardust`, primary: affordable, disabled: !affordable, run: onMore },
      { label: 'Try again', note: life, primary: !affordable, run: onRetry },
      { label: 'Home', note: life, run: onHome },
    ],
  });
}

export function confirmLeaving(onLeave) {
  openSheet({
    title: 'Leave this level?',
    body: [el('p', {}, 'Leaving now uses a life. If you only close the game, you can carry on from here later.')],
    actions: [{ label: 'Keep playing', primary: true }, { label: 'Leave', note: 'uses a life', run: onLeave }],
  });
}
