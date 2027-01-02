// Builds the board and goals of level n from its number alone. `roll` picks
// another board when one turns out no good. How many moves it allows is worked
// out afterwards, by playing it (calibrate.js).
import { GENERATOR, HARDEST_AT, KINDS, LONGER } from '../config.js';
import { HEADINGS, canTurn, turnsIn } from '../core/flow.js';
import { createRng, hash } from '../core/rng.js';
import { isFullMoonLevel, placeInChapter } from './chapters.js';
import { stretch } from './difficulty.js';
import { newAt, opensAt } from './introductions.js';
import { parseLayout, tidal } from './layout.js';
import { FLOWING, LOOKING_GLASS, SHAPES, mirrored } from './shapes.js';

export const PLAIN = '#';
const FAMILIAR = 'F';
const ONE_GOAL = [['collect'], ['seals'], ['familiars'], ['collect']];
const TWO_GOALS = [['collect', 'collect'], ['collect', 'seals'], ['collect', 'familiars'], ['seals', 'familiars']];
// Added once ghosts have been met.
const GHOST_GOALS = [['ghosts']], GHOST_PAIRS = [['collect', 'ghosts'], ['seals', 'ghosts']];

// How each blocker is laid: its mark, and how far along a lane it may sit, as
// shares of the lane. The start of a lane stays clear, so pieces can always get in.
const PLACING = {
  tombstone: { mark: 'T', along: [0.3, 1] },
  thorns: { mark: 'B', along: [0.2, 1] },
  shell: { mark: 'C', along: [0.25, 1] },
  nightshade: { mark: 'N', along: [0.5, 1] },
  lantern: { mark: 'L', along: [0.25, 1] },
  ghost: { mark: 'G', along: [0.25, 1] },
  gate: { mark: 'D', place: placeGates },
  pot: { mark: 'P', place: placePots },
};

export const within = (rng, [low, high]) => low + rng.below(high - low + 1);
const between = ([from, to], share) => from + (to - from) * share;
// From `early` to `late` as the campaign goes on.
export const grown = (range, progress) => Math.round(between(range, progress));

// A shape as somewhere to place things, and the layout once they are placed.
export function emptyBoard(shape) {
  const { cols, flow } = parseLayout(shape);
  return { cols, lanes: flow.lanes, mirrors: flow.mirrors, marks: shape.flatMap(row => [...row]).map(mark => (HEADINGS[mark] ? PLAIN : mark)) };
}
// tide: whether the board turns at each Full Moon.
export const finished = ({ cols, marks, tide }, shape) => (tide ? tidal : layout => layout)(parseLayout(shape.map((_, r) => marks.slice(r * cols, (r + 1) * cols).join('')), [], shape));

export function generateBoard(n, roll) {
  const rng = createRng(hash(`level ${n} roll ${roll}`));
  const progress = Math.min(1, n / HARDEST_AT), fresh = newAt(n);
  const [mirrors, tide] = [has('mirrors', n, fresh), has('tide', n, fresh)];
  const shape = mirrors ? mirrorShapeFor(n, roll) : tide ? tideShapeFor(n, roll) : shapeFor(rng, n, fresh);
  const board = { ...emptyBoard(shape), tide: tide && !mirrors };
  const cells = board.marks.filter(mark => mark === PLAIN).length;

  const longer = stretch(n), plan = withMore(planFor(rng, n, fresh, board.tide), n, roll, board.tide), hunt = plan.includes('ghosts');
  const kinds = rng.shuffle(KINDS).slice(0, kindCount(rng, n, cells));
  if (plan.includes('familiars')) placeFamiliars(rng, board, grown(GENERATOR.familiars, progress * rng.next()));
  const types = blockersFor(rng, n, fresh).filter(type => !(hunt && type === 'ghost'));
  if (hunt) placeBlocker(rng, board, 'ghost', grown(GENERATOR.ghosts, progress));
  for (const type of types) placeBlocker(rng, board, type, grown(GENERATOR.blockers[type], progress));
  if (plan.includes('seals')) placeSeals(rng, board, Math.round(grown(GENERATOR.seals, progress) * between([1, LONGER.toDo], longer)), between([progress * GENERATOR.doubleSeals, LONGER.doubleSeals], longer));

  const count = plan.length > 1 ? GENERATOR.collectEach : GENERATOR.collectAlone;
  let nextKind = 0;
  const goals = plan.map(type => (type === 'collect' ? { type, kind: kinds[nextKind++], count: Math.round(within(rng, count) * between([1, LONGER.toDo], longer)) } : { type }));
  return { layout: finished(board, shape), kinds, goals, tips: fresh?.tip ? [{ text: fresh.tip }] : [] };
}

