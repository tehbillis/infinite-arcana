// Every tunable number in the game. Times are milliseconds, distances are cells.

export const KINDS = ['moon', 'crystal', 'potion', 'mushroom', 'candle', 'eye'];

export const BOARD = {
  minMatch: 3,
  maxDeals: 500, // tries at dealing or shuffling a playable board before giving up
};

export const MOON = {
  enabled: true, // one switch for the whole idea
  cycle: 8, // every eighth move is a Full Moon
};

export const SCORE = {
  piece: 10, // times the cascade step it was cleared on
  spareMove: 100, // for each move left that the finale has no room to turn into a special
};

export const FINALE = {
  maxSpecials: 12, // leftover moves that become specials
  words: 'Blessed be!',
  maxRounds: 8, // specials made by the finale itself go off too, up to here
};

export const NIGHTSHADE = {
  maxShare: 0.35, // of the board: it stops creeping here, so there is always room to fight back
};

export const SPECIAL_REACH = {
  bomb: 1, // cells out from the centre: 1 is 3 x 3
  bombPair: 2,
  cometBomb: 1, // rows and columns either side of the centre one
};

// What the idle hint thinks a move is worth, on top of the pieces it matches.
export const HINT_VALUE = {
  prismPair: 40,
  specialPair: 20,
  prism: 12,
  crossed: 5,
  blastCell: 0.45, // for each cell a special would clear
  collects: 1, // for each piece a goal still wants
  breaksSeal: 2,
  strikesBlocker: 1.5,
  freesFamiliar: 2, // for each piece cleared from under one
};

export const INPUT = {
  swipe: 0.42, // how far a finger travels before it counts as a swipe
  dragFollow: 0.34, // how far a held piece follows the finger
};

export const FEEL = {
  swap: 130,
  clear: 180,
  gather: 170, // pieces drawing together into a new special
  appear: 240,
  transform: 320,
  shuffle: 520,
  goHome: 420,
  creep: 220,
  beforeFinale: 500,
  finaleSpeed: 1.6,
  skipSpeed: 40,
  gravity: 62, // cells per second squared
  squash: 150,
  squashAmount: 0.13,
  fuse: 85, // the held breath before a special goes off
  blastStagger: 32, // between specials set off together
  blastStaggerMax: 420,
  blastSpread: 24, // per cell, as a blast travels outwards
  cascadeSpeedup: 0.07, // each cascade step plays this much faster
  cascadeSpeedMax: 1.6,
  queuedSpeed: 1.6, // hurry the settling when the player has already made their next move
  shake: { cometRow: 4, cometCol: 4, broom: 4, bomb: 7, prism: 8, pair: 12 }, // pixels
  shakeMax: 14,
  shakeFade: 260,
  hintIdle: 5000,
  tipRepeat: 1900, // between nudges towards a lesson's move
  goalCard: 3200,
  fewMoves: 5, // from here the goal is spelled out again
  goalFlight: 520,
  goalFlightMax: 10, // pieces seen flying to a goal from one step
  hintWiggle: 900,
  fade: 160, // stands in for falls when motion is reduced
  maxFrame: 50, // longest step one frame may take, so a stall never skips an animation
};

export const PARTICLES = {
  max: 420,
  perPiece: 6,
  perStep: 2, // more for each cascade step
  perPieceMax: 14,
  life: 620,
};

// By cascade step.
export const PRAISE = ['', '', '', 'Lovely!', 'Bewitching!', 'Spellbinding!', 'Moonstruck!', 'The coven gasps!'];

// ---- Lives, stardust and rewards ----

const MINUTE = 60 * 1000;
export const LIVES = {
  max: 10,
  regen: 5 * MINUTE,
  freeUntil: 10, // the teaching levels never cost a life
};

export const START_GIFT = { stardust: 60 };

export const PRICES = {
  lives: 120, // a full refill
  moreMoves: 30, // each time costs this much again on top, within one try
};
export const MORE_MOVES = 5;

export const PAY = {
  firstWin: 10, // for a level never won before
  star: 5, // for each star never earned before
  fullMoon: 40, // for a chapter's Full Moon, the first time
  firstWinOfDay: 25,
  spareLife: 10, // stardust for each life a full player has no room for
  spareStock: 20, // stardust for a powerup the player hasn't met yet
};
