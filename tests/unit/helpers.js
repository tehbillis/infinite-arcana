// Boards drawn as text. Lower case letters are plain pieces, '.' is a gap, 'X'
// and 'x' a pair of mirrors
// and ' ' an empty cell.
// Specials are added by cell afterwards, and blockers, as a type or [type, kind]. `arrows` draws which way each cell
// flows; without it, everything falls. `tide`: whether it turns at a Full Moon.
import { newBlocker } from '../../js/core/blockers.js';
import { chartFlow, turnedFlow } from '../../js/core/flow.js';
import { createRng } from '../../js/core/rng.js';

export const LETTERS = { m: 'moon', c: 'crystal', p: 'potion', u: 'mushroom', a: 'candle', e: 'eye' };

export function draw(rows, { specials = {}, blockers = {}, seals = {}, familiars = [], goals = [], movesLeft = 50, seed = 1, moon = 0, moonDial = false, starScores = [1000, 2000], arrows = null, squares = false, tide = false } = {}) {
  const cols = rows[0].length;
  const marks = rows.flatMap(row => [...row]);
  const open = marks.map(m => !'.Xx'.includes(m)), mirrors = marks.includes('X') ? [{ into: marks.indexOf('X'), out: marks.indexOf('x') }] : [];
  const headings = arrows ? arrows.flatMap(row => [...row]) : marks.map(() => 'v');
  const pieces = marks.map((mark, i) => {
    if (!open[i] || mark === ' ') return null;
    if (familiars.includes(i)) return { id: i + 1, kind: null, special: null, familiar: 'cat' };
    const special = specials[i] || null;
    return { id: i + 1, kind: special ? null : LETTERS[mark], special, familiar: null };
  });
  const flow = chartFlow({ cols, rows: rows.length, open, headings, mirrors });
  return {
    cols, rows: rows.length, open, pieces, flow, ebb: tide ? turnedFlow({ cols, rows: rows.length, open, flow }) : null,
    kinds: Object.values(LETTERS), rng: createRng(seed).state(), nextId: marks.length + 1,
    blockers: marks.map((_, i) => (blockers[i] ? newBlocker(...[blockers[i]].flat()) : null)), seals: marks.map((_, i) => seals[i] || 0),
    goals: goals.map(goal => ({ kind: null, total: goal.left, ...goal })),
    status: 'playing', movesLeft, moves: 0, score: 0, starScores, stars: 0, moonDial, moon, squares,
  };
}

export const ofType = (events, type) => events.filter(e => e.type === type);
export const firstClear = events => ofType(events, 'cleared')[0];
export const clearedCells = event => event.cells.map(c => c.index).sort((a, b) => a - b);
export const madeSpecials = event => event.pieces.map(p => p.piece.special);
