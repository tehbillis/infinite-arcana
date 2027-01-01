// The robin, the platypus and the leopard slug.
import { both, fill, line, oval, star, sym } from './kit.js';
import { BODY, DARK, dots, sized } from './parts.js';

// ---- Robin: side on, with nothing on its head, or it looks like an orange with a leaf ----
const ROBIN = ['#b89674', '#7c5c40', '#422e1e'], WINGS = ['#a07c5a', '#674a32', '#35241a'], BEAK = ['#8a86a8', '#4a4058', '#201c38'], RED = '#f2622a', BIB = '#a9b8c8';
const bib = d => line(d, BIB, 7) + fill(d, RED);
const legs = (k, d) => k.tube(d, 2, ['#9a7a8a', '#5c4454', '#2c1c2c']);
const branch = (k, y = 47) => k.part(`M-50 ${y - 2}C-28 ${y - 6} 26 ${y + 2} 51 ${y - 5}Q55 ${y} 50 ${y + 3}C24 ${y + 9} -28 ${y + 2} -49 ${y + 6}Q-55 ${y + 2} -50 ${y - 2}Z`, ['#a87848', '#74482a', '#3c2216'], { on: line(`M-38 ${y}Q0 ${y - 1} 34 ${y + 1}`, '#3c2216', 1.4, 0.7) });
const feathers = line('M4 4C14 6 24 12 32 18M0 10C10 13 18 17 26 21', '#35241a', 1.7, 0.85);
function profile(k) {
  k.part('M26 4L53 -17Q60 -18 60 -11L37 19Z', WINGS, { on: line('M34 9L56 -11', '#35241a', 1.6, 0.8) });
  k.part('M-27 -27L-42 -39L-34 -24L-44 -23L-26 -15Z', BEAK);
  k.part('M-34 -18C-35 -35 -22 -43 -9 -41C5 -39 11 -28 18 -19C26 -9 35 -3 38 6C36 25 19 38 0 38C-20 38 -33 22 -32 5C-32 -3 -34 -10 -34 -18Z', ROBIN, { on: fill('M-36 12C-20 26 8 30 42 4L36 44L-36 44Z', '#fff2e2') + bib('M-40 -24C-30 -35 -14 -33 -11 -21C-9 -12 -12 -6 -8 4C-4 15 -12 24 -23 22L-44 8Z') });
  k.part('M-3 -6C12 -10 30 2 40 17C27 27 6 25 -3 13C-8 6 -8 -3 -3 -6Z', WINGS, { on: feathers });
  k.eyes(-15, -23, 5.4, ['#7a4426', '#180c14'], { both: false });
}
export const robin = sized(0.85, -1, -3, k => {
  legs(k, 'M-6 36L-8 47'); legs(k, 'M6 36L5 47'); branch(k); k.group('rotate(7 0 20)', () => profile(k)); k.add(line('M-50 -30V-46L-40 -49V-34', '#ffe08a', 2.4), fill(oval(-52.5, -29.5, 3.4, 2.6) + oval(-42.5, -33.5, 3.4, 2.6), '#ffe08a'), fill(star(-33, -53, 4.5), '#fff6cf'));
});

// ---- Platypus ----
const PLAT = ['#c0906a', '#80543a', '#442a20'], BILL = ['#a8b4d4', '#646f96', '#343a58'], WEB = ['#ffc474', '#ec8a34', '#98481c'];
const TAIL = 'M12 42C24 52 46 48 51 34C54 22 46 13 37 17C28 21 30 32 14 32Z';
const crosses = line('M26 46L48 24M34 48L52 30M20 42L42 18M30 24L48 42M24 34L40 48M38 18L52 32', '#442a20', 1.5, 0.8);
function platHead(k, eye = ['#8a5a2c', '#24140c']) {
  k.part(sym('M0 -33C18 -34 29 -25 29 -12C29 2 17 10 0 10'), PLAT, { on: fill(both(oval(13.6, -19, 5, 3.6)), '#f4d8b4') });
  k.eyes(13.6, -12, 5.6, eye);
  k.part(sym('M0 -7C7 -11 13 -8 20 -1C29 5 27 15 14 16C8 17 4 17 0 17'), BILL, { rim: false, on: line('M-22 8Q0 15 22 8', '#343a58', 1.7) }); k.add(fill(both(oval(4, -1, 1.5, 1.1)), '#22263c')); k.blush(24, -4);
}
const webbed = (k, x = 12, y = 42) => k.pair(`M${x - 3} ${y - 4}L${x + 4} ${y - 4}L${x + 12} ${y + 5}L${x + 6} ${y + 4}L${x + 3} ${y + 8}L${x - 1} ${y + 4}L${x - 7} ${y + 7}Z`, WEB, { rim: false, ink: 1.7 });

