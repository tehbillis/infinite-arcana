// What each theme's things are made of, so that a charm drawn with it belongs
// with that theme's pieces. A drawing asks for parts (a shape and a colour);
// the kit works out rims, outlines and texture.
//   tarot   gold foil rim, ink line, engraved hatching
//   friends soft and chubby, outlined in its own colour, with a face
//   gilded  gold wire round ray-cut enamel
//   bakery  iced biscuit
import { circ, pol, r2, s4, s5 } from '../art/draw.js';

// [light, middle, dark, outline]
const HUES = {
  tarot: { gold: ['#ffeaa0', '#f2bd48', '#b8761e'], ruby: ['#f4596a', '#c9253f', '#7c1230'], violet: ['#a87df0', '#6a3ac4', '#371c80'], blue: ['#8fd2ff', '#2f86e6', '#143e9c'], teal: ['#5fd9a0', '#189a68', '#0a5040'], night: ['#46479e', '#262a70', '#141742'], ivory: ['#fffbe8', '#f7e6bd', '#d8b67c'], pink: ['#ffb0c4', '#e8668e', '#9c2c58'], wood: ['#b87a48', '#80492a', '#48230f'], dim: ['#4a4684', '#332e64', '#201b46'] },
  friends: { gold: ['#ffe970', '#ffc72e', '#f09a10', '#96540a'], ruby: ['#ff6d80', '#f0304e', '#c0163e', '#6e0a2a'], violet: ['#b992ff', '#8a4ff0', '#6430c8', '#381878'], blue: ['#a5e4ff', '#46a8f8', '#1f74dc', '#123f8c'], teal: ['#98f5c4', '#34d088', '#14a064', '#0a5640'], night: ['#77709c', '#4d4672', '#352f56', '#1c1736'], ivory: ['#fffdf4', '#ffeed2', '#eccb9c', '#94582c'], pink: ['#ffd0e0', '#ff86b0', '#e8538a', '#8c2450'], wood: ['#d89a62', '#b06c38', '#844620', '#4a220c'], dim: ['#a39cc4', '#7a729e', '#5b5480', '#37305a'] },
  gilded: { gold: ['#fff6b8', '#ffd84c', '#f0a21c'], ruby: ['#ff7484', '#e01c3c', '#980c30'], violet: ['#bd90ff', '#7a34dc', '#451090'], blue: ['#98dcff', '#2c90f4', '#0c4cbc'], teal: ['#78f0b0', '#14b868', '#067044'], night: ['#6358a4', '#3a2c74', '#1d1344'], ivory: ['#ffffff', '#f6efe4', '#d4c4b4'], pink: ['#ffd2e2', '#ff86b0', '#cc3e78'], wood: ['#a87448', '#744424', '#462410'], dim: ['#5a4a72', '#372a50', '#201634'] },
  bakery: { gold: ['#ffec80', '#ffcf36', '#eea414', '#b06a10'], ruby: ['#ff6a72', '#ec2c3c', '#bc1430', '#80102a'], violet: ['#bc92ff', '#8c4cf0', '#6228c0', '#401888'], blue: ['#a4e0ff', '#48a8fc', '#1c74e0', '#1450a0'], teal: ['#a8f5a8', '#46cc6c', '#1c9c4c', '#106c38'], night: ['#8a5240', '#5c3024', '#3e1c14', '#2a100a'], ivory: ['#ffffff', '#fff6ea', '#ecd8c4', '#c49a74'], pink: ['#ffd4e4', '#ff94bc', '#ec5c94', '#a83468'], wood: ['#f8cc84', '#e6a24c', '#c07428', '#8c4c18'], dim: ['#f6dcae', '#e6bf86', '#cc9c60', '#a87840'] },
};
const THEMES = Object.keys(HUES);
const INK = { tarot: '#1b1030', friends: null, gilded: '#4a2206', bakery: null };
const paint = (theme, hue) => `url(#ch-${theme}-${hue})`;
const line = (d, colour, width, opacity = 1) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${r2(width)}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;

