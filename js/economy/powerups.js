// The Apothecary's powerups. None of them uses up a move. aim: how one is used
// on the board, if not by tapping a cell: 'line' is swiped along a row or a
// column (a tap is a row), and 'pair' swaps two pieces.
import { opensAt } from '../levels/introductions.js';

export const POWERUPS = [
  { id: 'athame', name: 'Silver Athame', short: 'Athame', price: 60, gift: 2, text: 'Removes any one piece, or breaks one layer of a blocker.', prompt: 'Tap a piece to remove it.' },
  { id: 'broom', name: 'Witch’s Broom', short: 'Broom', price: 90, gift: 2, aim: 'line', text: 'Sweeps a whole row or column clean.', prompt: 'Swipe along a row or down a column to sweep it.' },
  { id: 'cauldron', name: 'Stir the Cauldron', short: 'Cauldron', price: 45, gift: 2, text: 'Shuffles every piece on the board.', prompt: 'Tap the board to stir it.' },
  { id: 'moonCharm', name: 'Moon Charm', short: 'Moon', price: 50, gift: 2, text: 'Makes your next move a Full Moon, when even a match of three leaves a Comet.', prompt: 'Tap the board to call the Full Moon.' },
  { id: 'wands', name: 'Crossed Wands', short: 'Wands', price: 70, gift: 2, aim: 'pair', text: 'Swaps any two neighbours, even if nothing matches. A special piece moves without going off.', prompt: 'Swap any two neighbours.' },
  { id: 'quill', name: 'Star Quill', short: 'Quill', price: 80, gift: 2, aim: 'line', text: 'Turns any plain piece into a Comet.', prompt: 'Swipe a piece the way its Comet should fly.' },
];

export const powerup = id => POWERUPS.find(p => p.id === id);
export const isOpen = (player, thing) => player.unlocked >= opensAt(thing) || player.gifted.includes(thing);
// Once given, a powerup stays open even if its level has moved.
export const openPowerups = player => POWERUPS.filter(p => isOpen(player, p.id));
// Those to show: every one they have met, and the next to come.
export function shownPowerups(player) {
  const next = POWERUPS.find(p => !isOpen(player, p.id));
  return POWERUPS.filter(p => p === next || isOpen(player, p.id));
}
