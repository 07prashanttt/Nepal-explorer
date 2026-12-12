export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.ambientTimer = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.init();
    this.enabled = !this.enabled;
    return this.enabled;
  }

  playTone(freq, duration = 0.18, type = 'sine', gainVal = 0.12) {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playEffect(name) {
    if (name === 'horn') {
      this.playTone(290, 0.25, 'sawtooth', 0.15);
      setTimeout(() => this.playTone(365, 0.3, 'sawtooth', 0.15), 90);
    } else if (name === 'coin') {
      this.playTone(880, 0.12, 'triangle', 0.14);
      setTimeout(() => this.playTone(1320, 0.2, 'triangle', 0.14), 80);
    } else if (name === 'bell') {
      this.playTone(1046, 0.7, 'sine', 0.18);
    } else if (name === 'hit') {
      this.playTone(180, 0.14, 'square', 0.2);
    }
  }

  updateAmbient(dt, weather) {
    if (!this.enabled || !this.ctx) return;
    this.ambientTimer += dt;
    if (this.ambientTimer > 4.5) {
      this.ambientTimer = 0;
      if (weather === 'Monsoon Rain') {
        this.playTone(110, 0.6, 'triangle', 0.03);
      } else {
        // Gentle Terai bird chirp
        const base = 1400 + Math.random() * 600;
        this.playTone(base, 0.09, 'sine', 0.03);
        setTimeout(() => this.playTone(base * 1.18, 0.1, 'sine', 0.03), 100);
      }
    }
  }
}
