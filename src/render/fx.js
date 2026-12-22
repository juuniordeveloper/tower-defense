import * as THREE from 'three';
import { TAU, clamp, lerp } from '../core/math.js';
import { U, rnd1 } from './kit.js';

/* ---------- Parçacıklar, ışınlar, zemin halkaları, can çubukları ---------- */
const TM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
class Particles {
  constructor(scene, n, smoke) {
    this.n = n; this.i = 0; this.lo = n; this.hi = -1; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = [['aP', 4], ['aV', 4], ['aC', 4], ['aZ', 4]].map(([k, s]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }); g.instanceCount = n; for (let i = 0; i < n; i++) this.a[1].array[i * 4 + 3] = .001;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uT: U.time, uN: U.noise },
      vertexShader: `attribute vec4 aP, aV, aC, aZ; uniform float uT; varying vec2 v; varying vec4 c; varying float l, s; void main(){ float t = uT - aP.w; l = t / aV.w; if (l < 0.0 || l >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } v = position.xy; c = aC; s = fract(aP.w * 7.3 + aP.x); float k = aZ.w; vec3 p = aP.xyz + aV.xyz * (1.0 - exp(-k * t)) / k + vec3(0.0, -0.5 * aZ.z * t * t, 0.0); vec4 mv = viewMatrix * vec4(p, 1.0); float z = mix(aZ.x, aZ.y, l); ${smoke ? 'float a = s * 6.28 + l * (s - 0.5) * 2.0; mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * z;' : 'vec3 vv = (viewMatrix * vec4(aV.xyz * exp(-k * t) - vec3(0.0, aZ.z * t, 0.0), 0.0)).xyz; float sp = length(vv.xy); vec2 d = sp > 0.01 ? vv.xy / sp : vec2(0.0, 1.0); mv.xy += d * position.y * z * (1.0 + min(sp * 0.16, 3.5)) + vec2(-d.y, d.x) * position.x * z;'} gl_Position = projectionMatrix * mv; }`,
      fragmentShader: smoke ? 'uniform sampler2D uN; varying vec2 v; varying vec4 c; varying float l, s; void main(){ float n = texture2D(uN, v * 0.2 + s * 5.0).r; float a = smoothstep(1.0, 0.1, length(v) + (n - 0.5) * 1.0) * (1.0 - l) * smoothstep(0.0, 0.08, l) * c.a; vec3 k = c.rgb * (0.6 + 0.8 * n) + vec3(0.55, 0.22, 0.10) * exp(-l * 8.0) * n; gl_FragColor = vec4(k, a);' + TM + '}' : 'varying vec2 v; varying vec4 c; varying float l, s; void main(){ float r = length(v); float a = smoothstep(1.0, 0.0, r); a *= a * (1.0 - l * l); gl_FragColor = vec4((c.rgb + vec3(0.8) * smoothstep(0.35, 0.0, r) * c.a) * a * 0.8, a);' + TM + '}'
    })); m.frustumCulled = false; m.renderOrder = smoke ? 6 : 7; scene.add(m);
  }
  put(x, y, z, vx, vy, vz, life, r, g, b, a, s0, s1, grav = 0, drag = 1) { const i = this.i, k = i * 4, [P, V, C, Z] = this.a; P.array[k] = x; P.array[k + 1] = y; P.array[k + 2] = z; P.array[k + 3] = U.time.value; V.array[k] = vx; V.array[k + 1] = vy; V.array[k + 2] = vz; V.array[k + 3] = life; C.array[k] = r; C.array[k + 1] = g; C.array[k + 2] = b; C.array[k + 3] = a; Z.array[k] = s0; Z.array[k + 1] = s1; Z.array[k + 2] = grav; Z.array[k + 3] = drag; if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; this.i = (i + 1) % this.n; }
  flush() { if (this.hi < 0) return; for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); b.needsUpdate = true; } this.lo = this.n; this.hi = -1; }
}
/* her karede baştan doldurulan küçük çizim listeleri */
class Batch {
  constructor(scene, cap, attrs, mat, order) { this.cap = cap; this.n = 0; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = attrs.map(([k, s]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); this.m = m; }
  begin() { this.n = 0; }
  push(...v) { if (this.n >= this.cap) return; let j = 0; for (const b of this.a) { const s = b.itemSize, o = this.n * s; for (let i = 0; i < s; i++) b.array[o + i] = v[j++]; } this.n++; }
  end() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * b.itemSize); b.needsUpdate = true; } }
}
export class FX {
  constructor(scene, Q) {
    this.k = Q.low ? .45 : 1; this.fire = new Particles(scene, Q.low ? 1400 : 5000, false); this.smoke = new Particles(scene, Q.low ? 220 : 800, true); this.rings = []; this.arcs = []; this.shake = 0;
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.lines = new Batch(scene, 900, [['aA', 3], ['aB', 3], ['aC', 4]], new THREE.ShaderMaterial({ ...add, vertexShader: 'attribute vec3 aA, aB; attribute vec4 aC; varying vec2 v; varying vec3 c; void main(){ v = position.xy; c = aC.rgb; vec4 a = viewMatrix * vec4(aA, 1.0), b = viewMatrix * vec4(aB, 1.0); vec2 d = normalize(b.xy - a.xy + 1e-5); vec4 p = mix(a, b, position.y * 0.5 + 0.5); p.xy += vec2(-d.y, d.x) * position.x * aC.w + d * position.y * aC.w * 0.4; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float x = abs(v.x); float a = exp(-x * x * 5.0) * (1.0 - x); gl_FragColor = vec4(c * a + vec3(1.0) * smoothstep(0.28, 0.0, x) * max(c.r, max(c.g, c.b)) * 0.6, a);' + TM + '}' }), 9);
    /* zemin işaretleri: 0 rün 1 tuzak 2 menzil 3 hedef 4 şok halkası 5 seçili */
    this.marks = new Batch(scene, 220, [['aP', 4], ['aC', 4], ['aK', 2]], new THREE.ShaderMaterial({ ...add, uniforms: { uT: U.time, uN: U.noise }, vertexShader: 'attribute vec4 aP, aC; attribute vec2 aK; varying vec2 v; varying vec4 c; varying vec2 k; varying float R; void main(){ v = position.xy; c = aC; k = aK; R = aP.w; gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + vec3(position.x, 0.0, -position.y) * aP.w, 1.0); }',
      fragmentShader: `uniform float uT; uniform sampler2D uN; varying vec2 v; varying vec4 c; varying vec2 k; varying float R; float ln(float d, float w){ return smoothstep(w, 0.0, abs(d)); }
void main(){ float r = length(v), a = atan(v.y, v.x), o = 0.0; int t = int(k.x + 0.5);
if (t == 0) { float h = max(abs(v.x) * 0.866 + abs(v.y) * 0.5, abs(v.y)); o = ln(h - 0.8, 0.07) + ln(r - 0.52, 0.045) * step(0.25, fract(a * 0.9549 + uT * 0.12)) + smoothstep(0.85, 0.2, h) * 0.16; o += (ln(v.x, 0.05) * step(abs(v.y), 0.24) + ln(v.y, 0.05) * step(abs(v.x), 0.24)) * 1.3; o *= 0.62 + 0.38 * sin(uT * 2.6 + k.y); }
else if (t == 1) { float q = max(abs(v.x), abs(v.y)); o = ln(q - 0.82, 0.06) + (ln(v.x, 0.05) * step(abs(v.y), 0.26) + ln(v.y, 0.05) * step(abs(v.x), 0.26)) * 1.2 + smoothstep(0.85, 0.3, q) * 0.1; o *= 0.62 + 0.38 * sin(uT * 2.6 + k.y); }
else if (t == 2) { float w = 0.09 / R; o = ln(r - 1.0 + w, w) * 1.2 + smoothstep(0.55, 1.0, r) * step(r, 1.0) * 0.16 + ln(r - 0.96, 0.4 / R) * step(0.5, fract(a * 6.3662 + uT * 0.4)) * 0.35; o *= step(r, 1.0); }
else if (t == 3) { o = ln(r - 0.93, 0.04) + ln(r - 0.93 * (1.0 - k.y), 0.05) + ln(v.x, 0.02) * step(0.7, r) * step(r, 0.93) + ln(v.y, 0.02) * step(0.7, r) * step(r, 0.93) + smoothstep(1.0, 0.0, r) * 0.35; o *= step(r, 1.0); }
else if (t == 4) { float q = 1.0 - pow(1.0 - k.y, 2.5); float n = texture2D(uN, vec2(a * 0.8, r * 0.3)).r; o = smoothstep(0.28, 0.0, abs(r - q * 0.9)) * (0.4 + n) * (1.0 - k.y) + smoothstep(q, 0.0, r) * (1.0 - k.y) * (1.0 - k.y) * 0.6; o *= smoothstep(1.0, 0.9, r); }
else { o = ln(r - 0.86, 0.09) * (0.75 + 0.25 * sin(uT * 5.0)) + ln(r - 0.72, 0.03) * step(0.5, fract(a * 1.9099 - uT * 0.5)); }
gl_FragColor = vec4(c.rgb * c.a * o, 1.0);${TM}}` }), 5);
    this.bars = new Batch(scene, 420, [['aP', 4], ['aF', 2]], new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, vertexShader: 'attribute vec4 aP; attribute vec2 aF; varying vec2 v, f; void main(){ v = position.xy * 0.5 + 0.5; f = aF; vec4 m = viewMatrix * vec4(aP.xyz, 1.0); m.xy += position.xy * vec2(aP.w, max(aP.w * 0.13, 0.085)); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 v, f; void main(){ vec2 e = min(v, 1.0 - v) * vec2(8.0, 1.0); float in_ = step(0.2, e.y) * step(0.2, e.x); vec3 full = f.y > 1.5 ? vec3(0.35, 0.75, 1.0) : f.y > 0.5 ? vec3(1.0, 0.18, 0.05) : mix(vec3(0.95, 0.25, 0.18), vec3(0.45, 0.85, 0.42), f.x); vec3 c = mix(vec3(0.015, 0.008, 0.01), v.x < f.x ? full * (0.75 + 0.5 * v.y) : vec3(0.07, 0.075, 0.095), in_); gl_FragColor = vec4(c, 0.92);' + TM + '}' }), 20);
  }
  ring(x, y, z, r, c, life = .5) { this.rings.push({ x, y, z, r, c, t: 0, life }); }
  arc(pts, c, w = .14) { this.arcs.push({ pts, c, w, t: .2, j: 0, seg: null }); }
  burst(x, y, z, n, c, sp, life = .6, size = .16, grav = 9, up = .6) { n = Math.ceil(n * this.k); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = rnd1() * .7 + up, q = sp * (.35 + Math.random() * .65); this.fire.put(x, y, z, Math.cos(a) * q, u * q, Math.sin(a) * q, life * (.5 + Math.random() * .7), c[0], c[1], c[2], .8, size * (.6 + Math.random() * .8), .02, grav, 1.6); } }
  puff(x, y, z, n, c, sp, life = 1.1, size = .7, a = .5) { n = Math.ceil(n * this.k); for (let i = 0; i < n; i++) this.smoke.put(x + rnd1() * .3, y, z + rnd1() * .3, rnd1() * sp, Math.random() * sp + .4, rnd1() * sp, life * (.7 + Math.random() * .6), c[0], c[1], c[2], a, size * .5, size * (1.4 + Math.random()), -.4, 1.8); }
  boom(x, y, z, r, col = [2.2, .95, .35]) { this.ring(x, y + .12, z, r * 1.25, col, .55); this.burst(x, y + .3, z, 26, col, r * 4.4, .6, .2); this.burst(x, y + .4, z, 9, [col[0] * .8, col[1] * .6, col[2] * .5], r * 1.6, .38, r * .5, 0, .5); this.puff(x, y + .4, z, 7, [.075, .08, .095], r * .9, 1.3, r * .55, .6); }
  update(dt) {
    this.shake *= Math.exp(-dt * 5);
    for (let i = this.rings.length; i--;) { const r = this.rings[i]; r.t += dt / r.life; if (r.t >= 1) { this.rings.splice(i, 1); continue; } this.marks.push(r.x, r.y, r.z, r.r, r.c[0], r.c[1], r.c[2], 1, 4, r.t); }
    for (let i = this.arcs.length; i--;) {
      const a = this.arcs[i]; a.t -= dt; a.j -= dt; if (a.t <= 0) { this.arcs.splice(i, 1); continue; }
      if (a.j <= 0) { a.j = .045; a.seg = []; for (let k = 0; k < a.pts.length - 1; k++) { const p = a.pts[k], q = a.pts[k + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = clamp(Math.round(L * 1.6), 3, 14); let l = p; for (let m = 1; m <= n; m++) { const f = m / n, s = m === n ? 0 : .32, c = [lerp(p[0], q[0], f) + rnd1() * s, lerp(p[1], q[1], f) + rnd1() * s, lerp(p[2], q[2], f) + rnd1() * s]; a.seg.push([l, c]); if (m < n && Math.random() < .13) a.seg.push([c, [c[0] + rnd1(), c[1] + rnd1(), c[2] + rnd1()], .5]); l = c; } } }
      const f = a.t / .2; for (const [p, q, w = 1] of a.seg) this.lines.push(...p, ...q, a.c[0] * f, a.c[1] * f, a.c[2] * f, a.w * w);
    }
    this.fire.flush(); this.smoke.flush(); this.lines.end(); this.marks.end(); this.bars.end();
  }
  begin() { this.lines.begin(); this.marks.begin(); this.bars.begin(); }
}
