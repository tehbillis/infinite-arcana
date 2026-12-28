#!/usr/bin/env node
/* global document, Image -- used inside the page */
// Paints the app's icons from the game's own art: npm run icons
// A golden infinity, for the endless levels, round a moon and a crystal.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { pol, s4 } from '../js/view/art/draw.js';
import { createGameServer } from './serve.js';

// round: with its own corners, where the device adds none. scale: smaller where
// it may be cropped to a circle.
const ICONS = [
  { name: 'icon-192', size: 192, round: true },
  { name: 'icon-512', size: 512, round: true },
  { name: 'icon-180', size: 180 }, // for iPhones, which round it themselves
  { name: 'icon-maskable-512', size: 512, scale: 0.9 },
];
const LOOP = 'M50 50C40 34 32 31 25.5 31A19 19 0 0 0 25.5 69C32 69 40 66 50 50C60 34 68 31 74.5 31A19 19 0 0 1 74.5 69C68 69 60 66 50 50Z';
const RAYS = 20;
const rays = `M${Array.from({ length: RAYS }, (_, i) => [-1, 1].map(side => pol(50, 50, 90, i * 360 / RAYS + side * 90 / RAYS).join(' ')).join('L')).map(edge => `50 50L${edge}`).join('ZM')}Z`;
const stops = list => list.map(([at, colour, opacity = 1]) => `<stop offset="${at}" stop-color="${colour}" stop-opacity="${opacity}"/>`).join('');

const drawIcon = ({ round, scale = 1 }, { moon, crystal }) => {
  const piece = (picture, x) => `<image href="${picture}" x="${x - 10.5}" y="39.5" width="21" height="21" filter="url(#shadow)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="display:block"><defs>
<filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#0a0018" flood-opacity=".55"/></filter>
<linearGradient id="gold" x1="6" y1="31" x2="94" y2="69" gradientUnits="userSpaceOnUse">${stops([[0, '#fff3a8'], [0.35, '#f0b23c'], [0.6, '#ffe58a'], [1, '#b8701c']])}</linearGradient>
<radialGradient id="glow">${stops([[0, '#f3c4ff', 0.9], [0.5, '#b26bff', 0.35], [1, '#b26bff', 0]])}</radialGradient>
<radialGradient id="edge" r=".75">${stops([[0.55, '#08001c', 0], [1, '#08001c', 0.6]])}</radialGradient>
<clipPath id="shape"><rect width="100" height="100" rx="${round ? 23 : 0}"/></clipPath></defs>
<g clip-path="url(#shape)"><rect width="100" height="100" fill="#220c5c"/><path d="${rays}" fill="#3b1a8f"/><rect width="100" height="100" fill="url(#edge)"/><circle cx="50" cy="50" r="50" fill="url(#glow)"/>
<g transform="translate(50 50) scale(${scale}) translate(-50 -50)"><g filter="url(#shadow)" transform="translate(50 50) scale(.84) translate(-50 -50)" fill="none">
<path d="${LOOP}" stroke="#32120a" stroke-width="13.5"/><path d="${LOOP}" stroke="url(#gold)" stroke-width="9.6"/><path d="${LOOP}" stroke="#fff8cf" stroke-width="1.6" opacity=".75" transform="translate(-.8 -1.8)"/></g>
${piece(moon, 28.9)}${piece(crystal, 71.1)}<path fill="#fff3c4" d="${[[50, 20, 7], [50, 80, 5], [22, 18, 3], [80, 18, 3]].map(([x, y, r]) => s4(x, y, r, r * 0.26)).join('')}"/></g></g></svg>`;
};

const server = createGameServer();
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const pieces = await page.evaluate(async () => {
  const { artIcon } = await import('./js/view/artIcon.js'), paint = kind => artIcon({ kind }, 400).toDataURL();
  return { moon: paint('moon'), crystal: paint('crystal') };
});
for (const icon of ICONS) {
  await page.setViewportSize({ width: icon.size, height: icon.size });
  await page.setContent(`<body style="margin:0">${drawIcon(icon, pieces)}`);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('image')].map(image => Object.assign(new Image(), { src: image.getAttribute('href') }).decode())));
  await writeFile(new URL(`../icons/${icon.name}.png`, import.meta.url), await page.screenshot({ omitBackground: true }));
}
await browser.close();
server.close();
