// The winning streak and the Astral Reward, wherever they show: side by side on
// the home screen and at a victory, and the streak alone on a level's card and
// where it could be lost.
import { REWARD } from '../config.js';
import { isGrand } from '../economy/reward.js';
import { luckFor, streakCounts } from '../economy/streak.js';
import { rewardCharm, streakCharm } from '../view/charm.js';
import { el } from '../view/dom.js';
import { wornTheme } from '../view/pieceArt.js';
import { rewardMarks } from './rewards.js';
import { openSheet } from './sheet.js';

const PIECES = { comet: 'a Comet', bomb: 'a Moon Bomb', prism: 'a Prism' };
const REVEAL = 350, FILL = 650, SHAKE = 800; // ms before the stars go in, before a full one shakes, and before it opens

const plural = (count, thing) => `${count} ${thing}${count === 1 ? '' : 's'}`;
const inARow = wins => `${plural(wins, 'win')} in a row`;
const listed = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

// What a gift is, said at length, for the home screen's tile, and after a win.
const inFull = ({ moon, pieces }) => (moon ? `The Full Moon comes ${moon} moves sooner.` : `You start with ${listed(pieces.map(id => PIECES[id]))}.`);
const inShort = ({ moon, pieces }) => (moon ? `Full Moon ${moon} sooner` : plural(pieces.length, 'special piece'));
const toCome = ({ moon, pieces }) => (moon ? `Next level: Full Moon ${moon} moves sooner` : `Next level: ${plural(pieces.length, 'special piece')}`);

function bar(stars) {
  const fill = el('i', {}), words = el('b', {});
  const node = el('span', { class: 'mc-bar' }, fill, words);
  const set = count => {
    fill.style.width = `${(100 * count) / REWARD.stars}%`;
    words.textContent = `${count}/${REWARD.stars}`;
  };
  set(stars);
  return { node, set };
}

const strip = (player, wins, words) => el('div', { class: 'luck-strip' }, streakCharm(wornTheme(), wins), el('div', {}, el('b', {}, inARow(wins)), el('span', {}, words)));
export const luckStrip = (player, luck) => strip(player, player.streak, inFull(luck));
export const stakeStrip = (player, wins) => strip(player, wins, 'Stopping here ends your streak.');

// ---- The home screen ----

function openStreak({ profile: { player } }) {
  const luck = luckFor(player, player.unlocked);
  openSheet({
    title: player.streak ? inARow(player.streak) : 'Winning streak',
    body: [
      el('div', { class: 'luck-large' }, streakCharm(wornTheme(), player.streak)),
      luck && el('p', {}, el('strong', {}, `On level ${player.unlocked}: `), inFull(luck)),
      el('p', {}, 'Each new level you win in a row brings a gift to the next: special pieces on the board, or a Full Moon that comes sooner. Three wins bring the best gifts.'),
      el('p', { class: 'muted' }, 'Losing or leaving a level ends the streak. Playing an old level again doesn’t change it.'),
    ].filter(Boolean),
    actions: [{ label: 'Close' }],
  });
}

function openReward({ profile: { player } }) {
  const { stars } = player.reward, grand = isGrand(player), { stardust, powerups, lives } = grand ? REWARD.grand : REWARD.gift;
  openSheet({
    title: grand ? 'Grand Astral Reward' : 'Astral Reward',
    body: [
      el('div', { class: 'luck-large' }, rewardCharm(wornTheme(), stars / REWARD.stars), bar(stars).node),
      el('p', {}, `Every new star you earn goes in. ${plural(REWARD.stars - stars, 'more star')} and it opens by itself.`),
      el('p', {}, el('strong', {}, 'Inside: '), `${listed([`${stardust} stardust`, plural(powerups, 'powerup'), lives && plural(lives, 'life').replace('lifes', 'lives')].filter(Boolean))}.`),
      !grand && el('p', { class: 'muted' }, 'Every third one is a Grand Reward, with more inside.'),
    ].filter(Boolean),
    actions: [{ label: 'Close' }],
  });
}

export function createLuckRow(app) {
  const { profile } = app, root = el('div', { class: 'luck-row' });
  const tile = (id, open, picture, name, detail) => el('button', { type: 'button', class: 'luck-tile', id, onclick: () => open(app) }, picture, el('span', { class: 'luck-words' }, el('strong', {}, name), detail));
  let shown = '';

  return {
    root,
    show() {
      const { player } = profile, { theme, streak, unlocked, reward: { stars } } = player, now = [theme, streak, unlocked, stars].join();
      root.hidden = !streakCounts(player);
      if (now === shown) return;
      shown = now;
      const luck = luckFor(player, unlocked);
      root.replaceChildren(
        tile('streak', openStreak, streakCharm(theme, streak), streak ? `${streak}-win streak` : 'No streak', el('small', {}, luck ? inShort(luck) : 'Win to start one')),
        tile('reward', openReward, rewardCharm(theme, stars / REWARD.stars), 'Astral Reward', bar(stars).node));
    },
  };
}

// ---- After a win ----

// reward: from winLevel. isNew: whether the level was new. Returns its node and
// what happens on it: [ms to wait, act] in turn.
export function luckWon(player, { reward: { from, to, given, grand }, isNew }) {
  if (!isNew && from === to) return null;
  const { theme, streak } = player, luck = luckFor(player, player.unlocked), stars = bar(from);
  const picture = el('div', { class: 'luck-picture' }, rewardCharm(theme, from / REWARD.stars)), name = el('b', {}, 'Astral Reward'), detail = el('div', {}, stars.node);
  const show = (...how) => picture.replaceChildren(rewardCharm(theme, ...how));
  const node = el('div', { class: 'luck-won v-wait' },
    el('div', {}, el('div', { class: `luck-picture${isNew ? ` new n${Math.min(streak, 3)}` : ''}` }, streakCharm(theme, streak)), el('b', {}, streak ? inARow(streak) : 'No streak'), el('small', {}, luck && isNew ? toCome(luck) : 'Win a new level to add to it')),
    el('div', {}, picture, name, detail));
  const acts = [
    from !== to && [REVEAL, () => {
      const full = Math.min(to, REWARD.stars);
      stars.set(full);
      show(full / REWARD.stars);
    }],
    given && [FILL, () => picture.classList.add('shake')],
    given && [SHAKE, () => {
      picture.classList.replace('shake', 'opened');
      show(1, true);
      name.textContent = grand ? 'Grand Reward!' : 'Reward opened!';
      detail.replaceChildren(rewardMarks(given));
    }],
  ].filter(Boolean);
  return { node, acts };
}
