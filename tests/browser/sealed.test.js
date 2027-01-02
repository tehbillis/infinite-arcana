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

const N = 359; // a winding board with few ways in
const comesPast = event => event.type === 'spawned' && event.pieces.some(({ past }) => past !== null);

// The first time pieces come in past a wall, with two moves still to make after it.
function walledIn() {
  for (let attempt = 1; attempt < 60; attempt++) {
    const actions = [];
    for (let state = startLevel(level(N), attempt); state.status === 'playing' && state.movesLeft > 2;) {
      const move = suggestMove(state), next = play(state, { type: 'swap', ...move });
      if (next.events.some(comesPast) && next.state.status === 'playing') return { state, move, current: { n: N, attempt, actions, bought: 0, rules: RULES, edition: editionOf(N), luck: null } };
      actions.push({ type: 'swap', ...move });
      state = next.state;
    }
  }
  throw new Error(`Nothing is ever walled in on level ${N}`);
}

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`pieces come in past a wall, and can be played (motion: ${reducedMotion})`, async () => {
    const { move, current, ...from } = walledIn(), moves = current.actions.length;
    const { page, errors } = await openGame({ reducedMotion, player: aPlayer({ unlocked: N, current }) });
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
