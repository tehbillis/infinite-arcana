// Cryptids of the woods, the snow and the night.
import { GOLD, both, fill, line, mir, oval, star, sym, toes } from './kit.js';
import { BODY, DARK, HORN, dots, shaggy, sized, tufts } from './parts.js';

const TAN = ['#f8d8b4', '#dca47c', '#98603c'];

// ---- The Jersey Devil ----
const hooves = (k, x = 9, y = 41, hue = ['#8a7a90', '#4c3c54', '#241a2c']) => k.pair(`M${x - 5} ${y}L${x + 5} ${y}L${x + 7} ${y + 7}Q${x} ${y + 9} ${x - 7} ${y + 7}Z`, hue, { rim: false, ink: 1.6, on: line(`M${x} ${y + 3}L${x} ${y + 8}`, DARK, 1.4) });
const DEVIL = ['#c08468', '#7c4434', '#40201c'], SKIN = ['#9a5260', '#5c2636', '#2e1020'];
const DEVIL_WING = 'M12 0C22 -22 37 -30 54 -31C50 -22 52 -14 55 -6C48 -6 44 -2 43 7C37 4 32 7 30 14C25 12 19 14 14 20Z';
function devilHead(k, { hue = DEVIL, eye = ['#ffd27a', '#e8401c'], ears = 'up', horns = 1, asleep = false } = {}) {
  k.pair(ears === 'up' ? 'M10 -24C15 -36 25 -41 34 -39C33 -28 27 -18 18 -14Z' : 'M14 -22C24 -25 36 -20 41 -10C33 -6 22 -6 16 -12Z', hue, { on: fill(ears === 'up' ? 'M16 -24C20 -31 25 -35 30 -35C28 -27 24 -21 19 -18Z' : 'M19 -18C26 -19 32 -16 36 -11C30 -9 24 -10 19 -13Z', '#e890a0') });
  k.pair(horns > 1 ? 'M5 -28C4 -40 10 -50 22 -55C17 -46 16 -38 15 -27Z' : 'M5 -28C4 -36 7 -43 14 -48C13 -41 14 -35 14 -27Z', HORN, { on: line('M6 -33L13 -35M7 -39L13 -41', '#80522e', 1.4) });
  k.part(sym('M0 -33C12 -34 20 -27 20 -14C20 -5 15 0 15 8C15 17 8 21 0 21'), hue, { on: fill(sym('M0 3C8 1 16 5 16 12L15 24L0 24'), '#e6bc9c') });
  k.part('M-8 -31C-10 -41 2 -46 7 -39C12 -34 9 -25 2 -17C1 -22 -5 -24 -8 -31Z', ['#6a4a78', '#38204a', '#1a0e28'], { rim: false });
  if (asleep) k.asleep(11.4, -9, 5); else k.eyes(11.4, -9, 6, eye);
  k.add(fill(both(oval(5, 8, 1.6, 2.2)), '#4a2020'), line('M-7 14Q0 19 7 14', '#4a2020', 1.9), fill(both('M4 15.4L7 14.4L6.4 19Z'), '#fff'));
  k.blush(15, 2);
}
const devilTail = k => { k.tube('M18 42C38 48 50 36 43 22', 5, DEVIL); k.part('M43 27L33 20L44 5L53 20Z', SKIN); };

// ---- Mothman ----
const DUSK = ['#8c80a8', '#4a3f66', '#201830'], RED = ['#ffb4a0', '#f0201c'];
const plume = (k, d, teeth, hue = ['#d8c8e8', '#9484b4', '#54486c']) => { for (const e of [d, mir(d)]) k.tube(e, 2.4, hue); k.add(line(both(teeth), '#b8a8d0', 1.7)); };
const MOTH_HEAD = sym('M0 -37C18 -38 27 -28 26 -14C25 0 14 8 0 8');
function mothHead(k, { size = 9.4, hue = DUSK, glow = RED } = {}) {
  k.part(MOTH_HEAD, hue, { on: line('M-6 -34l3 3l3 -3l3 3l3 -3M-3 -28l3 3l3 -3', '#a89cc8', 1.6) });
  if (k.theme !== 'bakery') k.add(fill(both(oval(12, -15, size + 5)), glow[1], 0.28));
  k.eyes(12, -15, size, glow); k.add(line('M-4 2Q0 5.4 4 2', DARK, 1.8)); k.blush(20, 0);
}

