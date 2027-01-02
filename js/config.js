// Every tunable number in the game. Times are milliseconds, distances are cells.

export const KINDS = ['moon', 'crystal', 'potion', 'mushroom', 'candle', 'eye'];

export const BOARD = {
  minMatch: 3,
  maxDeals: 500, // tries at dealing or shuffling a playable board before giving up
  mostSealed: 0.12, // the share of a board that blockers can shut off and leave empty before new pieces come in past them
};

export const MOON = {
  enabled: true, // one switch for the whole idea
  cycle: 8, // every eighth move is a Full Moon
};

export const SCORE = {
  piece: 10, // times the cascade step it was cleared on
  spareMove: 200, // for each move left at a win, on top of what its special clears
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
  bursts: 6, // a pot with one more match
  catchesGhost: 2.5, // on top of striking a blocker
  freesFamiliar: 2, // for each piece cleared from in front of one
};

export const INPUT = {
  swipe: 0.42, // how far a finger travels before it counts as a swipe
  dragFollow: 0.34, // how far a held piece follows the finger
  doubleTap: 400, // ms between two taps that set a special piece off
};

export const FEEL = {
  swap: 130,
  clear: 180,
  gather: 170, // pieces drawing together into a new special
  appear: 240,
  transform: 320,
  shuffle: 520,
  tide: 1100, // the wave that runs down every lane as the tide turns
  goHome: 420,
  creep: 220,
  drift: 300,
  gulp: 320,
  gates: 480, // for one to rise out of the way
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
  flight: 420, // a raven, and longer for each cell it crosses
  flightPerCell: 45,
  wingBeat: 170, // one flap
  cascadeSpeedup: 0.07, // each cascade step plays this much faster
  cascadeSpeedMax: 1.6,
  queuedSpeed: 1.6, // hurry the settling when the player has already made their next move
  shake: { cometRow: 4, cometCol: 4, broom: 4, bomb: 7, prism: 8, raven: 0, pot: 12, pair: 12 }, // pixels
  shakeMax: 14,
  shakeFade: 260,
  hintIdle: 15000, // without a touch before a move is hinted at, and again after that
  tipRepeat: 1900, // between nudges towards a lesson's move
  cheer: 1500, // how long a finished lesson's cheer stays up
  tryAgain: 1800, // from running out of moves in a lesson to starting it again
  playStart: 850, // from tapping Play to the level opening; matches css/playButton.css
  shelfBeat: 260, // a curio's own moment before its screen opens
  fewMoves: 5, // from here the goal is spelled out again
  goalFlight: 520,
  goalFlightMax: 10, // pieces seen flying to a goal from one step
  hintWiggle: 900,
  fade: 160, // stands in for falls when motion is reduced
  maxFrame: 50, // longest step one frame may take, so a stall never skips an animation
};

