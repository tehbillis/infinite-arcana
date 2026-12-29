// The Shared Cauldron, on the Multiplayer screen: what each group has
// gathered together, its marks, and taking the prizes.
import { BREW } from '../config.js';
import { fullness, marksReached, partLeft, prizeWaiting, takePrize, totalOf } from '../economy/brew.js';
import { readClock } from '../services/clock.js';
import { glassCauldron } from '../view/art/brew.js';
import { button, el, painted } from '../view/dom.js';
import { emblemIcon } from './raceBoard.js';
import { rewardChips, rewardMarks } from './rewards.js';

const count = n => n.toLocaleString();

const ladder = reached => el('ol', { class: 'bw-marks' }, BREW.marks.map(({ at, prize }, i) =>
  el('li', { class: i < reached ? 'on' : '' }, el('b', {}, count(at)), rewardMarks(prize), el('small', {}, i < reached ? 'Reached' : ''))));

// A group's cauldron on a page of its own.
export function brewPage(app, circle) {
  return [el('h3', { class: 'vl-head' }, circle.name), ...brewOf(circle), brewPrize(app),
    el('p', { class: 'small' }, `Every piece you gather in a level goes into the cauldron of each group you are in. At each mark there is a prize for everyone who gathered ${BREW.share} or more.`)].filter(Boolean);
}

// One group's cauldron, and what each of its people has put in. There are no
// places here: it is filled together.
function brewOf({ members }) {
  const total = totalOf(members, 'now'), before = totalOf(members, 'last'), reached = marksReached(total), next = BREW.marks[reached];
  const people = [...members].sort((a, b) => (b.now.gathered || 0) - (a.now.gathered || 0));
  return [
    el('div', { class: 'bw-view' }, painted('div', '', glassCauldron(fullness(total), BREW.marks.length)),
      el('div', {}, el('b', { class: 'bw-total' }, count(total)), el('span', {}, 'pieces together'),
        el('p', {}, next ? `${count(next.at - total)} more to the ${['first', 'second', 'third', 'last'][reached]} prize` : 'Full to the brim! Every prize is won.'),
        before > 0 && el('small', { class: 'muted' }, `Last week: ${count(before)}`))),
    ladder(reached),
    el('ul', { class: 'bw-people' }, people.map(({ name, emblem, now, you }) => el('li', { class: you ? 'you' : '' }, emblemIcon(emblem, 26), el('span', {}, name), el('b', {}, count(now.gathered || 0))))),
  ];
}

// The prizes waiting, or what is still to do for a share of them.
export function brewPrize({ profile, racing, sound }) {
  const { player } = profile, time = readClock(), prize = prizeWaiting(player, racing.totals(), time), left = partLeft(player, racing.totals(), time.now);
  if (!prize) return left ? el('p', { class: 'bw-part' }, `Gather ${count(left)} more yourself for a share of the prizes.`) : null;
  const box = el('div', { class: 'rc-gift bw-prize' }, el('span', {}, 'The cauldron has a prize for you'), rewardChips(prize), button('Take it', () => {
    // Asked for afresh: another copy of the game may have taken it.
    const now = readClock();
    if (!prizeWaiting(profile.player, racing.totals(), now)) return box.remove();
    const { given } = profile.update((p, at) => takePrize(p, racing.totals(), at), 'brew');
    sound.reward();
    box.replaceChildren(el('span', {}, 'Yours!'), rewardChips(given));
  }, { class: 'button primary' }));
  return box;
}