// ---- Sasquatch ----
const OAK = ['#c89468', '#8a5834', '#482814'], FERN = ['#b4e488', '#5ca24e', '#245c34'];
// Locks of fur: a bright stroke with a dark one beside it.
const strands = (list, colour, w = 1.7) => { const d = (m, n) => list.map(([x, y, a = 0, l = 9]) => `M${x + m} ${y + n}q${a + 1.5} ${l * 0.5} ${a * 1.6} ${l}`).join(''); return line(d(2.6, 1.5), DARK, w, 0.35) + line(d(0, 0), colour, w); };
// A tall crest, a heavy brow, a broad nose and a beard.
function crestHead(k, hue, skin, { eye = ['#ffe08a', '#8a4a1c'], look = 0, smile = 'M-7 11Q0 16.5 7 11', blink = false } = {}) {
  k.part(sym('M0 -36C7 -36 12 -31 15 -23C22 -19 25 -10 24 -2Q25 4 29 8Q24 9 21 8Q21 14 24 19Q17 19 14 16Q13 22 14 28Q7 26 5 22Q3 27 0 31'), hue, { on: strands([[-5, -31, -1, 9], [1, -33, 0, 10], [7, -30, 1, 9], [-15, -16, -2, 8], [15, -16, 2, 8]], hue[0]) });
  k.part(sym('M0 -7C5 -12 15 -11 16 -3C17 5 13 9 12 14Q6 19 0 18'), skin, { rim: false, ink: 1.6 });
  k.group(`translate(${look} 0)`, () => (blink ? k.asleep(7.8, 0, 3.8) : k.eyes(7.8, 0, 4.3, eye)));
  k.part(sym('M0 -13.5C6 -18.5 17 -17.5 20.5 -6C17.5 -9 13 -10.8 9 -10.4C5.5 -10 3 -8.6 0 -7.4'), hue, { rim: false, ink: 1.6, on: strands([[-10, -16, -1, 5], [10, -16, 1, 5], [0, -12.5, 0, 4]], hue[0], 1.5) });
  k.add(fill(sym('M0 2C3 2 6.5 5 6.5 7.6C5 9.4 2 9 0 9'), skin[2]), fill(both(oval(3, 7.4, 1.2, 0.9)), DARK), line(smile, DARK, 1.9)); k.blush(13, 9);
}
const hand = (k, x, y, t, skin) => k.part('M-7 -5C-9 3 -7 9 -4 8C-3 11 1 11 1.5 8C4 10 7 8 7 3C9 -1 8 -5 7 -6Z', skin, { ink: 1.7, t: `translate(${x} ${y}) rotate(${t})`, on: line('M-3 8L-2.5 3M1.5 8L1.5 3', skin[2], 1.3) });

// ---- Yeti ----
const ICE = ['#ffffff', '#e4eefa', '#9cb4d8'], BLUE = ['#c4ecff', '#74b4e4', '#3468a8'];
function bigHead(k, hue, skin, { eye, sleepy = false, teeth = 0, look = 0 } = {}) {
  k.part(shaggy(0, -26, 23, 23, 16, 5), hue);
  k.part(sym('M0 -31C5 -36 17 -36 18 -25C19 -13 12 -6 0 -6'), skin, { rim: false, ink: 1.7 });
  k.add(line(both('M5 -32.6Q10 -35.4 15 -32'), hue[2], 2.6));
  if (sleepy) k.asleep(8.6, -23, 4.4); else k.group(`translate(${look} 0)`, () => k.eyes(8.6, -24, 4.8, eye));
  k.nose(-19, 4.4, skin[2]); k.add(line('M-7 -12.4Q0 -6.6 7 -12.4', DARK, 1.9)); k.blush(14, -15);
  if (teeth) k.add(fill(both('M3.6 -10.6L6.8 -12L6.4 -6.8Z'), '#fff'));
}
const foot = (k, x, skin, t = '') => k.part(`M${x - 11} 46C${x - 11} 39 ${x + 11} 39 ${x + 11} 46Q${x + 10} 50 ${x} 50Q${x - 10} 50 ${x - 11} 46Z`, skin, { ink: 1.7, t, on: line(`M${x - 4} 50L${x - 4} 46.6M${x + 1} 50L${x + 1} 46.4M${x + 6} 50L${x + 6} 46.8`, skin[2], 1.4) });

