// Unpacks the car's meshopt streams (vertex codec v0, index codec v1) in plain JavaScript, so the page also runs where WebAssembly is not allowed. Runs in workers; written from the published format, checked bit for bit by tools/unpack_test.mjs.
const dezig = (v) => (v & 1) ? ~(v >>> 1) : v >>> 1;
export function vertices(count, stride, src) {
  if (src[0] !== 0xa0) throw new Error('vertex codec'); const out = new Uint8Array(count * stride), max = Math.min((0x2000 / stride) & ~15, 256), D = new Uint8Array((max + 16) * stride), last = src.slice(src.length - stride); let s = 1;
  for (let base = 0; base < count; base += max) {
    const n = Math.min(count - base, max), groups = (n + 15) >>> 4, head = (groups + 3) >>> 2, row = groups << 4;
    for (let b = 0; b < stride; b++) {
      const h = s; s += head;
      for (let g = 0; g < groups; g++) {
        const mode = (src[h + (g >>> 2)] >>> ((g & 3) << 1)) & 3; let d = b * row + (g << 4);
        if (mode === 0) D.fill(0, d, d + 16);
        else if (mode === 1) { const q = s; s += 4; for (let m = 0; m < 16; m++) { const v = (src[q + (m >>> 2)] >>> (6 - ((m & 3) << 1))) & 3; D[d++] = v === 3 ? src[s++] : v; } }
        else if (mode === 2) { const q = s; s += 8; for (let m = 0; m < 16; m++) { const v = (src[q + (m >>> 1)] >>> (4 - ((m & 1) << 2))) & 15; D[d++] = v === 15 ? src[s++] : v; } }
        else { for (let m = 0; m < 16; m++) D[d++] = src[s++]; }
      }
    }
    for (let b = 0; b < stride; b++) { let t = last[b], d = b * row, o = base * stride + b; for (let i = 0; i < n; i++, o += stride) { const v = D[d++]; t = (t + ((v & 1) ? ~(v >>> 1) : v >>> 1)) & 255; out[o] = t; } last[b] = t; }
  }
  return out;
}
export function triangles(count, stride, src) {
  if (src[0] !== 0xe1) throw new Error('index codec'); const out = stride === 2 ? new Uint16Array(count) : new Uint32Array(count), n = count / 3, aux = src.length - 16, E = new Uint32Array(32), V = new Uint32Array(16); let code = 1, s = 1 + n, eo = 0, vo = 0, next = 0, last = 0;
  const leb = () => { let r = 0, k = 0, b; do { b = src[s++]; r |= (b & 127) << k; k += 7; } while (b & 128); return r >>> 0; }, far = () => (last = (last + dezig(leb())) >>> 0), edge = (a, b) => { const q = (eo++ & 15) << 1; E[q] = a; E[q + 1] = b; }, vert = (v) => { V[vo++ & 15] = v; }, old = (k) => V[(vo - 1 - k) & 15];
  for (let i = 0; i < count; i += 3) {
    const k = src[code++], b0 = k >>> 4, b1 = k & 15; let a, b, c;
    if (b0 < 15) {
      const q = ((eo - 1 - b0) & 15) << 1; a = E[q]; b = E[q + 1];
      if (b1 === 0) { c = next++; vert(c); } else if (b1 < 13) c = old(b1); else { c = b1 === 13 ? (last = (last - 1) >>> 0) : b1 === 14 ? (last = (last + 1) >>> 0) : far(); vert(c); }
      edge(c, b); edge(a, c);
    } else {
      if (b1 < 14) { const e = src[aux + b1], z = e >>> 4, w = e & 15; a = next++; b = z ? old(z - 1) : next++; c = w ? old(w - 1) : next++; vert(a); if (!z) vert(b); if (!w) vert(c); }
      else { const e = src[s++]; if (!e) next = 0; const z = e >>> 4, w = e & 15; a = b1 === 14 ? next++ : far(); b = z === 0 ? next++ : z === 15 ? far() : old(z - 1); c = w === 0 ? next++ : w === 15 ? far() : old(w - 1); vert(a); if (z === 0 || z === 15) vert(b); if (w === 0 || w === 15) vert(c); }
      edge(b, a); edge(c, b); edge(a, c);
    }
    out[i] = a; out[i + 1] = b; out[i + 2] = c;
  }
  return new Uint8Array(out.buffer);
}
export const unpack = (count, stride, src, mode) => mode === 'TRIANGLES' ? triangles(count, stride, src) : vertices(count, stride, src);
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) onmessage = ({ data: q }) => { try { const r = unpack(q.count, q.stride, q.src, q.mode); postMessage({ id: q.id, r }, [r.buffer]); } catch (e) { postMessage({ id: q.id, e: String(e) }); } };
