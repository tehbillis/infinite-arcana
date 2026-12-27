// Pieces and glows painted once to small canvases, then stamped every frame.
import { drawBlocker, drawPiece, drawSeal } from './pieceArt.js';

const PIECE_FILL = 0.86; // how much of a cell a piece takes up
const BLOCKER_FILL = 0.98;
const GLOW_SIZE = 32;

function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.max(1, Math.ceil(size));
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  draw(ctx, canvas.width);
  return canvas;
}

// `cell` is the size of a cell in device pixels.
export function createSprites(theme, cell) {
  const stamps = new Map(), glows = new Map();
  const stamp = (key, fill, draw) => {
    if (!stamps.has(key)) stamps.set(key, paint(cell, (ctx, size) => draw(ctx, size * fill)));
    return stamps.get(key);
  };
  return {
    piece: piece => stamp(`${piece.kind}|${piece.special}|${piece.familiar}`, PIECE_FILL, (ctx, size) => drawPiece(ctx, piece, size, theme)),
    blocker: blocker => stamp(`${blocker.type}|${blocker.layers}`, BLOCKER_FILL, (ctx, size) => drawBlocker(ctx, blocker, size, theme)),
    seal: layers => stamp(`seal|${layers}`, 1, (ctx, size) => drawSeal(ctx, layers, size, theme)),
    glow(colour) {
      if (!glows.has(colour)) {
        glows.set(colour, paint(GLOW_SIZE, (ctx, size) => {
          const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, size / 2);
          fade.addColorStop(0, '#fff');
          fade.addColorStop(0.35, colour);
          fade.addColorStop(1, 'transparent');
          ctx.fillStyle = fade;
          ctx.fillRect(-size / 2, -size / 2, size, size);
        }));
      }
      return glows.get(colour);
    },
  };
}
