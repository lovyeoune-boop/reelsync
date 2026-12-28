/**
 * Client-side Web Audio API beat synthesizer for ReelSync.
 * Triggers crisp percussive hits and melodic chords synced to cut timestamps.
 */

class BeatAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.65;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Triggers a single beat hit in real-time during preview playback.
   */
  triggerCutHit(slotIndex = 0, isDrop = false, style = 'trap') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    scheduleHit(ctx, this.masterGain, ctx.currentTime, slotIndex, isDrop, style);
  }
}

/**
 * Schedules a beat hit at an exact AudioContext timestamp (used by both live preview
 * and Canvas/MediaRecorder export).
 */
export function scheduleHit(ctx, destination, when, slotIndex = 0, isDrop = false, style = 'trap') {
  // 1. Punchy sub kick on every cut (heavier on drop indices)
  const kickOsc = ctx.createOscillator();
  const kickGain = ctx.createGain();
  kickOsc.type = 'sine';
  const startFreq = isDrop ? 165 : 130;
  kickOsc.frequency.setValueAtTime(startFreq, when);
  kickOsc.frequency.exponentialRampToValueAtTime(42, when + 0.14);

  kickGain.gain.setValueAtTime(isDrop ? 0.8 : 0.52, when);
  kickGain.gain.exponentialRampToValueAtTime(0.001, when + 0.22);

  kickOsc.connect(kickGain);
  kickGain.connect(destination);
  kickOsc.start(when);
  kickOsc.stop(when + 0.24);

  // 2. Crisp transient click / hi-hat snap
  const hatOsc = ctx.createOscillator();
  const hatGain = ctx.createGain();
  hatOsc.type = style === 'lofi' ? 'triangle' : 'square';
  hatOsc.frequency.setValueAtTime(isDrop ? 1480 : 980, when);
  hatOsc.frequency.exponentialRampToValueAtTime(320, when + 0.045);

  hatGain.gain.setValueAtTime(isDrop ? 0.18 : 0.09, when);
  hatGain.gain.exponentialRampToValueAtTime(0.001, when + 0.05);

  hatOsc.connect(hatGain);
  hatGain.connect(destination);
  hatOsc.start(when);
  hatOsc.stop(when + 0.06);

  // 3. Harmonic synth pluck on beat drops or every 2nd cut
  if (isDrop || slotIndex % 2 === 0) {
    const scale = [220, 261.63, 293.66, 329.63, 392.0, 440.0];
    const freq = scale[slotIndex % scale.length];
    const padOsc = ctx.createOscillator();
    const padFilter = ctx.createBiquadFilter();
    const padGain = ctx.createGain();

    padOsc.type = style === 'hyper' ? 'sawtooth' : 'triangle';
    padOsc.frequency.setValueAtTime(freq, when);

    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(isDrop ? 2200 : 1200, when);
    padFilter.frequency.exponentialRampToValueAtTime(360, when + 0.28);

    padGain.gain.setValueAtTime(isDrop ? 0.24 : 0.14, when);
    padGain.gain.exponentialRampToValueAtTime(0.001, when + 0.3);

    padOsc.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(destination);
    padOsc.start(when);
    padOsc.stop(when + 0.32);
  }
}

export const beatAudio = new BeatAudioEngine();
