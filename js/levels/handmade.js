// The ten teaching levels. The generator takes over from level 11.
//
// tips: one for each of the first moves, as { text, move }. A tip with a move
// ([from, to] as [col, row]) shows it on the board. deal picks a board where that
// move does only what the tip says (tests/unit/shownMoves.test.js). limit and stars come from
// `npm run sim`.

const collect = (kind, count) => ({ type: 'collect', kind, count });
const seals = { type: 'seals' }, familiars = { type: 'familiars' };

export const HANDMADE = [
  { // Matching
    kinds: 4, limit: 10, stars: [1700, 1900], goals: [collect('potion', 12)],
    rows: ['######', '######', '######', '#pp###', '###p##', '######'],
    tips: [{ text: 'Swipe the potion up to line up three.', move: [[3, 4], [3, 3]] }, { text: 'Lovely. Keep going until the potions are gathered.' }],
  },
  { // Comets
    kinds: 4, limit: 12, stars: [2100, 2500], goals: [collect('crystal', 18)],
    rows: ['######', '######', '######', '#cc#c#', '###c##', '######'],
    tips: [{ text: 'Four in a line leaves a Comet.', move: [[3, 4], [3, 3]] }, { text: 'Swap the Comet with any neighbour, and it clears its whole line.' }],
  },
  { // The moon dial
    kinds: 5, limit: 14, stars: [1600, 1900], goals: [collect('moon', 12)], moonStart: 4,
    rows: ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    tips: [{ text: 'Each move turns the moon. Watch the dial above.' }, { text: 'Two more moves to the Full Moon.' }, { text: 'One more.' }, { text: 'Full Moon! Any match you make leaves a Comet.' }],
  },
  { // Moon Bombs
    kinds: 5, limit: 12, stars: [1800, 2200], goals: [collect('mushroom', 14)],
    rows: ['#######', '###u###', '#uu####', '###u###', '###u###', '#######', '#######'],
    tips: [{ text: 'An L or T of five makes a Moon Bomb.', move: [[3, 1], [3, 2]] }, { text: 'Swap the Moon Bomb with any neighbour to burst everything around it.' }],
  },
  { // Wax seals
    deal: 3, kinds: 5, limit: 12, stars: [1700, 2100], goals: [seals],
    rows: ['#######', '#######', '##111##', '##1p1##', '##p1p##', '#######', '#######'],
    tips: [{ text: 'Match on top of a wax seal to break it.', move: [[3, 3], [3, 4]] }, { text: 'Break every seal on the board.' }],
  },
  { // Prisms
    kinds: 5, limit: 15, stars: [1900, 2400], goals: [collect('candle', 18)],
    rows: ['#######', '#######', '#######', '#aa#aa#', '###a###', '#######', '#######'],
    tips: [{ text: 'Five in a line makes a Prism.', move: [[3, 4], [3, 3]] }, { text: 'Swap the Prism with any piece to clear every one of its kind.' }],
  },
  { // Pairings
    kinds: 5, limit: 12, stars: [1900, 2300], goals: [collect('crystal', 16), collect('potion', 16)],
    rows: ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    specials: [{ at: [2, 3], special: 'cometRow' }, { at: [3, 3], special: 'bomb' }],
    tips: [{ text: 'Swap two special pieces together for something bigger.', move: [[2, 3], [3, 3]] }, { text: 'Every pairing does something different. Try them all.' }],
  },
  { // Familiars
    kinds: 5, limit: 20, stars: [2400, 2900], goals: [familiars],
    rows: ['###F###', '#######', '#######', '#######', '#######', '#######'],
    tips: [{ text: 'A lost cat! Clear the pieces beneath to bring them down to the bottom.' }],
  },
  { // The Silver Athame
    kinds: 5, limit: 22, stars: [2200, 2800], goals: [familiars, collect('moon', 12)],
    rows: ['.##F##.', '#######', '#######', '#######', '#######', '.#####.'],
    tips: [{ text: 'A gift: the Silver Athame. Tap it, then any piece, to remove that piece. It never uses a move.' }],
  },
  { // The first Full Moon
    kinds: 5, limit: 14, stars: [1700, 2100], goals: [seals, collect('eye', 15)], palette: ['moon', 'crystal', 'potion', 'mushroom', 'eye'],
    rows: ['..####..', '.######.', '##1111##', '#111111#', '#111111#', '##1111##', '.######.', '..####..'],
    tips: [{ text: 'Your first Full Moon level. All you have learned, in one place.' }],
  },
];
