// Dealing a fresh board, and reshuffling one that has run out of moves.
import { BOARD } from '../config.js';
import { openCells } from './board.js';
import { findGroups, matchesAt } from './matching.js';
import { hasLegalMove } from './moves.js';

const isPlayable = board => findGroups(board).length === 0 && hasLegalMove(board);

// Fill the board with no match already made and at least one legal move.
// `makePiece(kind)` supplies the pieces.
export function dealPieces(shape, kinds, rng, makePiece) {
  for (let attempt = 0; attempt < BOARD.maxDeals; attempt++) {
    const board = { ...shape, pieces: shape.open.map(() => null) };
    for (const i of openCells(shape)) {
      const fits = kinds.filter(kind => {
        board.pieces[i] = { kind };
        return !matchesAt(board, i);
      });
      board.pieces[i] = { kind: rng.pick(fits.length ? fits : kinds) };
    }
    if (isPlayable(board)) return board.pieces.map(p => p && makePiece(p.kind));
  }
  throw new Error('This board shape cannot be dealt without a match, or has no legal move');
}

// Move the same pieces around until there is something to do. A board whose
// pieces can't make a move anywhere is dealt afresh.
export function reshufflePieces(board, kinds, rng, makePiece) {
  const cells = openCells(board);
  for (let attempt = 0; attempt < BOARD.maxDeals; attempt++) {
    const pieces = board.pieces.slice();
    const order = rng.shuffle(cells);
    cells.forEach((cell, n) => { pieces[order[n]] = board.pieces[cell]; });
    if (isPlayable({ ...board, pieces })) return pieces;
  }
  return dealPieces(board, kinds, rng, makePiece);
}
