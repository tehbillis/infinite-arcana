// The moon dial: each move turns the moon one phase, and the last phase of the
// cycle is the Full Moon.
import { MOON } from '../config.js';

export const moonPhase = moves => moves % MOON.cycle;
export const isFullMoon = moves => moonPhase(moves) === MOON.cycle - 1; // for the move about to be made
export const movesToFullMoon = moves => MOON.cycle - 1 - moonPhase(moves);
