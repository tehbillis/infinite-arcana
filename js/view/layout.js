// Where the board sits inside its canvas, in CSS pixels.
const MARGIN = 6, MAX_CELL = 78;

export function layoutBoard(width, height, cols, rows) {
  const cell = Math.max(1, Math.floor(Math.min((width - MARGIN * 2) / cols, (height - MARGIN * 2) / rows, MAX_CELL)));
  return { cell, x: Math.round((width - cell * cols) / 2), y: Math.round((height - cell * rows) / 2) };
}
