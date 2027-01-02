#!/usr/bin/env node
/* global document, window -- used inside the page */
// Makes the README's pictures from the game itself, in .github/media:
//   npm run media                    all of them (about ten minutes)
//   npm run media -- lessons bomb    or some: clips, lessons, screens, icons, and any names
// Who and what is in the still pictures is in mediaScenes.js.
// Needs ffmpeg with libaom-av1 and libwebp.
//
// Clips are filmed a frame at a time on a clock that only moves when told to,
// so they are smooth however long each picture takes. The moves are the ones
// the game itself would suggest. On the practice boards a pale dot is the finger.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { play } from '../js/core/play.js';
import { suggestMove } from '../js/core/moves.js';
import { LESSONS, isLearnt, moveFor, pressFor, startLesson, stepAt, targetOf } from '../js/levels/lessons.js';
import { level } from '../js/levels/levels.js';
import { startLevel } from '../js/levels/startLevel.js';
import { THEMES } from '../js/view/pieceArt.js';
import { aPlayer, begin, centreOf, closeBrowser, openBrowser, openGame, settled, swipe } from '../tests/browser/harness.js';
import { SCREENS, busyDay, withNeighbours } from './mediaScenes.js';

const run = promisify(execFile);
const MEDIA = fileURLToPath(new URL('../.github/media/', import.meta.url));
const PHONE = { width: 390, height: 844 };
const FPS = 30;
// Levels, from the start: how many moves of each, if not all, and whether its card is seen first.
const CLIPS = {
  gameplay: { n: 45, attempt: 212, wide: 640, crf: 30 }, // two pairings, two ravens, and many moves to spare
  later: { n: 1370, attempt: 11, wide: 480, crf: 33, turns: 7, card: true }, // mirrors, ghosts, moon gates and familiars
};
const WALLED = { n: 308, turns: 3 }; // the second move brings new pieces in past a wall
const FILMED = ['match', 'comet', 'bomb', 'prism', 'moonDial', 'doubleTap', 'seals', 'pairings', 'familiars', 'tombstone', 'raven', 'thorns', 'flow', 'shell', 'nightshade', 'lantern', 'ghost', 'gate', 'mirrors', 'pot', 'tide', // obstacles and the like
  'athame', 'broom', 'cauldron', 'moonCharm', 'wands']; // powerups
const MOST_ACTIONS = 4;
const ICONS = {
  moon: { kind: 'moon' }, crystal: { kind: 'crystal' }, potion: { kind: 'potion' }, mushroom: { kind: 'mushroom' }, eye: { kind: 'eye' }, candle: { kind: 'candle' },
  comet: { special: 'cometRow' }, bomb: { special: 'bomb' }, prism: { special: 'prism' }, raven: { special: 'raven' }, cat: { familiar: 'cat' }, owl: { familiar: 'owl' },
  seal: { seal: 1 }, tombstone: { blocker: 'tombstone' }, thorns: { blocker: 'thorns' }, shell: { blocker: 'shell' }, nightshade: { blocker: 'nightshade' }, lantern: { blocker: 'lantern', kind: 'potion' }, ghost: { blocker: 'ghost' }, gate: { blocker: 'gate' }, pot: { blocker: 'pot' }, mirrors: { mirror: 'out' },
  athame: { tool: 'athame' }, broom: { tool: 'broom' }, cauldron: { tool: 'cauldron' }, moonCharm: { tool: 'moonCharm' }, wands: { tool: 'wands' },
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
  return { shoot, hold, until };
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

// A finger on the glass: touching, moving and lifting, a frame at a time.
function finger(page, { shoot }) {
  const draw = (at, size, strength) => page.evaluate(([[x, y], across, opacity]) => {
    const dot = document.querySelector('#finger') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'finger' }));
    Object.assign(dot.style, { position: 'fixed', zIndex: 99, pointerEvents: 'none', borderRadius: '50%', background: 'rgb(255 255 255 / 0.55)', boxShadow: '0 0 0 3px #fff, 0 0 0 5px rgb(20 8 50 / 0.7), 0 4px 14px rgb(0 0 0 / 0.6)',
      width: `${across}px`, height: `${across}px`, left: `${x - across / 2}px`, top: `${y - across / 2}px`, opacity });
  }, [at, size, strength]);
  const show = async (at, size, strength) => {
    await draw(at, size, strength);
    await shoot();
  };
  const press = async (at, steps) => { for (const t of steps) await show(at, 66 - 26 * t, t); };
  const arrive = at => press(at, [0.3, 0.6, 0.85, 1, 1]), lift = at => press(at, [0.7, 0.35, 0]);
  return {
    async tap(at, times = 1) {
      for (let i = 1; i <= times; i++) {
        await arrive(at);
        if (i === times) for (let click = 0; click < times; click++) await page.mouse.click(...at); // together, as filming is slower than a finger
        await lift(at);
      }
    },
    async drag(from, to) {
      await arrive(from);
      await page.mouse.move(...from);
      await page.mouse.down();
      for (let i = 1; i <= 5; i++) {
        const at = from.map((start, axis) => start + (to[axis] - start) * i / 5);
        await page.mouse.move(...at);
        await show(at, 40, 1);
      }
      await page.mouse.up();
      await lift(to);
    },
  };
}

