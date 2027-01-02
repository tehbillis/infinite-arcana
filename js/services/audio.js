// All sound is made here with the Web Audio API: no audio files. The music
// is Infinite Bubble's slow music box in A minor.

const EFFECTS_LEVEL = 0.5, MUSIC_LEVEL = 0.2;
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const CHORDS = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [52, 56, 59, 64]];
const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];
const BEAT = 0.3, QUEUE_AHEAD = 1; // seconds
const midi = note => 440 * 2 ** ((note - 69) / 12);
const above = (freq, semitones) => freq * 2 ** (semitones / 12);

export function createSound() {
  let ctx = null, effects, music;
  let soundOn = true, musicOn = true;
  let nextBeat = 0, beat = 0;
  const noiseBuffers = new Map();

  function start() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    const master = ctx.createDynamicsCompressor(); // big cascades never clip
    master.connect(ctx.destination);
    effects = ctx.createGain();
    effects.gain.value = soundOn ? EFFECTS_LEVEL : 0;
    effects.connect(master);
    music = ctx.createGain();
    music.gain.value = musicOn ? MUSIC_LEVEL : 0;
    music.connect(master);
    addEcho(music, master);
    setInterval(queueMusic, 250);
  }

  function addEcho(from, to) {
    const delay = ctx.createDelay(1), feedback = ctx.createGain(), soften = ctx.createBiquadFilter();
    delay.delayTime.value = 0.42;
    feedback.gain.value = 0.38;
    soften.type = 'lowpass';
    soften.frequency.value = 2200;
    from.connect(delay).connect(soften).connect(feedback).connect(delay);
    soften.connect(to);
  }

  function tone({ freq, type = 'sine', dur = 0.15, vol = 0.3, attack = 0.005, slide = 1, delay = 0, to = effects }) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(to);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise({ dur, vol, freq, q = 1, type = 'bandpass', delay = 0 }) {
    if (!ctx) return;
    if (!noiseBuffers.has(dur)) {
      const length = Math.floor(ctx.sampleRate * dur), buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      noiseBuffers.set(dur, buffer);
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noiseBuffers.get(dur);
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = vol;
    source.connect(filter).connect(gain).connect(effects);
    source.start(ctx.currentTime + delay);
  }

  // Beats are queued ahead on the audio clock, so a slow frame can't make the
  // music stumble.
  function queueMusic() {
    if (!musicOn || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + 0.05;
    for (; nextBeat < now + QUEUE_AHEAD; nextBeat += BEAT) playBeat(beat++, nextBeat - now);
  }

  function playBeat(n, delay) {
    const chord = CHORDS[Math.floor(n / 16) % CHORDS.length];
    if (n % 2 === 0) {
      const freq = midi(chord[PATTERN[(n / 2) % PATTERN.length]] + 12);
      tone({ freq, dur: 1.2, vol: 0.12, attack: 0.01, delay, to: music });
      tone({ freq: freq * 3, dur: 0.4, vol: 0.015, delay, to: music });
    }
    if (n % 16 === 0) {
      tone({ freq: midi(chord[0] - 12), type: 'triangle', dur: 4.6, vol: 0.09, attack: 0.8, delay, to: music });
      tone({ freq: midi(chord[2] - 12), dur: 4.6, vol: 0.05, attack: 1.2, delay, to: music });
    }
  }

  const arpeggio = (freq, steps, gap, voice) => steps.forEach((s, i) => tone({ freq: above(freq, s), delay: i * gap, ...voice }));
  const chord = (freq, steps, voice) => arpeggio(freq, steps, 0, voice);
  const boom = (depth = 1) => {
    noise({ dur: 0.6, vol: 0.5 * depth, freq: 220, q: 0.5, type: 'lowpass' });
    tone({ freq: 120, slide: 0.3, dur: 0.55 * depth, vol: 0.4 });
  };
  const whoosh = () => {
    noise({ dur: 0.5, vol: 0.3, freq: 1800, q: 0.5 });
    tone({ freq: 300, slide: 4, dur: 0.4, vol: 0.08, type: 'sawtooth' });
    tone({ freq: 95, slide: 0.5, dur: 0.35, vol: 0.3 });
  };
  const shimmer = () => arpeggio(523, [0, 4, 7, 12, 16, 19, 24], 0.035, { dur: 0.45, vol: 0.09, type: 'triangle' });
  // Two caws, and wings.
  const caw = () => [0, 0.13].forEach(delay => {
    tone({ freq: 620, slide: 0.55, dur: 0.12, vol: 0.09, type: 'sawtooth', delay });
    noise({ dur: 0.09, vol: 0.14, freq: 900, q: 0.8, delay });
  });
  const BLASTS = {
    cometRow: whoosh, cometCol: whoosh, broom: whoosh, bomb: () => boom(),
    prism() { shimmer(); boom(0.6); },
    raven: caw,
  };

  return {
    // Browsers allow sound only after a tap or key press; iOS may also pause
    // it later and wants another tap, so every tap calls this.
    unlock() {
      if (!ctx) start();
      if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); // refused until a real tap: the next one tries again
    },
    setHidden(hidden) {
      if (hidden) ctx?.suspend();
      else ctx?.resume();
    },
    setSound(on) {
      soundOn = on;
      effects?.gain.setTargetAtTime(on ? EFFECTS_LEVEL : 0, ctx.currentTime, 0.03);
    },
    setMusic(on) {
      musicOn = on;
      music?.gain.setTargetAtTime(on ? MUSIC_LEVEL : 0, ctx.currentTime, 0.3);
    },

    swap: () => tone({ freq: 400, slide: 1.6, dur: 0.1, vol: 0.12 }),
    reject() {
      tone({ freq: 210, slide: 0.8, dur: 0.11, vol: 0.16, type: 'triangle' });
      tone({ freq: 180, slide: 0.75, dur: 0.13, vol: 0.14, type: 'triangle', delay: 0.09 });
    },
    // One note higher with each step of a cascade, fuller for a bigger match.
    clear(step, size) {
      const freq = above(440, PENTATONIC[Math.min(step - 1, PENTATONIC.length - 1)]);
      tone({ freq, dur: 0.32, vol: 0.24 });
      tone({ freq: freq * 2, dur: 0.18, vol: 0.07, type: 'triangle' });
      if (size > 3) tone({ freq: above(freq, 7), dur: 0.32, vol: 0.12, delay: 0.04 });
      noise({ dur: 0.09, vol: 0.12, freq: 2600 });
    },
    land: () => tone({ freq: 170, slide: 0.6, dur: 0.07, vol: 0.13 }),
    made: () => arpeggio(660, [0, 7, 12], 0.05, { dur: 0.3, vol: 0.12, type: 'triangle' }),
    transform: () => arpeggio(330, [0, 2, 4, 7, 9, 12], 0.04, { dur: 0.25, vol: 0.09, type: 'triangle' }),
    shuffle: () => noise({ dur: 0.5, vol: 0.25, freq: 2400, q: 0.7 }),
    tide() { // a wave drawing back, then coming in
      noise({ dur: 0.6, vol: 0.22, freq: 900, q: 0.5 });
      noise({ dur: 0.9, vol: 0.3, freq: 420, q: 0.5, type: 'lowpass', delay: 0.35 });
    },
    crack() {
      noise({ dur: 0.08, vol: 0.3, freq: 3200, q: 2 });
      tone({ freq: 880, slide: 0.6, dur: 0.08, vol: 0.06, type: 'triangle' });
    },
    crumble() {
      noise({ dur: 0.24, vol: 0.35, freq: 420, q: 0.7 });
      tone({ freq: 140, slide: 0.6, dur: 0.16, vol: 0.18 });
    },
    creep: () => tone({ freq: 150, slide: 1.5, dur: 0.3, vol: 0.13, type: 'triangle' }),
    drift: () => tone({ freq: 420, slide: 1.35, dur: 0.28, vol: 0.045 }),
    slipPast: () => arpeggio(880, [0, 4, 7, 11], 0.07, { dur: 0.4, vol: 0.06 }),
    caught: () => arpeggio(740, [0, 4, 9], 0.06, { dur: 0.22, vol: 0.1, type: 'triangle' }),
    feed: left => arpeggio(330 * 2 ** ((4 - left) / 6), [0, 7], 0.07, { dur: 0.16, vol: 0.14, type: 'sine' }),
    gates() {
      noise({ dur: 0.5, vol: 0.25, freq: 260, q: 0.8 });
      arpeggio(294, [0, 7, 12, 16], 0.09, { dur: 0.5, vol: 0.1, type: 'triangle' });
    },
    home: () => arpeggio(660, [0, 5, 9, 12], 0.07, { dur: 0.35, vol: 0.12 }),
    goal: () => tone({ freq: 1175, dur: 0.12, vol: 0.05, type: 'triangle' }),
    powerup(power) {
      if (power === 'athame') noise({ dur: 0.16, vol: 0.3, freq: 5200, q: 3 });
      else arpeggio(440, [0, 4, 7], 0.05, { dur: 0.2, vol: 0.09, type: 'triangle' });
    },
    win: () => arpeggio(392, [0, 4, 7, 12, 16, 19, 24], 0.08, { dur: 0.5, vol: 0.13, type: 'triangle' }),
    lose: () => arpeggio(330, [0, -3, -7], 0.2, { dur: 0.6, vol: 0.11 }),
    star: n => chord([784, 988, 1318][n], [0, 7], { dur: 0.5, vol: 0.13, type: 'triangle' }),
    reward: () => arpeggio(1047, [0, 7], 0.06, { dur: 0.15, vol: 0.08, type: 'triangle' }),
    click: () => tone({ freq: 660, dur: 0.05, vol: 0.08, type: 'triangle' }),
    flip: () => noise({ dur: 0.14, vol: 0.22, freq: 1900, q: 0.8 }),
    fullMoon: () => arpeggio(330, [0, 7, 12, 19], 0.09, { dur: 0.9, vol: 0.1 }),
    blast(effect) {
      if (BLASTS[effect]) return BLASTS[effect]();
      if (effect.includes('comet')) whoosh();
      if (effect.includes('prism')) shimmer();
      boom(1.3);
    },
  };
}
