// Which swaps are allowed, and which are worth pointing out.
import { BOARD, HINT_VALUE } from '../config.js';
import { areNeighbours, cellAt, colOf, rowOf, swapped } from './board.js';
import { matchesAt, runsThrough } from './matching.js';

// Specials that act on being swapped, with no match needed.
export function isSpecialSwap(board, a, b) {
  const one = board.pieces[a], two = board.pieces[b];
  return !!(one.special && two.special) || one.special === 'prism' || two.special === 'prism';
}

export function isLegalSwap(board, a, b) {
  if (!board.pieces[a] || !board.pieces[b] || !areNeighbours(board, a, b)) return false;
  if (isSpecialSwap(board, a, b)) return true;
  const after = { ...board, pieces: swapped(board.pieces, a, b) };
  return matchesAt(after, a) || matchesAt(after, b);
}

function neighbourPairs(board) {
  const pairs = [];
  for (let i = 0; i < board.pieces.length; i++) {
    if (!board.open[i]) continue;
    for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const j = cellAt(board, colOf(board, i) + dc, rowOf(board, i) + dr);
      if (j >= 0) pairs.push({ a: i, b: j });
    }
  }
  return pairs;
}

export const legalMoves = board => neighbourPairs(board).filter(({ a, b }) => isLegalSwap(board, a, b));
export const hasLegalMove = board => neighbourPairs(board).some(({ a, b }) => isLegalSwap(board, a, b));

function matchValue(board, i) {
  const { across, down } = runsThrough(board, i);
  const counted = [across, down].filter(n => n >= BOARD.minMatch);
  return counted.reduce((sum, n) => sum + n, 0) + (counted.length > 1 ? HINT_VALUE.crossed : 0);
}

function moveValue(board, { a, b }) {
  const prisms = [a, b].filter(i => board.pieces[i].special === 'prism').length;
  const specials = [a, b].filter(i => board.pieces[i].special).length;
  if (specials === 2) return prisms ? HINT_VALUE.prismPair : HINT_VALUE.specialPair;
  if (prisms) return HINT_VALUE.prism;
  const after = { ...board, pieces: swapped(board.pieces, a, b) };
  return matchValue(after, a) + matchValue(after, b);
}

export function suggestMove(board) {
  let best = null, bestValue = -1;
  for (const move of legalMoves(board)) {
    const value = moveValue(board, move);
    if (value > bestValue) [best, bestValue] = [move, value];
  }
  return best;
}
