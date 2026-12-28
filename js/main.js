// Starts the game and moves between its three screens.
import { PROTECT_FROM } from './config.js';
import { beginLevel, isUnderway } from './economy/journey.js';
import { canPlay } from './economy/lives.js';
import { createProfile } from './profile.js';
import { TUTORIAL, isTutorial, learn, lessonsDue } from './levels/lessons.js';
import { campaignLevel } from './screens/campaign.js';
import { createHome } from './screens/home.js';
import { openHowToPlay } from './screens/howToPlay.js';
import { lessonKicker } from './screens/lessonCard.js';
import { openLives } from './screens/lives.js';
import { createPlayScreen } from './screens/play.js';
import { practiceBoard } from './screens/practice.js';
import { applySettings } from './screens/settings.js';
import { openSheet } from './screens/sheet.js';
import { createStarMap } from './screens/starMap.js';
import { weeklyMoon } from './screens/weekly.js';
import { createSound } from './services/audio.js';
import { readClock } from './services/clock.js';
import { createHaptics } from './services/haptics.js';
import { createLevelMaker } from './services/levelMaker.js';
import { keepForOffline } from './services/offline.js';
import { createRacing } from './services/racing.js';
import { openStorage, protectProgress } from './services/storage.js';
import { watchForUpdates } from './services/updates.js';
import { paints } from './view/art/cardArt.js';
import { charmPaints } from './view/charms/kit.js';
import { button, painted } from './view/dom.js';
import { useTheme } from './view/pieceArt.js';
import { createSky } from './view/sky.js';

// Not crypto.randomUUID, which is missing over plain http on a home network.
const newId = () => [...crypto.getRandomValues(new Uint32Array(3))].map(n => n.toString(36)).join('');

// Even reaching for localStorage throws where it is blocked.
const deviceStore = { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) };

const storage = openStorage(deviceStore, newId);
// Another open copy of the game has newer progress than this one, so this one
// starts again from the save. Out of sight, it waits until it is looked at.
const catchUp = () => document.hidden || location.reload();
const profile = createProfile(storage, readClock, catchUp);
const levelMaker = createLevelMaker();
const app = { storage, profile, sound: createSound(), haptics: createHaptics(), racing: createRacing(profile), playLevel, goHome, openMap, practise, playWeekly, restart: () => location.reload() };

useTheme(profile.player.theme);
await document.fonts.load('20px "IM Fell English SC"').catch(() => {}); // the fallback font will do
const home = createHome(app), playScreen = createPlayScreen(app), starMap = createStarMap(app);
document.body.append(painted('div', 'paints', paints + charmPaints), createSky(), home.root, starMap.root, playScreen.root);
applySettings(app, profile.player.settings);

function goHome() {
  playScreen.hide();
  starMap.hide();
  home.open();
  levelMaker.prepare(profile.player.unlocked);
}

function openMap() {
  home.hide();
  starMap.open();
}

async function playLevel(n) {
  profile.refresh();
  if (!canPlay(profile.player, n)) {
    goHome();
    return openLives(app, () => playLevel(n));
  }
  const due = lessonsDue(profile.player, n);
  if (due.length) return teach(due, n);
  const waiting = levelMaker.isMade(n) ? null : openSheet({ title: 'Reading the stars…', mustChoose: true });
  const tuning = await levelMaker.prepare(n);
  waiting?.close();
  const { gifts } = profile.update(player => beginLevel(player, n, tuning));
  home.hide();
  starMap.hide();
  playScreen.open(campaignLevel(app, gifts));
  levelMaker.prepare(n + 1); // while this one is being played
}

function openPractice(lesson, options) {
  home.hide();
  starMap.hide();
  playScreen.open(practiceBoard(lesson, { kicker: lessonKicker(lesson, TUTORIAL), ...options }));
}

// The lessons due before level n, one after another, and then the level.
function teach(due, n) {
  const [lesson] = due, goOn = met => () => {
    profile.update(player => learn(player, met));
    playLevel(n);
  };
  levelMaker.prepare(n); // while the lesson is being played
  openPractice(lesson, { skip: { label: isTutorial(lesson) ? 'Skip the tutorial' : 'Skip this lesson', run: goOn(due) }, onDone: goOn([lesson]), onLeave: goHome });
}

// A lesson played again, from How to Play.
function practise(lesson) {
  const goBack = () => {
    goHome();
    openHowToPlay(app);
  };
  openPractice(lesson, { skip: { label: 'Back', run: goBack }, onDone: goBack, onLeave: goBack });
}

function playWeekly() {
  home.hide();
  starMap.hide();
  playScreen.open(weeklyMoon(app));
}

// Pick up a level left part way. If the rules have changed since and it can't
// be replayed, let it go without costing a life.
function resume() {
  if (!isUnderway(profile.player)) return goHome();
  try {
    playScreen.open(campaignLevel(app));
    levelMaker.prepare(profile.player.current.n + 1);
  } catch (error) {
    console.warn('The level in play could not be picked up again.', error);
    profile.update(player => ({ ...player, current: null }));
    goHome();
  }
}

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => app.sound.unlock());
document.addEventListener('visibilitychange', () => {
  app.sound.setHidden(document.hidden);
  if (!document.hidden) profile.refresh();
});
addEventListener('storage', () => profile.refresh()); // another open copy has saved
document.addEventListener('click', event => event.target.closest('button') && app.sound.click());

resume();
keepForOffline();
// Shown on the menus only (css/home.css). Every file is asked for afresh on the way back in.
watchForUpdates(() => document.body.append(button('✨ New version ready: tap to update', app.restart, { class: 'button primary update-notice' })));
if (profile.player.unlocked >= PROTECT_FROM) protectProgress();
