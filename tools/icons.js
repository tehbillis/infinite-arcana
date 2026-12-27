/* global document -- used inside the page */
// Paints the app's icons from the game's own art: npm run icons
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createGameServer } from './serve.js';

const SIZES = { 'icon-180': 180, 'icon-192': 192, 'icon-512': 512 };

const server = createGameServer();
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/`);
for (const [name, size] of Object.entries(SIZES)) {
  const picture = await page.evaluate(async size => {
    const { drawPiece } = await import('./js/view/pieceArt.js');
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    canvas.width = canvas.height = size;
    ctx.scale(size / 100, size / 100);
    const sky = ctx.createLinearGradient(0, 0, 0, 100);
    ['#0d0830', '#2b1262', '#5b2590'].forEach((colour, i) => sky.addColorStop(i / 2, colour));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 100, 100);
    const glow = ctx.createRadialGradient(50, 50, 8, 50, 50, 46);
    glow.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
    glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 100, 100);
    ctx.fillStyle = '#fff2c4';
    for (const [x, y, r] of [[14, 20, 1.1], [82, 14, 0.9], [90, 60, 1.2], [10, 66, 0.9], [24, 88, 1.1], [74, 90, 0.9]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(50, 51);
    drawPiece(ctx, { kind: 'moon', special: null, familiar: null }, 68);
    return canvas.toDataURL('image/png').split(',')[1];
  }, size);
  await writeFile(new URL(`../icons/${name}.png`, import.meta.url), picture, 'base64');
}
await browser.close();
server.close();
