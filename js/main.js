// Starts the game. `?seed=7` deals a particular board, for tests and bug reports.
import { createHaptics } from './services/haptics.js';
import { createSound } from './services/audio.js';
import { startPlayScreen } from './screens/play.js';

const sound = createSound(), haptics = createHaptics();
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.unlock());
document.addEventListener('visibilitychange', () => sound.setHidden(document.hidden));

const seed = new URLSearchParams(location.search).get('seed');
await document.fonts.load('20px "IM Fell English SC"').catch(() => {}); // the fallback font will do
startPlayScreen({ sound, haptics, firstSeed: seed === null ? null : Number(seed) });
