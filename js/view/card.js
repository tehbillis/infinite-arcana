// A tarot card's picture: painted art with the board's own pieces laid over it,
// in the theme the player has chosen. Styled in css/card.css.
import { artIcon } from './artIcon.js';
import { ARCANA, arcanaArt } from './art/arcana.js';
import { cardBack, room } from './art/cardArt.js';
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
export const arcanaPicture = (name, wide) => picture(arcanaArt(name), ARCANA[name].pieces.map(([piece, ...place]) => [pieceNamed(piece), ...place]), wide);
export const arcanaNumber = name => ARCANA[name].num;

export const backPicture = (colour = 'violet') => painted('div', 'card-pic back', cardBack(colour));
