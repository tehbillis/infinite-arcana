// A player who sees good moves but not always the best one, and doesn't plan
// ahead or use powerups.
import { createRng } from '../core/rng.js';
import { legalMoves, moveValue } from '../core/moves.js';
import { play } from '../core/play.js';
import { startLevel } from './startLevel.js';

const WOBBLE = 0.6; // how far a move's worth can be misjudged

export function chooseMove(state, rng) {
  let best = null, bestValue = -1;
  for (const move of legalMoves(state)) {
    const value = moveValue(state, move) * (1 - WOBBLE * rng.next());
    if (value > bestValue) [best, bestValue] = [move, value];
  }
  return best;
}

// Plays a level to its end. onTurn(events) sees every turn. luck: as startLevel takes.
export function playLevel(def, attempt, onTurn = () => {}, luck = null) {
  const rng = createRng(attempt * 7919 + def.n);
  let state = startLevel(def, attempt, luck);
  while (state.status === 'playing') {
    const result = play(state, { type: 'swap', ...chooseMove(state, rng) });
    state = result.state;
    onTurn(result.events);
  }
  return state;
}
