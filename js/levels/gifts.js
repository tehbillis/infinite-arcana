// Special pieces a level starts with, in place of plain ones that can move.
import { besides, openCells } from '../core/board.js';
import { isFree, isPlain } from '../core/blockers.js';
import { createRng } from '../core/rng.js';

const COMETS = ['cometRow', 'cometCol'];

export function placeGifts(state, gifts, seed) {
  const rng = createRng(seed), pieces = state.pieces.slice();
  const cells = rng.shuffle(openCells(state).filter(i => isPlain(state, i) && besides(state, i).some(j => isFree(state, j) && !state.pieces[j].familiar)));
  gifts.slice(0, cells.length).forEach((gift, n) => { pieces[cells[n]] = { ...pieces[cells[n]], kind: null, special: gift === 'comet' ? rng.pick(COMETS) : gift }; });
  return { ...state, pieces };
}