// Shared by every drawing on the page, put there once.
export const charmPaints = `<svg width="0" height="0" aria-hidden="true"><defs>${THEMES.flatMap(theme => Object.entries(HUES[theme]).map(([hue, [a, b, c]]) => `<linearGradient id="ch-${theme}-${hue}" x2="${theme === 'tarot' ? 0.35 : 0}" y2="1"><stop stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`)).join('')}
<linearGradient id="ch-foil" x2=".6" y2="1"><stop stop-color="#fff2bc"/><stop offset=".45" stop-color="#eeb84e"/><stop offset=".7" stop-color="#ffe08a"/><stop offset="1" stop-color="#b06c1c"/></linearGradient>
<linearGradient id="ch-bezel" x2=".5" y2="1"><stop stop-color="#fff4a8"/><stop offset=".35" stop-color="#ffcb3c"/><stop offset=".6" stop-color="#c87c14"/><stop offset=".8" stop-color="#ffdf6c"/><stop offset="1" stop-color="#a85c0c"/></linearGradient>
<linearGradient id="ch-crust" x2=".3" y2="1"><stop stop-color="#ffd890"/><stop offset=".5" stop-color="#eba64c"/><stop offset="1" stop-color="#c0702a"/></linearGradient>
<pattern id="ch-hatch" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 1.2H3.4" stroke="#1b1030" stroke-width=".95"/></pattern>
<linearGradient id="ch-sideFade"><stop offset=".5" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="ch-side" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#ch-sideFade)"/></mask>
<pattern id="ch-rays" width="1" height="1" patternContentUnits="objectBoundingBox"><path d="M${Array.from({ length: 20 }, (_, i) => [[0.5, 0.75], ...[-3.6, 3.6].map(off => { const a = (i * 18 + off) * Math.PI / 180; return [0.5 + 1.6 * Math.sin(a), 0.75 - 1.6 * Math.cos(a)]; })].map(p => p.map(v => v.toFixed(3)).join(' ')).join('L')).join('ZM')}Z" fill="#fff" opacity=".2"/></pattern>
<radialGradient id="ch-soft"><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".42"/></radialGradient>
<radialGradient id="ch-halo"><stop stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc861" stop-opacity=".45"/><stop offset="1" stop-color="#ffb050" stop-opacity="0"/></radialGradient>
<radialGradient id="ch-hollow"><stop stop-color="#fff6c0"/><stop offset=".55" stop-color="#ffb93e"/><stop offset="1" stop-color="#8a2a4c"/></radialGradient></defs></svg>`;

// ---- Shapes ----
export const box = (x, y, w, h, r = 0) => (r ? `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`);
export const oval = (x, y, rx, ry) => `M${r2(x - rx)} ${y}A${rx} ${ry} 0 1 0 ${r2(x + rx)} ${y}A${rx} ${ry} 0 1 0 ${r2(x - rx)} ${y}Z`;
export const crescent = (x, y, r, side = 1) => `M${r2(x + side * r * 0.42)} ${r2(y - r * 0.9)}A${r} ${r} 0 1 ${side > 0 ? 0 : 1} ${r2(x + side * r * 0.42)} ${r2(y + r * 0.9)}A${r2(r * 0.98)} ${r2(r * 0.98)} 0 0 ${side > 0 ? 1 : 0} ${r2(x + side * r * 0.42)} ${r2(y - r * 0.9)}Z`;
// A petal or leaf from (x, y), pointing `turn` degrees clockwise from up.
export const petal = (x, y, long, wide, turn = 0) => { const p = (up, across) => { const [px, py] = pol(x, y, up, turn), [qx, qy] = pol(0, 0, across, turn + 90); return `${r2(px + qx)} ${r2(py + qy)}`; }; return `M${p(0, 0)}C${p(long * 0.25, -wide * 0.75)} ${p(long * 0.75, -wide * 0.6)} ${p(long, 0)}C${p(long * 0.75, wide * 0.6)} ${p(long * 0.25, wide * 0.75)} ${p(0, 0)}Z`; };
export const poly = points => `M${points.map(p => p.map(r2).join(' ')).join('L')}Z`;
export { circ, pol, s5 };

