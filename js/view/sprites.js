// Pieces and glows painted once to small canvases, then stamped every frame.
import { drawPiece } from './pieceArt.js';

const PIECE_FILL = 0.86; // how much of a cell a piece takes up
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
  const pieces = new Map(), glows = new Map();
  return {
    piece({ kind, special }) {
      const key = `${kind}|${special}`;
      if (!pieces.has(key)) pieces.set(key, paint(cell, (ctx, size) => drawPiece(ctx, { kind, special }, size * PIECE_FILL, theme)));
      return pieces.get(key);
    },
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
