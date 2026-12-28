// Which looks for the pieces a player may wear. One that has a price can be
// tried once, until the next real level ends, before it is bought.
import { THEME_PRICES } from '../config.js';
import { spend } from './wallet.js';

export const newThemes = () => ({ owned: [], tried: [], trying: null });

export const themePrice = id => THEME_PRICES[id] || 0;
export const ownsTheme = ({ themes }, id) => !themePrice(id) || themes.owned.includes(id);
export const canTry = (player, id) => !ownsTheme(player, id) && !player.themes.tried.includes(id);
export const themeToWear = ({ theme, themes }) => themes.trying || theme;

export const endTry = player => (player.themes.trying ? { ...player, themes: { ...player.themes, trying: null } } : player);

export function wearTheme(player, id) {
  if (!ownsTheme(player, id)) throw new Error(`The theme ${id} has not been bought`);
  return { ...endTry(player), theme: id };
}

export function tryTheme(player, id) {
  if (!canTry(player, id)) throw new Error(`The theme ${id} has had its try`);
  return { ...player, themes: { ...player.themes, tried: [...player.themes.tried, id], trying: id } };
}

export function buyTheme(player, id) {
  if (ownsTheme(player, id)) throw new Error(`The theme ${id} is already theirs`);
  const paid = spend(player, themePrice(id));
  return wearTheme({ ...paid, themes: { ...paid.themes, owned: [...paid.themes.owned, id] } }, id);
}
