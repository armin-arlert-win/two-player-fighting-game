// audio.js — all sound is synthesized with WebAudio, no audio files.
// Short blips and noise bursts: punch thud, kick snap, block tick,
// special whoosh, round bell, KO sting. Silent until the first key press
// (browsers block audio before a user gesture).

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, cutoff) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  punch() { noiseBurst(0.09, 0.5, 900); tone(140, 0.08, 'square', 0.25, 60); },
  kick() { noiseBurst(0.12, 0.55, 600); tone(100, 0.12, 'square', 0.3, 45); },
  block() { tone(1200, 0.05, 'triangle', 0.2, 900); },
  whiff() { noiseBurst(0.06, 0.12, 2400); },
  special() { noiseBurst(0.25, 0.4, 1800); tone(300, 0.25, 'sawtooth', 0.18, 900); },
  jump() { tone(220, 0.1, 'sine', 0.12, 420); },
  bell() { tone(880, 0.5, 'sine', 0.3); tone(1320, 0.4, 'sine', 0.15); },
  ko() { tone(220, 0.7, 'sawtooth', 0.3, 55); noiseBurst(0.5, 0.4, 500); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.25), i * 110)); },
};

export function toggleMute() { muted = !muted; return muted; }
