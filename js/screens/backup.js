// Moving progress between addresses and devices: a code that holds all of it,
// and somewhere to put one from elsewhere.
import { totalStars } from '../economy/player.js';
import { fromCode, toCode } from '../services/backup.js';
import { button, el } from '../view/dom.js';
import { icon } from '../view/icons.js';
import { openSheet } from './sheet.js';

const REFUSED = {
  damaged: 'That isn’t a whole backup code. Copy all of it, and paste it here again.',
  newer: 'That code comes from a newer version of the game. Close this one, open it again with a connection, and try once more.',
  unsaved: 'This browser isn’t letting the game save anything, so the code can’t be used here.',
};

async function copy(field) {
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch { // refused, or plain http on a home network
    field.select();
    return document.execCommand('copy');
  }
}

const progress = (heading, player) => el('div', { class: 'bk-progress' },
  el('small', {}, heading), el('b', {}, `Level ${player.unlocked}`),
  el('span', {}, icon('star'), totalStars(player).toLocaleString()), el('span', {}, icon('stardust'), player.stardust.toLocaleString()));

function confirm({ profile, restart }, arriving, refuse) {
  openSheet({
    title: 'Replace your progress?',
    body: [
      el('div', { class: 'bk-both' }, progress('Here now', profile.player), progress('In the code', arriving)),
      el('p', {}, 'The game here will carry on from the code, in place of what it has now.'),
    ],
    actions: [
      { label: 'Use the code', primary: true, run: () => (profile.replace(arriving) ? restart() : refuse('unsaved')) },
      { label: 'Keep what’s here' },
    ],
  });
}

export async function openBackup(app) {
  const { profile, storage } = app, time = profile.refresh(), { player } = profile;
  const code = el('textarea', { class: 'bk-code', id: 'backupCode', rows: 3, readonly: true, spellcheck: 'false', 'aria-label': 'Your backup code' }, await toCode(storage.pack(player)));
  const pasted = el('textarea', { class: 'bk-code', id: 'pastedCode', rows: 3, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', placeholder: 'Paste a code here', 'aria-label': 'A backup code to use' });
  const said = el('p', { class: 'bk-said', role: 'alert' }), refuse = why => { said.textContent = REFUSED[why]; };

  const copying = button('Copy the code', async () => {
    copying.textContent = await copy(code) ? 'Copied ✓' : 'Press and hold the code to copy it';
  }, { class: 'button primary', autofocus: true });

  async function use() {
    said.textContent = '';
    try {
      confirm(app, storage.unpack(await fromCode(pasted.value), time), refuse);
    } catch (error) {
      if (!REFUSED[error.code]) throw error;
      refuse(error.code);
    }
  }

  openSheet({
    title: 'Back up your progress', className: 'backup',
    body: [
      el('p', {}, 'This code holds all your progress as it is now. Keep it as a backup, or use it to carry on at another address or on another device.'),
      code, copying,
      el('p', { class: 'muted small' }, 'The copies don’t stay in step, so carry on in just one of them.', player.race.racer && ' Keep the code to yourself: whoever has it can race as you.'),
      el('h3', {}, 'Have a code?'),
      pasted, said, button('Use this code', use),
    ],
    actions: [{ label: 'Close' }],
  });
}
