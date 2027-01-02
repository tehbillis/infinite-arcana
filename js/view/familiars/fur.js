// Familiars with fur: wolves and foxes, horned animals, woodland folk and cats.
import { GOLD, both, fill, line, mir, oval, star, sym, toes } from './kit.js';

const HORN = ['#f6e2b8', '#c99a5e', '#80522e'];
const PINK = '#f59ab2';

const BODY = 'M-13 2C-24 12 -30 28 -28 42Q-27 47 -21 47L21 47Q27 47 28 42C30 28 24 12 13 2Z';
const bib = (c, w = 10) => fill(sym(`M0 6C${w} 6 ${w + 3} 14 ${w} 22C${w - 2} 28 ${w * 0.4} 32 0 36`), c);
function sit(k, hue, { chest = '#fff6ea', wide = 1, on = '' } = {}) {
  k.part(BODY, hue, { on: `${chest ? bib(chest) : ''}${on}${toes(undefined, chest || hue[0])}`, t: wide === 1 ? '' : `scale(${wide} 1)` });
  k.sprinkle([[-19, 24, 20], [20, 22, -40], [-23, 34, 70], [23, 34, 10], [-16, 14, -30]]);
}

// ---- Wolves and foxes ----
const DOG = sym('M0 -32C8 -34 15 -32 20 -27C26 -21 29 -14 30 -8L37 -1L29 0L31 7L22 6C16 12 8 15 0 15');
const EAR = 'M9 -27C11 -38 18 -47 26 -50C32 -42 33 -29 28 -17Z', EAR_IN = 'M16 -29C17 -36 21 -42 25 -44C28 -37 28 -30 26 -23Z';
const BIG = 'M7 -25C10 -40 22 -51 38 -53C42 -39 38 -24 27 -13Z', BIG_IN = 'M15 -26C18 -37 26 -45 35 -47C37 -37 33 -26 26 -19Z';
function dog(k, { fur, pale = '#fff6ea', inner = PINK, ear = 0, eye, slit = 0, tails = 1, tip = pale, mask = true, ruff = false, sleepy = false, tipEar = null, extra }) {
  const brush = 'M12 44C30 50 49 40 47 19C46 9 40 3 34 -1C35 9 30 15 23 19C14 25 8 35 12 44Z', tipped = fill('M52 24L43 15L39 19L33 11L20 -8L50 -12Z', tip);
  for (let i = tails - 1; i >= 0; i--) {
    if (tails === 1) k.part(brush, fur, { on: tipped });
    else k.part('M-6 44C-12 26 -13 -8 0 -38C13 -8 12 26 6 44Z', fur, { t: `translate(0 32) rotate(${(i % 2 ? 1 : -1) * (i ? 16 + Math.floor((i + 1) / 2) * 19 : 0)}) scale(${i ? 0.67 : 0.5}) translate(0 -44)`, on: fill('M-20 -40L20 -40L20 -16L8 -22L0 -14L-8 -22L-20 -16Z', tip) });
  }
  sit(k, fur, { chest: pale });
  if (ruff) k.part(sym('M0 -6L20 -2L34 8L30 12L32 19L25 19L25 27L17 25L14 32L7 29L0 37'), [fur[0], pale, fur[1]], { on: line(both('M12 18L15 25M20 14L25 19'), fur[1], 1.8) });
  k.pair(ear ? BIG : EAR, fur, { on: fill(ear ? BIG_IN : EAR_IN, inner) + (tipEar ? fill('M0 -60L50 -60L50 -40L0 -36Z', tipEar) : '') });
  k.part(DOG, fur, { on: mask ? fill(sym('M0 -9C6 -10 7 -20 14 -22C21 -23 26 -15 40 -12L40 20L0 20'), pale) : '' });
  if (sleepy) k.asleep(13, -8, 6); else k.eyes(13, -9, 6.6, eye, { slit });
  k.nose(1, 5); k.mouth(8.6, 4.6);
  extra?.(k);
}
const wolf = {
  silver: k => dog(k, { ruff: true, fur: ['#c9d4f0', '#8794bd', '#4e5784'], pale: '#f4f6ff', eye: ['#fff0a0', '#f2a71e'], extra(g) { g.moon(0, -23, 5); g.star(0, 23); } }),
  midnight: k => dog(k, { ruff: true, fur: ['#58548e', '#2d2a58', '#141230'], pale: '#6d689c', inner: '#8a6fc0', eye: ['#c8f6ff', '#30b4ea'], extra(g) { g.add(fill(star(-7, -24, 3) + star(6, -26, 2.2) + star(0, -19, 1.8), '#cfe6ff')); g.moon(0, 24, 7, '#dbeaff'); } }),
  winter: k => dog(k, { ruff: true, fur: ['#ffffff', '#e4ecfa', '#a5b4d6'], pale: '#ffffff', inner: '#f3b9c9', eye: ['#d2f4ff', '#4a9fe6'], extra(g) { g.add(line('M0 17L0 33M-7 21L7 29M7 21L-7 29', '#3f74c4', 2.4), fill(oval(0, 25, 2.4), '#cdeaff')); } }),
  red: k => dog(k, { fur: ['#ffb066', '#ec7228', '#a43c14'], inner: '#5a2a28', tipEar: '#3c1f2c', eye: ['#ffe788', '#d98a18'], extra: g => g.star(0, 23) }),
  arctic: k => dog(k, { sleepy: true, fur: ['#f7fbff', '#cfe0f0', '#8ba6c6'], ear: 0, inner: '#e6b2c6', eye: ['#9be8ff', '#2270c4'], extra(g) { g.blush(22, 1); g.add(fill('M0 14L6 22L0 32L-6 22Z', '#123c74'), fill('M0 16.4L4.2 22L0 29L-4.2 22Z', '#69c8ff'), fill('M0 16.4L-4.2 22L0 22Z', '#d6f4ff')); } }),
  fennec: k => dog(k, { fur: ['#ffeec4', '#f0c380', '#b57c42'], ear: 1, eye: ['#a65a30', '#3a1a16'], extra(g) { g.blush(22, 1); g.collar(15, 13, '#1f9a86'); g.add(fill(oval(0, 21, 4.4), '#4a260a'), fill(oval(0, 21, 3.2), '#ffd866')); } }),
  kitsune: k => dog(k, { fur: ['#ffffff', '#fbeadf', '#d9a99c'], tails: 9, tip: '#f0506a', inner: '#f0506a', tipEar: '#d9324f', slit: 2.2, eye: ['#ffe46e', '#ef9a14'], extra(g) { g.add(fill('M0 -29C4 -24 4 -20 0 -16C-4 -20 -4 -24 0 -29Z' + both('M22 -2L31 -5L30 -2L23 1ZM22 3L29 3L28 5L22 5Z'), '#d9324f')); g.star(0, 23); } }),
};

