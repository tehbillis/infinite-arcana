#!/usr/bin/env node
/* global document, window -- used inside the page */
// Makes the README's pictures from the game itself, in .github/media:
//   npm run media                    all of them (a few minutes)
//   npm run media -- lessons bomb    or some: clip, lessons, screens, icons, and any names
// Needs ffmpeg with libaom-av1 and libwebp.
//
// Clips are filmed a frame at a time on a clock that only moves when told to,
// so they are smooth however long each picture takes. The moves are the ones
// the game itself would suggest.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { play } from '../js/core/play.js';
import { suggestMove } from '../js/core/moves.js';
import { describeTasks, withTodaysTasks } from '../js/economy/tasks.js';
import { LESSONS, isLearnt, moveFor, startLesson, stepAt } from '../js/levels/lessons.js';
import { level } from '../js/levels/levels.js';
import { startLevel } from '../js/levels/startLevel.js';
import { readClock } from '../js/services/clock.js';
import { THEMES } from '../js/view/pieceArt.js';
import { aPlayer, begin, closeBrowser, endingWith, openBrowser, openGame, settled, swipe } from '../tests/browser/harness.js';

const run = promisify(execFile);
const MEDIA = fileURLToPath(new URL('../.github/media/', import.meta.url));
const PHONE = { width: 390, height: 844 };
const FPS = 30;
const CLIP = { n: 45, attempt: 212, crf: 30 }; // two pairings, two ravens, and many moves to spare
const FILMED = ['match', 'comet', 'bomb', 'prism', 'pairings', 'moonDial', 'seals', 'familiars', 'tombstone', 'raven', 'thorns', 'flow', 'shell', 'nightshade', 'lantern', 'ghost', 'gate', 'mirrors', 'pot', 'tide'];
const MOST_ACTIONS = 4;
const ICONS = {
  moon: { kind: 'moon' }, crystal: { kind: 'crystal' }, potion: { kind: 'potion' }, mushroom: { kind: 'mushroom' }, eye: { kind: 'eye' }, candle: { kind: 'candle' },
  comet: { special: 'cometRow' }, bomb: { special: 'bomb' }, prism: { special: 'prism' }, raven: { special: 'raven' }, cat: { familiar: 'cat' }, owl: { familiar: 'owl' },
  seal: { seal: 1 }, tombstone: { blocker: 'tombstone' }, thorns: { blocker: 'thorns' }, shell: { blocker: 'shell' }, nightshade: { blocker: 'nightshade' }, lantern: { blocker: 'lantern', kind: 'potion' }, ghost: { blocker: 'ghost' }, gate: { blocker: 'gate' }, pot: { blocker: 'pot' }, mirrors: { mirror: 'out' },
  athame: { tool: 'athame' }, broom: { tool: 'broom' }, cauldron: { tool: 'cauldron' }, moonCharm: { tool: 'moonCharm' }, wands: { tool: 'wands' }, quill: { tool: 'quill' },
};

const still = (from, to, ...how) => run('ffmpeg', ['-v', 'error', '-y', '-i', from, ...how, '-c:v', 'libwebp', '-quality', '88', to]);

// ---- Filming ----

// Holds the page's clock, and its CSS animations, and moves both on together.
async function camera(page, folder, clip) {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
  let frames = 0, time = 0;
  const step = async () => {
    const next = Math.round(++time * 1000 / FPS) - Math.round((time - 1) * 1000 / FPS);
    await page.clock.runFor(next);
    await page.evaluate(ms => {
      const seen = window.filmed ||= new WeakMap();
      for (const animation of document.getAnimations()) {
        const at = (seen.get(animation) ?? animation.currentTime ?? 0) + ms, { endTime } = animation.effect.getComputedTiming();
        seen.set(animation, at);
        animation.pause();
        if (at >= endTime) animation.finish();
        else animation.currentTime = at;
      }
    }, next);
  };
  const shoot = async () => {
    await step();
    await page.screenshot({ path: path.join(folder, `${String(frames++).padStart(4, '0')}.png`), clip });
  };
  const hold = async seconds => { for (let i = 0; i < seconds * FPS; i++) await shoot(); };
  const until = async (selector, limit = 12) => { for (let i = 0; i < limit * FPS && !(await page.locator(selector).count()); i++) await shoot(); };
  return { hold, until };
}

