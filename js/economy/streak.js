// The winning streak: new levels won in a row, and the gift each brings to the
// next one. Levels played again neither add to it nor end it.
import { STREAK } from '../config.js';
import { hash } from '../core/rng.js';

export const streakCounts = player => player.unlocked >= STREAK.from;
const isNew = (player, n) => streakCounts(player) && !player.levels[n];

export function streakAfter(player, n, won) {
  if (!isNew(player, n)) return player.streak;
  return won ? player.streak + 1 : 0;
}

// The streak that losing or leaving the level in play would end.
export const streakAtStake = player => (isNew(player, player.current.n) ? player.streak : 0);

// Levels go in pairs, one with each kind of gift, in an order of their own: so
// the kinds come up equally, without simply taking turns.
const isMoonlit = n => n % 2 === hash(`gift ${Math.floor(n / 2)}`) % 2;

// What level n starts with: { moon: moves sooner } or { pieces: [...] }, or null.
export function luckFor(player, n) {
  if (!player.streak || !isNew(player, n)) return null;
  const tier = Math.min(player.streak, STREAK.moon.length) - 1;
  return isMoonlit(n) ? { moon: STREAK.moon[tier] } : { pieces: STREAK.pieces[tier] };
}
