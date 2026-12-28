// Lives come back one at a time, whether or not the game is open.
import { LIVES } from '../config.js';

export function regrowLives(player, { now }) {
  if (player.lives >= LIVES.max) return player;
  const grown = Math.floor((now - player.lifeClock) / LIVES.regen);
  if (grown <= 0) return player;
  const lives = Math.min(LIVES.max, player.lives + grown);
  return { ...player, lives, lifeClock: lives === LIVES.max ? now : player.lifeClock + grown * LIVES.regen };
}

// The first life lost starts the clock.
export function loseLife(player, time) {
  const current = regrowLives(player, time), { lives, lifeClock } = current;
  return { ...current, lives: Math.max(0, lives - 1), lifeClock: lives >= LIVES.max ? time.now : lifeClock };
}

export function untilNextLife(player, { now }) {
  return player.lives >= LIVES.max ? 0 : Math.max(0, LIVES.regen - (now - player.lifeClock));
}

export const costsLife = n => n > LIVES.freeUntil;
export const canPlay = (player, n) => player.lives > 0 || !costsLife(n);
