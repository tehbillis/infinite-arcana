import test from 'node:test';
import assert from 'node:assert/strict';
import { blastTimes } from '../../js/view/blastTimes.js';
import { FEEL } from '../../js/config.js';

const cell = index => ({ index });

test('matches go at once, and blasts spread outwards after a fuse', () => {
  const { cellTimes, blastStarts } = blastTimes({ cells: [0, 1, 2, 5, 6].map(cell), blasts: [{ index: 2, cells: [2, 5, 6] }] }, 10);
  assert.equal(cellTimes.get(0), 0);
  assert.equal(blastStarts[0], FEEL.fuse);
  assert.equal(cellTimes.get(2), FEEL.fuse, 'the special itself stays until it goes off');
  assert.ok(cellTimes.get(5) < cellTimes.get(6));
});

test('a special set off by another waits for the blast to reach it', () => {
  const { blastStarts } = blastTimes({ cells: [0, 3, 13].map(cell), blasts: [{ index: 0, cells: [0, 3] }, { index: 3, cells: [3, 13] }] }, 10);
  assert.equal(blastStarts[1], FEEL.fuse + 3 * FEEL.blastSpread + FEEL.fuse);
});
