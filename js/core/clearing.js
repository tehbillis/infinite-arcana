// One step of a cascade: clear what was hit, set off the specials caught in
// it, and wear down the blockers and seals it touches.
//
// A "clearing" says what starts the step:
// hits: cells to clear, each with the cell it gathers `into`, if any
// matched: cells cleared by matching, which also strike the blockers beside them
// blasts: explosions already under way, as { index, effect, cells, flights },
//   where a flight is a raven on its way, as { to, cells, carries }
// spent: ids of specials whose own effect has been used by a swap
// made: new specials to leave behind
import { SCORE } from '../config.js';
import { besides } from './board.js';
import { BLOCKERS, answersTo, canBreak, wholeOf } from './blockers.js';
import { progressGoals } from './goals.js';
import { SPECIALS, crossOf } from './specials.js';
import { bestTargets } from './worth.js';

export const clearingOf = parts => ({ hits: [], matched: [], blasts: [], made: [], spent: new Set(), ...parts });
export const hitsOn = cells => cells.map(index => ({ index, into: null }));

const reachOf = ({ cells, flights }) => [...cells, ...flights.flatMap(flight => flight.cells)];

// A special going off: what it clears, and any ravens that leave it. carries:
// the special they set off where they land.
export function blastFrom({ state, rng }, index, effect, { area, flights = 0 }, { taken = [], carries = null } = {}) {
  const cells = area(state, index), landing = carries ? to => SPECIALS[carries].area(state, to) : to => [to];
  const targets = flights ? bestTargets(state, flights, [...taken, ...cells], rng.pick, landing) : [];
  return { index, effect, cells, flights: targets.map(to => ({ to, cells: landing(to), carries })) };
}

export function clearPieces(turn, { hits, matched, made, blasts: opening, spent }, step) {
  const { state, events } = turn;
  const cleared = new Map(), blasts = [...opening];
  const struck = new Set(matched.flatMap(i => besides(state, i).filter(j => breaksFromBeside(state, j) && answersTo(state.blockers[j], state.pieces[i].kind))));
  const queue = [...hits, ...opening.flatMap(blast => hitsOn(reachOf(blast)))];
  for (const { index, into } of queue) { // grows as specials go off
    if (breaksFromBeside(state, index)) {
      struck.add(index);
      continue;
    }
    const piece = state.pieces[index];
    if (!piece || piece.familiar || cleared.has(index)) continue;
    cleared.set(index, { index, id: piece.id, kind: piece.kind, into });
    if (!piece.special || spent.has(piece.id)) continue;
    const blast = blastFrom(turn, index, piece.special, SPECIALS[piece.special], { taken: queue.map(hit => hit.index) });
    blasts.push(blast);
    queue.push(...hitsOn(reachOf(blast)));
  }

  const cells = [...cleared.values()];
  for (const { index } of cells) state.pieces[index] = null;
  const blockers = wearBlockers(turn, [...struck, ...cells.map(c => c.index).filter(i => state.blockers[i])]);
  const seals = breakSeals(state, cells);
  for (const { index, piece } of made) state.pieces[index] = piece;

  const points = cells.length * SCORE.piece * step;
  state.score += points;
  events.push({ type: 'cleared', step, cells, blasts, blockers, seals, points });
  if (made.length) events.push({ type: 'made', pieces: made });
  countTowardsGoals(turn, cells, seals, blockers);
}

function breaksFromBeside(board, i) {
  const blocker = board.blockers[i];
  return canBreak(blocker) && !BLOCKERS[blocker.type].matches;
}

// Each blocker loses at most one layer a step, however many of its cells were hit.
function wearBlockers(turn, struck) {
  const { state } = turn, worn = new Set();
  return struck.flatMap(index => {
    if (worn.has(index)) return [];
    const cells = wholeOf(state, index);
    cells.forEach(cell => worn.add(cell));
    const { type, layers, kind } = state.blockers[index];
    for (const cell of cells) state.blockers[cell] = layers > 1 ? { ...state.blockers[cell], layers: layers - 1 } : null;
    if (BLOCKERS[type].spreads) turn.cutBack = true;
    if (BLOCKERS[type].bursts && layers === 1) turn.bursting.push({ index: cells[0], effect: type, cells: crossOf(state, cells), flights: [] });
    return [{ index, type, layers: layers - 1, ...(kind && { kind }), ...(cells.length > 1 && { cells }) }];
  });
}

function breakSeals(state, cells) {
  return cells.filter(({ index }) => state.seals[index]).map(({ index }) => ({ index, layers: --state.seals[index] }));
}

function countTowardsGoals(turn, cells, seals, blockers) {
  const kinds = new Set(cells.map(c => c.kind).filter(Boolean));
  for (const kind of kinds) progressGoals(turn, 'collect', kind, cells.filter(c => c.kind === kind).map(c => c.index));
  progressGoals(turn, 'seals', null, seals.map(s => s.index));
  progressGoals(turn, 'ghosts', null, blockers.filter(b => b.type === 'ghost').map(b => b.index));
}
