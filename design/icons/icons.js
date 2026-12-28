// Forty looks for Multiplayer on the menu: ten for each theme, drawn with the
// kit so each is made of its theme's own stuff.
import { box, circ, crescent, draw, oval, petal, pol, poly, s5 } from '../../js/view/charms/kit.js';

const both = make => [-1, 1].forEach(make);
const cute = (g, ...face) => g.theme === 'friends' && g.face(...face);

// ---- Things several of them use ----
const hat = (g, x, y, k, hue, band = 'gold') => g.part(`M${x - 8 * k} ${y}Q${x - 5 * k} ${y - 16 * k} ${x + 3 * k} ${y - 27 * k}Q${x + 5 * k} ${y - 14 * k} ${x + 9 * k} ${y}Z`, hue, { w: 0.8 * k })
  .part(oval(x, y, 17 * k, 4.6 * k), hue, { w: 0.8 * k }).flat(`M${x - 8 * k} ${y - 1.5 * k}Q${x} ${y + 2 * k} ${x + 9 * k} ${y - 1.5 * k}L${x + 8 * k} ${y - 7 * k}Q${x} ${y - 4 * k} ${x - 7 * k} ${y - 7 * k}Z`, band === 'gold' ? '#ffd24a' : band);
const witch = (g, x, y, k, cloak, skin = 'ivory') => {
  g.part(`M${x - 19 * k} ${y + 40 * k}Q${x - 21 * k} ${y + 12 * k} ${x} ${y + 9 * k}Q${x + 21 * k} ${y + 12 * k} ${x + 19 * k} ${y + 40 * k}Z`, cloak, { w: 0.9 * k }).part(circ(x, y, 13.5 * k), skin, { w: 0.85 * k });
  if (!cute(g, x, y + 2 * k, 0.6 * k)) g.flat(circ(x - 4.6 * k, y + 2 * k, 1.7 * k) + circ(x + 4.6 * k, y + 2 * k, 1.7 * k), '#2a1430').line(`M${x - 3.4 * k} ${y + 7 * k}q${3.4 * k} ${2.8 * k} ${6.8 * k} 0`, '#2a1430', 1.5 * k);
  hat(g, x, y - 8 * k, k, cloak);
  g.beads([[x, y + 19 * k]], 2.6 * k);
};
const cup = (g, x, y, k, hue = 'gold') => g.rod(`M${x - 18 * k} ${y - 20 * k}Q${x - 36 * k} ${y - 20 * k} ${x - 30 * k} ${y - 4 * k}Q${x - 26 * k} ${y + 6 * k} ${x - 13 * k} ${y + 8 * k}`, 4.4 * k).rod(`M${x + 18 * k} ${y - 20 * k}Q${x + 36 * k} ${y - 20 * k} ${x + 30 * k} ${y - 4 * k}Q${x + 26 * k} ${y + 6 * k} ${x + 13 * k} ${y + 8 * k}`, 4.4 * k)
  .rod(`M${x} ${y + 14 * k}V${y + 32 * k}`, 7 * k).part(`M${x - 17 * k} ${y + 40 * k}Q${x - 15 * k} ${y + 29 * k} ${x} ${y + 29 * k}Q${x + 15 * k} ${y + 29 * k} ${x + 17 * k} ${y + 40 * k}Z`, 'wood', { w: 0.8 * k })
  .part(`M${x - 22 * k} ${y - 28 * k}H${x + 22 * k}Q${x + 22 * k} ${y + 18 * k} ${x} ${y + 18 * k}Q${x - 22 * k} ${y + 18 * k} ${x - 22 * k} ${y - 28 * k}Z`, hue, { w: k }).shine(x - 12 * k, y - 14 * k, 6 * k, 2.6 * k, -70);
const pennant = (g, x, y, hue) => g.rod(`M${x} 95V${y + 3}`, 4.6, 'wood').ball(x, y, 5)
  .part(`M${x + 3} ${y + 7}Q${x + 14} ${y} ${x + 25} ${y + 7}T${x + 46} ${y + 6}L${x + 38} ${y + 20}L${x + 46} ${y + 35}Q${x + 35} ${y + 41} ${x + 25} ${y + 35}T${x + 3} ${y + 35}Z`, hue);
