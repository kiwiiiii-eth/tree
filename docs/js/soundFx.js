export class SoundFxManager {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.enabled) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.playLightToggle('normal');
    }
    return this.enabled;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, startOffset, duration, peakGain, type = 'sine', endFreq) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playOrnamentHang() {
    if (!this.enabled) return;
    this.playTone(988, 0, 0.22, 0.06, 'triangle');
    this.playTone(1480, 0.045, 0.28, 0.045, 'sine');
  }

  playLightToggle(level = 'normal') {
    if (!this.enabled) return;
    const base = level === 'bright' ? 659 : level === 'normal' ? 523 : 440;
    this.playTone(base, 0, 0.16, 0.055, 'sine');
    this.playTone(base * 1.25, 0.05, 0.24, 0.05, 'triangle');
  }

  playBoxShake(step) {
    if (!this.enabled) return;
    const baseFreq = step <= 1 ? 260 : 340;
    this.playTone(baseFreq, 0, 0.09, 0.075, 'triangle', baseFreq * 1.45);
    this.playTone(baseFreq * 1.9, 0.045, 0.08, 0.04, 'sine');
  }

  playBoxReveal() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const bufferSize = Math.floor(ctx.sampleRate * 0.18);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1600, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(3400, ctx.currentTime + 0.16);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.055, ctx.currentTime);
        nGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start();
      } catch {
        // Ignore noise buffer error
      }
    }
    this.playTone(523.25, 0.02, 0.24, 0.06, 'triangle');
    this.playTone(659.25, 0.09, 0.26, 0.06, 'triangle');
    this.playTone(783.99, 0.16, 0.3, 0.065, 'triangle');
    this.playTone(1046.5, 0.23, 0.48, 0.075, 'sine');
  }
}
