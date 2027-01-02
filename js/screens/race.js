// Multiplayer: joining, the card others see, and the way into the valley
// (js/screens/valley.js), where the rest of it is.
import { RACE } from '../config.js';
import { sendCharm } from '../economy/charms.js';
import { hiddenPeople, showEverybody } from '../economy/duel.js';
import { familiar } from '../economy/familiars.js';
import { changeRacer, cleanName, joinRace, keepInvite, leaveRace, raceAsked } from '../economy/race.js';
import { fitReward } from '../economy/wallet.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { charmSender } from './charms.js';
import { FREE_EMBLEMS, emblemIcon } from './raceBoard.js';
import { rewardChips } from './rewards.js';
import { openSheet } from './sheet.js';
import { createValley } from './valley.js';

const PROBLEMS = {
  offline: 'The valley can’t be reached just now. Your stars are still counted, and go up when it can.',
  slow_down: 'That was a lot at once. Try again in a minute.',
  bad_name: 'That name has symbols the game can’t show.',
  bad_code: 'A code is six letters and numbers.',
  no_circle: 'No group has that code. Check it with your friend.',
  circle_full: 'That group is full.',
  too_many_circles: 'You are in as many groups as you can be. Leave one first.',
  already_sent: 'You have sent them a charm today. Tomorrow you can send another.',
  not_friends: 'You are no longer in a group together.',
  removed: 'The owner removed you from that group.',
  unknown_racer: 'Your place here is gone. You can join again.',
  no_rival: 'They can’t be dueled any more. Choose someone else.',
};
const TRY_LATER = ['offline', 'slow_down', 'unknown_racer']; // a friend's link is kept through these
const problem = ({ code }) => PROBLEMS[code] || 'Something went wrong. Try again in a moment.';