// ---- Chupacabra ----
const GREY = ['#bcc4ac', '#747c70', '#363c40'], QUILL = ['#ffb08c', '#d8503c', '#701c34'];
function chupaHead(k, { ears = 1, hue = GREY, tongue = false } = {}) {
  k.part('M-19 -20L-29 -41L-14 -33L-13 -53L-3 -37L0 -59L3 -37L13 -53L14 -33L29 -41L19 -20Z', QUILL);
  k.pair(ears ? 'M14 -18C26 -32 38 -37 50 -36C50 -22 40 -8 24 -4Z' : 'M16 -18C30 -24 42 -18 47 -4C38 -2 28 0 22 -4Z', hue, { on: fill(ears ? 'M21 -17C29 -26 37 -30 45 -30C43 -20 36 -12 26 -9Z' : 'M22 -14C30 -17 37 -13 41 -7C35 -6 28 -6 24 -8Z', '#d88c94') });
  k.part(sym('M0 -31C15 -32 27 -24 27 -11C27 0 17 4 13 11C9 17 4 18 0 18'), hue, { on: fill(sym('M0 2C6 1 11 5 11 11L8 20L0 20'), '#e4e4cc') + line('M-4 -26L-4 -19M4 -26L4 -19M0 -28L0 -17', '#50584e', 1.6) });
  k.eyes(13, -10, 7.4, ['#ffc08c', '#e8281c'], { slit: 2.4 }); k.nose(3, 4.2); k.add(line('M-9 9Q0 14.6 9 9', DARK, 1.9), fill(both('M4 11L8 10L6.6 18Z'), '#fff')); if (tongue) k.add(fill('M-3 12.4L3.4 12.4C4 19 2 21 0 21C-2 21 -3.4 18 -3 12.4Z', '#ff6c8c')); k.blush(20, 1);
}
const ribs = line(both('M5 18Q14 15 19 20M5 25Q14 22 20 27M5 32Q13 29 19 33'), '#50584e', 1.7);

// ---- Fresno Nightcrawlers ----
const SHEET = ['#ffffff', '#e8eefc', '#a0aed4'];
const TROUSERS = sym('M0 -50C13 -51 19 -42 18 -31C17 -20 22 4 24 22C25 34 27 41 31 45Q32 50 23 50L11 50C10 28 5 4 0 -6');
const crawlFace = (k, y = -35) => { k.add(fill(both(oval(6.6, y, 3.4, 4)), '#0e0818'), fill(both(oval(5.6, y - 1.5, 1.2)), '#fff'), line(`M-3 ${y + 7}Q0 ${y + 10} 3 ${y + 7}`, DARK, 1.8)); k.add(fill(both(oval(12, y + 5, 3, 1.9)), '#ff7d9c', 0.5)); };
const folds = line(both('M14 -12C15 4 17 20 18 38M8 -8C11 8 14 24 15 42'), '#a0aed4', 1.7);

