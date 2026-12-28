import test from 'node:test';
import assert from 'node:assert/strict';
import { MOON, REWARD, STREAK } from '../../js/config.js';
import { isPlain } from '../../js/core/blockers.js';
import { legalMoves } from '../../js/core/moves.js';
import { play } from '../../js/core/play.js';
import { beginLevel, endLevel, winLevel } from '../../js/economy/journey.js';
import { newPlayer } from '../../js/economy/player.js';
import { rewardFor } from '../../js/economy/reward.js';
import { luckFor } from '../../js/economy/streak.js';
import { opensAt } from '../../js/levels/introductions.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';

const time = { now: 1e12, today: '2027-01-10' };
const player = (over = {}) => ({ ...newPlayer('p1', time), firstWinDay: time.today, unlocked: 20, ...over });
const win = (p, n, stars = 3) => winLevel(beginLevel(p, n).player, { stars, score: 900 }, time);
const underway = (p, n) => { const { player: begun } = beginLevel(p, n); return { ...begun, current: { ...begun.current, actions: [{ type: 'swap', a: 0, b: 1 }] } }; };

// ---- The streak ----

test('each new level won in a row adds to the streak, and losing one ends it', () => {
  const two = win(win(player(), 20).player, 21).player;
  assert.equal(two.streak, 2);
  assert.equal(endLevel(underway(two, 22), time).streak, 0);
  assert.equal(endLevel(beginLevel(two, 22).player, time).streak, 2, 'looking at a level and leaving costs nothing');
});

test('levels played again neither add to the streak, end it nor get its gift', () => {
  const p = player({ streak: 2, levels: { 5: { stars: 1, score: 1 } } });
  assert.equal(win(p, 5).player.streak, 2);
  assert.equal(endLevel(underway(p, 5), time).streak, 2);
  assert.equal(beginLevel(p, 5).player.current.luck, null);
});

test('the teaching levels do not count towards either', () => {
  const p = win(player({ unlocked: STREAK.from - 1 }), STREAK.from - 1).player;
  assert.deepEqual([p.streak, p.reward], [0, { stars: 0, opened: 0 }]);
  const next = win(p, STREAK.from).player;
  assert.deepEqual([next.streak, next.reward.stars], [1, 3]);
  assert.equal(opensAt('streak'), STREAK.from + 1, 'the first gift comes on the next level, after its lesson');
});

test('a gift is pieces or a sooner moon, never both, and both come up often', () => {
  const kinds = Array.from({ length: 60 }, (_, i) => luckFor(player({ streak: 3, unlocked: i + 20 }), i + 20));
  for (const luck of kinds) assert.equal(Object.keys(luck).length, 1);
  const names = kinds.map(luck => (luck.moon ? 'm' : 'p')).join('');
  assert.equal(names.replaceAll('m', '').length, 30, 'half each');
  assert.doesNotMatch(names, /mmm|ppp/, 'never the same three times running');
  assert.match(names, /mm|pp/, 'but not simply in turn');
});

test('a longer streak gives more, up to three wins, and no streak gives nothing', () => {
  const at = (streak, n) => luckFor(player({ streak, unlocked: n }), n);
  const moon = [20, 21].find(n => at(1, n).moon), pieces = 41 - moon;
  assert.deepEqual([1, 2, 3, 9].map(streak => at(streak, moon).moon), [2, 4, 6, 6]);
  assert.deepEqual([1, 2, 3, 9].map(streak => at(streak, pieces).pieces), [['comet'], ['comet', 'bomb'], ['comet', 'bomb', 'prism'], ['comet', 'bomb', 'prism']]);
  assert.equal(at(0, 20), null);
});

test('a gift of pieces is on the board from the start, where each can be used', () => {
  for (let n = 12; n <= 300; n++) {
    const def = level(n), plain = startLevel(def, 1), lucky = startLevel(def, 1, { pieces: ['comet', 'bomb', 'prism'] });
    const cells = lucky.pieces.flatMap((piece, i) => (piece?.special ? [i] : []));
    assert.equal(cells.length, 3, `level ${n}`);
    for (const i of cells) {
      assert.ok(isPlain(plain, i), 'in place of a plain piece');
      assert.ok(legalMoves(lucky).some(({ a, b }) => a === i || b === i), `level ${n}: it can be swapped`);
    }
    assert.deepEqual([lucky.rng, lucky.goals, lucky.moon], [plain.rng, plain.goals, plain.moon], 'and nothing else is changed');
  }
});

test('a gift of moonlight brings the Full Moon that many moves sooner', () => {
  const movesToMoon = luck => {
    let state = startLevel(level(24), 1, luck);
    for (let moves = 1; ; moves++) {
      const turn = play(state, { type: 'swap', ...legalMoves(state)[0] });
      if (turn.events.find(({ type }) => type === 'moonTurned').wasFull) return moves;
      state = turn.state;
    }
  };
  assert.deepEqual([null, { moon: 2 }, { moon: 6 }].map(movesToMoon), [MOON.cycle, MOON.cycle - 2, MOON.cycle - 6]);
});

test('the gift is kept with the level, so a closed game picks up the same board', () => {
  const p = player({ streak: 2 });
  assert.deepEqual(beginLevel(p, 20).player.current.luck, luckFor(p, 20));
});

// ---- The Astral Reward ----

test('new stars fill the reward, which opens itself and keeps the extras', () => {
  const p = player({ stardust: 0, reward: { stars: REWARD.stars - 1, opened: 0 } });
  const { player: after, reward } = win(p, 20);
  assert.deepEqual(after.reward, { stars: 2, opened: 1 });
  assert.deepEqual([reward.from, reward.to], [REWARD.stars - 1, REWARD.stars + 2]);
  assert.equal(reward.given.stardust, REWARD.gift.stardust);
  const powerups = p2 => Object.values(p2.powerups).reduce((a, b) => a + b, 0);
  assert.equal(powerups(after) - powerups(beginLevel(p, 20).player), REWARD.gift.powerups);
});

test('only stars never earned before count', () => {
  const p = player({ levels: { 7: { stars: 2, score: 1 } } });
  assert.equal(win(p, 7, 3).player.reward.stars, 1);
  assert.equal(win(p, 7, 2).player.reward.stars, 0);
  assert.equal(win(p, 7, 2).reward.given, null);
});

test('every third reward is a Grand one, with lives', () => {
  const grand = [0, 1, 2, 3, 4, 5].map(opened => !!rewardFor(player({ reward: { stars: 0, opened } })).lives);
  assert.deepEqual(grand, [false, false, true, false, false, true]);
});