// where: the part of the valley to open on.
export function openRace(app, where = 'group') {
  const { profile, racing } = app;
  const said = el('p', { class: 'rc-said', role: 'status' });
  const sheet = openSheet({ title: 'Multiplayer', className: 'race' });

  // inValley: the sheet keeps its height, and each place scrolls by itself.
  const show = (parts, inValley = false) => {
    said.textContent = '';
    sheet.content.parentElement.classList.toggle('in-valley', inValley);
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
    const name = el('input', { type: 'text', id: 'raceName', maxlength: RACE.name, value: now.name, autocomplete: 'off', spellcheck: 'false', placeholder: 'What others call you' });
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
        return valley.open();
      }
      return busy(async () => {
        const { id, key } = await racing.join(card);
        const { given } = profile.update(player => joinRace(player, { id, key, ...card }), 'joining');
        await enter(given);
      });
    };
    show([
      !racer && !group && el('div', { class: 'rc-rivals', 'aria-hidden': 'true' }, [['owl', 'A friend', 21], ['cat', 'You', 18], ['moon', 'Anyone', 15]].map(([emblem, who, stars]) =>
        el('span', {}, emblemIcon(emblem, 46), el('b', {}, who), el('small', {}, icon('star'), String(stars))))),
      !racer && !group && el('p', {}, 'Play with real people! Sit round a fire with your friends, see how everyone is doing, and duel anyone on the week’s puzzle: one board, the same for everybody.'),
      !racer && group && [el('p', {}, 'A friend invites you to play in their group'), el('h3', { class: 'vl-head' }, group.name), el('p', {}, 'Tell them who you are, and you’re in.')],
      !racer && !gifted && el('div', { class: 'rc-gift' }, el('span', {}, 'A gift for joining'), rewardChips(fitReward(profile.player, RACE.gift))),
      el('label', { class: 'rc-field' }, 'Your name', name),
      el('div', { class: 'rc-emblems', role: 'radiogroup', 'aria-label': 'Your picture' }, emblems),
      racer && el('p', { class: 'muted small' }, 'Every familiar you buy can be your picture too.'),
      el('label', { class: 'toggle' }, 'Let everyone see my stats', global),
      el('p', { class: 'muted small' }, 'Other players see this name, your picture, level, stars and puzzle score. Choose a nickname, not your full name. With the switch off, only your groups see you, and only they can duel you. Your groups also see how many pieces you gather. Leaving deletes it all.'),
      racer && hiddenPeople(profile.player).length > 0 && button('Show the people I hid', ({ target }) => {
        profile.update(showEverybody);
        target.replaceWith(el('p', { class: 'small' }, 'You will see them again.'));
      }, { class: 'button rc-quiet' }),
      racer && button('Leave Multiplayer', confirmLeave, { class: 'button rc-quiet' }),
    ]);
    sheet.setActions([
      { label: racer ? 'Save' : 'Join in', primary: true, stays: true, run: save },
      racer ? { label: 'Back', back: true, stays: true, run: () => valley.draw() } : { label: 'Not now' },
    ]);
  }

  function confirmLeave() {
    show([el('p', {}, 'Your name and scores come off every board, and any group you made is deleted. Your levels, stars and stardust stay as they are.')]);
    sheet.setActions([
      { label: 'Stay', primary: true, back: true, stays: true, run: () => valley.draw() },
      { label: 'Leave', stays: true, run: () => busy(async () => {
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
    sheet.setActions([{ label: 'Back', primary: true, back: true, stays: true, run: () => valley.open() }]);
  }

  // ---- Into the valley ----
  const valley = createValley({ app, show, say, busy, showCard, showCharms, close: sheet.close, setActions: sheet.setActions, failed(error) {
    say(problem(error));
    if (!error.code) throw error;
  } });
  // given: the gift for joining. Anyone with a friend's code goes into their
  // group first, and someone who has never played goes on to the tutorial.
  async function enter(given = null) {
    let joined = null, failed = null;
    const { invite: code } = profile.player.race;
    if (code) {
      try {
        joined = (await racing.circles('circle_join', { code })).find(circle => circle.code === code);
      } catch (error) {
        failed = error;
      }
      if (failed?.code === 'unknown_racer') {
        showCard();
        return say(problem(failed));
      }
      if (!TRY_LATER.includes(failed?.code)) profile.update(player => keepInvite(player, null));
      if (!sheet.content.isConnected) return;
      if (isNew) return joined ? startPlaying() : showSorry(failed);
    }
    const welcome = (joined || given) && el('div', { class: 'rc-gift' }, el('span', {}, joined ? `You are in ${joined.name}!` : 'Welcome! Your gift'), given && rewardChips(given));
    await valley.open(joined ? 'group' : where, welcome, joined?.id);
    if (failed) say(problem(failed));
  }
  function startPlaying() {
    sheet.close();
    app.playLevel(profile.player.unlocked);
  }
  function showSorry(error) {
    show([el('p', {}, problem(error)), el('p', {}, 'You can still play, and join with a new link from your friend whenever you like.')]);
    sheet.setActions([{ label: 'Play', primary: true, stays: true, run: startPlaying }]);
  }

  // Someone without a card fills it in on the way: their friends need a name to know them by.
  async function meetInvite(code) {
    show([el('p', { class: 'muted' }, 'Reading the stars…')]);
    let failed = null;
    try {
      group = await racing.peek(code);
    } catch (error) {
      failed = error;
      if (!TRY_LATER.includes(error.code)) profile.update(player => keepInvite(player, null));
    }
    if (!sheet.content.isConnected) return;
    if (failed && isNew && !TRY_LATER.includes(failed.code)) return showSorry(failed);
    showCard();
    if (failed) say(problem(failed));
  }

  let group = null; // the one a friend's link leads to: { name, members }
  const { player } = profile, { asked, invite, racer } = player.race;
  const isNew = player.unlocked === 1 && !player.lessons.length && !player.current;
  if (!asked) profile.update(raceAsked);
  if (racer) enter();
  else if (invite) meetInvite(invite);
  else showCard();
}
