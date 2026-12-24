// The page: one scroll, one camera. Pictures from Blender come first; the live car takes over from the same place as soon as it is ready.
import { Light } from './light.js'; import { Look } from './look.js'; import { Size } from './size.js'; import { Sound } from './sound.js'; import { paintAir, grid, hook, sound as ticks } from './grid.js'; import { V10 } from './v10.js';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, q = new URLSearchParams(location.search);
const sound = new Sound(), box = (s) => s.getBoundingClientRect(), at = (s) => { const r = box(s); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }, seen = (s) => { const r = box(s); return r.height > 0 && r.top < innerHeight && r.bottom > 0; }; ticks.tick = () => sound.tick();
const car = $('#car'), eye = $('#eye'), apart = $('#apart'), engine = $('#engine'), cabin = $('#cabin'), size = $('#size'), stage = $('#live'), small = matchMedia('(pointer:coarse),(max-width:819px)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- the visitor's hand: where the lamp points, and turning the car
const mouse = { x: .62, y: .42, t: -1e9 }, turn = { az: 0, el: 0, va: 0, on: false }; addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; mouse.t = performance.now(); if (turn.on) { const d = (e.clientX - turn.px) / innerWidth; turn.px = e.clientX; turn.az -= d * 3.2; turn.va = -d * 3.2; turn.el = clamp(turn.el + (e.clientY - turn.py) / innerHeight * 1.4, 0, .9); turn.py = e.clientY; } }, { passive: true });
const grab = (e) => { if (!live?.ready || e.target.closest('a,button')) return; turn.on = true; turn.px = e.clientX; turn.py = e.clientY; turn.va = 0; document.body.classList.add('turning'); }; for (const s of [car, engine]) s?.addEventListener('pointerdown', grab); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { turn.on = false; document.body.classList.remove('turning'); });

// ---- pictures first
const hero = new Light($('#hero')), lamp = new Light($('#lamp')); let woke = null; hero.load('hero/car').then(() => small ? once(eye, () => lamp.load('hero/lamp').catch(() => {})) : setTimeout(() => lamp.load('hero/lamp').catch(() => {}), 1200)).catch(() => {}); hero.focus = small ? [.72, .55] : [.5, .5]; lamp.focus = small ? [.70, .6] : [.5, .5];
const once = (s, f, m = '150% 0%') => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); f(); } }, { rootMargin: m }).observe(s); 
const strike = (t, d) => { const x = t - d; if (x < 0) return 0; if (x > .75) return 1; return [.9, 0, .35, 0, .8, .15, 1][Math.floor(x / .11)] ?? 1; };      // a tube that catches
// how strong every lamp is now: [lamps of the hall, the car's own light]
const born = performance.now() / 1000;
function hall(t) {      // the lamps come up one after the other when the page opens; "Start it" brings the headlights and the rest
  const s = t / 1000, on = woke === null ? -1 : s - woke, k = (d) => on < 0 ? 0 : strike(on, d), i = (d) => ease(clamp((s - born - d) / 1.3)), up = (a, d, kd) => a * i(d) + (1 - a * i(d)) * k(kd);
  return [{ sky: up(.46, 1.1, 1.5), line_left: up(.74, .35, 1.9), line_right: up(.74, .7, 2.2), nose: up(.85, 1.3, 2.6), back: up(.9, .1, 1.2), edge_left: up(.9, .1, 1.2), edge_right: up(.9, .25, 1.2), air_back: up(.8, .5, 1.2) }, on < 0 ? 0 : clamp((on - .2) / .5)];
}
const point = (t) => { const s = t / 1000, idle = t - mouse.t > 5000 && !calm && (!document.body.classList.contains('live') || document.body.classList.contains('rest') || document.body.classList.contains('rest2'));      // the lamp wanders by itself only in front of the first picture
   return idle ? [.62 + .22 * Math.sin(s * .37), .40 + .08 * Math.sin(s * .53)] : [mouse.x, mouse.y]; };
function still(m, t, own, power) { const [g, k] = hall(t), [x, y] = point(t); Object.assign(m.gain, g, { hall: 1, drl: own ?? k, proj: own ?? k, tail: k, cabin: .3 + .5 * k, air_beam: own ?? k }); m.at[0] += (x - m.at[0]) * .09; m.at[1] += (y - m.at[1]) * .09; m.power = power; }
$('#start').onclick = () => { woke = performance.now() / 1000; $('#mute').hidden = false; $('#start').textContent = 'Start it again'; sound.start().catch(() => {}); };
$('#mute').onclick = (e) => { if (sound.on) { sound.mute(); e.target.textContent = 'Sound off'; } else { sound.unlock(); e.target.textContent = 'Sound on'; } };

