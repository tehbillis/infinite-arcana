// Ten levels to a chapter, each under a sign of the zodiac and ending in a
// Full Moon. After Pisces the wheel turns again.
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const CHAPTER_LENGTH = 10;

export const placeInChapter = n => ((n - 1) % CHAPTER_LENGTH) + 1; // 1 to 10
export const chapterOf = n => Math.floor((n - 1) / CHAPTER_LENGTH); // from 0
export const signOf = chapter => SIGNS[chapter % SIGNS.length];
export const levelsIn = chapter => Array.from({ length: CHAPTER_LENGTH }, (_, i) => chapter * CHAPTER_LENGTH + i + 1);
export const firstOf = chapter => chapter * CHAPTER_LENGTH + 1;
export const isFullMoonLevel = n => placeInChapter(n) === CHAPTER_LENGTH;
export const isTeaching = n => n <= CHAPTER_LENGTH;
