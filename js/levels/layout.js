// Boards drawn as text, one character to a cell.
import { KINDS } from '../config.js';
import { HEADINGS, chartFlow, turnedFlow } from '../core/flow.js';

const BLOCKER_MARKS = { T: 'tombstone', B: 'thorns', C: 'shell', N: 'nightshade', L: 'lantern', G: 'ghost', D: 'gate', P: 'pot' };
const SEAL_MARKS = { 1: 1, 2: 2 };
const KIND_MARKS = { m: 'moon', c: 'crystal', p: 'potion', u: 'mushroom', a: 'candle', e: 'eye' };
const PLAIN = '#', GAP = '.', FAMILIAR = 'F', DOWN = 'v';
const MIRRORS = ['X', 'Y', 'Z', 'W']; // a capital takes pieces in, and its small letter lets them out

// An arrow is a plain cell that says which way pieces leave it; pieces fall
// through the rest. A generated board has its marks laid over its arrows, so it
// passes the arrows on their own as `flowing`. Mirrors stand in gaps.
// placed: [{ at: [col, row], kind, special }] for pieces a lesson sets out, on
// top of whatever mark is there.
export function parseLayout(rows, placed = [], flowing = rows) {
  const cols = rows[0].length, marks = rows.flatMap(row => [...row]);
  const isGap = m => m === GAP || MIRRORS.includes(m.toUpperCase());
  const unknown = marks.find(m => !(m === PLAIN || isGap(m) || m === FAMILIAR || HEADINGS[m] || BLOCKER_MARKS[m] || SEAL_MARKS[m] || KIND_MARKS[m]));
  if (unknown || rows.some(row => row.length !== cols)) throw new Error(`Bad layout: ${unknown || 'uneven rows'}`);
  const fixed = marks.map(m => (KIND_MARKS[m] ? { kind: KIND_MARKS[m], special: null } : null));
  for (const { at: [col, row], kind = null, special = null } of placed) fixed[row * cols + col] = { kind, special };
  const open = marks.map(m => !isGap(m)), headings = flowing.flatMap(row => [...row]).map(m => (HEADINGS[m] ? m : DOWN));
  return {
    cols, rows: rows.length, open,
    flow: chartFlow({ cols, rows: rows.length, open, headings, mirrors: mirrorsIn(marks) }), ebb: null,
    seals: marks.map(m => SEAL_MARKS[m] || 0),
    blockers: marks.map(m => BLOCKER_MARKS[m] || null),
    familiars: marks.flatMap((m, i) => (m === FAMILIAR ? [i] : [])),
    fixed,
  };
}

// A layout on which the tide turns at each Full Moon.
export const tidal = layout => ({ ...layout, ebb: turnedFlow(layout) });

function mirrorsIn(marks) {
  const pairs = MIRRORS.map(m => ({ into: marks.indexOf(m), out: marks.indexOf(m.toLowerCase()) })).filter(({ into, out }) => into >= 0 || out >= 0);
  if (pairs.some(({ into, out }) => into < 0 || out < 0)) throw new Error('Bad layout: a mirror on its own');
  return pairs;
}

export const kindsUpTo = count => KINDS.slice(0, count);
