// The only way stardust, powerups and lives come in or go out.
// A reward is { stardust, powerups: { [id]: count }, lives }.
import { LIVES, PAY } from '../config.js';
import { isOpen } from './powerups.js';

// Swap what this player can't use for stardust, so no reward is wasted.
export function fitReward(player, { stardust = 0, powerups = {}, lives = 0 }) {
  const fitted = { stardust, powerups: {}, lives: Math.min(lives, LIVES.max - player.lives) };
  fitted.stardust += (lives - fitted.lives) * PAY.spareLife;
  for (const [id, count] of Object.entries(powerups)) {
    if (isOpen(player, id)) fitted.powerups[id] = count;
    else fitted.stardust += count * PAY.spareStock;
  }
  return fitted;
}

// Returns the new player and what they were really given.
export function pay(player, reward) {
  const given = fitReward(player, reward);
  const powerups = { ...player.powerups };
  for (const [id, count] of Object.entries(given.powerups)) powerups[id] += count;
  return { player: { ...player, stardust: player.stardust + given.stardust, lives: player.lives + given.lives, powerups }, given };
}

export const canAfford = (player, price) => player.stardust >= price;

export function spend(player, price) {
  if (!canAfford(player, price)) throw new Error('Not enough stardust');
  return { ...player, stardust: player.stardust - price };
}
