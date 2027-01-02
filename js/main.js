// Starts the game and moves between its three screens.
import { FORGE, PROTECT_FROM } from './config.js';
import { keepForged } from './economy/forge.js';
import { keepInvite } from './economy/race.js';
import { beginLevel, isUnderway } from './economy/journey.js';
import { canPlay } from './economy/lives.js';
import { ownsTheme, themeToWear } from './economy/themes.js';
import { createProfile } from './profile.js';
import { fromCode as isForged } from './levels/forge.js';
import { TUTORIAL, learn, lessonsDue, skip, skipAll } from './levels/lessons.js';
import { campaignLevel } from './screens/campaign.js';
import { openForge } from './screens/forge.js';
import { forgedSession } from './screens/forged.js';
import { createHome } from './screens/home.js';
import { openHowToPlay } from './screens/howToPlay.js';
import { askToSkip, lessonKicker } from './screens/lessonCard.js';
import { openLives } from './screens/lives.js';
import { tellAboutPlayData } from './screens/playData.js';
import { createPlayScreen } from './screens/play.js';
import { practiceBoard } from './screens/practice.js';
import { applySettings } from './screens/settings.js';
import { goBackInSheet, openSheet, sheetIsOpen } from './screens/sheet.js';
import { openRace } from './screens/race.js';
import { createStarMap } from './screens/starMap.js';
import { offerTheme } from './screens/themes.js';
import { weeklyMoon } from './screens/weekly.js';
import { createSound } from './services/audio.js';
import { watchBack } from './services/back.js';
import { readClock } from './services/clock.js';
import { createHaptics } from './services/haptics.js';
import { createLevelMaker } from './services/levelMaker.js';
import { keepForOffline } from './services/offline.js';
import { createPlayData } from './services/playData.js';
import { createRacing } from './services/racing.js';
import { takeChallenge, takeInvite } from './services/share.js';
import { openStorage, protectProgress } from './services/storage.js';
import { watchForUpdates } from './services/updates.js';
import { paints } from './view/art/cardArt.js';
import { useDeckArt } from './view/deckArt.js';
import { charmPaints } from './view/charms/kit.js';
import { button, el, painted } from './view/dom.js';
import { themeOf, useTheme, wornTheme } from './view/pieceArt.js';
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
const levelMaker = createLevelMaker(), playData = createPlayData(profile, deviceStore);
const app = { storage, profile, sound: createSound(), haptics: createHaptics(), racing: createRacing(profile, playData.id), playData, levelMaker, playLevel, goHome, openMap, practise, playWeekly, playForged, restart: () => location.reload() };

useTheme(themeToWear(profile.player));
useDeckArt(profile.player.decks.shown);
await document.fonts.load('20px "IM Fell English SC"').catch(() => {}); // the fallback font will do
const home = createHome(app), playScreen = createPlayScreen(app), starMap = createStarMap(app);
document.body.append(painted('div', 'paints', paints + charmPaints), createSky(), home.root, starMap.root, playScreen.root);
applySettings(app, profile.player.settings);

let challenge = null, invited = false; // from a friend's link, until there is a moment to show it

// A level has ended, and with it the try of a theme. Takes it off, and returns
// its id if there is one to offer. The level itself was drawn in it to the last.
function endedTry() {
  const worn = wornTheme(), own = themeOf(themeToWear(profile.player)).id;
  useTheme(own);
  return worn !== own && !ownsTheme(profile.player, worn) ? worn : null;
}

function goHome() {
  const tried = endedTry();
  playScreen.hide();
  starMap.hide();
  home.open();
  levelMaker.prepare(profile.player.unlocked);
  if (tried) offerTheme(app, tried);
  else if (challenge) meetChallenge();
  else if (invited) meetInvite();
  else if (playData.mustTell()) tellAboutPlayData(app);
}

function openMap() {
  home.hide();
  starMap.open();
}

