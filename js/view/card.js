// A tarot card's picture: painted art with the board's own pieces laid over it,
// in the theme the player has chosen. Or a whole card, in the design of the
// tarot deck the game is using. Styled in css/card.css.
import { DECK } from '../economy/deck.js';
import { deckNamed } from '../economy/decks.js';
import { artIcon } from './artIcon.js';
import { ARCANA, arcanaArt } from './art/arcana.js';
import { cardBack, room } from './art/cardArt.js';
import { hasPictures, pictureOf, usedDeck } from './deckArt.js';
import { el, painted } from './dom.js';

const SHARP = 1.1; // a little larger than shown, as cards lean and grow

// pieces: [what, x, y, width], in % of the picture; `wide` is its width in CSS pixels.
const picture = (art, pieces, wide) => {
  const root = painted('div', 'card-pic', art);
  root.append(...pieces.map(([what, x, y, width]) => el('span', { class: 'card-piece', style: { left: `${x}%`, top: `${y}%`, width: `${width}%` } }, artIcon(what, Math.round(wide * width / 100 * SHARP)))));
  return root;
};

// Up to three pieces, side by side.
const SPREAD = { 0: [], 1: [[50, 1]], 2: [[30, 0.8], [70, 0.8]], 3: [[22, 0.6], [50, 0.6], [78, 0.6]] };
// size: how much of the width one piece alone takes, in %.
export function roomPicture(colour, things, { wide, size, y = 50, fullMoon }) {
  const root = picture(room(colour, { fullMoon }), things.map((what, i) => [what, SPREAD[things.length][i][0], y, size * SPREAD[things.length][i][1]]), wide);
  root.classList.add('room');
  return root;
}

const FAMILIARS = ['cat', 'owl'], SPECIALS = ['prism'];
const pieceNamed = name => ({ [FAMILIARS.includes(name) ? 'familiar' : SPECIALS.includes(name) ? 'special' : 'kind']: name });
const arcanaPicture = (name, wide) => picture(arcanaArt(name), ARCANA[name].pieces.map(([piece, ...place]) => [pieceNamed(piece), ...place]), wide);

// Fill a card from a deck: with its picture, or with what the first deck paints
// there, which also stands in for a picture that can't be had.
export function fillCard(card, what, painting, deck = usedDeck()) {
  card.classList.toggle('whole', hasPictures(deck));
  if (!hasPictures(deck)) return card.replaceChildren(...painting());
  const picture = el('img', { src: pictureOf(deck, what), alt: '', draggable: 'false', decoding: 'async' });
  picture.addEventListener('error', () => {
    card.classList.remove('whole');
    picture.replaceWith(...painting());
  });
  card.style.setProperty('--stock', deckNamed(deck).stock);
  card.replaceChildren(picture);
}

// The Moon, as the Moon Tasks' bonus.
export const moonCard = wide => [arcanaPicture('The Moon', wide), el('b', { class: 'card-name' }, 'The Moon')];

const LONG_NAME = 14;
const words = (name, wide) => [el('span', { class: 'card-top' }, ARCANA[name].num), arcanaPicture(name, wide), el('b', { class: `card-name${name.length > LONG_NAME ? ' long' : ''}` }, name)];

// One of the Major Arcana, by its number. plain: without its name and number, where they would be too small to read.
export function tarotFace(className, i, wide, { deck, plain = false } = {}) {
  const card = el('span', { class: `${className} card` }), { name } = DECK[i];
  fillCard(card, i, () => (plain ? [arcanaPicture(name, wide)] : words(name, wide)), deck);
  return card;
}

export function tarotBack(className, { colour = 'violet', deck } = {}) {
  const card = el('span', { class: `${className} card` });
  fillCard(card, 'back', () => [painted('div', 'card-pic back', cardBack(colour))], deck);
  return card;
}
