// Boards drawn as text, one character to a cell.
import { KINDS } from '../config.js';

const BLOCKER_MARKS = { T: 'tombstone', B: 'thorns', C: 'shell', N: 'nightshade' };
const SEAL_MARKS = { 1: 1, 2: 2 };
const KIND_MARKS = { m: 'moon', c: 'crystal', p: 'potion', u: 'mushroom', a: 'candle', e: 'eye' };
const PLAIN = '#', GAP = '.', FAMILIAR = 'F';

// specials: [{ at: [col, row], special, kind }] for lessons that start with some.
export function parseLayout(rows, specials = []) {
  const cols = rows[0].length, marks = rows.flatMap(row => [...row]);
  const unknown = marks.find(m => !(m === PLAIN || m === GAP || m === FAMILIAR || BLOCKER_MARKS[m] || SEAL_MARKS[m] || KIND_MARKS[m]));
  if (unknown || rows.some(row => row.length !== cols)) throw new Error(`Bad layout: ${unknown || 'uneven rows'}`);
  const fixed = marks.map(m => (KIND_MARKS[m] ? { kind: KIND_MARKS[m], special: null } : null));
  for (const { at: [col, row], special, kind = null } of specials) fixed[row * cols + col] = { kind, special };
  return {
    cols, rows: rows.length,
    open: marks.map(m => m !== GAP),
    seals: marks.map(m => SEAL_MARKS[m] || 0),
    blockers: marks.map(m => BLOCKER_MARKS[m] || null),
    familiars: marks.flatMap((m, i) => (m === FAMILIAR ? [i] : [])),
    fixed,
  };
}

export const kindsUpTo = count => KINDS.slice(0, count);
