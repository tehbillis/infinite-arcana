// The Shared Cauldron: a glass one, so the brew shows as it rises, over a
// fire. Styled in css/brew.css.
import { r2, rg, s4, uniq } from './draw.js';

const TOP = 26, FLOOR = 100, MID = 70;
const GLASS = `M26 ${TOP}C8 48 14 84 40 96C54 102 86 102 100 96C126 84 132 48 114 ${TOP}Z`;
const flame = (x, h, cls) => `<path class="fl${cls % 2 ? ' b' : ''} f${cls}" d="M${x - 6} 124C${x - 6} ${r2(124 - h * 0.5)} ${x - 1.4} ${r2(124 - h * 0.7)} ${x} ${124 - h}C${x + 1.4} ${r2(124 - h * 0.7)} ${x + 6} ${r2(124 - h * 0.5)} ${x + 6} 124Z"/>`;

// full: from 0 to 1. marks: how many are spaced up its side.
export function glassCauldron(full, marks) {
  const y = r2(FLOOR - full * (FLOOR - TOP - 6));
  const notches = Array.from({ length: marks }, (_, i) => {
    const at = (i + 1) / marks, h = r2(FLOOR - at * (FLOOR - TOP - 6));
    return `<path class="bw-notch${full >= at ? ' on' : ''}" d="M${MID - 9} ${h}h18"/><path class="bw-star${full >= at ? ' on' : ''}" d="${s4(MID, h, 4.6)}"/>`;
  }).join('');
  const bubbles = [[44, 0], [58, 1.3], [84, 0.6], [97, 2]].map(([x, wait]) => `<circle class="bw-bubble" cx="${x}" cy="${FLOOR - 6}" r="2.6" style="--rise:${r2(y - FLOOR + 10)}px;animation-delay:-${wait}s"/>`).join('');
  return uniq(`<svg class="bw-pot" viewBox="0 0 140 130" aria-hidden="true"><defs>${rg('bwFire', MID, 118, 56, 'var(--aF1)', 0.7, [0.45, 0.28])}<clipPath id="bwIn@"><path d="${GLASS}"/></clipPath></defs>`
    + `<ellipse cx="${MID}" cy="116" rx="56" ry="13" fill="url(#bwFire@)"/>`
    + [[52, 20, 1], [64, 27, 2], [77, 25, 1], [89, 19, 2], [70, 14, 3]].map(([x, h, c]) => flame(x, h, c)).join('')
    + `<path class="bw-iron" d="M34 90L24 124H32L44 97ZM106 90L116 124H108L96 97Z"/>`
    + `<path class="bw-glass" d="${GLASS}"/><g clip-path="url(#bwIn@)">`
    + (full > 0 ? `<rect class="bw-brew" x="8" y="${y}" width="124" height="90"/><ellipse class="bw-top" cx="${MID}" cy="${y}" rx="60" ry="4.5"/>${bubbles}` : '')
    + `</g>${notches}<path class="bw-shine" d="M25 48C20 62 25 78 36 86"/>`
    + `<path class="bw-line" d="${GLASS}"/><rect class="bw-rim" x="18" y="19" width="104" height="11" rx="5.5"/><path class="bw-riml" d="M25 22.6H112"/></svg>`);
}