async function film(name, { page, clip, wide, crf, act }) {
  const folder = await mkdtemp(path.join(tmpdir(), 'arcana-'));
  await act(await camera(page, folder, clip));
  await page.close();
  await run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(folder, '%04d.png'), '-vf', `scale=${wide}:-2:flags=lanczos`, '-c:v', 'libaom-av1', '-crf', String(crf), '-b:v', '0', '-cpu-used', '5', '-row-mt', '1', '-pix_fmt', 'yuv420p10le', '-loop', '0', `${MEDIA}${name}.avif`]);
  await rm(folder, { recursive: true });
  console.log(`${name}.avif`);
}

const inPlay = moves => `#board[data-settled=true][data-moves="${moves}"]`;

// A whole level, from the first move to the victory screen.
async function filmClip() {
  const { n, attempt, crf } = CLIP;
  const { page } = await openGame({ ...PHONE, player: aPlayer({ unlocked: n, attempts: { [n]: attempt - 1 }, gifted: ['athame', 'broom', 'cauldron'] }), prepare: page => page.clock.install() });
  await page.click('#playNext');
  await settled(page, 0);
  await begin(page);
  await film('gameplay', { page, crf, wide: 640, async act({ hold, until }) {
    let state = startLevel(level(n), attempt);
    await hold(0.8);
    while (state.status === 'playing') {
      const move = suggestMove(state);
      await swipe(page, state, move);
      ({ state } = play(state, { type: 'swap', ...move }));
      await until(state.status === 'playing' ? inPlay(state.moves) : 'dialog.win');
      await hold(state.status === 'playing' ? 0.25 : 4.5);
    }
  } });
}

// A lesson's board, as it is played.
async function filmLesson(id) {
  const lesson = LESSONS.find(one => one.id === id), others = LESSONS.filter(one => one !== lesson).map(one => one.id);
  const { page } = await openGame({ width: 390, height: 780, player: aPlayer({ unlocked: lesson.from, lessons: others }), prepare: page => page.clock.install() });
  await page.click('#playNext');
  await settled(page, 0);
  await begin(page);
  const { x, y, width, height } = await page.locator('#board').boundingBox(), clip = { x, y: y + (height - width) / 2, width, height: width }; // the board sits in the middle
  await film(`lessons/${id}`, { page, crf: 30, wide: 400, clip, async act({ hold, until }) {
    let state = startLesson(lesson), done = 0;
    await hold(0.9);
    while (done < MOST_ACTIONS && state.status === 'playing' && !isLearnt(lesson, state, done)) {
      const move = moveFor(stepAt(lesson, done), state);
      await swipe(page, state, move);
      ({ state } = play(state, { type: 'swap', ...move }));
      done++;
      await until(inPlay(state.moves), 5);
      await hold(0.35);
    }
    await hold(0.5);
  } });
}

// ---- Still pictures ----

function busyDay() {
  const levels = Object.fromEntries(Array.from({ length: 56 }, (_, i) => [i + 1, { stars: i % 5 === 3 ? 2 : 3, score: 4000 }]));
  const player = withTodaysTasks(aPlayer({ unlocked: 57, levels, stardust: 340, lives: 4, streak: 3, reward: { stars: 9, opened: 1 }, gifted: ['athame', 'broom', 'cauldron'], powerups: { athame: 3, broom: 2, cauldron: 1 } }), readClock());
  const goals = describeTasks(player).map(({ goal }) => goal);
  player.tasks.list.forEach((task, i) => Object.assign(task, [{ progress: Math.ceil(goals[0] * 0.6) }, { progress: goals[1] }, { progress: goals[2], claimed: true }][i]));
  return player;
}

