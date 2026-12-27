// The card that opens a level: dealt face down over the board, it turns over
// to show where in the chapter this is, what is asked, and the scores to aim
// for. Begin, or a touch on the board beside it, sends it away.
import { isFlowing } from '../core/flow.js';
import { chapterOf, isFullMoonLevel, placeInChapter, signOf } from '../levels/chapters.js';
import { opensAt } from '../levels/introductions.js';
import { chapterPicture } from '../view/art/chapterSky.js';
import { uniq } from '../view/art/draw.js';
import { signPath } from '../view/art/signs.js';
import { cardBack } from '../view/art/tarot.js';
import { starSeal } from '../view/art/wax.js';
import { artIcon } from '../view/artIcon.js';
import { button, el, painted } from '../view/dom.js';
import { prefersLessMotion } from '../view/motion.js';
import { goalIcon, goalText } from './goals.js';

const TURNED_AWAY = 480, FADED = 220; // ms, to match css/level.css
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
  return isFlowing(flow) ? [el('li', { class: 'flows' }, 'Pieces follow the arrows', newTag('flow', n)), ...held] : held;
}

const seal = (stars, score) => el('span', { class: 'sc-seal' }, painted('span', 'wax', starSeal(stars)),
  el('b', { 'aria-label': `${score.toLocaleString()} for ${stars} stars` }, score.toLocaleString()));

function face(state, n, best, begin) {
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
}

// onBegin runs when the card is sent away from the keyboard, so play can go on there.
export function createStartCard({ onBegin }) {
  const root = el('div', { class: 'sc', hidden: true });
  let timer = null, showing = false;

  function leave(how, time) {
    if (!showing) return;
    showing = false;
    root.classList.add(how);
    timer = setTimeout(() => { root.hidden = true; }, prefersLessMotion() ? 0 : time);
  }

  function begin({ detail }) {
    leave('turned', TURNED_AWAY);
    if (detail === 0) onBegin(); // pressed from the keyboard
  }

  return {
    root,
    isShowing: () => showing,
    // best: { stars, score } from an earlier win, if there is one.
    show(state, n, best) {
      clearTimeout(timer);
      showing = true;
      root.className = `sc${isFullMoonLevel(n) ? ' full-moon' : ''}`;
      const card = face(state, n, best, begin);
      root.replaceChildren(el('div', { class: 'sc-card', role: 'dialog', 'aria-label': `Level ${n}` }, el('div', { class: 'sc-turn' }, card, painted('div', 'sc-back', uniq(cardBack()).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')))));
      root.hidden = false;
      card.querySelector('.sc-begin').focus({ preventScroll: true });
    },
    dismiss: () => leave('gone', FADED),
    hide() {
      clearTimeout(timer);
      showing = false;
      root.hidden = true;
    },
  };
}
