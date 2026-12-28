// Storybook friends: a black kitten, and a friendly mimic.
import { box } from './kit.js';

const MOODS = ['sleep', 'shy', 'happy', 'joy'];
const crown = (g, x, y, k = 1) => g.part(`M${x - 15 * k} ${y}L${x - 18 * k} ${y - 15 * k}L${x - 8 * k} ${y - 8 * k}L${x} ${y - 20 * k}L${x + 8 * k} ${y - 8 * k}L${x + 18 * k} ${y - 15 * k}L${x + 15 * k} ${y}Q${x} ${y + 4 * k} ${x - 15 * k} ${y}Z`, 'gold', { w: 0.7 }).ball(x, y - 5 * k, 2.6 * k, 'ruby');

// n: wins in a row, 0 to 3.
function streak(g, n) {
  if (n > 2) g.glow(60, 50, 58);
  g.shadow(60, 46).part('M12 88Q10 74 28 76H92Q110 74 108 88Q104 97 60 97T12 88Z', 'ruby').step(2, () => g.rod(n > 1 ? 'M88 80Q110 74 103 52Q99 42 105 36' : 'M86 84Q104 84 98 74', 7, 'night'));
  g.part('M30 82Q28 58 60 58T90 82Q60 92 30 82Z', 'night').part('M27 48L24 17Q38 18 47 27Q60 23 73 27Q82 18 96 17L93 48Q92 76 60 76T27 48Z', 'night').flat('M31 26l3 13 8 -7ZM89 26l-3 13 -8 -7Z', '#ff8fb4').step(1, () => g.face(60, 52, 1.1, MOODS[n], n ? '#120c28' : '#e6dcff')).flat('M57 57h6L60 60Z', '#ff9cb8').line('M30 58l-11 -2M31 64l-10 3M90 58l11 -2M89 64l10 3', '#d6ccf6', 1.6, 0.8);
  if (n > 1) g.star(106, 33, 8);
  if (n > 2) crown(g, 60, 25, 0.95);
}

// full: 0 to 1.
function reward(g, f, open) {
  const teeth = y => `M${Array.from({ length: 7 }, (_, i) => `${24 + i * 10.6} ${y}q4 11 8 0Z`).join('M')}`, m = f >= 1 ? 'joy' : f >= 0.5 ? 'happy' : 'sleep';
  g.shadow(60, 50);
  const lid = (y, how) => g.part(`M13 ${y + 34}Q9 ${y} 38 ${y}H82Q111 ${y} 107 ${y + 34}Z`, 'wood').part(`M13 ${y + 34}Q9 ${y} 36 ${y}Q25 ${y + 8} 26 ${y + 34}ZM107 ${y + 34}Q111 ${y} 84 ${y}Q95 ${y + 8} 94 ${y + 34}Z`, 'gold', { w: 0.6 }).shine(52, y + 5, 11, 2.4, 0, 0.5).face(60, y + 17.5, 1.7, how, '#2c1440', false); // its mouth is the chest's own
  if (open) {
    g.burst(60, 52, 52).part('M16 40H104L107 68H13Z', 'hollow');
    lid(6, 'happy');
    g.flat(teeth(41), '#fffdf4').loot(60, 58, 0.86);
  }
  g.part(box(14, 64, 92, 29, 8), 'wood').part(box(14, 64, 13, 29, 6), 'gold', { w: 0.6 }).part(box(93, 64, 13, 29, 6), 'gold', { w: 0.6 }).line('M32 79H88', '#4a220c', 2, 0.4);
  if (open) return g.part('M42 62H78Q82 89 60 90T42 62Z', 'pink', { w: 0.8 }).line('M60 66V80', '#a83468', 2, 0.7);
  lid(27, m);
  g.part(box(12, 58, 96, 8, 4), 'gold', { w: 0.6 }).flat(teeth(66), '#fffdf4');
  return f >= 1 ? g.part('M50 65H70Q72 82 60 82T50 65Z', 'pink', { w: 0.6 }).twinkle([12, 18, 6], [108, 17, 6]) : g;
}

// Behind the cat and the owl, who are laid on top.
const multiplayer = {
  build: g => g.glow(60, 44, 44).star(60, 22, 17),
  cat: [33, 60, 66], owl: [88, 60, 66],
};

export default { streak, reward, multiplayer };
