// The rules of the game as one pure function: play(state, action) returns the
// new state and the ordered events that led to it. The renderer plays those
// events back; it never decides anything.
import { FINALE, SCORE } from '../config.js';
import { areNeighbours, besides, colOf, openCells, rowOf, swapped } from './board.js';
import { BLOCKERS, canBreak, cornersOf, isFree, isPlain, newBlocker } from './blockers.js';
import { blastFrom, clearPieces, clearingOf, hitsOn } from './clearing.js';
import { dealPieces, reshufflePieces } from './deal.js';
import { drift } from './ghosts.js';
import { openGates } from './gates.js';
import { allGoalsMet, familiarsHome, openGoals, progressGoals } from './goals.js';
import { findGroups, groupsMade } from './matching.js';
import { isFullMoon, moonPhase, movesToFullMoon } from './moon.js';
import { canSetOff, hasLegalMove, isLegalSwap, isSpecialSwap } from './moves.js';
import { creep } from './nightshade.js';
import { refill } from './refill.js';
import { createRng, hash } from './rng.js';
import { PAIRINGS, cellsOfKind, commonestKind, pairingName, specialFor, specialSpot } from './specials.js';

// Raise this whenever the same actions could play out differently. A saved
// level from older rules can't be picked up again.
export const RULES = 10;

const FAMILIARS = ['cat', 'owl'], COMETS = ['cometRow', 'cometCol'];

// layout: { cols, rows, open, flow, seals, blockers, familiars, fixed }, where
// blockers holds types, familiars is a list of cells, and fixed holds pieces
// a lesson has placed, as { kind, special }, or the colour of a lantern there.
export function createGame({ layout, kinds, boardSeed, fallSeed, goals = [], moveLimit = Infinity, starScores = [0, 0], moonDial = true, moonStart = 0, squares = false }) {
  let nextId = 1;
  const makePiece = (kind, familiar = null, special = null) => ({ id: nextId++, kind, special, familiar });
  const colours = createRng(hash(`colours ${boardSeed}`)); // apart from the deal, which stays as it was
  const colourFor = (type, i) => (BLOCKERS[type].coloured ? layout.fixed[i]?.kind || colours.pick(kinds) : null);
  const corners = cornersOf(layout.blockers, layout.cols);
  const board = {
    cols: layout.cols, rows: layout.rows, open: layout.open, flow: layout.flow, ebb: layout.ebb, kinds, squares,
    seals: layout.seals,
    blockers: layout.blockers.map((type, i) => type && newBlocker(type, colourFor(type, i), corners.get(i))),
    pieces: layout.fixed.map((piece, i) => (piece && !BLOCKERS[layout.blockers[i]]?.coloured ? makePiece(piece.kind, null, piece.special) : null)),
  };
  layout.familiars.forEach((cell, n) => { board.pieces[cell] = makePiece(null, FAMILIARS[n % FAMILIARS.length]); });
  board.pieces = dealPieces(board, createRng(boardSeed), makePiece);
  return {
    ...board, goals: openGoals(goals, board), status: 'playing', movesLeft: moveLimit, moves: 0, score: 0,
    starScores, stars: 0, moonDial, moon: moonStart, rng: createRng(fallSeed).state(), nextId,
  };
}

const ACTIONS = { swap: playSwap, setOff: playSetOff, athame: playAthame, broom: playBroom, cauldron: playCauldron, moonCharm: playMoonCharm, wands: playWands, moreMoves: playMoreMoves, opening: playOpening };

export function play(state, action) {
  const run = ACTIONS[action.type];
  if (!run) throw new Error(`Unknown action: ${action.type}`);
  return run(state, action);
}

const reject = (state, action) => ({ state, events: [{ type: 'rejected', ...('b' in action && { a: action.a, b: action.b }) }] });

// A turn's working copy. Its lists are fresh, so nothing in `state` changes.
function beginTurn(state) {
  return {
    state: { ...state, pieces: state.pieces.slice(), blockers: state.blockers.slice(), seals: state.seals.slice() },
    rng: createRng(state.rng),
    events: [],
    cutBack: false, // whether any nightshade was cleared
    bursting: [], // the blasts of pots that have just been filled
    moonBefore: state.moon,
  };
}

