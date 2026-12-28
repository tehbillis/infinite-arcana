// The board: a flat list of cells, row by row. `open[i]` is false where the
// board's shape leaves a cell out. `pieces[i]` is null or { id, kind, special,
// familiar }, `blockers[i]` null or { type, layers }, `seals[i]` a count of layers.
// `flow` is how pieces travel over it (flow.js), and `ebb` how they will once the
// tide turns, or null on a board where it never does.
// Pieces are never changed in place, so states can share them.

export const colOf = (board, i) => i % board.cols;
export const rowOf = (board, i) => Math.floor(i / board.cols);

// The index of a cell, or -1 when it is off the board or left out of its shape.
export function cellAt(board, col, row) {
  if (col < 0 || row < 0 || col >= board.cols || row >= board.rows) return -1;
  const i = row * board.cols + col;
  return board.open[i] ? i : -1;
}

export function areNeighbours(board, a, b) {
  const across = Math.abs(colOf(board, a) - colOf(board, b));
  const down = Math.abs(rowOf(board, a) - rowOf(board, b));
  return across + down === 1;
}

export const openCells = board => board.open.flatMap((open, i) => (open ? [i] : []));

// The four cells beside one, where they exist.
export function besides(board, i) {
  const col = colOf(board, i), row = rowOf(board, i);
  return [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dc, dr]) => cellAt(board, col + dc, row + dr)).filter(c => c >= 0);
}

export function swapped(pieces, a, b) {
  const out = pieces.slice();
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}
