// The Astral Reward: every new star goes into it, and the win that fills it
// opens it.
import { REWARD } from '../config.js';
import { createRng, hash } from '../core/rng.js';
import { openPowerups } from './powerups.js';
import { streakCounts } from './streak.js';
import { pay } from './wallet.js';

export const isGrand = ({ reward }) => (reward.opened + 1) % REWARD.grandEvery === 0;

// What the next one holds.
export function rewardFor(player) {
  const { stardust, powerups: count, lives } = isGrand(player) ? REWARD.grand : REWARD.gift;
  const rng = createRng(hash(`${player.id} reward ${player.reward.opened}`)), open = openPowerups(player), powerups = {};
  for (let i = 0; i < count && open.length; i++) {
    const { id } = rng.pick(open);
    powerups[id] = (powerups[id] || 0) + 1;
  }
  return { stardust, powerups, lives };
}

// Returns the player and { from, to, given, grand }: how full it was, how full
// the stars made it, and what it gave if it opened.
export function fillReward(player, stars) {
  const { reward } = player, from = reward.stars;
  if (!streakCounts(player)) return { player, reward: null };
  const to = from + stars;
  if (to < REWARD.stars) return { player: { ...player, reward: { ...reward, stars: to } }, reward: { from, to, given: null } };
  const { player: paid, given } = pay(player, rewardFor(player));
  return { player: { ...paid, reward: { stars: to - REWARD.stars, opened: reward.opened + 1 } }, reward: { from, to, given, grand: isGrand(player) } };
}
