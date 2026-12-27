// All the art on the board. This is placeholder: replacing it means editing only
// this file. Each draw function paints centred on the origin, `size` pixels across.
// Each kind has its own silhouette as well as its own colour.

const BOX = 100; // the art below is drawn in a 100-unit box, from -50 to 50

const PATHS = {
  moon: 'M14 -36A38 38 0 1 0 36 14A28 28 0 1 1 14 -36Z',
  crystal: 'M0 -43L23 -20V20L0 43L-23 20V-20Z',
  potion: 'M-13 -42H13V-33H8V-14A28 28 0 1 1 -8 -14V-33H-13Z',
  mushroom: 'M-41 3C-41 -52 41 -52 41 3C41 11 15 10 13 10C12 22 14 30 17 38H-17C-14 30 -12 22 -13 10C-15 10 -41 11 -41 3Z',
  candle: 'M0 -46C9 -34 13 -28 8 -19C7 -16 4 -14 3 -13V-9H16V28H31V40H-31V28H-16V-9H-3V-13C-4 -14 -7 -16 -8 -19C-13 -28 -9 -34 0 -46Z',
  eye: 'M-45 0Q0 -62 45 0Q0 62 -45 0Z',
};

// Details painted over each silhouette, inside its outline.
const DETAILS = {
  moon(ctx) {
    ctx.fillStyle = 'rgba(120, 60, 0, 0.22)';
    dot(ctx, -20, -8, 5);
    dot(ctx, -12, 17, 7);
    dot(ctx, 8, 28, 4);
  },
  crystal(ctx) {
    fillPath(ctx, 'M0 -43L23 -20L8 -12L-8 -12L-23 -20Z', 'rgba(255, 255, 255, 0.5)');
    fillPath(ctx, 'M-23 -20L-8 -12V14L-23 20Z', 'rgba(255, 255, 255, 0.25)');
    fillPath(ctx, 'M23 -20L8 -12V14L23 20Z', 'rgba(0, 20, 80, 0.2)');
    fillPath(ctx, 'M-23 20L-8 14H8L23 20L0 43Z', 'rgba(0, 20, 80, 0.32)');
  },
  potion(ctx, theme) {
    fillPath(ctx, 'M-9 -34H9V-14A28 28 0 0 1 27 4Q12 -4 0 4T-27 4A28 28 0 0 1 -9 -14Z', 'rgba(225, 255, 240, 0.72)');
    fillPath(ctx, 'M-13 -42H13V-33H-13Z', '#8a5a3c');
    ctx.fillStyle = theme.cream;
    dot(ctx, -9, 18, 4);
    dot(ctx, 6, 26, 5);
    dot(ctx, 11, 12, 3);
  },
  mushroom(ctx, theme) {
    fillPath(ctx, 'M-13 10H13C12 22 14 30 17 38H-17C-14 30 -12 22 -13 10Z', theme.cream);
    ctx.fillStyle = theme.cream;
    dot(ctx, -1, -21, 8);
    dot(ctx, -24, -7, 6);
    dot(ctx, 23, -8, 6.5);
  },
  candle(ctx, theme) {
    fillPath(ctx, 'M0 -46C9 -34 13 -28 8 -19C5 -13 -5 -13 -8 -19C-13 -28 -9 -34 0 -46Z', '#ffe45c');
    fillPath(ctx, 'M-16 -9H16V0C13 8 9 6 8 0C6 14 -2 14 -4 2C-7 9 -14 7 -16 1Z', theme.cream);
    fillPath(ctx, 'M-31 28H31V40H-31Z', '#8a5a3c');
  },
  eye(ctx, theme) {
    fillPath(ctx, 'M-31 1Q0 -36 31 1Q0 36 -31 1Z', theme.cream);
    ctx.fillStyle = theme.pieces.eye;
    dot(ctx, 0, 0, 16);
    fillPath(ctx, 'M0 -15Q9 0 0 15Q-9 0 0 -15Z', theme.outline);
    ctx.fillStyle = '#fff';
    dot(ctx, -6, -7, 3.5);
  },
};

// Paint in the 100-unit box, whatever the real size.
function inBox(ctx, size, paint) {
  ctx.save();
  ctx.scale(size / BOX, size / BOX);
  ctx.lineJoin = 'round';
  paint();
  ctx.restore();
}

export function drawPiece(ctx, piece, size, theme) {
  inBox(ctx, size, () => paintPiece(ctx, piece, theme));
}

export function drawBlocker(ctx, { type, layers }, size, theme) {
  inBox(ctx, size, () => BLOCKER_ART[type](ctx, theme, layers));
}

