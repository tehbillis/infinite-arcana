// How hard each level should be, as the share of first tries that win it.
import { DIFFICULTY } from '../config.js';
import { isFullMoonLevel, isTeaching, placeInChapter } from './chapters.js';

const between = (from, to, share) => from + (to - from) * Math.min(1, Math.max(0, share));

export function targetWinRate(n) {
  const { teaching, firstMoon, chapter, moon } = DIFFICULTY;
  if (isTeaching(n)) return isFullMoonLevel(n) ? firstMoon : teaching;
  if (isFullMoonLevel(n)) return between(moon.early, moon.settled, (n - moon.from) / (moon.until - moon.from));
  return between(chapter.start, chapter.end, (placeInChapter(n) - 1) / 8);
}
