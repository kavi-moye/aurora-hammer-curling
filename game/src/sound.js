"use strict";
/* Aurora Hammer — every sound is synthesised with WebAudio: the rumble of
   granite on pebbled ice, the clack of a takeout, brooms swishing, and a
   small chime when an end is scored. No audio files, no network. */

const Sound = {
  ctx: null,
  muted: false,
  slideGain: null,
  slideFilter: null,
  sweepGain: null,

  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(ctx.destination);

    // Looping filtered noise = a stone rumbling over the pebble.
    const noise = this.noiseBuffer();
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = noise; slideSrc.loop = true;
    this.slideFilter = ctx.createBiquadFilter();
    this.slideFilter.type = "bandpass"; this.slideFilter.frequency.value = 420; this.slideFilter.Q.value = 0.7;
    this.slideGain = ctx.createGain(); this.slideGain.gain.value = 0;
    slideSrc.connect(this.slideFilter).connect(this.slideGain).connect(this.master);
    slideSrc.start();

    // A brighter, breathier loop for the brooms.
    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = noise; sweepSrc.loop = true; sweepSrc.playbackRate.value = 1.7;
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = "highpass"; sweepFilter.frequency.value = 2400;
    this.sweepGain = ctx.createGain(); this.sweepGain.gain.value = 0;
    sweepSrc.connect(sweepFilter).connect(this.sweepGain).connect(this.master);
    sweepSrc.start();
    return true;
  },

  noiseBuffer() {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;      // soften towards brown noise
      data[i] = last * 2.4;
    }
    return buf;
  },

  /* Called every frame while a stone slides. */
  setSlide(speed, sweeping) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const level = this.muted ? 0 : clamp(speed / 560, 0, 1) * 0.20;
    this.slideGain.gain.setTargetAtTime(level, t, 0.08);
    this.slideFilter.frequency.setTargetAtTime(300 + speed * 0.9, t, 0.1);
    const swish = (!this.muted && sweeping && speed > 30) ? 0.10 : 0;
    this.sweepGain.gain.setTargetAtTime(swish, t, 0.05);
  },

  silence() { this.setSlide(0, false); },

  tone(freq, dur, type, gain, when, slideTo) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },

  release() { this.tone(210, 0.16, "triangle", 0.10, 0, 130); },

  clack(strength) {
    if (!this.ctx || this.muted) return;
    const s = clamp(strength, 0, 1);
    this.tone(1850 + Math.random() * 500, 0.07, "square", 0.05 + s * 0.13);
    this.tone(640, 0.11, "triangle", 0.10 + s * 0.16);
    this.tone(290, 0.16, "sine", 0.08 + s * 0.12);
  },

  boards() { this.tone(140, 0.22, "triangle", 0.14, 0, 82); },

  scoreChime(points) {
    const base = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < Math.min(2 + points, 4); i++) {
      this.tone(base[i], 0.55, "sine", 0.11, i * 0.11);
      this.tone(base[i] * 2, 0.3, "sine", 0.035, i * 0.11);
    }
  },

  blankEnd() { this.tone(392, 0.4, "sine", 0.09); this.tone(329.63, 0.55, "sine", 0.09, 0.16); },

  fanfare(won) {
    const notes = won ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
                      : [440, 415.3, 349.23, 293.66];
    notes.forEach((f, i) => this.tone(f, 0.7, "triangle", 0.12, i * 0.14));
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.silence();
    return this.muted;
  }
};
