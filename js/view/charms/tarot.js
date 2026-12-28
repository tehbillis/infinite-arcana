// Tarot foil: a cat on a broom, and a moon shrine.
import { broomRide } from './broomRide.js';
import { box, circ, crescent } from './kit.js';

const lines = '#1b1030', gilt = '#ffe08a';

// n: wins in a row, 0 to 3.
const streak = (g, n) => broomRide(g, n, {
  bristles: 'gold', strands: '#7a4210',
  trail: (to, d) => to.line(d, lines, 7).line(d, gilt, 3.8),
  dress: (to, at) => to.line(`M${at(-1, -4)}Q${at(5, 0)} ${at(12, -4)}`, gilt, 2),
});

// full: 0 to 1.
function reward(g, f, open) {
  const arch = (x, w, top, bottom) => `M${x} ${bottom}V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2}V${bottom}Z`;
  g.shadow(60, open ? 52 : 38);
  if (open) g.burst(60, 52, 54).part('M30 90L10 95V48Q12 30 30 24Z', 'blue').part('M90 90L110 95V48Q108 30 90 24Z', 'blue').marks([[20, 62, 6], [100, 62, 6]]);
  else if (f >= 1) g.glow(60, 50, 56);
  g.part(arch(26, 68, 14, 92), 'gold');
  if (open) g.part(arch(33, 54, 21, 86), 'hollow', { w: 0.7, rim: false }).part(crescent(60, 40, 9), 'gold', { w: 0.7 }).loot(60, 74, 0.86);
  else {
    g.part(arch(33, 54, 21, 86), 'blue', { w: 0.7, rim: false }).line('M60 22V86', lines, 2.4).beads([[56, 60], [64, 60]], 2);
    [[45, 44], [75, 44], [45, 60], [75, 60], [45, 75], [75, 75]].forEach(([x, y], i) => g.marks([[x, y, 5.6]], f > i / 6 ? '#ffe9a0' : '#1b4aa8'));
  }
  g.part(box(18, 88, 84, 7, 2), 'gold', { w: 0.7 }).part(circ(60, 14, 8.6), f >= 1 || open ? 'ivory' : 'dim', { w: 0.7 });
}

// Behind the cat and the owl, who are laid on top.
const multiplayer = {
  build: g => g.part('M8 92Q12 60 60 60T112 92Z', 'violet').star(60, 24, 18),
  cat: [32, 58, 60], owl: [88, 58, 60],
};

export default { streak, reward, multiplayer };
