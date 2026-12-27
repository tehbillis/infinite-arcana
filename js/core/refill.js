// Gravity. Pieces drop straight down, passing over gaps in the board's shape.
// Under a blocker, where nothing can drop, they slide in from the side above.
import { cellAt, colOf, openCells, rowOf } from './board.js';
import { isFree } from './blockers.js';

const isEmpty = (board, i) => !board.pieces[i] && !board.blockers[i];

export function refill(turn, newPiece) {
  const { state, rng, events } = turn;
  const journeys = new Map(); // by piece id: { id, piece, from, height, path }
  const dropped = new Map(); // how many new pieces have entered each column

  const move = (piece, from, to) => {
    if (!journeys.has(piece.id)) journeys.set(piece.id, { id: piece.id, piece, from, path: [] });
    journeys.get(piece.id).path.push(to);
    if (from !== null) state.pieces[from] = null;
    state.pieces[to] = piece;
  };

  function dropColumn(col) {
    let free = []; // empty cells below, lowest first
    for (let row = state.rows - 1; row >= 0; row--) {
      const i = cellAt(state, col, row);
      if (i < 0) continue;
      if (state.blockers[i]) free = [];
      else if (!state.pieces[i]) free.push(i);
      else if (free.length) {
        move(state.pieces[i], i, free.shift());
        free.push(i);
      }
    }
    for (const to of free) { // open to the sky
      const piece = newPiece(rng.pick(state.kinds)), height = (dropped.get(col) || 0) + 1;
      dropped.set(col, height);
      move(piece, null, to);
      journeys.get(piece.id).height = height;
    }
  }

  // One piece slides into a cell that nothing can drop into.
  function slideOne() {
    for (const to of openCells(state)) {
      if (!isEmpty(state, to)) continue;
      const sides = (rowOf(state, to) + colOf(state, to)) % 2 ? [-1, 1] : [1, -1]; // neither side always wins
      for (const side of sides) {
        const from = cellAt(state, colOf(state, to) + side, rowOf(state, to) - 1);
        if (from < 0 || !isFree(state, from)) continue;
        move(state.pieces[from], from, to);
        return true;
      }
    }
    return false;
  }

  do {
    for (let col = 0; col < state.cols; col++) dropColumn(col);
  } while (slideOne());

  const all = [...journeys.values()];
  const falls = all.filter(j => j.from !== null).map(({ id, from, path }) => ({ id, from, path }));
  const spawns = all.filter(j => j.from === null).map(({ piece, height, path }) => ({ piece, height, path }));
  if (falls.length) events.push({ type: 'fell', falls });
  if (spawns.length) events.push({ type: 'spawned', pieces: spawns });
}
