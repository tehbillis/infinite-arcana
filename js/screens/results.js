// Losing a level, and leaving part way. Winning is js/screens/victory.js.
import { MORE_MOVES } from '../config.js';
import { costsLife } from '../economy/lives.js';
import { moreMovesPrice } from '../economy/shop.js';
import { streakAtStake } from '../economy/streak.js';
import { canAfford } from '../economy/wallet.js';
import { el } from '../view/dom.js';
import { goalCount, goalIcon, goalText } from './goals.js';
import { stakeStrip } from './luck.js';
import { openSheet } from './sheet.js';

// Each goal counts the same, so one still untouched is never glossed over.
function nearness(goals) {
  const shares = goals.map(({ total, left }) => (total - left) / total);
  return Math.floor((100 * shares.reduce((sum, share) => sum + share, 0)) / goals.length);
}

export function showLoss({ profile, sound }, { n, state }, { onMore, onRetry, onHome }) {
  const { player } = profile, cost = moreMovesPrice(player), affordable = canAfford(player, cost), stake = streakAtStake(player);
  const life = costsLife(n) ? 'uses a life' : 'costs nothing';
  sound.lose();
  openSheet({
    title: 'Out of moves',
    mustChoose: true,
    body: [
      el('p', {}, `The moves ran out ${nearness(state.goals)}% of the way to the goal.`),
      ...state.goals.map(goal => el('div', { class: 'line goal-result' }, goalIcon(goal), el('div', {}, el('strong', {}, goalText(goal, state)),
        el('small', { class: goal.left ? 'short' : 'done' }, goal.left ? `${goalCount(goal, goal.left)} to go` : 'Done')))),
      stake > 0 && stakeStrip(player, stake),
      el('p', { class: 'muted' }, `You have ${player.stardust} stardust${costsLife(n) ? ` and ${player.lives} ${player.lives === 1 ? 'life' : 'lives'}` : ''}.`),
    ].filter(Boolean),
    actions: [
      { label: `${MORE_MOVES} more moves`, note: `${cost} stardust`, primary: affordable, disabled: !affordable, run: onMore },
      { label: 'Try again', note: life, primary: !affordable, run: onRetry },
      { label: 'Home', note: life, run: onHome },
    ],
  });
}

export function confirmLeaving(player, onLeave) {
  const stake = streakAtStake(player);
  openSheet({
    title: 'Leave this level?',
    body: [el('p', {}, 'Leaving now uses a life. If you only close the game, you can carry on from here later.'), stake > 0 && stakeStrip(player, stake)].filter(Boolean),
    actions: [{ label: 'Keep playing', primary: true }, { label: 'Leave', note: 'uses a life', run: onLeave }],
  });
}