const laurel = (g, x, y, r, hue = 'teal') => both(s => [128, 104, 80, 56, 32].forEach(a => { const [px, py] = pol(x, y, r, s * a); g.part(petal(px, py, 15, 9, s * (a - 78)), hue, { w: 0.5 }); }));
const crown = (g, x, y, k, hue = 'gold') => g.part(poly([[x - 20 * k, y + 10 * k], [x - 23 * k, y - 12 * k], [x - 10 * k, y - 2 * k], [x, y - 18 * k], [x + 10 * k, y - 2 * k], [x + 23 * k, y - 12 * k], [x + 20 * k, y + 10 * k]]), hue, { w: 0.9 * k }).beads([[x - 23 * k, y - 14 * k], [x, y - 20 * k], [x + 23 * k, y - 14 * k]], 3 * k).beads([[x - 10 * k, y + 5 * k], [x, y + 5 * k], [x + 10 * k, y + 5 * k]], 2 * k);
const ring = (x, y, r, inner) => `${circ(x, y, r)}M${x - inner} ${y}a${inner} ${inner} 0 1 1 ${2 * inner} 0a${inner} ${inner} 0 1 1 ${-2 * inner} 0Z`;
const heart = (x, y, k) => `M${x} ${y + 20 * k}C${x - 34 * k} ${y - 2 * k} ${x - 20 * k} ${y - 24 * k} ${x} ${y - 9 * k}C${x + 20 * k} ${y - 24 * k} ${x + 34 * k} ${y - 2 * k} ${x} ${y + 20 * k}Z`;
const ribbon = (g, x, y, hue, k = 1) => both(s => g.part(poly([[x + s * 3 * k, y], [x + s * 20 * k, y + 34 * k], [x + s * 10 * k, y + 32 * k], [x + s * 4 * k, y + 40 * k], [x - s * 6 * k, y + 6 * k]]), hue, { w: 0.8 * k }));
const wing = (g, x, y, s, hue, k = 1) => [[34, 46, 17], [60, 50, 17], [86, 40, 16]].forEach(([turn, long, wide]) => g.part(petal(x, y, long * k, wide * k, s * turn), hue, { w: 0.75 }));
const ghost = (g, x, y, k, hue, mood) => g.part(`M${x - 17 * k} ${y + 26 * k}V${y - 2 * k}Q${x - 17 * k} ${y - 22 * k} ${x} ${y - 22 * k}Q${x + 17 * k} ${y - 22 * k} ${x + 17 * k} ${y - 2 * k}V${y + 26 * k}Q${x + 11 * k} ${y + 18 * k} ${x + 6 * k} ${y + 25 * k}Q${x} ${y + 18 * k} ${x - 6 * k} ${y + 25 * k}Q${x - 11 * k} ${y + 18 * k} ${x - 17 * k} ${y + 26 * k}Z`, hue).face(x, y - 3 * k, 0.75 * k, mood);
const mushroom = (g, x, y, k, hue) => g.part(`M${x - 11 * k} ${y}Q${x - 14 * k} ${y + 28 * k} ${x} ${y + 28 * k}Q${x + 14 * k} ${y + 28 * k} ${x + 11 * k} ${y}Z`, 'ivory').part(`M${x - 25 * k} ${y + 3 * k}Q${x - 24 * k} ${y - 26 * k} ${x} ${y - 26 * k}Q${x + 24 * k} ${y - 26 * k} ${x + 25 * k} ${y + 3 * k}Q${x} ${y + 11 * k} ${x - 25 * k} ${y + 3 * k}Z`, hue)
  .flat(oval(x - 11 * k, y - 11 * k, 4.6 * k, 3.6 * k) + oval(x + 5 * k, y - 17 * k, 5 * k, 3.6 * k) + oval(x + 15 * k, y - 5 * k, 3.6 * k, 3 * k), '#fff6e0').face(x, y + 13 * k, 0.55 * k);