// ---- A drawing ----
export function draw(theme, build) {
  const hues = HUES[theme], back = [], rims = [[], []], tops = [], outline = hue => hues[hue][3] || INK[theme];
  let turn = art => art;
  // The edge that runs round the whole thing, behind every part of it.
  const rim = (d, w, open = false) => {
    const stroke = (layer, colour, width) => rims[layer].push(turn(open ? line(d, colour, width) : `<path d="${d}" fill="${colour}" stroke="${colour}" stroke-width="${r2(width)}" stroke-linejoin="round"/>`));
    if (theme === 'tarot') { stroke(0, '#3a1c08', 9.4 * w); stroke(1, 'url(#ch-foil)', 7 * w); }
    if (theme === 'gilded') stroke(0, '#3a1a05', 8.4 * w);
    if (theme === 'bakery') { stroke(0, '#7c3f14', 11.6 * w); stroke(1, 'url(#ch-crust)', 8.8 * w); }
  };
  const g = {
    theme,
    // A solid part. w thins its lines, for small things; rim: false for one lying on another.
    part(d, hue = 'gold', { w = 1, rim: edged = true, plain = false } = {}) {
      if (edged) rim(d, w);
      const fill = `<path d="${d}" fill="${hue === 'hollow' ? 'url(#ch-hollow)' : paint(theme, hue)}"/>`, over = id => (plain || hue === 'hollow' ? '' : `<path d="${d}" fill="url(#ch-${id})"/>`), key = hue === 'hollow' ? 'wood' : hue;
      tops.push({
        tarot: () => fill + (plain || hue === 'hollow' ? '' : `<path d="${d}" fill="url(#ch-hatch)" mask="url(#ch-side)" opacity=".42"/>`) + line(d, INK.tarot, 2.4 * w),
        friends: () => line(d, outline(key), 5 * w) + fill + over('soft'),
        gilded: () => fill + over('rays') + line(d, INK.gilded, 5.4 * w) + line(d, 'url(#ch-bezel)', 3.6 * w) + line(d, '#fffbd0', 0.7 * w, 0.75),
        // Not iced yet: bare biscuit, with its own baked edge and nothing on it.
        bakery: () => (hue === 'dim' && edged ? line(d, '#7c3f14', 11.6 * w) + `<path d="${d}" fill="url(#ch-crust)" stroke="url(#ch-crust)" stroke-width="${r2(8.8 * w)}" stroke-linejoin="round"/>` : fill + over('soft') + line(d, outline(key), 1.7 * w)),
      }[theme]());
      return g;
    },
    // A stick, arm or chain of metal, wood or biscuit.
    rod(d, width = 4, hue = 'gold') {
      rim(d, (width + 7) / 9, true);
      tops.push(line(d, outline(hue) || INK[theme], width + 3.4) + line(d, hues[hue][1], width) + line(d, hues[hue][0], width * 0.3, 0.9));
      return g;
    },
    line(d, colour = '#fff', width = 1.6, opacity = 1) { tops.push(line(d, colour, width, opacity)); return g; },
    flat(d, colour, opacity = 1) { tops.push(`<path d="${d}" fill="${colour}" opacity="${opacity}"/>`); return g; },
    shine(x, y, rx, ry, turn = -35, opacity = 0.75) { tops.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="#fff" opacity="${opacity}"/>`); return g; },
    ball(x, y, r, hue = 'gold', options = {}) { return g.part(circ(x, y, r), hue, { w: Math.min(1, 0.35 + r / 22), ...options }).shine(r2(x - r * 0.34), r2(y - r * 0.4), r2(r * 0.28), r2(r * 0.16), -35, hue === 'dim' ? 0.2 : 0.8); },
    star(x, y, r, on = true, options = {}) { return g.part(s5(x, y, r, r * 0.54), typeof on === 'string' ? on : on ? 'gold' : 'dim', { w: Math.min(1, 0.3 + r / 20), ...options }).shine(r2(x - r * 0.3), r2(y - r * 0.28), r2(r * 0.17), r2(r * 0.09), -40, on ? 0.9 : 0.15); },
    // Little beads: foil dots, pearls, or balls of icing.
    beads(points, r = 2, on = true) {
      const [fill, edge] = { tarot: ['#ffe8a4', '#1b1030'], friends: ['#fff8dc', '#96540a'], gilded: ['#fffaf2', '#a08468'], bakery: ['#ffffff', '#d8b898'] }[theme];
      tops.push(points.map(([x, y]) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r}" fill="${on ? fill : hues.dim[2]}" stroke="${on ? edge : hues.dim[2]}" stroke-width=".9"/>${on ? `<circle cx="${r2(x - r * 0.3)}" cy="${r2(y - r * 0.35)}" r="${r2(r * 0.3)}" fill="#fff"/>` : ''}`).join(''));
      return g;
    },
    twinkle(...spots) { tops.push(`<path class="glint" fill="#fff6d0" d="${spots.map(([x, y, r]) => s4(x, y, r, r * 0.26)).join('')}"/>`); return g; },
    marks(spots, colour = '#ffe08a', opacity = 1) { return g.flat(spots.map(([x, y, r]) => s4(x, y, r, r * 0.28)).join(''), colour, opacity); },
    glow(x, y, r) { back.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ch-halo)"/>`); return g; },
    shadow(x, rx, y = 95) { back.unshift(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="3.4" fill="#0a0018" opacity=".4"/>`); return g; },
    burst(x, y, r) {
      g.glow(x, y, r);
      back.push(`<path d="M${Array.from({ length: 7 }, (_, i) => { const a = -72 + i * 24; return [pol(x, y, 8, a - 3), pol(x, y, r * 1.12, a - 4), pol(x, y, r * 1.12, a + 4), pol(x, y, 8, a + 3)].map(p => p.join(' ')).join('L'); }).join('ZM')}Z" fill="#fff3b0" opacity=".5"/>`);
      return g;
    },
    loot(x, y, k = 1) { return g.ball(x - 22 * k, y + 1, 6.6 * k, 'pink').ball(x + 23 * k, y, 6.8 * k, 'blue').star(x - 9 * k, y - 5 * k, 9.4 * k).star(x + 10 * k, y - 8 * k, 11 * k); },
    // Its nth part, which lights with the nth win.
    step(i, make) { tops.push(`<g class="step s${i}">`); make(); tops.push('</g>'); return g; },
    turned(angle, x, y, make) {
      const before = turn;
      turn = art => before(`<g transform="rotate(${angle} ${x} ${y})">${art}</g>`);
      tops.push(`<g transform="rotate(${angle} ${x} ${y})">`);
      make();
      tops.push('</g>');
      turn = before;
      return g;
    },
    // The faces of the storybook friends. mood: sleep, happy, joy, shy or proud.
    face(x, y, k = 1, mood = 'happy', dark = '#2c1440', mouth = true) {
      const [l, r] = [x - 10 * k, x + 10 * k], eye = ex => `<ellipse cx="${r2(ex)}" cy="${y}" rx="${r2(5.2 * k)}" ry="${r2(6.2 * k)}" fill="${dark}"/><ellipse cx="${r2(ex)}" cy="${r2(y + 3 * k)}" rx="${r2(3.4 * k)}" ry="${r2(2.4 * k)}" fill="#8f5bd8" opacity=".75"/><circle cx="${r2(ex - 1.6 * k)}" cy="${r2(y - 2.4 * k)}" r="${r2(2.1 * k)}" fill="#fff"/><circle cx="${r2(ex + 1.9 * k)}" cy="${r2(y + 1.8 * k)}" r="${r2(1 * k)}" fill="#fff"/>`;
      const shut = (ex, up) => line(`M${r2(ex - 5 * k)} ${y}q${r2(5 * k)} ${r2((up ? -6 : 6) * k)} ${r2(10 * k)} 0`, dark, 2.2 * k);
      tops.push([l, r].map(ex => (mood === 'sleep' ? shut(ex, false) : mood === 'joy' ? shut(ex, true) : eye(ex))).join('')
        + [x - 17.5 * k, x + 17.5 * k].map(ex => `<ellipse cx="${r2(ex)}" cy="${r2(y + 6.5 * k)}" rx="${r2(4.4 * k)}" ry="${r2(2.8 * k)}" fill="#ff5c86" opacity=".5"/>`).join('')
        + (!mouth ? '' : mood === 'happy' || mood === 'joy' ? `<path d="M${r2(x - 5 * k)} ${r2(y + 5.5 * k)}H${r2(x + 5 * k)}Q${r2(x + 4 * k)} ${r2(y + 13 * k)} ${x} ${r2(y + 13 * k)}T${r2(x - 5 * k)} ${r2(y + 5.5 * k)}Z" fill="#8c1230" stroke="${dark}" stroke-width="${r2(1.5 * k)}" stroke-linejoin="round"/><path d="M${r2(x - 2.8 * k)} ${r2(y + 11 * k)}q${r2(2.8 * k)} ${r2(-3 * k)} ${r2(5.6 * k)} 0q${r2(-2.8 * k)} ${r2(2.6 * k)} ${r2(-5.6 * k)} 0Z" fill="#ff7c98"/>`
        : line(`M${r2(x - 3.6 * k)} ${r2(y + 7 * k)}q${r2(3.6 * k)} ${r2(3.6 * k)} ${r2(7.2 * k)} 0`, dark, 2 * k)));
      return g;
    },
  };
  build(g);
  return `<svg class="charm" viewBox="0 0 120 100" aria-hidden="true">${back.join('')}${rims.flat().join('')}${tops.join('')}</svg>`;
}
