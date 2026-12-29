// Colours as each theme mixes them. A familiar is painted in natural colours;
// a theme turns those into its own materials.
const hex = n => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, '0');

function toHsl(text) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(text.length === 4 ? text[(i + 1) / 2].repeat(2) : text.slice(i, i + 2), 16) / 255);
  const top = Math.max(r, g, b), low = Math.min(r, g, b), l = (top + low) / 2, d = top - low;
  if (!d) return [0, 0, l];
  const h = top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
function toHex([h, s, l]) {
  const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}
const between = (stops, t) => {
  const i = Math.max(1, stops.findIndex(([at]) => at >= t)), [a, one] = stops[i - 1], [b, two] = stops[i], part = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return toHex(one.map((v, n) => v + (two[n] - v) * part));
};

// What fur and feather are made of in a bakery: chocolate, caramel, cream.
const BAKED = [[0, [12, 0.42, 0.11]], [0.2, [13, 0.4, 0.2]], [0.36, [16, 0.42, 0.33]], [0.52, [24, 0.52, 0.47]], [0.68, [32, 0.68, 0.64]], [0.82, [36, 0.78, 0.8]], [0.94, [36, 0.7, 0.94]], [1, [36, 0.5, 0.985]]];
const lively = (s, l) => s * (1 - Math.abs(2 * l - 1)); // how colourful it looks, whatever its lightness

export const MIXES = {
  tarot: colour => colour,
  // Softer, and never quite black.
  friends(colour) {
    const [h, s, l] = toHsl(colour);
    return toHex([h, Math.min(1, s * 0.96), 0.13 + l * 0.86]);
  },
  // Enamel: deep and bright, and greys turn to sapphire and amethyst.
  gilded(colour) {
    const [h, s, l] = toHsl(colour), grey = lively(s, l) < 0.3 && l < 0.88 && !(h > 5 && h < 60);
    return grey ? toHex([l < 0.45 ? 256 : 224, Math.max(s, 0.5), l * 0.94]) : toHex([h, Math.min(1, s * 1.35 + 0.05), l < 0.85 ? l * 0.97 : l]);
  },
  // Icing: natural colours are baked, bright ones are sugar.
  bakery(colour) {
    const [h, s, l] = toHsl(colour), look = lively(s, l), brown = h > 8 && h < 48;
    if (look < 0.3 || (brown && look < 0.62)) return between(BAKED, l);
    return toHex([h, Math.min(1, s * 1.05), 0.1 + l * 0.86]);
  },
};
export const lightness = colour => toHsl(colour)[2];
// The same colour, far darker: the line round something soft.
export const deepen = (colour, l = 0.17) => { const [h, s] = toHsl(colour); return toHex([h, Math.min(0.55, s), l]); };