const newPiece = (turn, kind, special = null) => ({ id: turn.state.nextId++, kind, special, familiar: null });

// ---- Actions ----

// Counts a move and turns the moon. Returns whether the move is made under a Full Moon.
function spendMove({ state, events }) {
  const blessed = state.moonDial && isFullMoon(state.moon);
  state.moves++;
  state.movesLeft--;
  if (state.moonDial) {
    state.moon++;
    events.push({ type: 'moonTurned', phase: moonPhase(state.moon), wasFull: blessed });
  }
  return blessed;
}

function playSwap(state, action) {
  const { a, b } = action;
  if (state.status !== 'playing' || !isLegalSwap(state, a, b)) return reject(state, action);
  const turn = beginTurn(state), next = turn.state;
  next.pieces = swapped(state.pieces, a, b);
  turn.events.push({ type: 'swapped', a, b });
  const blessed = spendMove(turn);
  const first = isSpecialSwap(next, a, b) ? specialSwap(turn, a, b, blessed) : matchClearing(turn, groupsMade(next, [b, a]), { moved: [b, a], blessed });
  cascade(turn, first);
  return finishTurn(turn, { isMove: true });
}

// A special piece goes off where it stands.
function playSetOff(state, action) {
  const { at } = action;
  if (state.status !== 'playing' || !canSetOff(state, at)) return reject(state, action);
  const turn = beginTurn(state);
  turn.events.push({ type: 'setOff', at });
  spendMove(turn);
  cascade(turn, clearingOf({ hits: hitsOn([at]) }));
  return finishTurn(turn, { isMove: true });
}

// Removes any one piece, or one layer of a blocker.
function playAthame(state, action) {
  const { at } = action;
  if (state.status !== 'playing' || state.pieces[at]?.familiar || !(state.pieces[at] || canBreak(state.blockers[at]))) return reject(state, action);
  const turn = beginTurn(state);
  turn.events.push({ type: 'powerup', power: 'athame', at });
  cascade(turn, clearingOf({ hits: hitsOn([at]) }));
  return finishTurn(turn, { isMove: false });
}

// Sweeps a row, or with `down` a column.
function playBroom(state, action) {
  const { at, down = false } = action, line = down ? colOf : rowOf;
  if (state.status !== 'playing' || !state.open[at]) return reject(state, action);
  const turn = beginTurn(state);
  const cells = openCells(state).filter(i => line(state, i) === line(state, at));
  turn.events.push({ type: 'powerup', power: 'broom', at });
  cascade(turn, clearingOf({ blasts: [{ index: cells[0], effect: down ? 'broomDown' : 'broom', cells, flights: [] }] }));
  return finishTurn(turn, { isMove: false });
}

function playCauldron(state, action) {
  if (state.status !== 'playing') return reject(state, action);
  const turn = beginTurn(state);
  turn.events.push({ type: 'powerup', power: 'cauldron' });
  reshuffle(turn);
  return finishTurn(turn, { isMove: false });
}

// Turns the moon dial on to the Full Moon, for the next move.
function playMoonCharm(state, action) {
  if (state.status !== 'playing' || !state.moonDial || isFullMoon(state.moon)) return reject(state, action);
  const turn = beginTurn(state), next = turn.state;
  next.moon += movesToFullMoon(next.moon);
  turn.events.push({ type: 'powerup', power: 'moonCharm' }, { type: 'moonTurned', phase: moonPhase(next.moon), wasFull: false });
  return finishTurn(turn, { isMove: false });
}

