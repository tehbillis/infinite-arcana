// Which tarot deck the game is using, and where a deck's pictures are. The
// first deck has none: card.js paints it, with the board's own pieces.
import { DECK } from '../economy/deck.js';
import { FIRST_DECK, deckNamed } from '../economy/decks.js';
import { TASK_IDS } from '../economy/tasks.js';

// The cards by number, their back, and the cards for the Moon Tasks, which are not collected.
export const PICTURES = [...DECK.keys(), 'back', ...TASK_IDS.map(id => `task-${id}`), 'task-bonus'];
export const pictureOf = (id, what) => `decks/${id}/${what}.webp`;
export const hasPictures = id => id !== FIRST_DECK;

let used = FIRST_DECK;
export const usedDeck = () => used;

const fetchAhead = (id, what) => { new Image().src = pictureOf(id, what); };
export function useDeckArt(id) {
  used = deckNamed(id).id;
  if (hasPictures(used)) fetchAhead(used, 'back'); // every level opens with it
}

// Ask for all of a deck's pictures, so that they are kept for playing offline (sw.js).
export async function keepDeck(id) {
  if (!hasPictures(id) || !navigator.serviceWorker?.controller) return;
  for (const what of PICTURES) await fetch(pictureOf(id, what)).catch(() => {});
}
