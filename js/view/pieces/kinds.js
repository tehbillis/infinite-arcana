// The six kinds of piece, and the familiars. Each kind has its own silhouette
// as well as its own colour, so neither is needed to tell them apart.
import { body, dot, down, fillPath, glow, line, oval } from './paint.js';

const TONES = {
  moon: { light: '#fff6b8', base: '#ffd23f', dark: '#f39a1e', line: '#7a3c08', shade: 'rgba(214, 96, 0, 0.32)' },
  crystal: { light: '#a8ecff', base: '#3db4ff', dark: '#1f6fe0', line: '#0f2f7a', shade: 'rgba(0, 40, 150, 0.3)' },
  potion: { light: '#d8fff0', base: '#4be39a', dark: '#12a56b', line: '#07493a', shade: 'rgba(0, 90, 70, 0.3)' },
  mushroom: { light: '#ff8b96', base: '#f8365a', dark: '#c3123f', line: '#5e0a2a', shade: 'rgba(110, 0, 50, 0.3)' },
  stem: { light: '#fffaf0', base: '#ffeccc', dark: '#e2b98c', line: '#5e0a2a', shade: 'rgba(170, 90, 40, 0.3)' },
  candle: { light: '#ffd39a', base: '#ff9440', dark: '#e2621c', line: '#6a2606', shade: 'rgba(150, 40, 0, 0.3)' },
  brass: { light: '#ffe9a0', base: '#d99a3a', dark: '#9a5a1c', line: '#4e2407', shade: 'rgba(100, 45, 0, 0.35)' },
  eye: { light: '#d9b8ff', base: '#a05cf5', dark: '#6a2bcb', line: '#300d6b' },
  cat: { light: '#6a5a96', base: '#3a2d5e', dark: '#211838', line: '#efe2ff' },
  owl: { light: '#e0b47c', base: '#b07a48', dark: '#7a4c2a', line: '#fff0d8', shade: 'rgba(90, 40, 10, 0.3)' },
};

const shine = (ctx, x, y, rx, ry, turn = -0.6) => oval(ctx, x, y, rx, ry, turn, 'rgba(255, 255, 255, 0.92)');

