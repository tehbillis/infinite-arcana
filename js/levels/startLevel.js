// A level at its first move: the same board every time, but different falls on
// each attempt.
import { hash } from '../core/rng.js';
import { createGame } from '../core/play.js';

export function startLevel(def, attempt) {
  return createGame({ ...def, boardSeed: hash(`board ${def.n}`), fallSeed: hash(`falls ${def.n} ${attempt}`) });
}