// Swaps any two neighbours, match or no match. The moon takes no notice. A
// special piece only moves, to be set off later; two of them still combine.
function playWands(state, action) {
  const { a, b } = action, able = state.status === 'playing' && [a, b].every(i => isFree(state, i)) && areNeighbours(state, a, b);
  if (!able || (isPlain(state, a) && isPlain(state, b) && state.pieces[a].kind === state.pieces[b].kind)) return reject(state, action);
  const turn = beginTurn(state), next = turn.state;
  next.pieces = swapped(state.pieces, a, b);
  turn.events.push({ type: 'powerup', power: 'wands' }, { type: 'swapped', a, b });
  const both = next.pieces[a].special && next.pieces[b].special;
  let first = both ? specialSwap(turn, a, b, false) : matchClearing(turn, groupsMade(next, [b, a]), { moved: [b, a] });
  if (!first && familiarsHome(next).length) { // one was swapped right to its door
    dropAndWelcome(turn);
    first = matchClearing(turn, findGroups(next));
  }
  cascade(turn, first);
  return finishTurn(turn, { isMove: false });
}

// Special pieces bought on the level's card, before the first move. gifts:
// 'comet', 'bomb' or 'prism'. The pieces they take the place of don't count as gathered.
function playOpening(state, action) {
  if (state.status !== 'playing' || state.moves) return reject(state, action);
  const turn = beginTurn(state), { pieces } = turn.state;
  const cells = turn.rng.shuffle(openCells(state).filter(i => isPlain(state, i) && besides(state, i).some(j => isFree(state, j) && !state.pieces[j].familiar)));
  const placed = action.gifts.slice(0, cells.length).map((gift, n) => ({ index: cells[n], piece: { ...pieces[cells[n]], kind: null, special: gift === 'comet' ? turn.rng.pick(COMETS) : gift } }));
  for (const { index, piece } of placed) pieces[index] = piece;
  turn.events.push({ type: 'gifted', pieces: placed });
  return finishTurn(turn, { isMove: false });
}

// Bought after losing, to keep going.
function playMoreMoves(state, action) {
  if (state.status !== 'lost') return reject(state, action);
  return { state: { ...state, status: 'playing', movesLeft: action.count }, events: [{ type: 'movesAdded', count: action.count }, { type: 'settled' }] };
}

// ---- How a turn plays out ----

// Clear, fall and match again until nothing more happens.
function cascade(turn, first) {
  let clearing = first;
  for (let step = 1; clearing; step++) {
    clearPieces(turn, clearing, step);
    while (turn.bursting.length) clearPieces(turn, clearingOf({ blasts: turn.bursting.splice(0) }), step); // which may fill another pot
    dropAndWelcome(turn);
    clearing = matchClearing(turn, findGroups(turn.state));
  }
}

// Pieces flow on, and any familiar that reaches the end of its lane goes home.
function dropAndWelcome(turn) {
  const { state, events } = turn;
  for (;;) {
    refill(turn, kind => newPiece(turn, kind));
    const home = familiarsHome(state);
    if (!home.length) return;
    events.push({ type: 'wentHome', familiars: home.map(index => ({ index, piece: state.pieces[index] })) });
    for (const index of home) state.pieces[index] = null;
    progressGoals(turn, 'familiars', null, home);
  }
}

// After the board itself has changed: pieces run into what has opened up, and
// any matches they make are cleared.
function comeToRest(turn) {
  dropAndWelcome(turn);
  cascade(turn, matchClearing(turn, findGroups(turn.state)));
}

function finishTurn(turn, { isMove }) {
  const { state, events } = turn, isWon = () => state.goals.length > 0 && allGoalsMet(state);
  if (!isWon() && openGates(turn)) comeToRest(turn); // before the tide turns, or they would shut out what comes in
  if (isMove && !isWon()) {
    creep(turn);
    if (drift(turn)) comeToRest(turn);
  }
  if (!isWon() && state.ebb && state.moon !== turn.moonBefore && isFullMoon(state.moon)) turnTide(turn);
  if (isWon()) win(turn);
  else {
    if (state.movesLeft <= 0) {
      state.status = 'lost';
      events.push({ type: 'lost' });
    }
    if (!hasLegalMove(state)) reshuffle(turn);
  }
  state.rng = turn.rng.state();
  events.push({ type: 'settled' });
  return { state, events };
}

// From now on everything flows the other way. Gaps that nothing could reach
// before may fill now.
function turnTide(turn) {
  const { state, events } = turn;
  [state.flow, state.ebb] = [state.ebb, state.flow];
  events.push({ type: 'tideTurned' });
  comeToRest(turn);
}

