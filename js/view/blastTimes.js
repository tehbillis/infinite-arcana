// When each cell of a clearing goes, in milliseconds: matches at once, then
// each blast after a short fuse, spreading outwards from its centre.
import { FEEL } from '../config.js';

const distance = (a, b, cols) => Math.hypot((a % cols) - (b % cols), Math.floor(a / cols) - Math.floor(b / cols));

export function blastTimes({ cells, blasts }, cols) {
  const cellTimes = new Map(), blastStarts = [];
  const inBlast = new Set(blasts.flatMap(blast => blast.cells));
  for (const { index } of cells) if (!inBlast.has(index)) cellTimes.set(index, 0);

  let together = 0; // blasts set off at the same moment go off in quick succession
  for (const { index, cells: reached } of blasts) {
    const caught = cellTimes.get(index) ?? 0;
    const stagger = caught === 0 ? Math.min(FEEL.blastStaggerMax, together++ * FEEL.blastStagger) : 0;
    const start = caught + FEEL.fuse + stagger;
    blastStarts.push(start);
    for (const cell of reached) {
      const at = start + distance(index, cell, cols) * FEEL.blastSpread;
      cellTimes.set(cell, Math.min(at, cellTimes.get(cell) ?? Infinity));
    }
  }
  // A special stays on the board until it goes off.
  blasts.forEach(({ index }, n) => cellTimes.set(index, blastStarts[n]));
  return { cellTimes, blastStarts };
}
