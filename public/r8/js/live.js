// The live car behind the page: one camera that flies from section to section, lamps that switch on, one lamp in the visitor's hand.
import { Car3D } from './car3d.js';
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => a + (b - a) * t;

// a camera as direction, height and distance round the point it looks at, so that a flight goes round the car and never through it
export const orbit = (p) => { const d = sub(p.eye, p.at), r = len(d); return { at: p.at, r, az: Math.atan2(d[0], -d[1]), el: Math.asin(d[2] / r), mm: p.mm }; };
export const pose = (o) => ({ eye: add(o.at, [Math.sin(o.az) * Math.cos(o.el) * o.r, -Math.cos(o.az) * Math.cos(o.el) * o.r, Math.sin(o.el) * o.r]), at: o.at, mm: o.mm });
export const between = (a, b, t) => { let d = b.az - a.az; d -= Math.round(d / 6.2832) * 6.2832; return { at: a.at.map((x, i) => lerp(x, b.at[i], t)), r: Math.exp(lerp(Math.log(a.r), Math.log(b.r), t)), az: a.az + d * t, el: lerp(a.el, b.el, t), mm: lerp(a.mm, b.mm, t) }; };

export class Live {
  constructor(canvas) { this.c = canvas; this.gain = {}; this.near = [.6, .45]; this.kind = ''; this.ready = false; this.full = false; }
  // the light front view first, then everything else while the visitor looks
  async start(onReady) {
    const car = this.car = new Car3D(this.c, { base: 'm/' }); await car.init(); await car.load('first'); car.studio('hall'); this.kind = 'hall'; car.lampGain({ sky: 0, line_left: 0, line_right: 0, nose: 0, back: 0, edge_left: 0, edge_right: 0 }); car.lamps(0);
    await car.compiled(); this.can = true; const t0 = performance.now(); while ((car.wait || !this.drawn) && performance.now() - t0 < 20000) await new Promise((r) => requestAnimationFrame(r)); this.ready = true; onReady?.();
    for (const g of ['outside', 'engine', 'running', 'cabin', 'systems']) { await new Promise((r) => (window.requestIdleCallback ?? setTimeout)(r, { timeout: 900 })); await car.load(g); this.have = [...(this.have ?? []), g]; }
    await car.compiled(); this.full = true;
  }
  lens(mm) { const a = this.c.clientWidth / this.c.clientHeight; return a < 16 / 9 && a >= 1 ? mm * (16 / 9) / a : mm; }      // same crop as a picture that covers the window
  gains(g) { let d = false; for (const k in g) if (Math.abs((this.gain[k] ?? -1) - g[k]) > .003) d = true; if (d) { this.gain = { ...g }; this.car.lampGain(g); } }
  lamps(k) { if (Math.abs((this.glow ?? -1) - k) > .003) { this.glow = k; this.car.lamps(k); } }
  studio(kind, id = null, o = {}) { const k = kind + (id ?? '') + (o.az ?? '').toString().slice(0, 6) + (o.el ?? '').toString().slice(0, 6); if (k === this.kind) return; this.kind = k; this.car.studio(kind, id, o); if (kind === 'piece') { this.gain = {}; this.car.lampGain({ key: 1, side: 1, strip_right: 1, strip_left: 1, top: 1, fill: 1 }); } }
  only(id) { if (this.solo !== id) { this.solo = id; this.car.only(id); } }
  explode(t) { if (Math.abs((this.apart ?? 0) - t) > .0005) { this.apart = t; this.car.explode(t); } }
  // the visitor's lamp hangs where the spot under the cursor mirrors it back to the camera
  hand(x, y, power, v, half = [1.9, .042], gap = 1.7) {
    if (power < .05) { if (this.lit) { this.lit = false; this.car.hand(null); } return; } this.near[0] += (x - this.near[0]) * .10; this.near[1] += (y - this.near[1]) * .10; const s = this.car.surface(this.near[0] * this.c.width, this.near[1] * this.c.height); if (!s) return;
    const m = this.m = this.m ? { p: this.m.p.map((q, i) => lerp(q, s.p[i], .2)), n: unit(this.m.n.map((q, i) => lerp(q, s.n[i], .2))) } : s, e = unit(sub(v.eye, m.p)), r = unit(sub(m.n.map((q) => q * 2 * dot(m.n, e)), e)); r[2] = Math.max(r[2], .12); const c = add(m.p, unit(r), gap); c[2] = Math.max(c[2], .30); const n = unit(sub(m.p, c)), u = add(unit(cross(unit(sub(v.at, v.eye)), [0, 0, 1])), [0, 0, 1], -.10), h = { c, n, u, half, power };
    if (!this.lit || len(sub(c, this.last.c)) > .002 || Math.abs(power - this.last.power) > .02) { this.lit = true; this.last = h; this.car.hand(h); }
  }
  // the camera of the Blender picture of a piece: always framed for 16:9, so picture and live piece lie exactly on each other
  frame16(id, az, el, mm = 85) {
    const p = this.car.piece(id), a = az * Math.PI / 180, e = el * Math.PI / 180, f = [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)], r = unit(cross(f.map((x) => -x), [0, 0, 1])), u = cross(r, f.map((x) => -x)), tw = 18 / mm, th = tw * 9 / 16; let D = 0;
    for (const q of p.hull) { const s = sub(q, p.center), z = dot(s, f); D = Math.max(D, Math.abs(dot(s, r)) * 1.1 / tw + z, Math.abs(dot(s, u)) * 1.1 / th + z); } return { eye: add(p.center, f, D), at: p.center, mm };
  }
  piece(v) { if (!this.can) return; this.pace(); this.car.render(v); this.drawn = true; }
  render(v) { if (!this.can) return; this.pace(); this.car.render({ ...v, mm: this.lens(v.mm) }); this.drawn = true; }
  // the car itself draws smaller while it moves on a slow card (o.auto); this only notices when even that is not enough, then the page goes back to its pictures
  pace() { const t = performance.now(), d = t - (this.t0 ?? t); this.t0 = t; if (d <= 0 || d > 600 || !this.full) return; this.avg = (this.avg ?? 20) * .97 + d * .03; this.bad = this.avg > 140 ? (this.bad ?? 0) + 1 : 0; this.slow = this.bad > 90; }
}
