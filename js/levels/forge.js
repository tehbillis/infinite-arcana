// The Moon Forge: levels made to order. A code of eight letters says all there
// is to know about one, so the same code is the same level for everybody: three
// for what was asked for, three for the board and two for the goal. So a new
// board can be rolled under the same goal, or a new goal on the same board.
import { FORGE, GENERATOR, KINDS, MOON } from '../config.js';
import { createRng, hash } from '../core/rng.js';
import { fitLimit, fitStars } from './calibrate.js';
import { PLAIN, emptyBoard, finished, grown, placeBlocker, placeFamiliars, placeSeals, turnsOf, within } from './generator.js';
import { INTRODUCTIONS } from './introductions.js';
import { FLOWING, SHAPES, mirrored } from './shapes.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0, O, 1 or I to mix up
export const CODE_LENGTH = 8;
export const DIFFICULTIES = ['Gentle', 'Mystic', 'Wicked', 'Nightmare'];
export const GOALS = ['collect', 'seals', 'familiars'];
export const BLOCKERS = ['tombstone', 'thorns', 'shell', 'nightshade'];
export const COLOURS = [4, 5, 6];
const BOARD_SEEDS = 32 ** 3, GOAL_SEEDS = 32 ** 2;

// ---- Codes ----
// wish: { difficulty, flowing, goal, colours, blockers, board, aim }, where board
// and aim are the seeds of the board and of the goal.

const write = (number, length) => Array.from({ length }, (_, i) => LETTERS[(number >> 5 * (length - 1 - i)) & 31]).join('');
const read = text => [...text].reduce((number, letter) => number * 32 + LETTERS.indexOf(letter), 0);
const checkOf = (asked, rest) => hash(`forge ${asked} ${rest}`) & 15; // catches most slips in typing

export function toCode({ difficulty, flowing, goal, colours, blockers, board, aim }) {
  const held = BLOCKERS.reduce((bits, type, i) => bits | (blockers.includes(type) ? 1 << i : 0), 0);
  const asked = difficulty | (flowing ? 4 : 0) | GOALS.indexOf(goal) << 3 | COLOURS.indexOf(colours) << 5 | held << 7;
  const rest = write(board, 3) + write(aim, 2);
  return write(asked << 4 | checkOf(asked, rest), 3) + rest;
}

// Letters as they were typed or pasted, made into what a code can hold.
export const tidyCode = text => [...String(text).toUpperCase()].filter(letter => LETTERS.includes(letter)).join('').slice(0, CODE_LENGTH);

// What a code asks for, or null if it isn't one.
export function fromCode(code) {
  if (typeof code !== 'string' || code.length !== CODE_LENGTH || tidyCode(code) !== code) return null;
  const packed = read(code.slice(0, 3)), asked = packed >> 4, rest = code.slice(3), goal = GOALS[asked >> 3 & 3], colours = COLOURS[asked >> 5 & 3];
  if (!goal || !colours || (packed & 15) !== checkOf(asked, rest)) return null;
  return {
    difficulty: asked & 3, flowing: !!(asked & 4), goal, colours, blockers: BLOCKERS.filter((_, i) => asked >> 7 & 1 << i),
    board: read(rest.slice(0, 3)), aim: read(rest.slice(3)),
  };
}

// A name to know it by, the same for everybody.
const FIRST = ['Silver', 'Hollow', 'Velvet', 'Crooked', 'Whispering', 'Amber', 'Thorny', 'Moonlit', 'Forgotten', 'Gilded', 'Midnight', 'Restless', 'Hidden', 'Crimson', 'Sleeping', 'Starry'];
const SECOND = ['Lantern', 'Hollow', 'Garden', 'Mirror', 'Cauldron', 'Tower', 'Orchard', 'Raven', 'Attic', 'Grove', 'Candle', 'Well', 'Crown', 'Parlour', 'Staircase', 'Feather'];
export function nameOf(code) {
  const seed = hash(`forge name ${code}`), first = FIRST[seed & 15], second = SECOND[seed >> 4 & 15];
  return `The ${first} ${first === second ? 'Glade' : second}`;
}

// ---- Choosing ----

export const newBoard = random => Math.floor(random() * BOARD_SEEDS);
export const newAim = random => Math.floor(random() * GOAL_SEEDS);

