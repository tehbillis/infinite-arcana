// Boards drawn as text, one character to a cell.
import { KINDS } from '../config.js';
import { HEADINGS, chartFlow } from '../core/flow.js';

const BLOCKER_MARKS = { T: 'tombstone', B: 'thorns', C: 'shell', N: 'nightshade', L: 'lantern', G: 'ghost', D: 'gate' };
const SEAL_MARKS = { 1: 1, 2: 2 };
const KIND_MARKS = { m: 'moon', c: 'crystal', p: 'potion', u: 'mushroom', a: 'candle', e: 'eye' };
const PLAIN = '#', GAP = '.', FAMILIAR = 'F', DOWN = 'v';

// An arrow is a plain cell that says which way pieces leave it; pieces fall
// through the rest. A generated board has its marks laid over its arrows, so it
// passes the arrows on their own as `flowing`.
// placed: [{ at: [col, row], kind, special }] for pieces a lesson sets out, on
// top of whatever mark is there.
export function parseLayout(rows, placed = [], flowing = rows) {
  const cols = rows[0].length, marks = rows.flatMap(row => [...row]);
  const unknown = marks.find(m => !(m === PLAIN || m === GAP || m === FAMILIAR || HEADINGS[m] || BLOCKER_MARKS[m] || SEAL_MARKS[m] || KIND_MARKS[m]));
  if (unknown || rows.some(row => row.length !== cols)) throw new Error(`Bad layout: ${unknown || 'uneven rows'}`);
  const fixed = marks.map(m => (KIND_MARKS[m] ? { kind: KIND_MARKS[m], special: null } : null));
  for (const { at: [col, row], kind = null, special = null } of placed) fixed[row * cols + col] = { kind, special };
  const open = marks.map(m => m !== GAP), headings = flowing.flatMap(row => [...row]).map(m => (HEADINGS[m] ? m : DOWN));
  return {
    cols, rows: rows.length, open,
    flow: chartFlow({ cols, rows: rows.length, open, headings }),
    seals: marks.map(m => SEAL_MARKS[m] || 0),
    blockers: marks.map(m => BLOCKER_MARKS[m] || null),
    familiars: marks.flatMap((m, i) => (m === FAMILIAR ? [i] : [])),
    fixed,
  };
}

export const kindsUpTo = count => KINDS.slice(0, count);
