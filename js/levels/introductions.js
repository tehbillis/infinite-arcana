// When each new thing first appears. Nothing is offered or asked for before
// the player has met it.
const INTRODUCED_AT = {
  moonDial: 3,
  bomb: 4,
  seals: 5,
  prism: 6,
  familiars: 8,
  athame: 9,
  tombstone: 11,
  thorns: 12,
  broom: 13,
  shell: 14,
  nightshade: 15,
  cauldron: 16,
};

export function opensAt(thing) {
  const n = INTRODUCED_AT[thing];
  if (!n) throw new Error(`Not in the introductions: ${thing}`);
  return n;
}
