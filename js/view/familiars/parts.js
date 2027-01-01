// Parts that several familiars share, drawn with the kit.
import { fill, line, oval } from './kit.js';

export const HORN = ['#f6e2b8', '#c99a5e', '#80522e'];
export const DARK = '#150d24';
export const BODY = 'M-13 2C-24 12 -30 28 -28 42Q-27 47 -21 47L21 47Q27 47 28 42C30 28 24 12 13 2Z';
export const dots = (list, colour, squash = 0.82, opacity = 1) => fill(list.map(([x, y, r]) => oval(x, y, r, r * squash)).join(''), colour, opacity);
// An oval of fur: tufts all round, swept down. n tufts, each d long.
export function shaggy(x, y, a, b, n = 18, d = 5) {
  const at = (t, r) => `${(x + (a + r) * Math.sin(t)).toFixed(1)} ${(y - (b + r) * Math.cos(t)).toFixed(1)}`, step = Math.PI * 2 / n;
  let path = `M${at(0, 0)}`;
  for (let i = 0; i < n; i++) { const t = i * step, mid = t + step / 2, down = mid < Math.PI ? step * 0.34 : -step * 0.34; path += `L${at(mid + down, d)}L${at(t + step, 0)}`; }
  return `${path}Z`;
}
export const tufts = (places, colour, w = 1.8) => line(places.map(([x, y]) => `M${x - 4} ${y}L${x - 1.6} ${y + 4}L${x} ${y}L${x + 1.6} ${y + 4}L${x + 4} ${y}`).join(''), colour, w);
export const water = (k, top = 36, hue = ['#8cdcf4', '#3a8ec8', '#1c4a88']) => { k.part(`M-52 ${top + 2}C-44 ${top - 4} -38 ${top + 4} -30 ${top}C-22 ${top - 4} -16 ${top + 4} -8 ${top}C0 ${top - 4} 6 ${top + 4} 14 ${top}C22 ${top - 4} 28 ${top + 4} 36 ${top}C42 ${top - 3} 48 ${top + 2} 52 ${top + 1}C54 ${top + 9} 46 50 34 50L-34 50C-46 50 -54 ${top + 9} -52 ${top + 2}Z`, hue, { on: line(`M-40 ${top + 7}L-24 ${top + 7}M-12 ${top + 10}L8 ${top + 10}M20 ${top + 7}L38 ${top + 7}`, '#e4fbff', 1.8) }); };

// A drawing made a little smaller, its feet where they were, when it reaches
// past the edge: moved across by x and down by y.
export const sized = (size, x, y, draw) => k => k.group(`translate(${x} ${(50 * (1 - size) + y).toFixed(1)}) scale(${size})`, () => draw(k));
