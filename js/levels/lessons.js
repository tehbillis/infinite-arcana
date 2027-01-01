// Lessons: each new thing is met on a small board of its own, just before the
// first level that has it. Those for level 1 make up the tutorial. Nothing on
// them is counted, paid for or lost.
//
// picture: a row of pieces, with '>' for "becomes". text: what the card says.
// rows, flow, pieces: the board (layout.js). steps: what to do, one at a time:
//   { text, move }       only this swap, [from, to] as [col, row]
//   { text, use: true }  swap a special piece with anything, or tap it twice
//   { text, tap }        tap this special piece twice, at [col, row]
//   { text, power, at }  use a powerup, on that cell if one is given, or with
//                        `move` on that pair
//   { text }             any move; the last step lasts until the lesson is over
// deal: which of the board's many deals to use: one where the move shown does
// only what it says (tests/unit/shownMoves.test.js).
// tide: whether it turns at a Full Moon.
// late: it came to the game after some had passed its level, who still get it.
// A lesson is over when its goals are met, when its blockers are gone (clear:
// true), or otherwise when every step is done.
import { hash } from '../core/rng.js';
import { isFree } from '../core/blockers.js';
import { createGame } from '../core/play.js';
import { legalMoves, suggestMove } from '../core/moves.js';
import { opensAt } from './introductions.js';
import { kindsUpTo, parseLayout, tidal } from './layout.js';

const collect = (kind, count) => ({ type: 'collect', kind, count });
const PLAIN = Array(6).fill('######');
const at = (kind, ...cells) => cells.map(cell => ({ at: cell, kind }));
const five = kind => Array(5).fill(kind), three = kind => Array(3).fill(kind);

