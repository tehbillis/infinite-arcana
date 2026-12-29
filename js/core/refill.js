// Gravity. Pieces run down their lanes as far as they can (flow.js). Past a
// blocker, where nothing can run, they slide in from the lane beside.
import { openCells } from './board.js';
import { isFree } from './blockers.js';
import { isCorner, mirrorsTo } from './flow.js';

const isEmpty = (board, i) => !board.pieces[i] && !board.blockers[i];

export function refill(turn, newPiece) {
  const { state, rng, events } = turn, { flow } = state;
  const journeys = new Map(); // by piece id: { id, piece, from, entrance, height, path }
  const entered = new Map(); // how many new pieces have come in at each entrance

  // `path` lists where a piece goes, with every corner and mirror on the way.
  const move = (piece, from, path) => {
    if (!journeys.has(piece.id)) journeys.set(piece.id, { id: piece.id, piece, from, path: [] });
    journeys.get(piece.id).path.push(...path);
    if (from !== null) state.pieces[from] = null;
    state.pieces[path.at(-1)] = piece;
  };

  function runLane(lane) {
    const wayTo = (start, end) => {
      const way = [];
      for (let at = start + 1; at <= end; at++) {
        const pair = mirrorsTo(flow, lane[at]);
        if (pair) way.push(pair.into, pair.out);
        if (at < end && isCorner(flow, lane[at])) way.push(lane[at]);
      }
      return [...way, lane[end]];
    };
    let free = []; // empty places ahead, furthest first
    for (let at = lane.length - 1; at >= 0; at--) {
      const i = lane[at];
      if (state.blockers[i]) free = [];
      else if (!state.pieces[i]) free.push(at);
      else if (free.length) {
        move(state.pieces[i], i, wayTo(at, free.shift()));
        free.push(at);
      }
    }
    const [entrance] = lane;
    for (const to of free) { // open all the way back to the entrance
      const piece = newPiece(rng.pick(state.kinds)), height = (entered.get(entrance) || 0) + 1;
      entered.set(entrance, height);
      move(piece, null, wayTo(0, to));
      Object.assign(journeys.get(piece.id), { entrance, height });
    }
  }

  // One piece slides into a cell that nothing can run into.
  function slideOne() {
    for (const to of openCells(state)) {
      if (!isEmpty(state, to)) continue;
      const from = flow.slides[to].find(i => isFree(state, i));
      if (from === undefined) continue;
      move(state.pieces[from], from, [to]);
      return true;
    }
    return false;
  }

  do flow.lanes.forEach(runLane);
  while (slideOne());

  const all = [...journeys.values()];
  const falls = all.filter(j => j.from !== null).map(({ id, from, path }) => ({ id, from, path }));
  const spawns = all.filter(j => j.from === null).map(({ piece, entrance, height, path }) => ({ piece, entrance, height, path }));
  if (falls.length) events.push({ type: 'fell', falls });
  if (spawns.length) events.push({ type: 'spawned', pieces: spawns });
}