const biscuit = (g, x, y, k, hue) => {
  g.part(`M${x - 8 * k} ${y + 8 * k}L${x - 26 * k} ${y + 12 * k}Q${x - 31 * k} ${y + 18 * k} ${x - 25 * k} ${y + 23 * k}L${x - 10 * k} ${y + 22 * k}L${x - 15 * k} ${y + 44 * k}Q${x - 9 * k} ${y + 51 * k} ${x - 3 * k} ${y + 45 * k}L${x} ${y + 34 * k}L${x + 3 * k} ${y + 45 * k}Q${x + 9 * k} ${y + 51 * k} ${x + 15 * k} ${y + 44 * k}L${x + 10 * k} ${y + 22 * k}L${x + 25 * k} ${y + 23 * k}Q${x + 31 * k} ${y + 18 * k} ${x + 26 * k} ${y + 12 * k}L${x + 8 * k} ${y + 8 * k}Z`, 'dim', { w: 0.8 * k }).part(circ(x, y - 3 * k, 14 * k), 'dim', { w: 0.8 * k })
    .line(`M${x - 6 * k} ${y + 1 * k}q${6 * k} ${5 * k} ${12 * k} 0`, '#fff', 2 * k).flat(circ(x - 5 * k, y - 5 * k, 2 * k) + circ(x + 5 * k, y - 5 * k, 2 * k), '#4a2210').part(`M${x - 11 * k} ${y + 14 * k}Q${x} ${y + 19 * k} ${x + 11 * k} ${y + 14 * k}L${x + 9 * k} ${y + 28 * k}Q${x} ${y + 32 * k} ${x - 9 * k} ${y + 28 * k}Z`, hue, { w: 0.6, rim: false }).beads([[x, y + 20 * k], [x, y + 26 * k]], 2 * k);
};
const mug = (g, x, y, s, hue) => g.rod(`M${x + s * 14} ${y - 6}Q${x + s * 29} ${y - 6} ${x + s * 27} ${y + 7}Q${x + s * 25} ${y + 16} ${x + s * 13} ${y + 14}`, 4.6, hue).part(box(x - 16, y - 16, 32, 40, 7), hue).part(oval(x, y - 15, 16, 5), 'wood', { w: 0.7, rim: false }).part(oval(x - 4, y - 18, 6, 4.4), 'ivory', { w: 0.5, rim: false }).part(oval(x + 5, y - 16, 5, 3.8), 'pink', { w: 0.5, rim: false });
const goblet = (g, x, y, turn, hue) => g.turned(turn, x, y, () => g.rod(`M${x} ${y + 6}V${y + 32}`, 5).part(oval(x, y + 35, 14, 4.6), 'gold', { w: 0.8 }).part(`M${x - 17} ${y - 24}H${x + 17}Q${x + 19} ${y + 10} ${x} ${y + 11}Q${x - 19} ${y + 10} ${x - 17} ${y - 24}Z`, hue).beads([[x - 9, y - 12], [x, y - 12], [x + 9, y - 12]], 2.6));

