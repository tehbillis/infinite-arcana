// The game in a real phone-sized browser. The tests run the same rules as the
// page, so they know which swaps are legal and what each one leads to.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createGameServer } from '../../tools/serve.js';
import { layoutBoard } from '../../js/view/layout.js';
import { RULES, play } from '../../js/core/play.js';
import { legalMoves, moveValue, suggestMove } from '../../js/core/moves.js';
import { newPlayer } from '../../js/economy/player.js';
import { VERSION } from '../../js/services/storage.js';
import { readClock } from '../../js/services/clock.js';
import { LESSONS } from '../../js/levels/lessons.js';
import { editionOf, level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';

const BLOCKED = 'Service Worker registration blocked'; // by us, to keep each test's page its own

let browser, server;

export async function openBrowser() {
  server = createGameServer();
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  browser = await chromium.launch();
}

export async function closeBrowser() {
  await browser?.close();
  server?.close();
}

// Someone who has met every lesson, unless told otherwise.
export function aPlayer(over = {}) {
  const fresh = newPlayer('tester', readClock());
  return { ...fresh, lessons: LESSONS.map(({ id }) => id), ...over, powerups: { ...fresh.powerups, ...over.powerups } };
}

// player: progress to start from. Omit it for someone new.
// prepare: what to do with the page before the game opens on it. hash: the end of a friend's link.
export async function openGame({ width = 390, height = 780, player = null, prepare = null, hash = '', asksAboutData = false, ...context } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', ...context });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => ['error', 'warning'].includes(message.type()) && !message.text().includes(BLOCKED) && errors.push(message.text()));
  page.on('response', response => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`));
  // They have answered the notice about play data, unless a test is about it.
  if (!asksAboutData) await page.addInitScript(() => localStorage.getItem('infiniteArcana.playData') || localStorage.setItem('infiniteArcana.playData', '{"told":true,"on":false}'));
  if (player) {
    await page.addInitScript(save => localStorage.getItem('infiniteArcana.save') || localStorage.setItem('infiniteArcana.save', save), JSON.stringify({ version: VERSION, player }));
  }
  await prepare?.(page);
  await page.goto(`http://127.0.0.1:${server.address().port}/${hash}`);
  await page.waitForSelector('main:not([hidden])');
  return { page, errors };
}

// Opens the game again. A window that has just closed is still taking back its
// history entry (js/services/back.js), and a reload then would be dropped.
export async function reopen(page) {
  await page.waitForFunction(() => document.querySelector('#home[hidden], dialog[open]') || history.state?.back !== 1);
  await page.reload();
}

export const savedPlayer = page => page.evaluate(() => JSON.parse(localStorage.getItem('infiniteArcana.save')).player);

const isSwap = move => ({ type: 'swap', ...move });
export const after = (state, move) => play(state, isSwap(move)).state;

export const worstMove = state => legalMoves(state).reduce((worst, move) => (moveValue(state, move) < moveValue(state, worst) ? move : worst));

// Play level n with the rules alone, by `choose(state)`, up to the last move.
export function almostOver(n, choose, attempt = 1, luck = null) {
  let state = startLevel(level(n), attempt, luck);
  const actions = [];
  for (;;) {
    const action = isSwap(choose(state)), next = play(state, action).state;
    if (next.status !== 'playing') return { state, last: action, ending: next, current: { n, attempt, actions, bought: 0, rules: RULES, edition: editionOf(n), luck } };
    actions.push(action);
    state = next;
  }
}

// The first attempt at level n that ends the way asked for.
export function endingWith(n, status, choose = suggestMove, luck = null) {
  for (let attempt = 1; attempt < 60; attempt++) {
    const game = almostOver(n, choose, attempt, luck);
    if (game.ending.status === status) return game;
  }
  throw new Error(`No attempt at level ${n} ended ${status}`);
}

// Skip the lesson whose card is up: 'Just this one' or 'All lessons'.
export async function skipLesson(page, which) {
  await page.click('.sc >> text=Skip');
  await page.click(`dialog button:has-text("${which}")`);
}

// Whether the board outlines this cell in gold, as it does a move it points out.
// Looks along the cell's top edge, where nothing else is drawn.
export async function isOutlined(page, state, index) {
  const { width, height } = await page.locator('#board').boundingBox(), { cell, x, y } = layoutBoard(width, height, state.cols, state.rows);
  const at = [x + (index % state.cols + 0.5) * cell, y + Math.floor(index / state.cols) * cell + 2];
  return page.evaluate(async ([left, top]) => {
    await new Promise(done => { requestAnimationFrame(() => requestAnimationFrame(done)); });
    const board = document.querySelector('#board'), ratio = board.width / board.clientWidth;
    const dot = new OffscreenCanvas(1, 1).getContext('2d'); // reading the board itself again and again makes the browser complain
    dot.drawImage(board, Math.round(left * ratio), Math.round(top * ratio), 1, 1, 0, 0, 1, 1);
    const [r, g, b] = dot.getImageData(0, 0, 1, 1).data;
    return r > 230 && g > 220 && b > 150;
  }, at);
}

export async function startLevelFromHome(page, n) {
  await page.click('.sh-map');
  await page.click(`[data-level="${n}"]`);
  await settled(page, 0);
  await begin(page);
  return startLevel(level(n), 1);
}

export async function centreOf(page, state, index) {
  const box = await page.locator('#board').boundingBox();
  const { cell, x, y } = layoutBoard(box.width, box.height, state.cols, state.rows);
  return [box.x + x + ((index % state.cols) + 0.5) * cell, box.y + y + (Math.floor(index / state.cols) + 0.5) * cell];
}

// Send away the card that opens a level.
export async function begin(page) {
  const card = page.locator('.sc');
  if (await card.isVisible()) await card.locator('.sc-begin').click();
  await card.waitFor({ state: 'hidden' });
}

export async function swipe(page, state, { a, b }) {
  await begin(page);
  const from = await centreOf(page, state, a), to = await centreOf(page, state, b);
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
}

// between: ms from one tap to the next.
export async function tapTwice(page, state, index, between = 0) {
  await begin(page);
  const at = await centreOf(page, state, index);
  await page.mouse.click(...at);
  if (between) await page.waitForTimeout(between);
  await page.mouse.click(...at);
}

export const settled = (page, moves) => page.waitForSelector(`#board[data-settled=true][data-moves="${moves}"]`, { timeout: 15000 });

export async function assertShows(page, state) {
  assert.equal(Number((await page.locator('#score').textContent()).replace(/\D/g, '')), state.score);
  assert.equal(await page.locator('#moves').textContent(), String(state.movesLeft));
}
