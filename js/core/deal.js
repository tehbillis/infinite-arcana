// Dealing a fresh board, and reshuffling one that has run out of moves.
import { BOARD } from '../config.js';
import { openCells } from './board.js';
import { BLOCKERS, isFree } from './blockers.js';
import { findGroups, matchesAt } from './matching.js';
import { hasLegalMove } from './moves.js';

const isPlayable = board => findGroups(board).length === 0 && hasLegalMove(board);
const takesPiece = (board, i) => !board.blockers[i] || BLOCKERS[board.blockers[i].type].holds;

// Fill the empty cells with no match already made and at least one legal move.
// Pieces already there stay. `makePiece(kind)` supplies the new ones.
export function dealPieces(board, rng, makePiece) {
  const empty = openCells(board).filter(i => !board.pieces[i] && takesPiece(board, i));
  for (let attempt = 0; attempt < BOARD.maxDeals; attempt++) {
    const trial = { ...board, pieces: board.pieces.slice() };
    for (const i of empty) {
      const fits = board.kinds.filter(kind => {
        trial.pieces[i] = { kind };
        return !matchesAt(trial, i);
      });
      trial.pieces[i] = { kind: rng.pick(fits.length ? fits : board.kinds) };
    }
    if (!isPlayable(trial)) continue;
    for (const i of empty) trial.pieces[i] = makePiece(trial.pieces[i].kind);
    return trial.pieces;
  }
  throw new Error('This board cannot be dealt without a match, or has no legal move');
}

// Move the free pieces around until there is something to do. Familiars and
// held pieces stay where they are. If the pieces can't make a move anywhere,
// all but the specials are dealt afresh.
export function reshufflePieces(board, rng, makePiece) {
  const cells = openCells(board).filter(i => isFree(board, i) && !board.pieces[i].familiar);
  for (let attempt = 0; attempt < BOARD.maxDeals; attempt++) {
    const pieces = board.pieces.slice();
    const order = rng.shuffle(cells);
    cells.forEach((cell, n) => { pieces[order[n]] = board.pieces[cell]; });
    if (isPlayable({ ...board, pieces })) return pieces;
  }
  const pieces = board.pieces.map((piece, i) => (cells.includes(i) && !piece.special ? null : piece));
  return dealPieces({ ...board, pieces }, rng, makePiece);
}