// ---- Horned ----
const DEER = sym('M0 -21C9 -23 18 -20 20 -11C21 -3 17 4 14 10C13 17 8 21 0 21');
const LEAF = 'M15 -9C23 -19 35 -22 45 -18C43 -7 31 0 18 -1Z', LEAF_IN = 'M21 -8C27 -14 34 -16 40 -15C37 -8 30 -4 22 -4Z';
function deer(k, { fur, pale = '#fff2df', eye = ['#a4602c', '#35171a'], horns, muzzle = pale, spots, noseHue, inner = PINK, extra }) {
  k.part('M-15 14C-25 22 -30 33 -28 42Q-27 47 -21 47L21 47Q27 47 28 42C30 33 25 22 15 14Z', fur, { on: fill(sym('M0 16C9 16 13 24 9 32C7 37 3 39 0 42'), pale) + (spots ? fill(both(oval(20, 29, 2.2) + oval(22.5, 37, 2) + oval(16.5, 36, 1.8)), spots) : '') + toes() });
  horns?.(k);
  k.pair(LEAF, fur, { on: fill(LEAF_IN, inner) });
  k.part(DEER, fur, { on: fill(sym('M0 8C8 5 14 8 16 14L16 24L0 24'), muzzle) + (spots ? fill(oval(0, -15, 1.8) + both(oval(6, -17, 1.6) + oval(5, -10.5, 1.4)), spots) : '') });
  k.eyes(11.5, -3, 5.8, eye);
  k.nose(9, 5.4, noseHue); k.mouth(17, 3.8);
  extra?.(k);
}
const antlers = hue => k => { for (const s of ['M6 -20C8 -31 23 -31 27 -48', 'M12 -28C8 -34 8 -41 11 -47', 'M21 -34C29 -33 36 -36 40 -43']) { k.tube(s, 4, hue); k.tube(mir(s), 4, hue); } };
const horned = {
  stag: k => deer(k, { fur: ['#e0a468', '#a9683a', '#643620'], horns: antlers(['#fff0cc', '#d8ae72', '#80522e']), extra(g) { g.star(0, 31, 6); } }),
  moonStag: k => deer(k, { fur: ['#ffffff', '#dfe6fb', '#97a4d4'], pale: '#ffffff', eye: ['#a8d4ff', '#3450b4'], horns: antlers(['#ffffff', '#ffd66a', '#b8741e']), noseHue: '#5a5c94', inner: '#c9b4ea', extra(g) { g.moon(1, -13, 5, '#f0b53c'); g.moon(1, 31, 6, '#f0b53c'); } }),
  fawn: k => deer(k, { fur: ['#f6bd7c', '#d18848', '#8a4e2a'], spots: '#fff2d8', horns(g) { g.pair('M5 -19C5 -26 8 -29 11 -28C13 -26 12 -21 10 -18Z', HORN); }, extra(g) { g.blush(15, 7); g.add(...[[-9, 27, '#ff8fb0'], [0, 30, '#fff'], [9, 27, '#ff8fb0']].map(([x, y, c]) => fill([0, 72, 144, 216, 288].map(a => oval(x + 2.7 * Math.sin(a / 57.3), y - 2.7 * Math.cos(a / 57.3), 2)).join(''), c) + fill(oval(x, y, 1.5), '#f2b02c'))); } }),
  moose(k) {
    const fur = ['#a87a5c', '#6c4634', '#38201c'];
    k.part('M-17 12C-28 22 -32 33 -30 42Q-29 47 -23 47L23 47Q29 47 30 42C32 33 28 22 17 12Z', fur, { on: toes() });
    k.pair('M8 -20C16 -21 20 -24 20 -31C17 -36 18 -43 22 -47C24 -42 26 -40 28 -39C28 -44 31 -48 35 -50C36 -44 37 -41 39 -39C41 -43 44 -45 48 -45C48 -32 42 -20 28 -16C20 -13 13 -13 8 -14Z', ['#ffe9bc', '#d0a062', '#8a5a30'], { on: line('M14 -17C24 -20 32 -26 36 -36M26 -21C26 -29 26 -33 24 -38', 'rgba(90,50,20,.45)', 1.5) });
    k.pair('M15 -13C22 -18 31 -17 36 -12C32 -5 24 -3 17 -5Z', fur, { on: fill('M20 -11C25 -14 29 -13 32 -11C28 -8 24 -7 20 -8Z', '#c98a7c') });
    k.part(sym('M0 -24C9 -25 16 -21 17 -12C17 -4 16 0 19 7C24 15 19 27 0 27'), fur, { on: fill(sym('M0 6C10 4 18 8 24 16L20 30L0 30'), '#c39a7c') });
    k.eyes(10.5, -8, 5.2, ['#a4602c', '#35171a']);
    k.add(fill(both(oval(8, 13, 2.6, 3.4)), '#241630'), line('M-9 21Q0 25 9 21', '#241630', 1.8));
    k.part('M-5 27C-6 34 -3 39 0 42C3 39 6 34 5 27Z', fur, { rim: false });
    k.collar(30, 17, '#1f9a86');
  },
  ram(k) {
    const wool = ['#ffffff', '#f4e9dc', '#c0a89c'], face = ['#7c6a80', '#493a54', '#251b32'];
    k.part('M-17 4C-26 4 -31 12 -28 18C-35 24 -34 33 -29 36C-31 44 -24 49 -18 46C-12 50 -5 50 0 47C5 50 12 50 18 46C24 49 31 44 29 36C34 33 35 24 28 18C31 12 26 4 17 4Z', wool, { on: line('M-20 24Q-15 28 -11 24M10 26Q15 30 19 25M-7 36Q-2 40 3 36M-22 36Q-18 39 -15 36M15 38Q18 41 22 38', '#b59c92', 1.7) });
    k.part(sym('M0 -21C10 -23 17 -17 16 -8C16 4 12 18 0 18'), face);
    k.pair('M6 -25C18 -38 40 -34 44 -15C47 1 36 12 25 8C16 5 16 -6 24 -8C29 -9 32 -5 30 -2C35 -5 34 -15 27 -18C20 -21 14 -17 11 -13Z', ['#ffe9ae', '#dca24e', '#8c5522'], { on: line('M14 -30L15 -18M22 -33L21 -20M31 -31L27 -18M39 -24L31 -15M44 -13L34 -10M43 -1L34 -3M35 7L30 0M25 8L26 -1M18 2L23 -4', 'rgba(94,48,14,.6)', 1.5) });
    k.part('M-15 -20C-17 -28 -9 -33 -5 -29C-3 -34 4 -34 6 -29C11 -32 17 -27 15 -20C11 -14 6 -18 3 -15C-1 -12 -5 -17 -8 -16C-12 -15 -14 -17 -15 -20Z', wool, { rim: false });
    k.eyes(8.8, -6, 5.2, ['#ffe58a', '#e29a1c'], { bar: true });
    k.nose(6, 4, '#120a1c'); k.mouth(12, 3.4); k.star(0, 31, 6);
  },
  goat(k) {
    const fur = ['#5c5470', '#2e263e', '#15101f'];
    for (const s of ['M7 -20C10 -36 18 -44 30 -47']) { k.tube(s, 6.4, HORN); k.tube(mir(s), 6.4, HORN); k.add(line(both('M7 -28L13 -26M11 -35L16 -31M17 -40L20.6 -36'), '#80522e', 1.4)); }
    k.part('M-14 12C-25 21 -30 33 -28 42Q-27 47 -21 47L21 47Q27 47 28 42C30 33 25 21 14 12Z', fur, { on: toes('rgba(180,160,220,.4)') });
    k.pair('M14 -13C24 -16 34 -11 38 -1C29 2 20 -1 14 -6Z', fur, { on: fill('M19 -10C26 -11 31 -7 34 -3C28 -3 23 -5 19 -7Z', '#b77a96') });
    k.part(sym('M0 -24C10 -25 18 -20 18 -10C18 0 13 6 12 12C11 17 6 19 0 19'), fur, { on: fill(sym('M0 7C7 5 12 8 14 13L10 22L0 22'), '#8d839f') });
    k.part('M-6 18C-7 26 -3 32 1 36C2 31 6 26 6 18Z', ['#d5cce0', '#a298b4', '#6a5f80'], { rim: false });
    k.eyes(10.4, -6, 6, ['#fff08a', '#e8aa20'], { bar: true });
    k.nose(9, 4.2); k.mouth(15.4, 3.4); k.moon(0, -16, 4.6);
  },
  highland(k) {
    const fur = ['#f6a860', '#c8652a', '#783014'];
    const horn = 'M15 -17C28 -14 40 -20 45 -37'; k.tube(horn, 6, ['#fffaf0', '#f0dcb8', '#a0784c']); k.tube(mir(horn), 6, ['#fffaf0', '#f0dcb8', '#a0784c']);
    k.part('M-18 10C-29 20 -33 32 -31 42Q-30 47 -24 47L24 47Q30 47 31 42C33 32 29 20 18 10Z', fur, { on: line(both('M8 30L6 42M15 24L17 38M23 28L25 40'), 'rgba(90,30,10,.5)', 1.8) });
    k.pair('M17 -7C26 -11 36 -8 40 0C35 8 24 6 17 2Z', fur, { on: line('M24 0L23 6M30 0L31 7M35 1L37 6', 'rgba(90,30,10,.5)', 1.6) });
    k.part(sym('M0 -22C13 -23 21 -16 20 -5C20 4 18 10 18 15C17 23 9 26 0 26'), fur, { on: fill(sym('M0 8C10 6 18 9 21 14L18 28L0 28'), '#ffc9b4') });
    k.eyes(11.6, 0, 5.2, ['#a4602c', '#35171a']);
    k.add(fill(both(oval(6, 14.4, 2.2, 2.6)), '#7c2c34'), line('M-6 20.6Q0 24 6 20.6', '#7c2c34', 1.7));
    k.part('M-19 -13C-17 -27 17 -28 19 -13C20 -6 16 -1 13 1C13 -3 12 -5 10 -6C9 0 5 4 1 5C1 1 0 -2 -2 -4C-4 1 -8 3 -12 3C-11 -1 -12 -4 -14 -5C-15 -2 -17 0 -19 1C-20 -4 -20 -9 -19 -13Z', ['#ffbe78', '#dc7834', '#94421c'], { rim: false, on: line('M0 -22C-2 -16 -2 -10 -1 -4M6 -21C8 -15 9 -11 9 -6M-7 -21C-11 -14 -11 -8 -10 -2M13 -18C16 -13 16 -8 15 -4', 'rgba(110,40,10,.5)', 1.5) });
    k.collar(30, 18, '#6a3ac4'); k.add(fill(oval(0, 37, 5), '#4a260a'), fill(oval(0, 36.6, 3.8), '#ffd866'));
  },
};

