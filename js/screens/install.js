// Putting the game on the home screen: the browser's own question where there
// is one, and the steps to take where there isn't.
import { canOffer, isApple, offerInstall } from '../services/install.js';
import { el } from '../view/dom.js';
import { openSheet } from './sheet.js';

const APPLE = ['Tap the Share button: the square with an arrow.', 'Scroll down and tap “Add to Home Screen”.', 'Tap “Add”.'];
const OTHER = ['Open your browser’s menu.', 'Choose “Install app” or “Add to Home screen”.', 'Confirm, and look for the golden infinity.'];

export async function openInstall() {
  if (canOffer()) {
    if (await offerInstall()) openSheet({ title: 'Installed', body: el('p', {}, 'Look for the golden infinity on your home screen. It can take a moment to appear.'), actions: [{ label: 'Lovely', primary: true }] });
    return;
  }
  openSheet({
    title: 'Install the game',
    body: [
      el('p', {}, 'It opens full screen, and plays without a connection.'),
      el('ol', { class: 'steps' }, (isApple() ? APPLE : OTHER).map(step => el('li', {}, step))),
      isApple() && el('p', { class: 'muted small' }, 'On an iPhone or iPad the installed game keeps its own progress, so it starts from level 1. To bring yours along, copy a backup code from Settings first.'),
    ].filter(Boolean),
    actions: [{ label: 'Got it', primary: true }],
  });
}
