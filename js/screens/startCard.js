// What the card that opens a level shows: where in the chapter this is, what is
// asked, and the scores to aim for.
import { isFlowing } from '../core/flow.js';
import { chapterOf, isFullMoonLevel, placeInChapter, signOf } from '../levels/chapters.js';
import { opensAt } from '../levels/introductions.js';
import { chapterPicture } from '../view/art/chapterSky.js';
import { signPath } from '../view/art/signs.js';
import { starSeal } from '../view/art/wax.js';
import { artIcon } from '../view/artIcon.js';
import { button, el, painted } from '../view/dom.js';
import { goalIcon, goalText } from './goals.js';

const GOAL_ICON = 40, BADGE_ICON = 24;
const NEW_FOR = 5; // levels a blocker is still marked as new
const BLOCKER_WORDS = {
  thorns: ['patch of thorns', 'patches of thorns'], shell: ['crystal shell', 'crystal shells'],
  tombstone: ['tombstone', 'tombstones'], nightshade: ['nightshade', 'nightshades'],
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
// blocker it holds. Anything met lately is marked as new.
function badges({ blockers, flow }, n) {
  const held = Object.entries(BLOCKER_WORDS).flatMap(([type, [one, many]]) => {
    const count = blockers.filter(blocker => blocker?.type === type).length;
    if (!count) return [];
    return el('li', {}, artIcon({ blocker: type }, BADGE_ICON), `${count} ${count === 1 ? one : many}`, newTag(type, n));
  });
  return isFlowing(flow) ? [el('li', { class: 'flows' }, 'Pieces follow the moonbeams', newTag('flow', n)), ...held] : held;
}

const seal = (stars, score) => el('span', { class: 'sc-seal' }, painted('span', 'wax', starSeal(stars)),
  el('b', { 'aria-label': `${score.toLocaleString()} for ${stars} stars` }, score.toLocaleString()));

// best: { stars, score } from an earlier win, if there is one.
const levelFace = (state, n, best) => begin => {
  const sign = signOf(chapterOf(n)), moon = isFullMoonLevel(n), [two, three] = state.starScores, extras = badges(state, n);
  return el('div', { class: 'sc-face' },
    el('span', { class: 'sc-numeral', 'aria-hidden': 'true' }, roman(n)),
    el('div', { class: 'sc-window', 'aria-hidden': 'true' }, painted('div', 'sc-sky', chapterPicture(sign, placeInChapter(n))), painted('span', 'sc-key', `<svg viewBox="0 0 24 24"><path d="${signPath(sign)}"/></svg>`)),
    el('div', { class: 'sc-plate' }, el('h2', {}, `Level ${n}`), el('span', {}, moon ? `${sign} · Full Moon` : `${sign} · ${placeInChapter(n)}`)),
    el('div', { class: 'sc-goals' }, state.goals.map(goal => el('p', { class: 'sc-goal' }, el('span', { class: 'sc-medal' }, goalIcon(goal, GOAL_ICON)), goalText(goal, state)))),
    el('p', { class: 'sc-moves' }, 'in ', el('strong', {}, String(state.movesLeft)), state.movesLeft === 1 ? ' move' : ' moves'),
    el('div', { class: 'sc-seals' }, seal(2, two), best ? el('span', { class: 'sc-best' }, 'Your best', el('b', {}, best.score.toLocaleString())) : el('span', { class: 'sc-best' }, 'to aim for'), seal(3, three)),
    extras.length > 0 && el('ul', { class: 'sc-badges' }, extras),
    button(state.moves ? 'Carry on' : 'Begin', begin, { class: 'button primary sc-begin' }));
};

export const levelCard = (state, n, best) => ({ label: `Level ${n}`, className: isFullMoonLevel(n) ? 'full-moon' : '', face: levelFace(state, n, best) });
