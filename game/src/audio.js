// All sound is synthesized with WebAudio: no audio files, no network.
// One job: bleeps, chimes, creaks and the win arpeggio, plus quiet rain.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainGain = null;
    this.rainOn = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.rainGain) this.rainGain.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.1, filterFreq = 800, when = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt).connect(g).connect(ctx.destination);
    src.start(t0);
  }

  click() { this.tone(660, 0.07, 'triangle', 0.07); }
  hover() { this.tone(880, 0.04, 'sine', 0.03); }
  pickup() { this.tone(523, 0.12, 'sine', 0.1); this.tone(784, 0.18, 'sine', 0.1, 0.09); }
  denied() { this.tone(220, 0.16, 'square', 0.05, 0, 160); }
  page() { this.noise(0.18, 0.08, 2400); }
  creak() { this.tone(140, 0.5, 'sawtooth', 0.04, 0, 90); this.noise(0.4, 0.05, 500); }
  purr() { this.tone(90, 0.4, 'sine', 0.08, 0, 120); this.tone(90, 0.4, 'sine', 0.06, 0.45, 120); }
  unlock() { this.tone(392, 0.1, 'triangle', 0.1); this.tone(587, 0.14, 'triangle', 0.1, 0.1); }
  pour() { this.noise(0.5, 0.07, 1200); }
  ignite() {
    this.noise(0.7, 0.14, 3000);
    this.tone(220, 0.6, 'sine', 0.08, 0.1, 440);
    this.tone(330, 0.9, 'sine', 0.07, 0.35, 660);
  }
  win() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.1, i * 0.13));
  }
  step() { this.noise(0.05, 0.03, 700); }

  startRain() {
    if (this.rainOn) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.rainOn = true;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1400;
    filt.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.value = this.muted ? 0 : 0.035;
    src.connect(filt).connect(g).connect(ctx.destination);
    src.start();
    this.rainGain = g;
  }
}
