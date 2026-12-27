// Starts the game and moves between its two screens.
import { beginLevel, isUnderway } from './economy/journey.js';
import { canPlay } from './economy/lives.js';
import { createProfile } from './profile.js';
import { createHome } from './screens/home.js';
import { openLives } from './screens/lives.js';
import { createPlayScreen } from './screens/play.js';
import { applySettings } from './screens/settings.js';
import { createSound } from './services/audio.js';
import { readClock } from './services/clock.js';
import { createHaptics } from './services/haptics.js';
import { openStorage } from './services/storage.js';

// Not crypto.randomUUID, which is missing over plain http on a home network.
const newId = () => [...crypto.getRandomValues(new Uint32Array(3))].map(n => n.toString(36)).join('');

// Even reaching for localStorage throws where it is blocked.
const deviceStore = { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) };

const storage = openStorage(deviceStore, newId);
const profile = createProfile(storage, readClock);
const app = { storage, profile, sound: createSound(), haptics: createHaptics(), playLevel, goHome };

await document.fonts.load('20px "IM Fell English SC"').catch(() => {}); // the fallback font will do
const home = createHome(app), playScreen = createPlayScreen(app);
document.body.append(home.root, playScreen.root);
applySettings(app, profile.player.settings);

function goHome() {
  playScreen.hide();
  home.open();
}

function playLevel(n) {
  profile.refresh();
  if (!canPlay(profile.player, n)) {
    goHome();
    return openLives(app, () => playLevel(n));
  }
  const { gifts } = profile.update(player => beginLevel(player, n));
  home.hide();
  playScreen.open(gifts);
}

// Pick up a level left part way. If the rules have changed since and it can't
// be replayed, let it go without costing a life.
function resume() {
  if (!isUnderway(profile.player)) return goHome();
  try {
    playScreen.open();
  } catch (error) {
    console.warn('The level in play could not be picked up again.', error);
    profile.update(player => ({ ...player, current: null }));
    goHome();
  }
}

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => app.sound.unlock());
document.addEventListener('visibilitychange', () => app.sound.setHidden(document.hidden));
document.addEventListener('click', event => event.target.closest('button') && app.sound.click());

resume();