// Each: [id, name, drawing, pictures], where pictures are the theme's own cat
// and owl, laid on top as [what, x, y, size].
const CAT = { familiar: 'cat' }, OWL = { familiar: 'owl' };
export const ICONS = {
  tarot: [
    ['witches', 'The two witches', g => { witch(g, 32, 52, 1, 'violet'); witch(g, 88, 52, 1, 'teal'); g.star(60, 24, 17).twinkle([12, 18, 5], [108, 18, 5]); }],
    ['swords', 'Crossed blades', g => { both(s => g.turned(s * 38, 60, 56, () => g.rod('M60 84V96', 5.5, 'wood').rod('M48 82H72', 5).part('M54.5 80L55.5 16L60 6L64.5 16L65.5 80Z', 'ivory', { w: 0.8 }))); g.part(circ(60, 53, 15), 'ruby', { w: 0.9 }).star(60, 53, 9.5); }],
    ['cards', 'Sun against Moon', g => {
      g.turned(-14, 38, 54, () => g.part(box(18, 18, 40, 66, 5), 'ruby').part(circ(38, 51, 11), 'gold', { w: 0.7, rim: false }).marks(Array.from({ length: 8 }, (_, i) => [...pol(38, 51, 20, i * 45), 3.4])));
      g.turned(14, 82, 54, () => g.part(box(62, 18, 40, 66, 5), 'night').part(crescent(82, 51, 14), 'gold', { w: 0.7, rim: false }).marks([[90, 50, 4], [74, 28, 3], [92, 74, 3]]));
    }],
    ['cup', 'Laurel cup', g => { laurel(g, 60, 52, 37); cup(g, 60, 48, 0.95); g.part(s5(60, 42, 11, 5.6), 'ruby', { w: 0.5, rim: false }); }],
    ['faces', 'Day and night', g => { g.part(Array.from({ length: 24 }, (_, i) => `${i ? 'L' : 'M'}${pol(42, 52, i % 2 ? 26 : 38, i * 15).join(' ')}`).join('') + 'Z', 'gold').part(circ(42, 52, 20), 'ivory', { w: 0.7, rim: false }).flat(circ(35, 49, 2.2) + circ(49, 49, 2.2), '#2a1430').line('M35 58q7 6 14 0', '#2a1430', 2); g.part(crescent(84, 52, 32), 'blue').line('M66 48q4 3 8 0', '#fff', 2.2).twinkle([100, 38, 7], [106, 62, 5]); }],
    ['rings', 'Bound rings', g => { g.part(ring(41, 56, 29, 18), 'gold').part(ring(79, 56, 29, 18), 'violet').line('M54 34A25 25 0 0 1 66 58', '#ffeaa0', 0.1).star(60, 22, 14); }],
    ['wheel', 'Wheel of Fortune', g => { g.part(circ(60, 51, 42), 'night'); for (let i = 0; i < 8; i++) { const [x, y] = pol(60, 51, 38, i * 45); g.rod(`M60 51L${x} ${y}`, 3.4); } for (let i = 0; i < 8; i++) { const [x, y] = pol(60, 51, 38, i * 45); g.ball(x, y, 7, ['ruby', 'blue', 'teal', 'violet'][i % 4], { rim: false }); } g.part(circ(60, 51, 14), 'gold', { rim: false }).part(s5(60, 51, 9, 4.6), 'ruby', { w: 0.5, rim: false }); }],
    ['familiars', 'Cat and owl', g => { g.part('M8 92Q12 60 60 60T112 92Z', 'violet').star(60, 24, 18); }, [[CAT, 32, 58, 60], [OWL, 88, 58, 60]]],
    ['pennants', 'Racing pennants', g => { pennant(g, 14, 12, 'ruby'); pennant(g, 66, 34, 'blue'); g.star(40, 78, 14).star(90, 16, 10); }],
    ['crowned', 'Two for one crown', g => { witch(g, 34, 60, 0.92, 'ruby'); witch(g, 86, 60, 0.92, 'blue'); crown(g, 60, 26, 1); }],
  ],
  friends: [
    ['witches', 'Witch pals', g => { witch(g, 33, 52, 1.05, 'violet'); witch(g, 87, 52, 1.05, 'teal'); g.star(60, 22, 16); }],
    ['stars', 'Star and moon', g => { g.part(crescent(84, 54, 31), 'blue').face(68, 58, 0.62, 'joy').part(s5(40, 52, 36, 21), 'gold').face(40, 52, 0.95); g.twinkle([100, 20, 6], [66, 16, 5]); }],
    ['cup', 'Happy cup', g => { cup(g, 60, 50, 1.12); g.face(60, 42, 0.95).star(20, 24, 9).star(100, 24, 9); }],
    ['ghosts', 'Three little ghosts', g => { ghost(g, 28, 60, 0.95, 'pink', 'joy'); ghost(g, 92, 60, 0.95, 'blue', 'joy'); ghost(g, 60, 52, 1.25, 'ivory', 'happy'); g.star(60, 16, 9); }],
    ['mushrooms', 'Mushroom mates', g => { mushroom(g, 34, 52, 1.12, 'ruby'); mushroom(g, 86, 56, 1, 'violet'); g.star(62, 20, 11); }],
    ['podium', 'On the podium', g => { g.part(box(8, 74, 34, 20, 4), 'blue').part(box(78, 80, 34, 14, 4), 'teal').part(box(42, 62, 36, 32, 4), 'ruby').star(25, 56, 17, 'pink').star(95, 62, 16, 'violet').star(60, 36, 24).face(60, 37, 0.62, 'joy').face(25, 57, 0.42).face(95, 63, 0.4); }],
    ['hearts', 'Two hearts', g => { g.part(heart(38, 46, 1.25), 'ruby').face(38, 42, 0.85, 'joy').part(heart(84, 56, 1.1), 'violet').face(84, 52, 0.75); g.star(72, 18, 9); }],
    ['ball', 'Friends in a crystal ball', g => { g.part('M26 94Q28 78 60 78T94 94Z', 'wood').part(circ(60, 47, 39), 'violet').part(circ(44, 54, 15), 'gold', { w: 0.7 }).face(44, 54, 0.58).part(circ(76, 54, 15), 'teal', { w: 0.7 }).face(76, 54, 0.58, 'joy').shine(42, 24, 11, 5, -35).twinkle([66, 28, 6]); }],
    ['familiars', 'Kitten and owlet', g => { g.glow(60, 44, 44).star(60, 22, 17); }, [[CAT, 33, 60, 66], [OWL, 88, 60, 66]]],
    ['flag', 'Cheery flag', g => { g.rod('M26 95V14', 6, 'wood').ball(26, 11, 6).part('M30 18Q52 6 74 18T112 18L102 40L112 64Q92 72 72 62T30 64Z', 'ruby').face(66, 38, 1.05, 'joy').star(100, 84, 9).star(56, 84, 9); }],
  ],
  gilded: [
    ['cup', 'Jewelled cup', g => { cup(g, 60, 50, 1.15, 'violet'); g.beads([[45, 28], [55, 28], [65, 28], [75, 28]], 2.8).ball(60, 46, 7.5, 'ruby', { rim: false }); }],
    ['medal', 'Star medal', g => { ribbon(g, 60, 54, 'ruby'); g.part(circ(60, 40, 33), 'blue').part(circ(60, 40, 23), 'ivory', { w: 0.7, rim: false }).star(60, 40, 16, true, { rim: false }); }],
    ['rings', 'Twin rings', g => { g.part(ring(42, 60, 28, 18), 'gold').part(ring(78, 60, 28, 18), 'gold').part(poly([[42, 6], [54, 18], [42, 34], [30, 18]]), 'ruby', { w: 0.8 }).part(poly([[78, 6], [90, 18], [78, 34], [66, 18]]), 'blue', { w: 0.8 }); }],
    ['crowns', 'Two crowns', g => { crown(g, 38, 38, 1.15, 'ruby'); crown(g, 82, 68, 1.15, 'blue'); g.star(88, 22, 11).star(30, 76, 11); }],
    ['butterflies', 'Dancing butterflies', g => { [[34, 58, 'violet', 'pink', -16], [86, 46, 'teal', 'blue', 16]].forEach(([x, y, top, low, turn]) => g.turned(turn, x, y, () => { both(s => g.part(petal(x, y + 2, 24, 17, s * 138), low, { w: 0.7 }).part(petal(x, y, 32, 24, s * 52), top, { w: 0.7 })); g.part(oval(x, y, 4, 15), 'gold', { w: 0.6 }); })); g.star(58, 18, 11); }],
    ['pennants', 'Enamel pennants', g => { pennant(g, 14, 12, 'violet'); pennant(g, 66, 34, 'teal'); g.star(40, 78, 14).star(90, 16, 10); }],
    ['circle', 'Circle of friends', g => { g.part(ring(60, 50, 41, 27), 'night'); for (let i = 0; i < 8; i++) { const [x, y] = pol(60, 50, 34, i * 45); g.ball(x, y, 8, ['ruby', 'blue', 'teal', 'pink'][i % 4], { rim: false }); } g.star(60, 50, 19); }],
    ['cameos', 'Cat and owl cameos', g => { both(s => g.part(oval(60 + s * 28, 56, 26, 33), s < 0 ? 'violet' : 'blue')); crown(g, 60, 17, 0.72); }, [[CAT, 32, 57, 46], [OWL, 88, 57, 46]]],
    ['winged', 'Winged star', g => { both(s => wing(g, 60 + s * 10, 62, s, 'ivory')); g.star(60, 52, 29).ball(60, 53, 7, 'ruby', { rim: false }); }],
    ['goblets', 'A toast', g => { goblet(g, 38, 50, 16, 'ruby'); goblet(g, 82, 50, -16, 'blue'); g.star(60, 14, 11).twinkle([44, 8, 4], [76, 8, 4]); }],
  ],
  bakery: [
    ['gingerbread', 'Gingerbread pair', g => { biscuit(g, 33, 47, 0.92, 'pink'); biscuit(g, 87, 47, 0.92, 'blue'); g.star(60, 20, 14); }],
    ['cup', 'Iced cup', g => { cup(g, 60, 50, 1.08, 'pink'); g.line('M40 30q5 8 10 0q5 8 10 0q5 8 10 0q5 8 10 0', '#fff', 3).star(60, 50, 10, true, { rim: false }); }],
    ['podium', 'Cake podium', g => { g.part(box(7, 72, 36, 22, 3), 'pink').part(box(77, 78, 36, 16, 3), 'teal').part(box(41, 56, 38, 38, 3), 'violet').line('M43 60q4.5 7 9 0q4.5 7 9 0q4.5 7 9 0q3 5 7 1', '#fff', 3).star(60, 32, 20).star(25, 56, 12, 'pink').star(95, 62, 12, 'blue'); }],
    ['familiars', 'Cat and owl biscuits', g => { g.part(oval(60, 84, 52, 9), 'pink').star(60, 24, 16); }, [[CAT, 34, 56, 62], [OWL, 87, 56, 62]]],
    ['cupcakes', 'Two cupcakes', g => { [[32, 'pink', 'violet'], [88, 'teal', 'ruby']].forEach(([x, top, base]) => { g.part(poly([[x - 21, 58], [x + 21, 58], [x + 15, 92], [x - 15, 92]]), base).line(`M${x - 10} 62L${x - 7} 90M${x} 62V90M${x + 10} 62L${x + 7} 90`, '#fff', 2, 0.6).part(`M${x - 25} 58Q${x - 28} 43 ${x - 15} 41Q${x - 14} 27 ${x} 25Q${x + 14} 27 ${x + 15} 41Q${x + 28} 43 ${x + 25} 58Q${x} 66 ${x - 25} 58Z`, top).beads([[x - 12, 50], [x + 2, 40], [x + 12, 52]], 2.4); }); g.star(32, 18, 10).star(88, 18, 10); }],
    ['hats', 'Witch hat biscuits', g => { hat(g, 35, 80, 1.55, 'violet'); hat(g, 85, 80, 1.55, 'teal'); g.star(60, 24, 14); }],
    ['pie', 'A pie to share', g => { g.part(circ(60, 51, 42), 'dim'); ['ruby', 'violet', 'blue', 'teal', 'gold', 'pink'].forEach((hue, i) => { const [a, b] = [pol(60, 51, 35, i * 60 + 4), pol(60, 51, 35, i * 60 + 56)], c = pol(60, 51, 5, i * 60 + 30); g.part(`M${c.join(' ')}L${a.join(' ')}A35 35 0 0 1 ${b.join(' ')}Z`, hue, { w: 0.6, rim: false }); }); g.star(60, 51, 13, 'ivory', { rim: false }); }],
    ['rosette', 'Prize rosette', g => { ribbon(g, 60, 54, 'violet'); g.part(Array.from({ length: 12 }, (_, i) => { const [x, y] = pol(60, 40, 32, i * 30 + 30), [qx, qy] = pol(60, 40, 43, i * 30 + 15); return `${i ? '' : `M${pol(60, 40, 32, 0).join(' ')}`}Q${qx} ${qy} ${x} ${y}`; }).join('') + 'Z', 'pink').part(circ(60, 40, 22), 'ivory', { w: 0.7, rim: false }).star(60, 40, 15, true, { rim: false }); }],
    ['flags', 'Biscuit flags', g => { pennant(g, 14, 12, 'pink'); pennant(g, 66, 34, 'teal'); g.star(40, 78, 14).star(90, 16, 10); }],
    ['cocoa', 'Cocoa for two', g => { mug(g, 36, 62, -1, 'violet'); mug(g, 84, 62, 1, 'teal'); g.line('M30 34q-5 -7 0 -13M90 34q5 -7 0 -13', '#fff', 3, 0.7).star(60, 26, 13); }],
  ],
};

// picture(what, size) gives an address for one of the theme's own pieces.
export function menuIcon(theme, id, picture) {
  const [, , build, pictures = []] = ICONS[theme].find(icon => icon[0] === id);
  const laid = pictures.map(([what, x, y, size]) => `<image href="${picture(what, theme)}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"/>`).join('');
  return draw(theme, build).replace('</svg>', `${laid}</svg>`);
}
