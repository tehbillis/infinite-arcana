// Choosing how the pieces look. Tapping a theme puts it on at once.
import { artIcon } from '../view/artIcon.js';
import { el } from '../view/dom.js';
import { THEMES, themeOf, useTheme } from '../view/pieceArt.js';
import { openSheet } from './sheet.js';

const PIECE = 38; // CSS pixels
const SHOWN = [{ kind: 'moon' }, { kind: 'crystal' }, { kind: 'potion' }, { kind: 'mushroom' }, { kind: 'candle' }, { kind: 'eye' }, { familiar: 'cat' }];

export function openThemes({ profile }) {
  const inUse = themeOf(profile.player.theme);
  openSheet({
    title: 'Choose your pieces',
    className: 'themes',
    body: THEMES.map(theme => el('label', { class: 'theme' },
      el('input', {
        type: 'radio', name: 'theme', value: theme.id, checked: theme === inUse,
        onchange() {
          useTheme(theme.id);
          profile.update(player => ({ ...player, theme: theme.id }));
        },
      }),
      el('span', { class: 'theme-name' }, theme.name),
      el('span', { class: 'theme-pieces' }, SHOWN.map(piece => artIcon(piece, PIECE, theme))))),
    actions: [{ label: 'Done', primary: true }],
  });
}