// ---- Woodland ----
const ROUND = sym('M0 -31C13 -33 25 -27 29 -15C32 -4 27 7 18 12C12 15 6 16 0 16');
const roundEars = (k, hue, inner, x = 22, y = -28, r = 9.5) => k.pair(oval(x, y, r), hue, { on: fill(oval(x, y + 1, r * 0.56), inner) });
const wood = {
  bear(k) {
    const fur = ['#c78c5a', '#875132', '#4a2820'];
    sit(k, fur, { chest: null, wide: 1.1 }); roundEars(k, fur, '#d99a7c');
    k.part(ROUND, fur, { on: fill(oval(0, 6, 13, 10), '#f0cda0') });
    k.eyes(13, -9, 5.8, ['#8a4c28', '#2c1418']); k.nose(-1, 6.4); k.mouth(8.4, 4.6); k.blush(22, 2);
    k.part('M-13 24C-14 18 -7 16 0 16C7 16 14 18 13 24C15 34 10 41 0 41C-10 41 -15 34 -13 24Z', ['#ffd77a', '#eea02c', '#a4581a'], { rim: false });
    k.add(fill('M-15 20C-10 16 10 16 15 20C16 25 11 25 10 29C8 32 6 27 3 27C0 27 0 32 -3 32C-6 31 -5 26 -9 26C-13 26 -16 24 -15 20Z', '#ffcf4a'), line('M-15 20C-10 16 10 16 15 20C16 25 11 25 10 29C8 32 6 27 3 27C0 27 0 32 -3 32C-6 31 -5 26 -9 26C-13 26 -16 24 -15 20Z', '#5c2c10', 1.5));
  },
  badger(k) {
    const fur = ['#9a98ac', '#625f78', '#322f46'];
    sit(k, fur, { chest: '#26203a', wide: 1.08 }); roundEars(k, ['#4a4460', '#241e34', '#120e1c'], '#f4eef8', 22, -25, 7.5);
    k.part(sym('M0 -30C12 -31 24 -25 28 -13C30 -4 25 5 16 10C10 16 5 18 0 18'), ['#ffffff', '#f4eef4', '#c0b6cc'], { on: fill(both('M5 -36C9 -22 5 -8 5 4C10 8 18 6 22 -2C26 -12 22 -26 16 -36Z'), '#261f38') });
    k.eyes(13, -8, 5.4, ['#ffd98a', '#c07a24'], { ring: '#6d6388' }); k.nose(5, 6); k.mouth(13.6, 4); k.star(0, 28, 6.4);
  },
  raccoon(k) {
    const fur = ['#b9bccf', '#7c8098', '#454860'];
    k.part('M12 44C30 50 47 40 46 20C45 11 38 7 32 8C24 10 28 18 27 24C25 32 14 34 12 44Z', fur, { on: line('M17 34L26 48M27 27L42 41M27 16L48 24', '#2a2438', 5.4) });
    sit(k, fur, { chest: '#e6e6f0' }); k.pair('M10 -27C13 -37 21 -42 27 -40C32 -35 31 -25 26 -17Z', fur, { on: fill('M17 -28C19 -34 23 -37 26 -36C28 -32 27 -27 24 -22Z', '#2a2438') });
    k.part(sym('M0 -31C12 -33 23 -27 27 -16L35 -5L27 -2L28 5L18 9C12 14 6 15 0 15'), fur, { on: fill(sym('M0 -14C6 -20 17 -22 27 -16L40 -4L30 12L0 20'), '#f6f4fb') + fill(both('M4 -5C4 -15 14 -19 22 -14C30 -9 33 -2 28 2C18 6 6 5 4 -5Z'), '#2a2438') });
    k.eyes(12.6, -7, 5.6, ['#ffd98a', '#a86a20'], { ring: '#0e0818' }); k.nose(2, 5); k.mouth(9.4, 4.4); k.star(0, 24, 6.4);
  },
  redPanda(k) {
    const fur = ['#ff9c5c', '#d05424', '#7c2416'];
    k.part('M12 44C30 50 49 40 47 19C46 8 38 4 32 6C24 9 30 17 27 24C24 32 12 34 12 44Z', fur, { on: line('M16 33L25 48M27 26L43 41M27 15L49 23', '#ffd0a0', 4.4) });
    sit(k, fur, { chest: '#4a1c20' }); k.pair('M9 -26C13 -38 24 -44 32 -40C36 -31 34 -20 27 -12Z', ['#ffffff', '#fdeee0', '#d8b8a8'], { on: fill('M16 -27C19 -34 25 -37 29 -35C31 -30 29 -24 25 -19Z', '#8a3420') });
    k.part(sym('M0 -31C13 -33 25 -26 29 -14L34 -4L28 3C22 12 10 16 0 16'), fur, { on: fill(both('M7 -16C9 -21 16 -22 19 -18C18 -13 10 -12 7 -16Z'), '#fff4e6') + fill(both('M18 0C24 -8 32 -8 40 -6L34 10L22 9Z'), '#fff4e6') + fill(sym('M0 0C6 -2 13 1 13 7C13 13 7 17 0 17'), '#fff4e6') + line(both('M14 -2C17 3 18 7 17 13'), '#8a2c18', 3.4) });
    k.eyes(12.6, -6, 5.8, ['#8a4c28', '#2c1418']); k.nose(1.4, 5); k.mouth(9, 4.4); k.collar(20, 12, '#189a68'); k.star(0, 27, 6);
  },
  otter(k) {
    const fur = ['#c69a72', '#8a5c40', '#4a2c26'];
    k.part('M14 40C26 46 40 46 48 38C42 34 34 34 24 30Z', fur); sit(k, fur, { chest: '#f4dcc0' }); roundEars(k, fur, '#5c342c', 24, -20, 6);
    k.part(sym('M0 -30C15 -32 27 -24 29 -11C31 2 24 12 13 15C8 16 4 16 0 16'), fur, { on: fill(sym('M0 -5C8 -9 20 -6 32 0L24 20L0 20'), '#f7e2c8') });
    k.eyes(13.4, -9, 5.6, ['#7a4426', '#24101a']); k.nose(-3, 7); k.mouth(6.6, 5.4);
    k.add(line(both('M15 5L27 3M15 8L26 9'), '#6a4636', 1.1), fill(both(oval(10, 3, 0.8) + oval(11, 6.6, 0.8)), '#6a4636'));
    k.part('M0 39C-13 34 -17 24 -11 20C-6 17 -2 20 0 23C2 20 6 17 11 20C17 24 13 34 0 39Z', ['#ffd4e4', '#f286ac', '#b04074'], { rim: false, on: line('M0 23L0 39M-4 22L-7 34M4 22L7 34', '#b04074', 1.3) });
    k.pair('M18 24C12 24 8 28 8 32C10 36 18 36 21 32Z', fur, { rim: false });
  },
  hedgehog(k) {
    const spike = Array.from({ length: 34 }, (_, i) => { const a = (-206 + i * 232 / 33) / 57.3, r = i % 2 ? 43 : 33; return `${(r * Math.cos(a)).toFixed(1)} ${(6 + r * Math.sin(a) * 1.02).toFixed(1)}`; });
    k.part(`M-24 44L${spike.join('L')}L24 44Z`, ['#a5785c', '#694434', '#38201e'], { on: line(Array.from({ length: 13 }, (_, i) => { const a = (-196 + i * 17.7) / 57.3; return `M${22 * Math.cos(a)} ${6 + 22 * Math.sin(a)}L${30 * Math.cos(a)} ${6 + 31 * Math.sin(a)}`; }).join(''), '#d8ae84', 2) });
    k.part(sym('M0 4C14 4 25 14 26 27C27 38 23 47 16 47L0 47'), ['#ffe9c8', '#f2c896', '#b88458'], { on: toes('rgba(90,50,30,.5)') });
    k.pair(oval(19, -8, 6), ['#ffe0b8', '#dca674', '#9c6844'], { on: fill(oval(19, -7, 3), PINK) });
    k.part(sym('M0 -15C6 -11 10 -16 16 -11C24 -5 25 8 19 15C13 22 6 23 0 23'), ['#fff0d6', '#f6d2a4', '#c4925f']);
    k.eyes(10.6, 4, 5.2, ['#7a4426', '#24101a']); k.nose(9.6, 5); k.mouth(17, 3.8); k.blush(17, 13);
    k.part('M-8 32C-9 27 -3 26 0 28C3 26 9 27 8 32C7 38 3 40 0 40C-3 40 -7 38 -8 32Z', ['#ff8a7c', '#dc2c3c', '#8c1230'], { rim: false }); k.add(line('M0 28C0 25 1 24 3 23', '#4a2a16', 1.8), fill('M2 25C5 21 9 22 10 23C8 26 5 27 2 25Z', '#4bb866'));
  },
  squirrel(k) {
    const fur = ['#ff9f5c', '#d65a24', '#86280f'];
    k.part('M10 46C22 46 26 36 24 26C22 14 14 6 17 -10C20 -26 36 -34 45 -24C53 -14 44 -8 41 -4C48 2 50 14 44 26C39 38 28 48 10 46Z', fur, { on: line('M40 -20C28 -22 24 -10 28 0C33 12 34 26 24 38', '#ffc890', 4.4) });
    sit(k, fur, { chest: '#fff0dc', wide: 0.86 }); k.pair('M6 -24C6 -37 11 -46 18 -52C22 -44 24 -32 22 -20Z', fur, { on: fill('M12 -26C12 -34 14 -39 17 -42C19 -35 19 -30 18 -24Z', PINK) });
    k.part(sym('M0 -28C12 -30 22 -24 25 -12C27 0 21 10 12 13C8 15 4 15 0 15'), fur, { on: fill(sym('M0 0C8 -4 16 0 20 8L14 18L0 18'), '#fff0dc') });
    k.eyes(12, -7, 6.2, ['#7a4426', '#24101a']); k.nose(2, 4); k.mouth(8, 3.8); k.blush(18, 4);
    k.part('M-8 25C-8 34 -3 39 0 41C3 39 8 34 8 25Z', ['#f2b86c', '#b87434', '#74401c'], { rim: false }); k.part('M-10 26C-11 19 -4 17 0 17C4 17 11 19 10 26Z', ['#9a6a44', '#63402c', '#38221c'], { rim: false, on: line('M-6 26L-3 18M0 26L2 17M6 26L7 19', '#c8986a', 1) });
  },
  hare(k) {
    const fur = ['#eef0ff', '#b9bfe4', '#6d72ac'];
    k.pair('M3 -22C1 -36 6 -49 14 -53C23 -46 25 -32 19 -18Z', fur, { on: fill('M8 -23C7 -34 10 -42 14 -45C19 -39 19 -31 15 -21Z', '#f0b2cc') });
    sit(k, fur, { chest: '#ffffff' });
    k.part(sym('M0 -24C12 -26 23 -19 25 -8C27 4 20 13 11 16C7 17 4 17 0 17'), fur, { on: fill(sym('M0 2C8 -2 15 2 17 9L12 20L0 20'), '#ffffff') });
    k.eyes(12.4, -4, 6.2, ['#d8b8ff', '#7440c8']); k.nose(4, 4, '#e06a90'); k.mouth(10.4, 4); k.blush(19, 7);
    k.add(fill('M-3 14.4L3 14.4L3 19Q0 20 -3 19Z', '#fff'), line('M-3 14.4L-3 19Q0 20 3 19L3 14.4M0 14.4L0 19', '#150d24', 1.1)); k.moon(0, -15, 5, '#f4c04c'); k.moon(1, 30, 7, '#f4c04c');
  },
  mouse(k) {
    const fur = ['#d8d0dc', '#9b8fa8', '#5b4f6c'];
    k.tube('M20 42C36 46 48 38 42 26C38 19 32 24 36 29', 3.4, ['#ffd0dc', '#ee9ab4', '#b0607e']);
    sit(k, fur, { chest: '#f6eef6', wide: 0.9 }); k.pair(oval(27, -27, 17, 17), fur, { on: fill(oval(27, -26, 11, 11), '#f6acc2') });
    k.part(sym('M0 -28C12 -30 22 -23 24 -11C25 -1 16 9 8 14C5 16 3 16 0 16'), fur, { on: fill(sym('M0 0C6 -2 11 2 12 8L8 18L0 18'), '#f6eef6') });
    k.eyes(11.4, -8, 6, ['#6a4a8c', '#1c1030']); k.nose(3, 4.4, '#e8608a'); k.mouth(9.6, 3.4);
    k.add(line(both('M10 6L24 3M10 9L23 10'), '#efe4f2', 1.1));
    k.part('M-14 38L10 25L15 40Z', ['#fff2a0', '#ffce3e', '#d88e18'], { rim: false, on: fill(oval(2, 34, 2.4) + oval(9, 37, 1.6) + oval(-5, 37.4, 1.5), '#c47a14') });
  },
};

