let audioCtx = null;
let ringInterval = null;
let unlockBound = false;

function ensureAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function bindUnlockOnce() {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;
  const unlock = () => {
    ensureAudioContext();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

bindUnlockOnce();

function playTone(ctx, freqA, freqB, startTime, duration, peakGain = 0.25) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = 'sine';
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(freqA, startTime);
  osc2.frequency.setValueAtTime(freqB, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.03);
  gain.gain.setValueAtTime(peakGain, startTime + duration - 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.02);
  osc2.stop(startTime + duration + 0.02);
}

function playOutgoingRingback() {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Standard ringback tone (440Hz + 480Hz)
    playTone(ctx, 440, 480, now, 0.45, 0.2);
    playTone(ctx, 440, 480, now + 0.6, 0.45, 0.2);
  } catch {
    // Ignore audio context errors when autoplay is blocked
  }
}

function playIncomingRingtone() {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Distinct melodic incoming ringtone chime
    playTone(ctx, 523.25, 659.25, now, 0.22, 0.28);
    playTone(ctx, 659.25, 783.99, now + 0.26, 0.22, 0.28);
    playTone(ctx, 783.99, 1046.5, now + 0.52, 0.35, 0.28);
  } catch {
    // Ignore audio context errors when autoplay is blocked
  }
}

export function startRingtone(mode = 'outgoing') {
  stopRingtone();
  const fn = mode === 'incoming' ? playIncomingRingtone : playOutgoingRingback;
  fn();
  ringInterval = setInterval(fn, mode === 'incoming' ? 1800 : 2400);
}

export function stopRingtone() {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
}
