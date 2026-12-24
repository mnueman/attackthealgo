// The teardown: every piece as a Blender picture on black; one click opens it, and the live car takes over as soon as it can.
import { Turn } from './turn.js';
const $ = (q, r = document) => r.querySelector(q);
export const sound = { tick() {} };                    // the page puts the real one here
export const hook = { open: null };                    // called with the opened piece, or null
// ---- take it apart
const field = $('#field'), tag = $('#tag'), names = $('.names'), view = $('#piece'), turn = new Turn($('#piece canvas')), copy = $('#apart .copy'); let P = [], group = null, open = null;
const place = () => {      // rows of pieces, each row filling the width; big things a little bigger, small things never tiny
  if (!P.length) return; const W = field.clientWidth, H = field.clientHeight, small = W < 820, S = group ? P.filter((p) => p.group === group) : P, x0 = group && !small ? W * .30 : W * (small ? .04 : .03), x1 = W * .97, y0 = group ? H * .13 : H * (small ? .27 : .12), y1 = H * .88, lead = !group && !small ? W * .31 : 0, leadH = H * .24;
  const LEAD = { engine: 1.55, wheel: 1.35, space_frame: 1.3, gearbox: 1.22, hood: 1.18, seat: 1.3, front_bumper: 1.12, brake_front: 1.2, dashboard: 1.1 }, wt = (p) => p.aspect * (.68 + .46 * Math.min(1, Math.cbrt(p.size[0] * p.size[1] * p.size[2]) / 900)) * (group ? 1 : LEAD[p.id] ?? 1); /* a few pieces lead */ let best = null;
  for (let rows = 1; rows <= 12; rows++) {
    const h = (y1 - y0) / rows, sum = S.reduce((a, p) => a + wt(p) * h * .80, 0), room = (x1 - x0) * rows - lead * Math.ceil(leadH / h), f = Math.min(1, room / (sum * (group ? 1.03 : 1.12))); const v = h * f; if (!best || v > best.v) best = { v, rows, h, f };
  }
  const { rows, h, f } = best; let i = 0; const total = S.reduce((a, p) => a + wt(p), 0), cap = []; for (let r = 0; r < rows; r++) cap.push(x1 - x0 - (r * h < leadH ? lead : 0)); const all = cap.reduce((a, b) => a + b, 0); let used = 0, goal = 0;
  for (let r = 0; r < rows; r++) {
    goal += cap[r] / all * total; const R = []; while (i < S.length && (r === rows - 1 || used + wt(S[i]) / 2 <= goal)) { used += wt(S[i]); R.push(S[i++]); }
    const xs = x1 - cap[r], w = R.reduce((a, p) => a + wt(p) * h * .80 * f, 0), k = Math.min(1, cap[r] * .96 / w), gap = (cap[r] - w * k) / R.length; let x = xs + gap / 2;
    for (const p of R) { const ph = wt(p) / p.aspect * h * .80 * f * k, pw = ph * p.aspect; p.box = [x, y0 + r * h + (h - ph) / 2, pw, ph]; x += pw + gap; }
  }
  for (const p of P) { p.el.classList.toggle('in', !group || p.group === group); if (p.box) { const [x, y, w, hh] = p.box; p.el.style.width = w + 'px'; p.el.style.height = hh + 'px'; p.el.style.transform = `translate(${x}px,${y}px)`; } }
  field.classList.toggle('some', !!group);
};
const bar = () => { const S = open ? P.filter((p) => p.group === open.group).map((p) => [p.name, p.id, p === open]) : [['Everything', '', !group], ...[...new Set(P.map((p) => p.group))].map((g) => [g, 'g:' + g, g === group])]; names.innerHTML = ''; for (const [n, k, on] of S) { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', on); b.onclick = () => { if (open) show(P.find((p) => p.id === k)); else { group = k ? k.slice(2) : null; place(); bar(); } sound.tick?.(); }; names.append(b); if (on) names.scrollLeft = b.offsetLeft - names.clientWidth / 2; } };
const mm = (v) => v >= 1000 ? (v / 1000).toFixed(2) + ' m' : Math.round(v) + ' mm';
// where the 16:9 picture of a piece lies in a box of W x H, so that the piece itself fills the box: width s, corner x, y
const frame = (p, W, H) => { const [x0, y0, x1, y1] = p.bb ?? [0, 0, 1, 1], s = Math.min(W * .95 / (x1 - x0), H * .90 / ((y1 - y0) * 9 / 16), W * 1.75); return { s, x: W / 2 - (x0 + x1) / 2 * s, y: H / 2 - (y0 + y1) / 2 * s * 9 / 16 }; };
turn.frame = (W, H) => open ? frame(open, W, H) : null;
const marks = () => { const s = $('#marks'), c = turn.c.getBoundingClientRect(), o = view.getBoundingClientRect(), A = open?.still; s.innerHTML = ''; if (!A || !open.labels?.length || innerWidth < 1000) return; const f = frame(open, c.width, c.height), k = f.s / A[0], ox = c.left - o.left + f.x, oy = c.top - o.top + f.y, em = parseFloat(getComputedStyle(document.documentElement).fontSize), x2 = o.width - 11.4 * em;
  open.labels.map((l) => [ox + l.xy[0] * A[0] * k, oy + l.xy[1] * A[1] * k, l]).sort((a, b) => a[1] - b[1]).forEach(([x, y, l], i, L) => { const ty = c.top - o.top + c.height * (.30 + .19 * i); s.insertAdjacentHTML('beforeend', `<polyline points="${x},${y} ${x2 - 56},${ty} ${x2 - 14},${ty}"/><circle cx="${x}" cy="${y}" r="2.6"/><text x="${x2}" y="${ty + em * .3}">${l.t}</text><text class="s" x="${x2}" y="${ty + em * 1.6}">${l.s ?? ''}</text>`); }); };
function show(p) { open = p; hook.open?.(p); field.classList.toggle('open', !!p); view.classList.toggle('on', !!p); copy.classList.toggle('off', !!p || !!group && innerWidth < 820); tag.style.opacity = 0; bar(); if (!p) { turn.key = null; return; }
  $('h2', view).textContent = p.name; $('.lead', view).textContent = p.line; const [a, b, c] = p.size.slice().sort((x, y) => y - x); $('dl', view).innerHTML = [...(p.facts ?? []), ['Size', a >= 1000 ? `${[a, b, c].map((v) => (v / 1000).toFixed(2)).join(' × ')} m` : `${[a, b, c].map(Math.round).join(' × ')} mm`], ['Made of', p.parts.toLocaleString('en-US') + (p.parts === 1 ? ' part' : ' parts')]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#marks').style.opacity = 1; turn.onturn = () => { $('#marks').style.opacity = 0; }; turn.open(`pieces/${p.id}`, p.frames ?? 0, `pieces/${p.id}.webp`).then(marks); marks(); history.replaceState(null, '', '#piece-' + p.id); $('.back', view).focus({ preventScroll: true }); }
$('.back', view).onclick = () => { const was = open; show(null); history.replaceState(null, '', '#apart'); field.inert = false; was?.el.focus({ preventScroll: true }); field.classList.remove('has'); tag.style.opacity = 0; }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) $('.back', view).click(); });
fetch('pieces/pieces.json').then((r) => r.json()).then((J) => { P = J; for (const p of P) { const b = p.el = document.createElement('button'); b.setAttribute('aria-label', p.name); b.innerHTML = `<img src="pieces/${p.id}_s.webp" alt="" loading="lazy">`; b.onclick = () => show(p); const over = () => { if (open) return; field.classList.add('has'); tag.textContent = p.name; tag.style.left = p.box[0] + p.box[2] / 2 + 'px'; tag.style.top = Math.max(64, p.box[1] - 14) + 'px'; tag.style.opacity = 1; }; b.onpointerenter = over; b.onfocus = over; b.onpointerleave = b.onblur = () => { field.classList.remove('has'); tag.style.opacity = 0; }; field.append(b); } place(); bar(); const h = P.find((p) => '#piece-' + p.id === location.hash); if (h) { const s = $('#apart'); scrollTo({ top: s.offsetTop + Math.max(0, s.offsetHeight - innerHeight) * .78, behavior: 'instant' }); show(h); } }).catch(() => {});
addEventListener('resize', () => { place(); marks(); });

// ---- one light for the whole wall: a lamp high up behind it, air that carries its light, and the visitor's lamp that brings up what is near the cursor
const wall = $('#wallair'), LAMP = [.60, -.12], ptr = { x: -1e4, y: 0, k: 0, to: 0 }; let lit = false;
export const paintAir = (air = wall, LAMP = [.60, -.12], power = 1.35, clear = true) => {      // drawn once at full size with fine dither, so the soft light has no steps
  const q0 = Math.max(1, Math.sqrt(air.clientWidth * air.clientHeight / 9e5)), W = air.width = Math.round(air.clientWidth / q0), H = air.height = Math.round(air.clientHeight / q0); if (!W || !H) return; const x = air.getContext('2d'), I = x.createImageData(W, H), D = I.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W - LAMP[0], v = (j / H - LAMP[1]) * H / W, r = Math.hypot(u, v), a = Math.atan2(u, v), beam = .72 + .28 * Math.cos(a * 5.3 + .7) * Math.cos(a * 11 + 2.1), l = power * 46 * Math.exp(-r * 4.6) * beam + power * 7 * Math.exp(-r * 1.9), n = Math.random(), q = (j * W + i) * 4; if (clear) { D[q] = 196; D[q + 1] = 225; D[q + 2] = 255; D[q + 3] = l * 1.04 + n; } else { D[q] = l * .80 + n; D[q + 1] = l * .92 + n; D[q + 2] = l * 1.04 + n; D[q + 3] = 255; } }      // clear: lies over the live car as light, without covering it
  x.putImageData(I, 0, 0);
};
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.to = 1; });
document.addEventListener('pointerleave', () => { ptr.to = 0; });
const light = (k = 1) => {      // called every frame while the wall is in view
  if (!P.length) return; if (!lit || light.w !== wall.clientWidth) { lit = true; light.w = wall.clientWidth; paintAir(); } const o = field.getBoundingClientRect(), W = o.width, H = o.height; ptr.k += (ptr.to - ptr.k) * .08; const R = Math.max(150, W * .13);
  for (const p of P) { if (!p.box) continue; const [x, y, w, h] = p.box, cx = x + w / 2, cy = y + h / 2, dx = Math.max(0, Math.abs(ptr.x - o.left - cx) - w * .35), dy = Math.max(0, Math.abs(ptr.y - o.top - cy) - h * .35), far = Math.hypot(cx / W - LAMP[0], (cy / H - LAMP[1]) * H / W); const base = group ? 1 : .92 + .30 * Math.exp(-far * 1.6), want = Math.min(1.32, base * (1 - .22 * ptr.k) + .72 * ptr.k * Math.exp(-(dx * dx + dy * dy) / (R * R))); p.lum = p.lum === undefined ? want : p.lum + (want - p.lum) * .14; const s = p.lum.toFixed(2); if (s !== p.shown) { p.shown = s; p.el.firstChild.style.filter = `brightness(${s})`; } }
};



export const grid = { light, air: wall, frame, show, get P() { return P; }, get open() { return open; }, field, view, turn, copy, names, marks };
