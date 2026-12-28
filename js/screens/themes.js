// Choosing how the pieces look. Tapping a theme puts it on at once; one not
// yet bought can be tried for a level first.
import { buyTheme, canTry, ownsTheme, themePrice, tryTheme, wearTheme } from '../economy/themes.js';
import { canAfford } from '../economy/wallet.js';
import { artIcon } from '../view/artIcon.js';
import { button, el, sure } from '../view/dom.js';
import { THEMES, themeOf, useTheme, wornTheme } from '../view/pieceArt.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const PIECE = 38; // CSS pixels
const SHOWN = [{ kind: 'moon' }, { kind: 'crystal' }, { kind: 'potion' }, { kind: 'mushroom' }, { kind: 'candle' }, { kind: 'eye' }, { familiar: 'cat' }];

const pieces = theme => el('span', { class: 'theme-pieces' }, SHOWN.map(piece => artIcon(piece, PIECE, theme)));
const purse = player => el('p', { class: 'theme-purse' }, 'You have ', price(player.stardust.toLocaleString()));

// The art changes first, so that whatever watches the player draws the new one.
function put({ profile }, id, change) {
  useTheme(id);
  profile.update(player => change(player, id), `theme-${id}`);
}

export function openThemes(app) {
  const { profile, sound } = app;
  const body = el('div', {});

  const owned = theme => el('label', { class: 'theme' },
    el('input', { type: 'radio', name: 'theme', value: theme.id, checked: theme.id === wornTheme(), onchange: () => { put(app, theme.id, wearTheme); show(); } }),
    el('span', { class: 'theme-name' }, theme.name), pieces(theme));

  function forSale(theme) {
    const { player } = profile, { id, name } = theme, cost = themePrice(id), short = cost - player.stardust;
    const buy = () => {
      put(app, id, buyTheme);
      sound.reward();
      show();
    };
    return el('div', { class: 'theme for-sale' }, el('span', { class: 'theme-name' }, name), pieces(theme),
      el('div', { class: 'theme-buy' },
        player.themes.trying === id ? el('span', { class: 'muted small' }, 'On until your next level ends')
        : canTry(player, id) && button('Try for a level', () => { put(app, id, tryTheme); show(); }, { 'aria-label': `Try ${name} for a level` }),
        short > 0 ? button([price(cost.toLocaleString()), el('small', {}, `${short.toLocaleString()} short`)], null, { disabled: true, 'aria-label': `${name}: ${cost} stardust, ${short} short` })
        : sure(price(cost.toLocaleString()), 'Buy it?', buy, { class: 'button primary', 'aria-label': `Buy ${name} for ${cost} stardust` })));
  }

  function show() {
    body.replaceChildren(purse(profile.player), ...THEMES.map(theme => (ownsTheme(profile.player, theme.id) ? owned(theme) : forSale(theme))));
  }

  show();
  openSheet({ title: 'Choose your pieces', className: 'themes', body: [body], actions: [{ label: 'Done', primary: true }] });
}

// After a try: keep it, or go on without.
export function offerTheme(app, id, onClose) {
  const { profile, sound } = app, theme = themeOf(id), cost = themePrice(id), short = cost - profile.player.stardust, affordable = canAfford(profile.player, cost);
  openSheet({
    title: `Keep ${theme.name}?`,
    className: 'themes',
    body: [pieces(theme), purse(profile.player), el('p', { class: 'muted' }, affordable ? 'Your try is over. It is yours for good if you buy it.' : `Your try is over. It costs ${cost.toLocaleString()}, so you need ${short.toLocaleString()} more. You can buy it any time in Settings.`)],
    actions: [
      affordable && { label: 'Keep it', note: `${cost.toLocaleString()} stardust`, primary: true, run() { put(app, id, buyTheme); sound.reward(); } },
      { label: 'Not now', primary: !affordable },
    ].filter(Boolean),
    onClose,
  });
}