export const KINDS = {
  // A crescent asleep, with a nightcap's worth of blush.
  moon(ctx) {
    body(ctx, 'M10 -43A43 43 0 1 0 41 17C22 27 0 17 -5 -3C-9 -20 -3 -34 10 -43Z', TONES.moon, () => {
      dot(ctx, -3, 33, 6, 'rgba(214, 112, 10, 0.3)');
      dot(ctx, 17, 32, 3.6, 'rgba(214, 112, 10, 0.3)');
      dot(ctx, -15, -31, 4.4, 'rgba(214, 112, 10, 0.26)');
      oval(ctx, -20, 17, 6, 4, 0, 'rgba(255, 96, 70, 0.5)');
    });
    line(ctx, 'M-29 3Q-23 9 -16 4', TONES.moon.line, 3.4);
    line(ctx, 'M-14 20Q-9 23 -6 19', TONES.moon.line, 3);
    shine(ctx, -27, -17, 4, 9, 0.5);
    fillPath(ctx, 'M27 -34L30 -24L40 -21L30 -18L27 -8L24 -18L14 -21L24 -24Z', '#fff6c9');
  },

  // Three shards of one crystal.
  crystal(ctx) {
    body(ctx, 'M-22 -14L-39 4L-32 34L-12 41L-6 10Z', TONES.crystal, () => fillPath(ctx, 'M-22 -14L-24 12L-12 41L0 41V-14Z', 'rgba(15, 60, 190, 0.3)'));
    body(ctx, 'M24 -10L40 8L31 36L12 41L6 10Z', TONES.crystal, () => fillPath(ctx, 'M24 -10L25 14L12 41L46 41V-10Z', 'rgba(15, 60, 190, 0.36)'));
    body(ctx, 'M0 -46L21 -23L18 29L0 45L-18 29L-21 -23Z', TONES.crystal, () => {
      fillPath(ctx, 'M0 -46L21 -23L7 -14L-7 -14L-21 -23Z', 'rgba(255, 255, 255, 0.62)');
      fillPath(ctx, 'M-21 -23L-7 -14V25L-18 29Z', 'rgba(255, 255, 255, 0.3)');
      fillPath(ctx, 'M21 -23L7 -14V25L18 29Z', 'rgba(10, 50, 190, 0.34)');
      fillPath(ctx, 'M-18 29L-7 25H7L18 29L0 45Z', 'rgba(10, 40, 160, 0.42)');
    });
    line(ctx, 'M-3 -8V12', 'rgba(255, 255, 255, 0.95)', 4);
  },

  // A round flask, three parts full and fizzing.
  potion(ctx) {
    body(ctx, 'M-11 -31H11V-16A30 30 0 1 1 -11 -16Z', { ...TONES.potion, light: '#e9fff8', base: '#bff5df' }, () => {
      ctx.fillStyle = down(ctx, 2, 44, '#7dffbe', '#2fd488', '#0c9a62');
      ctx.fill(new Path2D('M-40 4Q-20 -4 0 4T40 4V50H-40Z'));
      oval(ctx, 0, 4, 26, 4, 0, 'rgba(214, 255, 236, 0.85)');
      for (const [x, y, r] of [[-11, 21, 4.6], [6, 29, 5.6], [13, 15, 3.4], [-3, 13, 2.6]]) dot(ctx, x, y, r, 'rgba(236, 255, 246, 0.88)');
    });
    body(ctx, 'M-15 -36Q0 -32 15 -36V-29Q0 -25 -15 -29Z', TONES.brass);
    body(ctx, 'M-9 -46H9L8 -35H-8Z', { light: '#e6b27c', base: '#b97a45', dark: '#8a5228', line: '#4b2410' });
    shine(ctx, -18, 0, 4.4, 10, 0.5);
    dot(ctx, -21, 16, 2.6, '#fff');
  },

  // A plump toadstool.
  mushroom(ctx) {
    body(ctx, 'M-13 2H13C12 18 15 28 19 36C20 43 -20 43 -19 36C-15 28 -12 18 -13 2Z', TONES.stem, () => fillPath(ctx, 'M-20 0H20V13Q0 20 -20 13Z', 'rgba(150, 70, 60, 0.42)'));
    body(ctx, 'M-43 4C-45 -60 45 -60 43 4C42 14 16 12 0 12S-42 14 -43 4Z', TONES.mushroom, () => {
      fillPath(ctx, 'M-46 6Q0 -4 46 6V20H-46Z', 'rgba(110, 0, 50, 0.3)');
      for (const [x, y, rx, ry, turn] of [[2, -23, 10, 8.4, 0], [-25, -13, 7.4, 6.6, -0.5], [26, -12, 7.6, 7, 0.5], [-9, -2, 5, 4, 0], [13, -1, 4.4, 3.4, 0]]) {
        oval(ctx, x, y + 1.6, rx, ry, turn, 'rgba(120, 0, 40, 0.35)');
        oval(ctx, x, y, rx, ry, turn, '#fff6e8');
      }
    });
    shine(ctx, -19, -31, 9, 3.6, -0.55);
  },

  // A fat candle in a brass dish, its flame alight.
  candle(ctx) {
    dot(ctx, 0, -27, 25, glow(ctx, 0, -27, 25, 'rgba(255, 214, 90, 0.7)', 'rgba(255, 160, 50, 0)'));
    body(ctx, 'M-35 27Q0 35 35 27C35 45 18 45 0 45S-35 45 -35 27Z', TONES.brass);
    body(ctx, 'M-19 -7C-19 -13 19 -13 19 -7V30Q0 37 -19 30Z', TONES.candle, () => {
      fillPath(ctx, 'M-22 -14H22V3C19 13 12 11 11 3C9 -1 5 1 4 8C3 21 -6 21 -7 9C-8 2 -11 3 -12 7C-14 13 -20 11 -22 3Z', '#fff3dc');
      oval(ctx, 0, -8, 18, 3.6, 0, '#ffe0b0');
    });
    line(ctx, 'M0 -8V-15', '#5a2a12', 3);
    body(ctx, 'M0 -47C8 -37 12 -31 9 -23C6 -14 -6 -14 -9 -23C-12 -31 -6 -36 0 -47Z', { light: '#fff3a0', base: '#ffc22e', dark: '#ff8a1e', line: '#a33c06', shade: 'rgba(255, 90, 0, 0.25)' });
    fillPath(ctx, 'M0 -33C5 -27 5 -24 4 -21C2 -17 -2 -17 -4 -21C-5 -24 -4 -28 0 -33Z', '#fffbe0');
    shine(ctx, -12, 18, 2.6, 7, 0);
  },

  // The all-seeing eye: an amethyst lid round a bright iris.
  eye(ctx) {
    for (const [x, y, turn] of [[-24, -25, -0.62], [0, -33, 0], [24, -25, 0.62]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      body(ctx, 'M-5 4L0 -13L5 4Z', TONES.eye);
      ctx.restore();
    }
    body(ctx, 'M-46 3Q-25 -32 0 -32T46 3Q25 38 0 38T-46 3Z', TONES.eye);
    const white = new Path2D('M-33 3Q-17 -19 0 -19T33 3Q17 25 0 25T-33 3Z');
    ctx.fillStyle = down(ctx, -19, 25, '#e8dcff', '#ffffff', '#f4ecff');
    ctx.fill(white);
    ctx.save();
    ctx.clip(white);
    dot(ctx, 0, 3, 19, '#3c0f86');
    dot(ctx, 0, 3, 16.5, glow(ctx, 0, 9, 18, '#ff9df0', '#b04dff', '#6420c8'));
    oval(ctx, 0, 3, 5.4, 12, 0, '#1d0540');
    ctx.restore();
    ctx.strokeStyle = TONES.eye.line;
    ctx.lineWidth = 3.4;
    ctx.stroke(white);
    dot(ctx, -6, -4, 5, '#fff');
    dot(ctx, 6, 10, 2.4, 'rgba(255, 255, 255, 0.85)');
  },
};

function bigEyes(ctx, pupil) {
  for (const x of [-16, 16]) {
    dot(ctx, x, -3, 13, '#2a1530');
    dot(ctx, x, -3, 11, glow(ctx, x, 3, 13, '#fff08a', '#ffc21f', '#f08a10'));
    oval(ctx, x, -3, pupil, 8.4, 0, '#1b0d22');
    dot(ctx, x - 3, -7, 3.4, '#fff');
    dot(ctx, x + 3, 1, 1.6, '#fff');
  }
}

export const FAMILIARS = {
  cat(ctx) {
    body(ctx, 'M-37 -41C-34 -45 -20 -34 -14 -30Q0 -34 14 -30C20 -34 34 -45 37 -41C41 -30 41 -16 41 -4C41 28 22 42 0 42S-41 28 -41 -4C-41 -16 -41 -30 -37 -41Z', TONES.cat, () => {
      fillPath(ctx, 'M-33 -36L-20 -27L-32 -17Z', '#ff9dbb');
      fillPath(ctx, 'M33 -36L20 -27L32 -17Z', '#ff9dbb');
      fillPath(ctx, 'M0 -27L3 -20L10 -18L3 -16L0 -9L-3 -16L-10 -18L-3 -20Z', '#ffe08a');
      oval(ctx, 0, 27, 16, 11, 0, 'rgba(255, 255, 255, 0.14)');
    });
    bigEyes(ctx, 3.6);
    fillPath(ctx, 'M-5 13Q0 10 5 13Q3 19 0 19T-5 13Z', '#ff9dbb');
    line(ctx, 'M0 19V22M0 22Q-5 28 -10 23M0 22Q5 28 10 23', '#f7e9ff', 2.4);
    line(ctx, 'M-18 18L-34 14M-18 23L-33 25M18 18L34 14M18 23L33 25', 'rgba(247, 233, 255, 0.85)', 2);
  },
  owl(ctx) {
    body(ctx, 'M-36 -42C-28 -40 -20 -35 -12 -35Q0 -37 12 -35C20 -35 28 -40 36 -42C40 -26 42 -8 40 8C37 32 20 43 0 43S-37 32 -40 8C-42 -8 -40 -26 -36 -42Z', TONES.owl, () => {
      oval(ctx, 0, 31, 23, 17, 0, '#ffe9c8');
      line(ctx, 'M-12 26Q-8 31 -4 26M4 26Q8 31 12 26M-4 34Q0 39 4 34', '#b07a48', 2.6);
      dot(ctx, -16, -3, 18, '#ffeccb');
      dot(ctx, 16, -3, 18, '#ffeccb');
    });
    bigEyes(ctx, 5.6);
    body(ctx, 'M-5 8Q0 5 5 8L0 18Z', { light: '#ffc46a', base: '#ff9a2e', dark: '#e0701a', line: '#6a2f10' });
  },
};