// ---- the live car, from the same camera as the picture
// a computer that draws 3D on its processor (no graphics card, or the browser switched it off) keeps the pictures: the live car would freeze it
const fast = () => { try { const g = new OffscreenCanvas(1, 1).getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return false; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|basic render|software/i.test(n); } catch { return false; } };
const pics = small || q.has('still') || !fast(); document.documentElement.classList.toggle('pics', pics);      // pictures only: shorter sections, nothing to wait for
let live = null, L = null; const A = {}; const boot = async () => { if (pics) return; try { L = await import('./live.js'); live = new L.Live(stage); const o = (e, a, mm) => L.orbit({ eye: e, at: a, mm }); Object.assign(A, { hero: o([3.15, -4.60, .44], [-.28, -.40, .62], 44), lamp: o([1.62, -2.45, .55], [.40, -.70, .69], 60), lamp2: o([1.30, -2.05, .60], [.50, -.74, .64], 62), wide: o([4.9, -5.6, 2.5], [-.9, 1.1, .55], 40), far: o([7.4, -7.6, 3.6], [-1.5, 1.25, .7], 40) }); await live.start(() => document.body.classList.add('live')); } catch (e) { console.warn('live car off:', e); live = null; } }; (window.requestIdleCallback ?? setTimeout)(boot, { timeout: 1500 });
hook.open = (p) => { document.body.classList.toggle('one', !!p); grid.view.classList.remove('moved'); one = p ? { id: p.id, group: p.group, az: p.view?.az ?? 35, el: p.view?.el ?? 14, mm: p.view?.mm ?? 85, glow: p.view?.glow ?? .05, t: performance.now() } : null; }; let one = null; const NEED = { Body: 'outside', Lights: 'outside', Details: 'outside', 'Running gear': 'running', Engine: 'engine', Gearbox: 'running', Cabin: 'cabin', Systems: 'systems' };      // which file a piece comes in
grid.turn.c.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; }); let drag = null; addEventListener('pointermove', (e) => { if (!drag || !one) return; one.az += (e.clientX - drag[0]) * .35; one.el = clamp(one.el + (e.clientY - drag[1]) * .25, -35, 80); one.moved = true; grid.view.classList.add('moved'); drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { drag = null; });
grid.turn.c.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (k && one) { e.preventDefault(); one.az += k[0]; one.el = clamp(one.el + k[1], -35, 80); one.moved = true; grid.view.classList.add('moved'); } });

