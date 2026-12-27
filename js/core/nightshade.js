// Nightshade creeps into one more cell after any move that doesn't cut it back.
import { NIGHTSHADE } from '../config.js';
import { besides, openCells } from './board.js';
import { BLOCKERS, isPlain, newBlocker } from './blockers.js';

export function creep(turn) {
  const { state, rng, events } = turn;
  if (turn.cutBack) return;
  const cells = openCells(state);
  const patches = cells.filter(i => state.blockers[i] && BLOCKERS[state.blockers[i].type].spreads);
  if (!patches.length || patches.length >= cells.length * NIGHTSHADE.maxShare) return;
  const ways = patches.flatMap(from => besides(state, from).filter(to => isPlain(state, to)).map(to => ({ from, to })));
  if (!ways.length) return;
  const { from, to } = rng.pick(ways), { id } = state.pieces[to];
  state.pieces[to] = null;
  state.blockers[to] = newBlocker(state.blockers[from].type);
  events.push({ type: 'crept', from, to, id });
}
