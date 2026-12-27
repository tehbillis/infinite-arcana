// The board: a flat list of cells, row by row. `open[i]` is false where the
// board's shape leaves a cell out. `pieces[i]` is null or { id, kind, special }.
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

// '#' is a cell and anything else is left out.
export function parseShape(rows) {
  return {
    cols: rows[0].length,
    rows: rows.length,
    open: rows.flatMap(row => [...row].map(mark => mark === '#')),
  };
}

export function swapped(pieces, a, b) {
  const out = pieces.slice();
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}

// Let pieces drop to the lowest free cells of their columns, passing over the
// gaps in the board's shape. Returns what moved and the cells left to fill,
// lowest first in each column.
export function dropPieces(board) {
  const pieces = board.pieces.slice();
  const falls = [], empty = [];
  for (let col = 0; col < board.cols; col++) {
    const cells = [];
    for (let row = board.rows - 1; row >= 0; row--) {
      const i = cellAt(board, col, row);
      if (i >= 0) cells.push(i);
    }
    let lowest = 0;
    for (const from of cells) {
      const piece = pieces[from];
      if (!piece) continue;
      const to = cells[lowest++];
      if (to === from) continue;
      pieces[from] = null;
      pieces[to] = piece;
      falls.push({ id: piece.id, from, to });
    }
    empty.push(...cells.slice(lowest));
  }
  return { pieces, falls, empty };
}
