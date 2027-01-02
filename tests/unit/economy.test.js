import test from 'node:test';
import assert from 'node:assert/strict';
import { powerup } from '../../js/economy/powerups.js';
import { BREW, LIVES, LONGER, PAY, PRICES, REWARD } from '../../js/config.js';
import { canPlay, loseLife, regrowLives, untilNextLife } from '../../js/economy/lives.js';
import { mendClock, newPlayer, repairPlayer } from '../../js/economy/player.js';
import { pay, spend } from '../../js/economy/wallet.js';
import { buyLives, buyMoreMoves, buyPowerup, moreMovesPrice } from '../../js/economy/shop.js';
import { drawFortune, fortuneRun, fortuneWaiting, todaysCards } from '../../js/economy/fortune.js';
import { bonusWaiting, claimBonus, claimTask, describeTasks, progressTasks, tally, withTodaysTasks } from '../../js/economy/tasks.js';
import { beginLevel, endLevel, recordAction, winLevel } from '../../js/economy/journey.js';

const MINUTE = 60000;
const at = (minutes, today = '2027-01-10') => ({ now: 1e12 + minutes * MINUTE, today });
const player = (over = {}) => ({ ...newPlayer('p1', at(0)), ...over });

test('a life comes back every five minutes, even while the game is closed', () => {
  let p = loseLife(loseLife(player(), at(0)), at(1));
  assert.equal(p.lives, LIVES.max - 2);
  assert.equal(untilNextLife(p, at(1)), 4 * MINUTE, 'the first one is already on its way');
  p = regrowLives(p, at(7));
  assert.equal(p.lives, LIVES.max - 1);
  assert.equal(untilNextLife(p, at(7)), 3 * MINUTE, 'time already waited is kept');
  p = regrowLives(p, at(600));
  assert.equal(p.lives, LIVES.max);
  assert.equal(untilNextLife(loseLife(p, at(900)), at(900)), LIVES.regen, 'no credit for time spent full');
});

test('a clock set back never takes lives or makes the wait longer', () => {
  const p = regrowLives(mendClock(player({ lives: 3, lifeClock: at(0).now }), at(-10000)), at(-10000));
  assert.equal(p.lives, 3);
  assert.equal(untilNextLife(p, at(-10000)), LIVES.regen);
  assert.equal(regrowLives(p, at(-9995)).lives, 4);
});

test('teaching levels never cost a life and never need one', () => {
  const underway = n => ({ ...player({ lives: 1 }), current: { n, attempt: 1, actions: [{ type: 'swap' }], bought: 0 } });
  assert.equal(endLevel(underway(10), at(0)).lives, 1);
  assert.equal(endLevel(underway(11), at(0)).lives, 0);
  assert.ok(canPlay(player({ lives: 0 }), 10));
  assert.ok(!canPlay(player({ lives: 0 }), 11));
});

test('leaving before the first move costs nothing and keeps the same falls', () => {
  const left = endLevel(beginLevel(player({ unlocked: 12 }), 12).player, at(0));
  assert.equal(left.lives, LIVES.max);
  assert.equal(beginLevel(left, 12).player.current.attempt, 1);
  const { player: started } = beginLevel(left, 12);
  const lost = endLevel(recordAction(started, { type: 'swap' }, [], at(0)), at(0));
  assert.equal(beginLevel(lost, 12).player.current.attempt, 2);
});

test('stardust cannot be overspent', () => {
  assert.throws(() => spend(player({ stardust: 5 }), 6));
  assert.throws(() => buyLives(player({ stardust: 999 })), /full/);
  const p = buyLives(player({ stardust: PRICES.lives, lives: 2 }));
  assert.deepEqual([p.stardust, p.lives], [0, LIVES.max]);
});

test('buying and using a powerup', () => {
  let p = buyPowerup(player({ stardust: 100, unlocked: 20 }), 'athame');
  assert.deepEqual([p.stardust, p.powerups.athame], [100 - powerup('athame').price, 1]);
  p = recordAction({ ...p, current: { n: 12, attempt: 1, actions: [], bought: 0 } }, { type: 'athame', at: 3 }, [], at(0));
  assert.equal(p.powerups.athame, 0);
  assert.throws(() => recordAction(p, { type: 'athame', at: 3 }, [], at(0)));
});

