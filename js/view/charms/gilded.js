// Gilded enamel: a moonlit water lily, and a jewelled treasure chest.
import { box, oval, petal, pol, poly } from './kit.js';

const gem = (g, x, y, r, hue) => g.part(poly(Array.from({ length: 6 }, (_, i) => pol(x, y, r, i * 60 + 30))), hue, { w: Math.min(0.8, 0.3 + r / 22) }).flat(poly([pol(x, y, r * 0.55, -30), pol(x, y, r * 0.55, 30), [x, y]]), '#fff', hue === 'dim' ? 0.1 : 0.65);

// n: wins in a row, 0 to 3.
function streak(g, n) {
  if (n) g.glow(60, 56, 26 + n * 11);
  g.part('M8 82Q34 72 60 82T112 82Q104 96 60 96T8 82Z', 'teal');
  const set = [[[-76, 46], [76, 46]], [[-48, 52], [48, 52]], [[-22, 56], [22, 56]]];
  set.forEach((pair, i) => g.step(i + 1, () => pair.forEach(([turn, long]) => g.part(petal(60, 84, n > i ? long : 40, 24, n > i ? turn : turn * 0.28), n > i ? (i === 1 ? 'ivory' : 'pink') : 'dim', { w: 0.9 }))));
  if (n < 3) g.part(petal(60, 84, 44, 24, 0), n ? 'pink' : 'dim', { w: 0.9 }); else g.part(petal(60, 86, 32, 26, 0), 'ivory', { w: 0.9 }).ball(60, 62, 11, 'ivory').twinkle([60, 40, 6]);
}

// full: 0 to 1.
function reward(g, f, open) {
  g.shadow(60, 48);
  if (open) g.burst(60, 48, 52).part('M18 42Q16 12 38 9H82Q104 12 102 42Z', 'violet').part('M14 57L20 42H100L106 57Z', 'hollow', { w: 0.8 }).loot(60, 49);
  g.part(box(14, 56, 92, 36, 5), 'teal').part(box(26, 56, 10, 36), 'gold', { w: 0.6, rim: false }).part(box(84, 56, 10, 36), 'gold', { w: 0.6, rim: false }).beads([[31, 64], [31, 74], [31, 84], [89, 64], [89, 74], [89, 84]], 2.6, open || f > 0.5);
  if (!open) g.part('M13 55Q11 22 40 19H80Q109 22 107 55Z', 'teal').part('M25 55Q24 27 41 19H51Q36 27 36 55ZM95 55Q96 27 79 19H69Q84 27 84 55Z', 'gold', { w: 0.6, rim: false }).beads([[33, 32], [30, 45], [87, 32], [90, 45]], 2.6, f > 0);
  g.part(box(12, 51, 96, 8, 3), 'gold', { w: 0.6 });
  return gem(g, 60, 64, 13, open || f >= 1 ? 'ruby' : 'dim');
}

// Two cameos under a crown. The cat and the owl are laid on top.
const multiplayer = {
  build: g => g.part(oval(32, 56, 26, 33), 'violet').part(oval(88, 56, 26, 33), 'blue')
    .part(poly([[45.6, 24.2], [43.4, 8.4], [52.8, 15.6], [60, 4], [67.2, 15.6], [76.6, 8.4], [74.4, 24.2]]), 'gold', { w: 0.65 })
    .beads([[43.4, 6.9], [60, 2.6], [76.6, 6.9]], 2.2).beads([[52.8, 20.6], [60, 20.6], [67.2, 20.6]], 1.4),
  cat: [32, 57, 46], owl: [88, 57, 46],
};

export default { streak, reward, multiplayer };
