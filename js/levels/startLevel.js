// A level at its first move: the same board every time, but different falls on
// each attempt. deal: for a hand-made board, which of its many deals to use.
// luck: a winning streak's gift (economy/streak.js), { moon } or { pieces }.
import { hash } from '../core/rng.js';
import { createGame } from '../core/play.js';
import { placeGifts } from './gifts.js';

export function startLevel(def, attempt, luck = null) {
  const state = createGame({ ...def, moonStart: def.moonStart + (luck?.moon || 0), boardSeed: hash(`board ${def.n}${def.deal ? ` ${def.deal}` : ''}`), fallSeed: hash(`falls ${def.n} ${attempt}`) });
  return luck?.pieces ? placeGifts(state, luck.pieces, hash(`gifts ${def.n}`)) : state;
}
