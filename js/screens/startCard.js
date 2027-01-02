// What the card that opens a level shows: what is asked, pictured and in words,
// and the scores to aim for.
import { isFlowing } from '../core/flow.js';
import { chapterOf, isFullMoonLevel, placeInChapter, signOf } from '../levels/chapters.js';
import { opensAt } from '../levels/introductions.js';
import { artIcon } from '../view/artIcon.js';
import { roomPicture } from '../view/card.js';
import { button, el } from '../view/dom.js';
import { goalIcon, goalPiece, goalText } from './goals.js';

const GOAL_ICON = 38, BADGE_ICON = 24, WIDE = 320; // CSS pixels
const ROOMS = ['violet', 'teal', 'crimson', 'blue', 'pink', 'green']; // one for each chapter, in turn
const NEW_FOR = 5; // levels a blocker is still marked as new
const BLOCKER_WORDS = {
  thorns: ['patch of thorns', 'patches of thorns'], shell: ['crystal shell', 'crystal shells'],
  tombstone: ['tombstone', 'tombstones'], nightshade: ['nightshade', 'nightshades'], lantern: ['colour lantern', 'colour lanterns'], ghost: ['ghost', 'ghosts'], gate: ['moon gate', 'moon gates'], pot: ['bubbling pot', 'bubbling pots'],
};
const NUMERALS = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

function roman(n) {
  let out = '', left = n;
  for (const [value, letters] of NUMERALS) {
    for (; left >= value; left -= value) out += letters;
  }
  return out;
}

const newTag = (thing, n) => n >= opensAt(thing) && n < opensAt(thing) + NEW_FOR && el('em', {}, 'new');

// What is different about this board: how it flows, and how many of each
// blocker it holds, but for ghosts that are a goal already. Anything met lately
// is marked as new.
function badges({ blockers, flow, ebb, goals }, n) {
  const held = Object.entries(BLOCKER_WORDS).flatMap(([type, [one, many]]) => {
    const count = blockers.filter(blocker => blocker?.type === type && !blocker.corner).length; // a wide one by its first cell
    if (!count || type === 'ghost' && goals.some(goal => goal.type === 'ghosts')) return [];
    return el('li', {}, artIcon({ blocker: type }, BADGE_ICON), `${count} ${count === 1 ? one : many}`, newTag(type, n));
  });
  if (ebb) return [el('li', { class: 'flows' }, 'The tide turns at each Full Moon', newTag('tide', n)), ...held];
  const pairs = flow.mirrors.length;
  if (pairs) return [el('li', {}, artIcon({ mirror: 'out' }, BADGE_ICON), pairs === 1 ? '1 pair of mirrors' : `${pairs} pairs of mirrors`, newTag('mirrors', n)), ...held];
  return isFlowing(flow) ? [el('li', { class: 'flows' }, 'Pieces follow the moonbeams', newTag('flow', n)), ...held] : held;
}

const aim = (stars, score) => el('span', { class: 'sc-aim' }, el('i', { 'aria-hidden': 'true' }, '★'.repeat(stars)), el('b', { 'aria-label': `${score.toLocaleString()} for ${stars} stars` }, score.toLocaleString()));

// best: { stars, score } from an earlier win, and luck: what a winning streak
// brings, if there are any. charms: from openingCharms.js, to buy on the card.
// top: in the card's corner. kicker: under the title. n: to mark what is new.
export const cardFace = (state, { top, room, title, kicker, fullMoon = false, best, luck, charms, note, n = Infinity }) => begin => {
  const [two, three] = state.starScores, extras = badges(state, n);
  return el('div', { class: 'sc-face card' },
    el('span', { class: 'card-top', 'aria-hidden': 'true' }, top),
    roomPicture(room, state.goals.map(goalPiece), { wide: WIDE, size: 46, y: 45, fullMoon }),
    el('div', { class: 'ribbon' }, el('h2', {}, title), kicker && el('span', {}, kicker)),
    el('div', { class: 'sc-goals' }, state.goals.map(goal => el('p', { class: 'sc-goal' }, goalIcon(goal, GOAL_ICON), goalText(goal, state)))),
    el('p', { class: 'sc-moves' }, 'in ', el('strong', {}, String(state.movesLeft)), state.movesLeft === 1 ? ' move' : ' moves'),
    el('div', { class: 'sc-aims' }, aim(2, two), best && el('span', { class: 'sc-best' }, 'Your best', el('b', {}, best.score.toLocaleString())), aim(3, three)),
    luck, charms?.root, note,
    extras.length > 0 && el('ul', { class: 'sc-badges' }, extras),
    button(state.moves ? 'Carry on' : 'Begin', event => { charms?.use(); begin(event); }, { class: 'button primary sc-begin' }));
};

function levelFace(state, n, { best, luck, charms }) {
  const sign = signOf(chapterOf(n)), fullMoon = isFullMoonLevel(n);
  return cardFace(state, { top: roman(n), room: ROOMS[chapterOf(n) % ROOMS.length], title: `Level ${n}`, kicker: `${sign} · ${fullMoon ? 'Full Moon' : placeInChapter(n)}`, fullMoon, best, luck, charms, n });
}

export const levelCard = (state, n, extras) => ({ label: `Level ${n}`, className: isFullMoonLevel(n) ? 'full-moon' : '', face: levelFace(state, n, extras) });
