// How the pieces look, a stall in the Market. A theme goes on at once; one not
// yet bought can be tried for a level first.
import { buyTheme, canTry, ownsTheme, themePrice, tryTheme, wearTheme } from '../economy/themes.js';
import { canAfford } from '../economy/wallet.js';
import { artIcon } from '../view/artIcon.js';
import { button, el } from '../view/dom.js';
import { THEMES, themeOf, useTheme, wornTheme } from '../view/pieceArt.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';
import { buyButton } from './till.js';

const PIECE = 38; // CSS pixels
const SHOWN = [{ kind: 'moon' }, { kind: 'crystal' }, { kind: 'potion' }, { kind: 'mushroom' }, { kind: 'candle' }, { kind: 'eye' }, { familiar: 'cat' }];

const pieces = theme => el('span', { class: 'theme-pieces' }, SHOWN.map(piece => artIcon(piece, PIECE, theme)));
const purse = player => el('p', { class: 'theme-purse' }, 'You have ', price(player.stardust.toLocaleString()));

// The art changes first, so that whatever watches the player draws the new one.
function put({ profile }, id, change) {
  useTheme(id);
  profile.update(player => change(player, id), `theme-${id}`);
}

export function themeStall(app) {
  const { profile, sound } = app, list = el('div', { class: 'mk-list' });

  function card(theme) {
    const { id, name } = theme, { player } = profile, { trying } = player.themes, on = id === wornTheme();
    const act = change => () => {
      put(app, id, change);
      if (change === buyTheme) sound.reward();
      show();
    };
    const worn = words => el('p', { class: 'mk-on' }, `${words} ✓`);
    const ways = ownsTheme(player, id) ? [on ? worn('On now') : button('Put it on', act(wearTheme), { class: 'button mk-buy', 'aria-label': `Put on ${name}` })]
      : [trying === id ? worn('On for one level') : canTry(player, id) && button('Try for a level', act(tryTheme), { class: 'button mk-buy', 'aria-label': `Try ${name} for a level` }),
        buyButton(player, { name, cost: themePrice(id), asks: true, run: act(buyTheme) })];
    return el('div', { class: `mk-card th-card${on ? ' on' : ''}`, 'data-theme': id }, el('h3', {}, name), pieces(theme), el('div', { class: 'th-ways' }, ways));
  }

  function show() { list.replaceChildren(...THEMES.map(card)); }

  show();
  return list;
}

// After a try: keep it, or go on without.
export function offerTheme(app, id, onClose) {
  const { profile, sound } = app, theme = themeOf(id), cost = themePrice(id), short = cost - profile.player.stardust, affordable = canAfford(profile.player, cost);
  openSheet({
    title: `Keep ${theme.name}?`,
    className: 'themes',
    body: [pieces(theme), purse(profile.player), el('p', { class: 'muted' }, affordable ? 'Your try is over. It is yours for good if you buy it.' : `Your try is over. It costs ${cost.toLocaleString()}, so you need ${short.toLocaleString()} more. You can buy it any time in the Market.`)],
    actions: [
      affordable && { label: 'Keep it', note: `${cost.toLocaleString()} stardust`, primary: true, run() { put(app, id, buyTheme); sound.reward(); } },
      { label: 'Not now', primary: !affordable },
    ].filter(Boolean),
    onClose,
  });
}