const won = () => endingWith(28, 'won');
const SCREENS = {
  home: [() => busyDay(), async () => {}],
  card: [() => busyDay(), page => page.click('#playNext')],
  map: [() => busyDay(), page => page.click('.sh-map')],
  shop: [() => busyDay(), page => page.click('.sh-shop')],
  fortune: [() => busyDay(), async page => {
    await page.click('.sh-fortune');
    await page.waitForTimeout(1200);
    await page.click('.fo-card >> nth=1');
    await page.waitForTimeout(1500);
  }],
  victory: [() => ({ ...busyDay(), unlocked: 29, current: won().current }), async page => {
    const game = won();
    await settled(page, game.state.moves);
    await swipe(page, game.state, game.last);
    await page.waitForSelector('dialog.win', { timeout: 15000 });
    await page.waitForTimeout(3500);
  }],
};

async function takeScreen(name) {
  const [player, act] = SCREENS[name], { page } = await openGame({ ...PHONE, player: player() }), png = path.join(tmpdir(), `arcana-${name}.png`);
  await act(page);
  await page.waitForTimeout(2200);
  await page.screenshot({ path: png });
  await page.close();
  await still(png, `${MEDIA}${name}.webp`, '-vf', 'scale=600:-1:flags=lanczos');
  await rm(png);
  console.log(`${name}.webp`);
}

// One board in every theme, side by side.
async function takeThemes() {
  const n = 57, shots = await Promise.all(THEMES.map(async ({ id }) => {
    const { page } = await openGame({ ...PHONE, player: { ...busyDay(), unlocked: n, theme: id } }), png = path.join(tmpdir(), `arcana-theme-${id}.png`);
    await page.click('#playNext');
    await settled(page, 0);
    await begin(page);
    await page.waitForTimeout(700);
    await page.screenshot({ path: png });
    await page.close();
    return png;
  }));
  await run('ffmpeg', ['-v', 'error', '-y', ...shots.flatMap(png => ['-i', png]), '-filter_complex', `${shots.map((_, i) => `[${i}]scale=440:-1:flags=lanczos,pad=iw+16:ih:8:0:0x1a0f4c[s${i}];`).join('')}${shots.map((_, i) => `[s${i}]`).join('')}hstack=${shots.length}`, '-c:v', 'libwebp', '-quality', '86', `${MEDIA}themes.webp`]);
  await Promise.all(shots.map(png => rm(png)));
  console.log('themes.webp');
}

async function paintIcons(names) {
  const { page } = await openGame();
  for (const name of names) {
    const picture = await page.evaluate(async what => (await import('/js/view/artIcon.js')).artIcon(what, 48).toDataURL('image/webp', 0.92), ICONS[name]);
    await writeFile(`${MEDIA}icons/${name}.webp`, picture.split(',')[1], 'base64');
  }
  await page.close();
  console.log(`${names.length} icons`);
}

// ---- What was asked for ----

const [what = 'all', ...names] = process.argv.slice(2), wants = kind => ['all', kind].includes(what);
const chosen = list => (names.length ? list.filter(name => names.includes(name)) : list);
// A few at a time, to leave the computer usable.
async function inTurn(jobs, together = 3) {
  const left = [...jobs];
  await Promise.all(Array.from({ length: together }, async () => { while (left.length) await left.shift()(); }));
}

await mkdir(`${MEDIA}lessons`, { recursive: true });
await mkdir(`${MEDIA}icons`, { recursive: true });
await openBrowser();
await inTurn([
  ...(wants('clip') ? [filmClip] : []),
  ...(wants('screens') ? chosen([...Object.keys(SCREENS), 'themes']).map(name => () => (name === 'themes' ? takeThemes() : takeScreen(name))) : []),
  ...(wants('icons') ? [() => paintIcons(chosen(Object.keys(ICONS)))] : []),
  ...(wants('lessons') ? chosen(FILMED).map(id => () => filmLesson(id)) : []),
]);
await closeBrowser();
