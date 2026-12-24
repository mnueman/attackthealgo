// Sit in the car and look around: one full round picture from the driver's eye, drawn on the inside of a ball.
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D T; uniform vec2 a, t; uniform float k, w;
void main(){ vec3 d = normalize(vec3(v.x * t.x, v.y * t.y, -1.)); float c = cos(a.y), s = sin(a.y); d = vec3(d.x, d.y * c - d.z * s, d.y * s + d.z * c); c = cos(a.x); s = sin(a.x); d = vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
  float x = atan(d.x, -d.z) / 6.2831853 + .5, y = acos(clamp(d.y, -1., 1.)) / 3.14159265; vec2 e = vec2(fwidth(fract(x)), fwidth(fract(x + .5))); o = vec4(textureGrad(T, vec2(x, y), vec2(min(e.x, e.y), 0.), vec2(0., fwidth(y))).rgb * k, 1.); }`;
export class Look {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('webgl2', { alpha: false, antialias: false }); this.a = [0, -.16]; this.to = [0, -.16]; this.fov = 74; this.k = 1; let on = null;
    canvas.addEventListener('pointerdown', (e) => { on = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); this.used = true; }); const up = () => { on = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointermove', (e) => { if (!on) return; const s = this.fov / 57.3 / canvas.clientHeight; this.turn((on[0] - e.clientX) * s, (e.clientY - on[1]) * s); on = [e.clientX, e.clientY]; });
    canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.18, 0], ArrowRight: [.18, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (k) { e.preventDefault(); this.used = true; this.turn(...k); } });
  }
  turn(x, y) { this.to[0] += x; this.to[1] = Math.max(-1.25, Math.min(.95, this.to[1] + y)); }
  async load(url) {
    const g = this.g, b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), sh = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(q)); return q; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(b.width)) + 1, g.RGBA8, b.width, b.height); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, b); g.generateMipmap(g.TEXTURE_2D); b.close(); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.u = Object.fromEntries(['a', 't', 'k'].map((q) => [q, g.getUniformLocation(p, q)])); this.ready = true;
  }
  draw() {
    if (!this.ready) return; const g = this.g, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(this.c.clientWidth * d), H = Math.round(this.c.clientHeight * d); if (!W || !H) return; if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } g.viewport(0, 0, W, H); this.a = this.a.map((v, i) => v + (this.to[i] - v) * .14);
    const t = Math.tan(this.fov / 114.6); g.uniform2f(this.u.a, this.a[0], this.a[1]); g.uniform2f(this.u.t, t * W / H, t); g.uniform1f(this.u.k, this.k); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
