// Finding matches: straight runs of one kind, joined into groups where they cross.
import { BOARD } from '../config.js';
import { cellAt, colOf, rowOf } from './board.js';
import { kindAt } from './blockers.js';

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
  return groups.map(g => {
    const longest = g.runs.reduce((best, run) => (run.cells.length > best.cells.length ? run : best));
    return { ...g, cells: [...g.cells], longest };
  });
}

// The cells that would match through one cell. Cheaper than findGroups when
// only a swapped piece needs checking.
export function matchThrough(board, i) {
  const kind = kindAt(board, i);
  if (!kind) return [];
  const reach = (dc, dr) => {
    const cells = [];
    for (let col = colOf(board, i) + dc, row = rowOf(board, i) + dr; ; col += dc, row += dr) {
      const c = cellAt(board, col, row);
      if (c < 0 || kindAt(board, c) !== kind) return cells;
      cells.push(c);
    }
  };
  const runs = [[...reach(-1, 0), ...reach(1, 0)], [...reach(0, -1), ...reach(0, 1)]];
  const long = runs.filter(run => run.length + 1 >= BOARD.minMatch).flat();
  return long.length ? [i, ...long] : [];
}

export const matchesAt = (board, i) => matchThrough(board, i).length > 0;
