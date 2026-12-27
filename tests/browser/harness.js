// The game in a real phone-sized browser. The tests run the same rules as the
// page, from the same seed, so they know which swaps are legal.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createGameServer } from '../../tools/serve.js';
import { layoutBoard } from '../../js/view/layout.js';
import { createGame } from '../../js/core/play.js';
import { KINDS } from '../../js/config.js';
import { DEFAULTS, shapeOf } from '../../js/screens/toyOptions.js';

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

export async function openGame({ width = 390, height = 780, seed = 7, ...context } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...context });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  page.on('response', response => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/?seed=${seed}`);
  await page.waitForSelector('#board[data-settled=true]');
  return { page, errors };
}

export const sameGame = seed => createGame({ shape: shapeOf(DEFAULTS), kinds: KINDS.slice(0, Number(DEFAULTS.kinds)), seed });

export async function centreOf(page, state, index) {
  const box = await page.locator('#board').boundingBox();
  const { cell, x, y } = layoutBoard(box.width, box.height, state.cols, state.rows);
  return [box.x + x + ((index % state.cols) + 0.5) * cell, box.y + y + (Math.floor(index / state.cols) + 0.5) * cell];
}

export async function swipe(page, state, { a, b }) {
  const from = await centreOf(page, state, a), to = await centreOf(page, state, b);
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
}

export const settled = (page, moves) => page.waitForSelector(`#board[data-settled=true][data-moves="${moves}"]`, { timeout: 15000 });

export async function shownScore(page) {
  return Number((await page.locator('#score').textContent()).replace(/\D/g, ''));
}

export async function assertScore(page, state) {
  assert.equal(await shownScore(page), state.score);
}
