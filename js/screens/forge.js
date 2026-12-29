// The Moon Forge: choose what a level holds, see the board, and have the bot say
// how hard it is. Anything left on Surprise is chosen by the dice.
import { FORGE } from '../config.js';
import { bestForged, isKept, keepForged, letForgedGo } from '../economy/forge.js';
import { BLOCKERS, CODE_LENGTHS, COLOURS, DIFFICULTIES, GOALS, NEEDS, WAYS, decide, forgedLevel, fromCode, goTogether, isFair, nameOf, newAim, newBoard, tidyCode, toCode } from '../levels/forge.js';
import { opensAt } from '../levels/introductions.js';
import { startLevel } from '../levels/startLevel.js';
import { bottle } from '../view/art/bottles.js';
import { artIcon } from '../view/artIcon.js';
import { createBoardView } from '../view/boardView.js';
import { button, el, painted } from '../view/dom.js';
import { createEffects } from '../view/effects.js';
import { icon } from '../view/icons.js';
import { readTheme } from '../view/theme.js';
import { challenge, firstWinPay } from './forged.js';
import { goalText } from './goals.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const BLURBS = ['Calm and kind', 'A fair test', 'Few moves, more trouble', 'For the bold'];
const WAY_WORDS = { falling: 'Falling', flowing: 'Flowing', mirrors: 'Mirrors', tide: 'Tide' };
const GOAL_WORDS = { collect: 'Gather', seals: 'Wax seals', familiars: 'Familiars', ghosts: 'Ghosts' };
const BLOCKER_WORDS = { tombstone: 'Tombstones', thorns: 'Thorns', shell: 'Crystal shells', nightshade: 'Nightshade', lantern: 'Lanterns', ghost: 'Ghosts', gate: 'Moon gates', pot: 'Bubbling pots' };
const NOTHING_CHOSEN = { difficulty: 1, way: null, goal: null, colours: null, blockers: null };
const BOARD_ICON = 26, SLOW_TYPING = 1500; // ms

let last = null; // { choices, code }, so that the Forge is as it was left

const spaced = code => `${code.slice(0, 4)} ${code.slice(4)}`;
const odds = wins => (wins >= 0.95 ? 'Nearly everyone wins' : `About ${Math.max(1, Math.round(wins * 10))} in 10 win`);

