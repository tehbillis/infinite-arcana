// Builds the board and goals of level n from its number alone. `roll` picks
// another board when one turns out no good. How many moves it allows is worked
// out afterwards, by playing it (calibrate.js).
import { GENERATOR, KINDS } from '../config.js';
import { createRng, hash } from '../core/rng.js';
import { isFullMoonLevel } from './chapters.js';
import { newAt, opensAt } from './introductions.js';
import { parseLayout } from './layout.js';
import { SHAPES } from './shapes.js';

const PLAIN = '#', FAMILIAR = 'F';
const ONE_GOAL = [['collect'], ['seals'], ['familiars'], ['collect']];
const TWO_GOALS = [['collect', 'collect'], ['collect', 'seals'], ['collect', 'familiars'], ['seals', 'familiars']];

// How each blocker is laid: its mark, and the rows it may sit in as shares of
// the board's height. The top rows stay clear, so pieces can always get in.
const PLACING = {
  tombstone: { mark: 'T', rows: [0.3, 1] },
  thorns: { mark: 'B', rows: [0.2, 1] },
  shell: { mark: 'C', rows: [0.25, 1] },
  nightshade: { mark: 'N', rows: [0.5, 1] },
};

const within = (rng, [low, high]) => low + rng.below(high - low + 1);
// From `early` to `late` as the campaign goes on.
const grown = ([early, late], progress) => Math.round(early + (late - early) * progress);

export function generateBoard(n, roll) {
  const rng = createRng(hash(`level ${n} roll ${roll}`));
  const progress = Math.min(1, n / GENERATOR.fullStrengthAt), fresh = newAt(n);
  const grid = rng.pick(SHAPES).map(row => [...row]);
  const cells = grid.flat().filter(mark => mark === PLAIN).length;

  const plan = rng.pick(isFullMoonLevel(n) || rng.next() < GENERATOR.twoGoals ? TWO_GOALS : ONE_GOAL);
  const kinds = rng.shuffle(KINDS).slice(0, kindCount(rng, n, cells));
  if (plan.includes('familiars')) placeFamiliars(rng, grid, grown(GENERATOR.familiars, progress * rng.next()));
  for (const type of blockersFor(rng, n, fresh)) placeBlocker(rng, grid, type, grown(GENERATOR.blockers[type], progress));
  if (plan.includes('seals')) placeSeals(rng, grid, grown(GENERATOR.seals, progress), progress * GENERATOR.doubleSeals);

  const count = plan.length > 1 ? GENERATOR.collectEach : GENERATOR.collectAlone;
  let nextKind = 0;
  const goals = plan.map(type => (type === 'collect' ? { type, kind: kinds[nextKind++], count: within(rng, count) } : { type }));
  return { layout: parseLayout(grid.map(row => row.join(''))), kinds, goals, tips: fresh?.tip ? [{ text: fresh.tip }] : [] };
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

// Mark cells in mirrored pairs until there are enough.
function placeMirrored(rng, grid, count, [top, bottom], markFor) {
  const spots = [];
  grid.forEach((row, r) => {
    if (r < Math.floor(top * grid.length) || r >= bottom * grid.length) return;
    for (let c = 0; c < Math.ceil(row.length / 2); c++) if (row[c] === PLAIN && row[row.length - 1 - c] === PLAIN) spots.push([r, c]);
  });
  let placed = 0;
  for (const [r, c] of rng.shuffle(spots)) {
    if (placed >= count) return;
    const across = grid[r].length - 1 - c, mark = markFor();
    grid[r][c] = grid[r][across] = mark;
    placed += across === c ? 1 : 2;
  }
}

const placeBlocker = (rng, grid, type, count) => placeMirrored(rng, grid, count, PLACING[type].rows, () => PLACING[type].mark);
const placeSeals = (rng, grid, count, double) => placeMirrored(rng, grid, count, GENERATOR.sealRows, () => (rng.next() < double ? '2' : '1'));

// Each at the top of a column of its own.
function placeFamiliars(rng, grid, count) {
  const columns = rng.shuffle(grid[0].map((_, c) => c));
  for (const c of columns.slice(0, count)) grid[grid.findIndex(row => row[c] === PLAIN)][c] = FAMILIAR;
}