// ---- Cats ----
const CAT = sym('M0 -33C6 -34 11 -33 15 -31C24 -28 31 -19 32 -9C32 4 24 12 14 14C8 15 4 15 0 15');
const TAIL = 'M14 45C36 49 50 38 47 20C45 9 33 8 32 17C31.6 22 37 21 36.6 26C36 33 26 35 12 33Z';
const POINTED = 'M8 -29C13 -37 21 -44 29 -46C34 -37 34 -25 31 -13Z', POINTED_IN = 'M16 -31C19 -36 24 -39 27 -40C30 -34 30 -28 28 -21Z';
function cat(k, { fur, pale = '#fff6ea', muzzle = pale, round = false, inner = PINK, on = '', onBody = '', onTail = '', eye, slit = 2.6, extra, before }) {
  k.part(TAIL, fur, { on: onTail }); sit(k, fur, { chest: pale, on: onBody });
  before?.(k);
  if (round) roundEars(k, fur, inner, 23, -26, 9); else k.pair(POINTED, fur, { on: fill(POINTED_IN, inner) });
  k.part(CAT, fur, { on: `${on}${fill(sym('M0 -1C8 -3 14 1 14 7C14 14 7 17 0 17'), muzzle)}` });
  k.eyes(13.6, -9, 6.6, eye, { slit }); k.nose(0, 5, '#e0587c'); k.mouth(8, 5); k.add(line(both('M15 4L31 1M15 7.6L30 9'), '#fff2cc', 1.2));
  extra?.(k);
}
const rosettes = c => fill([[-20, -22, 3], [-9, -27, 2.6], [8, -26, 2.8], [20, -22, 2.8], [-26, -6, 2.8], [26, -5, 2.8], [0, -21, 2.2], [-23, 4, 2.2], [23, 5, 2.2]].map(([x, y, r]) => oval(x, y, r, r * 0.8)).join(''), c);
const cats = {
  panther: k => cat(k, { fur: ['#5a4c80', '#2a2144', '#110c22'], pale: null, muzzle: '#4a3f6c', round: true, inner: '#7c5a94', on: rosettes('rgba(12,6,28,.55)'), eye: ['#c8ff90', '#3cb450'], extra(g) { g.collar(17, 15, '#d2a64a'); g.part('M0 21L6 27L0 36L-6 27Z', ['#a8ffce', '#18b06c', '#065c40'], { rim: false }); } }),
  lynx: k => cat(k, { fur: ['#ecc698', '#b98658', '#714a34'], on: fill(both(oval(8, -25, 1.8) + oval(18, -23, 1.8) + oval(26, -10, 1.8)), '#6a4030') + fill(both('M20 -4L42 -8L34 16L16 14Z'), '#fff6ea') + line(both('M24 2L33 6'), '#6a4030', 2), eye: ['#fff08a', '#c89a1c'], before(g) { g.tube('M29 -45L33 -53', 2.6, ['#5a4660', '#2c2036', '#150d24']); g.tube('M-29 -45L-33 -53', 2.6, ['#5a4660', '#2c2036', '#150d24']); g.pair('M22 -2L41 5L34 8L36 16L24 14L14 16Z', ['#ffffff', '#f6e2c6', '#c49a74']); }, extra: g => g.star(0, 24) }),
  tiger: k => cat(k, { fur: ['#ffc05c', '#f08a1e', '#b04c0e'], round: true, inner: '#fff2dc', on: fill(both('M18 0L40 -6L34 18L14 16ZM6 -14C10 -19 18 -19 21 -15L14 -13Z'), '#fff6ea') + fill('M-2.6 -36L2.6 -36L1.4 -20L-1.4 -20Z' + both('M7 -35L12 -34L8 -23ZM35 -16L24 -13L35 -10ZM36 -4L24 -3L35 2ZM32 9L21 6L27 13Z'), '#2c1626'), onBody: fill(both('M30 22L18 25L30 28ZM31 33L19 35L31 39Z'), '#2c1626'), onTail: line('M22 34L22 48M33 30L40 44M36 20L50 24', '#2c1626', 4), eye: ['#fff08a', '#5fae34'], extra: g => g.star(0, 24) }),
  lion: k => cat(k, { fur: ['#ffe09a', '#eeb04c', '#a66a24'], round: true, inner: '#a65a2c', eye: ['#ffd06a', '#a85a18'], before(g) { g.part(sym('M0 -47L8 -42L17 -46L22 -38L32 -37L33 -27L42 -20L38 -11L44 -1L36 6L37 16L27 18L22 27L12 23L0 30'), ['#e08a40', '#a34c1e', '#5c2212'], { on: line(both('M8 -34L10 -40M20 -30L26 -36M30 -20L36 -24M34 -8L41 -8M31 6L36 10M22 15L26 21'), '#f0a860', 2) }); }, extra(g) { g.part('M-12 -31L-14 -43L-6 -37L0 -47L6 -37L14 -43L12 -31Q0 -27 -12 -31Z', GOLD, { rim: false }); g.add(fill(oval(0, -35, 2.4), '#d9324f')); } }),
  snow: k => cat(k, { fur: ['#ffffff', '#d9dfee', '#8f9abf'], round: true, inner: '#c8b0cc', on: rosettes('#5a6288'), onBody: fill(both(oval(21, 25, 3, 2.4) + oval(23, 35, 3, 2.4) + oval(16, 32, 2.2)), '#5a6288'), onTail: fill(oval(24, 41, 3) + oval(36, 37, 3) + oval(42, 25, 3), '#5a6288'), eye: ['#d6fbff', '#38a8c8'], extra: g => g.moon(1, 25, 7, '#5f86dc') }),
  ginger: k => cat(k, { fur: ['#ffc684', '#ee9040', '#a8521c'], on: line('M0 -34L0 -23M-7 -33L-6 -25M7 -33L6 -25' + both('M34 -10L25 -9M33 -2L25 -3'), '#b85a1c', 3), onTail: line('M22 34L22 48M33 30L40 44M36 20L50 24', '#b85a1c', 3.4), eye: ['#d6ff94', '#48a83c'], extra(g) {
    g.part('M-24 -30Q0 -21 24 -30Q28 -26 20 -23Q0 -16 -20 -23Q-28 -26 -24 -30Z', ['#8a62d8', '#50309c', '#281650']); g.part('M-13 -28C-10 -38 -8 -46 4 -52C3 -45 10 -40 13 -28Q0 -22 -13 -28Z', ['#8a62d8', '#50309c', '#281650'], { on: line('M-14 -31Q0 -25 14 -31', '#f4c04c', 4) }); g.star(0, 24, 6.4); } }),
};

export default { ...wolf, ...horned, ...wood, ...cats };
