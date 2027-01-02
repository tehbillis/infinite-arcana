import test from 'node:test';
import assert from 'node:assert/strict';
import { goalsLeft } from '../../js/screens/goals.js';

test('what is still to do reads as a list, without what is done', () => {
  const moons = { type: 'collect', kind: 'moon', left: 3 }, seals = { type: 'seals', left: 1 }, ghosts = { type: 'ghosts', left: 2 };
  assert.equal(goalsLeft([moons, seals, ghosts]), '3 moons, 1 wax seal and 2 ghosts');
  assert.equal(goalsLeft([moons, { ...seals, left: 0 }, ghosts]), '3 moons and 2 ghosts');
  assert.equal(goalsLeft([{ ...moons, left: 0 }, ghosts]), '2 ghosts');
  assert.equal(goalsLeft([]), '');
});
