// A wall right across the board on the page: pieces come in past it, and play goes on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { RULES, play } from '../../js/core/play.js';
import { editionOf, level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { aPlayer, after, assertShows, closeBrowser, openBrowser, openGame, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const comesPast = event => event.type === 'spawned' && event.pieces.some(({ past }) => past !== null);

// The first level, from 300 on, where pieces come in past a wall with two moves
// still to make after it. Working the levels out again can change which it is.
function walledIn() {
  for (let n = 300; n < 500; n++) {
    const attempt = 1, actions = [];
    for (let state = startLevel(level(n), attempt); state.status === 'playing' && state.movesLeft > 2;) {
      const move = suggestMove(state), next = play(state, { type: 'swap', ...move });
      if (next.events.some(comesPast) && next.state.status === 'playing') return { state, move, current: { n, attempt, actions, bought: 0, rules: RULES, edition: editionOf(n), luck: null } };
      actions.push({ type: 'swap', ...move });
      state = next.state;
    }
  }
  throw new Error('No level is ever walled in');
}

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`pieces come in past a wall, and can be played (motion: ${reducedMotion})`, async () => {
    const { move, current, ...from } = walledIn(), moves = current.actions.length;
    const { page, errors } = await openGame({ reducedMotion, player: aPlayer({ unlocked: current.n, current }) });
    await settled(page, moves);
    await swipe(page, from.state, move);
    await settled(page, moves + 1);
    const state = after(from.state, move), next = suggestMove(state);
    await assertShows(page, state);
    await swipe(page, state, next);
    await settled(page, moves + 2);
    await assertShows(page, after(state, next));
    assert.deepEqual(errors, []);
    await page.close();
  });
}