export const LESSONS = [
  // ---- The tutorial ----
  {
    id: 'match', from: 1, title: 'Match three', cheer: 'You’ve got it!', picture: [...three('potion'), '>', 'stardust'],
    text: 'Swipe a piece to swap it with its neighbour. Line up three of a kind and they’re yours.',
    limit: 10, goals: [collect('potion', 6)], rows: PLAIN, pieces: at('potion', [1, 3], [2, 3], [3, 4]),
    steps: [{ text: 'Swipe the glowing potion up to line up three.', move: [[3, 4], [3, 3]] }, { text: 'The goal at the top counts down as you gather. Match three more potions.' }],
  },
  {
    id: 'comet', deal: 24, from: 1, title: 'Comets', cheer: 'What a streak!', picture: [...three('crystal'), 'crystal', '>', { special: 'cometRow' }],
    text: 'Line up four and they leave a Comet, which clears a whole row or column.',
    limit: 6, rows: PLAIN, pieces: at('crystal', [1, 3], [2, 3], [4, 3], [3, 4]),
    steps: [{ text: 'Swipe the crystal up to make a line of four.', move: [[3, 4], [3, 3]] }, { text: 'There’s your Comet. It waits until you want it. Swap it with any neighbour to set it off.', use: true }],
  },
  {
    id: 'bomb', deal: 3, from: 1, title: 'Moon Bombs', cheer: 'Boom!', picture: [...five('mushroom'), '>', { special: 'bomb' }],
    text: 'Five in an L or a T make a Moon Bomb. It bursts everything around it.',
    limit: 6, rows: PLAIN, pieces: at('mushroom', [2, 1], [0, 2], [1, 2], [2, 3], [2, 4]),
    steps: [{ text: 'Swipe the mushroom down to join the corner.', move: [[2, 1], [2, 2]] }, { text: 'Now swap the Moon Bomb with any neighbour.', use: true }],
  },
  {
    id: 'prism', deal: 12, from: 1, title: 'Prisms', cheer: 'Dazzling!', picture: [...five('candle'), '>', { special: 'prism' }],
    text: 'Five in a line make a Prism, the rarest of all. Swap it with a piece to clear every one of that kind.',
    limit: 6, kinds: 5, rows: PLAIN, pieces: at('candle', [0, 3], [1, 3], [3, 3], [4, 3], [2, 4]),
    steps: [{ text: 'Swipe the candle up to line up all five.', move: [[2, 4], [2, 3]] }, { text: 'Swap the Prism with any piece, and watch that kind vanish.', use: true }],
  },
  {
    id: 'spare', deal: 21, from: 1, title: 'Moves to spare', cheer: 'Ready for the stars!', picture: ['moves', '>', { special: 'cometCol' }, { special: 'bomb' }, '>', 'star', 'star', 'star'],
    text: 'Meet every goal before your moves run out. Each move you have left goes off with a bang and adds to your score, and a better score earns more stars.',
    limit: 8, goals: [collect('moon', 3)], rows: PLAIN, pieces: at('moon', [2, 2], [3, 2], [4, 3]),
    steps: [{ text: 'One match meets this goal, with seven moves to spare. Watch what they do!', move: [[4, 3], [4, 2]] }],
  },

  // ---- New things, as they come ----
  {
    id: 'moonDial', deal: 2, title: 'The Full Moon', cheer: 'Moonstruck!', picture: ['moonDial', ...three('crystal'), '>', { special: 'cometRow' }],
    text: 'Every move turns the moon dial. Under a Full Moon, even a match of three leaves a Comet.',
    limit: 8, moonStart: 6, rows: PLAIN,
    steps: [{ text: 'The moon is nearly full. Make any match to turn it.' }, { text: 'Full Moon! Match any three and see what they leave.' }, { text: 'A Comet, from only three. Set it off!', use: true }],
  },
  {
    id: 'doubleTap', late: true, title: 'Two quick taps', cheer: 'Quick fingers!', picture: [{ special: 'bomb' }, { special: 'cometRow' }, { special: 'prism' }],
    text: 'No need to swap a special piece to set it off. Tap it twice and it goes off right where it is. A Prism takes whatever there is most of.',
    limit: 6, rows: PLAIN, pieces: [{ at: [2, 2], special: 'bomb' }, { at: [4, 4], special: 'prism' }],
    steps: [{ text: 'Tap the Moon Bomb twice, quickly.', tap: [2, 2] }, { text: 'Now the Prism. Two quick taps!', tap: [4, 4] }],
  },
  {
    id: 'seals', deal: 3, title: 'Wax seals', cheer: 'Unsealed!', picture: ['gold', '>', 'seal', '>', 'stardust'],
    text: 'Match on top of a wax seal to break it. A seal with a gold rim takes two matches.',
    limit: 14, goals: [{ type: 'seals' }], rows: ['######', '######', '######', '######', '#121##', '######'], pieces: at('potion', [1, 4], [2, 3], [3, 4]),
    steps: [{ text: 'Match the potions on top of the seals.', move: [[2, 3], [2, 4]] }, { text: 'The gold one is a plain seal now. Match on it once more.' }],
  },
  {
    id: 'pairings', deal: 82, title: 'Better together', cheer: 'Magnificent!', picture: [{ special: 'cometRow' }, '+', { special: 'bomb' }],
    text: 'Swap two special pieces with each other for something far bigger. Every pairing does something different: see them all in Settings, under How to play.',
    limit: 6, rows: Array(7).fill('#######'), pieces: [{ at: [2, 3], special: 'cometRow' }, { at: [3, 3], special: 'bomb' }, { at: [0, 0], special: 'prism' }, { at: [1, 0], special: 'cometCol' }],
    steps: [{ text: 'Swap the Comet and the Moon Bomb.', move: [[2, 3], [3, 3]] }, { text: 'Now the Prism and the Comet. This is a big one!', move: [[0, 3], [1, 3]] }],
  },
  {
    id: 'familiars', title: 'Lost familiars', cheer: 'Home at last!', picture: [{ familiar: 'cat' }, { familiar: 'owl' }],
    text: 'A cat or an owl can’t be matched. Clear the pieces beneath them, and they drop to the bottom and home.',
    limit: 14, goals: [{ type: 'familiars' }], rows: ['##F###', '######', '######', '######', '######'], pieces: at('potion', [2, 1], [1, 2], [2, 3]),
    steps: [{ text: 'Swipe the potion across to clear the way down.', move: [[1, 2], [2, 2]] }, { text: 'Nearly there. Clear the piece beneath the cat.' }],
  },
  {
    id: 'athame', title: 'The Silver Athame', cheer: 'A clean cut!', picture: [{ tool: 'athame' }, 'crystal'],
    text: 'A gift! The Silver Athame removes any one piece. Powerups never use up a move.',
    limit: 6, goals: [{ type: 'familiars' }], rows: ['######', '######', '######', '##F###', '######'],
    steps: [{ text: 'Tap the Athame below, then the piece under the cat.', power: 'athame', at: [2, 4] }],
  },
  {
    id: 'tombstone', deal: 1, title: 'Tombstones', cheer: 'Rest in pieces!', picture: [{ blocker: 'tombstone' }, ...three('mushroom')],
    text: 'Tombstones block the way and can’t be moved. Make a match right beside one and it crumbles.',
    limit: 14, clear: true, rows: ['######', '######', '#####T', '###T##', '######', '######'], pieces: at('mushroom', [0, 3], [1, 3], [2, 4]),
    steps: [{ text: 'Make this match beside the tombstone.', move: [[2, 4], [2, 3]] }, { text: 'One down. Now match beside the other.' }],
  },
  {
    id: 'streak', title: 'Winning streaks', cheer: 'Lucky you!', picture: ['streak', '>', { special: 'cometRow' }, { special: 'bomb' }],
    text: 'Win new levels in a row and the next one starts with a gift: special pieces on the board, or a Full Moon that comes sooner. Losing a level ends the streak.',
    limit: 6, rows: PLAIN, pieces: [{ at: [1, 1], special: 'cometRow' }, { at: [4, 4], special: 'bomb' }],
    steps: [{ text: 'This board starts with a gift. Swap a special piece to set it off.', use: true }, { text: 'And there’s another. Use it when you like.', use: true }],
  },
  {
    id: 'raven', deal: 30, late: true, title: 'Ravens', cheer: 'Clever bird!', picture: [...Array(4).fill('mushroom'), '>', { special: 'raven' }],
    text: 'Four in a square leave a Raven. It clears what’s beside it, then flies off to whatever helps you most. Swap it with another special piece and it takes that along.',
    limit: 8, rows: ['######', '######', '######', '######', '######', '#####T'], pieces: at('mushroom', [1, 2], [2, 2], [1, 3], [2, 4]),
    steps: [{ text: 'Swipe the mushroom up to finish the square.', move: [[2, 4], [2, 3]] }, { text: 'Now swap the Raven with any neighbour, and watch where it goes.', use: true }],
  },
  {
    id: 'broom', title: 'The Witch’s Broom', cheer: 'Swept clean!', picture: [{ tool: 'broom' }, 'eye', { blocker: 'tombstone' }, 'potion'],
    text: 'A new gift! The Witch’s Broom sweeps a whole row clean, tombstones and all. Swipe down instead, and it sweeps a column.',
    limit: 6, clear: true, rows: ['######', '######', '######', 'T##T#T', '######', '######'],
    steps: [{ text: 'Tap the Broom below, then the row of tombstones.', power: 'broom', at: [2, 3] }],
  },
  {
    id: 'opening', late: true, title: 'Opening charms', cheer: 'A fine start!', picture: [{ special: 'cometRow' }, { special: 'bomb' }, { special: 'prism' }],
    text: 'The card before each level now sells charms. Pay stardust for a Comet, a Moon Bomb or a Prism, and it’s on the board when you begin.',
    limit: 6, rows: PLAIN, pieces: [{ at: [1, 1], special: 'cometRow' }, { at: [4, 4], special: 'bomb' }],
    steps: [{ text: 'This board began with two charms. Swap one to set it off.', use: true }, { text: 'And now the other.', use: true }],
  },
  {
    id: 'thorns', deal: 6, title: 'Thorns', cheer: 'Free!', picture: [{ blocker: 'thorns' }, ...three('crystal')],
    text: 'Thorns hold a piece still, so you can’t swap it. Match it where it is to cut it free.',
    limit: 14, clear: true, rows: ['######', '######', '######', '#B####', '######', 'B#####'], pieces: [...at('potion', [1, 3], [2, 3], [3, 4]), ...at('crystal', [0, 5], [1, 5], [2, 4])],
    steps: [{ text: 'Bring the potion to its thorny friends.', move: [[3, 4], [3, 3]] }, { text: 'Now free the other piece the same way.' }],
  },
  {
    id: 'flow', title: 'Pieces that flow', cheer: 'Go with the flow!', picture: ['down', 'moon', '>', 'moon'],
    text: 'On some boards pieces don’t just fall. They follow the moonbeams, round corners and all, and familiars go home through the lit doorways.',
    limit: 20, goals: [{ type: 'familiars' }],
    rows: ['###...', '###...', '###...', '######', '###F##', '######'], flow: ['vvv...', 'vvv...', 'vvv...', 'vv>>>>', 'v>>>>>', '>>>>>>'],
    steps: [{ text: 'Make any match, and watch how new pieces arrive.' }, { text: 'Clear the pieces ahead of the cat to bring them to the lit doorway.' }],
  },
  {
    id: 'shell', deal: 15, title: 'Crystal shells', cheer: 'Cracked it!', picture: [{ blocker: 'shell' }, ...three('eye')],
    text: 'A crystal shell keeps its piece locked away. Two matches beside it crack it open.',
    limit: 16, clear: true, rows: ['######', '######', '######', '##C###', '######', '######'], pieces: at('mushroom', [4, 3], [5, 3], [3, 4]),
    steps: [{ text: 'Make this match beside the shell.', move: [[3, 4], [3, 3]] }, { text: 'It’s cracking! One more match beside it.' }],
  },
  {
    id: 'cauldron', title: 'Stir the Cauldron', cheer: 'All mixed up!', picture: [{ tool: 'cauldron' }, 'moon', 'eye', 'potion'],
    text: 'A new gift! A stir of the Cauldron shuffles every piece on the board, for when you can’t see a good move.',
    limit: 6, rows: PLAIN,
    steps: [{ text: 'Tap the Cauldron below, then the board.', power: 'cauldron' }],
  },
  {
    id: 'nightshade', deal: 6, title: 'Nightshade', cheer: 'Cut back!', picture: [{ blocker: 'nightshade' }, '>', { blocker: 'nightshade' }, { blocker: 'nightshade' }],
    text: 'Nightshade creeps into another cell after every move. Match right beside it to cut it back, before it takes over.',
    limit: 20, clear: true, rows: ['######', '######', '######', '######', '######', '##N###'], pieces: at('moon', [1, 0], [2, 0], [3, 1]),
    steps: [{ text: 'Make this match, and keep an eye on the nightshade.', move: [[3, 1], [3, 0]] }, { text: 'Match right beside it until it’s all gone.' }],
  },
  {
    id: 'moonCharm', late: true, title: 'The Moon Charm', cheer: 'Moonstruck!', picture: [{ tool: 'moonCharm' }, '>', 'moonDial'],
    text: 'A new gift! The Moon Charm turns the dial straight to the Full Moon, so your next match leaves a Comet or better.',
    limit: 8, moonStart: 1, rows: PLAIN,
    steps: [{ text: 'Tap the Moon Charm below, then the board.', power: 'moonCharm' }, { text: 'Full Moon! Match any three and see what they leave.' }, { text: 'A Comet, whenever you need one. Set it off!', use: true }],
  },
  {
    id: 'wands', late: true, title: 'The Crossed Wands', cheer: 'Swish and home!', picture: [{ tool: 'wands' }, { familiar: 'cat' }, 'crystal'],
    text: 'A new gift! The Crossed Wands swap any two neighbours, whether or not they make a match. A special piece moves without going off.',
    limit: 6, goals: [{ type: 'familiars' }], rows: ['######', '######', '######', '######', '##F###', '######'],
    steps: [{ text: 'Tap the Wands below, then swap the cat with the piece beneath it.', power: 'wands', move: [[2, 4], [2, 5]] }],
  },
  {
    id: 'lantern', deal: 15, late: true, title: 'Colour lanterns', cheer: 'All alight!', picture: [{ blocker: 'lantern', kind: 'potion' }, ...three('potion')],
    text: 'Each lantern shows the piece it wants. Match three of those right beside it and it opens. No other match will do, but a blast from a special piece will.',
    limit: 24, clear: true, rows: ['######', '######', '######', '###L##', '######', '#L####'],
    pieces: [{ at: [3, 3], kind: 'potion' }, { at: [1, 5], kind: 'crystal' }, ...at('potion', [0, 3], [1, 3], [2, 4])],
    steps: [{ text: 'This lantern wants potions. Make this match beside it.', move: [[2, 4], [2, 3]] }, { text: 'The other wants crystals. Match three right beside it.' }],
  },
  {
    id: 'ghost', deal: 125, late: true, title: 'Wandering ghosts', cheer: 'Boo to you too!', picture: [{ blocker: 'ghost' }, ...three('potion')],
    text: 'Ghosts drift one cell after every move. Match right beside one to catch it, before it wanders off. A blast catches them too.',
    limit: 24, clear: true, rows: ['######', '####G#', '######', '###G##', '######', '######'], pieces: at('potion', [0, 3], [1, 3], [2, 4]),
    steps: [{ text: 'Make this match right beside the ghost.', move: [[2, 4], [2, 3]] }, { text: 'Caught! Follow the other one, and match right beside it.' }],
  },
  {
    id: 'gate', deal: 2, late: true, title: 'Moon gates', cheer: 'Open sesame!', picture: [{ blocker: 'gate' }, '>', 'moonDial'],
    text: 'Moon gates shut off part of the board, and no match or blast will break them. At the Full Moon they all swing open, for good.',
    limit: 12, moonStart: 5, clear: true, rows: ['######', '######', '######', '######', '#DDDD#', '#DDDD#'], pieces: at('potion', [0, 2], [1, 2], [2, 3]),
    steps: [{ text: 'Make this match, and watch the moon dial turn.', move: [[2, 3], [2, 2]] }, { text: 'One more move brings the Full Moon.' }],
  },
  {
    id: 'mirrors', deal: 9, late: true, title: 'Mirror pairs', cheer: 'Through the looking glass!', picture: [{ familiar: 'cat' }, { mirror: 'into' }, '>', { mirror: 'out' }, { familiar: 'cat' }],
    text: 'Mirrors come in pairs. Whatever runs into one comes out of its twin, so a match on one side of the board can move pieces on the other.',
    limit: 20, goals: [{ type: 'familiars' }],
    rows: ['#####x', '######', '######', '######', 'F#####', 'X#####'], pieces: at('moon', [5, 3], [5, 4], [4, 5]),
    steps: [{ text: 'Make this match, and keep an eye on the cat.', move: [[4, 5], [5, 5]] }, { text: 'Out it came! Clear the pieces ahead of the cat to bring it to the lit doorway.' }],
  },
  {
    id: 'pot', deal: 9, late: true, title: 'The bubbling pot', cheer: 'What a splash!', picture: [...three('potion'), { blocker: 'pot' }, '>', { special: 'bomb' }],
    text: 'A pot takes up four cells, and it’s hungry. Every match beside it feeds it once. The fourth fills it, and it bursts along its rows and columns.',
    limit: 24, clear: true, rows: ['######', '######', '##PP##', '##PP##', '######', '######'], pieces: at('potion', [1, 1], [1, 2], [0, 3]),
    steps: [{ text: 'Make this match right beside the pot.', move: [[0, 3], [1, 3]] }, { text: 'One star lit! Keep matching beside the pot until all four are.' }],
  },
  {
    id: 'tide', late: true, title: 'The turning tide', cheer: 'The tide has turned!', picture: ['down', 'moon', 'moonDial', 'moon', 'up'],
    text: 'On some boards the moon pulls the tide. At each Full Moon it turns, and every piece flows the other way until the next.',
    limit: 12, moonStart: 5, rows: PLAIN, tide: true,
    steps: [{ text: 'Make a match. New pieces fall in from above, for now.' }, { text: 'One more move brings the Full Moon, and the tide turns with it.' }, { text: 'Now pieces rise! Make a match and watch them come in from below.' }],
  },
].map(lesson => ({ goals: [], clear: false, kinds: 4, from: lesson.from || opensAt(lesson.id), ...lesson }));

