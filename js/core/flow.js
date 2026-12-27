// Which way pieces travel. Each cell has a heading, the way a piece leaves it,
// and cells that lead into one another make a lane: new pieces come in at its
// start and pile up from its end. On most boards everything falls, so each
// column is a lane. On a flowing board, lanes turn corners.
import { cellAt, colOf, openCells, rowOf } from './board.js';

export const HEADINGS = { v: [0, 1], '^': [0, -1], '>': [1, 0], '<': [-1, 0] };
const OPPOSITE = { v: '^', '^': 'v', '>': '<', '<': '>' };

// The cell a piece goes on to, or -1 at the end of a lane. Pieces pass over a
// gap in the board's shape only where the far side heads the same way.
function nextCell(board, i) {
  const heading = board.headings[i], [dc, dr] = HEADINGS[heading];
  let col = colOf(board, i) + dc, row = rowOf(board, i) + dr;
  const beside = cellAt(board, col, row);
  if (beside >= 0) return board.headings[beside] === OPPOSITE[heading] ? -1 : beside;
  while (col >= 0 && row >= 0 && col < board.cols && row < board.rows) {
    const to = cellAt(board, col, row);
    if (to >= 0) return board.headings[to] === heading ? to : -1;
    col += dc;
    row += dr;
  }
  return -1;
}

function laneFrom(entrance, next) {
  const lane = [];
  for (let i = entrance; i >= 0; i = next[i]) lane.push(i);
  return lane;
}

// Where a piece may slide into each cell from when its own lane is blocked: the
// cells either side of the one behind, if they head the same way. A slide that
// could bring a piece back round to where it was is left out, so that sliding
// always comes to an end.
function chartSlides(board, next, feeds) {
  const onward = next.map(to => (to >= 0 ? [to] : []));
  const leadsTo = (from, goal, seen = new Set()) => from === goal || onward[from].some(to => !seen.has(to) && seen.add(to) && leadsTo(to, goal, seen));
  const slides = board.open.map(() => []);
  for (const to of openCells(board)) {
    const heading = board.headings[feeds[to] >= 0 ? feeds[to] : to], [dc, dr] = HEADINGS[heading];
    const col = colOf(board, to) - dc, row = rowOf(board, to) - dr;
    const sides = (rowOf(board, to) + colOf(board, to)) % 2 ? [-1, 1] : [1, -1]; // neither side always wins
    for (const side of sides) {
      const from = cellAt(board, col + side * dr, row + side * dc);
      if (from < 0 || board.headings[from] !== heading || leadsTo(to, from)) continue;
      slides[to].push(from);
      onward[from].push(to);
    }
  }
  return slides;
}

// Works out a board's flow once, from { cols, rows, open, headings }:
// lanes: lists of cells, each from where pieces come in to where they end up
// feeds: for each cell, the one before it in its lane, or -1
// slides: for each cell, where pieces can slide in from
export function chartFlow(board) {
  const { headings } = board, cells = openCells(board);
  const next = board.open.map((open, i) => (open ? nextCell(board, i) : -1)), feeds = board.open.map(() => -1);
  for (const i of cells) {
    if (next[i] < 0) continue;
    if (feeds[next[i]] >= 0) throw new Error(`Bad flow: two lanes run into cell ${next[i]}`);
    feeds[next[i]] = i;
  }
  const lanes = cells.filter(i => feeds[i] < 0).map(entrance => laneFrom(entrance, next));
  if (lanes.flat().length < cells.length) throw new Error('Bad flow: it goes round in a circle');
  return { headings, lanes, feeds, slides: chartSlides(board, next, feeds) };
}

// Whether a piece changes direction in a cell.
export const isCorner = ({ headings, feeds }, i) => feeds[i] >= 0 && headings[feeds[i]] !== headings[i];

// The most corners any one lane turns.
export const turnsIn = flow => Math.max(...flow.lanes.map(lane => lane.filter(i => isCorner(flow, i)).length));

// Whether a board does anything but fall straight down.
export const isFlowing = flow => flow.lanes.some(lane => lane.some(i => flow.headings[i] !== 'v'));
