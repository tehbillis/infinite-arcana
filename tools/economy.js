#!/usr/bin/env node
// Stardust earned and spent over 30 days by three kinds of player, using the
// game's own rules for lives, prices and rewards, with the bot at the board.
//   npm run economy -- [players of each kind] [kind]
import { LIVES, PRICES } from '../js/config.js';
import { play } from '../js/core/play.js';
import { createRng } from '../js/core/rng.js';
import { drawFortune, fortuneWaiting, todaysCards } from '../js/economy/fortune.js';
import { beginLevel, endLevel, recordAction, winLevel } from '../js/economy/journey.js';
import { canPlay } from '../js/economy/lives.js';
import { newPlayer } from '../js/economy/player.js';
import { openPowerups, powerup } from '../js/economy/powerups.js';
import { buyLives, buyMoreMoves, buyPowerup, moreMovesPrice } from '../js/economy/shop.js';
import { bonusWaiting, claimBonus, claimTask, describeTasks } from '../js/economy/tasks.js';
import { canAfford } from '../js/economy/wallet.js';
import { chooseMove } from '../js/levels/bot.js';
import { isFullMoonLevel } from '../js/levels/chapters.js';
import { level } from '../js/levels/levels.js';
import { startLevel } from '../js/levels/startLevel.js';
import { createProfile } from '../js/profile.js';

const DAYS = 30, SECOND = 1000, MINUTE = 60 * SECOND, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const MOVE_TIME = 5 * SECOND, BETWEEN_LEVELS = 20 * SECOND; // a guess at a person's pace
const NEARLY = 0.75; // how much of the goal makes more moves worth buying
// sessions: hours of the day; minutes: how long each lasts; skips: share of days missed.
const KINDS = {
  casual: { sessions: [20], minutes: 12, skips: 0.3 },
  typical: { sessions: [8, 20], minutes: 15, skips: 0.1 },
  keen: { sessions: [8, 13, 20], minutes: 25, skips: 0 },
};

// Past the baked levels, one from the same place in an earlier chapter stands
// in, to save working them all out.
const BAKED_TO = 300, REUSED = 200;
const levelFor = n => level(n <= BAKED_TO ? n : BAKED_TO - REUSED + 1 + ((n - BAKED_TO - 1) % REUSED));

