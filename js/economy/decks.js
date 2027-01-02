// The tarot decks to collect. Every chapter's Full Moon, the first time it is
// beaten, paints one card. The first deck's are read from the levels won
// (deck.js). Once it is complete, cards go to a deck the player chooses, and
// one that comes before they have chosen waits for them.
import { CHAPTER_LENGTH, chapterOf, isFullMoonLevel } from '../levels/chapters.js';
import { DECK, countPainted } from './deck.js';

export const FIRST_DECK = 'witch';
// sample: the card it is shown by, beside The Sun and The Moon. stock: the
// colour of its paper, for a card that is another shape than its pictures.
// Each deck but the first is a folder of pictures in decks/ (view/deckArt.js).
export const DECKS = [
  { id: FIRST_DECK, name: 'The Witch’s Deck', sample: 17 },
  { id: 'carnival', name: 'Midnight Carnival', sample: 10, stock: '#1a0918' },
  { id: 'nile', name: 'Book of the Nile', sample: 8, stock: '#e9d29a' },
  { id: 'cryptids', name: 'The Cryptid Deck', sample: 15, stock: '#1d3324' },
  { id: 'stars', name: 'Written in the Stars', sample: 8, stock: '#0b1238' },
  { id: 'herbs', name: 'The Herbarium', sample: 13, stock: '#f3e6c4' },
];
export const deckNamed = id => DECKS.find(deck => deck.id === id) || DECKS[0]; // one that is no longer there gives way to the first

// painted: { [id]: how many }, in the order of the Major Arcana. waiting: cards
// won with no deck to go in. shown: the deck whose cards the game is using.
export const newDecks = () => ({ painted: {}, working: null, waiting: 0, shown: FIRST_DECK });

export const paintedIn = (player, id) => (id === FIRST_DECK ? countPainted(player) : player.decks.painted[id] || 0);
export const isComplete = (player, id) => paintedIn(player, id) === DECK.length;
export const incompleteDecks = player => DECKS.filter(({ id }) => !isComplete(player, id));
// The deck the next card goes to, if there is one.
export function workingDeck(player) {
  const id = isComplete(player, FIRST_DECK) ? player.decks.working : FIRST_DECK;
  return id && DECKS.some(deck => deck.id === id) && !isComplete(player, id) ? id : null;
}
export const mustChooseDeck = player => player.decks.waiting > 0 && !workingDeck(player) && incompleteDecks(player).length > 0;
// The level whose Full Moon paints the next card.
export const nextCardLevel = ({ unlocked }) => Math.ceil(unlocked / CHAPTER_LENGTH) * CHAPTER_LENGTH;

function paint(player, id, count) {
  const painted = Math.min(DECK.length, paintedIn(player, id) + count);
  return { player: { ...player, decks: { ...player.decks, working: painted === DECK.length ? null : id, painted: { ...player.decks.painted, [id]: painted } } }, card: { deck: id, i: painted - 1 } };
}

// The card that beating level n for the first time brings: { deck, i }, or null
// if it has to wait for a deck, or there is none.
export function winCard(player, n) {
  if (!isFullMoonLevel(n)) return { player, card: null };
  if (chapterOf(n) < DECK.length) return { player, card: { deck: FIRST_DECK, i: chapterOf(n) } };
  const working = workingDeck(player);
  return working ? paint(player, working, 1) : { player: { ...player, decks: { ...player.decks, waiting: player.decks.waiting + 1 } }, card: null };
}

// Start on a deck. The cards that have been waiting go into it.
export function chooseDeck(player, id) {
  if (!mustChooseDeck(player) || !incompleteDecks(player).some(deck => deck.id === id)) throw new Error(`The deck ${id} can't be chosen now`);
  const count = Math.min(player.decks.waiting, DECK.length - paintedIn(player, id));
  return paint({ ...player, decks: { ...player.decks, waiting: player.decks.waiting - count } }, id, count);
}

// The first deck is every new player's, so it needs no finishing.
export const canUseDeck = (player, id) => id === FIRST_DECK || isComplete(player, id);
export function useDeck(player, id) {
  if (!canUseDeck(player, id)) throw new Error(`The deck ${id} is not complete`);
  return { ...player, decks: { ...player.decks, shown: id } };
}
