// audio.js — every sound is synthesized with WebAudio: sword clashes, bow
// twangs, cinder blasts, healing chimes and a low war-drum under the battle.

let ctx = null;
let muted = false;
let drumTimer = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (muted) stopDrums();
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.15, filterFreq = 1200, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  select() { tone(660, 0.07, "triangle", 0.06); },
  move() { noise(0.12, 0.05, 700); tone(180, 0.1, "sine", 0.04, 120); },
  sword() { noise(0.16, 0.16, 3200); tone(1400, 0.12, "square", 0.03, 500); },
  bow() { tone(900, 0.14, "triangle", 0.08, 240); noise(0.08, 0.05, 2400); },
  hit() { noise(0.2, 0.2, 900); tone(120, 0.2, "sine", 0.16, 55); },
  crit() { noise(0.3, 0.24, 1600); tone(880, 0.25, "sawtooth", 0.07, 220); },
  miss() { noise(0.18, 0.07, 4000); tone(1200, 0.16, "sine", 0.04, 700); },
  nova() { noise(0.55, 0.3, 500); tone(90, 0.55, "sine", 0.25, 38); tone(520, 0.3, "sawtooth", 0.05, 90, 0.03); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.28, "sine", 0.07, null, i * 0.09)); },
  mark() { tone(1180, 0.12, "triangle", 0.08); tone(1560, 0.16, "triangle", 0.07, null, 0.08); },
  shield() { tone(240, 0.22, "triangle", 0.12, 180); noise(0.1, 0.06, 1500); },
  death() { tone(300, 0.45, "sawtooth", 0.08, 60); noise(0.35, 0.12, 600); },
  horn() { [392, 523].forEach((f, i) => tone(f, 0.4, "sawtooth", 0.06, null, i * 0.16)); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, "triangle", 0.1, null, i * 0.15)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, "triangle", 0.1, null, i * 0.18)); },
};

export function startDrums() {
  if (muted || drumTimer) return;
  let beat = 0;
  drumTimer = setInterval(() => {
    if (muted) return;
    tone(beat % 4 === 0 ? 82 : 64, 0.22, "sine", beat % 4 === 0 ? 0.1 : 0.055, 42);
    if (beat % 8 === 6) noise(0.06, 0.025, 3000);
    beat++;
  }, 620);
}
export function stopDrums() {
  if (drumTimer) { clearInterval(drumTimer); drumTimer = null; }
}