// No familiars where the tide turns: one at the start of its lane would then be home at once.
function planFor(rng, n, fresh, tide) {
  if (fresh?.id === 'ghost') return ['ghosts'];
  const met = n > opensAt('ghost'), two = isFullMoonLevel(n) || rng.next() < GENERATOR.twoGoals;
  const plans = two ? [...TWO_GOALS, ...(met ? GHOST_PAIRS : [])] : [...ONE_GOAL, ...(met ? GHOST_GOALS : [])];
  return rng.pick(plans.filter(types => !tide || !types.includes('familiars')));
}

// Later levels may ask for one thing more. This too is drawn from a seed of its own.
function withMore(plan, n, roll, tide) {
  const rng = createRng(hash(`more ${n} roll ${roll}`));
  if (plan.length >= LONGER.mostGoals || rng.next() >= LONGER.extraGoal * stretch(n)) return plan;
  const others = ['seals', ...(tide ? [] : ['familiars'])].filter(type => !plan.includes(type));
  return [...plan, rng.pick(['collect', 'collect', ...others])];
}

export const turnsOf = new Map(FLOWING.map(shape => [shape, turnsIn(parseLayout(shape).flow)]));

// Boards flow more often as a chapter gets harder, and always at its Full Moon,
// which takes the most winding ones the player has got to. A level that brings
// in something else keeps to a plain fall.
function shapeFor(rng, n, fresh) {
  const isFlowLesson = fresh?.id === 'flow', isMoon = isFullMoonLevel(n);
  const share = isMoon ? 1 : between(GENERATOR.flowing, (placeInChapter(n) - 1) / 8);
  if (!isFlowLesson && (fresh || n < opensAt('flow') || rng.next() >= share)) return rng.pick(SHAPES);
  const most = GENERATOR.turnsFrom.findLastIndex(from => n >= from);
  const least = isFlowLesson ? most : isMoon ? most - 1 : 0;
  const shape = rng.pick(FLOWING.filter(one => turnsOf.get(one) >= least && turnsOf.get(one) <= most));
  return rng.next() < 0.5 ? mirrored(shape) : shape;
}

export const pairsOf = new Map(LOOKING_GLASS.map(shape => [shape, parseLayout(shape).flow.mirrors.length]));

// Some levels have mirrors or a tide, whichever board they roll. This is drawn
// from seeds of its own, so that the levels without are just as they were before.
function has(thing, n, fresh) {
  if (fresh) return fresh.id === thing;
  return n > opensAt(thing) && createRng(hash(`${thing} ${n}`)).next() < GENERATOR.shareOf[thing];
}

// More pairs of mirrors later on.
function mirrorShapeFor(n, roll) {
  const rng = createRng(hash(`mirrors ${n} roll ${roll}`));
  const most = GENERATOR.mirrorsFrom.findLastIndex(from => n >= from);
  const shape = rng.pick(LOOKING_GLASS.filter(one => pairsOf.get(one) <= most));
  return rng.next() < 0.5 ? mirrored(shape) : shape;
}

// Boards the tide can turn: those that fall, and those that flow.
export const TURNABLE = [SHAPES, FLOWING].map(shapes => shapes.filter(shape => canTurn(parseLayout(shape))));

function tideShapeFor(n, roll) {
  const rng = createRng(hash(`tide ${n} roll ${roll}`)), [falling, flowing] = TURNABLE;
  const shape = rng.pick(isFullMoonLevel(n) || rng.next() < 0.5 ? flowing : falling);
  return rng.next() < 0.5 ? mirrored(shape) : shape;
}

function kindCount(rng, n, cells) {
  if (cells < GENERATOR.smallBoard) return 4;
  return n >= GENERATOR.sixKindsFrom && rng.next() < GENERATOR.sixKinds ? 6 : 5;
}

// A new blocker comes alone. After that, old ones mix, with some levels left plain.
function blockersFor(rng, n, fresh) {
  if (fresh) return PLACING[fresh.id] ? [fresh.id] : [];
  const known = rng.shuffle(Object.keys(PLACING).filter(type => n > opensAt(type)));
  if (rng.next() < GENERATOR.plainLevels) return [];
  return known.slice(0, n >= GENERATOR.twoBlockersFrom && rng.next() < GENERATOR.twoBlockers ? 2 : 1);
}

