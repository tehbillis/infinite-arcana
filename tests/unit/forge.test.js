import test from 'node:test';
import assert from 'node:assert/strict';
import { FORGE, LIVES, PAY } from '../../js/config.js';
import { createRng } from '../../js/core/rng.js';
import { bestForged, keepForged, letForgedGo, loseForged, winForged } from '../../js/economy/forge.js';
import { newPlayer } from '../../js/economy/player.js';
import { BLOCKERS, COLOURS, GOALS, adviceFor, decide, forgedLevel, fromCode, isFair, newAim, newBoard, tidyCode, toCode, tuneForged } from '../../js/levels/forge.js';
import { startLevel } from '../../js/levels/startLevel.js';

const SURPRISE = { flowing: null, goal: null, colours: null, blockers: null }, everything = () => true, time = { now: 1e12, today: '2027-01-10' };
const random = createRng(11).next;
const wishFor = (difficulty, over = {}, has = everything) => ({ ...decide({ difficulty, ...SURPRISE, ...over }, has, random), board: newBoard(random), aim: newAim(random) });
const wishes = Array.from({ length: 400 }, (_, i) => wishFor(i % 4));

test('a code holds everything that was asked for, and gives it back', () => {
  for (const wish of wishes) assert.deepEqual(fromCode(toCode(wish)), wish);
  for (const difficulty of [0, 3]) for (const goal of GOALS) for (const colours of COLOURS) for (const blockers of [[], BLOCKERS]) {
    const wish = { difficulty, flowing: true, goal, colours, blockers, board: 32767, aim: 1023 };
    assert.deepEqual(fromCode(toCode(wish)), wish);
  }
});

test('codes can be typed loosely, but nearly every slip is caught', () => {
  const code = toCode(wishes[5]);
  assert.equal(tidyCode(` ${code.slice(0, 4).toLowerCase()}-${code.slice(4)} `), code);
  for (const bad of ['', 'ABC', null, '<b>', `${code}A`, code.toLowerCase()]) assert.equal(fromCode(bad), null);
  let missed = 0;
  for (const wish of wishes) {
    const right = toCode(wish);
    if (fromCode(`${right.slice(0, 6)}${right[6] === 'A' ? 'B' : 'A'}${right[7]}`)) missed++;
  }
  assert.ok(missed < wishes.length / 8, `${missed} missed`);
});

test('surprises hold only what the player has met, and choices are kept to', () => {
  for (let i = 0; i < 100; i++) {
    const { flowing, blockers } = wishFor(3, {}, id => id === 'tombstone');
    assert.equal(flowing, false);
    assert.ok(blockers.every(type => type === 'tombstone'));
  }
  const asked = { flowing: true, goal: 'seals', colours: 4, blockers: ['shell'] };
  const wish = wishFor(0, asked);
  assert.deepEqual({ flowing: wish.flowing, goal: wish.goal, colours: wish.colours, blockers: wish.blockers }, asked);
});

test('every level that can be asked for deals a board with what it promises', () => {
  for (const wish of wishes) {
    const def = forgedLevel(toCode(wish), { limit: 20 }), state = startLevel(def, 1), code = toCode(wish);
    assert.ok(state.goals.every(goal => goal.left > 0), code);
    assert.equal(state.goals[0].type, wish.goal, code);
    for (const type of wish.blockers) assert.ok(state.blockers.some(blocker => blocker?.type === type), `${code}: ${type}`);
    assert.ok(state.blockers.every(blocker => !blocker || wish.blockers.includes(blocker.type)), code);
  }
});

test('a new goal leaves the board and its blockers as they were', () => {
  const wish = { ...wishFor(2, { goal: 'collect', blockers: ['tombstone', 'shell'] }) };
  const one = forgedLevel(toCode(wish)), two = forgedLevel(toCode({ ...wish, aim: (wish.aim + 1) % 1024 }));
  assert.deepEqual([two.layout.open, two.layout.blockers], [one.layout.open, one.layout.blockers]);
  assert.notDeepEqual(two.goals, one.goals);
});

test('the bot sets the same fair moves for everybody, harder as asked', () => {
  const wins = [0, 3].map(difficulty => {
    const code = toCode({ difficulty, flowing: false, goal: 'collect', colours: 5, blockers: ['tombstone'], board: 77, aim: 5 }), tuning = tuneForged(code);
    assert.deepEqual(tuneForged(code), tuning);
    assert.ok(isFair(tuning) && tuning.limit >= FORGE.moves[0] && tuning.limit <= FORGE.moves[1] && tuning.stars[0] <= tuning.stars[1]);
    return tuning.wins;
  });
  assert.ok(wins[0] > wins[1] + 0.3, wins.join(' '));
});

test('something new on a friend’s level is explained', () => {
  const code = toCode({ ...wishFor(1), flowing: false, blockers: ['nightshade'] });
  assert.match(adviceFor(code, id => id !== 'nightshade'), /creeps/);
  assert.equal(adviceFor(code, everything), '');
});

test('a level pays once, keeps the best score, and costs a life only when lost', () => {
  const start = newPlayer('me', time), def = { code: 'ONE', difficulty: 2 };
  const first = winForged(start, def, { stars: 2, score: 900 }), second = winForged(first.player, def, { stars: 1, score: 1200 }), third = winForged(second.player, def, { stars: 3, score: 100 });
  assert.deepEqual([first.stardust, first.newBest, second.stardust, second.newBest, third.newBest], [PAY.forge[2], false, 0, true, false]);
  assert.equal(third.player.stardust, start.stardust + PAY.forge[2]);
  assert.deepEqual(bestForged(third.player, 'ONE'), { stars: 3, score: 1200 });
  assert.equal(third.player.lives, LIVES.max);
  assert.equal(third.player.unlocked, start.unlocked);
  assert.equal(loseForged(start, time).lives, LIVES.max - 1);
});

test('the shelf and the scores stop growing, letting the oldest go', () => {
  let player = newPlayer('me', time);
  for (let i = 0; i < FORGE.scores + 5; i++) player = keepForged(winForged(player, { code: `C${i}`, difficulty: 0 }, { stars: 1, score: 1 }).player, `C${i}`);
  assert.equal(Object.keys(player.forge.scores).length, FORGE.scores);
  assert.equal(bestForged(player, 'C0'), null);
  assert.equal(player.forge.kept.length, FORGE.kept);
  assert.equal(player.forge.kept[0], `C${FORGE.scores + 4}`);
  assert.equal(letForgedGo(player, player.forge.kept[0]).forge.kept.length, FORGE.kept - 1);
});
