// audio.js — tiny WebAudio bleeps generated in code, no audio files.
// Sound is OFF by default; the player toggles it with the SOUND button or M.
import { G } from './state.js';

let ctx = null;
function audioCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  return ctx;
}
export function blip(freq = 440, dur = 0.08, type = 'sine', vol = 0.12) {
  if (G.muted) return;
  const ac = audioCtx();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  } catch (e) { /* audio is cosmetic */ }
}
export const sfx = {
  thrust() { blip(180, 0.06, 'sawtooth', 0.03); },
  mine() { blip(520, 0.09, 'square', 0.08); },
  coin() { blip(880, 0.1, 'sine', 0.1); setTimeout(() => blip(1320, 0.12, 'sine', 0.1), 90); },
  scan() { blip(660, 0.15, 'sine', 0.09); setTimeout(() => blip(990, 0.2, 'sine', 0.09), 120); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.12), i * 130)); },
  alarm() { blip(220, 0.18, 'sawtooth', 0.1); },
  jump() { blip(330, 0.3, 'sine', 0.1); setTimeout(() => blip(660, 0.3, 'sine', 0.1), 150); },
  hit() { blip(140, 0.12, 'sawtooth', 0.12); },
};
