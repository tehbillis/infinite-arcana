// The things that get in the way. Each is one row of data:
// layers: how many hits it takes. holds: it keeps a piece inside it.
// matches: the held piece can still be matched where it is, which is what
// breaks it; the others break when a match is made beside them.
// coloured: it has a kind, and only a match of that kind breaks it from beside.
// drifts: it moves to a cell beside it after every move (ghosts.js).
// moonlit: nothing breaks it, but a Full Moon opens it (gates.js).
export const BLOCKERS = {
  thorns: { layers: 1, holds: true, matches: true },
  shell: { layers: 2, holds: true, matches: false },
  tombstone: { layers: 1, holds: false, matches: false },
  nightshade: { layers: 1, holds: false, matches: false, spreads: true },
  lantern: { layers: 1, holds: false, matches: false, coloured: true },
  ghost: { layers: 1, holds: false, matches: false, drifts: true },
  gate: { layers: 1, holds: false, matches: false, moonlit: true },
};

export const newBlocker = (type, kind = null) => ({ type, layers: BLOCKERS[type].layers, ...(kind && { kind }) });

// Whether anything but the moon can break a blocker.
export const canBreak = blocker => !!blocker && !BLOCKERS[blocker.type].moonlit;

// Whether a match beside a blocker reaches it. A blast always does, if it can be broken.
export const answersTo = (blocker, kind) => canBreak(blocker) && (!BLOCKERS[blocker.type].coloured || blocker.kind === kind);

// The kind of piece that can be matched in a cell, or null.
export function kindAt(board, i) {
  const blocker = board.blockers[i];
  if (blocker && !BLOCKERS[blocker.type].matches) return null;
  return board.pieces[i]?.kind || null;
}

// A piece that can be swapped and can fall.
export const isFree = (board, i) => !!board.pieces[i] && !board.blockers[i];

// A piece with nothing special about it, safe to turn into something else.
export const isPlain = (board, i) => isFree(board, i) && !!board.pieces[i].kind && !board.pieces[i].special;