test('more moves cost more each time within one try', () => {
  const p = { ...player({ stardust: 500 }), current: { n: 12, attempt: 1, actions: [], bought: 0 } };
  const once = buyMoreMoves(p);
  assert.equal(p.stardust - once.stardust, PRICES.moreMoves);
  assert.equal(moreMovesPrice(once), PRICES.moreMoves * 2);
  assert.equal(once.current.actions[0].type, 'moreMoves');
});

test('rewards a player cannot use become stardust', () => {
  const { player: p, given } = pay(player({ lives: LIVES.max - 1, stardust: 0 }), { lives: 3, powerups: { athame: 2 } });
  assert.equal(p.lives, LIVES.max);
  assert.equal(p.stardust, 2 * PAY.spareLife + 2 * PAY.spareStock);
  assert.equal(given.stardust, p.stardust);
});

test('each powerup is given once, when the player reaches it', () => {
  const { player: p, gifts } = beginLevel(player({ unlocked: 9 }), 9);
  assert.deepEqual(gifts.map(g => g.id), ['athame']);
  assert.equal(p.powerups.athame, 2);
  assert.equal(beginLevel(p, 9).gifts.length, 0);
});

test('a win pays once, and replays pay only for new stars', () => {
  const p = { ...player({ stardust: 0 }), current: { n: 3, attempt: 1, actions: [], bought: 0 } };
  const first = winLevel(p, { stars: 2, score: 900 }, at(0));
  assert.equal(first.player.stardust, PAY.firstWin + 2 * PAY.star + PAY.firstWinOfDay);
  assert.equal(first.player.unlocked, 4);
  assert.equal(first.player.current, null);
  const replay = result => winLevel({ ...first.player, stardust: 0, current: p.current }, result, at(5)).player;
  assert.equal(replay({ stars: 2, score: 5000 }).stardust, 0);
  assert.equal(replay({ stars: 3, score: 5000 }).stardust, PAY.star);
  assert.equal(replay({ stars: 1, score: 5 }).levels[3].stars, 2, 'the best is kept');
  assert.equal(winLevel({ ...first.player, stardust: 0, current: p.current }, { stars: 1, score: 5 }, at(0, '2027-01-11')).player.stardust, PAY.firstWinOfDay);
});

test('longer levels pay more, in step with how long they last', () => {
  const time = { now: 1e12, today: '2027-01-10' };
  const won = n => winLevel({ ...newPlayer('p', time), firstWinDay: time.today, unlocked: n, current: { n, attempt: 1, actions: [], bought: 0 } }, { stars: 3, score: 9000 }, time).lines.reduce((sum, line) => sum + line.stardust, 0);
  const usual = PAY.firstWin + 3 * PAY.star;
  assert.deepEqual([won(41), won(499)], [usual, usual]);
  const steps = [usual, ...Array.from({ length: 11 }, (_, i) => won(501 + 100 * i))];
  assert.ok(steps[1] > usual, `${steps}`);
  assert.ok(steps.every((paid, i) => i === 0 || paid >= steps[i - 1]), `${steps}`);
  assert.deepEqual([steps.at(-1), won(2999)], Array(2).fill(Math.round(PAY.firstWin * LONGER.pay) + Math.round(3 * PAY.star * LONGER.pay)));
  assert.equal(won(1510) - won(1509), Math.round(PAY.fullMoon * LONGER.pay), 'a Full Moon too');
});

test('the Daily Fortune grows with days in a row and resets kindly', () => {
  const draw = (p, today) => drawFortune(p, 0, at(0, today)).player;
  let p = draw(player(), '2027-02-27');
  assert.ok(!fortuneWaiting(p, at(0, '2027-02-27')));
  assert.throws(() => drawFortune(p, 1, at(0, '2027-02-27')), 'once a day');
  p = draw(p, '2027-02-28');
  p = draw(p, '2027-03-01');
  assert.equal(p.fortune.run, 3, 'across the end of a month');
  assert.equal(fortuneRun(p, at(0, '2027-03-03')), 1);
});