// Fills in what was left to chance (null) with things this player has met.
// has(id): whether they have met it, as introductions.js names it.
export function decide(choices, has, random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const { difficulty, flowing, goal, colours, blockers } = choices, known = BLOCKERS.filter(has).map(type => [random(), type]).sort().map(([, type]) => type);
  const some = known.filter(() => random() < FORGE.strength[difficulty]).slice(0, FORGE.blockers[difficulty]);
  return {
    ...choices, difficulty,
    flowing: flowing ?? (has('flow') && random() < 0.5),
    goal: goal ?? pick(GOALS),
    colours: colours ?? (difficulty > 1 ? pick([5, 5, 6]) : 5),
    blockers: blockers ?? BLOCKERS.filter(type => some.includes(type)),
  };
}

// ---- The level ----

function shapeFor(rng, { flowing, difficulty }) {
  if (!flowing) return rng.pick(SHAPES);
  const shape = rng.pick(FLOWING.filter(one => turnsOf.get(one) <= FORGE.turns[difficulty]));
  return rng.next() < 0.5 ? mirrored(shape) : shape;
}

// tuning: { roll, limit, stars } from tuneForged. Without a limit it is only
// good for looking at.
export function forgedLevel(code, { roll = 0, limit = Infinity, stars = [0, 0] } = {}) {
  const wish = fromCode(code), { difficulty, goal, colours, blockers } = wish, strength = FORGE.strength[difficulty];
  const boardRng = createRng(hash(`forge board ${wish.board}`)), rng = createRng(hash(`forge goal ${wish.aim} ${roll}`));
  const shape = shapeFor(boardRng, wish), board = emptyBoard(shape), cells = board.marks.filter(mark => mark === PLAIN).length;
  const kinds = rng.shuffle(KINDS).slice(0, cells < GENERATOR.smallBoard ? 4 : colours);
  // Familiars first, as they need a lane's start; the blockers are the board's own.
  if (goal === 'familiars') placeFamiliars(rng, board, grown(GENERATOR.familiars, strength));
  for (const type of blockers) placeBlocker(boardRng, board, type, Math.ceil(grown(GENERATOR.blockers[type], strength) / Math.max(1, blockers.length - 1)));
  if (goal === 'seals') placeSeals(rng, board, grown(GENERATOR.seals, strength), strength * GENERATOR.doubleSeals);

  const plan = difficulty >= FORGE.twoGoalsFrom ? [goal, 'collect'] : [goal], count = plan.length > 1 ? GENERATOR.collectEach : GENERATOR.collectAlone;
  let nextKind = 0;
  const goals = plan.map(type => (type === 'collect' ? { type, kind: kinds[nextKind++], count: within(rng, count) } : { type }));
  return {
    n: hash(code), code, difficulty, layout: finished(board, shape), kinds, goals, tips: [],
    moveLimit: limit, starScores: stars, moonDial: MOON.enabled, moonStart: 0, squares: true,
  };
}

// Has the bot play it: { roll, limit, stars, wins }, where wins is the share of
// its tries that won. Slow, so it is done in the background.
export function tuneForged(code) {
  const { difficulty } = fromCode(code), target = FORGE.wins[difficulty];
  let best = null;
  for (let roll = 0; roll < FORGE.maxRolls; roll++) {
    const fit = fitLimit(forgedLevel(code, { roll, limit: FORGE.moves[1] }), target, FORGE.games, FORGE.moves);
    if (!best || fit.miss < best.miss) best = { roll, ...fit };
    if (best.miss <= FORGE.closeEnough) break;
  }
  const { roll, limit, wins } = best;
  return { roll, limit, wins, stars: fitStars(forgedLevel(code, { roll, limit }), FORGE.games) };
}
export const isFair = ({ wins }) => wins >= FORGE.leastWins;

// What to say about the first thing on it that the player hasn't met.
export function adviceFor(code, has) {
  const { flowing, blockers } = fromCode(code), held = ['raven', ...blockers, ...(flowing ? ['flow'] : [])];
  return INTRODUCTIONS.find(({ id, tip }) => tip && held.includes(id) && !has(id))?.tip || '';
}
