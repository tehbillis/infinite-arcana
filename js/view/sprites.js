// Pieces and glows painted once to small canvases, then stamped every frame.
import { SPECIALS } from '../core/specials.js';
import { portraitOf } from './company.js';
import { drawBlocker, drawPiece, drawRaven, drawSeal } from './pieceArt.js';

const PIECE_FILL = 0.9; // how much of a cell a piece takes up
const FAMILIAR_FILL = 1; // a bought one, which is painted with room round it
const BLOCKER_FILL = 0.98;
const GLOW_SIZE = 32;
export const WING_BEAT = [1, 0.45, -0.2, -0.7]; // how high a raven's wings are in each picture, down and then back up

function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.max(1, Math.ceil(size));
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  draw(ctx, canvas.width);
  return canvas;
}

// `cell` is the size of a cell in device pixels.
export function createSprites(cell) {
  const stamps = new Map(), glows = new Map();
  const stamp = (key, fill, draw, cells = 1) => {
    if (!stamps.has(key)) stamps.set(key, paint(cell * cells, (ctx, size) => draw(ctx, size * fill)));
    return stamps.get(key);
  };
  const sprites = {
    piece(piece) {
      const portrait = piece.familiar && portraitOf(piece);
      if (portrait) return stamp(portrait.src, FAMILIAR_FILL, (ctx, size) => ctx.drawImage(portrait, -size / 2, -size / 2, size, size));
      return stamp(`${piece.kind}|${piece.special}|${piece.familiar}`, PIECE_FILL, (ctx, size) => drawPiece(ctx, piece, size));
    },
    blocker: blocker => stamp(`${blocker.type}|${blocker.layers}|${blocker.kind}`, BLOCKER_FILL, (ctx, size) => drawBlocker(ctx, blocker, size), blocker.corner === undefined ? 1 : 2),
    raven: beat => stamp(`raven|${beat}`, PIECE_FILL, (ctx, size) => drawRaven(ctx, WING_BEAT[beat], size)),
    seal: layers => stamp(`seal|${layers}`, 1, (ctx, size) => drawSeal(ctx, layers, size)),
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
  // Paint what play will soon need, so nothing is painted mid-animation.
  for (const special of Object.keys(SPECIALS)) sprites.piece({ kind: null, special, familiar: null });
  WING_BEAT.forEach((_, beat) => sprites.raven(beat));
  return sprites;
}