function reshuffle(turn) {
  const { state, rng, events } = turn;
  state.pieces = reshufflePieces(state, rng, kind => newPiece(turn, kind));
  events.push({ type: 'shuffled', pieces: state.pieces.flatMap((piece, index) => (piece ? [{ index, piece }] : [])) });
}

// Leftover moves earn points and turn into specials, and every special on the
// board goes off.
function win(turn) {
  const { state, rng, events } = turn;
  const points = state.movesLeft * SCORE.spareMove;
  state.status = 'won';
  state.score += points;
  events.push({ type: 'won', movesLeft: state.movesLeft, points });
  const plain = rng.shuffle(openCells(state).filter(i => isPlain(state, i)));
  const chosen = plain.slice(0, Math.min(state.movesLeft, FINALE.maxSpecials));
  if (chosen.length) transform(turn, chosen, ['cometRow', 'cometCol', 'bomb']);

  for (let round = 0; round < FINALE.maxRounds; round++) {
    const specials = openCells(state).filter(i => state.pieces[i]?.special && isFree(state, i));
    if (!specials.length) break;
    cascade(turn, clearingOf({ hits: hitsOn(specials) }));
  }
  state.stars = 1 + state.starScores.filter(score => state.score >= score).length;
}

function transform(turn, cells, choices) {
  const { state, rng, events } = turn;
  const pieces = cells.map(index => {
    const { kind, ...piece } = state.pieces[index];
    return { index, was: kind, piece: { ...piece, kind: null, special: rng.pick(choices) } };
  });
  for (const { index, piece } of pieces) state.pieces[index] = piece;
  events.push({ type: 'transformed', pieces });
  // They stop being that kind here, so this is where they count as gathered.
  for (const kind of new Set(pieces.map(p => p.was))) progressGoals(turn, 'collect', kind, pieces.filter(p => p.was === kind).map(p => p.index));
}

// ---- What starts a clearing ----

function matchClearing(turn, groups, { moved = [], blessed = false } = {}) {
  if (!groups.length) return null;
  const hits = [], made = [];
  for (const group of groups) {
    const byPlayer = moved.some(i => group.cells.includes(i));
    const special = specialFor(group, blessed && byPlayer);
    const into = special ? specialSpot(group, moved) : null;
    if (special) made.push({ index: into, piece: newPiece(turn, null, special) });
    hits.push(...group.cells.map(index => ({ index, into })));
  }
  return clearingOf({ hits, made, matched: hits.map(hit => hit.index) });
}

function specialSwap(turn, a, b, blessed) {
  const { state } = turn;
  const one = state.pieces[a], two = state.pieces[b];
  const hits = hitsOn([a, b]), spent = new Set([one.id, two.id]);
  const blast = (effect, cells) => clearingOf({ hits, spent, blasts: [{ index: b, effect, cells, flights: [] }] });

  if (!one.special || !two.special) {
    const at = one.special ? a : b, { special } = state.pieces[at];
    if (special === 'prism') return blast('prism', cellsOfKind(state, one.kind || two.kind));
    // It goes off where it lands, along with any match the other piece made.
    const match = matchClearing(turn, groupsMade(state, [a, b]), { moved: [a, b], blessed }) || clearingOf({});
    return { ...match, hits: [...match.hits, ...hitsOn([at])] };
  }

  const name = pairingName(one.special, two.special), pairing = PAIRINGS[name];
  if (pairing.area) {
    const carries = pairing.carries ? [one, two].find(piece => piece.special !== 'raven').special : null;
    return { ...clearingOf({ hits, spent }), blasts: [blastFrom(turn, b, name, pairing, { taken: [a, b], carries })] };
  }

  // A Prism with any other: the commonest kind all turn, then all go off.
  const cells = cellsOfKind(state, commonestKind(state));
  transform(turn, cells, pairing.become);
  const prism = one.special === 'prism' ? one : two;
  return clearingOf({ hits: [...hits, ...hitsOn(cells)], spent: new Set([prism.id]) });
}
