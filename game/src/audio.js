// Embervale sound: every noise is synthesized with WebAudio — no audio files, no network.
// A soft wind-and-birds ambience, a plucked-string wander melody, and effects for
// footsteps, the sun-cart, lanterns, discoveries and quest rewards. Mute button + N key.
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.melodyTimer = 0;
    this.stepSide = 1;
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);
    this.startWind();
    this.startBirds();
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime + 0.15);
    return this.muted;
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(dur, vol = 0.1, filterFreq = 800, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }
  startWind() {
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
    const gain = this.ctx.createGain(); gain.gain.value = 0.055;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
  }
  startBirds() {
    const chirp = () => {
      if (!this.ctx) return;
      const base = 2400 + Math.random() * 1400;
      const notes = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < notes; i++) this.tone(base + Math.random() * 500, 0.11, 'sine', 0.028, base * 0.82, i * 0.16);
      this.birdTimer = setTimeout(chirp, 2600 + Math.random() * 5200);
    };
    this.birdTimer = setTimeout(chirp, 1400);
  }
  update(dt, dayAmount) {
    if (!this.ctx || this.muted) return;
    this.melodyTimer -= dt;
    if (this.melodyTimer <= 0) {
      this.melodyTimer = 3.4 + Math.random() * 3.4;
      // Pentatonic wander melody, plucked triangle with a soft fifth below.
      const scale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
      const note = scale[Math.floor(Math.random() * scale.length)];
      this.tone(note, 1.5, 'triangle', 0.055);
      this.tone(note / 2, 1.9, 'sine', 0.035, null, 0.02);
      if (Math.random() < 0.45) this.tone(scale[Math.floor(Math.random() * scale.length)], 1.2, 'triangle', 0.04, null, 0.55);
      if (dayAmount < 0.25 && Math.random() < 0.6) this.tone(4200, 0.07, 'sine', 0.012); // night cricket tick
    }
  }
  footstep(running) { this.stepSide *= -1; this.noise(0.09, running ? 0.05 : 0.032, 520 + this.stepSide * 90); }
  splash() { this.noise(0.28, 0.09, 1100); }
  jump() { this.tone(300, 0.16, 'sine', 0.05, 520); }
  land() { this.noise(0.12, 0.06, 420); }
  cartCreak(speed) { this.noise(0.16, Math.min(0.06, speed * 0.004), 300); this.tone(90 + speed * 2, 0.14, 'triangle', 0.02); }
  bell() { this.tone(1318.5, 1.1, 'sine', 0.11); this.tone(1975.5, 0.8, 'sine', 0.05, null, 0.02); }
  lanternLit() {
    this.noise(0.4, 0.07, 900);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 1.3, 'triangle', 0.09, null, i * 0.13));
    this.bell();
  }
  discovered() { [392, 523.25, 659.25].forEach((f, i) => this.tone(f, 1.0, 'triangle', 0.08, null, i * 0.16)); }
  shard() { this.tone(1567.98, 0.5, 'sine', 0.09, 2093); this.tone(2093, 0.7, 'sine', 0.05, null, 0.07); }
  questDone() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 1.5, 'triangle', 0.1, null, i * 0.15)); }
  talk() { this.tone(660, 0.09, 'triangle', 0.045, 780); }
  uiClick() { this.tone(880, 0.08, 'triangle', 0.05, 990); }
  fireworks() {
    this.noise(0.7, 0.16, 500);
    for (let i = 0; i < 7; i++) this.tone(900 + Math.random() * 1600, 0.35, 'sine', 0.04, 500, 0.12 + Math.random() * 0.4);
  }
}
