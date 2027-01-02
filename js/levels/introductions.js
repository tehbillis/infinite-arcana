// When each new thing first appears, and what is said about it on that level.
// Nothing is offered or asked for before the player has met it. The teaching
// levels say their own words (handmade.js). Most have a lesson first (lessons.js).
// onBoard: false for what doesn't change how a level's board is made.
export const INTRODUCTIONS = [
  { id: 'moonDial', from: 3 },
  { id: 'bomb', from: 4 },
  { id: 'doubleTap', from: 4, onBoard: false },
  { id: 'seals', from: 5 },
  { id: 'prism', from: 6 },
  { id: 'pairings', from: 7 },
  { id: 'familiars', from: 8 },
  { id: 'athame', from: 9 },
  { id: 'tombstone', from: 11, tip: 'Match beside a tombstone and it crumbles.' },
  { id: 'streak', from: 12, onBoard: false },
  { id: 'raven', from: 14, tip: 'Match four in a square and a Raven appears. Swap it, and it flies off to help.' },
  { id: 'broom', from: 16, tip: 'A new gift: the Witch’s Broom. Tap it, then a row, to sweep that row clean, or swipe down for a column.' },
  { id: 'opening', from: 19, onBoard: false },
  { id: 'thorns', from: 22, tip: 'Thorns hold a piece still. Match it where it is to free the cell.' },
  { id: 'flow', from: 25, tip: 'Pieces don’t always fall. Here they flow the way the moonbeams sweep.' },
  { id: 'shell', from: 28, tip: 'A crystal shell takes two matches beside it to crack. Then the piece inside is yours.' },
  { id: 'cauldron', from: 34, tip: 'A new gift: the Cauldron. Give it a stir to shuffle every piece on the board.' },
  { id: 'moonCharm', from: 37, onBoard: false },
  { id: 'nightshade', from: 41, tip: 'Nightshade creeps after every move, unless you match beside it and cut it back.' },
  { id: 'wands', from: 47, onBoard: false },
  { id: 'lantern', from: 51, tip: 'A lantern opens only for its own kind. Match the pieces shown in its glass right beside it.' },
  { id: 'ghost', from: 61, tip: 'Ghosts drift one cell after every move. Match right beside one to catch it.' },
  { id: 'gate', from: 71, tip: 'Moon gates can’t be broken. They all open together at the Full Moon.' },
  { id: 'mirrors', from: 91, tip: 'What runs into one mirror comes out of its twin.' },
  { id: 'pot', from: 111, tip: 'Match beside the pot to feed it. Fill it and it bursts right across the board.' },
  { id: 'tide', from: 131, tip: 'At each Full Moon the tide turns, and pieces flow the other way.' },
];

export function opensAt(thing) {
  const found = INTRODUCTIONS.find(({ id }) => id === thing);
  if (!found) throw new Error(`Not in the introductions: ${thing}`);
  return found.from;
}

export const newAt = n => INTRODUCTIONS.find(({ from, onBoard = true }) => onBoard && from === n) || null;
