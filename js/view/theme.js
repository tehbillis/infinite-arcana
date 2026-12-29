// The canvas's copy of the colours in css/theme.css.
import { KINDS } from '../config.js';

export function readTheme() {
  const style = getComputedStyle(document.documentElement);
  const read = name => style.getPropertyValue(`--${name}`).trim();
  return {
    pieces: Object.fromEntries(KINDS.map(kind => [kind, read(`piece-${kind}`)])),
    mirrors: [1, 2, 3, 4].map(n => read(`mirror-${n}`)),
    cream: read('piece-cream'),
    outline: read('outline'),
    foil: read('foil'),
    seal: read('seal'),
    moonlight: read('moonlight'),
    moonbeam: read('moonbeam'),
    cellGap: read('cell-gap'),
    cellDark: read('cell-dark'),
    cellLight: read('cell-light'),
    display: read('display'),
  };
}
