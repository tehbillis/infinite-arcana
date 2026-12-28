// Ghosts drift after every move: each trades places with a plain piece beside
// it. They never make a match by it, nor stop up the start of a lane, where
// new pieces come in, or will once the tide turns.
import { besides, openCells } from './board.js';
import { BLOCKERS, isPlain } from './blockers.js';
import { matchesAt } from './matching.js';

const traded = (list, a, b) => list.map((item, i) => (i === a ? list[b] : i === b ? list[a] : item));

// Returns whether any moved, which can open a way for pieces to fall.
export function drift(turn) {
  const { state, rng, events } = turn;
  const ghosts = openCells(state).filter(i => state.blockers[i] && BLOCKERS[state.blockers[i].type].drifts);
  const settled = new Set([state.flow, state.ebb].flatMap(flow => flow?.lanes.map(([start]) => start) || [])); // and every cell one has moved through, so that no piece moves twice
  const moves = [];
  for (const from of ghosts) {
    const after = to => ({ ...state, pieces: traded(state.pieces, from, to), blockers: traded(state.blockers, from, to) });
    const ways = besides(state, from).filter(to => !settled.has(to) && isPlain(state, to) && !matchesAt(after(to), from));
    if (!ways.length) continue;
    const to = rng.pick(ways), { pieces, blockers } = after(to);
    moves.push({ from, to, id: state.pieces[to].id });
    Object.assign(state, { pieces, blockers });
    settled.add(from).add(to);
  }
  if (moves.length) events.push({ type: 'drifted', moves });
  return moves.length > 0;
}
