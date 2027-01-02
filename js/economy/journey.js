// A player's way through the levels: starting one, playing it, and how it ends.
// `current` holds the seed and actions of the level in play, so it can be
// picked up again after the game is closed.
import { PAY } from '../config.js';
import { RULES } from '../core/play.js';
import { isFullMoonLevel } from '../levels/chapters.js';
import { payScale } from '../levels/difficulty.js';
import { editionOf } from '../levels/levels.js';
import { stir } from './brew.js';
import { winCard } from './decks.js';
import { costsLife, loseLife } from './lives.js';
import { payOpening } from './openings.js';
import { openPowerups } from './powerups.js';
import { countWin } from './race.js';
import { fillReward } from './reward.js';
import { luckFor, streakAfter } from './streak.js';
import { progressTasks, tally } from './tasks.js';
import { endTry } from './themes.js';
import { pay } from './wallet.js';

// tuning: for levels worked out on the device, kept so a closed game can pick
// up at once. Returns the new player and the powerups given for meeting them.
export function beginLevel(player, n, tuning = null) {
  const gifts = n === player.unlocked ? openPowerups(player).filter(p => !player.gifted.includes(p.id)) : [];
  const { player: paid } = pay(player, { powerups: Object.fromEntries(gifts.map(p => [p.id, p.gift])) });
  return {
    player: {
      ...paid,
      gifted: [...player.gifted, ...gifts.map(p => p.id)],
      current: { n, attempt: (player.attempts[n] || 0) + 1, actions: [], bought: 0, rules: RULES, edition: editionOf(n), tuning, luck: luckFor(player, n) },
    },
    gifts,
  };
}

// Note an action and all that came of it, in one step, so that closing the
// game at any moment keeps both or neither.
export function recordAction(player, action, events, time) {
  const { current } = player, powerups = { ...player.powerups };
  if (action.type in powerups) {
    if (!powerups[action.type]) throw new Error(`No ${action.type} left`);
    powerups[action.type]--;
  }
  const acted = { ...payOpening(player, action), powerups, current: { ...current, actions: [...current.actions, action] } };
  return progressTasks(stir(acted, events, time), tally(events), time);
}

const useAttempt = player => ({ ...endTry(player), attempts: { ...player.attempts, [player.current.n]: player.current.attempt }, current: null });

// Pays for a win. Playing a level again pays only for stars it never had.
// lines: what earned stardust. reward: what became of the Astral Reward.
// card: the tarot card a Full Moon painted.
export function winLevel(player, { stars, score }, time) {
  const { today } = time;
  const { n } = player.current, before = player.levels[n], lines = [];
  const add = (id, label, stardust) => stardust && lines.push({ id, label, stardust });
  const scaled = stardust => Math.round(stardust * payScale(n));
  if (!before) add('level', `Level ${n} complete`, scaled(PAY.firstWin));
  const newStars = Math.max(0, stars - (before?.stars || 0));
  add('stars', 'New stars', scaled(newStars * PAY.star));
  if (!before && isFullMoonLevel(n)) add('fullMoon', 'Full Moon conquered', scaled(PAY.fullMoon));
  const newDay = player.firstWinDay === null || player.firstWinDay < today;
  if (newDay) add('firstOfDay', 'First win of the day', PAY.firstWinOfDay);

  const filled = fillReward(countWin(useAttempt(player), newStars, time), newStars);
  const { player: paid } = pay(filled.player, { stardust: lines.reduce((sum, line) => sum + line.stardust, 0) });
  const won = before ? { player: paid, card: null } : winCard(paid, n);
  return {
    player: {
      ...won.player,
      streak: streakAfter(player, n, true),
      unlocked: Math.max(player.unlocked, n + 1),
      firstWinDay: newDay ? today : player.firstWinDay,
      levels: { ...player.levels, [n]: { stars: Math.max(stars, before?.stars || 0), score: Math.max(score, before?.score || 0) } },
    },
    lines,
    reward: filled.reward,
    card: won.card,
    newBest: !!before && score > before.score,
  };
}

// Lost, or left. Leaving before doing anything costs nothing, and keeps the
// same falls for next time.
export const isUnderway = ({ current }) => !!current?.actions.length;

export function endLevel(player, time) {
  if (!isUnderway(player)) return { ...player, current: null };
  const ended = { ...useAttempt(player), streak: streakAfter(player, player.current.n, false) };
  return costsLife(player.current.n) ? loseLife(ended, time) : ended;
}