export const isTutorial = lesson => lesson.from === 1;
export const TUTORIAL = LESSONS.filter(isTutorial);

// ---- Which lessons a player has met ----

export const hasMet = (player, { id, from, late }) => (!late && from < player.unlocked) || player.lessons.includes(id);
// Those to come before level n: only the first time the player gets that far.
export const lessonsDue = (player, n) => (n === player.unlocked ? LESSONS.filter(lesson => (lesson.late ? lesson.from <= n : lesson.from === n) && !hasMet(player, lesson)) : []);
export const learn = (player, lessons) => ({ ...player, lessons: [...new Set([...player.lessons, ...lessons.map(({ id }) => id)])] });

// ---- Skipping them ----

export const skip = (player, lesson) => ({ ...learn(player, [lesson]), skippedLesson: true });
// Those still to come too, until they are turned back on in Settings.
export const skipAll = player => ({ ...player, skippedLesson: true, settings: { ...player.settings, lessons: false } });
// Whether levels outline the move their tip is about. Someone who has skipped
// even one lesson would rather find their own.
export const pointsOutMoves = ({ skippedLesson, settings }) => settings.hints && settings.lessons && !skippedLesson;

// ---- Playing one ----

export function startLesson({ id, deal = 0, rows, pieces, flow, tide, kinds, goals, limit, moonStart, from }) {
  const layout = parseLayout(rows, pieces, flow);
  return createGame({
    layout: tide ? tidal(layout) : layout, kinds: kindsUpTo(kinds), goals, moveLimit: limit, moonDial: moonStart !== undefined, moonStart, squares: from >= opensAt('raven'),
    boardSeed: hash(`lesson ${id} ${deal}`), fallSeed: hash(`lesson falls ${id} ${deal}`),
  });
}

