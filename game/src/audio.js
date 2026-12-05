// EMBERLINE DRIFT — sound: tiny WebAudio synth bleeps, generated in code.
// No audio files, no network: scan chirp, survey chime, purchase clink,
// gate fanfare, alarm. Muted until the first key press (browser autoplay rule).
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur);
}

export function sfxScan() { tone(880, 0.18, 'sine', 0.07); tone(1320, 0.22, 'sine', 0.05, 0.08); }
export function sfxSurvey() { tone(523, 0.15, 'triangle', 0.09); tone(784, 0.2, 'triangle', 0.09, 0.1); tone(1046, 0.3, 'triangle', 0.07, 0.2); }
export function sfxBuy() { tone(660, 0.1, 'square', 0.05); tone(990, 0.16, 'square', 0.05, 0.07); }
export function sfxGate() { tone(392, 0.25, 'sawtooth', 0.05); tone(523, 0.25, 'sawtooth', 0.05, 0.15); tone(784, 0.5, 'sawtooth', 0.06, 0.3); }
export function sfxAlarm() { tone(220, 0.25, 'sawtooth', 0.08); tone(180, 0.25, 'sawtooth', 0.08, 0.2); }
export function sfxThrust() { tone(90, 0.12, 'sawtooth', 0.02); }
export function toggleMute() { muted = !muted; return muted; }