// A level played by the swaps the game would suggest, up to the victory screen
// or for so many turns.
async function playThrough(page, { hold, until }, { n, attempt = 1, turns = Infinity }) {
  let state = startLevel(level(n), attempt);
  await hold(0.8);
  while (state.status === 'playing' && state.moves < turns) {
    const move = suggestMove(state);
    await swipe(page, state, move);
    ({ state } = play(state, { type: 'swap', ...move }));
    await until(state.status === 'playing' ? inPlay(state.moves) : 'dialog.win');
    await hold(state.status === 'playing' ? 0.25 : 4.5);
  }
}

const filmed = ({ n, attempt = 1 }, over = {}) => openGame({ ...PHONE, player: busyDay(n, { attempts: { [n]: attempt - 1 }, streak: 0, ...over }), prepare: page => page.clock.install() });

async function filmClip(name) {
  const clip = CLIPS[name], { page } = await filmed(clip);
  await page.click('#playNext');
  await settled(page, 0);
  if (!clip.card) await begin(page);
  await film(name, { page, crf: clip.crf, wide: clip.wide, async act(shots) {
    if (clip.card) {
      await shots.hold(2.2);
      await page.locator('.sc-begin').click();
      await shots.hold(0.6);
    }
    await playThrough(page, shots, clip);
    if (clip.turns) await shots.hold(0.8);
  } });
}

// The board alone. It sits in the middle of its canvas.
async function aroundBoard(page, { cols, rows }) {
  const { x, y, width, height } = await page.locator('#board').boundingBox(), tall = Math.min(height, width * rows / cols);
  return { x, y: y + (height - tall) / 2, width, height: tall };
}

async function filmWalled() {
  const { page } = await filmed(WALLED);
  await page.click('#playNext');
  await settled(page, 0);
  await begin(page);
  await film('walled', { page, crf: 33, wide: 400, clip: await aroundBoard(page, startLevel(level(WALLED.n), 1)), async act(shots) {
    await playThrough(page, shots, WALLED);
    await shots.hold(0.6);
  } });
}

// A lesson, as it is played. One on a powerup shows its words and its card too.
async function filmLesson(id) {
  const lesson = LESSONS.find(one => one.id === id), others = LESSONS.filter(one => one !== lesson).map(one => one.id), power = lesson.steps.some(step => step.power);
  const { page } = await openGame({ width: 390, height: power ? 640 : 780, player: aPlayer({ unlocked: lesson.from, lessons: others }), prepare: page => page.clock.install() });
  await page.click('#playNext');
  await settled(page, 0);
  await begin(page);
  const top = power && (await page.locator('#board').boundingBox()).y, clip = power ? { x: 0, y: top, width: 390, height: 640 - top } : await aroundBoard(page, { cols: 1, rows: 1 });
  await film(`lessons/${id}`, { page, crf: 32, wide: 400, clip, async act(shots) {
    const { hold, until } = shots, { tap, drag } = finger(page, shots), cell = (state, i) => centreOf(page, state, i);
    let state = startLesson(lesson), done = 0;
    await hold(0.9);
    while (done < MOST_ACTIONS && state.status === 'playing' && !isLearnt(lesson, state, done)) {
      const step = stepAt(lesson, done), pressed = pressFor(step, state), swap = pressed === null && moveFor(step, state);
      let action;
      if (step.power) {
        const card = await page.locator(`[data-power=${step.power}]`).boundingBox();
        await tap([card.x + card.width / 2, card.y + 40]);
        await hold(0.4);
      }
      if (pressed !== null) {
        action = { type: 'setOff', at: pressed };
        await tap(await cell(state, pressed), 2);
      } else if (swap) {
        action = { type: step.power || 'swap', ...swap };
        await drag(await cell(state, swap.a), await cell(state, swap.b));
      } else {
        action = { type: step.power, at: targetOf(step, state) ?? 14 }; // any cell will do: one in the middle
        await tap(await cell(state, action.at));
      }
      ({ state } = play(state, action));
      done++;
      await until(inPlay(state.moves), state.status !== 'won' ? 5 : power ? 1.2 : 2); // not the whole finale
      await hold(0.35);
    }
    await hold(0.5);
  } });
}

// ---- Still pictures ----

async function takeScreen(name) {
  const [player, act, size = PHONE] = SCREENS[name], { page, errors } = await openGame({ ...size, player: player(), prepare: withNeighbours }), png = path.join(tmpdir(), `arcana-${name}.png`);
  await act(page);
  await page.waitForTimeout(2200);
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(img => !img.checkVisibility() || img.complete && img.naturalWidth > 0));
  await page.screenshot({ path: png });
  await page.close();
  if (errors.length) console.warn(name, errors);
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
  ...(wants('clips') ? chosen([...Object.keys(CLIPS), 'walled']).map(name => () => (name === 'walled' ? filmWalled() : filmClip(name))) : []),
  ...(wants('screens') ? chosen([...Object.keys(SCREENS), 'themes']).map(name => () => (name === 'themes' ? takeThemes() : takeScreen(name))) : []),
  ...(wants('icons') ? [() => paintIcons(chosen(Object.keys(ICONS)))] : []),
  ...(wants('lessons') ? chosen(FILMED).map(id => () => filmLesson(id)) : []),
]);
await closeBrowser();
