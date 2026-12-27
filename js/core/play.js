// The rules of the game as one pure function: play(state, action) returns the
// new state and the ordered events that led to it. The renderer plays those
// events back; it never decides anything.
import { SCORE } from '../config.js';
import { colOf, dropPieces, swapped } from './board.js';
import { dealPieces, reshufflePieces } from './deal.js';
import { findGroups } from './matching.js';
import { isFullMoon, moonPhase } from './moon.js';
import { hasLegalMove, isLegalSwap, isSpecialSwap } from './moves.js';
import { createRng } from './rng.js';
import { PAIRINGS, SPECIALS, cellsOfKind, pairingName, specialFor, specialSpot } from './specials.js';

export function createGame({ shape, kinds, seed, moonDial = true }) {
  const rng = createRng(seed);
  let nextId = 1;
  const pieces = dealPieces(shape, kinds, rng, kind => ({ id: nextId++, kind, special: null }));
  return { ...shape, pieces, kinds, moonDial, rng: rng.state(), nextId, moves: 0, score: 0 };
}

const ACTIONS = { swap: playSwap };

export function play(state, action) {
  const run = ACTIONS[action.type];
  if (!run) throw new Error(`Unknown action: ${action.type}`);
  return run(state, action);
}

function playSwap(state, { a, b }) {
  if (!isLegalSwap(state, a, b)) return { state, events: [{ type: 'rejected', a, b }] };

  // A working copy: only this turn's own fields are reassigned, and the lists
  // and pieces inside `state` are never written to.
  const turn = { ...state, pieces: swapped(state.pieces, a, b), moves: state.moves + 1 };
  const rng = createRng(state.rng);
  const events = [{ type: 'swapped', a, b }];

  const blessed = state.moonDial && isFullMoon(state.moves);
  if (state.moonDial) events.push({ type: 'moonTurned', phase: moonPhase(turn.moves), wasFull: blessed });

  let clearing = isSpecialSwap(turn, a, b)
    ? specialSwap(turn, a, b, rng, events)
    : matchClearing(turn, findGroups(turn), { moved: [b, a], blessed });
  for (let step = 1; clearing; step++) {
    clearPieces(turn, clearing, step, events);
    refill(turn, rng, events);
    const groups = findGroups(turn);
    clearing = groups.length ? matchClearing(turn, groups) : null;
  }

  if (!hasLegalMove(turn)) {
    turn.pieces = reshufflePieces(turn, turn.kinds, rng, kind => newPiece(turn, kind));
    events.push({ type: 'shuffled', pieces: placed(turn.pieces) });
  }
  turn.rng = rng.state();
  events.push({ type: 'settled' });
  return { state: turn, events };
}

const newPiece = (turn, kind, special = null) => ({ id: turn.nextId++, kind, special });
const placed = pieces => pieces.flatMap((piece, index) => (piece ? [{ index, piece }] : []));

// A "clearing" is what starts one step of a cascade:
// hits: cells to clear, each with the cell it gathers `into`, if any
// blasts: explosions already under way, as { index, effect, cells }
// spent: ids of specials whose own effect has been used by a swap
// made: new specials to leave behind

function matchClearing(turn, groups, { moved = [], blessed = false } = {}) {
  const hits = [], made = [];
  for (const group of groups) {
    const byPlayer = moved.some(i => group.cells.includes(i));
    const special = specialFor(group, blessed && byPlayer);
    const into = special ? specialSpot(group, moved) : null;
    if (special) made.push({ index: into, piece: newPiece(turn, special === 'prism' ? null : group.kind, special) });
    hits.push(...group.cells.map(index => ({ index, into })));
  }
  return { hits, made, blasts: [], spent: new Set() };
}

function specialSwap(turn, a, b, rng, events) {
  const one = turn.pieces[a], two = turn.pieces[b];
  const hits = [a, b].map(index => ({ index, into: null }));
  const spent = new Set([one.id, two.id]);
  const blast = (effect, cells) => ({ hits, made: [], spent, blasts: [{ index: b, effect, cells }] });

  if (!one.special || !two.special) return blast('prism', cellsOfKind(turn, one.kind || two.kind));

  const name = pairingName(one.special, two.special);
  const pairing = PAIRINGS[name];
  if (pairing.area) return blast(name, pairing.area(turn, b));

  // A Prism with a Comet or Moon Bomb: the partner's kind all turn, then all go off.
  const kind = one.kind || two.kind;
  const turned = cellsOfKind(turn, kind).map(index => {
    const piece = turn.pieces[index];
    return { index, piece: piece.special ? piece : { ...piece, special: rng.pick(pairing.become) } };
  });
  turn.pieces = turn.pieces.slice();
  for (const { index, piece } of turned) turn.pieces[index] = piece;
  events.push({ type: 'transformed', pieces: turned });
  const prism = one.special === 'prism' ? one : two;
  return { hits: [...hits, ...turned.map(({ index }) => ({ index, into: null }))], made: [], blasts: [], spent: new Set([prism.id]) };
}

// Clear what was hit. A special caught in it goes off too, and so on.
function clearPieces(turn, { hits, made, blasts: opening, spent }, step, events) {
  const cleared = new Map(), blasts = [...opening];
  const queue = [...hits, ...opening.flatMap(blast => blast.cells.map(index => ({ index, into: null })))];
  for (const { index, into } of queue) { // grows as specials go off
    const piece = turn.pieces[index];
    if (!piece || cleared.has(index)) continue;
    cleared.set(index, { index, id: piece.id, kind: piece.kind, into });
    if (!piece.special || spent.has(piece.id)) continue;
    const cells = SPECIALS[piece.special].area(turn, index);
    blasts.push({ index, effect: piece.special, cells });
    queue.push(...cells.map(cell => ({ index: cell, into: null })));
  }

  turn.pieces = turn.pieces.map((piece, i) => (cleared.has(i) ? null : piece));
  for (const { index, piece } of made) turn.pieces[index] = piece;
  const points = cleared.size * SCORE.piece * step;
  turn.score += points;
  events.push({ type: 'cleared', step, cells: [...cleared.values()], blasts, points });
  if (made.length) events.push({ type: 'made', pieces: made });
}

function refill(turn, rng, events) {
  const { pieces, falls, empty } = dropPieces(turn);
  const above = new Map(); // how many have dropped into each column so far
  const spawned = empty.map(to => {
    const col = colOf(turn, to), height = (above.get(col) || 0) + 1;
    above.set(col, height);
    pieces[to] = newPiece(turn, rng.pick(turn.kinds));
    return { piece: pieces[to], to, height };
  });
  turn.pieces = pieces;
  events.push({ type: 'fell', falls }, { type: 'spawned', pieces: spawned });
}
