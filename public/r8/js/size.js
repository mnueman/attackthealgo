// The size of the car: lines taken from the 3D model, measurements from Audi. Car meters: y runs back from the front axle, z up.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => x * x * (3 - 2 * x);
export class Size {
  constructor(svg) {
    this.s = svg;
    fetch('plan/views.json').then((r) => r.json()).then((j) => { this.V = j; this.draw(); }).catch(() => {});
    addEventListener('resize', () => this.draw());
  }
  draw() {
    const V = this.V, W = this.s.clientWidth, H = this.s.clientHeight; if (!V || !W) return;
    const small = W < 820, em = parseFloat(getComputedStyle(document.documentElement).fontSize), a1 = em * 2.1, a2 = em * 4.2, k = small ? W * .84 / 4.75 : Math.min(W * .915 / 7.18, H * .50 / 1.42), out = [];
    this.s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const view = (n, x, y, s) => { const v = V[n]; out.push(`<image class="v" href="plan/${n}.webp" x="${x}" y="${y}" width="${v.wm * s}" height="${v.hm * s}"/>`); return { X: (m) => x + (m + v.wm / 2) * s, Y: (z) => y + (v.hm / 2 - (z - .62)) * s }; };
    const line = (x0, y0, x1, y1, t, i) => {
      const flat = Math.abs(y1 - y0) < 1, c = 5, ends = flat ? `M${x0},${y0 - c}v${2 * c}M${x1},${y1 - c}v${2 * c}` : `M${x0 - c},${y0}h${2 * c}M${x1 - c},${y1}h${2 * c}`;
      out.push(`<g class="m" data-i="${i}"><path class="d" pathLength="1" d="M${x0},${y0}L${x1},${y1}"/><path class="d" pathLength="1" d="${ends}"/><text ${flat ? `x="${(x0 + x1) / 2}" y="${y0 - em * .55}"` : `transform="translate(${x0 - em * .55},${(y0 + y1) / 2})rotate(-90)"`}>${t}</text></g>`);
    };
    const S = view('side', small ? W * .03 : W * .967 - 4.75 * k, small ? H * .34 : H * .74 - 1.33 * k, k), g = S.Y(0), Y = (m) => S.X(m - 1.217);      // the nose points left
    line(Y(-.993), g + a1, Y(3.436), g + a1, '4,429 mm', 0);
    line(Y(0), g + a2, Y(2.65), g + a2, '2,650 mm', 1);
    if (!small) { line(Y(-.993), g + a2, Y(0), g + a2, '993', 1); line(Y(2.65), g + a2, Y(3.436), g + a2, '786', 1); }
    line(Y(3.436) + em * 1.5, S.Y(1.236), Y(3.436) + em * 1.5, g, '1,236 mm', 2);
    if (!small) {
      const F = view('front', W * .967 - 7.12 * k, H * .74 - 1.33 * k, k), b = F.Y(0);            // both views share one scale and one floor
      line(F.X(-.97), b + a1, F.X(.97), b + a1, '1,940 mm', 3);
      line(F.X(-1.0185), b + a2, F.X(1.0185), b + a2, '2,037 mm with mirrors', 3);
    }
    this.s.innerHTML = out.join('');
  }
  at(p, e = 1) {      // e: how far the section has come up, p: how far it has been scrolled
    this.s.querySelectorAll('.v').forEach((v, i) => { v.style.opacity = clamp((e - .35) * 1.7 - i * .25 + p * 6); });
    this.s.querySelectorAll('.m').forEach((m) => { const q = ease(clamp((p - .03 - m.dataset.i * .10) * 6)); m.style.opacity = q; m.querySelectorAll('path').forEach((d) => { d.style.strokeDasharray = 1; d.style.strokeDashoffset = 1 - q; }); });
  }
}
