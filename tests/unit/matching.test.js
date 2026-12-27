import test from 'node:test';
import assert from 'node:assert/strict';
import { findGroups } from '../../js/core/matching.js';
import { specialFor } from '../../js/core/specials.js';
import { draw } from './helpers.js';

const earned = rows => findGroups(draw(rows)).map(g => specialFor(g, false));

test('three in a row or column match, two do not', () => {
  assert.equal(findGroups(draw(['mmm', 'cpc'])).length, 1);
  assert.equal(findGroups(draw(['mc', 'mp', 'mc'])).length, 1);
  assert.equal(findGroups(draw(['mmc', 'cpc'])).length, 0);
});

test('a gap in the board breaks a match', () => {
  assert.equal(findGroups(draw(['mm.m'])).length, 0);
});

test('runs of one kind join only where they cross', () => {
  assert.equal(findGroups(draw(['mmmcp', 'cpmmm'])).length, 2, 'side by side');
  assert.equal(findGroups(draw(['mmm', 'mcp', 'mpc'])).length, 1, 'crossing');
});

test('each shape earns its special', () => {
  assert.deepEqual(earned(['mmm']), [null]);
  assert.deepEqual(earned(['mmmm']), ['cometRow']);
  assert.deepEqual(earned(['m', 'm', 'm', 'm']), ['cometCol']);
  assert.deepEqual(earned(['mmmmm']), ['prism']);
  assert.deepEqual(earned(['mmm', 'mcp', 'mpc']), ['bomb'], 'L');
  assert.deepEqual(earned(['mmm', 'cmp', 'pmc']), ['bomb'], 'T');
  assert.deepEqual(earned(['cmp', 'mmm', 'pmc']), ['bomb'], 'plus');
  assert.deepEqual(earned(['mmmm', 'mcpc', 'mpcp']), ['bomb'], 'an L with a long arm is still a bomb');
});
