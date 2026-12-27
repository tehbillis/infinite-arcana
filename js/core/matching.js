// Finding matches: straight runs of one kind, joined into groups where they cross.
import { BOARD } from '../config.js';
import { cellAt, colOf, rowOf } from './board.js';

const ACROSS = [1, 0], DOWN = [0, 1];

function runFrom(board, start, [dc, dr]) {
  const { kind } = board.pieces[start];
  const cells = [start];
  let col = colOf(board, start) + dc, row = rowOf(board, start) + dr;
  for (;;) {
    const i = cellAt(board, col, row);
    if (i < 0 || board.pieces[i]?.kind !== kind) return cells;
    cells.push(i);
    col += dc;
    row += dr;
  }
}

function findRuns(board, direction) {
  const runs = [], seen = new Set();
  for (let i = 0; i < board.pieces.length; i++) {
    if (seen.has(i) || !board.pieces[i]?.kind) continue;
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
    const merged = { kind: board.pieces[run.cells[0]].kind, cells: new Set(run.cells), runs: [run], crossing: -1 };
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

// The lengths of the runs through one cell. Cheaper than findGroups when only
// a swapped piece needs checking.
export function runsThrough(board, i) {
  const kind = board.pieces[i]?.kind;
  if (!kind) return { across: 0, down: 0 };
  const reach = (dc, dr) => {
    let n = 0, col = colOf(board, i) + dc, row = rowOf(board, i) + dr;
    for (;;) {
      const c = cellAt(board, col, row);
      if (c < 0 || board.pieces[c]?.kind !== kind) return n;
      n++;
      col += dc;
      row += dr;
    }
  };
  return { across: 1 + reach(-1, 0) + reach(1, 0), down: 1 + reach(0, -1) + reach(0, 1) };
}

export function matchesAt(board, i) {
  const { across, down } = runsThrough(board, i);
  return Math.max(across, down) >= BOARD.minMatch;
}
