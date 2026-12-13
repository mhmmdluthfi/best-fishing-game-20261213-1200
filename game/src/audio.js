// audio.js — every sound is synthesized with WebAudio; no audio files.
// Cast whoosh, splash, bite plip, reel clicks, catch jingle and a soft
// harbour ambience of water and distant gulls. M toggles mute.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  /** Browsers require a gesture; call from the first input. */
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.startAmbience();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.2, from = 1200, to = 300, delay = 0, q = 0.8 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.45, { gain: 0.16, from: 500, to: 2400, q: 2.2 }); }
  splash(big = false) {
    this.noise(big ? 0.7 : 0.4, { gain: big ? 0.34 : 0.2, from: 1800, to: 350 });
    this.tone(big ? 220 : 330, 0.25, { gain: 0.08, slideTo: 90 });
  }
  plip() { this.tone(880, 0.14, { gain: 0.16, slideTo: 420 }); }
  bite() { this.plip(); this.tone(1320, 0.18, { gain: 0.18, slideTo: 660, delay: 0.07 }); }
  strike() { this.noise(0.2, { gain: 0.2, from: 900, to: 2600, q: 2 }); this.tone(520, 0.16, { gain: 0.12, slideTo: 980 }); }
  reelClick() { this.tone(1900, 0.03, { type: 'square', gain: 0.035 }); }
  tensionCreak(level) { this.tone(140 + level * 260, 0.12, { type: 'sawtooth', gain: 0.028 }); }
  snap() { this.noise(0.16, { gain: 0.3, from: 3200, to: 500, q: 3 }); this.tone(1500, 0.3, { gain: 0.1, slideTo: 180 }); }
  coin() { this.tone(1568, 0.1, { gain: 0.12 }); this.tone(2093, 0.22, { gain: 0.12, delay: 0.08 }); }
  buy() { this.coin(); this.tone(2637, 0.3, { gain: 0.1, delay: 0.16 }); }
  denied() { this.tone(196, 0.22, { type: 'triangle', gain: 0.14 }); this.tone(165, 0.3, { type: 'triangle', gain: 0.14, delay: 0.14 }); }
  catchJingle(rarityStars = 1) {
    const notes = [523, 659, 784, 1047, 1319, 1568];
    const count = 3 + Math.min(3, rarityStars);
    for (let i = 0; i < count; i++) {
      this.tone(notes[i], 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.11 });
    }
    this.splash(true);
  }
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) =>
      this.tone(f, 0.7, { type: 'triangle', gain: 0.14, delay: i * 0.22 }));
  }

  startAmbience() {
    if (this.ambientStarted || !this.ctx) return;
    this.ambientStarted = true;
    // Looping filtered noise = water lapping the pier posts.
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    const g = this.ctx.createGain(); g.gain.value = 0.12;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start(); lfo.start();
    // Occasional distant gull.
    const gull = () => {
      if (!this.muted) {
        const base = 1150 + Math.random() * 350;
        this.tone(base, 0.32, { type: 'sine', gain: 0.028, slideTo: base * 0.72 });
        this.tone(base * 1.06, 0.26, { type: 'sine', gain: 0.022, slideTo: base * 0.7, delay: 0.36 });
      }
      setTimeout(gull, 7000 + Math.random() * 9000);
    };
    setTimeout(gull, 3500);
  }
}
