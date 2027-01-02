// A small kit for painting familiars as SVG. A familiar says what its parts
// are and their natural colours; the kit makes them of the theme's materials:
//   tarot   gold foil rim, ink line
//   friends soft and chubby, a cream sticker edge, outlined in its own colour
//   gilded  gold wire round bright enamel, with a set gem
//   bakery  chocolate, caramel and icing, with sprinkles
// Everything sits in a box from -50 to 50, feet at the bottom.
import { MIXES, deepen, lightness } from './colour.js';

const INKS = { tarot: '#150d24', friends: '#2c1c34', gilded: '#1c0e30', bakery: '#2c1018' };
const GEMS = [['#c8fff4', '#27c4b4', '#0a6a74'], ['#ffc4d2', '#e8285a', '#840a3c'], ['#d4e6ff', '#3a82f0', '#143a9c'], ['#e8ccff', '#9a48ec', '#48128c']];
const SPRINKLES = ['#ff6f9c', '#ffd23e', '#5cc8f4', '#8ee08a', '#fff'];
let theme = 'tarot'; // the theme being painted

const mix = colour => (colour[0] !== '#' ? colour : theme !== 'tarot' && lightness(colour) < 0.1 ? INKS[theme] : MIXES[theme](colour));

// A symmetrical shape from its right half, listed from top middle to bottom middle.
export function sym(half) {
  const nums = [...half.matchAll(/([MLCQ])([^MLCQ]*)/g)].map(([, c, s]) => [c, s.trim().split(/[\s,]+/).map(Number)]);
  let at = nums[0][1];
  const back = [];
  for (const [c, p] of nums.slice(1)) {
    const pts = [at, ...Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]])];
    back.unshift(c + pts.slice(0, -1).reverse().map(([x, y]) => `${-x} ${y}`).join(' '));
    at = pts.at(-1);
  }
  return `${half}${back.join('')}Z`;
}
export const mir = d => d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, c, s) => c + s.trim().split(/[\s,]+/).map(Number).map((v, i) => (i % 2 ? v : -v)).join(' '));
export const both = d => d + mir(d);
export const oval = (x, y, a, b = a) => { const k = 0.5523; return `M${x - a} ${y}C${x - a} ${y - b * k} ${x - a * k} ${y - b} ${x} ${y - b}C${x + a * k} ${y - b} ${x + a} ${y - b * k} ${x + a} ${y}C${x + a} ${y + b * k} ${x + a * k} ${y + b} ${x} ${y + b}C${x - a * k} ${y + b} ${x - a} ${y + b * k} ${x - a} ${y}Z`; };
export const star = (x, y, r, w = r * 0.26) => `M${x} ${y - r}L${x + w} ${y - w}L${x + r} ${y}L${x + w} ${y + w}L${x} ${y + r}L${x - w} ${y + w}L${x - r} ${y}L${x - w} ${y - w}Z`;
export const moon = (x, y, r) => `M${x + r * 0.3} ${y - r}C${x - r * 1.3} ${y - r * 0.9} ${x - r * 1.3} ${y + r * 0.9} ${x + r * 0.3} ${y + r}C${x - r * 0.45} ${y + r * 0.5} ${x - r * 0.45} ${y - r * 0.5} ${x + r * 0.3} ${y - r}Z`;
const five = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * 0.52 : r; return `${(x + q * Math.sin(a)).toFixed(2)} ${(y - q * Math.cos(a)).toFixed(2)}`; }).join('L')}Z`;
export const fill = (d, colour, opacity = 1) => `<path d="${d}" fill="${mix(colour)}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
export const line = (d, colour = INKS.tarot, w = 1.6, opacity = 1) => stroke(d, mix(colour), w, opacity);
const stroke = (d, colour, w, opacity = 1) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const plain = (d, colour, opacity = 1) => `<path d="${d}" fill="${colour}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;

// The front feet, over the bottom of the body.
export function toes(colour = 'rgba(16,8,32,.6)', paw = '#fff6ea') {
  if (theme === 'tarot') return line(`${both('M9 47Q7 40 8 34')}M0 47L0 37`, colour, 1.8);
  const feet = both(oval(9.4, 44, 8, 5.4));
  return `${stroke(feet, deepen(mix(paw), 0.24), theme === 'friends' ? 2.4 : 1, theme === 'friends' ? 1 : 0.5)}${fill(feet, paw)}${theme === 'bakery' ? stroke(both('M4 41.6Q9 38.6 14 41.4'), '#fff', 1.4, 0.8) : ''}`;
}

export const GOLD = ['#fff0a8', '#f4c04c', '#b8741e'];

// Which: a number of its own for each familiar, that picks its gem.
// The picture stands alone, so that no two share the names of their colours.
export function paint(build, how, which) {
  theme = how;
  const id = 'f', defs = [], rims = ['', ''], tops = [], ink = INKS[theme], foil = `url(#${id}f)`;
  const shade = (hue, raw = false) => {
    const [a, b, c] = raw ? hue : hue.map(mix), g = `${id}g${defs.length}`, flat = theme === 'bakery';
    defs.push(theme === 'gilded' && !raw ? `<radialGradient id="${g}" cx=".5" cy=".72" r=".8"><stop stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`
      : `<linearGradient id="${g}" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset="${flat ? 0.22 : 0.5}" stop-color="${b}"/>${flat ? `<stop offset=".78" stop-color="${b}"/>` : ''}<stop offset="1" stop-color="${c}"/></linearGradient>`);
    return `url(#${g})`;
  };
  const wrap = (svg, t) => (t ? `<g transform="${t}">${svg}</g>` : svg);
  // The edge round the whole of it, behind every part.
  const RIM = { tarot: [['#2c1406', 8], [foil, 5.8]], friends: [['#8a5a5a', 11.4], ['#fff2de', 9.6]], gilded: [['#24103a', 8.6], ['#24103a', 8.6]], bakery: [['#3d1526', 6.6], ['#3d1526', 6.6]] }[theme];
  // The line round one part, over it.
  const edge = (d, hue, w) => {
    if (theme === 'tarot') return stroke(d, ink, w);
    if (theme === 'friends') return stroke(d, deepen(mix(hue[1])), w * 1.08);
    if (theme === 'bakery') return stroke(d, deepen(mix(hue[2]), 0.13), w * 0.5, 0.75);
    return stroke(d, '#4a2206', w * 2.05) + stroke(d, foil, w * 1.5) + stroke(d, '#fff8cc', w * 0.36, 0.9);
  };
  // Light and dark within one part, cut to its edge.
  const light = (d, amount) => {
    const lit = (colour, w, x, y, opacity) => `<path d="${d}" transform="translate(${x} ${y})" fill="none" stroke="${colour}" stroke-width="${w}" opacity="${opacity}"/>`;
    if (!amount) return '';
    if (theme === 'tarot') return lit('#fff', 2.6, 1.5, 2, amount) + lit('#120828', 4, -1.8, -2.4, 0.2);
    if (theme === 'friends') return `<g filter="url(#${id}b)">${lit('#fff', 5, 0.8, 1.6, 0.55)}${lit('#2c1238', 7, -1.4, -3, 0.2)}</g>`;
    if (theme === 'bakery') return `<g filter="url(#${id}b)">${lit('#fff', 3.6, 1.6, 2.2, 0.85)}${lit('#3a0c10', 5, -1.8, -2.6, 0.4)}</g>`;
    return `<path d="${d}" fill="url(#${id}r)"/>${lit('#fff', 5.4, 1.4, 2.4, 0.26)}`;
  };
  const k = {
    theme,
    // A solid part; `on` is drawn over it and cut to its edge.
    part(d, hue, { on = '', t = '', rim = true, ink: w = 2.1, light: amount = 0.38 } = {}) {
      if (rim) RIM.forEach(([c, wide], i) => { rims[i] += wrap(`<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${wide}" stroke-linejoin="round"/>`, t); });
      const clip = `${id}c${defs.length}`;
      defs.push(`<clipPath id="${clip}"><path d="${d}"/></clipPath>`);
      const lit = light(d, amount), inside = theme === 'tarot' ? lit + on : on + lit, cast = theme === 'bakery' && !rim ? `<path d="${d}" transform="translate(0 2)" fill="#2a0810" opacity=".35"/>` : '';
      tops.push(wrap(`${cast}<path d="${d}" fill="${shade(hue)}"/><g clip-path="url(#${clip})">${inside}</g>${edge(d, hue, w)}`, t));
    },
    pair(d, hue, { on = '', ...rest } = {}) { k.part(d, hue, { on, ...rest }); k.part(d, hue, { on, ...rest, t: `scale(-1 1) ${rest.t || ''}` }); },
    // A thick line, for antlers, legs and tentacles.
    tube(d, w, hue, { rim = true, light: lit = true } = {}) {
      const wide = { tarot: 2.4, friends: 2.8, gilded: 3.4, bakery: 0.8 }[theme];
      if (rim) { rims[0] += stroke(d, RIM[0][0], w + RIM[0][1] + 2); rims[1] += stroke(d, RIM[1][0], w + RIM[1][1] + 2); }
      const outline = theme === 'gilded' ? stroke(d, '#4a2206', w + wide + 1) + stroke(d, foil, w + wide) : stroke(d, theme === 'tarot' ? ink : deepen(mix(hue[1])), w + wide);
      const core = theme === 'gilded' ? w * 0.72 : w;
      tops.push(outline + stroke(d, mix(hue[1]), core) + (lit ? `<g transform="translate(-${w * 0.14} -${w * 0.16})">${stroke(d, theme === 'bakery' ? '#fff' : mix(hue[0]), core * (theme === 'bakery' ? 0.26 : 0.36), theme === 'bakery' ? 0.7 : 0.85)}</g>` : ''));
    },
    add(...svg) { tops.push(...svg); },
    // Parts drawn together, then moved or turned as one.
    group(t, draw) {
      const from = tops.length, were = rims.splice(0, 2, '', '');
      draw();
      tops.push(wrap(tops.splice(from).join(''), t));
      rims.splice(0, 2, ...rims.map((rim, i) => were[i] + wrap(rim, t)));
    },
    eyes(x, y, size, [glow, iris] = ['#ffe88a', '#f0a020'], { slit = 0, bar = false, both: two = true, ring = ink } = {}) { // slit: a cat's pupil. bar: a goat's
      const r = size * { tarot: 1, friends: 1.13, gilded: 1.05, bakery: 1.04 }[theme], cut = theme === 'gilded' && !slit ? r * 0.44 : slit * (theme === 'friends' ? 1.7 : 1);
      for (const s of two ? [-1, 1] : [1]) {
        const g = shade([iris, iris, glow], true);
        if (theme === 'bakery') tops.push(`<path d="${oval(s * x, y + 1.6, r + 1.7)}" fill="#2a0810" opacity=".35"/>`);
        tops.push(plain(oval(s * x, y, r + 1.5, r + 1.7), ring === ink ? ink : mix(ring)), `<path d="${oval(s * x, y, r, r * 1.05)}" fill="${g}"/>`, bar ? plain(`M${s * x - r * 0.72} ${y - r * 0.2}Q${s * x} ${y - r * 0.44} ${s * x + r * 0.72} ${y - r * 0.2}V${y + r * 0.34}Q${s * x} ${y + r * 0.5} ${s * x - r * 0.72} ${y + r * 0.34}Z`, '#0e0818') : plain(oval(s * x, y - 0.3, cut || r * 0.66, r * (cut ? 0.86 : 0.76)), '#0e0818'),
          plain(oval(s * x - r * (bar ? 0.3 : 0.34), y - r * (bar ? 0.62 : 0.42), r * (bar ? 0.2 : theme === 'friends' ? 0.37 : 0.32)), '#fff'), plain(oval(s * x + r * 0.32, y + r * 0.42, r * 0.15), '#fff', 0.85));
        if (theme === 'friends') { const cx = s * (x + r * 0.95), cy = y + r * 1.32; tops.push(`<ellipse cx="${cx}" cy="${cy}" rx="4.6" ry="3" fill="#ff6f92" opacity=".5" filter="url(#${id}b)"/>`); }
      }
    },
    // Closed, content eyes.
    asleep(x, y, r) { tops.push(stroke(both(`M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}`), ink, theme === 'friends' ? 2.8 : 2.2)); },
    nose(y, w = 5, colour = '#241630') {
      const hue = theme === 'bakery' && lightness(colour) < 0.2 ? '#e8608f' : colour;
      tops.push(fill(sym(`M0 ${y}C${w * 0.7} ${y - 1} ${w} ${y + 0.6} ${w} ${y + w * 0.35}C${w * 0.8} ${y + w * 0.75} ${w * 0.4} ${y + w} 0 ${y + w * 1.05}`), hue), plain(oval(-w * 0.35, y + w * 0.28, w * 0.28, w * 0.15), '#fff', 0.7));
    },
    mouth(y, w = 5) { tops.push(stroke(`M0 ${y - 2.6}L0 ${y}C-1 ${y + 3} -${w} ${y + 3} -${w} ${y + 0.4}M0 ${y}C1 ${y + 3} ${w} ${y + 3} ${w} ${y + 0.4}`, ink, theme === 'friends' ? 2 : 1.5)); },
    blush(x, y, colour = '#ff7d9c') { if (theme !== 'friends') tops.push(plain(oval(x, y, 4, 2.4) + oval(-x, y, 4, 2.4), colour, theme === 'bakery' ? 0.62 : 0.45)); },
    // The charm it wears: a star, a bell, a gem or a sugar star.
    star(x = 0, y = 21, r = 7) {
      if (theme === 'tarot') tops.push(plain(star(x, y, r + 2, r * 0.42), '#4a260a'), plain(star(x, y, r, r * 0.3), '#ffd866'), plain(star(x - r * 0.1, y - r * 0.1, r * 0.45), '#fff6cf'));
      if (theme === 'friends') tops.push(plain(oval(x, y, r * 0.86), '#5a3410'), `<path d="${oval(x, y, r * 0.66)}" fill="${shade(['#fff0a0', '#ffc83a', '#e8941c'], true)}"/>`, stroke(`M${x} ${y + r * 0.1}L${x} ${y + r * 0.44}`, '#5a3410', r * 0.2), plain(oval(x - r * 0.2, y - r * 0.26, r * 0.2, r * 0.14), '#fff', 0.9));
      if (theme === 'gilded') tops.push(plain(oval(x, y, r * 0.98), '#4a2206'), plain(oval(x, y, r * 0.86), foil), plain(oval(x, y, r * 0.64), '#4a2206'), `<path d="${oval(x, y, r * 0.54)}" fill="${shade(GEMS[which % GEMS.length], true)}"/>`, plain(oval(x - r * 0.18, y - r * 0.2, r * 0.17, r * 0.12), '#fff', 0.95));
      if (theme === 'bakery') { const d = five(x, y, r * 0.98); tops.push(`<path d="${d}" transform="translate(0 1.6)" fill="#2a0810" opacity=".4"/>`, `<path d="${d}" fill="#fff" stroke="#3d1526" stroke-width="1.5" stroke-linejoin="round"/>`, plain(five(x, y, r * 0.56), ['#ffd23e', '#ff94bc', '#8ed8f8'][which % 3])); }
    },
    moon(x, y, r, colour = '#ffe08a') {
      const d = moon(x, y, r);
      if (theme === 'gilded') tops.push(stroke(d, '#4a2206', 2.4), plain(d, foil));
      else if (theme === 'bakery') tops.push(`<path d="${d}" transform="translate(0 1.3)" fill="#2a0810" opacity=".4"/>`, plain(d, lightness(colour) < 0.7 ? '#ffd23e' : '#fff8e8'));
      else tops.push(plain(d, colour));
    },
    collar(y, w, hue = '#b42a40') {
      const d = `M${-w} ${y}Q0 ${y + 7} ${w} ${y}`, colour = mix(hue);
      tops.push(stroke(d, theme === 'gilded' ? '#4a2206' : deepen(colour, 0.14), 6), stroke(d, colour, 3.8), theme === 'bakery' || theme === 'gilded' ? `<g transform="translate(0 -.9)">${stroke(d, '#fff', 1, 0.6)}</g>` : '');
    },
    // Sugar strands scattered over a baked body.
    sprinkle(places) { if (theme === 'bakery') tops.push(places.map(([x, y, turn], i) => `<g transform="translate(${x} ${y}) rotate(${turn})">${stroke('M-1.5 0L1.5 0', SPRINKLES[i % SPRINKLES.length], 1.9)}</g>`).join('')); },
  };
  build(k);
  const body = `${rims.join('')}${tops.join('')}`;
  theme = 'tarot';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="232" height="232" viewBox="-58 -61 116 116"><defs>${how === 'gilded' ? `<linearGradient id="${id}f" x2=".5" y2="1"><stop stop-color="#fff4a8"/><stop offset=".35" stop-color="#ffcb3c"/><stop offset=".6" stop-color="#c87c14"/><stop offset=".8" stop-color="#ffdf6c"/><stop offset="1" stop-color="#a85c0c"/></linearGradient><radialGradient id="${id}r" cx=".3" cy=".1" r=".8"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#12002c" stop-opacity=".2"/></radialGradient>`
    : how === 'tarot' ? `<linearGradient id="${id}f" x2=".5" y2="1"><stop stop-color="#fff2bc"/><stop offset=".45" stop-color="#eeb84e"/><stop offset=".7" stop-color="#ffe08a"/><stop offset="1" stop-color="#b06c1c"/></linearGradient>` : `<filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${how === 'friends' ? 1.5 : 0.7}"/></filter>`}${defs.join('')}</defs>${body}</svg>`;
}
