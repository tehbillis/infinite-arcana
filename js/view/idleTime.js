// When each special piece has its moment (idle.js).
import { IDLE } from '../config.js';

const SPREAD = 0.618; // spaces piece after piece evenly, so they don't all move at once

// How far a piece is through its moment, from 0 to 1, or null between them.
// age: ms since it appeared.
export function momentAt(age, id) {
  const since = age - IDLE.first - ((id * SPREAD) % 1) * IDLE.spread, t = (since % IDLE.every) / IDLE.lasts;
  return since >= 0 && t < 1 ? t : null;
}
