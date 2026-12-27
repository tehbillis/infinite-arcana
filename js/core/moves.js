// Which swaps are allowed, and which are worth pointing out.
import { HINT_VALUE } from '../config.js';
import { areNeighbours, besides, cellAt, colOf, rowOf, swapped } from './board.js';
import { isFree } from './blockers.js';
import { matchThrough, matchesAt } from './matching.js';

// Specials that act on being swapped, with no match needed.
export function isSpecialSwap(board, a, b) {
  const one = board.pieces[a], two = board.pieces[b];
  if (one.familiar || two.familiar) return false;
  return !!(one.special && two.special) || one.special === 'prism' || two.special === 'prism';
}

export function isLegalSwap(board, a, b) {
  if (!isFree(board, a) || !isFree(board, b) || !areNeighbours(board, a, b)) return false;
  if (isSpecialSwap(board, a, b)) return true;
  const after = { ...board, pieces: swapped(board.pieces, a, b) };
  return matchesAt(after, a) || matchesAt(after, b);
}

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

const wants = (board, type, kind) => board.goals.some(g => g.type === type && g.left > 0 && (!kind || g.kind === kind));

function familiarsAbove(board, cell) {
  let count = 0;
  for (let i = cell - board.cols; i >= 0; i -= board.cols) if (board.pieces[i]?.familiar) count++;
  return count;
}

// What clearing these cells does for the goals still open.
function goalValue(board, cells) {
  let value = 0;
  for (const i of cells) {
    if (wants(board, 'collect', board.pieces[i].kind)) value += HINT_VALUE.collects;
    if (wants(board, 'seals') && board.seals[i]) value += HINT_VALUE.breaksSeal;
    if (wants(board, 'familiars')) value += HINT_VALUE.freesFamiliar * familiarsAbove(board, i);
  }
  const struck = new Set(cells.flatMap(i => besides(board, i)).filter(i => board.blockers[i]));
  return value + struck.size * HINT_VALUE.strikesBlocker;
}

export function moveValue(board, { a, b }) {
  const prisms = [a, b].filter(i => board.pieces[i].special === 'prism').length;
  const specials = [a, b].filter(i => board.pieces[i].special).length;
  if (specials === 2) return prisms ? HINT_VALUE.prismPair : HINT_VALUE.specialPair;
  if (prisms) return HINT_VALUE.prism;
  const after = { ...board, pieces: swapped(board.pieces, a, b) };
  return [a, b].map(i => matchThrough(after, i)).filter(cells => cells.length).reduce((sum, cells) => {
    const crossed = new Set(cells.map(i => colOf(board, i))).size > 1 && new Set(cells.map(i => rowOf(board, i))).size > 1;
    return sum + cells.length + (crossed ? HINT_VALUE.crossed : 0) + goalValue(after, cells);
  }, 0);
}

export function suggestMove(board) {
  let best = null, bestValue = -1;
  for (const move of legalMoves(board)) {
    const value = moveValue(board, move);
    if (value > bestValue) [best, bestValue] = [move, value];
  }
  return best;
}
