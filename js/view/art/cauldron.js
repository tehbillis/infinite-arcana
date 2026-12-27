// The Apothecary's hearth: a cauldron over a fire, steam, and lives as heart
// bubbles in an arc above it. Styled in css/apothecary.css. From Infinite Bubble.
import { heart, pol, r2, rg, uniq } from './draw.js';

const W = 328, MID = W / 2;
const repeat = (list, draw) => list.map(draw).join('');

// lives: how many of `max` are full.
export function hearth(lives, max) {
  const hearts = repeat(Array.from({ length: max }, (_, i) => i), i => {
    const [x, y] = pol(MID, 118, 104, -78 + (i * 156) / (max - 1));
    return `<g class="life${i < lives ? ' on' : ''}" style="--ld:${-i * 0.4}s"><circle class="hb" cx="${x}" cy="${y}" r="13"/><path class="hh" d="${heart(x, y + 1, 17)}"/><path class="hbl" d="M${r2(x - 8)} ${r2(y - 3)}A9 9 0 0 1 ${r2(x - 3)} ${r2(y - 8.5)}"/></g>`;
  });
  const bubbles = repeat([[-30, 0.2], [-8, 1.1], [16, 0.6], [36, 1.6], [-44, 1.4], [4, 1.9]], ([dx, wait]) => `<circle class="bub" cx="${MID + dx}" cy="${108 - Math.abs(dx) * 0.04}" r="${4 + (Math.abs(dx) % 3)}" style="--bd:${wait}s"/>`);
  const steam = repeat([[-26, 0], [6, 1.2], [30, 2.3]], ([dx, wait]) => `<path class="steam" style="--sd:${wait}s" d="M${MID + dx} 96C${MID + dx - 8} 84 ${MID + dx + 8} 74 ${MID + dx} 62"/>`);
  const flames = repeat([[-30, 24, 1], [-12, 32, 1], [8, 34, 1], [28, 26, 1], [-20, 20, 2], [0, 26, 2], [18, 20, 2], [-4, 14, 3], [10, 12, 3]], ([dx, h, hue]) => {
    const x = MID + dx;
    return `<path class="flame fl${hue}" d="M${x - 9} 214C${x - 9} ${214 - h * 0.5} ${x - 2} ${214 - h * 0.7} ${x} ${214 - h}C${x + 2} ${214 - h * 0.7} ${x + 9} ${214 - h * 0.5} ${x + 9} 214Z"/>`;
  });
  const puffs = repeat([[-20, 0], [10, 0.15], [30, 0.3]], ([dx, wait]) => `<circle class="puff" style="--pd:${wait}s" cx="${MID + dx}" cy="92" r="14"/>`);
  return uniq(`<svg viewBox="0 0 ${W} 224" aria-hidden="true"><defs>${rg('cdF', MID, 214, 90, '#ff8a3d', 0.7, [0.4, 0.25])}<clipPath id="cdB@"><ellipse cx="${MID}" cy="106" rx="66" ry="11"/></clipPath></defs>
<ellipse class="glowF" cx="${MID}" cy="210" rx="120" ry="40" fill="url(#cdF@)"/>
<path class="log" d="M${MID - 60} 212L${MID + 50} 202L${MID + 54} 212L${MID - 56} 222Z"/><path class="log" d="M${MID + 60} 212L${MID - 50} 202L${MID - 54} 212L${MID + 56} 222Z"/>
${flames}
<path class="iron" d="M${MID - 52} 196L${MID - 62} 214H${MID - 52}L${MID - 40} 198ZM${MID + 52} 196L${MID + 62} 214H${MID + 52}L${MID + 40} 198Z"/>
<path class="iron" d="M${MID - 72} 106C${MID - 92} 128 ${MID - 92} 170 ${MID - 60} 192C${MID - 30} 208 ${MID + 30} 208 ${MID + 60} 192C${MID + 92} 170 ${MID + 92} 128 ${MID + 72} 106Z"/>
<path class="ironL" d="M${MID - 74} 130C${MID - 76} 150 ${MID - 70} 168 ${MID - 56} 180"/>
<ellipse class="rim" cx="${MID}" cy="106" rx="76" ry="15"/><ellipse class="brew" cx="${MID}" cy="106" rx="66" ry="11"/>
<g clip-path="url(#cdB@)"><ellipse class="brewL" cx="${MID - 18}" cy="103" rx="34" ry="5"/>${bubbles}</g>
<path class="rimL" d="M${MID - 70} 102C${MID - 50} 94 ${MID + 50} 94 ${MID + 70} 102"/>
${steam}${puffs}${hearts}</svg>`);
}
