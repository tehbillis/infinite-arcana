// Seeded randomness. The whole generator is one integer, so it can live in the
// game state and any game can be replayed.

const GOLDEN = 0x6d2b79f5;

// Turns text into a seed (FNV-1a).
export function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

// Mulberry32. `state()` gives the integer to continue from later.
export function createRng(seed) {
  let a = seed | 0;
  const next = () => {
    a = (a + GOLDEN) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = n => Math.floor(next() * n);
  return {
    next,
    below,
    pick: list => list[below(list.length)],
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = below(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    state: () => a,
  };
}
