// Charms sent between friends: a life, which costs the sender nothing, or a
// powerup out of their own stock. The server passes them on; what has been
// taken is noted in the save as well, so that no charm is ever paid twice.
import { CHARMS, LIVES } from '../config.js';
import { POWERUPS } from './powerups.js';
import { pay } from './wallet.js';

const REMEMBERED = 100; // more than the server lists at once

export const newCharms = () => ({ taken: [], lives: { day: null, count: 0 } }); // lives: how many were taken on the last day any were

// what: 'life' or a powerup's id.
export const canSend = (player, what) => what === 'life' || player.powerups[what] > 0;
export const charmsToSend = player => ['life', ...POWERUPS.map(({ id }) => id)].filter(what => canSend(player, what));
export function sendCharm(player, what) {
  if (!canSend(player, what)) throw new Error(`No ${what} to send`);
  return what === 'life' ? player : { ...player, powerups: { ...player.powerups, [what]: player.powerups[what] - 1 } };
}

export const rewardOf = what => (what === 'life' ? { lives: 1 } : { powerups: { [what]: 1 } });
// Friends whose game hasn't updated yet can still send a Star Quill, which this one no longer has.
const nowCalled = charm => (charm.what === 'quill' ? { ...charm, what: 'broom' } : charm);
const isKnown = what => what === 'life' || POWERUPS.some(({ id }) => id === what);
export const charmsWaiting = (player, charms) => charms.map(nowCalled).filter(({ id, what }) => isKnown(what) && !player.charms.taken.includes(id));
const livesTaken = ({ charms: { lives } }, { today }) => (lives.day === today ? lives.count : 0);
// Why a life has to wait: 'full' until there is room for it, as it never turns
// into stardust, or 'limit' until tomorrow. null if it can be taken.
export function lifeWaitsFor(player, clock) {
  if (livesTaken(player, clock) >= CHARMS.livesADay) return 'limit';
  return player.lives < LIVES.max ? null : 'full';
}
export const canTake = (player, { what }, clock) => what !== 'life' || !lifeWaitsFor(player, clock);
export function takeCharm(player, { id, what }, clock) {
  if (player.charms.taken.includes(id) || !canTake(player, { what }, clock)) throw new Error('This charm can’t be taken');
  const { player: paid, given } = pay(player, rewardOf(what));
  const lives = what === 'life' ? { day: clock.today, count: livesTaken(player, clock) + 1 } : player.charms.lives;
  return { player: { ...paid, charms: { taken: [...paid.charms.taken, id].slice(-REMEMBERED), lives } }, given };
}
