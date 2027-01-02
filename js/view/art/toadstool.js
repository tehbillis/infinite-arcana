// The Market's toadstool house: the evening behind it, its stem, the cap with a
// cat in the window, the hanging signs, the doorstep, and the small house that
// stands on the home shelf. Drawn for a screen 360 wide. Styled in css/market.css.
import { circ, pol, r2, rng, uniq } from './draw.js';

const LINE = '#1a0b2e', CREAM = '#fff8e8';
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const fill = (d, colour, more = '') => `<path d="${d}" fill="${colour}" ${more}/>`;
const stroke = (d, colour, width = 1, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const inked = (d, colour, width = 2) => `<path d="${d}" fill="${colour}" stroke="${LINE}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const oval = (x, y, rx, ry, turn, colour, more = '') => `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${r2(rx)}" ry="${r2(ry)}" transform="rotate(${turn} ${r2(x)} ${r2(y)})" fill="${colour}" ${more}/>`;
const group = (inside, more) => `<g ${more}>${inside}</g>`;
const at = (x, y, size, inside) => group(inside, `transform="translate(${r2(x)} ${r2(y)}) scale(${size})"`);
const mirrored = (inside, width) => inside + group(inside, `transform="matrix(-1 0 0 1 ${width} 0)"`);
const clip = (id, d) => `<clipPath id="${id}@"><path d="${d}"/></clipPath>`;
// list: [colour, offset, opacity]. across: left to right, not top to bottom.
const fade = (id, list, across = false) => `<linearGradient id="${id}@" ${across ? 'x2="1" y2="0"' : 'x2="0" y2="1"'}>${list.map(([colour, offset, clear = 1]) => `<stop offset="${offset}" stop-color="${colour}" stop-opacity="${clear}"/>`).join('')}</linearGradient>`;
const svg = (box, defs, inside, stretch = false) => uniq(`<svg viewBox="${box}" aria-hidden="true"${stretch ? ' preserveAspectRatio="none"' : ''}><defs>${defs}</defs>${inside}</svg>`);
// A curve through points.
const through = points => {
  const near = i => points[Math.max(0, Math.min(points.length - 1, i))];
  return `M${points[0].map(r2).join(' ')}` + many(points.length - 1, i => {
    const [a, b, c, d] = [near(i - 1), near(i), near(i + 1), near(i + 2)];
    return `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map(r2).join(' ')}`;
  });
};

const WOOD = fade('wood', [['#b5733f', 0], ['#6a3a20', 1]]);
const glow = (x, y, r, colour, clear) => [1, 0.75, 0.5].map(k => fill(circ(x, y, r * k), colour, `opacity="${clear}"`)).join('');
// A raised spot: lit from above, in shadow below.
const spot = ([x, y, rx, ry, turn], width = 1.5) => oval(x, y, rx, ry, turn, '#dcbf98', `stroke="${LINE}" stroke-width="${width}"`)
  + oval(x - rx * 0.05, y - ry * 0.14, rx * 0.9, ry * 0.8, turn, CREAM) + oval(x - rx * 0.34, y - ry * 0.42, rx * 0.26, ry * 0.17, turn, '#fff');

// ---- Small things that stand about the house, each on the point (0, 0) ----
const cat = inked('M-9 0C-11 -8 -9 -14 -8 -19L-3 -14H3L8 -19C9 -14 11 -8 9 0Z', '#3b2a66', 1.6) + fill(circ(-3.6, -8, 2.1) + circ(3.6, -8, 2.1), '#ffe08a') + fill(circ(-3.3, -8, 1) + circ(3.9, -8, 1), LINE) + fill('M-1.3 -5H1.3L0 -3.4Z', '#ff9ab0');
const bottle = inked('M-3 -19H3V-12Q9 -8 9 -3A6 5 0 0 1 3 1H-3A6 5 0 0 1 -9 -3Q-9 -8 -3 -12Z', '#b070f0', 1.6) + inked('M-3.5 -22H3.5V-18H-3.5Z', '#c98a4a', 1.2) + stroke('M-5.5 -5Q-5 -8 -2.5 -9.5', '#fff', 1.5, 'opacity=".8"');
const sprout = inked('M-3.5 0C-3 -5 -3 -8 -3 -10H3C3 -8 3 -5 3.5 0Z', '#fff3dc', 1.1) + inked('M-10 -9C-9 -19 9 -19 10 -9C5 -7 -5 -7 -10 -9Z', '#d8432f', 1.3) + fill(circ(-4, -12, 1.7) + circ(2, -14.5, 1.5) + circ(5.5, -10.8, 1.3), '#fff3dc');
const flower = (x, y, r, petals, heart = '#ffc83a') => many(6, i => fill(circ(...pol(x, y, r * 0.62, i * 60), r * 0.42), petals, `stroke="${LINE}" stroke-width=".6"`)) + fill(circ(x, y, r * 0.36), heart);
const leaf = (x, y, length, turn) => `<path transform="translate(${r2(x)} ${r2(y)}) rotate(${turn})" d="M0 0C${length * 0.42} ${-length * 0.3} ${length * 0.38} ${-length * 0.78} 0 ${-length}C${-length * 0.38} ${-length * 0.78} ${-length * 0.42} ${-length * 0.3} 0 0Z" fill="#4f9a50" stroke="${LINE}" stroke-width=".8"/>`;
const moss = (x, y, width, seed) => {
  const next = rng(seed);
  return many(16, i => fill(circ(x + next() * width, y - Math.sin((i / 15) * Math.PI) * 5 * next() + next() * 3, 2.5 + next() * 3), ['#6fa048', '#8fbf5a', '#4f7f38'][i % 3]));
};

// ---- The cap ----
const CAP = 'M-10 80C-12 22 84 -12 180 -12C276 -12 372 22 370 80C371 91 352 91 340 86C270 73 90 73 20 86C8 91 -11 91 -10 80Z';
const SPOTS = [[60, 42, 21, 13, -20], [110, 18, 14, 8, -10], [244, 50, 25, 13.5, 5], [256, 15, 13, 7, 9], [300, 33, 18, 10.5, 18], [335, 62, 12, 10, 26], [24, 66, 12, 9, -28], [86, 68, 8, 4.5, -8], [292, 66, 9, 5, 10]];
const gills = inked('M8 80C60 68 300 68 352 80C336 100 262 110 180 110C98 110 24 100 8 80Z', 'url(#gill@)', 1.9) + many(49, i => {
  const t = i / 48, sag = Math.sin(t * Math.PI);
  return stroke(`M${r2(22 + t * 316)} ${r2(80 - sag * 7)}Q${r2(66 + t * 228)} 92 ${r2(100 + t * 160)} ${r2(94 + sag * 15)}`, '#a8764a', i % 2 ? 0.8 : 1.4, 'opacity=".6"');
});
const windowInCap = inked('M146 66V38C146 12 214 12 214 38V66Z', 'url(#wood@)') + inked('M153 63V39C153 20 207 20 207 39V63Z', '#ffd86a', 1.6) + glow(180, 44, 22, '#fff6c0', 0.3) + stroke('M180 24V63M153 44H207', '#5a2f18', 2.6)
  + at(168, 63, 0.9, cat) + at(193, 62.5, 0.72, bottle) + inked('M140 64H220V70H140Z', 'url(#wood@)', 1.7)
  + inked('M138 36C140 2 220 2 222 36C212 22 148 22 138 36Z', '#8f1a34') + stroke('M146 26C156 12 180 9 196 11', '#ffb0a8', 2, 'opacity=".8"')
  + many(7, i => flower(148 + i * 10.7, 69 - (i % 2) * 2, 4.2, ['#f7b6d0', '#fff', '#ffd23e'][i % 3]));
export const roof = () => svg('0 -14 360 126', WOOD + fade('cap', [['#f0605a', 0], ['#b8243c', 0.5], ['#5c0c2c', 1]]) + fade('gill', [['#cfa070', 0], ['#fff2d6', 1]]) + clip('capEdge', CAP),
  gills + inked(CAP, 'url(#cap@)', 2.3) + group(stroke(CAP, '#3a0418', 15, 'opacity=".35" transform="translate(0 -5)"') + stroke('M4 76C60 62 300 62 356 76', '#ffb0a8', 2, 'opacity=".5"')
    + SPOTS.map(one => spot(one)).join('') + stroke('M20 50C46 20 104 2 162 -2M12 62L15 57', '#ffb0a8', 5, 'opacity=".75"'), 'clip-path="url(#capEdge@)"') + stroke(CAP, LINE, 2.3) + windowInCap);

// ---- The evening, and the stem: [height, half its width] ----
const STEM = [[120, 138], [180, 146], [240, 160], [300, 173], [420, 177], [620, 178], [690, 184], [730, 194]];
const starlight = (count, seed) => {
  const next = rng(seed);
  return many(count, () => fill(circ(next() * 360, next() * 110, 0.5 + next() * 1.1), '#fff', `opacity="${r2(0.45 + next() * 0.5)}"`));
};
const tallGrass = seed => {
  const next = rng(seed);
  return many(22, i => {
    const x = (i * 360) / 21, high = 150 * (0.5 + next() * 0.7), lean = (next() - 0.5) * 18;
    return fill(`M${r2(x - 2)} 300Q${r2(x + lean * 0.4)} ${r2(300 - high * 0.6)} ${r2(x + lean)} ${r2(300 - high)}Q${r2(x + lean * 0.5 + 3)} ${r2(300 - high * 0.5)} ${r2(x + 3)} 300Z`, ['#234a4a', '#2c5a4a', '#1a3a40'][i % 3]);
  });
};
const grain = many(25, i => {
  const across = -0.94 + i * 0.0785, next = rng(i * 977 + 5), heavy = i % 3 === 0;
  return stroke(through(STEM.map(([y, half]) => [180 + across * half + (next() - 0.5) * 3, y])), '#b98e5c', heavy ? 1.7 : 0.9, `opacity="${heavy ? 0.55 : 0.4}"`);
});
const stem = inked(`${through(STEM.map(([y, half]) => [180 - half, y]))}L${through([...STEM].reverse().map(([y, half]) => [180 + half, y])).slice(1)}Z`, 'url(#stem@)', 2.2) + grain;
export const evening = () => svg('0 0 360 724', fade('sky', [['#101a44', 0], ['#3a3a7a', 0.2], ['#7a4a7a', 0.42], ['#2c4a46', 1]])
  + fade('stem', [['#a87a4c', 0], ['#ecd2a4', 0.12], ['#fff2d6', 0.45], ['#f0d8ac', 0.82], ['#96683c', 1]], true) + fade('under', [['#4a2414', 0, 0.6], ['#4a2414', 1, 0]]),
'<rect width="360" height="724" fill="url(#sky@)"/>' + starlight(20, 21) + tallGrass(9) + stem + fill('M42 120H318L330 190C240 206 120 206 30 190Z', 'url(#under@)'), true);

// ---- A wooden sign on two ropes; lit when its stall is the one open ----
export const sign = lit => svg('0 0 104 92', '', many(2, i => stroke(`M${22 + i * 60} 0V44`, LINE, 4.2) + stroke(`M${22 + i * 60} 0V44`, '#d8b070', 2.4, 'stroke-dasharray="3 1.5"'))
  + inked('M4 44L10 39L20 41H84L96 38L101 45L99 60L102 74L97 84L84 82H22L8 86L3 78L5 62Z', lit ? '#ffdc9a' : '#7a4526') + stroke('M10 52C40 49 64 54 95 51M8 74C40 78 70 73 97 76', lit ? '#d09a50' : '#532c16', 1.3, 'opacity=".75"')
  + moss(6, 42, 24, lit ? 4 : 6) + moss(76, 86, 20, lit ? 9 : 12) + (lit ? at(92, 41, 0.72, sprout) : fill(circ(14, 64, 1.8) + circ(90, 64, 1.8), '#2a1208')), true);

// ---- The doorstep, with a pot of flowers at each end ----
const STONES = [[30, 50, 20], [70, 46, 18], [112, 50, 21], [154, 45, 18], [194, 51, 21], [236, 46, 18], [278, 50, 20], [320, 49, 19]];
const pot = inked('M8 58L5 36H39L36 58Z', '#b5613a', 1.8) + inked('M3 32H41V38H3Z', '#cf7a4c', 1.6) + many(5, i => leaf(12 + i * 5, 33, 15, -44 + i * 22)) + flower(12, 20, 6.5, '#f7b6d0') + flower(23, 13, 7, '#fff') + flower(34, 20, 6.5, '#ffd23e', '#b5613a');
export const doorstep = () => svg('0 0 360 58', '', inked('M-4 60C-2 42 40 36 80 36H280C320 36 362 42 364 60Z', '#8a8298')
  + STONES.map(([x, y, rx], i) => oval(x, y, rx, 7, 0, ['#b8b0c4', '#a39bb2', '#c6bfd0'][i % 3], 'stroke="#4a4258" stroke-width="1.2"')).join('') + mirrored(pot, 360));

// ---- The house on the home shelf, its door open and its light on ----
const SMALL_CAP = 'M1 35C1 12 20 1 40 1C60 1 79 12 79 35C79 41 70 41 64 38C50 34 30 34 16 38C10 41 1 41 1 35Z';
const SMALL_SPOTS = [[16, 24, 6, 4.6, -28], [63, 24, 6.5, 5, 26], [26, 10, 4.6, 3, -18], [56, 11, 4.6, 3, 16], [8, 34, 3.2, 2.6, -20], [72, 34, 3.2, 2.6, 20]];
const tuft = x => stroke(`M${x} 73q-1 -4 -3 -5M${x} 73q0 -5 0.5 -7M${x} 73q1 -4 3.5 -5`, '#5aa850', 1.6);
const doorway = inked('M16 38C16 50 12 61 9 73H71C68 61 64 50 64 38Z', 'url(#stem@)', 2.1) + inked('M27 73V57C27 43 53 43 53 57V73Z', 'url(#wood@)', 1.9) + inked('M31 73V58C31 48 49 48 49 58V73Z', 'url(#warm@)', 1.4) + at(40, 73, 0.74, cat)
  + inked('M53 54C57 49 63 49 65 52V75L53 73Z', '#a3482c', 1.7) + stroke('M57 52V73.5M61 51V74', '#6a2818') + fill(circ(56, 64, 1.2), '#ffd257') + inked(circ(20, 56, 4.6), 'url(#warm@)', 1.6) + stroke('M15.4 56H24.6M20 51.4V60.6', LINE, 1.1) + inked('M26 73H54V76H26Z', '#a39bb2', 1.4);
const smallCap = inked('M9 37C22 46 58 46 71 37C58 32 22 32 9 37Z', '#f0d4a4', 1.6) + many(11, i => stroke(`M${r2(18 + i * 4.4)} 37.5L${r2(24 + i * 3.2)} ${r2(41.5 + Math.sin((i / 10) * Math.PI) * 1.5)}`, '#a8764a', 0.9)) + inked(SMALL_CAP, 'url(#cap@)', 2.2)
  + group(stroke(SMALL_CAP, '#5a0818', 6, 'opacity=".3" transform="translate(0 -2)"') + SMALL_SPOTS.map(one => spot(one, 1.2)).join('') + stroke('M8 25C12 14 22 7.5 32 5.5', '#ffc8b0', 2.8, 'opacity=".85"'), 'clip-path="url(#capEdge@)"') + stroke(SMALL_CAP, LINE, 2.2);
const attic = inked('M30 31V21C30 12 50 12 50 21V31Z', 'url(#wood@)', 1.7) + inked('M33.5 29V21.5C33.5 15.5 46.5 15.5 46.5 21.5V29Z', 'url(#warm@)', 1.3) + stroke('M40 17V29M33.5 23H46.5', '#5a2f18', 1.4) + inked('M28 29.5H52V33H28Z', 'url(#gold@)', 1.4);
export const toadstoolHouse = () => svg('0 0 80 76', fade('cap', [['#ff8664', 0], ['#dd382e', 0.5], ['#8c1426', 1]]) + fade('stem', [['#c89a68', 0], ['#fff4da', 0.3], ['#fdebc8', 0.7], ['#b88856', 1]], true) + fade('gold', [['#fff0b0', 0], ['#efb640', 0.5], ['#a8641c', 1]])
  + fade('wood', [['#b5733f', 0], ['#5f2f1c', 1]]) + fade('warm', [['#fff6c0', 0], ['#ffc24a', 1]]) + clip('capEdge', SMALL_CAP), doorway + smallCap + attic + tuft(8) + tuft(73));