// ---- Squonk ----
const WART = ['#ecc8b0', '#b4846c', '#64403c'], TEAR = ['#e4fbff', '#6cc4f4', '#2470b4'];
const drop = (x, y, r) => `M${x} ${y - r * 1.7}C${x + r * 1.3} ${y - r * 0.2} ${x + r} ${y + r} ${x} ${y + r}C${x - r} ${y + r} ${x - r * 1.3} ${y - r * 0.2} ${x} ${y - r * 1.7}Z`;
function squonkHead(k, { happy = false, tears = true } = {}) {
  k.pair('M15 -24C26 -32 40 -24 45 -6C44 4 36 8 31 2C29 -6 24 -12 17 -14Z', WART, { on: fill('M22 -21C30 -25 37 -18 40 -6C39 0 36 1 34 -2C32 -10 28 -15 22 -17Z', '#e890a0') });
  k.part(sym('M0 -37C18 -38 29 -28 30 -13C31 2 20 12 0 12'), WART, { on: dots([[-16, -28, 3.4], [-6, -32, 2.2], [19, -26, 3], [25, -15, 2.4], [-25, -14, 2.8], [8, -30, 2]], '#8c5c50', 0.9) + line('M-10 -23Q0 -27 10 -23M-7 -19Q0 -22 7 -19', '#8c5c50', 1.7) });
  k.eyes(13, -11, 7.6, ['#b4ecff', '#4488d4']); k.add(line(both(happy ? 'M7 -22Q13 -25 19 -21' : 'M6 -23Q13 -23 20 -17'), '#64403c', 2.4));
  k.part(sym('M0 -5C8 -5 11 -1 10 4C9 8 5 9 0 9'), ['#ffd0c8', '#e8948c', '#985054'], { rim: false, ink: 1.7 }); k.add(fill(both(oval(3.4, 2, 1.6, 2.2)), '#64303c'), line(happy ? 'M-6 12Q0 17 6 12' : 'M-5 15Q0 11 5 15', '#4c2428', 1.9));
  if (tears) for (const [x, y, r] of [[19, 5, 4], [-20, 3, 3.4], [23, 17, 3]]) k.part(drop(x, y, r), TEAR, { rim: false, ink: 1.4 }); k.blush(23, -2);
}

// ---- Hodag ----
const HIDE = ['#c0e474', '#5c9c3c', '#244c24'], SPINE = ['#fff0c0', '#e8b454', '#94541c'];
function hodagHead(k, { asleep = false, baby = false } = {}) {
  k.pair(baby ? 'M17 -24C22 -32 30 -32 33 -38C38 -28 32 -16 22 -13Z' : 'M16 -26C26 -28 34 -32 34 -48C46 -40 46 -18 24 -12Z', HORN, { on: line(baby ? 'M22 -27L28 -18M28 -32L34 -24' : 'M25 -28L31 -17M33 -34L41 -25', '#80522e', 1.5) }); k.pair('M22 -12C30 -14 37 -10 40 -4C34 0 28 0 23 -3Z', HIDE);
  k.part(sym('M0 -32C14 -33 26 -26 26 -12C26 -4 30 2 26 9C21 17 10 18 0 18'), HIDE, { on: fill(sym('M0 0C10 -3 24 0 27 8L20 20L0 20'), '#f0f494') + dots([[-15, -24, 2.6], [-8, -28, 1.8], [16, -23, 2.4], [0, -23, 2.2]], '#244c24', 0.9, 0.7) });
  if (asleep) k.asleep(12, -9, 5.4); else k.eyes(12, -10, 6.4, ['#fff08a', '#f05c1e'], { slit: 2.2 }); k.add(line(both('M5 -20Q12 -22 20 -15'), '#244c24', 2.8));
  k.add(fill(both(oval(5, 3, 2, 1.6)), '#244c24'), line('M-18 9Q0 15 18 9', '#1c3014', 2.1), fill(both(baby ? 'M8 11.6L12 11L10.6 16Z' : 'M7 12L13 11L11 4Z'), '#fff')); k.blush(21, 2);
}

