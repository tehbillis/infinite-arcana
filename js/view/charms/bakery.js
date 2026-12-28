// Witch’s bakery: bare biscuit until it is iced. A broom ride, and a star-topped pie.
import { broomRide } from './broomRide.js';
import { circ, oval, pol, s5 } from './kit.js';

const HUNDREDS = ['#ff5a8c', '#46a8fc', '#ffcf36', '#46cc6c', '#8c4cf0', '#ffffff'];
const sprinkles = (g, spots) => spots.forEach(([x, y], i) => { const [dx, dy] = pol(0, 0, 2.4, i * 67); g.line(`M${x - dx} ${y - dy}L${x + dx} ${y + dy}`, HUNDREDS[i % 6], 2.4); });
const pricks = spots => spots.map(([x, y]) => circ(x, y, 1.1)).join('');
const dots = (x1, x2, y, count) => Array.from({ length: count }, (_, i) => [x1 + i * (x2 - x1) / (count - 1), y]);

// n: wins in a row, 0 to 3.
const streak = (g, n) => broomRide(g, n, {
  bristles: 'pink', strands: '#ffffff',
  // Plain cookies, pricked before baking, until a win ices them.
  star: (to, x, y, on, i) => (on ? to.star(x, y, 10, ['pink', 'blue', 'violet'][i]).line(s5(x, y, 6.2, 3.4), '#fff', 1.3) : to.part(s5(x, y, 9, 5), 'dim', { w: 0.7 }).flat(pricks([[x, y - 3], [x - 3, y + 1.6], [x + 3, y + 1.6]]), '#8c4c18', 0.8)),
  moon: (to, d, on) => { to.part(d, on ? 'ivory' : 'dim'); if (on) sprinkles(to, [[100, 9], [110, 17], [113, 29], [107, 40], [97, 45], [106, 27]]); else to.flat(pricks([[104, 12], [110, 21], [110, 32], [103, 41]]), '#8c4c18', 0.8); },
  // Icing sugar and hundreds and thousands, shaken out behind.
  trail: (to, d, i) => { to.line(d, '#fff6ea', 4.6, 0.9); sprinkles(to, [[8, 91], [14, 94], [20, 80], [27, 82], [34, 66], [42, 70]].slice(0, i * 2)); },
  dress: (to, at, dot) => to.line(`M${at(-1, -4)}Q${at(5, 0)} ${at(12, -4)}`, '#ff94bc', 2.6).flat(dot(5.6, -1, 2.4), '#ffcf36').flat(`M${at(-4, -27)}L${at(-3.4, -21)}L${at(0, -24)}ZM${at(17, -27)}L${at(16.4, -21)}L${at(13, -24)}Z`, '#ff94bc'),
});

// full: 0 to 1.
function reward(g, f, open) {
  g.shadow(60, 46);
  if (open) g.burst(60, 50, 56); else if (f) g.glow(60, 44, 20 + 34 * f);
  g.part('M16 64H104L94 90Q60 96 26 90Z', 'blue').line('M30 70l5 18M45 71l2 19M60 71v20M75 71l-2 19M90 70l-5 18', '#fff', 1.8, 0.5);
  const crust = y => { g.part(`M12 ${y}Q18 ${y - 32} 60 ${y - 32}T108 ${y}Q60 ${y + 9} 12 ${y}Z`, f > 0.4 || open ? 'ruby' : 'dim').line(`M30 ${y - 21}Q48 ${y - 10} 54 ${y + 3}M50 ${y - 31}Q74 ${y - 18} 82 ${y + 2}M90 ${y - 21}Q72 ${y - 10} 66 ${y + 3}M70 ${y - 31}Q46 ${y - 18} 38 ${y + 2}`, '#8c4c18', 7).line(`M30 ${y - 21}Q48 ${y - 10} 54 ${y + 3}M50 ${y - 31}Q74 ${y - 18} 82 ${y + 2}M90 ${y - 21}Q72 ${y - 10} 66 ${y + 3}M70 ${y - 31}Q46 ${y - 18} 38 ${y + 2}`, f > 0.4 || open ? '#f0b45c' : '#f0d8a8', 4.6).star(60, y - 18, 10, f >= 1 || open); };
  if (open) { g.part(oval(60, 65, 44, 8), 'hollow').loot(60, 57).turned(-12, 60, 26, () => crust(34)); } else crust(63);
  dots(16, 104, 65, 12).forEach(([x, y]) => g.ball(x, y, 4.6, 'wood', { rim: false }));
  if (f >= 1 && !open) g.line('M42 20q-5 -6 0 -12M78 20q-5 -6 0 -12', '#fff', 2.6, 0.6);
  return g;
}

// A plate behind the cat and the owl, who are laid on top.
const multiplayer = {
  build: g => g.part(oval(60, 84, 52, 9), 'pink').star(60, 24, 16),
  cat: [34, 56, 62], owl: [87, 56, 62],
};

export default { streak, reward, multiplayer };
