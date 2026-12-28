// The menu's shelf as the game draws it, with one Multiplayer icon on it.
import { cardOnStand, cauldron, globe } from '../../js/view/art/curios.js';

const SIGN = 'aries';
export const shelf = icon => `<div>${[[globe(SIGN), 'Star Map'], [cardOnStand(), 'Fortune'], [cauldron(), 'Apothecary'], [icon, 'Multiplayer']].map(([art, name]) => `<span>${art}${name}</span>`).join('')}</div>`;
