// Procedural sound for Lantern Lake: every effect is synthesised with
// WebAudio at play time, so the game ships no audio files and stays offline.
// The context is created on the first user gesture, as browsers require.

let ctx = null;
let master = null;
let ambientNodes = null;
export let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startAmbient();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.14, from = 1200, to = 300, delay = 0, q = 0.8 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// A soft looping wash of water under everything, kept very quiet.
function startAmbient() {
  if (!ctx || ambientNodes) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; // brown-ish
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  ambientNodes = { src, lfo };
}

export const sfx = {
  cast() { noise(0.42, { gain: 0.1, from: 500, to: 2400, q: 1.6 }); },
  splash(big = false) {
    noise(big ? 0.5 : 0.3, { gain: big ? 0.22 : 0.13, from: 1800, to: 350 });
    tone(big ? 220 : 320, 0.18, { gain: 0.05, slideTo: 90 });
  },
  plip() { tone(760, 0.12, { gain: 0.1, slideTo: 380 }); },
  nibble() { tone(980, 0.09, { gain: 0.07, slideTo: 620 }); },
  bite() {
    tone(1320, 0.14, { type: 'triangle', gain: 0.18 });
    tone(1760, 0.2, { type: 'triangle', gain: 0.16, delay: 0.09 });
    noise(0.25, { gain: 0.12, from: 1600, to: 400 });
  },
  hook() { tone(520, 0.16, { type: 'triangle', gain: 0.16, slideTo: 880 }); },
  reelTick() { tone(2100, 0.03, { type: 'square', gain: 0.025 }); },
  creak() { tone(140, 0.22, { type: 'sawtooth', gain: 0.035, slideTo: 210 }); },
  snap() {
    noise(0.16, { gain: 0.2, from: 3200, to: 900, q: 2 });
    tone(880, 0.3, { gain: 0.1, slideTo: 220 });
  },
  escape() { tone(440, 0.35, { gain: 0.1, slideTo: 196 }); },
  catchJingle(rarity = 1) {
    const base = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const notes = rarity >= 4 ? base : base.slice(0, 3 + Math.min(2, rarity - 1));
    notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.09 }));
  },
  coin() {
    tone(1568, 0.1, { type: 'square', gain: 0.05 });
    tone(2093, 0.22, { type: 'square', gain: 0.05, delay: 0.07 });
  },
  buy() { sfx.coin(); tone(784, 0.18, { type: 'triangle', gain: 0.1, delay: 0.12 }); },
  denied() { tone(196, 0.2, { type: 'triangle', gain: 0.12 }); tone(185, 0.26, { type: 'triangle', gain: 0.12, delay: 0.13 }); },
  click() { tone(880, 0.05, { type: 'triangle', gain: 0.06 }); },
  bird() {
    const f = 2400 + Math.random() * 900;
    tone(f, 0.09, { gain: 0.035, slideTo: f * 1.25 });
    tone(f * 1.12, 0.08, { gain: 0.03, slideTo: f * 0.9, delay: 0.13 });
  },
  cricket() {
    for (let i = 0; i < 3; i++) tone(4200, 0.05, { gain: 0.018, delay: i * 0.09 });
  },
  frog() { tone(180, 0.16, { type: 'triangle', gain: 0.06, slideTo: 120 }); },
  dayEnd() {
    [392, 523.25, 659.25].forEach((f, i) =>
      tone(f, 0.5, { type: 'triangle', gain: 0.12, delay: i * 0.16 }));
  },
};
