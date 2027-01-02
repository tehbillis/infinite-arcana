import test from 'node:test';
import assert from 'node:assert/strict';
import { companyFor } from '../../js/economy/company.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';

const who = (owned, chosen, n) => companyFor({ familiars: { owned, chosen } }, n);

test('the chosen familiar leads, and the others take turns from level to level', () => {
  assert.deepEqual(who([], null, 50), []);
  assert.deepEqual(who(['highland'], 'highland', 50), ['highland']);
  assert.deepEqual(who(['bat', 'highland', 'otter'], 'highland', 50), ['highland', 'bat', 'otter']);
  assert.deepEqual(who(['bat', 'highland', 'otter'], 'highland', 51), ['highland', 'otter', 'bat']);
  assert.deepEqual(who(['bat', 'otter'], null, 50), ['bat', 'otter'], 'also when the cat and the owl are chosen');
  assert.deepEqual(who(['highland'], 'highland', 8), [], 'the teaching levels say “the cat”');
});

test('familiars are the first pieces made on a generated board, whatever gifts it has', () => {
  const withSome = Array.from({ length: 400 }, (_, i) => 11 + i).filter(n => level(n).layout.familiars.length);
  assert.ok(withSome.length > 20);
  for (const n of withSome) {
    for (const luck of [null, { pieces: ['comet', 'bomb', 'prism'] }]) {
      const ids = startLevel(level(n), 1, luck).pieces.filter(piece => piece?.familiar).map(piece => piece.id).sort((a, b) => a - b);
      assert.deepEqual(ids, ids.map((_, i) => i + 1), `level ${n}`);
    }
  }
});
