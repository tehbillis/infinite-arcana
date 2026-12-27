// What a level asks for: { type, kind, left, total }.
import { openCells, colOf, cellAt } from './board.js';

const sum = list => list.reduce((a, b) => a + b, 0);

// How many of each goal a fresh board holds. A level gives the count to collect.
const TOTALS = {
  collect: goal => goal.count,
  seals: (goal, board) => sum(board.seals),
  familiars: (goal, board) => board.pieces.filter(piece => piece?.familiar).length,
};

export function openGoals(goals, board) {
  return goals.map(goal => {
    const total = TOTALS[goal.type](goal, board);
    return { type: goal.type, kind: goal.kind || null, left: total, total };
  });
}

export const allGoalsMet = state => state.goals.every(goal => goal.left === 0);

// Count cells towards a goal, as far as it still needs them.
export function progressGoals(turn, type, kind, cells) {
  const { state, events } = turn;
  state.goals = state.goals.map((goal, index) => {
    if (goal.type !== type || goal.kind !== kind || !goal.left || !cells.length) return goal;
    const counted = cells.slice(0, goal.left), left = goal.left - counted.length;
    events.push({ type: 'goalProgressed', goal: index, cells: counted, left });
    return { ...goal, left };
  });
}

// Familiars that have reached the lowest cell of their column.
export function familiarsHome(board) {
  return openCells(board).filter(i => {
    if (!board.pieces[i]?.familiar) return false;
    for (let below = i + board.cols; below < board.pieces.length; below += board.cols) {
      if (cellAt(board, colOf(board, i), Math.floor(below / board.cols)) >= 0) return false;
    }
    return true;
  });
}
