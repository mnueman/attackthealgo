// One piece, turned by hand: real rendered frames, blended between neighbours, with a little swing after letting go.
export class Turn {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.a = 0; this.v = 0; this.f = []; let px = 0, on = false;
    canvas.addEventListener('pointerdown', (e) => { on = true; px = e.clientX; this.v = 0; canvas.setPointerCapture(e.pointerId); this.onturn?.(); });
    canvas.addEventListener('pointermove', (e) => { if (!on || !this.n) return; const d = (e.clientX - px) / canvas.clientWidth * 1.15; px = e.clientX; this.a += d; this.v = d; this.dirty = true; });
    const up = () => { on = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k && this.n) { e.preventDefault(); this.a += k / this.n; this.dirty = true; this.onturn?.(); } });
    const loop = () => { if (!on && Math.abs(this.v) > 1e-5) { this.a += this.v; this.v *= .93; this.dirty = true; } if (this.dirty) this.draw(); this.raf = requestAnimationFrame(loop); }; loop();
  }
  async open(dir, n, still) {
    const k = this.key = Symbol(); this.f = []; this.n = 0; this.a = 0; this.v = 0; this.still = null; this.dirty = true; if (still) { const i = new Image(); i.src = still; await i.decode().catch(() => {}); if (this.key !== k) return; this.still = i; this.dirty = true; }
    if (!n) return; const F = new Array(n), get = async (i) => { const m = new Image(); m.src = `${dir}/${String(i).padStart(3, '0')}.webp`; await m.decode().catch(() => {}); if (this.key === k) F[i] = m; };
    const order = [...Array(n).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b); let q = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (q < order.length && this.key === k) await get(order[q++]); })); if (this.key === k) { this.f = F; this.n = n; this.dirty = true; this.onready?.(); }
  }
  draw() {
    this.dirty = false; const c = this.c, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = this.x; x.clearRect(0, 0, W, H);
    const put = (m, o) => { if (!m?.naturalWidth) return; const f = this.frame?.(c.clientWidth, c.clientHeight) ?? { s: Math.min(c.clientWidth, c.clientHeight * 16 / 9), x: 0, y: 0 }; x.globalAlpha = o; x.drawImage(m, f.x * d, f.y * d, f.s * d, f.s * d * m.naturalHeight / m.naturalWidth); x.globalAlpha = 1; };
    if (!this.n) return put(this.still, 1); const t = ((this.a % 1) + 1) % 1 * this.n; put(this.f[Math.round(t) % this.n], 1);
  }
}
