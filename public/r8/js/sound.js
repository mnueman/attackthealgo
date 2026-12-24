// The car's own recorded cold start and idle, plus rev layers built from its firing order.
export class Sound {
  constructor() { this.on = false; this.buf = {}; this.ctx = null; this.rpm = 0; this.want = 0; }
  async unlock() {
    if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createGain(); this.out.gain.value = .85; const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 26; const c = this.ctx.createDynamicsCompressor(); this.out.connect(hp); hp.connect(c); c.connect(this.ctx.destination); }
    if (this.ctx.state !== 'running') await this.ctx.resume(); this.on = true; await this.load();
  }
  async load() {
    if (this.loading) return this.loading; const get = async (n, f) => { try { this.buf[n] = await this.ctx.decodeAudioData(await (await fetch(`a/${f}`)).arrayBuffer()); } catch (e) { /* no sound is fine */ } };
    this.loading = Promise.all([get('start', 'start.mp3'), get('idle', 'idle.wav'), get(2600, 'rev2600.wav'), get(4300, 'rev4300.wav'), get(6300, 'rev6300.wav'), get(8500, 'rev8500.wav')]); return this.loading;
  }
  async start() { await this.unlock(); const b = this.buf.start; if (!b || !this.on) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.connect(g); g.connect(this.out); s.start(); this.first = { s, g, t: this.ctx.currentTime }; s.onended = () => { this.first = null; }; return b.duration; }
  // running engine: neighbouring layers cross over, each pitched to the exact speed
  run(rpm) {
    if (!this.on || !this.buf.idle || !this.buf[8500]) return;
    if (!this.lay) { this.lay = [[1274, 'idle', .8], [2600, 2600, .62], [4300, 4300, .60], [6300, 6300, .56], [8500, 8500, .54]].map(([r, k, v]) => { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[k]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(0, Math.random() * .5); return { r, s, g, v }; }); if (this.first) this.first.g.gain.setTargetAtTime(0, this.ctx.currentTime, .25); }
    const t = this.ctx.currentTime, L = this.lay; let i = 0; while (i < L.length - 2 && rpm > L[i + 1].r) i++; const f = Math.min(1, Math.max(0, (rpm - L[i].r) / (L[i + 1].r - L[i].r))), vol = .30 + .55 * Math.min(1, rpm / 8500);
    L.forEach((l, k) => { l.s.playbackRate.setTargetAtTime(Math.max(.4, rpm / l.r), t, .03); const w = k === i ? Math.cos(f * Math.PI / 2) : k === i + 1 ? Math.sin(f * Math.PI / 2) : 0; l.g.gain.setTargetAtTime(this.on ? w * l.v * vol : 0, t, .05); });
  }
  stop() { if (!this.lay) return; const t = this.ctx.currentTime; for (const l of this.lay) { l.g.gain.setTargetAtTime(0, t, .18); l.s.stop(t + 1.2); } this.lay = null; }
  mute() { this.on = false; this.stop(); if (this.first) { this.first.g.gain.setTargetAtTime(0, this.ctx.currentTime, .1); } }
  tick(f = 1900, v = .05) { if (!this.on || !this.ctx) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .4, t + .04); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + .07); }
}
