// Cryptids of the deep: Nessie, and dreamers with a great many tentacles.
import { both, fill, line, mir, oval, star, sym } from './kit.js';
import { BODY, dots, shaggy, sized, water } from './parts.js';

// ---- Nessie ----
const LOCH = ['#a4ecc0', '#3ca48c', '#14545c'], SOFT = '#e8f8d0';
const FACE = sym('M0 -19C13 -20 22 -13 22 -3C22 8 13 14 0 14');
function nessieHead(k, { hue = LOCH, asleep = false, nubs = true } = {}) {
  if (nubs) { for (const d of ['M9 -15C10 -22 13 -26 16 -28']) for (const e of [d, mir(d)]) k.tube(e, 3.2, hue); k.add(dots([[16.5, -29, 3.4], [-16.5, -29, 3.4]], '#ffd866', 1)); }
  k.part(FACE, hue, { on: fill(sym('M0 2C8 0 17 3 18 8L14 18L0 18'), SOFT) + dots([[-13, -12, 2.2], [-7, -15.4, 1.5], [14, -11, 1.8]], '#1c7478', 0.9, 0.7) });
  if (asleep) k.asleep(11, -4, 4.6); else k.eyes(11, -4, 5.8, ['#ffe88a', '#e89a20']);
  k.add(fill(both(oval(3, 4, 1.1, 1.4)), '#14545c'), line('M-6 8Q0 12.6 6 8', '#14545c', 1.8)); k.blush(17, 4);
}

// Nessie asleep by moonlight.
const NIGHT = ['#a4b8ff', '#4a5cc8', '#1c2268'], PALE = '#dfe6ff', DEEP = '#2c3a98', LAKE = ['#6c9cf0', '#2c4ca8', '#14205c'];
const sky = (x, y, r) => [oval(x, y, r), ['#fff8d8', '#ffe08a', '#e0a040'], { on: dots([[x + 6, y - 10, 4], [x + 13, y + 3, 3], [x - 5, y - 15, 2.4], [x + 9, y + 12, 3.4]], '#e0a040', 0.9, 0.5) }];
const twinkle = list => fill(list.map(([x, y, r]) => star(x, y, r * 1.5)).join(''), '#ffe9a8');
function dozing(k, t, tip) {
  k.group(t, () => {
    for (const d of ['M8 -15C9 -21 12 -24 15 -26']) for (const e of [d, mir(d)]) k.tube(e, 3.2, NIGHT);
    if (tip) for (const x of [15.8, -15.8]) { k.part(oval(x, -28, 5.2, 5.2), tip, { ink: 1.6, light: 0 }); k.add(fill(oval(x - 1.5, -29.6, 1.5, 1.2), '#ffffff', 0.9)); } else k.add(dots([[15.5, -27, 3.3], [-15.5, -27, 3.3]], '#ffd866', 1));
    k.part(sym('M0 -19C13 -20 22 -13 22 -3C22 8 13 14 0 14'), NIGHT, { on: fill(sym('M0 2C8 0 17 3 18 8L14 18L0 18'), PALE) + dots([[-13, -12, 2.2], [-7, -15.4, 1.5], [14, -11, 1.8]], DEEP, 0.9, 0.8) });
    k.asleep(11, -4, 4.6); k.add(fill(both(oval(3, 4, 1.1, 1.4)), DEEP), line('M-6 8Q0 12.6 6 8', DEEP, 1.8)); k.blush(17, 4);
  });
}

// ---- The dreamers ----
const KELP = ['#a4ecb4', '#3c9c7c', '#124c50'], ABYSS = ['#c4a4f4', '#7048bc', '#34186c'];
function dreamer(k, { hue = KELP, eye = ['#fff08a', '#f0a01e'], asleep = false, long = 1 } = {}) {
  k.part(sym('M0 -46C22 -47 35 -34 34 -18C33 -6 26 3 15 5L0 7'), hue, { on: dots([[-19, -33, 4], [-9, -39, 2.8], [17, -35, 3.4], [25, -25, 2.4], [-26, -23, 2.4]], '#e0ffd8', 0.85, 0.65) });
  if (asleep) k.asleep(14, -15, 6.4); else k.eyes(14, -16, 7.6, eye, { slit: 2.4 });
  const s = y => (y * long).toFixed(1);
  for (const d of [`M17 0C27 ${s(6)} 33 ${s(12)} 30 ${s(21)}C27 ${s(27)} 20 ${s(23)} 24 ${s(18)}`, `M10 2C14 ${s(11)} 20 ${s(17)} 16 ${s(27)}C13 ${s(32)} 7 ${s(28)} 11 ${s(23)}`, `M4 3C3 ${s(12)} 7 ${s(20)} 3 ${s(31)}`]) for (const e of [d, mir(d)]) k.tube(e, 6, hue);
  k.blush(25, -4, '#e0ffd8');
}
const SMALL_WING = 'M18 8C28 -10 40 -16 54 -14C50 -7 51 0 54 6C47 5 43 10 42 17C36 14 31 17 29 24Z';

