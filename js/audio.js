// Lightweight procedural Web Audio synthesizer for wind ambiance and UI chimes

let audioCtx = null;
let windGain = null;
let windFilter = null;
let initialized = false;
let muted = false;

export function initAudio() {
  if (initialized) {
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    audioCtx = new AudioContextClass();

    // Create a 2-second looping white noise buffer for wind ambiance
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    windFilter = audioCtx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 280;
    windFilter.Q.value = 1.4;

    windGain = audioCtx.createGain();
    windGain.gain.value = 0;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(audioCtx.destination);
    noise.start();

    initialized = true;
  } catch {
    // Ignore audio initialization failures
  }
}

export function setMuted(isMuted) {
  muted = isMuted;
  if (windGain && audioCtx && muted) {
    windGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
  }
}

export function isMuted() {
  return muted;
}

export function updateWindSound(windSpeed, crosswind, active) {
  if (!initialized || !audioCtx || !windGain || !windFilter) return;
  const now = audioCtx.currentTime;

  if (!active || muted) {
    windGain.gain.setTargetAtTime(0, now, 0.12);
    return;
  }

  const intensity = Math.max(0, Math.min(1, (windSpeed + Math.abs(crosswind) * 0.6) / 24));
  const targetGain = 0.015 + intensity * 0.095;
  const targetFreq = 180 + intensity * 520;

  windGain.gain.setTargetAtTime(targetGain, now, 0.15);
  windFilter.frequency.setTargetAtTime(targetFreq, now, 0.15);
}

export function playEqualizeChime() {
  if (!initialized || !audioCtx || muted) return;
  const now = audioCtx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;

    const start = now + i * 0.09;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.5);
  });
}
