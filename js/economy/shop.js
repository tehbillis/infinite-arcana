// What stardust buys. Each returns the new player.
import { LIVES, MORE_MOVES, PRICES } from '../config.js';
import { powerup } from './powerups.js';
import { pay, spend } from './wallet.js';

export const buyPowerup = (player, id) => pay(spend(player, powerup(id).price), { powerups: { [id]: 1 } }).player;

export function buyLives(player) {
  if (player.lives >= LIVES.max) throw new Error('Lives are already full');
  return pay(spend(player, PRICES.lives), { lives: LIVES.max - player.lives }).player;
}

export const moreMovesPrice = player => PRICES.moreMoves * (1 + (player.current?.bought || 0));

export function buyMoreMoves(player) {
  const { current } = player, action = { type: 'moreMoves', count: MORE_MOVES };
  return { ...spend(player, moreMovesPrice(player)), current: { ...current, bought: current.bought + 1, actions: [...current.actions, action] } };
}