// ---- Leopard slug ----
const SPOT = '#3c2420';
const ASH = ['#f2e8dc', '#bcaa98', '#6e5c50'];
const stalks = (k, list, hue = ASH, r = 4.8) => { for (const [d, x, y] of list) { k.tube(d, 3.6, hue); k.add(fill(oval(x, y, r + 1.4), DARK), fill(oval(x, y, r), '#ffd866'), fill(oval(x, y + 0.3, r * 0.6, r * 0.72), '#0e0818'), fill(oval(x - r * 0.3, y - r * 0.35, r * 0.3), '#fff')); } };
const slugFace = (k, x, y) => { k.add(line(`M${x - 5} ${y}Q${x} ${y + 5} ${x + 5} ${y}`, '#5c3414', 2), fill(oval(x - 10, y - 2, 3.4, 2.2) + oval(x + 10, y - 2, 3.4, 2.2), '#ff7d9c', 0.55)); };
// The mantle is a saddle of loose skin lying over the shoulders: one fold, its
// back and lower edge, and no line round the front.
const BACK = 'M-50 13C-51 -3 -42 -12 -31 -12C-20 -12 -16 -5 -8 -2C0 1 10 0 19 4C27 8 33 14 34 20C35 24 33 26 31 27C42 31 51 39 60 47Q58 51 50 51L-33 51C-46 51 -43 38 -47 28Z';
const FOLD = 'M33.5 24C29 31 20 35 9 35C-3 35 -13 31 -17 22';
const SADDLE = 'M-15 -14C-4 -8 30 -12 40 10L33.5 24C29 31 20 35 9 35C-3 35 -13 31 -17 22C-21 12 -20 0 -15 -14Z';
const mantle = (k, marks, hue = ['#fff0d2', '#8a6038'], d = SADDLE, fold = FOLD) => fill(d, hue[0], 0.62) + marks + line(fold, '#2c1814', 6, 0.16)
  + (k.theme === 'gilded' ? line(fold, '#4a2206', 4.4) + line(fold, '#ffd677', 2.7) : line(fold, k.theme === 'tarot' ? '#150d24' : '#5a3424', k.theme === 'bakery' ? 1.6 : 2.3));
const FOOT = (d = 'M-44 46Q8 43 56 46') => line(d, '#6c4830', 1.6, 0.8) + line('M-32 47v3M-22 46.5v3.5M-12 46v4M-2 46v4M8 46v4M18 46v4M28 46v4M38 46v4', '#6c4830', 1.3, 0.6);
// A leopard's own spot: a broken ring round a warmer middle.
const rosettes = list => list.map(([x, y, r]) => fill(oval(x, y, r * 0.6, r * 0.5), '#a86c3c', 0.9) + line(`M${x - r} ${y + 0.5}A${r} ${r * 0.85} 0 0 1 ${x + r * 0.45} ${y - r * 0.76}M${x + r} ${y}A${r} ${r * 0.85} 0 0 1 ${x - r * 0.5} ${y + r * 0.74}`, SPOT, 2.2)).join('');
const EYES = [['M-39 -4C-41 -18 -44 -25 -47 -31', -48, -34], ['M-28 -6C-26 -19 -23 -27 -19 -32', -18, -35]];

export default {
  platypus: sized(0.91, 0, 0, k => {
    k.part(TAIL, PLAT, { on: crosses }); k.part(BODY, PLAT); webbed(k); k.group('translate(0 3)', () => platHead(k, ['#e8c0ff', '#8a3cd0']));
    k.part('M-16 -30C-12 -44 -2 -54 18 -59C12 -50 15 -40 17 -30Q0 -38 -16 -30Z', ['#8c6ce0', '#4a2c9c', '#221050'], { on: line('M-20 -33Q0 -43 21 -33', '#f4c04c', 5) + fill(star(2, -48, 4), '#ffe08a') }); k.part('M-34 -24C-20 -37 20 -37 34 -24Q36 -18 28 -19Q0 -30 -28 -19Q-36 -18 -34 -24Z', ['#8c6ce0', '#4a2c9c', '#221050']);
    k.part(sym('M0 20C8 20 13 30 13 36C13 43 7 47 0 47'), ['#ffffff', '#dff4ec', '#90c4b4'], { rim: false, on: dots([[-5, 30, 2.2], [4, 27, 1.7], [6, 37, 2.4], [-4, 40, 2], [0, 34, 1.5]], '#48a08c', 1) }); k.pair('M17 22C26 26 25 38 15 40C11 37 12 32 15 30Z', PLAT, { rim: false });
  }),
  slug: sized(0.9, -4, 0, k => {
    stalks(k, EYES, ASH, 5.4);
    k.part(BACK, ASH, { on: mantle(k, rosettes([[-9, 1, 4.4], [4, 7, 4.8], [18, 11, 4.6], [-8, 14, 4.6], [6, 20, 5], [20, 22, 4], [-4, 27, 3.8]]), ['#fffaf2', '#8c7878']) + rosettes([[41, 39, 3.8], [29, 41, 4], [16, 42, 3.6], [2, 42, 3.4], [-12, 40, 4], [-26, 41, 3.4]]) + FOOT() });
    k.add(fill(star(50, 22, 5.5) + star(41, 8, 3.6), '#ffe49a')); slugFace(k, -34, 15);
  }),
};