function live(kind, seed) {
  const rng = createRng(seed), { sessions, minutes, skips } = KINDS[kind];
  let now = 0;
  const clock = () => ({ now, today: new Date(now).toISOString().slice(0, 10) });
  const profile = createProfile({ loadPlayer: time => newPlayer(`${kind}${seed}`, time), savePlayer() {}, isBehind: () => false }, clock);
  const earned = {}, spent = {}, count = { played: 0, won: 0, stuck: 0, daysOut: 0 };
  const add = (sums, name, amount) => { sums[name] = (sums[name] || 0) + amount; };

  // Make a change and note where the stardust went.
  function change(name, how) {
    const before = profile.player.stardust, result = profile.update(how), moved = profile.player.stardust - before;
    if (moved > 0) add(earned, name, moved);
    if (moved < 0) add(spent, name, -moved);
    return result;
  }

  function claimAll() {
    for (const task of describeTasks(profile.player)) if (task.done && !task.claimed) change('Moon Tasks', player => claimTask(player, task.id));
    if (bonusWaiting(profile.player)) change('Moon Tasks', claimBonus);
  }

  // A powerup on a piece or row the goals want, or nothing.
  function helpfulPowerup(state) {
    const stock = profile.player.powerups, wanted = state.goals.filter(goal => goal.left);
    if (state.movesLeft > 2 || wanted.length !== 1 || wanted[0].left > 6) return null;
    const useful = state.pieces.map((piece, i) => (wanted[0].type === 'collect' ? piece?.kind === wanted[0].kind : wanted[0].type === 'seals' && state.seals[i] > 0));
    if (wanted[0].left === 1 && stock.athame && useful.includes(true)) return { type: 'athame', at: useful.indexOf(true) };
    const rows = Array.from({ length: state.rows }, (_, r) => useful.slice(r * state.cols, (r + 1) * state.cols).filter(Boolean).length), best = Math.max(...rows);
    return stock.broom && best >= 2 ? { type: 'broom', at: rows.indexOf(best) * state.cols + useful.slice(rows.indexOf(best) * state.cols).indexOf(true) } : null;
  }

  function playLevel(n) {
    if (isFullMoonLevel(n)) {
      const lacking = openPowerups(profile.player).find(({ id, price }) => id !== 'cauldron' && !profile.player.powerups[id] && canAfford(profile.player, price + PRICES.lives));
      if (lacking) change('Powerups', player => buyPowerup(player, powerup(lacking.id).id));
    }
    profile.update(player => beginLevel(player, n));
    let state = startLevel(levelFor(n), profile.player.current.attempt, profile.player.current.luck);
    count.played++;
    for (;;) {
      if (state.status === 'lost') {
        const near = state.goals.reduce((sum, goal) => sum + (goal.total - goal.left) / goal.total, 0) / state.goals.length;
        if (near < NEARLY || !canAfford(profile.player, moreMovesPrice(profile.player))) break;
        change('More moves', buyMoreMoves);
        state = play(state, profile.player.current.actions.at(-1)).state;
      }
      let action = helpfulPowerup(state), result = action && play(state, action);
      if (!action || result.events[0].type === 'rejected') {
        action = { type: 'swap', ...chooseMove(state, rng) };
        result = play(state, action);
        now += MOVE_TIME;
      }
      state = result.state;
      if (state.status === 'won') {
        const { lines, reward } = profile.update((player, time) => winLevel(recordAction(player, action, result.events, time), state, time));
        lines.forEach(line => add(earned, line.label.startsWith('Level') ? 'Levels won' : line.label, line.stardust));
        if (reward?.given) add(earned, 'Astral Reward', reward.given.stardust);
        count.won++;
        return;
      }
      profile.update((player, time) => recordAction(player, action, result.events, time));
    }
    profile.update(endLevel);
  }

  for (let day = 0; day < DAYS; day++) {
    if (day && rng.next() < skips) continue;
    let ranOut = false;
    for (const hour of sessions) {
      now = Math.max(now, day * DAY + hour * HOUR);
      const end = now + minutes * MINUTE;
      profile.refresh();
      if (fortuneWaiting(profile.player, clock())) change('Daily Fortune', (player, time) => drawFortune(player, rng.below(todaysCards(player, time).length), time));
      while (now < end) {
        const n = profile.player.unlocked;
        if (!canPlay(profile.player, n)) {
          ranOut = true;
          if (!canAfford(profile.player, PRICES.lives)) break;
          change('Lives', buyLives);
        }
        playLevel(n);
        claimAll();
        now += BETWEEN_LEVELS;
      }
      if (profile.player.lives === 0) count.stuck++;
    }
    if (ranOut) count.daysOut++;
  }
  return { earned, spent, ...count, reached: profile.player.unlocked, left: profile.player.stardust, powerups: Object.values(profile.player.powerups).reduce((a, b) => a + b, 0) };
}

const players = Number(process.argv[2] || 8), kinds = process.argv[3] ? [process.argv[3]] : Object.keys(KINDS);
const mean = (lives, pick) => Math.round(lives.reduce((sum, life) => sum + (pick(life) || 0), 0) / lives.length);
const total = sums => Object.values(sums).reduce((a, b) => a + b, 0);
const table = (lives, side) => [...new Set(lives.flatMap(life => Object.keys(life[side])))].map(name => `${name} ${mean(lives, life => life[side][name])}`).join(', ');

console.log(`${DAYS} days, ${players} players of each kind. ${LIVES.max} lives, one back every ${LIVES.regen / MINUTE} minutes.`);
for (const kind of kinds) {
  const lives = Array.from({ length: players }, (_, i) => live(kind, i + 1));
  console.log(`
${kind}: reached level ${mean(lives, l => l.reached)}, won ${mean(lives, l => l.won)} of ${mean(lives, l => l.played)} levels played
  earned ${mean(lives, l => total(l.earned))} (${table(lives, 'earned')})
  spent  ${mean(lives, l => total(l.spent))} (${table(lives, 'spent')})
  left with ${mean(lives, l => l.left)} stardust and ${mean(lives, l => l.powerups)} powerups; ran out of lives on ${mean(lives, l => l.daysOut)} days, ended ${mean(lives, l => l.stuck)} sessions with none`);
}