export const stepAt = ({ steps }, done) => steps[Math.min(done, steps.length - 1)];

// done: how many actions have been taken.
export function isLearnt(lesson, state, done) {
  if (lesson.goals.length) return state.status === 'won';
  return lesson.clear ? !state.blockers.some(Boolean) : done >= lesson.steps.length;
}

const cellIn = (state, [col, row]) => row * state.cols + col;
const usesSpecial = (state, { a, b }) => [a, b].some(i => state.pieces[i]?.special);
const hasSpecial = state => state.pieces.some((piece, i) => piece?.special && isFree(state, i));

// The swap to show for a step, or null if it wants a powerup.
export function moveFor(step, state) {
  if (step.power && !step.move) return null;
  if (step.move) return { a: cellIn(state, step.move[0]), b: cellIn(state, step.move[1]) };
  return (step.use && legalMoves(state).find(move => usesSpecial(state, move))) || suggestMove(state);
}

// The special piece to tap twice for a step, or null.
export const pressFor = (step, state) => (step.tap ? cellIn(state, step.tap) : null);

export const targetOf = (step, state) => (step.at ? cellIn(state, step.at) : null);

function isThatSwap(step, state, action) {
  const { a, b } = moveFor(step, state);
  return (action.a === a && action.b === b) || (action.a === b && action.b === a);
}

// Whether an action is what the step asks for, so a lesson can't go astray.
export function suits(step, state, action) {
  if (step.power) {
    if (action.type !== step.power) return false;
    if (step.move) return isThatSwap(step, state, action);
    const sameRow = step.at && !action.down && Math.floor(action.at / state.cols) === step.at[1];
    return !step.at || (step.power === 'broom' ? sameRow : action.at === targetOf(step, state));
  }
  if (step.tap) return action.type === 'setOff' && action.at === pressFor(step, state);
  if (action.type === 'setOff') return !step.move;
  if (action.type !== 'swap') return false;
  if (step.move) return isThatSwap(step, state, action);
  return !step.use || !hasSpecial(state) || usesSpecial(state, action);
}
