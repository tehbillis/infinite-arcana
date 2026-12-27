// Boards drawn as text. Lower case letters are plain pieces, '.' is a gap
// and ' ' an empty cell.
// Specials are added by cell afterwards.
import { newBlocker } from '../../js/core/blockers.js';
import { createRng } from '../../js/core/rng.js';

export const LETTERS = { m: 'moon', c: 'crystal', p: 'potion', u: 'mushroom', a: 'candle', e: 'eye' };

export function draw(rows, { specials = {}, blockers = {}, seals = {}, familiars = [], goals = [], movesLeft = 50, seed = 1, moon = 0, moonDial = false, starScores = [1000, 2000] } = {}) {
  const cols = rows[0].length;
  const marks = rows.flatMap(row => [...row]);
  const pieces = marks.map((mark, i) => {
    if (mark === '.' || mark === ' ') return null;
    if (familiars.includes(i)) return { id: i + 1, kind: null, special: null, familiar: 'cat' };
    const special = specials[i] || null;
    return { id: i + 1, kind: special === 'prism' ? null : LETTERS[mark], special, familiar: null };
  });
  return {
    cols, rows: rows.length, open: marks.map(m => m !== '.'), pieces,
    kinds: Object.values(LETTERS), rng: createRng(seed).state(), nextId: marks.length + 1,
    blockers: marks.map((_, i) => (blockers[i] ? newBlocker(blockers[i]) : null)), seals: marks.map((_, i) => seals[i] || 0),
    goals: goals.map(goal => ({ kind: null, total: goal.left, ...goal })),
    status: 'playing', movesLeft, moves: 0, score: 0, starScores, stars: 0, moonDial, moon,
  };
}

export const ofType = (events, type) => events.filter(e => e.type === type);
export const firstClear = events => ofType(events, 'cleared')[0];
export const clearedCells = event => event.cells.map(c => c.index).sort((a, b) => a - b);
export const madeSpecials = event => event.pieces.map(p => p.piece.special);
