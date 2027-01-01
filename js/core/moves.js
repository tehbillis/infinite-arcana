// Which swaps are allowed, and which are worth pointing out.
import { HINT_VALUE } from '../config.js';
import { areNeighbours, cellAt, colOf, openCells, rowOf, swapped } from './board.js';
import { isFree } from './blockers.js';
import { groupsMade, matchesAt } from './matching.js';
import { SPECIALS } from './specials.js';
import { goalValue, hitValue } from './worth.js';

// Any special goes off on being swapped, with no match needed. Only a Prism
// with a familiar does nothing, as there is no kind for it to clear.
export function isSpecialSwap(board, a, b) {
  const one = board.pieces[a], two = board.pieces[b];
  if (one.familiar || two.familiar) return [one, two].some(p => p.special && p.special !== 'prism');
  return !!(one.special || two.special);
}

export function isLegalSwap(board, a, b) {
  if (!isFree(board, a) || !isFree(board, b) || !areNeighbours(board, a, b)) return false;
  if (isSpecialSwap(board, a, b)) return true;
  const after = { ...board, pieces: swapped(board.pieces, a, b) };
  return matchesAt(after, a) || matchesAt(after, b);
}

// Whether the piece here can go off where it stands, without being swapped.
export const canSetOff = (board, i) => !!board.pieces[i]?.special && isFree(board, i);

function neighbourPairs(board) {
  const pairs = [];
  for (let i = 0; i < board.pieces.length; i++) {
    if (!isFree(board, i)) continue;
    for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const j = cellAt(board, colOf(board, i) + dc, rowOf(board, i) + dr);
      if (j >= 0) pairs.push({ a: i, b: j });
    }
  }
  return pairs;
}

export const legalMoves = board => neighbourPairs(board).filter(({ a, b }) => isLegalSwap(board, a, b));
export const hasLegalMove = board => neighbourPairs(board).some(({ a, b }) => isLegalSwap(board, a, b));

export function moveValue(board, { a, b }) {
  const prisms = [a, b].filter(i => board.pieces[i].special === 'prism').length;
  const specials = [a, b].filter(i => board.pieces[i].special).length;
  if (specials === 2) return prisms ? HINT_VALUE.prismPair : HINT_VALUE.specialPair;
  if (prisms) return HINT_VALUE.prism;
  const after = { ...board, pieces: swapped(board.pieces, a, b) };
  if (specials) {
    const at = after.pieces[a].special ? a : b, { area, flights = 0 } = SPECIALS[after.pieces[at].special], cells = area(after, at);
    const flight = flights && HINT_VALUE.blastCell + Math.max(...openCells(after).map(i => hitValue(after, i)));
    return cells.length * HINT_VALUE.blastCell + goalValue(after, cells) + flight;
  }
  return groupsMade(after, [a, b]).reduce((sum, { cells, crossing }) => sum + cells.length + (crossing >= 0 ? HINT_VALUE.crossed : 0) + goalValue(after, cells), 0);
}

export function suggestMove(board) {
  let best = null, bestValue = -1;
  for (const move of legalMoves(board)) {
    const value = moveValue(board, move);
    if (value > bestValue) [best, bestValue] = [move, value];
  }
  return best;
}
