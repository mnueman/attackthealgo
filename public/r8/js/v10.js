// The V10 on its own: it idles, revs while the button is held, and loses its covers as the visitor scrolls, until the pistons show.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export class V10 {
  constructor(button, dial, sound) {
    this.b = button; this.d = dial; this.s = sound; this.rpm = 0; this.th = 0; this.hold = false; this.last = 0; this.k = {};
    const on = (e) => { e.preventDefault?.(); this.hold = true; this.s.unlock().catch(() => {}); this.b.classList.add('on'); }, off = () => { this.hold = false; this.b.classList.remove('on'); };
    button.addEventListener('pointerdown', on); for (const k of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) button.addEventListener(k, off);
    button.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) on(e); }); button.addEventListener('keyup', off);
  }
  // what covers what: outer skins first, then heads and block; the moving parts stay
  fades(car, p) {
    const cells = car.piece('engine')?.cells ?? [], inner = ['pistons', 'crankshaft', 'timing'], hull = ['block', 'cylinder_head', 'cylinder_head_r', 'oil', 'headers', 'alternator'];
    const a = 1 - ease((p - .30) / .16), b = 1 - ease((p - .52) / .16);
    for (const c of cells) { const f = c.pieces.some((x) => inner.includes(x)) ? 1 : c.pieces.some((x) => hull.includes(x)) ? b : a; if (Math.abs((this.k[c.name] ?? 1) - f) > .004) { this.k[c.name] = f; c.fade = f; c.on = f > .002; car.touch(); } }
  }
  rest(car) { for (const c of car.piece('engine')?.cells ?? []) { c.fade = 1; c.on = true; } this.k = {}; this.quiet(); }
  quiet() { if (this.loud) { this.loud = false; this.s.stop(); } }
  step(t, car, here) {
    const dt = Math.min(.05, (t - this.last) / 1000 || 0); this.last = t; const want = !here ? 0 : this.hold ? 8500 : 1270; this.rpm += (want - this.rpm) * (1 - Math.exp(-dt * (this.hold ? 2.6 : 3.4)));
    // drawn slower than real above idle: at true speed the eye would only see flicker
    this.th += dt * (this.rpm > 1300 ? 1300 + (this.rpm - 1300) * .10 : this.rpm) * .9; if (here) car?.engine(this.th % 720);
    if (here && this.s.on) { this.loud = true; this.s.run(this.rpm); } else this.quiet();
    this.d.textContent = Math.round(this.rpm / 10) * 10 >= 100 ? (Math.round(this.rpm / 10) * 10).toLocaleString('en-US') + ' rpm' : '';
  }
}
