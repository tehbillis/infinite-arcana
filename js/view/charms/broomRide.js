// The cat flies up past three stars to the moon. Two themes have it, each made
// of its own stuff: `look` is what differs.
import { box, circ, crescent } from './kit.js';

const K = 0.8; // the rider's size
const SPOTS = [[40, 79], [48, 71], [62, 58], [79, 45]], STARS = [[11, 51], [29, 28], [51, 11]];
const TRAILS = ['', 'M4 97Q9 93 15 88', 'M4 97Q14 84 30 75', 'M4 97Q20 78 47 62'];

export function broomRide(g, n, look) {
  const [x, y] = SPOTS[n], at = (dx, dy) => `${(x + dx * K).toFixed(1)} ${(y + dy * K).toFixed(1)}`, dot = (dx, dy, r) => circ(x + dx * K, y + dy * K, r * K);
  if (n > 2) g.glow(97, 25, 42);
  const moon = crescent(96, 26, 21, -1);
  if (look.moon) look.moon(g, moon, n > 2); else g.part(moon, n > 2 ? 'gold' : 'dim');
  if (n) look.trail(g, TRAILS[n], n);
  STARS.forEach(([sx, sy], i) => g.step(i + 1, () => { if (n > i) g.glow(sx, sy, 16); if (look.star) look.star(g, sx, sy, n > i, i); else g.star(sx, sy, n > i ? 9.4 : 8, n > i); }));
  g.turned(-26, x, y, () => {
    g.rod(`M${at(-14, 5)}L${at(30, 5)}`, 3.4, 'wood')
      .part(`M${at(-13, -2)}Q${at(-24, -9)} ${at(-41, -7)}L${at(-37, 0)}L${at(-44, 5)}L${at(-37, 10)}L${at(-41, 17)}Q${at(-24, 18)} ${at(-13, 12)}Z`, look.bristles, { w: 0.7 })
      .line(`M${at(-19, 3)}L${at(-34, 1)}M${at(-19, 8)}L${at(-34, 10)}`, look.strands, 1.5)
      .part(box(x - 17 * K, y - 3 * K, 6 * K, 16 * K, 1.6), 'ruby', { w: 0.55, rim: false })
      .rod(`M${at(-4, 0)}Q${at(-15, -4)} ${at(-10, -17)}`, 3, 'night')
      .part(`M${at(-6, 5)}Q${at(-8, -13)} ${at(4, -14)}Q${at(15, -13)} ${at(16, 5)}Z`, 'night', { w: 0.62 })
      .part(`M${at(-6, -14)}L${at(-7, -32)}L${at(2, -26)}L${at(11, -26)}L${at(20, -32)}L${at(19, -14)}Q${at(6, -3)} ${at(-6, -14)}Z`, 'night', { w: 0.62 })
      .flat(dot(1.6, -17, 3.4) + dot(11.6, -17, 3.4), '#ffd95a').flat(dot(2.2, -17, 1.6) + dot(12.2, -17, 1.6), '#1b1030');
    look.dress(g, at, dot);
  });
  if (n > 2) g.twinkle([111, 58, 5], [18, 8, 5]);
}
