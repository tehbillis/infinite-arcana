// Finding matches: straight runs and squares of one kind, joined into
// groups where they cross.
import { BOARD } from '../config.js';
import { cellAt, colOf, rowOf } from './board.js';
import { isFree, kindAt } from './blockers.js';

const ACROSS = [1, 0], DOWN = [0, 1];

function runFrom(board, start, [dc, dr]) {
  const kind = kindAt(board, start);
  const cells = [start];
  let col = colOf(board, start) + dc, row = rowOf(board, start) + dr;
  for (;;) {
    const i = cellAt(board, col, row);
    if (i < 0 || kindAt(board, i) !== kind) return cells;
    cells.push(i);
    col += dc;
    row += dr;
  }
}

function findRuns(board, direction) {
  const runs = [], seen = new Set();
  for (let i = 0; i < board.pieces.length; i++) {
    if (seen.has(i) || !kindAt(board, i)) continue;
    const cells = runFrom(board, i, direction);
    cells.forEach(c => seen.add(c));
    if (cells.length >= BOARD.minMatch) runs.push({ cells, across: direction === ACROSS });
  }
  return runs;
}

// Four of a kind in a square, by the corner nearest the board's own. They only
// count on a board with `squares` (ravens have been met).
const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]];
function squareAt(board, col, row) {
  const cells = CORNERS.map(([dc, dr]) => cellAt(board, col + dc, row + dr));
  if (cells.includes(-1)) return null;
  const kind = kindAt(board, cells[0]);
  return kind && cells.every(i => kindAt(board, i) === kind) ? { cells, square: true } : null;
}
const findSquares = board => (board.squares ? board.pieces.map((_, i) => squareAt(board, colOf(board, i), rowOf(board, i))).filter(Boolean) : []);

// Every match on the board: { kind, cells, runs, squares, longest, crossing }.
// `longest` is its longest run, or null; `crossing` the cell where two runs meet, or -1.
export function findGroups(board) {
  let groups = [];
  for (const part of [...findRuns(board, ACROSS), ...findRuns(board, DOWN), ...findSquares(board)]) {
    const touches = g => part.cells.some(c => g.cells.has(c)), touching = groups.filter(touches);
    groups = groups.filter(g => !touching.includes(g));
    groups.push({ parts: [...touching.flatMap(g => g.parts), part], cells: new Set([...touching.flatMap(g => [...g.cells]), ...part.cells]) });
  }
  return groups.map(({ parts }) => groupOf(kindAt(board, parts[0].cells[0]), parts));
}

function groupOf(kind, parts) {
  const runs = parts.filter(part => !part.square), squares = parts.filter(part => part.square);
  const longest = runs.reduce((best, run) => (best && best.cells.length >= run.cells.length ? best : run), null);
  const down = new Set(runs.filter(run => !run.across).flatMap(run => run.cells));
  const crossing = runs.filter(run => run.across).flatMap(run => run.cells).find(i => down.has(i)) ?? -1;
  return { kind, runs, squares, crossing, longest, cells: [...new Set(parts.flatMap(part => part.cells))] };
}

// A Comet or Moon Bomb stands in for any kind in a line the player makes. Not
// in lines that fall into place, or most would go off before they were used.
// (A Prism needs no line: it can be swapped with anything.)
const standsIn = (board, i) => isFree(board, i) && !!board.pieces[i].special && board.pieces[i].special !== 'prism';

// The match through one cell, or null. Cheaper than findGroups when only a
// swapped piece needs checking. byPlayer: specials may stand in.
export function groupThrough(board, i, { byPlayer = false } = {}) {
  const kind = kindAt(board, i);
  if (!kind) return null;
  const reach = (dc, dr) => {
    const cells = [];
    for (let col = colOf(board, i) + dc, row = rowOf(board, i) + dr; ; col += dc, row += dr) {
      const c = cellAt(board, col, row);
      if (c < 0 || !(kindAt(board, c) === kind || (byPlayer && standsIn(board, c)))) return cells;
      cells.push(c);
    }
  };
  const runs = [
    { across: true, cells: [...reach(-1, 0).reverse(), i, ...reach(1, 0)] },
    { across: false, cells: [...reach(0, -1).reverse(), i, ...reach(0, 1)] },
  ].filter(run => run.cells.length >= BOARD.minMatch);
  const squares = board.squares ? CORNERS.map(([dc, dr]) => squareAt(board, colOf(board, i) - dc, rowOf(board, i) - dr)).filter(Boolean) : [];
  return runs.length || squares.length ? groupOf(kind, [...runs, ...squares]) : null;
}

// The matches the player's swap makes, where specials may stand in for any kind. Two of a kind swapped within one line
// are one match, not one each.
export function groupsMade(board, moved) {
  const groups = moved.map(i => groupThrough(board, i, { byPlayer: true })).filter(Boolean), [one, two] = groups;
  if (!two || !moved.every(i => one.cells.includes(i))) return groups;
  return [groupOf(one.kind, [...one.runs, ...two.runs, ...one.squares, ...two.squares])];
}

export const matchesAt = (board, i, options) => groupThrough(board, i, options) !== null;
