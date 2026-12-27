// Finding matches: straight runs of one kind, joined into groups where they cross.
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

// Every match on the board: { kind, cells, runs, longest, crossing }.
// `crossing` is the cell where two runs meet, or -1.
export function findGroups(board) {
  const groups = [];
  for (const run of [...findRuns(board, ACROSS), ...findRuns(board, DOWN)]) {
    const touching = groups.filter(g => run.cells.some(c => g.cells.has(c)));
    const merged = { kind: kindAt(board, run.cells[0]), cells: new Set(run.cells), runs: [run], crossing: -1 };
    for (const g of touching) {
      merged.crossing = g.crossing >= 0 ? g.crossing : run.cells.find(c => g.cells.has(c));
      g.cells.forEach(c => merged.cells.add(c));
      merged.runs.push(...g.runs);
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(merged);
  }
  return groups.map(g => groupOf(g.kind, g.runs, g.crossing));
}

function groupOf(kind, runs, crossing) {
  const longest = runs.reduce((best, run) => (run.cells.length > best.cells.length ? run : best));
  return { kind, runs, crossing, longest, cells: [...new Set(runs.flatMap(run => run.cells))] };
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
  return runs.length ? groupOf(kind, runs, runs.length > 1 ? i : -1) : null;
}

export const matchesAt = (board, i, options) => groupThrough(board, i, options) !== null;
