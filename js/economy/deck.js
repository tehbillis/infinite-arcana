// The tarot deck: every chapter's Full Moon, the first time it is beaten,
// paints one card to keep. What is painted is read from the levels won, so
// there is nothing more to save.
import { CHAPTER_LENGTH, chapterOf, isFullMoonLevel } from '../levels/chapters.js';

// In the order they are painted, which is the order of the Major Arcana.
export const DECK = [
  { name: 'The Fool', meaning: 'Every journey starts with one brave step.' },
  { name: 'The Magician', meaning: 'Everything you need is already in your hand.' },
  { name: 'The High Priestess', meaning: 'Your intuition knows the answer.' },
  { name: 'The Empress', meaning: 'Abundance blooms around you.' },
  { name: 'The Emperor', meaning: 'A steady hand builds things that last.' },
  { name: 'The Hierophant', meaning: 'Old wisdom opens new doors.' },
  { name: 'The Lovers', meaning: 'Harmony, and pieces that match perfectly.' },
  { name: 'The Chariot', meaning: 'Hold your course. You are nearly there.' },
  { name: 'Strength', meaning: 'Gentleness tames what force cannot.' },
  { name: 'The Hermit', meaning: 'A quiet hour lights the way.' },
  { name: 'Wheel of Fortune', meaning: 'Luck is turning your way.' },
  { name: 'Justice', meaning: 'What you give comes back in balance.' },
  { name: 'The Hanged Man', meaning: 'Look again, from the other way up.' },
  { name: 'Death', meaning: 'An ending makes room for something new.' },
  { name: 'Temperance', meaning: 'A little of each makes the perfect potion.' },
  { name: 'The Devil', meaning: 'Mischief is only fun when you can put it down.' },
  { name: 'The Tower', meaning: 'What falls down clears the view.' },
  { name: 'The Star', meaning: 'Hope, and a little extra sparkle.' },
  { name: 'The Moon', meaning: 'Trust the path you cannot see yet.' },
  { name: 'The Sun', meaning: 'Warmth, joy and a lucky streak.' },
  { name: 'Judgement', meaning: 'Wake up and hear your own song.' },
  { name: 'The World', meaning: 'A cycle completes. Celebrate it.' },
];

export const cardNamed = name => DECK.find(card => card.name === name);
export const levelOfCard = i => (i + 1) * CHAPTER_LENGTH;
// The card that beating level n paints, if any.
export const cardOfLevel = n => (isFullMoonLevel(n) && DECK[chapterOf(n)]) || null;
export const isPainted = ({ levels }, i) => (levels[levelOfCard(i)]?.stars || 0) > 0;
export const countPainted = player => DECK.filter((_, i) => isPainted(player, i)).length;