export default {
  jersey: sized(0.96, 0, 0, k => {
    k.pair(DEVIL_WING, SKIN, { on: line('M15 7C26 -12 38 -22 53 -30M18 11C30 0 42 -4 54 -6M18 15C26 8 34 5 43 7', '#d88a8c', 1.7) }); devilTail(k);
    k.part(BODY, DEVIL, { on: fill(sym('M0 8C10 8 13 18 11 28C9 36 4 40 0 42'), '#e6bc9c') + line(both('M8 46Q7 39 8 34'), 'rgba(50,20,16,.6)', 1.8) }); hooves(k);
    devilHead(k); k.star(0, 31, 6);
  }),
  mothman(k) {
    plume(k, 'M8 -33C14 -47 26 -50 36 -44', 'M12 -41L18 -37M18 -46L23 -41M26 -48.4L29 -42');
    mothHead(k); k.part(shaggy(0, 8, 23, 9, 18, 4), ['#f0e6f4', '#c4b6d4', '#7c6c94']);
    k.pair('M3 12C18 4 34 12 37 28C39 38 36 45 30 49L24 43L18 49L12 43L5 48Z', ['#6c6088', '#342a50', '#150e26'], { on: line('M8 18C16 24 18 34 18 46M16 13C26 20 30 32 30 46', '#9488b8', 1.8) + dots([[28, 24, 5]], '#c83c48', 1) + dots([[28, 24, 2.4]], '#ffd866', 1) });
    k.add(fill(oval(0, 30, 19), '#ffdc6c', 0.35), line('M-6 17Q0 9 6 17', '#4a260a', 3.4), line('M-6 17Q0 9 6 17', '#f4c04c', 1.8));
    k.part('M-9 22L9 22L11 41L-11 41Z', ['#fffbe0', '#ffe27a', '#ffae34'], { rim: false }); k.part('M-10 16L10 16L12 23L-12 23Z', GOLD, { rim: false }); k.part('M-13 40L13 40L12 47L-12 47Z', GOLD, { rim: false });
    k.add(fill('M0 25C4 30 5 33 4 36C2 39 -2 39 -4 36C-5 33 -2 31 0 25Z', '#f0601c'), fill('M0 30C2 33 2.4 34.6 1.8 36C1 37.4 -1 37.4 -1.8 36C-2.4 34.6 -1 33 0 30Z', '#fff6b8'));
  },
  // The famous walk: side on, one arm swinging, looking back at you.
  sasquatch: sized(0.93, 0, 0, k => {
    k.part('M-52 48C-44 43 -30 46 -18 44C0 42 20 46 34 44C44 43 52 45 52 48C50 52 -50 52 -52 48Z', FERN, { ink: 1.8 });
    hand(k, -36, 20, 28, TAN); k.part('M-10 -14C-24 -10 -35 2 -41 14Q-39 18 -37 17Q-37 21 -34 22Q-31 19 -29 21Q-28 23 -26 23C-22 14 -16 9 -6 8Z', OAK, { on: strands([[-22, -2, -2], [-31, 8, -2]], OAK[0]) });
    k.part('M27 39C30 32 37 29 43 31C47 33 47 37 43 40C39 42 37 47 32 48C26 48 24 44 27 39Z', TAN, { ink: 1.7 }); k.part('M0 12C14 18 25 24 33 31Q39 33 40 37Q36 37 35 36Q34 41 31 42Q28 40 26 41Q25 45 22 45C12 41 2 36 -8 28Z', OAK, { on: strands([[12, 26, 2], [23, 31, 1]], OAK[0]) });
    k.part('M-34 35C-41 36 -49 37 -50 43C-50 48 -41 48 -33 48L-20 48C-15 46 -17 40 -22 39Z', TAN, { ink: 1.7, on: line('M-45 47V43.5M-40 48V44', TAN[2], 1.4) }); k.part('M-18 14C-22 24 -28 30 -35 35Q-36 39 -33 39Q-32 43 -28 43Q-25 41 -23 43Q-21 46 -17 45C-4 41 8 34 14 18Z', OAK, { on: strands([[-14, 30, -2], [-24, 32, -2], [-4, 30, -1]], OAK[0]) });
    k.part('M-16 -16C-2 -28 20 -24 27 -8Q32 -4 33 1Q29 1 28 0Q31 8 30 14Q26 13 25 11Q25 19 22 26Q18 24 16 21Q14 27 9 30Q6 26 4 24Q0 30 -6 31Q-8 26 -9 24Q-13 28 -18 28C-23 12 -24 -6 -16 -16Z', OAK, { on: strands([[-12, 2, -1], [-2, 8, 0], [-12, 14, -1], [8, 12, 0], [20, 12, 1]], OAK[0], 1.9) });
    k.group('translate(-5 -25) scale(.94)', () => crestHead(k, OAK, TAN, { look: 1.4, smile: 'M-6 11.5Q1 15.5 7 10.5' }));
    hand(k, 38, 24, -22, TAN); k.part('M7 -9C8 -18 22 -19 28 -10C35 -2 41 6 45 15Q43 18 41 17Q41 22 38 24Q36 20 34 21Q32 25 29 24C25 14 18 9 11 3C7 0 6 -4 7 -9Z', OAK, { on: strands([[18, -10, 1.5], [27, -2, 2], [34, 8, 1.5]], OAK[0], 1.9) });
    for (const [x, s] of [[46, 1], [-46, 0.8]]) k.add(line(`M${x} 48q-1 ${-9 * s} -5 ${-13 * s}M${x} 48q0 ${-10 * s} 1 ${-15 * s}M${x} 48q2 ${-8 * s} 6 ${-11 * s}`, '#8ed070', 2.2));
  }),
  yeti: sized(0.92, 0, 0, k => {
    k.pair('M3 28L21 26C23 34 22 40 22 46L3 46Z', ICE); foot(k, 13, BLUE); foot(k, -13, BLUE);
    k.pair('M17 -2C29 -8 36 -20 37 -36L51 -34C51 -12 42 8 24 18Z', ICE, { on: tufts([[38, -14], [32, -2]], '#9cb4d8') }); k.pair('M35 -36C33 -46 37 -50 39 -46C40 -53 44 -53 45 -47C47 -52 51 -50 50 -44C54 -46 55 -42 52 -33Q43 -28 35 -36Z', BLUE);
    k.part(shaggy(0, 12, 23, 22, 18, 5), ICE, { on: tufts([[-9, 8], [9, 8], [0, 16], [-9, 24], [9, 24]], '#9cb4d8') });
    k.pair('M12 -44C14 -54 22 -58 30 -57C27 -51 26 -45 23 -38Z', HORN, { on: line('M15 -47L24 -44M19 -52L27 -51', '#80522e', 1.4) }); bigHead(k, ICE, BLUE, { eye: ['#fff0a0', '#e89a20'], teeth: 1 }); k.moon(0, 9, 6, '#4a8cd0');
  }),
  chupacabra: sized(0.91, 0, 0, k => {
    k.tube('M20 42C40 48 52 34 44 20C41 14 36 16 37 20', 4.4, GREY);
    k.pair('M17 12L32 4L25 17L38 15L27 26L39 30L24 35Z', QUILL); k.part(BODY, GREY, { on: ribs + toes('rgba(20,20,24,.6)', '#e4e4cc') }); chupaHead(k); k.star(0, 24, 6);
  }),
  visitor: sized(0.9, 0, 0, k => {
    const hue = ['#a4c49c', '#5c8468', '#28443c'];
    k.tube('M10 40C32 50 48 40 44 24', 5, hue); k.part('M-16 -32L-28 -47L-13 -43L-9 -59L0 -46L9 -59L13 -43L28 -47L16 -32Z', QUILL); k.pair('M15 -4L29 -10L24 2L36 4L24 12L33 20L17 20Z', QUILL);
    k.pair('M5 30C18 26 25 32 22 40L24 47L6 47Z', hue); k.part(sym('M0 0C10 0 15 10 15 22C16 34 11 42 0 43'), hue, { on: fill(sym('M0 6C6 6 9 14 9 23C9 32 5 38 0 39'), '#dcecc4') + line('M-8 16Q0 19 8 16M-8 24Q0 27 8 24M-7 32Q0 35 7 32', '#8cac84', 1.7) });
    for (const d of ['M13 8C23 12 24 20 15 23']) for (const e of [d, mir(d)]) k.tube(e, 5, hue); k.add(line(both('M15 23L9 20M15 23L8 24M15 23L10 28'), '#f4e8c4', 2.2));
    k.part(sym('M0 -42C20 -43 33 -32 29 -18C25 -4 12 4 0 5'), hue, { on: dots([[-10, -35, 2.4], [0, -38, 2], [10, -35, 2.4]], '#28443c', 0.9, 0.6) });
    for (const t of ['', 'scale(-1 1)']) k.add(`<g transform="${t}">${fill('M4 -13C6 -28 19 -33 26 -26C26 -14 15 -6 4 -13Z', DARK)}${fill('M6.4 -14.4C8.6 -26 18.6 -30 23.8 -25C23.4 -16 15 -9.6 6.4 -14.4Z', '#e0281c')}${fill('M9 -15C11 -21 16 -23 20 -21C19 -16 14 -13 9 -15Z', '#3c0814')}${fill(oval(17, -24, 3.2, 2.2), '#fff')}</g>`); k.add(fill(both(oval(2, -7, 0.9, 1.4)), '#1c3028'), line('M-5 -2Q0 1.6 5 -2', '#1c3028', 1.8), fill(both('M2 -1.2L4.6 -2L4 2.6Z'), '#fff')); k.blush(19, -6);
  }),
  crawlers(k) {
    k.part(oval(0, 47, 48, 6), ['#8ccc9c', '#3c7c5c', '#184438']); k.group('translate(-16 0) scale(.98)', () => { k.part(TROUSERS, SHEET, { on: folds }); crawlFace(k); });
    k.group('translate(28 23) scale(.52)', () => { k.part(TROUSERS, SHEET, { on: folds }); crawlFace(k); }); k.add(fill(star(30, -30, 6) + star(43, -14, 3.6) + star(16, -46, 3.4), '#ffe08a'));
  },
  squonk(k) {
    k.part(sym('M0 10C26 8 30 24 40 32C52 38 54 48 40 50L0 51'), TEAR, { on: line('M-34 42L-18 42M14 45L36 45M-10 47L2 47', '#fff', 2) + dots([[-26, 34, 3], [24, 36, 3.6], [6, 40, 2.6], [-8, 36, 2]], '#ffffff', 1, 0.7) });
    k.part(sym('M0 0C20 0 25 12 24 22C22 28 17 24 14 30C10 34 6 28 0 32'), WART, { rim: false, on: dots([[-14, 16, 3], [13, 14, 2.6]], '#8c5c50', 0.9) }); k.group('translate(0 1)', () => squonkHead(k, { happy: true }));
    k.add(...[[-44, 14, 4.4], [-38, -2, 2.8], [45, 20, 3.6], [41, -30, 3]].map(([x, y, r]) => fill(oval(x, y, r), '#a4e0fc', 0.9) + fill(oval(x - r * 0.3, y - r * 0.35, r * 0.34), '#fff')));
  },
  hodag: sized(0.89, 2, 0, k => {
    k.tube('M34 20C48 20 54 8 48 -6', 6, HIDE); k.part('M49 -2L39 -8L48 -24L56 -8Z', SPINE); for (const [x, y, a] of [[-4, -4, -6], [9, -5, 4], [21, -1, 16], [32, 7, 36]]) k.part('M-7 5L0 -16L7 5Z', SPINE, { t: `translate(${x} ${y}) rotate(${a})` });
    k.part('M-28 8C-10 -10 24 -10 38 10C43 20 41 34 41 47L28 47L26 34L0 34L-3 47L-17 47L-20 34Z', HIDE, { on: dots([[4, 8, 3], [16, 6, 2.6], [26, 14, 3.2], [14, 18, 2.4], [33, 26, 2.6]], '#244c24', 0.9, 0.7) + line('M0 33Q14 26 27 33', '#244c24', 1.8) }); for (const x of [-10, 34.5]) k.part(`M${x - 8} 48L${x - 6} 41L${x + 6} 41L${x + 8} 48L${x + 3} 46L${x} 50L${x - 3} 46Z`, SPINE, { rim: false, ink: 1.5 });
    k.group('translate(-20 2) scale(.94)', () => hodagHead(k));
  }),
};
