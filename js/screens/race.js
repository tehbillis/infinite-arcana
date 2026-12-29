// Multiplayer: joining, the boards of the week's two contests, and the cauldron
// each circle fills together.
import { BREW, RACE } from '../config.js';
import { gatheredThisWeek } from '../economy/brew.js';
import { sendCharm } from '../economy/charms.js';
import { familiar } from '../economy/familiars.js';
import { changeRacer, cleanName, joinRace, leaveRace, raceAsked, thisWeek, untilNextWeek } from '../economy/race.js';
import { fitReward } from '../economy/wallet.js';
import { readClock } from '../services/clock.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { charmSender, charmsBox } from './charms.js';
import { brewOf, brewPrize } from './brew.js';
import { circleList } from './circles.js';
import { FREE_EMBLEMS, boardRows, emblemIcon } from './raceBoard.js';
import { rewardChips } from './rewards.js';
import { openSheet } from './sheet.js';

const PROBLEMS = {
  offline: 'The race can’t be reached just now. Your stars are still counted, and go up when it can.',
  slow_down: 'That was a lot at once. Try again in a minute.',
  bad_name: 'That name has symbols the race can’t show.',
  bad_code: 'A code is six letters and numbers.',
  no_circle: 'No circle has that code. Check it with your friend.',
  circle_full: 'That circle is full.',
  too_many_circles: 'You are in as many circles as you can be. Leave one first.',
  already_sent: 'You have sent them a charm today. Tomorrow you can send another.',
  not_friends: 'You are no longer in a circle together.',
  removed: 'The owner removed you from that circle.',
  unknown_racer: 'Your place in the race is gone. You can join again.',
};
const problem = ({ code }) => PROBLEMS[code] || 'Something went wrong. Try again in a moment.';