export function drawSeal(ctx, layers, size, theme) {
  inBox(ctx, size, () => {
    ctx.fillStyle = theme.seal;
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 9; i++) dot(ctx, 34 * Math.cos(i * 0.7), 34 * Math.sin(i * 0.7), 13);
    dot(ctx, 0, 0, 40);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.foil;
    ctx.lineWidth = 3;
    for (let ring = 0; ring < layers; ring++) {
      ctx.beginPath();
      ctx.arc(0, 0, 38 - ring * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function paintPiece(ctx, { kind, special, familiar }, theme) {
  if (familiar) drawFamiliar(ctx, familiar, theme);
  else if (special === 'prism') drawPrism(ctx, theme);
  else if (special === 'bomb') drawBomb(ctx, kind, theme);
  else if (special) drawComet(ctx, kind, special === 'cometRow' ? 0 : Math.PI / 2, theme);
  else drawKind(ctx, kind, theme);
}

const FAMILIARS = {
  cat: 'M-34 -44L-14 -30Q0 -34 14 -30L34 -44L38 -8C40 28 22 42 0 42C-22 42 -40 28 -38 -8Z',
  owl: 'M-32 -44Q-18 -34 0 -36Q18 -34 32 -44C40 -20 42 6 34 24C26 40 12 44 0 44C-12 44 -26 40 -34 24C-42 6 -40 -20 -32 -44Z',
};

function drawFamiliar(ctx, name, theme) {
  const body = new Path2D(FAMILIARS[name]);
  ctx.strokeStyle = theme.moonlight; // a dark animal needs a bright edge
  ctx.lineWidth = 7;
  ctx.stroke(body);
  ctx.fillStyle = name === 'cat' ? '#2b2140' : '#8a6a4c';
  ctx.fill(body);
  if (name === 'owl') {
    ctx.fillStyle = theme.cream;
    dot(ctx, -15, -8, 15);
    dot(ctx, 15, -8, 15);
    fillPath(ctx, 'M-16 18Q0 10 16 18Q14 38 0 38Q-14 38 -16 18Z', theme.cream);
  }
  ctx.fillStyle = theme.pieces.moon;
  dot(ctx, -15, -7, 10);
  dot(ctx, 15, -7, 10);
  ctx.fillStyle = theme.outline;
  for (const x of [-15, 15]) {
    ctx.beginPath();
    ctx.ellipse(x, -7, name === 'cat' ? 3 : 5.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (name === 'owl') return fillPath(ctx, 'M-6 2H6L0 13Z', theme.pieces.candle);
  fillPath(ctx, 'M-5 10H5L0 16Z', '#ff9bb0');
  ctx.strokeStyle = theme.cream;
  ctx.lineWidth = 2;
  ctx.stroke(new Path2D('M-12 16L-32 12M-12 20L-31 23M12 16L32 12M12 20L31 23M0 16V22M0 22Q-6 28 -10 23M0 22Q6 28 10 23'));
}

const BLOCKER_ART = {
  thorns(ctx, theme) {
    const vines = new Path2D('M-46 -30C-16 -50 10 -8 46 -34M-46 30C-10 10 14 50 46 26M-34 -46C-50 -10 -14 14 -36 46M34 -46C16 -14 50 10 32 46');
    const barbs = new Path2D('M-20 -34L-14 -46M8 -25L14 -12M-18 24L-26 12M14 34L22 46M-36 -8L-48 -12M34 6L46 0M-28 20L-16 26M26 -18L16 -24');
    for (const [colour, width] of [[theme.outline, 13], ['#7fae4e', 7]]) {
      ctx.strokeStyle = colour;
      ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.stroke(vines);
      ctx.lineWidth = width * 0.7;
      ctx.stroke(barbs);
    }
  },
  shell(ctx, theme, layers) {
    const gem = new Path2D('M-24 -46H24L46 -24V24L24 46H-24L-46 24V-24Z');
    ctx.fillStyle = 'rgba(170, 225, 255, 0.42)';
    ctx.fill(gem);
    fillPath(ctx, 'M-24 -46H24L10 -28H-28L-46 -24Z', 'rgba(255, 255, 255, 0.55)');
    ctx.strokeStyle = '#dff4ff';
    ctx.lineWidth = 5;
    ctx.stroke(gem);
    if (layers > 1) return;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.stroke(new Path2D('M-8 -46L2 -18L-14 -2L6 14L-4 46M2 -18L26 -12M6 14L34 24M-14 -2L-40 4'));
  },
  tombstone(ctx, theme) {
    const stone = new Path2D('M-32 42V-12C-32 -56 32 -56 32 -12V42Z');
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 9;
    ctx.stroke(stone);
    ctx.fillStyle = '#8c86a3';
    ctx.fill(stone);
    fillPath(ctx, 'M18 42V-12C18 -34 8 -42 -4 -44C20 -48 32 -34 32 -12V42Z', 'rgba(20, 0, 60, 0.3)');
    fillPath(ctx, 'M-5 -30H5V-17H17V-8H5V18H-5V-8H-17V-17H-5Z', '#4d4763');
    fillPath(ctx, 'M-42 34H42V45H-42Z', '#5f7f4a');
  },
  nightshade(ctx, theme) {
    ctx.fillStyle = theme.outline;
    dot(ctx, 0, 0, 47);
    fillPath(ctx, 'M0 -44C22 -44 14 -20 38 -22C50 0 26 6 36 30C16 48 6 28 -14 42C-40 40 -22 14 -44 4C-46 -20 -22 -14 -20 -36C-14 -44 -6 -44 0 -44Z', '#3f6b3a');
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      fillPath(ctx, 'M0 -4C-15 -16 -7 -32 0 -35C7 -32 15 -16 0 -4Z', '#8d4fd1');
      ctx.restore();
    }
    ctx.fillStyle = theme.pieces.moon;
    dot(ctx, 0, 0, 8);
  },
};

function drawKind(ctx, kind, theme) {
  const path = new Path2D(PATHS[kind]);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = theme.outline;
  ctx.lineWidth = 9;
  ctx.stroke(path);
  ctx.fillStyle = theme.pieces[kind];
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  DETAILS[kind](ctx, theme);
  // Light from the upper left, shadow at the lower right.
  const light = ctx.createLinearGradient(-35, -40, 35, 40);
  light.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
  light.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  light.addColorStop(1, 'rgba(20, 0, 60, 0.36)');
  ctx.fillStyle = light;
  ctx.fillRect(-50, -50, 100, 100);
  ctx.restore();
}

// A Comet: tails of light and arrowheads along the line it will clear.
function drawComet(ctx, kind, angle, theme) {
  ctx.save();
  ctx.rotate(angle);
  const tail = ctx.createLinearGradient(-50, 0, 50, 0);
  tail.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  tail.addColorStop(0.5, theme.pieces[kind]);
  tail.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
  const body = new Path2D('M-56 0C-40 -40 40 -40 56 0C40 40 -40 40 -56 0Z');
  ctx.fillStyle = tail;
  ctx.fill(body);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.stroke(body);
  ctx.restore();
  scaled(ctx, 0.68, () => drawKind(ctx, kind, theme));
  ctx.save();
  ctx.rotate(angle);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const arrow = new Path2D('M57 0L37 -17V17Z');
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 5;
    ctx.stroke(arrow);
    ctx.fillStyle = '#fff';
    ctx.fill(arrow);
    ctx.restore();
  }
  ctx.restore();
}

// A Moon Bomb: the piece held in a ring of the moon's eight phases.
function drawBomb(ctx, kind, theme) {
  ctx.fillStyle = theme.outline;
  dot(ctx, 0, 0, 48);
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 46);
  glow.addColorStop(0, theme.moonlight);
  glow.addColorStop(0.55, theme.pieces[kind]);
  glow.addColorStop(1, theme.outline);
  ctx.fillStyle = glow;
  dot(ctx, 0, 0, 45);
  ctx.strokeStyle = theme.moonlight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 43, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 8; i++) dot(ctx, 43 * Math.cos(i * Math.PI / 4), 43 * Math.sin(i * Math.PI / 4), 5);
  scaled(ctx, 0.66, () => drawKind(ctx, kind, theme));
}

// A Prism: an eight-pointed star holding every colour.
function drawPrism(ctx, theme) {
  const colours = Object.values(theme.pieces);
  const wheel = ctx.createConicGradient(0, 0, 0);
  [...colours, colours[0]].forEach((colour, i) => wheel.addColorStop(i / colours.length, colour));
  star(ctx, 8, 47, 31);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = theme.outline;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = wheel;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 27);
  core.addColorStop(0, '#fff');
  core.addColorStop(0.4, 'rgba(255, 255, 255, 0.85)');
  core.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = core;
  dot(ctx, 0, 0, 27);
}

function dot(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function fillPath(ctx, d, fill) {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(d));
}

function star(ctx, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer, a = (i * Math.PI) / points - Math.PI / 2;
    ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  ctx.closePath();
}

function scaled(ctx, factor, draw) {
  ctx.save();
  ctx.scale(factor, factor);
  draw();
  ctx.restore();
}
