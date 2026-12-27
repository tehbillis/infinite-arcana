// Boards drawn as text. Lower case letters are plain pieces, '.' is a gap.
// Specials are added by cell afterwards.
import { createRng } from '../../js/core/rng.js';

export const LETTERS = { m: 'moon', c: 'crystal', p: 'potion', u: 'mushroom', a: 'candle', e: 'eye' };

export function draw(rows, { specials = {}, seed = 1, moves = 0, moonDial = false } = {}) {
  const cols = rows[0].length;
  const marks = rows.flatMap(row => [...row]);
  const pieces = marks.map((mark, i) => {
    if (mark === '.') return null;
    const special = specials[i] || null;
    return { id: i + 1, kind: special === 'prism' ? null : LETTERS[mark], special };
  });
  return {
    cols, rows: rows.length, open: marks.map(m => m !== '.'), pieces,
    kinds: Object.values(LETTERS), moonDial, rng: createRng(seed).state(), nextId: marks.length + 1, moves, score: 0,
  };
}

export const ofType = (events, type) => events.filter(e => e.type === type);
export const firstClear = events => ofType(events, 'cleared')[0];
export const clearedCells = event => event.cells.map(c => c.index).sort((a, b) => a - b);
export const madeSpecials = event => event.pieces.map(p => p.piece.special);
