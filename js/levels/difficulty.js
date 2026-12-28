// How hard each level should be: the share of first tries that win it, and the
// shares of wins that earn two and three stars.
import { DIFFICULTY, HARDEST_AT, STAR_MISSES } from '../config.js';
import { CHAPTER_LENGTH, isFullMoonLevel, isTeaching, placeInChapter } from './chapters.js';

const between = ([from, to], share) => from + (to - from) * share;

// How far level n is towards the hardest: 0 to 1.
export const climb = n => Math.min(1, Math.max(0, (n - CHAPTER_LENGTH - 1) / (HARDEST_AT - CHAPTER_LENGTH - 1)));

export function targetWinRate(n) {
  const { teaching, firstMoon, chapterStart, chapterEnd, moon } = DIFFICULTY, far = climb(n);
  if (isTeaching(n)) return isFullMoonLevel(n) ? firstMoon : teaching;
  if (isFullMoonLevel(n)) return between(moon, far);
  return between([between(chapterStart, far), between(chapterEnd, far)], (placeInChapter(n) - 1) / 8);
}

// Shares of wins that fall short of [two stars, three stars].
export const starMisses = n => [STAR_MISSES.two, STAR_MISSES.three].map(pair => between(pair, climb(n)));

// The share of all tries that should earn three stars.
export const targetThreeStars = n => targetWinRate(n) * (1 - starMisses(n)[1]);
