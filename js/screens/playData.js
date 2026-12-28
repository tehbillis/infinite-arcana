// The notice about anonymous play data, shown once before any is collected.
import { el } from '../view/dom.js';
import { openSheet } from './sheet.js';

export const PLAY_DATA_WORDS = 'How levels go, how stardust is earned and spent, which parts of the game are used, and any errors. It goes under a random number, never with your name, email or location. If you join Multiplayer, that number is linked to your race name while you are in it.';

export function tellAboutPlayData({ playData }) {
  openSheet({
    title: 'Helping to tune the game',
    mustChoose: true,
    body: [el('p', {}, 'The game would like to send anonymous play data, so that levels can be made fairer.'), el('p', { class: 'muted small' }, PLAY_DATA_WORDS), el('p', { class: 'muted small' }, 'You can change this any time in Settings. Turning it off also deletes what was sent.')],
    actions: [{ label: 'That’s fine', primary: true, run: () => playData.set(true) }, { label: 'No thanks', run: () => playData.set(false) }],
  });
}
