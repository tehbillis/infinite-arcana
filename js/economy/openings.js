// Opening charms: special pieces bought on a level's card, to start it with.
// They are paid for as the level begins, in the same save as the action that
// puts them on the board.
import { OPENING_PRICES } from '../config.js';
import { spend } from './wallet.js';

export const OPENINGS = [
  { id: 'comet', name: 'Comet', piece: 'cometRow' },
  { id: 'bomb', name: 'Moon Bomb', piece: 'bomb' },
  { id: 'prism', name: 'Prism', piece: 'prism' },
].map(charm => ({ ...charm, price: OPENING_PRICES[charm.id] }));

export const openingPrice = gifts => OPENINGS.reduce((sum, { id, price }) => sum + (gifts.includes(id) ? price : 0), 0);
export const payOpening = (player, action) => (action.type === 'opening' ? spend(player, openingPrice(action.gifts)) : player);