function timeLeft(ms) {
  const hours = Math.max(1, Math.floor(ms / 3600000)), days = Math.floor(hours / 24);
  if (days) return `${days} ${days === 1 ? 'day' : 'days'}, ${hours % 24} h`;
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

const inRace = what => (player, now) => thisWeek(player, now)[what];
// board: how a circle shows it, if not as a ranked list. Without a list for everyone, only circles have it.
const CONTESTS = [
  { id: 'stars', what: 'stars', mark: 'star', name: 'Star Race', verb: 'race', about: 'A circle is a race between friends.', value: inRace('stars'), mine: stars => `Your new ${stars === 1 ? 'star' : 'stars'} this week`, empty: 'No stars yet this week. The first ones could be yours.' },
  { id: 'weekly', what: 'weekly', mark: 'moon', name: 'Weekly Moon', verb: 'race', about: 'A circle is a race between friends.', value: inRace('weekly'), mine: () => 'Your best this week', empty: 'Nobody has played this week’s moon yet. Yours could be the first score.' },
  { id: 'cauldron', what: 'gathered', mark: 'cauldron', name: 'Cauldron', verb: 'help fill it', about: 'A circle of friends fills one cauldron together.', value: gatheredThisWeek, mine: () => 'Pieces you gathered this week', board: brewOf },
];

// first: the contest to show.
export function openRace(app, first = 'stars') {
  const { profile, racing } = app;
  const said = el('p', { class: 'rc-said', role: 'status' });
  const sheet = openSheet({ title: 'Multiplayer', className: 'race' });
  let tab = 'circles', turn = 0, contest = CONTESTS.find(({ id }) => id === first);

  const show = (...parts) => {
    turn += 1;
    said.textContent = '';
    sheet.content.replaceChildren(...parts.flat().filter(Boolean), said);
    sheet.content.scrollTop = 0;
  };
  const say = text => { said.textContent = text; };

  // Does the work with every button still, then says what went wrong if anything did.
  async function busy(work) {
    const buttons = [...document.querySelectorAll('.race button')].filter(b => !b.disabled);
    buttons.forEach(b => { b.disabled = true; });
    try {
      await work();
    } catch (error) {
      if (error.code === 'unknown_racer') showCard();
      say(problem(error));
      if (!error.code) throw error;
    } finally {
      buttons.forEach(b => { b.disabled = false; });
    }
  }

  // ---- The card others see: filled in to join, or changed later ----
  function showCard() {
    const { racer, gifted } = profile.player.race, now = racer || { name: '', emblem: 'cat', global: true };
    const name = el('input', { type: 'text', id: 'raceName', maxlength: RACE.name, value: now.name, autocomplete: 'off', spellcheck: 'false', placeholder: 'A name for the race' });
    const emblems = [...profile.player.familiars.owned, ...FREE_EMBLEMS].map(id => el('label', { class: 'rc-emblem' }, el('input', { type: 'radio', name: 'emblem', value: id, checked: id === now.emblem, 'aria-label': familiar(id)?.name || id }), emblemIcon(id, 44)));
    const global = el('input', { type: 'checkbox', checked: now.global });
    const read = () => ({ name: cleanName(name.value, RACE.name), emblem: sheet.content.querySelector('[name=emblem]:checked').value, global: global.checked });
    const save = () => {
      const card = read();
      if (!card.name) {
        say('Give yourself a name first.');
        return name.focus();
      }
      if (racer) {
        profile.update(player => changeRacer(player, card));
        return showBoards();
      }
      return busy(async () => {
        const { id, key } = await racing.join(card);
        const { given } = profile.update(player => joinRace(player, { id, key, ...card }), 'joining');
        showBoards(given);
      });
    };
    show(
      !racer && el('div', { class: 'rc-rivals', 'aria-hidden': 'true' }, [['owl', 'A friend', 21], ['cat', 'You', 18], ['moon', 'Anyone', 15]].map(([emblem, who, stars]) =>
        el('span', {}, emblemIcon(emblem, 46), el('b', {}, who), el('small', {}, icon('star'), String(stars))))),
      !racer && el('p', {}, 'Race real people! Win the most new stars this week, or the best score on the Weekly Moon: one board, the same for everybody. Both start again every Monday. Or fill a cauldron together with friends, and share its prizes.'),
      !racer && !gifted && el('div', { class: 'rc-gift' }, el('span', {}, 'A gift for joining'), rewardChips(fitReward(profile.player, RACE.gift))),
      el('label', { class: 'rc-field' }, 'Your race name', name),
      el('div', { class: 'rc-emblems', role: 'radiogroup', 'aria-label': 'Your emblem' }, emblems),
      racer && el('p', { class: 'muted small' }, 'Every familiar you buy can be your emblem too.'),
      el('label', { class: 'toggle' }, 'Show me to everyone', global),
      el('p', { class: 'muted small' }, 'Other players see this name, your emblem, level and stars. Choose a nickname, not your full name. With the switch off, only your circles see you. They also see how many pieces you gather. Leaving the race deletes it all.'),
      racer && button('Leave the race', confirmLeave, { class: 'button rc-quiet' }),
    );
    sheet.setActions([
      { label: racer ? 'Save' : 'Join the race', primary: true, stays: true, run: save },
      racer ? { label: 'Back', stays: true, run: () => showBoards() } : { label: 'Not now' },
    ]);
  }

  function confirmLeave() {
    show(el('p', {}, 'Your name and scores come off every board, and any circle you made is deleted. Your levels, stars and stardust stay as they are.'));
    sheet.setActions([
      { label: 'Stay in the race', primary: true, stays: true, run: () => showBoards() },
      { label: 'Leave the race', stays: true, run: () => busy(async () => {
        await racing.leave();
        profile.update(leaveRace);
        sheet.close();
      }) },
    ]);
  }

  function showCharms(circles) {
    const send = (friend, what) => busy(async () => {
      await racing.sendCharm(friend, what);
      profile.update(player => sendCharm(player, what)); // only once the server has it
      app.sound.reward();
    }).then(() => sender.show());
    const act = (route, body) => busy(async () => showCharms(await racing.circles(route, body)));
    const sender = charmSender(app, { circles, send, act, say });
    show(sender.nodes);
    sheet.setActions([{ label: 'Back', primary: true, stays: true, run: () => showBoards() }]);
  }

  // ---- The boards ----
  function showBoards(given = null) {
    const { player } = profile, { now } = readClock(), value = contest.value(player, now), together = !!contest.board;
    const list = el('div', { class: 'rc-list' }, el('p', { class: 'muted' }, 'Reading the stars…'));
    const choice = (label, isOn, choose) => button(label, () => {
      choose();
      showBoards();
    }, { class: 'rc-tab', 'aria-pressed': String(isOn) });
    const view = (id, label) => choice(label, tab === id, () => { tab = id; });
    const play = () => {
      sheet.close();
      app.playWeekly();
    };
    show(
      given && el('div', { class: 'rc-gift' }, el('span', {}, 'Welcome! Your gift'), rewardChips(given)),
      el('div', { class: 'rc-contests' }, CONTESTS.map(one => choice(one.name, one === contest, () => { contest = one; }))),
      el('div', { class: 'rc-week' }, el('span', { class: 'rc-mine' }, icon(contest.mark), el('b', {}, value.toLocaleString())),
        el('span', {}, el('b', {}, contest.mine(value)), el('small', {}, `Ends in ${timeLeft(untilNextWeek(now))}`))),
      contest.id === 'weekly' && el('div', { class: 'rc-play' }, el('p', { class: 'small' }, 'One board, the same for everybody. It costs no life, and only your best score counts.'),
        button(value ? 'Play it again' : 'Play this week’s moon', play, { class: 'button primary' })),
      together && el('p', { class: 'small' }, `Every piece you gather in a level goes into the cauldron of each circle you are in. At each mark there is a prize for everyone who gathered ${BREW.share} or more.`),
      !together && el('div', { class: 'rc-tabs' }, view('circles', 'My circles'), view('everyone', 'Everyone')),
      list,
    );
    sheet.setActions([{ label: 'My race card', stays: true, run: showCard }, { label: 'Close' }]);
    const mine = turn;
    const inCircles = circles => [charmsBox(app), racing.canSendCharms() && button('Send a charm to a friend', () => showCharms(circles), { class: 'button ch-open' }), together && brewPrize(app), ...circleList({ circles, contest, act, say })].filter(Boolean);
    const fill = async () => {
      const parts = tab === 'circles' || together ? inCircles((await Promise.all([racing.circles(), racing.findCharms()]))[0]) : everyone(await racing.everyone(contest.what));
      if (mine === turn) list.replaceChildren(...parts);
    };
    fill().catch(error => {
      if (mine !== turn) return;
      if (error.code === 'unknown_racer') showCard();
      else list.replaceChildren();
      say(problem(error));
      if (!error.code) throw error;
    });
    // A change to a circle: shows them all as they are after it.
    function act(route, body) {
      return busy(async () => {
        const circles = await racing.circles(route, body);
        if (mine === turn) list.replaceChildren(...inCircles(circles));
        say('');
      });
    }
  }

  // The best fifty, and this player below them if they are further down.
  function everyone({ top, you, racers }) {
    const { racer } = profile.player.race;
    if (!top.length) return [el('p', {}, contest.empty)];
    let rank = 0;
    const people = top.map((person, i) => {
      if (!i || person.value < top[i - 1].value) rank = i + 1; // the same value shares a place
      return { ...person, rank };
    });
    const listed = people.some(person => person.you);
    return [
      boardRows(people, contest.mark),
      !listed && you.rank && boardRows([{ ...racer, level: profile.player.unlocked, value: you.value, rank: you.rank, you: true }], contest.mark),
      !racer.global && el('p', { class: 'muted small' }, 'You are hidden here. Your race card has the switch.'),
      el('p', { class: 'muted small' }, `${racers} ${racers === 1 ? 'person is' : 'people are'} racing this week.`),
    ].filter(Boolean);
  }

  if (!profile.player.race.asked) profile.update(raceAsked);
  if (profile.player.race.racer) showBoards();
  else showCard();
}
