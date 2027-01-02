// How each kind of goal is pictured and put into words.
import { isFlowing } from '../core/flow.js';
import { artIcon } from '../view/artIcon.js';
import { leader } from '../view/company.js';

const plural = (one, many = `${one}s`) => count => (count === 1 ? one : many);
const GOALS = {
  collect: { icon: ({ kind }) => ({ kind }), verb: 'Gather', things: ({ kind }) => plural(kind) },
  seals: { icon: () => ({ seal: 1 }), verb: 'Break', things: () => plural('wax seal') },
  ghosts: { icon: () => ({ blocker: 'ghost' }), verb: 'Catch', things: () => plural('ghost') },
  familiars: { icon: () => ({ familiar: leader() }), verb: 'Guide', things: () => plural('familiar'), where: ({ flow }) => (isFlowing(flow) ? ' to the lit doorways' : ' to the bottom') },
};

export const goalPiece = goal => GOALS[goal.type].icon(goal); // as artIcon takes it
export const goalIcon = (goal, size) => artIcon(goalPiece(goal), size);
export const goalVerb = goal => GOALS[goal.type].verb;
export const goalThings = (goal, count) => GOALS[goal.type].things(goal)(count);
export const goalCount = (goal, count) => `${count} ${goalThings(goal, count)}`;
// What is still to do, such as "3 moons, 2 wax seals and 1 ghost".
export function goalsLeft(goals) {
  const parts = goals.filter(goal => goal.left).map(goal => goalCount(goal, goal.left)), last = parts.pop();
  return parts.length ? `${parts.join(', ')} and ${last}` : last || '';
}
// The whole goal, such as "Gather 12 potions". `state` is the board it is played on.
export const goalText = (goal, state) => `${goalVerb(goal)} ${goalCount(goal, goal.total)}${GOALS[goal.type].where?.(state) || ''}`;