export default {
  nessie: sized(0.91, 0, 0, k => {
    k.part('M18 42C32 50 48 44 50 30C44 32 40 30 36 34C30 38 24 36 18 34Z', LOCH); k.pair('M20 22C36 20 46 30 48 42C38 46 27 42 18 35Z', LOCH, { on: line('M26 29Q36 32 42 40', '#1c7478', 1.6) });
    k.part(sym('M0 2C18 2 29 17 29 33C29 43 20 48 0 48'), LOCH, { on: fill(sym('M0 6C10 8 16 20 15 32C14 42 8 48 0 48'), SOFT) + line('M-15 24Q0 28 15 24M-15 32Q0 36 15 32M-13 40Q0 44 13 40', '#8cc89c', 1.8) });
    k.group('translate(0 -15) scale(1.22)', () => nessieHead(k, { nubs: false })); k.collar(6, 17, '#c8283c');
    k.part('M-29 -31C-33 -46 -10 -54 8 -52C28 -50 37 -38 29 -30Q0 -40 -29 -31Z', ['#f0586a', '#c0283c', '#6c1028'], { on: line('M-20 -52L-14 -30M-6 -56L-3 -32M8 -56L9 -32M22 -52L21 -28M-34 -44Q0 -54 36 -42', '#1c5c4c', 2.6) + line('M-13 -54L-8 -30M1 -56L3 -32M15 -54L15 -30M-34 -39Q0 -48 36 -37', '#ffe08a', 1.2) });
    k.part('M-26 -32Q0 -42 26 -32L24 -26Q0 -35 -24 -26Z', ['#4c8c74', '#1c5c4c', '#0c3430'], { rim: false }); k.part(shaggy(2, -54, 4.4, 4.4, 9, 2), ['#ffffff', '#ffe08a', '#d1923a'], { ink: 1.6 });
  }),
  // The neck rises from the chest, folds back, and lays the head on her own back.
  nessieNap: sized(0.93, 0, 0, k => {
    k.part(...sky(24, -27, 21));
    k.part('M-36 47C-50 30 -52 0 -38 -18C-30 -29 -12 -30 -4 -20L2 -2C-4 -12 -18 -12 -23 -2C-27 7 -24 15 -16 14C-2 6 18 7 30 19C37 26 43 22 44 12C44 4 53 2 55 10C58 26 53 39 45 47Z', NIGHT, { on: fill('M-44 47C-52 30 -54 0 -40 -18C-46 2 -42 26 -28 47Z', PALE, 0.85) + line('M-52 2L-43 4M-52 12L-42 13M-50 22L-39 22M-46 31L-34 30', '#8c9ce0', 1.6) + twinkle([[-16, 27, 3], [22, 22, 2.4], [6, 30, 3.2], [36, 32, 2.6], [-31, -14, 2], [49, 22, 1.8]]) });
    dozing(k, 'translate(5 -2) rotate(9)', ['#ffa8d2', '#ff5fa8', '#e83c8c']); k.part('M-14 30C-8 24 6 26 9 34C4 42 -10 42 -16 38Z', NIGHT, { rim: false, on: line('M-6 30Q2 32 5 36', DEEP, 1.6) }); water(k, 38, LAKE);
  }),
  dreamer: sized(0.95, 0, 0, k => {
    k.pair(SMALL_WING, ['#5cc0a0', '#1c6c68', '#0c343c'], { on: line('M20 10C32 -4 42 -10 53 -13M24 15C34 6 44 4 53 6', '#a4ecb4', 1.6) }); k.part(BODY, KELP, { on: fill(sym('M0 6C12 8 16 20 14 32C12 42 6 47 0 47'), '#ecffd0') + line('M-13 30Q0 34 13 30M-12 38Q0 42 12 38', '#8cc89c', 1.8) + line(both('M10 48Q14 40 20 42'), '#124c50', 1.8) });
    dreamer(k, { long: 0.94 }); k.pair('M8 47C7 40 11 37 14 40C18 37 22 40 23 47Z', KELP, { rim: false, ink: 1.7 });
  }),
  broth(k) {
    k.group('translate(0 -10)', () => dreamer(k, { long: 0.7 }));
    k.part('M-38 16C-46 34 -34 49 -18 49L18 49C34 49 46 34 38 16Z', ['#6c6488', '#332c50', '#14102c'], { on: line('M-33 26C-34 36 -28 42 -22 44', '#a89cd0', 2.6) + fill(star(0, 34, 9), '#ffd866') + fill(star(-17, 31, 4) + star(17, 31, 4), '#ffd866') }); k.part('M-43 12Q0 22 43 12Q46 20 41 22Q0 31 -41 22Q-46 20 -43 12Z', ['#8c84a8', '#4a4268', '#1e1838'], { rim: false });
    for (const d of ['M22 14C30 8 38 14 34 24C32 31 26 30 27 25', 'M11 16C16 12 20 18 18 28C17 34 11 33 12 29']) for (const e of [d, mir(d)]) k.tube(e, 6.4, KELP, { rim: false });
    k.add(...[[-44, -6, 4.4], [43, -2, 3.6], [-38, -22, 2.8], [47, -18, 2.6]].map(([x, y, r]) => fill(oval(x, y, r), '#a8f08c', 0.9) + fill(oval(x - r * 0.3, y - r * 0.35, r * 0.3), '#fff')));
  },
  starCaller: sized(0.94, 0, 0, k => {
    k.part(sym('M0 -57C27 -56 43 -36 42 -10C41 8 46 30 50 47L0 50'), ['#5c4ca8', '#2a1c6c', '#100a34'], { on: fill([[-34, 20, 4], [36, 24, 4.4], [-38, 36, 3], [30, 38, 3], [-20, -46, 3.4], [22, -45, 3], [-36, -8, 3], [37, 0, 3.4]].map(([x, y, r]) => star(x, y, r)).join(''), '#ffe9a8') });
    k.part(sym('M0 14C16 14 26 28 28 49L0 49'), ['#4c3c94', '#1e1254', '#0c0628'], { rim: false }); k.group('translate(0 3) scale(.88)', () => dreamer(k, { hue: ABYSS, asleep: true, long: 1.16 }));
    k.add(line('M0 -36L0 -24M-6 -32L6 -28M6 -32L-6 -28', '#ffe08a', 2.2)); k.moon(-1, -47, 6); k.add(line('M-31 -12C-32 -34 -16 -45 0 -46C16 -45 32 -34 31 -12', '#f4c04c', 1.8));
  }),
};
