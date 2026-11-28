export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ freq = 440, endFreq = 440, duration = 0.12, type = 'triangle', gain = 0.14 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playJump() {
    this.playTone({ freq: 260, endFreq: 520, duration: 0.14, type: 'sine', gain: 0.14 });
  }

  playDash() {
    this.playTone({ freq: 580, endFreq: 210, duration: 0.18, type: 'sawtooth', gain: 0.1 });
  }

  playHide() {
    this.playTone({ freq: 240, endFreq: 160, duration: 0.11, type: 'triangle', gain: 0.12 });
  }

  playPickup() {
    this.playTone({ freq: 520, endFreq: 880, duration: 0.12, type: 'sine', gain: 0.13 });
  }

  playAlert() {
    this.playTone({ freq: 680, endFreq: 920, duration: 0.15, type: 'square', gain: 0.08 });
  }

  playHit() {
    this.playTone({ freq: 180, endFreq: 65, duration: 0.25, type: 'sawtooth', gain: 0.18 });
  }

  playWin() {
    this.playTone({ freq: 523, endFreq: 784, duration: 0.22, type: 'triangle', gain: 0.16 });
    setTimeout(() => this.playTone({ freq: 659, endFreq: 1046, duration: 0.28, type: 'triangle', gain: 0.16 }), 140);
  }
}