// Mark cells until there are enough, in mirrored pairs wherever the shape allows.
function placeMirrored(rng, { cols, lanes, marks }, count, [from, to], markFor) {
  const canTake = new Set(lanes.flatMap(lane => lane.filter((i, at) => marks[i] === PLAIN && at >= Math.floor(from * lane.length) && at < to * lane.length)));
  const acrossFrom = i => i - (i % cols) + cols - 1 - (i % cols);
  const spots = [...canTake].sort((a, b) => a - b).filter(i => i <= acrossFrom(i) || !canTake.has(acrossFrom(i)));
  let placed = 0;
  for (const i of rng.shuffle(spots)) {
    if (placed >= count) return;
    const mark = markFor();
    for (const cell of new Set([i, acrossFrom(i)])) {
      if (!canTake.has(cell)) continue;
      marks[cell] = mark;
      placed++;
    }
  }
}

// Where the tide turns, pieces come in at either end of a lane, so both stay clear.
const roomFor = board => (board.tide ? { ...board, lanes: board.lanes.map(lane => lane.slice(1, -1)) } : board);
export function placeBlocker(rng, board, type, count) {
  const { mark, along, place } = PLACING[type];
  if (place) place(rng, board, count);
  else placeMirrored(rng, roomFor(board), count, along, () => mark);
}
export const holds = ({ marks }, type) => marks.includes(PLACING[type].mark);
export const placeSeals = (rng, board, count, double) => placeMirrored(rng, board, count, GENERATOR.sealsAlong, () => (rng.next() < double ? '2' : '1'));

// Shuts the ends of lanes side by side, in the middle of the board or at both
// edges, so that the shut part is all of a piece.
function placeGates(rng, { cols, lanes, marks }, count) {
  const across = lane => lane.at(-1) % cols * marks.length + lane.at(-1); // by column, then row
  const depth = within(rng, GENERATOR.gateDepth), long = lanes.filter(lane => lane.length >= GENERATOR.gateLanes).sort((a, b) => across(a) - across(b));
  const pairs = Array.from({ length: Math.ceil(long.length / 2) }, (_, i) => [...new Set([long[i], long.at(-1 - i)])]); // from the edges in
  let placed = 0;
  for (const pair of rng.next() < 0.5 ? pairs : pairs.reverse()) {
    if (placed >= count) return;
    const cells = pair.flatMap(lane => lane.slice(-depth)).filter(i => marks[i] === PLAIN);
    for (const i of cells) marks[i] = PLACING.gate.mark;
    placed += cells.length;
  }
}

// One pot, in the middle if it fits there, or two that match across the board.
// Never right before or after a mirror, which it would shut.
function placePots(rng, { cols, lanes, mirrors, marks, tide }, count) {
  const byGlass = new Set(mirrors.flatMap(({ from, to }) => [from, to]));
  const clear = new Set(lanes.flatMap(lane => lane.slice(1, tide ? -1 : undefined)).filter(i => marks[i] === PLAIN && !byGlass.has(i)));
  const cellsAt = i => [i, i + 1, i + cols, i + cols + 1], acrossFrom = i => i - (i % cols) + cols - 2 - (i % cols);
  const spots = [...clear].filter(i => i % cols < cols - 1 && cellsAt(i).every(cell => clear.has(cell)));
  const middle = spots.filter(i => acrossFrom(i) === i), sides = spots.filter(i => acrossFrom(i) > i + 1 && spots.includes(acrossFrom(i)));
  const two = sides.length && count > 1 && rng.next() < GENERATOR.twoPots;
  const from = two ? sides : [middle, spots].find(list => list.length);
  if (!from) return;
  const first = rng.pick(from);
  for (const i of two ? [first, acrossFrom(first)] : [first]) for (const cell of cellsAt(i)) marks[cell] = PLACING.pot.mark;
}

// Each in a lane of its own: at its start, or part way along a long one.
export function placeFamiliars(rng, { lanes, marks }, count) {
  for (const lane of rng.shuffle(lanes).slice(0, count)) marks[lane[Math.max(0, lane.length - GENERATOR.familiarWalk)]] = FAMILIAR;
}
