// The outlines the generator builds on. '#' is a cell. All are the same left
// and right, so what is placed on them can be too.
export const SHAPES = [
  Array(8).fill('########'),
  Array(9).fill('########'),
  Array(8).fill('#######'),
  Array(9).fill('#######'),
  ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'], // moon
  ['..####..', '.######.', '########', '###..###', '###..###', '########', '########', '.######.', '..####..'], // ring
  ['########', '########', '.######.', '########', '########', '########', '.######.', '..####..'], // cauldron
  ['...##...', '..####..', '.######.', '########', '########', '########', '########', '.##..##.'], // hat
  ['.##..##.', '########', '########', '########', '########', '.######.', '..####..', '...##...'], // heart
  ['###.###', '#######', '#######', '.#####.', '.#####.', '#######', '#######', '###.###'], // butterfly
  ['..###..', '.#####.', '#######', '#######', '#######', '#######', '#######', '.#####.'], // tombstone
  ['########', '########', '########', '..####..', '..####..', '########', '########', '########'], // hourglass
  ['.######.', '########', '########', '##.##.##', '########', '########', '########', '.#.##.#.'], // ghost
  ['..###..', '..###..', '#######', '#######', '#######', '#######', '..###..', '..###..'], // cross
  ['#..##..#', '########', '########', '########', '########', '########', '########', '########'], // crown
  ['...#...', '..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], // diamond
];

// Boards whose pieces flow round the shape instead of only falling. An arrow is
// a cell, and says which way pieces leave it. Every lane comes in from outside
// the shape, so new pieces are seen arriving. They are drawn one way round here;
// the generator also uses each one mirrored.
export const FLOWING = [
  // No turns
  ['..>>>>..', '.>>>>>>.', '>>>>>>>>', '>>>>>>>>', '>>>>>>>>', '>>>>>>>>', '.>>>>>>.', '..>>>>..'], // tide
  ['...^^...', '..^^^^..', '.^^^^^^.', '^^^^^^^^', '^^^^^^^^', '^^^^^^^^', '^^^^^^^^', '.^^^^^^.'], // flame
  ['>>>>>>>>', '>>>>>>>>', '>>>>>>>>', '>>>>>>>>', '<<<<<<<<', '<<<<<<<<', '<<<<<<<<', '<<<<<<<<'], // crosswinds
  ['>>>><<<<', '>>>><<<<', '>>>><<<<', '>>>><<<<', '>>>><<<<', '>>>><<<<', '>>>><<<<'], // meeting tides
  ['vvv^^vvv', 'vvv^^vvv', 'vvv^^vvv', 'vvv^^vvv', 'vvv^^vvv', 'vvv^^vvv', 'vvv^^vvv', 'vvv^^vvv'], // chimney
  // One
  ['vvvv....', 'vvvv....', 'vvvv....', 'vvvv....', 'vvv>>>>>', 'vv>>>>>>', 'v>>>>>>>', '>>>>>>>>'], // bend
  ['....^^^^', '....^^^^', '....^^^^', '....^^^^', '>>>>^^^^', '>>>>>^^^', '>>>>>>^^', '>>>>>>>^'], // chimney corner
  ['.vvvvvv.', '.vvvvvv.', '.vvvvvv.', '.vvvvvv.', '.vvvvvv.', '<<vvvv>>', '<<<vv>>>', '<<<<>>>>'], // roots
  ['>>>vv<<<', '>>vvvv<<', '>vvvvvv<', '.vvvvvv.', '.vvvvvv.', '.vvvvvv.', '.vvvvvv.', '.vvvvvv.'], // moth
  ['<<<<>>>>', '<<<^^>>>', '<<^^^^>>', '.^^^^^^.', '.^^^^^^.', '.^^^^^^.', '.^^^^^^.', '.^^^^^^.'], // toadstool
  // Two
  ['vvv..^^^', 'vvv..^^^', 'vvv..^^^', 'vvv..^^^', 'vvv..^^^', 'vv>>>^^^', 'v>>>>>^^', '>>>>>>>^'], // horseshoe
  ['>>>>>>>v', '^>>>>>vv', '^^>>>vvv', '^^^..vvv', '^^^..vvv', '^^^..vvv', '^^^..vvv', '^^^..vvv'], // archway
  ['vvvv....', 'vvvv....', 'vvv>>>>v', 'vv>>>>vv', 'v>>>>vvv', '>>>>vvvv', '....vvvv', '....vvvv', '....vvvv'], // stair
  ['vv....vv', 'vv....vv', 'vv....vv', 'v>>vv<<v', '>>vvvv<<', '..vvvv..', '..vvvv..', '..vvvv..', '..vvvv..'], // goblet
  // Three and more
  ['>>>>>>>v', '>>>>>>vv', '>>>>>vvv', '..v<<<vv', '..vv<<<v', '..vvv<<<', '..vvv...', '..vvv...', '..vvv...'], // crook
  ['vvv.....', 'vv>>v...', 'v>>vv...', '>>vvv...', '..vv>>>v', '..v>>>vv', '..>>>vvv', '.....vvv', '.....vvv'], // steps
  ['>>>>>>>v', '>>>>>>vv', '......vv', 'v<<<<<<v', 'vv<<<<<<', 'vv......', 'v>>>>>>>', '>>>>>>>>'], // snake
  ['>>>>>>>v', '>>>>>>vv', '>>>>>vvv', 'v<<<<<vv', 'vv<<<<<v', 'vvv<<<<<', 'vv>>>>>>', 'v>>>>>>>', '>>>>>>>>'], // serpent
  ['>>>>>>>v', '>>>>>>vv', '......vv', '>>>>>.vv', '^>>>>.vv', '^^....vv', '^^....vv', '^^<<<<<v', '^<<<<<<<'], // whirlpool
];

// Boards with mirrors. What runs into a capital letter comes out of the same
// small one. Lanes with new pieces coming in start outside the shape, as above.
export const LOOKING_GLASS = [
  // One pair
  ['vvvvvvvx', ...Array(6).fill('vvvvvvvv'), 'Xvvvvvvv'], // from corner to corner
  // Two
  ['vvvvvvxy', ...Array(6).fill('vvvvvvvv'), 'XYvvvvvv'], // side to side
  ['vvvvvvvv', 'vvvvvvvv', 'vvvXYvvv', 'vvv..vvv', 'vvvyxvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv'], // keyhole
  ['vvvxy^YX', 'vvvvv^^^', 'vvvvv^^^', 'vvvvv^^^', 'vvv..^^^', 'vvv..^^^', 'vv>>>^^^', 'v>>>>>^^', '>>>>>>>^'], // maze
  // Three
  ['vvvv.xyz', ...Array(6).fill('vvvv.vvv'), 'XYZv.vvv'], // two rooms
  ['x>>>>>>v', 'y>>>>>vv', 'z>>>>vvv', '.....vvv', '>>>X.vvv', '>>>Y.vvv', '>>>Z.vvv', '>>>>.vvv'], // cloister
  // Four
  ['vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'XY.vv.ZW', 'zw.vv.xy', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv'], // changing places
  ['>>>>>>>X', 'x>>>>>>>', '>>>>>>>Y', 'y>>>>>>>', '>>>>>>>Z', 'z>>>>>>>', '>>>>>>>W', 'w>>>>>>>'], // lines of a book
  [...Array(7).fill('vvvv^^^^'), 'XYZWwzyx'], // fountain
];

const FLIPPED = { '<': '>', '>': '<' };
export const mirrored = shape => shape.map(row => [...row].reverse().map(mark => FLIPPED[mark] || mark).join(''));
