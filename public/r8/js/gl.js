// small WebGL2 and matrix helpers for car3d.js. Matrices are column major, z is up, meters.
export const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  turn(ax, a, p = [0, 0, 0]) { const l = Math.hypot(...ax) || 1, [x, y, z] = ax.map((v) => v / l), c = Math.cos(a), s = Math.sin(a), t = 1 - c, m = new Float32Array([t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1]); const q = M4.dir(m, p); m[12] = p[0] - q[0]; m[13] = p[1] - q[1]; m[14] = p[2] - q[2]; return m; },
  scale: (k) => new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]),
  dir: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]],
  at: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]],
  inv(m) { const a = Array.from(m), o = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + p])) p = r; for (let k = 0; k < 4; k++) for (const q of [a, o]) [q[k * 4 + c], q[k * 4 + p]] = [q[k * 4 + p], q[k * 4 + c]]; const d = 1 / a[c * 4 + c]; for (let k = 0; k < 4; k++) { a[k * 4 + c] *= d; o[k * 4 + c] *= d; } for (let r = 0; r < 4; r++) if (r !== c) { const f = a[c * 4 + r]; for (let k = 0; k < 4; k++) { a[k * 4 + r] -= f * a[k * 4 + c]; o[k * 4 + r] -= f * o[k * 4 + c]; } } } return new Float32Array(o); },
  proj(tx, ty, n, f) { return new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); },
  look(e, a, up = [0, 0, 1]) { const z = V.unit(V.sub(e, a)); let x = V.cross(up, z); if (Math.hypot(...x) < 1e-6) x = [1, 0, 0]; x = V.unit(x); const y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]); },
};
export const V = { sub: (a, b) => a.map((v, i) => v - b[i]), add: (a, b) => a.map((v, i) => v + b[i]), mul: (a, k) => a.map((v) => v * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(...a), unit: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };
export const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return (x) => { f[0] = x; const b = u[0], s = (b >>> 16) & 0x8000, e = ((b >>> 23) & 255) - 112; let m = b & 0x7fffff; if (e <= 0) { if (e < -10) return s; m |= 0x800000; return s | (m >>> (14 - e)); } if (e > 30) return s | 0x7bff; return s | (e << 10) | (m >>> 13); }; })();
// Perlin noise that repeats, value and slope: n^3 texels, `cells` cells; worked out in slices of a few milliseconds
export async function noiseTile(n, cells) {
  const val = new Uint8Array(n * n * n), out = new Uint8Array(n * n * n * 4), G = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [-1, 1, 0], [0, -1, 1], [0, -1, -1]];
  const C3 = cells * cells * cells, g = new Float32Array(C3 * 3); let s = 90210; for (let i = 0; i < C3; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const q = G[(s >>> 20) & 15]; g[i * 3] = q[0]; g[i * 3 + 1] = q[1]; g[i * 3 + 2] = q[2]; }
  const I0 = new Int32Array(n), I1 = new Int32Array(n), F = new Float32Array(n), W = new Float32Array(n), D = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i / n * cells, c = Math.floor(p), f = p - c; I0[i] = c; I1[i] = (c + 1) % cells; F[i] = f; W[i] = f * f * f * (f * (f * 6 - 15) + 10); D[i] = 30 * f * f * (f * (f - 2) + 1); }
  let o = 0, t0 = performance.now(); const v = new Float32Array(8), q = new Int32Array(8);
  for (let z = 0; z < n; z++) { if (performance.now() - t0 > 6) { await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); t0 = performance.now(); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = F[x], fy = F[y], fz = F[z], wx = W[x], wy = W[y], wz = W[z]; let gx = 0, gy = 0, gz = 0;
    for (let k = 0; k < 8; k++) { const a = ((k & 1 ? I1[x] : I0[x]) + cells * ((k & 2 ? I1[y] : I0[y]) + cells * (k & 4 ? I1[z] : I0[z]))) * 3; q[k] = a; v[k] = g[a] * (fx - (k & 1)) + g[a + 1] * (fy - ((k >> 1) & 1)) + g[a + 2] * (fz - (k >> 2)); const w = (k & 1 ? wx : 1 - wx) * (k & 2 ? wy : 1 - wy) * (k & 4 ? wz : 1 - wz); gx += w * g[a]; gy += w * g[a + 1]; gz += w * g[a + 2]; }
    const l = (a, b, t) => a + (b - a) * t, x00 = l(v[0], v[1], wx), x10 = l(v[2], v[3], wx), x01 = l(v[4], v[5], wx), x11 = l(v[6], v[7], wx), y0 = l(x00, x10, wy), y1 = l(x01, x11, wy);
    gx += D[x] * l(l(v[1] - v[0], v[3] - v[2], wy), l(v[5] - v[4], v[7] - v[6], wy), wz); gy += D[y] * l(x10 - x00, x11 - x01, wz); gz += D[z] * (y1 - y0);
    const q8 = (x) => x < 0 ? 0 : x > 255 ? 255 : (x + .5) | 0, vv = l(y0, y1, wz) * .982; val[o >> 2] = q8((vv * .5 + .5) * 255); out[o++] = q8((gx * .982 / 4 + .5) * 255); out[o++] = q8((gy * .982 / 4 + .5) * 255); out[o++] = q8((gz * .982 / 4 + .5) * 255); out[o++] = val[(o - 1) >> 2];
  } } return [val, out];
}
