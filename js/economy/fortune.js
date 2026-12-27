// The Daily Fortune: once a day, one of three face-down cards.
import { createRng, hash } from '../core/rng.js';
import { daysBetween } from './days.js';
import { openPowerups } from './powerups.js';
import { pay } from './wallet.js';

// What the cards hold on each day in a row. The last row repeats.
const REWARDS = [
  { stardust: 25, powerups: 1, lives: 2 },
  { stardust: 30, powerups: 1, lives: 3 },
  { stardust: 40, powerups: 1, lives: 4 },
  { stardust: 50, powerups: 2, lives: 5 },
  { stardust: 60, powerups: 2, lives: 6 },
  { stardust: 75, powerups: 2, lives: 8 },
  { stardust: 100, powerups: 3, lives: 10 },
];

export const TAROT = [
  { name: 'The Star', meaning: 'Hope, and a little extra sparkle.' },
  { name: 'The Moon', meaning: 'Trust the path you cannot see yet.' },
  { name: 'The Sun', meaning: 'Warmth, joy and a lucky streak.' },
  { name: 'The Magician', meaning: 'Everything you need is already in your hand.' },
  { name: 'Wheel of Fortune', meaning: 'Luck is turning your way.' },
  { name: 'The High Priestess', meaning: 'Your intuition knows the answer.' },
  { name: 'The Empress', meaning: 'Abundance blooms around you.' },
  { name: 'The Lovers', meaning: 'Harmony, and pieces that match perfectly.' },
  { name: 'The World', meaning: 'A cycle completes. Celebrate it.' },
];

export const fortuneWaiting = (player, { today }) => player.fortune.day === null || player.fortune.day < today;

// Which day in a row today would be.
export function fortuneRun({ fortune }, { today }) {
  if (fortune.day === today) return fortune.run;
  return fortune.day && daysBetween(fortune.day, today) === 1 ? fortune.run + 1 : 1;
}

// Today's three cards, the same however often the game is opened.
export function todaysCards(player, time) {
  const rng = createRng(hash(`${player.id} fortune ${time.today}`));
  const run = fortuneRun(player, time), { stardust, powerups, lives } = REWARDS[Math.min(run, REWARDS.length) - 1];
  const faces = rng.shuffle(TAROT), order = rng.shuffle([0, 1, 2]);
  const open = openPowerups(player); // last, as it can change during the day
  const stock = open.length ? { powerups: { [rng.pick(open).id]: powerups } } : { stardust: Math.round(stardust * 1.2) };
  const rewards = [{ stardust }, stock, { lives }];
  return order.map((n, i) => ({ ...faces[i], reward: rewards[n] }));
}

export function drawFortune(player, choice, time) {
  if (!fortuneWaiting(player, time)) throw new Error('Today’s fortune has been told');
  const run = fortuneRun(player, time), card = todaysCards(player, time)[choice];
  const { player: paid, given } = pay(player, card.reward);
  return { player: { ...paid, fortune: { day: time.today, run, drawn: choice } }, given, card };
}
