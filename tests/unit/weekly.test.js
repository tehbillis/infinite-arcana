import test from 'node:test';
import assert from 'node:assert/strict';
import { RACE, WEEKLY } from '../../js/config.js';
import { isFullMoon } from '../../js/core/moon.js';
import { suggestMove } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { opensAt } from '../../js/levels/introductions.js';
import { startWeekly } from '../../js/levels/weekly.js';

const weeks = Array.from({ length: 30 }, (_, i) => `2027-W${String(i + 1).padStart(2, '0')}`);
const playOut = start => {
  let state = start;
  while (state.status === 'playing') state = play(state, { type: 'swap', ...suggestMove(state) }).state;
  return state;
};

test('a week’s board and its falls are the same for everybody, and every week’s are different', () => {
  assert.deepEqual(playOut(startWeekly('2027-W01')), playOut(startWeekly('2027-W01')));
  assert.equal(new Set(weeks.map(week => JSON.stringify(startWeekly(week).pieces))).size, weeks.length);
});

test('every week can be played to its last move, and ends there with a score', () => {
  for (const week of weeks) {
    const end = playOut(startWeekly(week));
    assert.deepEqual([end.status, end.moves, end.movesLeft], ['lost', WEEKLY.moves, 0], week);
    assert.ok(end.score > 1000, `${week}: ${end.score}`);
  }
});

test('it opens on a Full Moon with special pieces, and only ones met before the game suggests it', () => {
  for (const id of ['moonDial', 'bomb', 'prism', 'raven']) assert.ok(opensAt(id) <= RACE.introduceAt, id);
  for (const week of weeks) {
    const { moon, pieces, blockers } = startWeekly(week);
    assert.ok(isFullMoon(moon));
    assert.ok(pieces.filter(piece => piece?.special).length >= 2, week);
    assert.ok(blockers.every(blocker => !blocker), week);
  }
});