// code, beat: a level to show, and a friend's score on it.
export function openForge(app, { code: given = null, beat: toBeat = 0 } = {}) {
  const { profile, levelMaker } = app, has = id => profile.player.unlocked >= opensAt(id);
  let choices, code, beat = 0, tuning = null, waiting = null, typing = null;

  const said = el('p', { class: 'fg-said', role: 'status' }), say = text => { said.textContent = text; };
  const name = el('h3', { class: 'fg-name' }), facts = el('ul', { class: 'fg-facts' }), verdict = el('p', { class: 'fg-verdict', id: 'forgeVerdict', role: 'status' });
  const canvas = el('canvas', { class: 'fg-board', id: 'forgeBoard', role: 'img', 'aria-label': 'The board' });
  const typed = el('input', { type: 'text', id: 'forgeCode', maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'The level’s code' });
  const racks = el('div', { class: 'fg-racks' }), shelf = el('div', { class: 'fg-shelf' }), keep = el('span', {}), challenged = el('p', { class: 'fg-beat' });

  // ---- What is chosen ----

  // Everything asked for so far, with the parts named rolled again.
  function roll(...parts) {
    const wish = fromCode(code), fresh = decide(choices, has, Math.random);
    const next = { ...wish, difficulty: choices.difficulty, board: parts.includes('board') ? newBoard(Math.random) : wish.board, aim: parts.includes('aim') ? newAim(Math.random) : wish.aim };
    for (const part of ['way', 'goal', 'colours', 'blockers']) if (choices[part] !== null || parts.includes(part)) next[part] = fresh[part];
    show(toCode(next));
  }
  const ON_BOARD = ['board', 'way', 'blockers'], IN_GOAL = ['aim', 'goal', 'colours'];

  function choose(part, value) {
    choices = { ...choices, [part]: value };
    // The way pieces travel and the goal may not go together: then the other gives way.
    const other = { way: 'goal', goal: 'way' }[part], now = { ...fromCode(code), [part]: value };
    if (other && !goTogether(now.way, now.goal)) {
      choices[other] = null;
      return roll(part, other);
    }
    roll(...(part === 'difficulty' ? [...ON_BOARD, ...IN_GOAL].filter(one => one !== 'board' && one !== 'aim') : [part]));
  }

  // A level from a code: what it asks for is what is chosen.
  function take(from, friendScore = 0) {
    const { difficulty, way, goal, colours, blockers } = fromCode(from);
    choices = { difficulty, way, goal, colours, blockers };
    show(from, friendScore);
  }

  // ---- Showing it ----

  const vial = (label, isOn, onclick, { locked = null, className = '', ...props } = {}) =>
    button(locked ? [icon('lock'), el('small', {}, `Level ${locked}`)] : label, onclick, { class: `fg-vial ${className}`, 'aria-pressed': String(isOn), disabled: !!locked, ...props });
  const lockOn = id => (has(id) ? null : opensAt(id));
  const rack = (title, ...vials) => el('div', { class: 'fg-rack', role: 'group', 'aria-label': title }, el('b', {}, title), el('div', {}, vials.flat()));

  function showRacks() {
    const { difficulty, way, goal, colours, blockers } = choices, wish = fromCode(code);
    const toggled = type => (blockers || wish.blockers).includes(type) ? (blockers || wish.blockers).filter(one => one !== type) : [...(blockers || wish.blockers), type];
    racks.replaceChildren(
      el('div', { class: 'fg-potions', role: 'group', 'aria-label': 'Difficulty' }, DIFFICULTIES.map((label, i) => el('button', { type: 'button', class: 'fg-potion', 'aria-pressed': String(i === difficulty), onclick: () => choose('difficulty', i) },
        painted('span', '', bottle(i)), el('b', {}, label), el('small', {}, BLURBS[i])))),
      rack('Board', vial('Surprise', way === null, () => choose('way', null)), WAYS.map(id => vial(WAY_WORDS[id], way === id, () => choose('way', id), { locked: NEEDS[id] && lockOn(NEEDS[id]), 'aria-label': WAY_WORDS[id] }))),
      rack('Goal', vial('Surprise', goal === null, () => choose('goal', null)), GOALS.map(id => vial(GOAL_WORDS[id], goal === id, () => choose('goal', id), { locked: NEEDS[id] && lockOn(NEEDS[id]), 'aria-label': GOAL_WORDS[id] }))),
      rack('Colours', vial('Surprise', colours === null, () => choose('colours', null)), COLOURS.map(count => vial(String(count), colours === count, () => choose('colours', count), { 'aria-label': `${count} colours` }))),
      rack('Blockers', vial('Surprise', blockers === null, () => choose('blockers', null)), BLOCKERS.map(type => vial(artIcon({ blocker: type }, BOARD_ICON), !!blockers?.includes(type), () => choose('blockers', blockers === null ? [type] : toggled(type)), { locked: lockOn(type), className: 'picture', 'aria-label': BLOCKER_WORDS[type] })),
        vial('None', blockers?.length === 0, () => choose('blockers', []))),
    );
  }

  const view = createBoardView(canvas, readTheme(), createEffects());
  function showLevel() {
    const def = forgedLevel(code, tuning || {}), state = startLevel(def, 1), best = bestForged(profile.player, code), fair = !tuning || isFair(tuning);
    view.sync(state);
    view.draw();
    name.textContent = nameOf(code);
    facts.replaceChildren(...[
      ...state.goals.map(goal => goalText(goal, state)),
      tuning ? `in ${tuning.limit} moves` : 'in … moves',
      best ? `Your best: ${best.score.toLocaleString()}` : ['First win: ', price(`+${firstWinPay(def.difficulty)}`)],
      'Costs a life only if you lose',
    ].map(fact => el('li', {}, fact)));
    verdict.textContent = !tuning ? 'The stars are weighing it…' : fair ? odds(tuning.wins) : 'Too cruel: hardly anyone could win this. Roll again.';
    verdict.classList.toggle('cruel', !fair);
    keep.replaceChildren(isKept(profile.player, code) ? button('On your shelf ✓', () => shelve(letForgedGo), { class: 'fg-small', 'aria-pressed': 'true' }) : button('Keep it', () => shelve(keepForged), { class: 'fg-small', 'aria-pressed': 'false' }));
    sheet.setActions([
      { label: 'Play', primary: true, disabled: !tuning || !fair, run: () => app.playForged({ code, tuning, beat }) },
      { label: 'Close' },
    ]);
  }

  function showShelf() {
    const { kept } = profile.player.forge;
    shelf.replaceChildren(...(kept.length ? [el('h3', {}, 'Your shelf'), ...kept.map(one => {
      const best = bestForged(profile.player, one);
      return el('button', { type: 'button', class: 'fg-kept', onclick() {
        take(one);
        sheet.content.scrollTop = 0;
      } }, painted('span', '', bottle(fromCode(one).difficulty)), el('span', {}, el('b', {}, nameOf(one)), el('small', {}, best ? `Your best: ${best.score.toLocaleString()}` : 'Not won yet')));
    })] : []));
  }
  function shelve(change) {
    profile.update(player => change(player, code));
    showLevel();
    showShelf();
  }

  // The board shows at once. The bot plays it once the choosing has paused.
  function show(next, friendScore = 0) {
    const fresh = next !== code;
    code = next;
    beat = friendScore;
    last = { choices, code };
    typed.value = spaced(code);
    challenged.replaceChildren(...(beat ? ['A friend scored ', el('b', {}, beat.toLocaleString()), ' here. Beat it!'] : []));
    say('');
    if (fresh) tuning = null;
    showRacks();
    showLevel();
    clearTimeout(waiting);
    if (!tuning) waiting = setTimeout(weigh, FORGE.settle);
  }
  async function weigh() {
    const asked = code, result = await levelMaker.prepareForged(asked);
    if (asked !== code || !canvas.isConnected) return;
    tuning = result;
    showLevel();
  }

  typed.addEventListener('input', () => {
    const tidy = tidyCode(typed.value);
    clearTimeout(typing);
    say('');
    if (tidy.length < CODE_LENGTHS[0]) return;
    if (!fromCode(tidy)) { // another letter may be on its way
      typing = setTimeout(() => say('No level has that code. Check each letter.'), tidy.length < CODE_LENGTHS.at(-1) ? SLOW_TYPING : 0);
      return;
    }
    if (tidy !== code) take(tidy);
    typed.blur();
  });
  typed.addEventListener('blur', () => { typed.value = spaced(code); });

  const sheet = openSheet({
    title: 'The Moon Forge', className: 'forge', onClose: () => clearTimeout(waiting),
    body: [
      challenged,
      el('div', { class: 'fg-view' }, el('div', { class: 'fg-glass' }, canvas), el('div', { class: 'fg-words' }, name, verdict, facts)),
      el('div', { class: 'fg-dice three' }, button('🎲 New board', () => roll(...ON_BOARD), { class: 'fg-small' }), button('🎲 New goal', () => roll(...IN_GOAL), { class: 'fg-small' }), button('🎲 Both', () => roll(...ON_BOARD, ...IN_GOAL), { class: 'fg-small' })),
      racks,
      el('label', { class: 'fg-code' }, 'Code: type a friend’s here', typed),
      el('div', { class: 'fg-dice' }, keep, button('Challenge a friend', () => challenge(code, bestForged(profile.player, code)?.score, say), { class: 'fg-small' })),
      said, shelf,
    ],
  });
  if (given && fromCode(given)) take(given, toBeat);
  else {
    choices = last?.choices || NOTHING_CHOSEN;
    show(last?.code || toCode({ ...decide(choices, has, Math.random), board: newBoard(Math.random), aim: newAim(Math.random) }));
  }
  if (given && !fromCode(given)) say('That link’s level could not be read. Ask your friend to send it again.');
  showShelf();
}
