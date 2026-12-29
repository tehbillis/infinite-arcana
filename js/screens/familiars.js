// The familiar shop: every familiar in the player's own theme. Tapping one
// opens it, to buy, or to choose where it is shown.
import { FAMILIARS, FAMILIAR_GROUPS, buyFamiliar, chooseFamiliar, familiar, familiarToShow, ownsFamiliar } from '../economy/familiars.js';
import { changeRacer } from '../economy/race.js';
import { artIcon } from '../view/artIcon.js';
import { roomPicture } from '../view/card.js';
import { button, el, sure } from '../view/dom.js';
import { price } from './rewards.js';
import { openSheet } from './sheet.js';

const TILE = 74, WIDE = 300; // CSS pixels
const RARITIES = { friend: 'Friend', rare: 'Rare', legend: 'Legendary' };
const HOME = { id: null, name: 'Cat and owl', words: 'Your first friends. The owl comes out for a Full Moon.' }; // those everyone has

const purse = player => el('p', { class: 'fm-purse' }, 'You have ', price(player.stardust.toLocaleString()));

export function openFamiliars({ profile, sound }) {
  const body = el('div', {});
  const isTheirs = id => id === null || ownsFamiliar(profile.player, id);

  function tile({ id, name, rarity = 'friend', price: cost }) {
    const theirs = isTheirs(id), chosen = theirs && profile.player.familiars.chosen === id, said = chosen ? 'with you' : theirs ? 'yours' : `${cost} stardust`;
    return el('button', { type: 'button', class: `fm-tile ${rarity}${theirs ? ' theirs' : ''}${chosen ? ' chosen' : ''}`, 'data-familiar': id || 'home', 'aria-label': `${name}, ${said}`, onclick: () => open(id ? familiar(id) : HOME) },
      el('span', { class: 'fm-art' }, id ? artIcon({ familiar: id }, TILE) : [artIcon({ familiar: 'cat' }, TILE * 0.62), artIcon({ familiar: 'owl' }, TILE * 0.62)]),
      el('b', {}, name), el('span', { class: 'fm-tag' }, theirs ? (chosen ? 'With you ✓' : 'Yours') : price(cost.toLocaleString())));
  }

  function show() {
    const { owned } = profile.player.familiars, mine = FAMILIARS.filter(({ id }) => owned.includes(id));
    const group = (name, list) => el('section', { class: 'fm-group' }, el('h3', {}, name), el('div', { class: 'fm-tiles' }, list.map(tile)));
    body.replaceChildren(purse(profile.player), el('p', { class: 'muted small' }, 'A familiar celebrates your wins with you, and can be your emblem in Multiplayer.'),
      group('Yours', [HOME, ...mine]), ...FAMILIAR_GROUPS.map(({ name, familiars }) => group(name, familiars.filter(({ id }) => !owned.includes(id)))).filter(section => section.querySelector('.fm-tile')));
  }

  function open(one) {
    const { id, name, rarity, words, price: cost } = one, about = el('div', {});
    const change = (act, reason) => {
      profile.update(act, reason);
      show();
      describe();
    };
    const choice = (label, on, act) => button([label, el('small', {}, on ? 'Chosen ✓' : 'Tap to choose')], act, { class: `button${on ? ' on' : ''}`, 'aria-pressed': String(on) });

    function describe() {
      const { player } = profile, { racer } = player.race, theirs = isTheirs(id), short = cost - player.stardust;
      const buy = () => {
        change(now => buyFamiliar(now, id), `familiar-${id}`);
        sound.reward();
      };
      about.replaceChildren(...[
        rarity && el('p', { class: `fm-rarity ${rarity}` }, RARITIES[rarity]), el('p', {}, words),
        !theirs && purse(player),
        !theirs && (short > 0 ? button([price(cost.toLocaleString()), el('small', {}, `${short.toLocaleString()} short`)], null, { disabled: true, 'aria-label': `${name}: ${cost} stardust, ${short} short` })
        : sure(['Buy for ', price(cost.toLocaleString())], 'Buy it?', buy, { class: 'button primary', 'aria-label': `Buy ${name} for ${cost} stardust` })),
        theirs && el('div', { class: 'fm-uses' }, choice('Victory screen', player.familiars.chosen === id, () => change(now => chooseFamiliar(now, id), 'familiar')),
          racer && id && choice('Multiplayer picture', racer.emblem === id, () => change(now => changeRacer(now, { emblem: id }), 'emblem'))),
      ].filter(Boolean));
    }
    describe();
    const shown = id ? [{ familiar: id }] : [{ familiar: 'cat' }, { familiar: 'owl' }];
    openSheet({ title: name, className: 'fm-one', body: [roomPicture('amber', shown, { wide: WIDE, size: id ? 56 : 44, y: 54 }), about], actions: [{ label: 'Done' }] });
  }

  show();
  openSheet({ title: 'Familiars', className: 'familiars', body: [body], actions: [{ label: 'Done', primary: true }] });
}

// The way in from home: whoever is with the player.
export const companion = player => artIcon({ familiar: familiarToShow(player) }, 40);
