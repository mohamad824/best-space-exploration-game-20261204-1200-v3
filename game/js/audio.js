// Procedural WebAudio: every sound is synthesized, no audio files ship.
// The context starts on the first user gesture; headless runs stay silent.

let ctx = null;
let master = null;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch (err) {
    ctx = null;
  }
}

function tone(freqA, freqB, dur, type, gain, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  g.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const SOUNDS = {
  laser: () => tone(880, 220, 0.12, 'sawtooth', 0.16),
  hit: () => { tone(180, 60, 0.1, 'square', 0.2); noiseBurst(0.08, 0.12); },
  explosion: () => { noiseBurst(0.55, 0.5); tone(120, 30, 0.5, 'sine', 0.4); },
  scan: () => { tone(520, 1040, 0.22, 'sine', 0.16); tone(1040, 1560, 0.18, 'sine', 0.1, 0.12); },
  discovery: () => { tone(523, 523, 0.14, 'triangle', 0.2); tone(659, 659, 0.14, 'triangle', 0.2, 0.12); tone(784, 784, 0.24, 'triangle', 0.22, 0.24); },
  harvest: () => tone(340, 680, 0.16, 'triangle', 0.18),
  pickup: () => tone(660, 990, 0.12, 'sine', 0.18),
  repair: () => { tone(300, 300, 0.08, 'square', 0.1); tone(450, 450, 0.08, 'square', 0.1, 0.1); tone(600, 600, 0.16, 'square', 0.12, 0.2); },
  build: () => { tone(392, 392, 0.12, 'triangle', 0.2); tone(523, 523, 0.12, 'triangle', 0.2, 0.12); tone(659, 659, 0.2, 'triangle', 0.2, 0.24); },
  deny: () => tone(160, 110, 0.18, 'square', 0.16),
  jump: () => tone(120, 720, 0.5, 'sawtooth', 0.14),
  land: () => tone(400, 140, 0.35, 'sine', 0.2),
  ui: () => tone(700, 700, 0.05, 'sine', 0.08),
  levelup: () => { tone(523, 523, 0.1, 'triangle', 0.2); tone(659, 659, 0.1, 'triangle', 0.2, 0.1); tone(784, 784, 0.1, 'triangle', 0.2, 0.2); tone(1046, 1046, 0.28, 'triangle', 0.24, 0.3); },
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.22, i * 0.16)); },
  alarm: () => { tone(980, 980, 0.12, 'square', 0.12); tone(980, 980, 0.12, 'square', 0.12, 0.18); },
};

export function sfx(name) {
  const fn = SOUNDS[name];
  if (fn) fn();
}
