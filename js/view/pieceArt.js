// All the art on the board, painted centred on the origin and `size` pixels
// across, in the theme the player has chosen. A theme is one file in
// js/view/pieces/themes/: nothing else knows how a piece looks.
import bakery from './pieces/themes/bakery.js';
import friends from './pieces/themes/friends.js';
import gilded from './pieces/themes/gilded.js';
import tarot from './pieces/themes/tarot.js';

const BOX = 104; // the art is drawn in a box from -50 to 50, plus its outline
export const THEMES = [tarot, friends, gilded, bakery]; // the first is what new players see

let { id: worn, art } = THEMES[0];

// A theme that is no longer there gives way to the first.
export const themeOf = id => THEMES.find(theme => theme.id === id) || THEMES[0];
export function useTheme(id) { ({ id: worn, art } = themeOf(id)); }
export const wornTheme = () => worn; // not always the player's own: one may be on trial

function inBox(ctx, size, paint) {
  ctx.save();
  ctx.scale(size / BOX, size / BOX);
  ctx.lineJoin = 'round';
  paint(ctx);
  ctx.restore();
}

export const drawPiece = (ctx, { kind, special, familiar, tool }, size, from = art) => inBox(ctx, size, () => from[tool || familiar || special || kind](ctx));
// A raven part way through a wing beat: lift is 1 with its wings up, below 0 with them down.
export const drawRaven = (ctx, lift, size) => inBox(ctx, size, () => art.raven(ctx, lift));
export const drawBlocker = (ctx, { type, layers, kind }, size) => inBox(ctx, size, () => art[type](ctx, layers, kind));
export const drawSeal = (ctx, layers, size) => inBox(ctx, size, () => art.seal(ctx, layers));
