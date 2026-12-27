// How each kind of goal is pictured and named.
import { artIcon } from '../view/artIcon.js';

const GOALS = {
  collect: { icon: ({ kind }) => ({ kind }), name: ({ kind, left }) => (left === 1 ? kind : `${kind}s`) },
  seals: { icon: () => ({ seal: 1 }), name: ({ left }) => (left === 1 ? 'wax seal' : 'wax seals') },
  familiars: { icon: () => ({ familiar: 'cat' }), name: ({ left }) => (left === 1 ? 'familiar' : 'familiars') },
};

export const goalIcon = (goal, size) => artIcon(GOALS[goal.type].icon(goal), size);
export const goalName = goal => GOALS[goal.type].name(goal);
