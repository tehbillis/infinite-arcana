// How each kind of goal is pictured and put into words.
import { artIcon } from '../view/artIcon.js';

const plural = (one, many = `${one}s`) => count => (count === 1 ? one : many);
const GOALS = {
  collect: { icon: ({ kind }) => ({ kind }), verb: 'Gather', things: ({ kind }) => plural(kind) },
  seals: { icon: () => ({ seal: 1 }), verb: 'Break', things: () => plural('wax seal') },
  familiars: { icon: () => ({ familiar: 'cat' }), verb: 'Guide', things: () => plural('familiar'), after: ' to the bottom' },
};

export const goalIcon = (goal, size) => artIcon(GOALS[goal.type].icon(goal), size);
export const goalVerb = goal => GOALS[goal.type].verb;
export const goalThings = (goal, count) => GOALS[goal.type].things(goal)(count);
export const goalCount = (goal, count) => `${count} ${goalThings(goal, count)}`;
// The whole goal, such as "Gather 12 potions".
export const goalText = goal => `${goalVerb(goal)} ${goalCount(goal, goal.total)}${GOALS[goal.type].after || ''}`;
