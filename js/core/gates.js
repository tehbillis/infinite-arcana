// Moon gates keep part of the board shut. Nothing breaks them: they all open
// at a Full Moon, and stay open.
import { openCells } from './board.js';
import { BLOCKERS } from './blockers.js';
import { isFullMoon } from './moon.js';

// Returns whether any opened, which lets pieces run in. A move that turns the
// moon full opens them, and so does one made under a moon that was full already.
export function openGates(turn) {
  const { state, events } = turn;
  if (!state.moonDial || !(isFullMoon(state.moon) || isFullMoon(turn.moonBefore))) return false;
  const cells = openCells(state).filter(i => state.blockers[i] && BLOCKERS[state.blockers[i].type].moonlit);
  if (!cells.length) return false;
  for (const i of cells) state.blockers[i] = null;
  events.push({ type: 'opened', cells });
  return true;
}
