// The Apothecary's powerups. None of them uses up a move.
import { opensAt } from '../levels/introductions.js';

export const POWERUPS = [
  { id: 'athame', name: 'Silver Athame', short: 'Athame', price: 60, gift: 2, text: 'Removes any one piece, or breaks one layer of a blocker.', prompt: 'Tap a piece to remove it.' },
  { id: 'broom', name: 'Witch’s Broom', short: 'Broom', price: 90, gift: 2, text: 'Sweeps a whole row clean.', prompt: 'Tap a row to sweep it.' },
  { id: 'cauldron', name: 'Stir the Cauldron', short: 'Cauldron', price: 45, gift: 2, text: 'Shuffles every piece on the board.', prompt: 'Tap the board to stir it.' },
];

export const powerup = id => POWERUPS.find(p => p.id === id);
export const isOpen = (player, thing) => player.unlocked >= opensAt(thing) || player.gifted.includes(thing);
// Once given, a powerup stays open even if its level has moved.
export const openPowerups = player => POWERUPS.filter(p => isOpen(player, p.id));
