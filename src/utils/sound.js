// Lightweight Web Audio API sound effects (no external files required)
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.12, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playClickSound(muted) {
  if (muted) return;
  playTone(520, 0.06, 'triangle', 0.07);
}

export function playTickSound(muted, urgent = false) {
  if (muted) return;
  playTone(urgent ? 880 : 620, 0.05, 'sine', urgent ? 0.09 : 0.05);
}

export function playCorrectSound(muted) {
  if (muted) return;
  playTone(523.25, 0.14, 'triangle', 0.13, 0);
  playTone(659.25, 0.14, 'triangle', 0.13, 0.08);
  playTone(783.99, 0.22, 'triangle', 0.14, 0.16);
}

export function playWrongSound(muted) {
  if (muted) return;
  playTone(260, 0.18, 'sawtooth', 0.08, 0);
  playTone(196, 0.28, 'sawtooth', 0.08, 0.12);
}

export function playTimeUpSound(muted) {
  if (muted) return;
  playTone(392, 0.14, 'square', 0.07, 0);
  playTone(311, 0.28, 'square', 0.07, 0.12);
}

export function playFanfareSound(muted) {
  if (muted) return;
  playTone(523.25, 0.16, 'triangle', 0.12, 0);
  playTone(659.25, 0.16, 'triangle', 0.12, 0.12);
  playTone(783.99, 0.16, 'triangle', 0.12, 0.24);
  playTone(1046.5, 0.42, 'triangle', 0.14, 0.36);
}
