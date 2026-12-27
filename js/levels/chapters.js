// Ten levels to a chapter, each under a sign of the zodiac and ending in a
// Full Moon. After Pisces the wheel turns again.
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const LENGTH = 10;

export const placeInChapter = n => ((n - 1) % LENGTH) + 1; // 1 to 10
export const chapterOf = n => Math.floor((n - 1) / LENGTH); // from 0
export const signOf = chapter => SIGNS[chapter % SIGNS.length];
export const levelsIn = chapter => Array.from({ length: LENGTH }, (_, i) => chapter * LENGTH + i + 1);
export const firstOf = chapter => chapter * LENGTH + 1;
export const isFullMoonLevel = n => placeInChapter(n) === LENGTH;
export const isTeaching = n => n <= LENGTH;
