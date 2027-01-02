// Sound, music, vibration, move hints and lessons, and the player's own record of play.
import { button, el } from '../view/dom.js';
import { isInstalled } from '../services/install.js';
import { openBackup } from './backup.js';
import { openHowToPlay } from './howToPlay.js';
import { openInstall } from './install.js';
import { openMarket } from './market.js';
import { PLAY_DATA_WORDS } from './playData.js';
import { openSheet } from './sheet.js';

const TOGGLES = [['sound', 'Sound'], ['music', 'Music'], ['haptics', 'Vibration'], ['hints', 'Move hints'], ['lessons', 'Lessons']];

export function applySettings({ sound, haptics }, settings) {
  sound.setSound(settings.sound);
  sound.setMusic(settings.music);
  haptics.enabled = settings.haptics;
}

function saveFile(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // after the browser has taken it
}

export function openSettings(app) {
  const { profile, storage, playData, racing } = app;
  const toggles = TOGGLES.map(([id, label]) => el('label', { class: 'toggle' }, label, el('input', {
    type: 'checkbox', name: id, checked: profile.player.settings[id],
    onchange({ target }) {
      profile.update(player => ({ ...player, settings: { ...player.settings, [id]: target.checked } }));
      applySettings(app, profile.player.settings);
    },
  })));
  const sheet = openSheet({
    title: 'Settings',
    className: 'settings',
    body: [
      ...toggles,
      racing.hasServer() && el('label', { class: 'toggle' }, 'Send anonymous play data', el('input', { type: 'checkbox', name: 'playData', checked: playData.isOn(), onchange: ({ target }) => playData.set(target.checked) })),
      racing.hasServer() && el('p', { class: 'muted small' }, `${PLAY_DATA_WORDS} Turning it off also deletes what was sent.`),
      button('Choose your pieces', () => {
        sheet.close();
        openMarket(app, 'themes');
      }),
      button('How to play', () => {
        sheet.close();
        openHowToPlay(app);
      }),
      !isInstalled() && button('Install the game', () => {
        sheet.close();
        openInstall();
      }),
      button('Back up or move your progress', () => {
        sheet.close();
        openBackup(app);
      }),
      button('Save my play data', () => saveFile('infinite-arcana-play.json', storage.attempts())),
      el('p', { class: 'muted small' }, 'Downloads a list of the levels you have tried and how they went, for you to keep or share.'),
    ].filter(Boolean),
    actions: [{ label: 'Close' }],
  });
}
