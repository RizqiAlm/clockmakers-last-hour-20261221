// audio.js — every sound is synthesized with WebAudio: soft clicks for
// searching, a clunk for locks, a ratchet for the gear dial, the tower
// bell for the win, and a low toll when time runs out. No audio files.

let audioContext = null;
let masterGain = null;
let muted = false;

// Browsers only allow sound after a gesture, so the context is built
// lazily on the first click or key press.
export function wakeAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  audioContext = new AudioCtor();
  masterGain = audioContext.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(audioContext.destination);
  return audioContext;
}

export function setMuted(nextMuted) {
  muted = nextMuted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

// One enveloped oscillator note; the building block for everything.
function tone(frequency, seconds, options = {}) {
  const ctx = wakeAudio();
  if (!ctx || muted) return;
  const start = ctx.currentTime + (options.delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type || "sine";
  osc.frequency.setValueAtTime(frequency, start);
  if (options.slideTo) {
    osc.frequency.exponentialRampToValueAtTime(options.slideTo, start + seconds);
  }
  const peak = options.volume || 0.18;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

// Short filtered noise burst: drawer slides, paper, metal scrapes.
function noiseBurst(seconds, options = {}) {
  const ctx = wakeAudio();
  if (!ctx || muted) return;
  const start = ctx.currentTime + (options.delay || 0);
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = options.filterType || "bandpass";
  filter.frequency.value = options.frequency || 900;
  filter.Q.value = options.q || 0.8;
  const gain = ctx.createGain();
  gain.gain.value = options.volume || 0.12;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  source.start(start);
}

export function playClick() {
  tone(620, 0.07, { type: "triangle", volume: 0.1 });
  noiseBurst(0.04, { frequency: 1800, volume: 0.04 });
}

export function playSearch() {
  noiseBurst(0.22, { frequency: 700, volume: 0.1 });
  tone(240, 0.12, { type: "triangle", volume: 0.06, delay: 0.05 });
}

export function playPickup() {
  tone(660, 0.12, { type: "triangle", volume: 0.14 });
  tone(990, 0.16, { type: "triangle", volume: 0.12, delay: 0.08 });
}

export function playKeypadBeep(digit) {
  const base = 520 + (Number(digit) || 0) * 45;
  tone(base, 0.1, { type: "square", volume: 0.05 });
}

export function playKeypadReject() {
  tone(180, 0.22, { type: "square", volume: 0.08 });
  tone(150, 0.28, { type: "square", volume: 0.08, delay: 0.16 });
}

export function playLockOpen() {
  noiseBurst(0.08, { frequency: 2400, volume: 0.12 });
  tone(320, 0.18, { type: "triangle", volume: 0.16, delay: 0.06 });
  tone(640, 0.3, { type: "triangle", volume: 0.14, delay: 0.16 });
  tone(960, 0.36, { type: "sine", volume: 0.1, delay: 0.26 });
}

export function playLockedRattle() {
  noiseBurst(0.07, { frequency: 1500, volume: 0.14 });
  noiseBurst(0.07, { frequency: 1100, volume: 0.12, delay: 0.1 });
  tone(140, 0.16, { type: "triangle", volume: 0.12 });
}

export function playGearRatchet() {
  noiseBurst(0.05, { frequency: 2000, volume: 0.1, q: 2 });
  tone(210, 0.1, { type: "triangle", volume: 0.1, delay: 0.02 });
}

export function playOilSqueak() {
  tone(900, 0.28, { type: "sine", volume: 0.07, slideTo: 1400 });
}

export function playClockTick() {
  noiseBurst(0.03, { frequency: 2600, volume: 0.05, q: 3 });
}

// The great bell: a low fundamental with inharmonic partials.
export function playBellToll(delay = 0, volume = 0.22) {
  tone(196, 2.4, { type: "sine", volume, delay });
  tone(294, 1.8, { type: "sine", volume: volume * 0.55, delay });
  tone(466, 1.1, { type: "sine", volume: volume * 0.3, delay });
  tone(98, 2.8, { type: "sine", volume: volume * 0.8, delay });
}

export function playWinFanfare() {
  playBellToll(0, 0.2);
  tone(523, 0.35, { type: "triangle", volume: 0.14, delay: 0.15 });
  tone(659, 0.35, { type: "triangle", volume: 0.14, delay: 0.35 });
  tone(784, 0.6, { type: "triangle", volume: 0.16, delay: 0.55 });
  playBellToll(0.9, 0.14);
}

export function playLoseToll() {
  playBellToll(0, 0.24);
  playBellToll(1.1, 0.2);
  tone(220, 1.2, { type: "triangle", volume: 0.1, delay: 0.4, slideTo: 164 });
}