// ---- real, by part, blueprint: the change sweeps along the car
const look = { m: 'real', t: 1 }; for (const b of $$('.modes button')) b.onclick = () => { if (!live?.can || look.m === b.dataset.m) return; look.m = b.dataset.m; look.t = 0; sound.tick(); $$('.modes button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.m === look.m)); };
function sweep(t) { const d = Math.min(.05, (t - (look.l ?? t)) / 1000); look.l = t; if (look.t < 1) { look.t = Math.min(1, look.t + d / 1.1); live.car.mode(look.m, ease(look.t)); } }

let eyeT = -1e9; const glowAt = (p, own) => Math.max(own * .24, ease(clamp(p * 2.2 + .2)) * .20);      // how bright the headlight burns while it is looked at
function director(t) {      // what the live car shows at this point of the scroll
  if (!live?.can || document.hidden || t - (director.t ?? 0) < 15.2) return; director.t = t;                         // 60 pictures a second are enough, on fast screens too
  if (live.slow && !live.off) { live.off = true; document.body.classList.remove('live', 'rest', 'rest2', 'piece3d'); stage.style.opacity = 0; } if (live.off) return; sweep(t); const b = document.body, [g, own] = hall(t), [x, y] = point(t); let v, show = 1, power = 0, ex = 0;
  if (!turn.on) { turn.az += turn.va; turn.va = Math.abs(turn.va) < 2e-4 ? 0 : turn.va * .94; if (Math.abs(turn.az) < .06 && Math.abs(turn.va) < .001) { turn.az *= .9; turn.el *= .9; } }
  if (one) {
    b.classList.toggle('piece3d', !!one.fresh); if (!live.have?.includes(NEED[one.group] ?? 'systems') || !live.car.piece(one.id)?.cells?.length) return; b.classList.add('canturn'); live.only(one.id); live.explode(0); live.studio('piece', one.id, { az: one.az0 ??= one.az, el: one.el0 ??= one.el }); live.lamps(one.glow); live.hand(0, 0, 0); one.far ??= live.frame16(one.id, one.az, one.el, one.mm); { const c = grid.turn.c.getBoundingClientRect(), f = grid.frame(grid.open, c.width, c.height), W = innerWidth, H = innerHeight, d = L.orbit(one.far), a = one.az * Math.PI / 180, e = one.el * Math.PI / 180, mm = one.mm * f.s / stage.clientWidth * Math.min(1, 1), px = 36 / mm * d.r / stage.clientWidth, dx = (c.left + f.x + f.s / 2 - stage.clientWidth / 2) * px, dy = (c.top + f.y + f.s * 9 / 32 - stage.clientHeight / 2) * px, r = [Math.cos(a), Math.sin(a), 0], u = [-Math.sin(a) * Math.sin(e), Math.cos(a) * Math.sin(e), Math.cos(e)], v = L.pose({ ...d, az: a, el: e, mm }), m = (q) => q.map((x, i) => x - r[i] * dx + u[i] * dy); live.piece({ eye: m(v.eye), at: m(v.at), mm }); } one.n = (one.n ?? 0) + 1; one.fresh = one.n > 2 && !live.car.wait; return;
  }
  b.classList.remove('piece3d');
  if (seen(engine) && box(engine).top < innerHeight * .78 && live.have?.includes('engine')) {      // the V10 alone, lamps hung round it
    b.classList.remove('whole', 'rest', 'rest2'); const p = at(engine), r = box(engine), k = ease((innerHeight * .76 - r.top) / (innerHeight * .62)) * ease((r.bottom - innerHeight * .1) / (innerHeight * .6)); live.only('engine'); live.explode(0); live.lamps(0); live.hand(0, 0, 0); const az = 152 + p * 150 + turn.az * 57, el = 22 - 12 * ease(p * 1.4) + turn.el * 40; live.studio('piece', 'engine', { az: 150, el: 24 }); v10.fades(live.car, p); v10.step(t, live.car, true); live.show = 'engine';
    const open = ease((p - .34) / .34), f = live.car.fit('engine', az, el, 70, 1.16), d = L.orbit(f), m = live.car.piece('pistons')?.center ?? d.at; d.at = d.at.map((x, i) => x + (m[i] - x) * open * .8); d.r *= 1 - .22 * open; const s = L.pose(d), side = [Math.cos(d.az), Math.sin(d.az), 0].map((x) => -x * d.r * .085); live.render({ eye: s.eye.map((x, i) => x + side[i]), at: s.at.map((x, i) => x + side[i]), mm: 70 });      // looks at the whole engine first, then at the pistons
    stage.style.opacity = k; return;
  }
  if (live.show === 'engine') { live.show = ''; v10.rest(live.car); }
  live.only(null); live.studio('hall'); b.classList.toggle('turned', seen(car) && (Math.abs(turn.az) > .22 || turn.el > .3)); { const w = seen(car) ? ease(Math.abs(turn.az) / 1.4) * (1 - ease(at(car) * 3)) : 0; if (w) { g.sky += .5 * w; g.line_left += .35 * w; g.line_right += .35 * w; g.back *= 1 + w; } } { const c = seen(car) ? ease((at(car) - .34) / .62) : seen(eye) ? 1 : seen(apart) ? 1 - ease(at(apart) / .3) : 0; g.sky *= 1 - .333 * c; g.air_back *= 1 - .143 * c; g.air_beam = own * (1 - .75 * c); } live.gains(g);      // from behind and from the side the hall gets a little more light
 
  b.classList.toggle('whole', !one && ((seen(car) && at(car) < .5) || (seen(apart) && box(apart).top < innerHeight * .3 && at(apart) < .60))); const held = look.m === 'real' && look.t >= 1 && seen(eye) && !seen(car) && at(eye) > .05 && at(eye) < .60 && lamp.ready && !turn.on; b.classList.toggle('rest2', held); if (held) { eyeT = t; if (stage.dataset.drawn && live.full && stage.dataset.eye) return; } const rest = look.m === 'real' && look.t >= 1 && seen(car) && at(car) < .012 && !turn.on && Math.abs(turn.az) < .004 && turn.el < .004 && hero.ready; b.classList.toggle('rest', rest); if (rest) { frame.gone = false; if (stage.dataset.drawn && live.full) { stage.style.opacity = 1; return; } } else frame.gone ??= false;
  if (seen(car) && (at(car) < 1 || !seen(eye))) { const p = at(car), k = ease((p - .34) / .62), o = L.between(A.hero, A.lamp, k); const w = ease(Math.min(1, Math.abs(turn.az) / 1.1 + turn.el * 1.6)) * (1 - k); o.az += turn.az * (1 - k); o.el += turn.el * (1 - k); v = L.between(o, { at: [0, 1.25, .52], r: 7.3, az: o.az, el: Math.max(o.el, .05), mm: 46 }, w); v.el = Math.max(v.el, Math.asin(Math.max(-1, (.24 - v.at[2]) / v.r)));      // turned: round the middle of the car, never under the floor
    live.lamps(own); power = woke === null ? 17 : 20; power *= 1 - .55 * k; }
  else if (seen(eye) && box(apart).top > innerHeight * .02) { const p = at(eye), k = ease(clamp((p - .62) / .38)); v = L.between(A.lamp, A.lamp2, k); live.lamps(glowAt(p, own) * 1.7); power = 8; turn.az = turn.el = 0; if (p > .02 && p < .62) stage.dataset.eye = 1; }
  else if (seen(apart)) { const p = at(apart), k = ease(p / .22); v = L.between(L.between(A.lamp2, A.wide, k), A.far, ease((p - .14) / .40)); ex = ease((p - .16) / .42); show = 1 - ease((p - .60) / .10); live.lamps(.6 * (1 - ex)); power = 8 * show; }
  else return void (stage.style.opacity = 0);
  stage.style.opacity = show; stage.dataset.drawn = 1; if (show < .01) return; live.explode(ex); const c = L.pose(v); live.hand(x, y, turn.on ? 0 : power, c, ex > .02 ? [1.9, .09] : [1.9, .042]); live.render(c);
}

// ---- three callouts on the headlight: the points are places on the car (meters), found again in the picture or in the live view
const MARKS = [[[.540, -.742, .508], 'Low beam', 'One lens', .40], [[.612, -.655, .566], 'Daytime light', '37 LEDs', .62], [[.722, -.560, .537], 'High beam', 'Beside the light bar', .82]];
function eyeMarks(p, alive) {
  const s = $('#eyemarks'), W = innerWidth, H = innerHeight, k = ease((p - .30) / .18) * (1 - ease((p - .80) / .12)); s.style.opacity = k; if (k < .01 || W < 820) { s.innerHTML = ''; return; } const S = lamp.S, em = parseFloat(getComputedStyle(document.documentElement).fontSize), y = H * .945 - em * 1.3;
  const at2 = (q) => { if (alive) { const v = live.car.project(q); return v && [v[0] / stage.width * stage.clientWidth, v[1] / stage.height * stage.clientHeight]; } if (!S || !lamp.fit) return null; const d = q.map((v, i) => v - S.eye[i]), dot = (a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], z = dot(S.f), u = dot(S.r) / (z * S.tan) / 2 + .5, v = .5 - dot(S.u) / (z * S.tan * S.h / S.w) / 2, f = lamp.fit; return [((u - .5 - f[2]) / f[0] + .5) * W, ((v - .5 + f[3]) / f[1] + .5) * H]; };
  s.innerHTML = MARKS.map(([q, t, u, x], i) => { const a = at2(q); if (!a) return ''; const X = W * x, n = clamp(k * 1.6 - i * .2); return `<path pathLength="1" stroke-dashoffset="${1 - n}" d="M${a[0]},${a[1]}L${X},${y - em * 3.6}V${y - em * 1.4}"/><circle cx="${a[0]}" cy="${a[1]}" r="2.6"/><text x="${X}" y="${y}" opacity="${n}">${t}</text><text class="s" x="${X}" y="${y + em * 1.3}" opacity="${n}">${u}</text>`; }).join('');
}

// ---- the engine
const v10 = new V10($('#rev'), $('#rpm'), sound);

// ---- the cabin and the size
const seat = new Look($('#seat')), plan = new Size($('#plan')); once(cabin, () => seat.load('hero/cabin.webp').catch(() => {}), '120% 0%');

// ---- the film (its section stays hidden until the file is there)
const film = $('#film'), playIt = () => { if (film.paused) film.play().catch(() => {}); else film.pause(); };
if (!$('#drive').hidden) { film.poster = film.dataset.poster; film.src = film.dataset.src; $('#play').onclick = playIt; film.onclick = playIt; film.onplay = () => $('#drive .copy').classList.add('off'); film.onpause = () => $('#drive .copy').classList.remove('off'); film.onended = film.onpause; new IntersectionObserver(([e]) => { if (!e.isIntersecting) film.pause(); }, { threshold: .2 }).observe(film); }

// ---- one loop
const links = $$('header nav a:not([hidden])'), secs = links.map((a) => $(a.hash));
const LAND = { eye: .52, apart: .78, engine: .05, cabin: .25, size: .62 }, go = (id) => { const s = $('#' + id); if (!s?.offsetHeight) return; if (grid.open) grid.show(null); scrollTo({ top: s.offsetTop + Math.max(0, s.offsetHeight - innerHeight) * (LAND[id] ?? 0), behavior: 'instant' }); };
for (const a of $$('header a[href^="#"]')) a.addEventListener('click', (e) => { e.preventDefault(); go(a.hash.slice(1)); history.replaceState(null, '', a.hash); });
if (LAND[location.hash.slice(1)] !== undefined) { history.scrollRestoration = 'manual'; addEventListener('load', () => go(location.hash.slice(1)), { once: true }); }
function frame(t) {
  const alive = document.body.classList.contains('live'); director(t);
  if (seen(car)) { const p = at(car); if (!alive || document.body.classList.contains('rest') || !frame.gone) { still(hero, t, null, woke === null ? 17 : 20); hero.zoom = 1 + (alive ? 0 : ease(p) * .16); hero.expo = alive ? 1 : 1 - ease((p - .75) * 4) * .98; hero.draw(t / 1000); if (alive && !document.body.classList.contains('rest') && !frame.t) frame.t = setTimeout(() => { frame.gone = true; frame.t = 0; }, 700); } $('.copy', car).classList.toggle('off', p > .40); $('.hint', car).style.opacity = p > .3 ? 0 : 1; $('.hint', car).textContent = alive ? 'Move the light. Drag to turn.' : 'Move the light'; }
  if (seen(eye)) { const p = at(eye); if (lamp.ready && (!alive || t - eyeT < 800)) { still(lamp, t, glowAt(p, hall(t)[1]) * 2.4, 8); lamp.zoom = alive ? 1 : 1.05 + p * .12; lamp.expo = alive ? 1 : 1 - ease((p - .82) * 6) * .98; lamp.draw(t / 1000); } $('.copy', eye).classList.toggle('off', p > .85 || box(eye).top > innerHeight * .12); eyeMarks(p, alive && live?.can && !live.off); }
  if (seen(apart)) { const p = alive ? at(apart) : 1; const out = ease((box(apart).bottom / innerHeight - .30) / .55); grid.field.style.opacity = grid.names.style.opacity = ease((p - .62) / .12) * out; const on = p > .70; grid.field.inert = !on || !!grid.open; grid.names.inert = !on; $('.lead', grid.copy).style.opacity = ease((p - .56) / .12); grid.air.style.opacity = ease((p - .56) / .2) * out; if (on) grid.light(); if (!grid.open) grid.copy.classList.toggle('off', p < .06); }
  if (seen(engine)) { const c = $('#engineair'); if (c.dataset.w !== String(c.clientWidth) + c.clientHeight) { c.dataset.w = String(c.clientWidth) + c.clientHeight; paintAir(c, [.74, -.10], .8, true); } c.style.opacity = ease(clamp(at(engine) * 6 + .3)) * (1 - ease((at(engine) - .9) * 9)); }
  if (!alive) { if (seen(engine)) v10.step(t, null, box(engine).top < innerHeight * .5); else v10.quiet(); }
  if (seen(engine)) $('.copy', engine).classList.toggle('off', at(engine) > .93 || box(engine).top > innerHeight * .12);
  if (seen(cabin)) { const p = at(cabin); if (!seat.used) seat.to[0] = Math.sin(t / 5200) * .16; { const r = box(cabin), H = innerHeight, k = ease((1 - r.top / H) * 1.25 - .2) * (1 - ease((1 - r.bottom / H - .32) / .55)); seat.k = 1; const st = $('#seat').style, e = clamp(r.top / H), l = clamp(1 - r.bottom / H); st.opacity = k; st.maskImage = st.webkitMaskImage = e > .005 ? `linear-gradient(transparent, #000 ${Math.min(90, e * 130)}%)` : l > .005 ? `linear-gradient(#000 ${100 - Math.min(90, l * 130)}%, transparent)` : 'none'; } /* no hard edge while it comes and goes */ $('.copy', cabin).classList.toggle('off', !!seat.used || p > .8 || box(cabin).top > innerHeight * .12); seat.draw(); }
  if (seen(size)) plan.at(at(size), clamp(1 - box(size).top / innerHeight));
  let c = 0; secs.forEach((s, i) => { if (s?.offsetHeight && box(s).top < innerHeight * .5) c = i; }); links.forEach((a, i) => i === c ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); requestAnimationFrame(frame);
}
requestAnimationFrame(frame); window.__r8 = { hero, lamp, grid, get live() { return live; }, wake: () => { woke = performance.now() / 1000 - 9; } };
