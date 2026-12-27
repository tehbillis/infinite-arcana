// The canvas's copy of the colours in css/theme.css.
import { KINDS } from '../config.js';

export function readTheme() {
  const style = getComputedStyle(document.documentElement);
  const read = name => style.getPropertyValue(`--${name}`).trim();
  return {
    pieces: Object.fromEntries(KINDS.map(kind => [kind, read(`piece-${kind}`)])),
    cream: read('piece-cream'),
    outline: read('outline'),
    foil: read('foil'),
    seal: read('seal'),
    moonlight: read('moonlight'),
    cell: read('card'),
    cellAlt: read('card2'),
    display: read('display'),
  };
}
