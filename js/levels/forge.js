// The Moon Forge: levels made to order. A code of eight letters says all there
// is to know about one, so the same code is the same level for everybody: three
// for what was asked for, three for the board and two for the goal. So a new
// board can be rolled under the same goal, or a new goal on the same board.
// What came to the Forge later takes a ninth letter, after the first three. A
// code without any of it stays as short as it always was.
import { FORGE, GENERATOR, KINDS, MOON } from '../config.js';
import { createRng, hash } from '../core/rng.js';
import { fitLimit, fitStars } from './calibrate.js';
import { PLAIN, TURNABLE, emptyBoard, finished, grown, holds, pairsOf, placeBlocker, placeFamiliars, placeSeals, turnsOf, within } from './generator.js';
import { INTRODUCTIONS } from './introductions.js';
import { FLOWING, LOOKING_GLASS, SHAPES, mirrored } from './shapes.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0, O, 1 or I to mix up
export const CODE_LENGTHS = [8, 9];
export const DIFFICULTIES = ['Gentle', 'Mystic', 'Wicked', 'Nightmare'];
export const WAYS = ['falling', 'flowing', 'mirrors', 'tide']; // how pieces travel
export const GOALS = ['collect', 'seals', 'familiars', 'ghosts'];
export const BLOCKERS = ['tombstone', 'thorns', 'shell', 'nightshade', 'lantern', 'ghost', 'gate', 'pot'];
export const COLOURS = [4, 5, 6];
const BOARD_SEEDS = 32 ** 3, GOAL_SEEDS = 32 ** 2;

// ---- Codes ----
// wish: { difficulty, way, goal, colours, blockers, board, aim }, where board
// and aim are the seeds of the board and of the goal.

const write = (number, length) => Array.from({ length }, (_, i) => LETTERS[(number >> 5 * (length - 1 - i)) & 31]).join('');
const read = text => [...text].reduce((number, letter) => number * 32 + LETTERS.indexOf(letter), 0);

// Catches most slips in typing. The first eight letters of a long code never
// pass for a short one, or it would be taken before the ninth was typed.
function checkOf(asked, rest) {
  const sum = hash(`forge ${asked} ${rest}`) & 15;
  return rest.length > 5 && sum === checkOf(asked, rest.slice(0, 5)) ? (sum + 1) & 15 : sum;
}

// A familiar at the start of its lane would be home as soon as the tide turned.
export const goTogether = (way, goal) => way !== 'tide' || goal !== 'familiars';

export function toCode({ difficulty, way, goal, colours, blockers, board, aim }) {
  const held = BLOCKERS.reduce((bits, type, i) => bits | (blockers.includes(type) ? 1 << i : 0), 0), road = WAYS.indexOf(way);
  const asked = difficulty | (road & 1) << 2 | GOALS.indexOf(goal) << 3 | COLOURS.indexOf(colours) << 5 | (held & 15) << 7;
  const later = road >> 1 | held >> 4 << 1, isLong = later > 0 || goal === 'ghosts';
  const rest = (isLong ? write(later, 1) : '') + write(board, 3) + write(aim, 2);
  return write(asked << 4 | checkOf(asked, rest), 3) + rest;
}

// Letters as they were typed or pasted, made into what a code can hold.
export const tidyCode = text => [...String(text).toUpperCase()].filter(letter => LETTERS.includes(letter)).join('').slice(0, CODE_LENGTHS.at(-1));

// What a code asks for, or null if it isn't one.
export function fromCode(code) {
  if (typeof code !== 'string' || !CODE_LENGTHS.includes(code.length) || tidyCode(code) !== code) return null;
  const packed = read(code.slice(0, 3)), asked = packed >> 4, rest = code.slice(3), isLong = rest.length > 5, later = isLong ? read(rest[0]) : 0;
  const goal = GOALS[asked >> 3 & 3], colours = COLOURS[asked >> 5 & 3], way = WAYS[asked >> 2 & 1 | (later & 1) << 1], held = asked >> 7 & 15 | later >> 1 << 4;
  if (!colours || !goTogether(way, goal) || isLong !== (later > 0 || goal === 'ghosts') || (packed & 15) !== checkOf(asked, rest)) return null;
  return { difficulty: asked & 3, way, goal, colours, blockers: BLOCKERS.filter((_, i) => held & 1 << i), board: read(rest.slice(-5, -2)), aim: read(rest.slice(-2)) };
}

// A name to know it by, the same for everybody.
const FIRST = ['Silver', 'Hollow', 'Velvet', 'Crooked', 'Whispering', 'Amber', 'Thorny', 'Moonlit', 'Forgotten', 'Gilded', 'Midnight', 'Restless', 'Hidden', 'Crimson', 'Sleeping', 'Starry'];
const SECOND = ['Lantern', 'Hollow', 'Garden', 'Mirror', 'Cauldron', 'Tower', 'Orchard', 'Raven', 'Attic', 'Grove', 'Candle', 'Well', 'Crown', 'Parlour', 'Staircase', 'Feather'];
export function nameOf(code) {
  const seed = hash(`forge name ${code}`), first = FIRST[seed & 15], second = SECOND[seed >> 4 & 15];
  return `The ${first} ${first === second ? 'Glade' : second}`;
}

