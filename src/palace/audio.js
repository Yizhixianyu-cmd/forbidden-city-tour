// Procedural traditional Chinese pentatonic ambient soundscape (宫商角徵羽)
// Uses pure Web Audio API synthesis with zero external audio assets.

const PENTATONIC_HZ = [
  293.66, // D4 宫
  329.63, // E4 商
  369.99, // F#4 角
  440.0,  // A4 徵
  493.88, // B4 羽
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  880.0   // A5
];

export class PalaceSoundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.windGain = null;
    this.enabled = false;
    this.timer = null;
    this.lastIdx = 3;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;

    // Gentle warm stereo echo feedback for courtyard acoustic resonance
    this.delay = this.ctx.createDelay(1.2);
    this.delay.delayTime.value = 0.42;
    this.feedback = this.ctx.createGain();
    this.feedback.gain.value = 0.34;
    this.delayFilter = this.ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 1400;

    this.delay.connect(this.delayFilter);
    this.delayFilter.connect(this.feedback);
    this.feedback.connect(this.delay);
    this.delayFilter.connect(this.master);

    this.master.connect(this.ctx.destination);

    // Subtle winter breeze filtered pink-ish noise
    const bufSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.14;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.9;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    noise.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    noise.start();
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? 0.34 : 0, now, 0.35);

    if (this.enabled) {
      this.playPluck(PENTATONIC_HZ[5], 0.24);
      this.scheduleNextNote();
    } else if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    return this.enabled;
  }

  scheduleNextNote() {
    if (!this.enabled) return;
    const waitMs = 1500 + Math.random() * 2400;
    this.timer = setTimeout(() => {
      if (!this.enabled) return;
      const step = Math.floor(Math.random() * 5) - 2;
      this.lastIdx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, this.lastIdx + step));
      const freq = PENTATONIC_HZ[this.lastIdx];
      this.playPluck(freq, 0.14 + Math.random() * 0.08);
      // Occasional delicate octave or fifth grace note
      if (Math.random() > 0.62) {
        const graceIdx = Math.min(PENTATONIC_HZ.length - 1, this.lastIdx + 2);
        setTimeout(() => {
          if (this.enabled) this.playPluck(PENTATONIC_HZ[graceIdx], 0.1);
        }, 280);
      }
      this.scheduleNextNote();
    }, waitMs);
  }

  playPluck(freq, volume = 0.18) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.15), now + 1.8);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.8);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.delay);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.9);
    osc2.stop(now + 2.9);
  }

  playArrivalChime() {
    if (!this.ctx || !this.enabled) return;
    // Soft two-note pentatonic chime when gliding to a new palace hall
    this.playPluck(440.0, 0.16);
    setTimeout(() => {
      if (this.enabled) this.playPluck(587.33, 0.18);
    }, 210);
  }
}