// What a special piece does now and then while it waits on the board, in ms.
export const IDLE = {
  first: 2500, // after it appears
  spread: 6000, // and up to this much later, so that several take turns
  every: 18000, // the moonbeams too
  lasts: 1900,
  band: 0.3, // half the width of the light crossing a Prism or a Comet, in pieces
  shine: 0.75,
  wingBeats: 4,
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

// ---- Levels ----

// Target shares of first tries that win.
// Levels get harder up to level 150, then stay as they are for good. Pairs are
// [at level 11, from level 150 on].
export const HARDEST_AT = 150;
export const DIFFICULTY = { // shares of first tries that win
  teaching: 0.95,
  firstMoon: 0.9, // level 10 looks like a boss but stays gentle
  chapterStart: [0.97, 0.95], // a chapter's first level
  chapterEnd: [0.93, 0.85], // its ninth
  moon: [0.9, 0.75], // its Full Moon
};
// Shares of wins that fall short of two stars, and of three. With the lost
// tries, two thirds of all tries at the hardest levels earn three.
export const STAR_MISSES = { two: [0.04, 0.08], three: [0.12, 0.25] };

// Pairs are [early in the campaign, from HARDEST_AT on].
export const GENERATOR = {
  twoGoals: 0.4, // share of ordinary levels with two goals; Full Moons always have two
  flowing: [0.2, 0.6], // share of boards that flow, from a chapter's first level to its ninth; Full Moons always do
  turnsFrom: [25, 25, 60, 100, 100], // the level from which lanes may turn this many corners: none, one, two...
  shareOf: { mirrors: 0.2, tide: 0.2 }, // the levels with each of these, once met
  mirrorsFrom: [91, 91, 93, 104, 111], // the level from which a board may have this many pairs: none, one, two...
  smallBoard: 42, // cells: below this, four kinds are lively enough
  sixKindsFrom: 45,
  sixKinds: 0.2,
  plainLevels: 0.2, // levels with no blockers, for breathing room
  twoBlockersFrom: 50,
  twoBlockers: 0.4,
  blockers: { tombstone: [4, 9], thorns: [4, 10], shell: [3, 8], nightshade: [2, 4], lantern: [3, 7], ghost: [2, 4], gate: [6, 12], pot: [1, 2] },
  twoPots: 0.5, // share of boards with room for two pots that have both
  gateDepth: [2, 3], // cells shut at the end of each gated lane
  gateLanes: 6, // cells: a lane shorter than this keeps its end open
  ghosts: [4, 6], // when catching them is the goal
  seals: [10, 22],
  doubleSeals: 0.4, // share of seals with two layers, late on
  sealsAlong: [0.2, 1], // how far along a lane
  familiars: [1, 4],
  familiarWalk: 9, // cells from home at the most, however long the lane
  collectAlone: [24, 40],
  collectEach: [14, 24],
};

export const CALIBRATION = {
  games: 120, // played on the device for each board tried
  bakedGames: 300,
  // From this level the bot sets move limits with a full winning streak's gift,
  // as players nearly always have one: without it they won 99 tries in 100.
  // Earlier levels keep the limits that people have already played them with.
  giftsFrom: 161,
  giftWorth: 0.2, // the most that starting without the gift may take off a level's win rate
  shortest: 12, // move limits
  longest: 30,
  closeEnough: 0.03, // to the target win rate; otherwise roll again
  maxRolls: 10,
  starGames: 0.5, // share of the games, played again for the star scores
};

// Later levels last longer: more goals, more to do for each, and the moves for
// it, and they pay more to match. They grow one step at level 500 and another
// every 100 levels, up to 1,500.
// People use about two thirds of their moves, at 3.7 seconds each: some 50
// seconds a level before this begins, and a minute and a half at the end of it.
export const LONGER = {
  from: 500,
  every: 100,
  until: 1500,
  firstStep: 0.2, // of the whole way. The rest is shared out evenly
  // What the last step reaches:
  shortest: 24, // move limits, in place of CALIBRATION's
  longest: 45,
  toDo: 2, // times as many pieces to collect and seals to break
  extraGoal: 0.75, // share of levels with one goal more
  mostGoals: 3,
  doubleSeals: 0.7,
  pay: 2, // times as much stardust for winning it, its new stars and its Full Moon
};

// ---- Lives, stardust and rewards ----

const MINUTE = 60 * 1000;
export const LIVES = {
  max: 5,
  regen: 5 * MINUTE,
  freeUntil: 10, // the teaching levels never cost a life
};

// Both begin once the teaching levels are done.
export const STREAK = {
  from: 11, // the first level whose win counts
  // What the next level starts with after one win in a row, two, and three or more: one or the other.
  moon: [2, 4, 6], // moves sooner that the Full Moon comes
  pieces: [['comet'], ['comet', 'bomb'], ['comet', 'bomb', 'prism']],
};
// The Astral Reward: filled by new stars, and opened by the win that fills it.
export const REWARD = {
  stars: 15,
  gift: { stardust: 40, powerups: 1, lives: 0 },
  grand: { stardust: 100, powerups: 2, lives: 1 },
  grandEvery: 3,
};

// The Star Race, and playing with others.
export const RACE = {
  introduceAt: 16, // the level at which the game suggests it; it is open from the start
  gift: { stardust: 100, powerups: { broom: 1 } }, // for joining, once
  name: 16, // letters in a name
  circleName: 24,
  timeout: 8000, // ms to wait for the server
  lookEvery: 3 * MINUTE, // between looks at the circles, from the home screen and the Star Map
  sendAfter: 2500, // ms after a change to send it, so a win goes in one
  seats: 6, // round a group's fire; everyone else is in the list below it
  challengers: 3, // shown by name; the rest are a number
  inviteAfter: 900, // ms on the home screen before the invitation
};

// Charms sent between friends.
export const CHARMS = {
  livesADay: 5, // the most lives taken from friends in a day; powerups come out of the sender's own, so they have no limit
};

// The Weekly Moon: one board a week, the same for everybody, played for score.
export const WEEKLY = {
  moves: 25,
  kinds: 5,
  openings: [['bomb', 'bomb', 'comet'], ['prism', 'comet'], ['raven', 'raven', 'bomb'], ['comet', 'comet', 'bomb'], ['prism', 'raven']], // what the board starts with: one of these
};

// The Shared Cauldron: what a circle gathers together in a week. The bot gathers
// about 210 pieces a level: 10,000 a week played casually, 30,000 typically.
export const BREW = {
  share: 500, // pieces a player must gather themselves for a share of the prizes
  most: 500000, // the most one player's week can hold; the server takes no more
  marks: [
    { at: 4000, prize: { stardust: 50 } },
    { at: 12000, prize: { stardust: 100, powerups: { athame: 1 } } },
    { at: 30000, prize: { stardust: 150, powerups: { broom: 1 }, lives: 1 } },
    { at: 75000, prize: { stardust: 300, powerups: { broom: 1, cauldron: 1 }, lives: 2 } },
  ],
};

// The Moon Forge: levels made to order. Lists go from the gentlest to the hardest.
export const FORGE = {
  from: 18, // the level that opens it
  challengesFrom: 11, // and from which a friend's link can be played
  wins: [0.9, 0.7, 0.5, 0.3], // share of tries that should win
  strength: [0.1, 0.4, 0.75, 1], // how much of everything the board holds, from its least to its most
  twoGoalsFrom: 2, // the difficulty from which there is always a second goal
  turns: [0, 1, 2, 4], // the most corners a flowing board's lanes may turn
  mirrors: [1, 1, 2, 4], // the most pairs of mirrors
  tries: 12, // at a board with room for everything asked for
  blockers: [1, 1, 2, 3], // the most kinds of blocker, when left to chance
  games: 60, // the bot plays to set the moves
  moves: [8, 36], // the fewest and most it may allow
  closeEnough: 0.08, // to the share asked for; otherwise other amounts are tried
  maxRolls: 4,
  leastWins: 0.05, // below this it can't fairly be played
  settle: 350, // ms after the last change before the bot starts
  kept: 24, // levels on the shelf
  scores: 200, // levels whose best score is remembered
};

// Looking for a newer release while the game is open (services/updates.js).
export const UPDATES = {
  every: 30 * MINUTE,
  atLeast: MINUTE, // between looks, however often the game is left and come back to
  settle: 2 * MINUTE, // a release goes up file by file: how long until it is all there
};

export const PROTECT_FROM = 11; // the level from which the browser is asked never to clear progress by itself

// Anonymous play data (js/services/playData.js). The last three keep within what the server takes.
export const PLAY_DATA = {
  tellFrom: 3, // the level from which the notice is shown, once the game has been met
  sendAfter: 8000, // ms after the latest change
  most: 200, // tries at levels kept while there is no connection
  batch: 50, counts: 200, errors: 20, // sent at a time
};

export const START_GIFT = { stardust: 60 };

export const PRICES = {
  lives: 75, // a full refill
  moreMoves: 50, // each time costs this much again on top, within one try
};
export const MORE_MOVES = 5;
// Special pieces to start a level with (js/economy/openings.js).
export const OPENING_PRICES = { comet: 40, bomb: 60, prism: 120 };
// By rarity (js/economy/familiars.js).
export const FAMILIAR_PRICES = { friend: 600, rare: 1500, legend: 4000 };
// By theme (js/view/pieces/themes/). One that isn't here is free.
export const THEME_PRICES = { friends: 2500, gilded: 5000, bakery: 7500 };

export const PAY = {
  firstWin: 5, // for a level never won before
  star: 3, // for each star never earned before
  fullMoon: 40, // for a chapter's Full Moon, the first time
  firstWinOfDay: 25,
  forge: [3, 5, 8, 12], // for the first win of a level from the Moon Forge, by its difficulty
  spareLife: 20, // stardust for each life a full player has no room for
  spareStock: 20, // stardust for a powerup the player hasn't met yet
};
