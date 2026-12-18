// Tiny synthesized sound kit — no audio files, everything is WebAudio.
// A soft table thock for cards, a crack for hits, a chime for mends,
// and a little arpeggio when the duel ends. M toggles mute.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sound = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  deal() { noise(0.09, 0.05); },
  play() { noise(0.07, 0.09); tone(320, 0.09, 'triangle', 0.06, 520); },
  hit(big = false) { noise(0.16, big ? 0.2 : 0.12); tone(big ? 90 : 130, 0.22, 'sawtooth', 0.1, 45); },
  blocked() { tone(660, 0.12, 'square', 0.05, 440); noise(0.05, 0.04); },
  heal() { tone(523, 0.18, 'sine', 0.09); tone(784, 0.24, 'sine', 0.09, null, 0.09); },
  shield() { tone(392, 0.16, 'triangle', 0.1, 587); },
  combo() { tone(880, 0.12, 'triangle', 0.1); tone(1175, 0.18, 'triangle', 0.1, null, 0.07); },
  turn() { tone(440, 0.1, 'sine', 0.06, 554); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.11, null, i * 0.16)); },
};
