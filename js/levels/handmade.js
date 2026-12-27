// The ten teaching levels, then six that show each blocker and powerup. The
// generator will take over from level 11 in Milestone 3.
//
// tips: one for each of the first moves, as { text, move }. A tip with a move
// ([from, to] as [col, row]) shows it on the board. limit and stars come from
// `npm run sim`.

const collect = (kind, count) => ({ type: 'collect', kind, count });
const seals = { type: 'seals' }, familiars = { type: 'familiars' };

export const HANDMADE = [
  { // Matching
    kinds: 4, limit: 10, stars: [1000, 1800], goals: [collect('potion', 12)],
    rows: ['######', '######', '######', '#pp###', '###p##', '######'],
    tips: [{ text: 'Swipe the potion up to line up three.', move: [[3, 4], [3, 3]] }, { text: 'Lovely. Keep going until the potions are gathered.' }],
  },
  { // Comets
    kinds: 4, limit: 12, stars: [1900, 2800], goals: [collect('crystal', 18)],
    rows: ['######', '######', '######', '#cc#c#', '###c##', '######'],
    tips: [{ text: 'Four in a line leaves a Comet.', move: [[3, 4], [3, 3]] }, { text: 'Swap the Comet with any neighbour, and it clears its whole line.' }],
  },
  { // The moon dial
    kinds: 5, limit: 14, stars: [1500, 2200], goals: [collect('moon', 12)], moonStart: 4,
    rows: ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    tips: [{ text: 'Each move turns the moon. Watch the dial above.' }, { text: 'Two more moves to the Full Moon.' }, { text: 'One more.' }, { text: 'Full Moon! Any match you make leaves a Comet.' }],
  },
  { // Moon Bombs
    kinds: 5, limit: 12, stars: [1400, 2000], goals: [collect('mushroom', 14)],
    rows: ['#######', '###u###', '#uu####', '###u###', '###u###', '#######', '#######'],
    tips: [{ text: 'An L or T of five makes a Moon Bomb.', move: [[3, 1], [3, 2]] }, { text: 'Swap the Moon Bomb with any neighbour to burst everything around it.' }],
  },
  { // Wax seals
    kinds: 5, limit: 12, stars: [1100, 1800], goals: [seals],
    rows: ['#######', '#######', '##111##', '##1p1##', '##p1p##', '#######', '#######'],
    tips: [{ text: 'Match on top of a wax seal to break it.', move: [[3, 3], [3, 4]] }, { text: 'Break every seal on the board.' }],
  },
  { // Prisms
    kinds: 5, limit: 15, stars: [2000, 2800], goals: [collect('candle', 18)],
    rows: ['#######', '#######', '#######', '#aa#aa#', '###a###', '#######', '#######'],
    tips: [{ text: 'Five in a line makes a Prism.', move: [[3, 4], [3, 3]] }, { text: 'Swap the Prism with any piece to clear every one of its kind.' }],
  },
  { // Pairings
    kinds: 5, limit: 12, stars: [1900, 2600], goals: [collect('crystal', 16), collect('potion', 16)],
    rows: ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    specials: [{ at: [2, 3], special: 'cometRow' }, { at: [3, 3], special: 'bomb' }],
    tips: [{ text: 'Swap two special pieces together for something bigger.', move: [[2, 3], [3, 3]] }, { text: 'Every pairing does something different. Try them all.' }],
  },
  { // Familiars
    kinds: 5, limit: 20, stars: [1500, 2000], goals: [familiars],
    rows: ['###F###', '#######', '#######', '#######', '#######', '#######'],
    tips: [{ text: 'A lost cat! Clear the pieces beneath to bring them down to the bottom.' }],
  },
  { // The Silver Athame
    kinds: 5, limit: 20, stars: [1400, 2000], goals: [familiars, collect('moon', 12)],
    rows: ['.##F##.', '#######', '#######', '#######', '#######', '.#####.'],
    tips: [{ text: 'A gift: the Silver Athame. Tap it, then any piece, to remove that piece. It never uses a move.' }],
  },
  { // The first Full Moon
    kinds: 5, limit: 14, stars: [2000, 2800], goals: [seals, collect('eye', 15)], palette: ['moon', 'crystal', 'potion', 'mushroom', 'eye'],
    rows: ['..####..', '.######.', '##1111##', '#111111#', '#111111#', '##1111##', '.######.', '..####..'],
    tips: [{ text: 'Your first Full Moon level. All you have learned, in one place.' }],
  },
  { // Tombstones
    kinds: 5, limit: 15, stars: [2300, 3100], goals: [collect('potion', 20)],
    rows: ['#######', '#######', '#######', '##T#T##', '#######', '#T###T#', '#######', '#######'],
    tips: [{ text: 'Match beside a tombstone and it crumbles.' }],
  },
  { // Thorns
    kinds: 5, limit: 13, stars: [1800, 2800], goals: [seals],
    rows: ['.#####.', '#######', '#11111#', '#B111B#', '#B111B#', '#11111#', '#######', '.#####.'],
    tips: [{ text: 'Thorns hold a piece still. Match it where it is to free the cell.' }],
  },
  { // Witch's Broom
    kinds: 5, limit: 19, stars: [2300, 3300], goals: [familiars, collect('crystal', 18)],
    rows: ['##F##F##', '########', '########', '##T##T##', '########', '########', '########'],
    tips: [{ text: 'A new gift: the Witch’s Broom. Tap it, then a row, to sweep that row clean.' }],
  },
  { // Crystal shells
    kinds: 5, limit: 13, stars: [1900, 2800], goals: [collect('mushroom', 20), seals],
    rows: ['########', '########', '##C##C##', '###11###', '###11###', '##C##C##', '########', '########'],
    tips: [{ text: 'A crystal shell takes two matches beside it to crack. Then the piece inside is yours.' }],
  },
  { // Nightshade
    kinds: 5, limit: 13, stars: [2800, 3700], goals: [collect('moon', 32)],
    rows: ['########', '########', '########', '########', '########', '########', '###NN###', '########'],
    tips: [{ text: 'Nightshade creeps after every move, unless you match beside it and cut it back.' }],
  },
  { // Stir the Cauldron, and a bit of everything
    kinds: 5, limit: 26, stars: [2900, 4100], goals: [seals, familiars],
    rows: ['..#FF#..', '.######.', '########', '##2TT2##', '##1111##', '########', '#B####B#', '########'],
    tips: [{ text: 'One last gift: the Cauldron. Give it a stir to shuffle every piece on the board.' }],
  },
];
