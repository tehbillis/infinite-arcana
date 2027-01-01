import test from 'node:test';
import assert from 'node:assert/strict';
import { IDLE } from '../../js/config.js';
import { momentAt } from '../../js/view/idleTime.js';

test('each special piece has its moment again and again, and several take turns', () => {
  const startOf = id => { for (let age = 0; ; age += 50) if (momentAt(age, id) !== null) return age; };
  for (const id of [1, 7, 40, 311]) {
    const start = startOf(id);
    assert.ok(start >= IDLE.first && start <= IDLE.first + IDLE.spread + 50, `piece ${id} waits ${start}`);
    assert.equal(momentAt(start + IDLE.lasts + 50, id), null, 'then it is still');
    assert.ok(momentAt(start + IDLE.every, id) !== null, 'until next time');
  }
  assert.ok(Math.abs(startOf(1) - startOf(2)) > 1000);
});
