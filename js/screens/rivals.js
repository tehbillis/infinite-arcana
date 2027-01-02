// The way into Multiplayer from home: one wide button in two halves. Duel shows
// how the week's puzzle duel stands, and Rank the player's place in their group,
// or among everyone until they have one.
import { canTake, charmsWaiting } from '../economy/charms.js';
import { duelNews, hasNews } from '../economy/duel.js';
import { thisWeek } from '../economy/race.js';
import { readClock } from '../services/clock.js';
import { el } from '../view/dom.js';
import { wornTheme } from '../view/pieceArt.js';
import { emblemIcon } from './raceBoard.js';
import { openRace } from './race.js';
import { sheetIsOpen } from './sheet.js';

const FACE = 46; // CSS pixels
const count = n => n.toLocaleString();

function ordinal(n) {
  const teen = n % 100 > 10 && n % 100 < 14;
  return [String(n), (!teen && ['th', 'st', 'nd', 'rd'][n % 10]) || 'th'];
}

// How the duel stands in a few words. mine, rival.value: 0 for not played.
function duelWords(mine, rival) {
  if (!rival) return mine ? `You scored ${count(mine)}` : 'This week’s puzzle';
  if (!mine) return rival.value ? `Beat ${count(rival.value)}!` : 'Go first!';
  const gap = mine - (rival.value || 0);
  if (!rival.value) return 'They haven’t played';
  return gap ? `${count(Math.abs(gap))} ${gap > 0 ? 'ahead' : 'behind'}` : 'You are level!';
}

export function createRivals(app) {
  const { profile, racing } = app, root = el('div', { class: 'rivals', hidden: true });
  let gift = false, news = false, shown = '';

  const half = (id, label, picture, words, { waiting, say, where }) => el('button', { type: 'button', class: `rv-half rv-${id}${waiting ? ' waiting' : ''}`, 'aria-label': `${label}: ${say}${waiting ? '. Something new' : ''}`, onclick() {
    app.playData.used(id);
    openRace(app, where);
  } }, el('strong', { class: 'rv-name' }, label), el('span', { class: 'rv-picture' }, picture), el('small', {}, words));

  function draw() {
    const { player } = profile, { racer } = player.race, { weekly } = thisWeek(player, readClock().now);
    root.hidden = !racing.hasServer();
    if (root.hidden) return;
    const rival = racing.duel()?.rival || null, standing = racing.standing();
    const now = JSON.stringify([wornTheme(), racer, rival, standing, weekly, gift, news]);
    if (now === shown) return;
    shown = now;

    const face = emblem => el('span', { class: 'rv-face' }, emblem ? emblemIcon(emblem, FACE) : el('b', {}, '?'));
    const fight = racer ? duelWords(weekly, rival) : 'Challenge a friend';
    const duel = half('duel', 'Duel', [face(racer?.emblem || player.familiars.chosen || 'cat'), el('i', {}, 'vs'), face(rival?.emblem)], fight, { waiting: news, say: rival ? `you and ${rival.name}. ${fight}` : fight, where: 'duel' });

    const [number, ending] = standing?.rank ? ordinal(standing.rank) : ['–', ''];
    const place = gift ? 'A gift is waiting!' : !racer ? 'See where you stand' : !standing ? 'This week’s stars' : !standing.rank ? 'Win your first star' : standing.group ? `of ${standing.of} in ${standing.group}` : `of ${count(standing.of)} players`;
    const rank = half('rank', 'Rank', [el('b', { class: `rv-place${standing?.rank <= 3 ? ` top${standing.rank}` : ''}` }, number, el('sup', {}, ending))], place, {
      waiting: gift, say: standing?.rank ? `${number}${ending} ${place}` : place, where: gift || standing?.group !== null ? 'group' : 'everyone',
    });
    root.replaceChildren(duel, rank);
  }

  // What is known shows at once, and the latest when it comes. Rank glows while
  // the Shared Cauldron has a prize to give or a charm from a friend can be
  // taken, and Duel while there is news of the week's duel.
  async function show() {
    draw();
    if (root.hidden || sheetIsOpen()) return; // whatever is open may be asking the same things
    const [prize, { waiting }, duel] = await Promise.all([racing.prizeWaits(), racing.findCharms(), racing.findDuel(), racing.findStanding()]), { player } = profile;
    gift = prize || charmsWaiting(player, waiting).some(charm => canTake(player, charm, readClock()));
    news = hasNews(duelNews(player, duel, readClock().now));
    draw();
  }
  // A sheet closing doesn't bubble, so it is caught on the way down.
  document.addEventListener('close', () => root.offsetParent && show(), true);

  return { root, show };
}