test('today’s cards stay the same however often the game is opened', () => {
  const p = player({ unlocked: 20 });
  assert.deepEqual(todaysCards(p, at(0)), todaysCards(p, at(99)));
  const kinds = todaysCards(p, at(0)).map(c => Object.keys(c.reward)[0]).sort();
  assert.deepEqual(kinds, ['lives', 'powerups', 'stardust']);
});

test('no reward holds more lives than a player can', () => {
  const run = 30, fortune = { day: '2027-01-09', run, drawn: 0 };
  const cards = todaysCards(player({ fortune }), at(0)).map(card => card.reward);
  const all = [...cards, REWARD.gift, REWARD.grand, ...BREW.marks.map(({ prize }) => prize)];
  assert.ok(all.some(({ lives }) => lives) && all.every(({ lives = 0 }) => lives <= LIVES.max));
});

test('a clock that ran ahead does not lock the daily rewards away', () => {
  const ahead = drawFortune(player(), 0, at(0, '2029-01-01')).player;
  const mended = mendClock(ahead, at(0, '2027-01-10'));
  assert.ok(!fortuneWaiting(mended, at(0, '2027-01-10')), 'no second card today');
  assert.ok(fortuneWaiting(mended, at(0, '2027-01-11')), 'but one tomorrow');
});

test('Moon Tasks change at midnight, and not on reloading', () => {
  const p = withTodaysTasks(player({ unlocked: 20 }), at(0));
  assert.equal(p.tasks.list.length, 3);
  assert.equal(withTodaysTasks(p, at(500)), p);
  assert.deepEqual(withTodaysTasks(player({ unlocked: 20 }), at(0)).tasks, p.tasks, 'the same day always gives the same tasks');
  const days = new Set(Array.from({ length: 9 }, (_, d) => withTodaysTasks(p, at(0, `2027-01-1${d}`)).tasks.list.map(t => t.id).join()));
  assert.ok(days.size > 3);
});

test('a new player is only given tasks they can do', () => {
  for (let day = 10; day < 29; day++) {
    const ids = withTodaysTasks(player(), at(0, `2027-01-${day}`)).tasks.list.map(t => t.id);
    assert.ok(!ids.some(id => ['comets', 'bombs', 'seals', 'familiars', 'blockers'].includes(id)), ids.join());
  }
});

test('tasks fill from events, and pay once each', () => {
  let p = withTodaysTasks(player({ unlocked: 20, stardust: 0 }), at(0));
  assert.throws(() => claimTask(p, p.tasks.list[0].id));
  const plenty = Object.fromEntries(['crystal', 'potion', 'moon', 'mushroom', 'wins', 'comets', 'bombs', 'chain', 'seals', 'familiars', 'blockers'].map(s => [s, 999]));
  p = progressTasks(p, plenty, at(0));
  let owed = 0;
  for (const task of describeTasks(p)) {
    owed += task.pays;
    p = claimTask(p, task.id).player;
    assert.equal(p.stardust, owed);
    assert.throws(() => claimTask(p, task.id));
  }
  assert.ok(bonusWaiting(p));
  p = claimBonus(p).player;
  assert.throws(() => claimBonus(p));
});

test('events are counted for the tasks', () => {
  const stats = tally([
    { type: 'cleared', step: 1, cells: [{ kind: 'moon' }, { kind: 'moon' }, { kind: null }], seals: [{}], blockers: [{ layers: 0 }, { layers: 1 }] },
    { type: 'made', pieces: [{ piece: { special: 'cometCol' } }, { piece: { special: 'bomb' } }] },
    { type: 'cleared', step: 2, cells: [{ kind: 'potion' }], seals: [], blockers: [] },
    { type: 'won' },
  ]);
  assert.deepEqual(stats, { moon: 2, seals: 1, blockers: 1, comets: 1, bombs: 1, potion: 1, wins: 1, chain: 2 });
});

test('one damaged field costs only itself', () => {
  const p = { ...player({ stardust: 77 }), lives: 'lots', levels: { 1: null } };
  const repaired = repairPlayer(p, 'new', at(0));
  assert.deepEqual([repaired.stardust, repaired.lives, repaired.levels], [77, LIVES.max, {}]);
  assert.equal(repairPlayer('rubbish', 'new', at(0)).id, 'new');
});
