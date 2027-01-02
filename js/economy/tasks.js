// Moon Tasks: three small goals each day, chosen from the date and the player.
import { createRng, hash } from '../core/rng.js';
import { isOpen, openPowerups } from './powerups.js';
import { pay } from './wallet.js';

const PER_DAY = 3;
const PAYS = [15, 20, 30]; // by tier
const BONUS = { stardust: 25, powerups: 1 }; // for finishing all three

// stat: what is counted (see tally). best: the best single turn, not a total.
// needs: something the player must have met.
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const TASKS = [
  { id: 'crystals', text: n => `Gather ${n} crystals`, stat: 'crystal', goals: [60, 100, 150] },
  { id: 'potions', text: n => `Gather ${n} potions`, stat: 'potion', goals: [60, 100, 150] },
  { id: 'moons', text: n => `Gather ${n} moons`, stat: 'moon', goals: [60, 100, 150] },
  { id: 'mushrooms', text: n => `Gather ${n} mushrooms`, stat: 'mushroom', goals: [60, 100, 150] },
  { id: 'wins', text: n => `Win ${n} levels`, stat: 'wins', goals: [2, 3, 5] },
  { id: 'comets', text: n => `Make ${some(n, 'Comet')}`, stat: 'comets', goals: [4, 7, 10], needs: 'moonDial' },
  { id: 'bombs', text: n => `Make ${some(n, 'Moon Bomb')}`, stat: 'bombs', goals: [1, 3, 5], needs: 'bomb' },
  { id: 'chain', text: n => `Reach a chain of ${n}`, stat: 'chain', best: true, goals: [4, 5, 6] },
  { id: 'seals', text: n => `Break ${n} wax seals`, stat: 'seals', goals: [12, 20, 30], needs: 'seals' },
  { id: 'familiars', text: n => `Guide ${some(n, 'familiar')} home`, stat: 'familiars', goals: [1, 2, 4], needs: 'familiars' },
  { id: 'blockers', text: n => `Clear ${n} blockers`, stat: 'blockers', goals: [6, 12, 18], needs: 'tombstone' },
];

export const TASK_IDS = TASKS.map(({ id }) => id);

const byId = id => TASKS.find(task => task.id === id);

// Today's tasks, choosing them if it is a new day.
export function withTodaysTasks(player, { today }) {
  if (player.tasks?.day === today && player.tasks.list.every(t => byId(t.id))) return player;
  const rng = createRng(hash(`${player.id} tasks ${today}`));
  const list = rng.shuffle(TASKS.filter(task => !task.needs || isOpen(player, task.needs))).slice(0, PER_DAY)
    .map(({ id }) => ({ id, tier: rng.below(PAYS.length), progress: 0, claimed: false }));
  return { ...player, tasks: { day: today, list, bonusClaimed: false } };
}

// Each of today's tasks as something to show.
export function describeTasks({ tasks }) {
  return tasks.list.map(({ id, tier, progress, claimed }) => {
    const task = byId(id), goal = task.goals[tier];
    return { id, text: task.text(goal), goal, progress: Math.min(progress, goal), pays: PAYS[tier], done: progress >= goal, claimed };
  });
}

// What a turn's events add up to, by stat.
export function tally(events) {
  const stats = {};
  const add = (stat, n) => { stats[stat] = (stats[stat] || 0) + n; };
  const made = { cometRow: 'comets', cometCol: 'comets', bomb: 'bombs' };
  for (const event of events) {
    if (event.type === 'won') add('wins', 1);
    if (event.type === 'wentHome') add('familiars', event.familiars.length);
    if (event.type === 'made') event.pieces.forEach(({ piece }) => made[piece.special] && add(made[piece.special], 1));
    if (event.type === 'transformed') event.pieces.forEach(({ was }) => add(was, 1));
    if (event.type !== 'cleared') continue;
    event.cells.forEach(({ kind }) => kind && add(kind, 1));
    add('seals', event.seals.length);
    add('blockers', event.blockers.filter(b => b.layers === 0).length);
    stats.chain = Math.max(stats.chain || 0, event.step);
  }
  return stats;
}

export function progressTasks(player, stats, time) {
  const current = withTodaysTasks(player, time);
  const list = current.tasks.list.map(t => {
    const { stat, best } = byId(t.id), amount = stats[stat] || 0;
    return { ...t, progress: best ? Math.max(t.progress, amount) : t.progress + amount };
  });
  return { ...current, tasks: { ...current.tasks, list } };
}

export function claimTask(player, id) {
  const task = describeTasks(player).find(t => t.id === id);
  if (!task?.done || task.claimed) throw new Error('This task has nothing to claim');
  const { player: paid, given } = pay(player, { stardust: task.pays });
  const list = paid.tasks.list.map(t => (t.id === id ? { ...t, claimed: true } : t));
  return { player: { ...paid, tasks: { ...paid.tasks, list } }, given };
}

export const bonusWaiting = ({ tasks }) => !!tasks && !tasks.bonusClaimed && tasks.list.every(t => t.claimed);

export function claimBonus(player) {
  if (!bonusWaiting(player)) throw new Error('The bonus is not ready');
  const open = openPowerups(player), rng = createRng(hash(`${player.id} bonus ${player.tasks.day}`));
  const reward = { stardust: BONUS.stardust, powerups: open.length ? { [rng.pick(open).id]: BONUS.powerups } : {} };
  const { player: paid, given } = pay(player, reward);
  return { player: { ...paid, tasks: { ...paid.tasks, bonusClaimed: true } }, given };
}

export const tasksToClaim = player => describeTasks(player).filter(t => t.done && !t.claimed).length + (bonusWaiting(player) ? 1 : 0);
