// Synthesised sound effects with the Web Audio API: no audio files, nothing to
// load over the network. Everything is guarded, so a browser without audio (or a
// headless screenshot run) simply stays silent.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this.ensure() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ensure() || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Silence is fine.
    }
  }

  noise(dur, vol, lowpass) {
    if (!this.ensure() || !this.enabled) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(now);
    } catch {
      // Silence is fine.
    }
  }

  hit(move) {
    if (move === 'special') { this.noise(0.3, 0.5, 900); this.tone(90, 0.3, 'sawtooth', 0.4, 40); }
    else if (move === 'heavy') { this.noise(0.16, 0.4, 1200); this.tone(140, 0.14, 'square', 0.3, 70); }
    else { this.noise(0.08, 0.3, 1800); this.tone(220, 0.07, 'square', 0.22, 120); }
  }

  block() {
    this.tone(520, 0.08, 'triangle', 0.25, 380);
    this.noise(0.05, 0.15, 3200);
  }

  jump() { this.tone(280, 0.12, 'sine', 0.18, 520); }
  dash() { this.noise(0.1, 0.18, 2400); }
  bell() { this.tone(880, 0.5, 'sine', 0.3); this.tone(1320, 0.4, 'sine', 0.15); }
  ko() { this.tone(70, 0.7, 'sawtooth', 0.4, 30); this.noise(0.5, 0.4, 700); }
  specialReady() { this.tone(660, 0.1, 'sine', 0.2, 990); }
}
