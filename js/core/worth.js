// What clearing a cell is worth to the player: used to choose where a raven
// flies, and to weigh up moves.
import { HINT_VALUE } from '../config.js';
import { besides, openCells } from './board.js';
import { BLOCKERS, answersTo, canBreak, wholeOf } from './blockers.js';

const wants = (board, type, kind) => board.goals.some(g => g.type === type && g.left > 0 && (!kind || g.kind === kind));

// Familiars further back in a cell's lane, who move up when it is cleared.
function familiarsBehind({ pieces, flow }, cell) {
  let count = 0;
  for (let i = flow.feeds[cell]; i >= 0; i = flow.feeds[i]) if (pieces[i]?.familiar) count++;
  return count;
}

function strikeValue(board, i) {
  const { type, layers } = board.blockers[i];
  if (type === 'ghost' && wants(board, 'ghosts')) return HINT_VALUE.strikesBlocker + HINT_VALUE.catchesGhost;
  return HINT_VALUE.strikesBlocker + (BLOCKERS[type].bursts && layers === 1 ? HINT_VALUE.bursts : 0);
}

// Towards the goals still open.
function towardsGoals(board, i) {
  let value = 0;
  if (board.pieces[i]?.kind && wants(board, 'collect', board.pieces[i].kind)) value += HINT_VALUE.collects;
  if (wants(board, 'seals') && board.seals[i]) value += HINT_VALUE.breaksSeal;
  if (wants(board, 'familiars')) value += HINT_VALUE.freesFamiliar * familiarsBehind(board, i);
  return value;
}

// What a match or blast over these cells does, with the blockers it touches.
export function goalValue(board, cells) {
  const struck = new Set(cells.flatMap(i => [i, ...besides(board, i).filter(j => board.blockers[j] && answersTo(board.blockers[j], board.pieces[i]?.kind))]).filter(i => canBreak(board.blockers[i])).map(i => wholeOf(board, i)[0]));
  return cells.reduce((sum, i) => sum + towardsGoals(board, i), 0) + [...struck].reduce((sum, i) => sum + strikeValue(board, i), 0);
}

// What one hit on this cell alone does. A blocker that must be broken from
// beside keeps whatever is under it safe.
export function hitValue(board, i) {
  const blocker = board.blockers[i];
  if (!blocker) return board.pieces[i]?.familiar ? 0 : towardsGoals(board, i);
  if (!canBreak(blocker)) return 0;
  return strikeValue(board, i) + (BLOCKERS[blocker.type].matches ? towardsGoals(board, i) : 0);
}

// Never on a special, which the player may be saving.
const canLandOn = (board, i) => canBreak(board.blockers[i]) || (!!board.pieces[i] && !board.pieces[i].familiar && !board.pieces[i].special);

// Where `count` ravens fly: each to the cell where it does most good, none to
// one already taken. landing(cell): the cells hit there. pick chooses between equals.
export function bestTargets(board, count, taken, pick, landing = cell => [cell]) {
  const gone = new Set(taken), targets = [];
  while (targets.length < count) {
    let best = [], bestValue = -1;
    for (const i of openCells(board)) {
      if (gone.has(i) || !canLandOn(board, i)) continue;
      const value = [...new Set(landing(i).map(cell => wholeOf(board, cell)[0]))].reduce((sum, cell) => sum + (gone.has(cell) ? 0 : hitValue(board, cell)), 0);
      if (value > bestValue) [best, bestValue] = [[i], value];
      else if (value === bestValue) best.push(i);
    }
    if (!best.length) break;
    const to = pick(best);
    targets.push(to);
    landing(to).forEach(cell => wholeOf(board, cell).forEach(one => gone.add(one)));
  }
  return targets;
}