// ---- Choosing ----

export const NEEDS = { flowing: 'flow', mirrors: 'mirrors', tide: 'tide', ghosts: 'ghost' }; // what must have been met first

export const newBoard = random => Math.floor(random() * BOARD_SEEDS);
export const newAim = random => Math.floor(random() * GOAL_SEEDS);

// Fills in what was left to chance (null) with things this player has met.
// has(id): whether they have met it, as introductions.js names it.
export function decide(choices, has, random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const { difficulty, colours, blockers } = choices, known = BLOCKERS.filter(has).map(type => [random(), type]).sort().map(([, type]) => type);
  const some = known.filter(() => random() < FORGE.strength[difficulty]).slice(0, FORGE.blockers[difficulty]);
  const ways = WAYS.slice(1).filter(way => has(NEEDS[way]) && goTogether(way, choices.goal));
  const way = choices.way ?? (ways.length && random() < 0.5 ? pick(ways) : 'falling');
  return {
    ...choices, way,
    goal: choices.goal ?? pick(GOALS.filter(goal => goTogether(way, goal) && (goal !== 'ghosts' || has('ghost')))),
    colours: colours ?? (difficulty > 1 ? pick([5, 5, 6]) : 5),
    blockers: blockers ?? BLOCKERS.filter(type => some.includes(type)),
  };
}

// ---- The level ----

function shapeFor(rng, { way, difficulty }) {
  if (way === 'falling') return rng.pick(SHAPES);
  const few = shape => turnsOf.get(shape) <= FORGE.turns[difficulty], [falling, flowing] = TURNABLE;
  const shapes = { flowing: FLOWING.filter(few), mirrors: LOOKING_GLASS.filter(shape => pairsOf.get(shape) <= FORGE.mirrors[difficulty]), tide: [...falling, ...flowing.filter(few)] };
  const shape = rng.pick(shapes[way]);
  return rng.next() < 0.5 ? mirrored(shape) : shape;
}

// Pots and gates need the most room, so they are laid first.
const byRoom = types => [...types.filter(type => ['pot', 'gate'].includes(type)), ...types.filter(type => !['pot', 'gate'].includes(type))];

// The board with everything on it, and the rng its goals carry on from.
function layOut({ difficulty, way, goal, colours, blockers, board: seed, aim }, roll, attempt) {
  const strength = FORGE.strength[difficulty], again = attempt ? ` ${attempt}` : '';
  const boardRng = createRng(hash(`forge board ${seed}${again}`)), rng = createRng(hash(`forge goal ${aim} ${roll}`));
  const shape = shapeFor(boardRng, { way, difficulty }), board = { ...emptyBoard(shape), tide: way === 'tide' }, cells = board.marks.filter(mark => mark === PLAIN).length;
  const kinds = rng.shuffle(KINDS).slice(0, cells < GENERATOR.smallBoard ? 4 : colours);
  // Familiars first, as they need a lane's start; the blockers are the board's own.
  if (goal === 'familiars') placeFamiliars(rng, board, grown(GENERATOR.familiars, strength));
  const hunt = goal === 'ghosts', types = byRoom(blockers).filter(type => !hunt || type !== 'ghost');
  for (const type of types) placeBlocker(boardRng, board, type, Math.ceil(grown(GENERATOR.blockers[type], strength) / Math.max(1, blockers.length - 1)));
  if (hunt) placeBlocker(rng, board, 'ghost', grown(GENERATOR.ghosts, strength));
  if (goal === 'seals') placeSeals(rng, board, grown(GENERATOR.seals, strength), strength * GENERATOR.doubleSeals);
  const isWhole = [...types, ...(hunt ? ['ghost'] : [])].every(type => holds(board, type)) && (goal !== 'seals' || board.marks.some(mark => '12'.includes(mark)));
  return { shape, board, kinds, rng, isWhole };
}

// tuning: { roll, limit, stars } from tuneForged. Without a limit it is only
// good for looking at.
export function forgedLevel(code, { roll = 0, limit = Infinity, stars = [0, 0] } = {}) {
  const wish = fromCode(code), { difficulty, goal } = wish;
  // Not every shape has room for a gate or a pot: another is tried until one does.
  let laid = layOut(wish, roll, 0);
  for (let attempt = 1; !laid.isWhole && attempt < FORGE.tries; attempt++) laid = layOut(wish, roll, attempt);
  const { shape, board, kinds, rng } = laid;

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
  const { way, goal, blockers } = fromCode(code), held = ['raven', ...blockers, NEEDS[way], NEEDS[goal]];
  return INTRODUCTIONS.find(({ id, tip }) => tip && held.includes(id) && !has(id))?.tip || '';
}
