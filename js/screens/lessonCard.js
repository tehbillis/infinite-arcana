// A lesson's card: what is new, in a row of pictures and a few words. And what
// is asked of someone who skips it.
import { opensAt } from '../levels/introductions.js';
import { isTutorial } from '../levels/lessons.js';
import { moon, uniq } from '../view/art/draw.js';
import { artIcon } from '../view/artIcon.js';
import { streakCharm } from '../view/charm.js';
import { button, el, painted } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { openSheet } from './sheet.js';

const PIECE = 40, ROOM = 268, GAP = 4; // CSS pixels: a piece, and the width of the card's window
const WORDS = {
  '>': () => el('span', { class: 'ls-arrow' }, '→'),
  '+': () => el('span', { class: 'ls-arrow' }, '+'),
  seal: size => artIcon({ seal: 1 }, size),
  gold: size => artIcon({ seal: 2 }, size),
  star: () => el('span', { class: 'ls-star' }, icon('star')),
  stardust: () => el('span', { class: 'ls-star' }, icon('stardust')),
  moves: () => el('span', { class: 'ls-moves' }, el('b', {}, '7'), 'moves'),
  down: () => el('span', { class: 'ls-arrow' }, '↓'),
  up: () => el('span', { class: 'ls-arrow' }, '↑'),
  streak: size => el('span', { style: { width: `${size * 1.2}px` } }, streakCharm(null, 3)),
  moonDial: size => painted('span', 'ls-moon', uniq(`<svg viewBox="0 0 64 64" width="${size}" height="${size}">${moon(32, 32, 30, 1)}</svg>`)),
};

// lesson.picture: names of pieces and of the pictures above, or what artIcon takes.
export function lessonPicture({ picture }, largest = PIECE) {
  const size = Math.min(largest, Math.floor(ROOM / picture.length) - GAP);
  return el('div', { class: 'ls-picture', 'aria-hidden': 'true', style: { '--size': `${size}px` } },
    picture.map(item => (typeof item === 'object' ? artIcon(item, size) : WORDS[item]?.(size) || artIcon({ kind: item }, size))));
}

export const lessonKicker = (lesson, tutorial) => (isTutorial(lesson) ? `Tutorial · ${tutorial.indexOf(lesson) + 1} of ${tutorial.length}` : `New at level ${opensAt(lesson.id)}`);

const lessonFace = (lesson, { kicker, skip }) => begin => el('div', { class: 'sc-face ls-face card' },
  el('span', { class: 'ls-kicker' }, kicker),
  el('h2', {}, lesson.title),
  el('div', { class: 'ls-window' }, lessonPicture(lesson)),
  el('p', { class: 'ls-text' }, lesson.text),
  button('Let’s try it', begin, { class: 'button primary sc-begin' }),
  button(skip.label, skip.run, { class: 'ls-skip' }));

// onOne: this lesson only. onAll: every one, those still to come included.
export function askToSkip({ onOne, onAll }) {
  openSheet({
    title: 'Skip lessons?',
    body: [el('p', {}, 'Each new thing in the game comes with a short lesson. Skip just this one, or all of them?')],
    actions: [
      { label: 'Just this one', primary: true, run: onOne },
      { label: 'All lessons', note: 'You can turn them back on in Settings', run: onAll },
      { label: 'Keep learning' },
    ],
  });
}

export const lessonCard = (lesson, options) => ({ label: `${options.kicker}: ${lesson.title}`, className: 'lesson', face: lessonFace(lesson, options) });
