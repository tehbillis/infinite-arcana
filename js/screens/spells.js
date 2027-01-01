// The part of How to Play that lists every special piece, what each pairing
// does, and the powerups. The pictures of what is cleared come from the rules.
import { PAIRINGS, SPECIALS } from '../core/specials.js';
import { openPowerups } from '../economy/powerups.js';
import { LESSONS, TUTORIAL, hasMet } from '../levels/lessons.js';
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';

const ICON = 40, SIZE = 7, HEART = (SIZE * SIZE - 1) / 2; // the example board, and its middle cell
const BOARD = { cols: SIZE, rows: SIZE, open: Array(SIZE * SIZE).fill(true) };
const ONE_KIND = [2, 7, 12, 17, 22, 24, 29, 33, 37, 41, 46]; // where a Prism's kind might lie

const COMET = { special: 'cometRow' }, BOMB = { special: 'bomb' }, PRISM = { special: 'prism' }, RAVEN = { special: 'raven' };
export const SPELLS = [
  { of: 'cometRow', name: 'Comet', make: 'Match four in a line.', text: 'Clears the whole row or column it points along.', picture: [COMET] },
  { of: 'bomb', name: 'Moon Bomb', make: 'Match five in an L or a T.', text: 'Clears every piece touching it.', picture: [BOMB] },
  { of: 'prism', name: 'Prism', make: 'Match five in a line.', text: 'Clears every piece of the kind you swap it with. Tap it twice, and it takes whatever there is most of.', picture: [PRISM] },
  { of: 'raven', name: 'Raven', make: 'Match four in a square.', text: 'Clears the pieces beside it, then flies to whatever helps you most.', picture: [RAVEN], lesson: 'raven' },
];
export const PAIRS = [
  { of: 'comet+comet', text: 'A whole row and a whole column.', picture: [COMET, { special: 'cometCol' }] },
  { of: 'bomb+comet', text: 'Three rows and three columns.', picture: [COMET, BOMB] },
  { of: 'bomb+bomb', text: 'A blast five cells across.', picture: [BOMB, BOMB] },
  { of: 'comet+prism', text: 'The commonest pieces all turn into Comets, and all go off.', picture: [PRISM, COMET] },
  { of: 'bomb+prism', text: 'The commonest pieces all turn into Moon Bombs, and all go off.', picture: [PRISM, BOMB] },
  { of: 'prism+prism', text: 'The whole board!', picture: [PRISM, PRISM] },
  { of: 'comet+raven', text: 'The Raven carries the Comet off and sets it going where it helps most.', picture: [RAVEN, COMET], lesson: 'raven' },
  { of: 'bomb+raven', text: 'The Raven drops the Moon Bomb where it helps most.', picture: [RAVEN, BOMB], lesson: 'raven' },
  { of: 'raven+raven', text: 'Three Ravens take off.', picture: [RAVEN, RAVEN], lesson: 'raven' },
  { of: 'prism+raven', text: 'The commonest pieces all turn into Ravens, and all take off.', picture: [PRISM, RAVEN], lesson: 'raven' },
];

// The cells one clears, set off in the middle of the example board.
export function reach(name) {
  const { area } = SPECIALS[name] || PAIRINGS[name];
  return name === 'prism' || !area ? ONE_KIND : area(BOARD, HEART);
}

function reachPicture(name) {
  const lit = new Set(reach(name));
  return el('span', { class: 'sp-reach', 'aria-hidden': 'true' }, BOARD.open.map((_, i) => el('i', { class: lit.has(i) ? 'lit' : '' })));
}

const spell = ({ of, name, make, text, picture }) => el('li', { class: 'sp-spell' },
  el('span', { class: 'sp-icons', 'aria-hidden': 'true' }, picture.map(what => artIcon(what, ICON))),
  el('span', { class: 'sp-words' }, name && el('strong', {}, name), make && el('b', {}, make), el('span', {}, text)),
  reachPicture(of));

const power = ({ id, name, text }, count) => el('li', { class: 'sp-spell' },
  el('span', { class: 'sp-icons', 'aria-hidden': 'true' }, artIcon({ tool: id }, ICON)),
  el('span', { class: 'sp-words' }, el('strong', {}, name), el('span', {}, text), el('small', {}, `You have ${count}.`)));

const met = (player, id) => hasMet(player, LESSONS.find(lesson => lesson.id === id));

// Only what the player has come across.
export function spellBook(player) {
  const powers = openPowerups(player), known = ({ lesson }) => !lesson || met(player, lesson);
  return [
    TUTORIAL.every(lesson => hasMet(player, lesson)) && el('section', { class: 'sp-part' }, el('h3', {}, 'Special pieces'),
      el('p', {}, 'Swap one with any neighbour to set it off, or tap it twice. Matches leave it alone, so you can save it, but a blast that reaches it sets it off too.'), el('ul', {}, SPELLS.filter(known).map(spell))),
    met(player, 'pairings') && el('section', { class: 'sp-part' }, el('h3', {}, 'Better together'),
      el('p', {}, 'Swap two that are side by side.'), el('ul', {}, PAIRS.filter(known).map(spell))),
    powers.length > 0 && el('section', { class: 'sp-part' }, el('h3', {}, 'Powerups'),
      el('p', {}, 'Tap one below the board. They never use up a move. Win more from the Daily Fortune, Moon Tasks and the Astral Reward, or brew them at the Apothecary.'), el('ul', {}, powers.map(one => power(one, player.powerups[one.id])))),
  ].filter(Boolean);
}
