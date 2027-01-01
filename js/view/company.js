// The player's own familiars, standing in on the board for the cat and the owl
// the rules know. Every part of the screen asks here who is on show.
import { familiar } from '../economy/familiars.js';
import { familiarPicture } from './familiars/index.js';
import { wornTheme } from './pieceArt.js';

const DRAWN = 232; // pixels: as large as they are painted
let company = [];

// ids: from companyFor, or none. Their pictures take a moment to load.
export function keepCompany(ids) {
  company = ids;
  ids.forEach(id => portrait(id));
}

const portraits = new Map();
function portrait(id) {
  const key = `${wornTheme()} ${id}`;
  if (!portraits.has(key)) portraits.set(key, familiarPicture(id, DRAWN, wornTheme()));
  return portraits.get(key);
}

// Who a familiar's piece is shown as. On a generated board they are the first
// pieces made, so the first of the company has the first. Those left over are
// the cat and the owl.
export const shownAs = piece => company[piece.id - 1] || piece.familiar;
export const leader = () => company[0] || 'cat';
export const nameOf = piece => familiar(shownAs(piece))?.name || piece.familiar;

// Its picture once it has loaded, or null.
export function portraitOf(piece) {
  const id = company[piece.id - 1], image = id && portrait(id);
  return image?.complete && image.naturalWidth ? image : null;
}
