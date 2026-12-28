// Charms sent between friends: a life, which costs the sender nothing, or a
// powerup out of their own stock. The server passes them on; what has been
// taken is noted in the save as well, so that no charm is ever paid twice.
import { LIVES } from '../config.js';
import { POWERUPS } from './powerups.js';
import { pay } from './wallet.js';

const REMEMBERED = 100; // more than the server lists at once

export const newCharms = () => ({ taken: [] });

// what: 'life' or a powerup's id.
export const canSend = (player, what) => what === 'life' || player.powerups[what] > 0;
export const charmsToSend = player => ['life', ...POWERUPS.map(({ id }) => id)].filter(what => canSend(player, what));
export function sendCharm(player, what) {
  if (!canSend(player, what)) throw new Error(`No ${what} to send`);
  return what === 'life' ? player : { ...player, powerups: { ...player.powerups, [what]: player.powerups[what] - 1 } };
}

export const rewardOf = what => (what === 'life' ? { lives: 1 } : { powerups: { [what]: 1 } });
const isKnown = what => what === 'life' || POWERUPS.some(({ id }) => id === what);
export const charmsWaiting = (player, charms) => charms.filter(({ id, what }) => isKnown(what) && !player.charms.taken.includes(id));
// A life waits until there is room for it, and never turns into stardust.
export const canTake = (player, { what }) => what !== 'life' || player.lives < LIVES.max;
export function takeCharm(player, { id, what }) {
  if (player.charms.taken.includes(id) || !canTake(player, { what })) throw new Error('This charm can’t be taken');
  const { player: paid, given } = pay(player, rewardOf(what));
  return { player: { ...paid, charms: { taken: [...paid.charms.taken, id].slice(-REMEMBERED) } }, given };
}