async function playLevel(n) {
  profile.refresh();
  if (isUnderway(profile.player)) return resume(); // left beneath a friend's invitation
  const tried = endedTry();
  if (tried) return offerTheme(app, tried, () => playLevel(n));
  if (!canPlay(profile.player, n)) {
    goHome();
    return openLives(app, () => playLevel(n));
  }
  const due = lessonsDue(profile.player, n);
  if (due.length && profile.player.settings.lessons) return teach(due[0], n);
  if (due.length) profile.update(player => learn(player, due)); // so that they can be practised from How to Play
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

// A lesson due before level n, and then whatever is next: another, or the level.
function teach(lesson, n) {
  const goOn = change => () => {
    profile.update(change);
    playLevel(n);
  };
  const ask = () => askToSkip({ onOne: goOn(player => skip(player, lesson)), onAll: goOn(skipAll) });
  levelMaker.prepare(n); // while the lesson is being played
  openPractice(lesson, { skip: { label: 'Skip', run: ask }, onDone: goOn(player => learn(player, [lesson])), onLeave: goHome });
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
  playData.used('weekly');
  home.hide();
  starMap.hide();
  playScreen.open(weeklyMoon(app));
}

// A level from the Moon Forge: { code, tuning, beat }.
function playForged(forged) {
  profile.refresh();
  if (!profile.player.lives) {
    goHome();
    return openLives(app, () => playForged(forged));
  }
  playData.used('forged');
  home.hide();
  starMap.hide();
  playScreen.open(forgedSession(app, forged));
}

// Someone still learning the game keeps it for later.
function meetChallenge() {
  const met = challenge;
  challenge = null;
  if (profile.player.unlocked >= FORGE.challengesFrom) return openForge(app, met);
  if (isForged(met.code)) profile.update(player => keepForged(player, met.code));
  openSheet({ title: 'A challenge from a friend', body: [el('p', {}, `It is waiting for you in the Moon Forge, which opens at level ${FORGE.from}. Win your first ${FORGE.challengesFrom - 1} levels and their link will work at once.`)], actions: [{ label: 'Lovely', primary: true }] });
}
// Into a friend's group: over a level in play if need be, which waits beneath.
function meetInvite() {
  invited = false;
  if (app.racing.hasServer()) openRace(app);
}
function takeLinks() {
  challenge = takeChallenge() || challenge;
  const code = takeInvite();
  if (!code) return;
  invited = true;
  profile.update(player => keepInvite(player, code));
}
function lookForLinks() {
  takeLinks();
  if (sheetIsOpen()) return;
  if (invited) meetInvite();
  else if (challenge && !home.root.hidden) meetChallenge();
}

// Pick up a level left part way. If the rules have changed since and it can't
// be replayed, let it go without costing a life.
function resume() {
  if (!isUnderway(profile.player)) return goHome();
  home.hide();
  starMap.hide();
  try {
    playScreen.open(campaignLevel(app));
    levelMaker.prepare(profile.player.current.n + 1);
  } catch (error) {
    console.warn('The level in play could not be picked up again.', error);
    profile.update(player => ({ ...player, current: null }));
    goHome();
  }
}

// What the phone's back button does here.
function goBack() {
  if (sheetIsOpen()) goBackInSheet();
  else if (!playScreen.root.hidden) playScreen.leave();
  else if (!starMap.root.hidden) goHome();
}

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => app.sound.unlock());
document.addEventListener('visibilitychange', () => {
  app.sound.setHidden(document.hidden);
  if (!document.hidden) profile.refresh();
});
addEventListener('storage', () => profile.refresh()); // another open copy has saved
document.addEventListener('click', event => event.target.closest('button') && app.sound.click());

addEventListener('hashchange', lookForLinks);

takeLinks();
resume();
if (invited && !sheetIsOpen()) meetInvite();
watchBack({ places: [home.root, starMap.root, playScreen.root], isRoot: () => !home.root.hidden && !sheetIsOpen(), goBack });
keepForOffline();
// Shown on the menus only (css/home.css). Every file is asked for afresh on the way back in.
watchForUpdates(() => document.body.append(button('✨ New version ready: tap to update', app.restart, { class: 'button primary update-notice' })));
if (profile.player.unlocked >= PROTECT_FROM) protectProgress();
