// Special pieces: what makes each one, what it clears, and what every pairing
// does. They have no kind of their own, so they work with any.
import { SPECIAL_REACH } from '../config.js';
import { besides, cellAt, colOf, rowOf, openCells } from './board.js';
import { kindAt } from './blockers.js';

const inRows = (board, at, reach) => openCells(board).filter(i => Math.abs(rowOf(board, i) - rowOf(board, at)) <= reach);
const inCols = (board, at, reach) => openCells(board).filter(i => Math.abs(colOf(board, i) - colOf(board, at)) <= reach);
const inBoth = (board, at, reach) => [...new Set([...inRows(board, at, reach), ...inCols(board, at, reach)])];

// What a wide blocker blasts when it bursts: every row and column it stood in.
export const crossOf = (board, cells) => [...new Set(cells.flatMap(at => inBoth(board, at, 0)))];

function around(board, at, reach) {
  const cells = [];
  for (let dr = -reach; dr <= reach; dr++) {
    for (let dc = -reach; dc <= reach; dc++) {
      const i = cellAt(board, colOf(board, at) + dc, rowOf(board, at) + dr);
      if (i >= 0) cells.push(i);
    }
  }
  return cells;
}

const beside = (board, at) => [at, ...besides(board, at)];

export const cellsOfKind = (board, kind) => openCells(board).filter(i => kindAt(board, i) === kind);

// What a Prism takes when it has no kind to go by: caught in a blast, or
// swapped with another special.
export function commonestKind(board) {
  const counts = new Map();
  for (const i of openCells(board)) {
    const kind = kindAt(board, i);
    if (kind) counts.set(kind, (counts.get(kind) || 0) + 1);
  }
  return [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best), [null, 0])[0];
}

// family: how a special is looked up in PAIRINGS. area: the cells it clears.
// flights: how many ravens then fly off, each to where it does most good.
export const SPECIALS = {
  cometRow: { family: 'comet', area: (board, at) => inRows(board, at, 0) },
  cometCol: { family: 'comet', area: (board, at) => inCols(board, at, 0) },
  bomb: { family: 'bomb', area: (board, at) => around(board, at, SPECIAL_REACH.bomb) },
  prism: { family: 'prism', area: (board, at) => [at, ...cellsOfKind(board, commonestKind(board))] },
  raven: { family: 'raven', area: beside, flights: 1 },
};

const COMETS = ['cometRow', 'cometCol'];

// Two specials swapped together. Either one big `area`, or with a Prism, every
// piece of the commonest kind turns into one of `become` and goes off. A raven
// `carries` the other one, which goes off where it lands.
export const PAIRINGS = {
  'comet+comet': { area: (board, at) => inBoth(board, at, 0) },
  'bomb+comet': { area: (board, at) => inBoth(board, at, SPECIAL_REACH.cometBomb) },
  'bomb+bomb': { area: (board, at) => around(board, at, SPECIAL_REACH.bombPair) },
  'comet+prism': { become: COMETS },
  'bomb+prism': { become: ['bomb'] },
  'prism+prism': { area: board => openCells(board) },
  'comet+raven': { area: beside, flights: 1, carries: true },
  'bomb+raven': { area: beside, flights: 1, carries: true },
  'raven+raven': { area: beside, flights: 3 },
  'prism+raven': { become: ['raven'] },
};

export const pairingName = (a, b) => [SPECIALS[a].family, SPECIALS[b].family].sort().join('+');

const cometAlong = group => (group.longest.across ? 'cometRow' : 'cometCol');

// The best special a group earns, most powerful first.
const EARNED_BY = [
  { when: group => group.longest?.cells.length >= 5, make: () => 'prism' },
  { when: group => group.crossing >= 0, make: () => 'bomb' },
  { when: group => group.longest?.cells.length === 4, make: cometAlong },
  { when: group => group.squares.length > 0, make: () => 'raven' },
];

// The special a match leaves behind, or null. Under a Full Moon, the player's
// own match always leaves at least a Comet; matches that fall into place don't,
// or one Full Moon could set off a chain without end.
export function specialFor(group, blessed) {
  const rule = EARNED_BY.find(r => r.when(group));
  if (rule) return rule.make(group);
  return blessed ? cometAlong(group) : null;
}

// Where it appears: on the piece the player moved, else at the heart of the match.
export function specialSpot(group, movedCells) {
  const moved = movedCells.find(i => group.cells.includes(i));
  if (moved !== undefined) return moved;
  if (group.crossing >= 0) return group.crossing;
  const { cells } = group.longest || group.squares[0];
  return cells[Math.floor(cells.length / 2)];
}
