import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TAU, clamp } from '../core/math.js';

/* ---------- Ortak çizim araçları: gürültü dokusu, malzemeler, parça parça model kurucu ---------- */
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = { time: { value: 0 }, noise: { value: null }, nrm: { value: null }, heat: { value: 1 }, bolt: { value: 0 }, fogC: { value: null }, fogD: { value: .0088 } };

/* ızgara gürültüsü (arazi biçimi için, CPU) */
export const hash2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function vnoise(x, y, s = 0, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const w = per ? k => ((k % per) + per) % per : k => k;
  const a = hash2(w(xi), w(yi), s), b = hash2(w(xi + 1), w(yi), s), c = hash2(w(xi), w(yi + 1), s), d = hash2(w(xi + 1), w(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4, s = 0, per = 0) { let a = .5, r = 0, n = 0; for (let i = 0; i < oct; i++) { r += a * vnoise(x, y, s + i, per); n += a; a *= .5; x *= 2; y *= 2; per *= 2; } return r / n; }
export const ridge = (x, y, oct, s) => { let a = .5, r = 0, n = 0; for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(2 * vnoise(x, y, s + i) - 1); r += a * v * v; n += a; a *= .5; x *= 2.03; y *= 2.03; } return r / n; };

export function makeNoiseTextures(N) {
  const A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4), rock = new Float32Array(N * N), cob = new Float32Array(N * N), G = 9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, u = x / N, v = y / N, f1 = fbm(u * 6, v * 6, 6, 3, 6), f2 = fbm(u * 9, v * 9, 5, 40, 9);
    let d1 = 9, d2 = 9, id = 0; const gx = u * G + (f2 - .5) * .5, gy = v * G + (f1 - .5) * .5, cx = Math.floor(gx), cy = Math.floor(gy);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const wx = ((cx + a) % G + G) % G, wy = ((cy + b) % G + G) % G, px = cx + a + .12 + .76 * hash2(wx, wy, 7), py = cy + b + .12 + .76 * hash2(wx, wy, 8), d = Math.hypot(px - gx, py - gy);
      if (d < d1) { d2 = d1; d1 = d; id = hash2(wx, wy, 9); } else if (d < d2) d2 = d;
    }
    const edge = clamp((d2 - d1) * 1.6, 0, 1);
    A[i * 4] = clamp((f1 - .5) * 1.7 + .5, 0, 1) * 255; A[i * 4 + 1] = clamp((f2 - .5) * 1.7 + .5, 0, 1) * 255; A[i * 4 + 2] = edge * 255; A[i * 4 + 3] = id * 255;
    rock[i] = f1 * .75 + f2 * .25 + Math.abs(f2 - .5) * .5; cob[i] = Math.min(1, edge * 3.2) * .5 + f2 * .16;
  }
  const at = (h, x, y) => h[((y + N) % N) * N + (x + N) % N], sc = N / 512;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, n = (h, k) => [clamp((at(h, x - 1, y) - at(h, x + 1, y)) * k * sc, -1, 1), clamp((at(h, x, y - 1) - at(h, x, y + 1)) * k * sc, -1, 1)];
    const r = n(rock, 9), c = n(cob, 3.4); B[i] = r[0] * 127 + 128; B[i + 1] = r[1] * 127 + 128; B[i + 2] = c[0] * 127 + 128; B[i + 3] = c[1] * 127 + 128;
  }
  const tex = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  U.noise.value = tex(A); U.nrm.value = tex(B);
}

/* ana malzeme: renk, parlama, metal ve pürüz köşe verisinden gelir; tek malzemeyle her model çizilir */
const GLSL_LIMB = `
attribute vec3 aPiv; attribute vec3 aSw;
#ifdef CREATURE
attribute vec4 iFx; varying vec4 vFx;
#endif
vec3 limb(vec3 v, float isN){
#ifdef CREATURE
  /* uçlar geriden gelir: diz ve kanat bükülür, kumaş dalgalanır */
  float s = sin(iFx.x + aSw.y - min(length(position - aPiv), 2.5) * (aSw.z > 1.5 || fract(aSw.z) > 0.2 ? 0.0 : 0.7)) * aSw.x;
  if (aSw.x != 0.0) {
    if (aSw.z > 1.5) return v + vec3(0.0, s * (1.0 - isN), 0.0);
    vec3 q = v - aPiv * (1.0 - isN); float c = cos(s), k = sin(s);
    q = aSw.z < 0.5 ? vec3(q.x, c*q.y - k*q.z, k*q.y + c*q.z) : vec3(c*q.x - k*q.y, k*q.x + c*q.y, q.z);
    return q + aPiv * (1.0 - isN);
  }
#endif
  return v;
}`;
export function uberMaterial(creature, low) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1 });
  if (creature) m.defines = { ...m.defines, CREATURE: 1 };
  if (low) m.defines = { ...m.defines, LOWQ: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.time, uN: U.noise, uHeat: U.heat });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec4 vMat; varying vec3 vO; varying vec3 vOn; varying vec3 vW;' + GLSL_LIMB)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = limb(normal, 1.0);')
      .replace('#include <begin_vertex>', 'vec3 transformed = limb(position, 0.0); vMat = aMat; vO = position; vOn = normal;\n#ifdef CREATURE\nvFx = iFx;\n#endif')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp_ = instanceMatrix * wp_;\n#endif\nvW = (modelMatrix * wp_).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT, uHeat; uniform sampler2D uN; varying vec4 vMat; varying vec3 vO, vOn, vW;
#ifdef CREATURE
varying vec4 vFx;
#endif
vec4 tri(vec3 p, vec3 n){ vec3 a = abs(n); a = pow(a, vec3(3.0)); a /= a.x + a.y + a.z; return texture2D(uN, p.zy) * a.x + texture2D(uN, p.xz) * a.y + texture2D(uN, p.xy) * a.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec4 nz = tri(vO * 0.34, vOn); diffuseColor.rgb *= 0.72 + 0.56 * nz.r;
/* ince doku: 0-1 pürüz/kas, 2-3 pul, 4-5 dövme metal */
float dk_ = floor(vMat.w * 0.5 + 0.001), da_ = clamp(vMat.w - dk_ * 2.0, 0.0, 1.0); vec4 nd = tri(vO * (dk_ > 0.5 && dk_ < 1.5 ? 1.15 : 1.7), vOn);
float dh_ = dk_ < 0.5 ? nd.r * 0.6 + nd.g * 0.4 : dk_ < 1.5 ? smoothstep(0.0, 0.42, nd.b) : 0.55 + 0.45 * nd.g; diffuseColor.rgb *= mix(1.0, 0.5 + 0.85 * dh_, da_ * 0.8);
#ifdef CREATURE
if (vFx.w < 0.0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
if (vFx.w > 0.0 && nz.g * 0.7 + 0.15 < vFx.w) discard;
#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef LOWQ
if (da_ > 0.01) { vec3 sx_ = dFdx(-vViewPosition), sy_ = dFdy(-vViewPosition), r1_ = cross(sy_, normal), r2_ = cross(normal, sx_); float det_ = dot(sx_, r1_), hs_ = da_ * (dk_ > 0.5 && dk_ < 1.5 ? 0.035 : 0.026); vec3 gr_ = sign(det_) * (dFdx(dh_) * r1_ + dFdy(dh_) * r2_) * hs_; normal = normalize(abs(det_) * normal - clamp(gr_, -0.9 * abs(det_), 0.9 * abs(det_))); }
#endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMat.z * (0.8 + 0.45 * nz.g) + (0.5 - dh_) * 0.3 * da_, 0.06, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', `
if (vMat.x > 0.0) totalEmissiveRadiance += vColor.rgb * vMat.x;
if (vMat.x < 0.0) { float cr = smoothstep(0.17, 0.0, nz.b) * (0.65 + 0.5 * sin(uT * 2.2 + vO.y * 2.0 + nz.a * 6.0)); totalEmissiveRadiance += vec3(0.95, 0.26, 0.08) * cr * -vMat.x * 1.15; }
totalEmissiveRadiance += diffuseColor.rgb * vec3(0.9, 0.38, 0.22) * 0.34 * uHeat * exp(-max(vW.y - 0.1, 0.0) * 0.62) * (0.65 - 0.35 * normalize(vOn).y);
float ndv_ = saturate(dot(normalize(vNormal), normalize(vViewPosition)));
#ifdef CREATURE
totalEmissiveRadiance += vec3(0.50, 0.60, 0.85) * pow(1.0 - ndv_, 3.5) * 0.3;
totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.06, 0.30, 0.62) * (0.18 + 0.9 * pow(1.0 - ndv_, 2.0)), vFx.z * 0.75);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.42, 0.66), vFx.z * 0.55);
totalEmissiveRadiance += vec3(1.0, 0.8, 0.6) * vFx.y * 0.5;
if (vFx.w < 0.0) { totalEmissiveRadiance = vec3(0.10, 0.30, 0.42) + vec3(0.35, 0.75, 0.95) * pow(1.0 - ndv_, 2.0); diffuseColor.rgb *= 0.4; }
if (vFx.w > 0.0) totalEmissiveRadiance += vec3(2.2, 0.9, 0.35) * smoothstep(0.16, 0.0, nz.g * 0.7 + 0.15 - vFx.w);
#else
totalEmissiveRadiance += vec3(0.40, 0.50, 0.75) * pow(1.0 - ndv_, 4.0) * 0.20;
#endif`);
  };
  m.customProgramCacheKey = () => 'uber' + (creature ? 1 : 0) + (low ? 'l' : ''); return m;
}

/* parça ayarları: [parlama, metal, pürüz, doku]. Eksi parlama = magma çatlağı; doku 0-1 pürüz, 2-3 pul, 4-5 dövme metal */
export const M = { stone: [0, 0, .92, .7], obs: [0, .25, .2, 0], iron: [0, .85, .42, 4.6], gold: [0, 1, .3, 4.4], bone: [0, 0, .62, .35], hide: [0, 0, .72, .6], scale: [0, .05, .5, 2.8], glow: [2.6, 0, 1, 0], hot: [5, 0, 1, 0], magma: [-1, 0, .85, .7], lava: [-2, 0, .8, .6], cloth: [0, 0, 1, .3], ice: [.5, .1, .08, 0], wood: [0, 0, .85, .6] };
export const Geo = {
  cube: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  box: (x, y, z, b = .06) => new RoundedBoxGeometry(x, y, z, 1, Math.min(b, x / 3, y / 3, z / 3)),
  cyl: (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s), cone: (r, h, s = 7) => new THREE.ConeGeometry(r, h, s),
  ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d), oct: (r, d = 0) => new THREE.OctahedronGeometry(r, d), sph: (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b),
  /* bombeli levha: yarıçapı r olan silindirden açılmış parça */
  cylArc: function (r, h, w) { const a = w / r; return new THREE.CylinderGeometry(r, r, h, 10, 1, true, -a / 2 * 1.2, a * 1.2); },
  tor: (r, t, a = 6, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc), lathe: (pts, s = 12) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s),
};
export class Kit {
  constructor() { this.v = []; this.n = []; this.c = []; this.m = []; this.pv = []; this.sw = []; this.lim = {}; }
  /* o: c renk, m malzeme, p yer, r dönüş, s ölçek, j pürüz, sm yumuşak, piv/sw uzuv hareketi */
  add(geo, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo; const S = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, R = o.r || [0, 0, 0], P = o.p || [0, 0, 0];
    if (o.j) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), q = k => (hash2(Math.round(x * 97) + k * 31, Math.round(y * 97) + Math.round(z * 97) * 57, k) - .5) * 2 * o.j; a.setXYZ(i, x + q(1), y + q(2), z + q(3)); } }
    if (!o.sm) g.computeVertexNormals();
    const mx = new THREE.Matrix4().compose(V3(...P), new THREE.Quaternion().setFromEuler(new THREE.Euler(...R)), V3(...S)); if (o.mx) mx.premultiply(o.mx);
    const nm = new THREE.Matrix3().getNormalMatrix(mx), a = g.attributes.position, b = g.attributes.normal, t = V3(), col = new THREE.Color(o.c ?? 0x888888), mt = o.m ? (o.m.length > 3 ? o.m : [...o.m, 0]) : M.stone, L = o.limb ? this.lim[o.limb] : null, pv = o.piv || (L ? L[0] : [0, 0, 0]), sw = o.sw || (L ? L[1] : [0, 0, 0]);
    const flip = mx.determinant() < 0;
    for (let i = 0; i < a.count; i++) {
      const k = flip ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i;
      t.fromBufferAttribute(a, k).applyMatrix4(mx); this.v.push(t.x, t.y, t.z); t.fromBufferAttribute(b, k).applyMatrix3(nm).normalize(); this.n.push(t.x, t.y, t.z);
      this.c.push(col.r, col.g, col.b); this.m.push(...mt); this.pv.push(...pv); this.sw.push(...sw);
    }
    return this;
  }
  limb(name, piv, sw) { this.lim[name] = [piv, sw]; return this; }
  /** Aynı köşeler birleştirilir: ekran kartı her köşeyi bir kez işler. */
  bake(scale = 1) {
    const n = this.v.length / 3, map = new Map(), idx = new Uint32Array(n), keep = []; for (let i = 0; i < n; i++) { const j = i * 3, q = this.v, w = this.n, c = this.c; const key = `${q[j] * 2000 | 0},${q[j + 1] * 2000 | 0},${q[j + 2] * 2000 | 0},${w[j] * 90 | 0},${w[j + 1] * 90 | 0},${w[j + 2] * 90 | 0},${c[j] * 255 | 0},${c[j + 1] * 255 | 0},${this.sw[j] * 99 | 0},${this.m[i * 4] * 50 | 0}`; let k = map.get(key); if (k === undefined) { map.set(key, k = keep.length); keep.push(i); } idx[i] = k; }
    const g = new THREE.BufferGeometry(), f = (name, a, s = 3) => { const o = new Float32Array(keep.length * s); for (let i = 0; i < keep.length; i++) for (let k = 0; k < s; k++) o[i * s + k] = a[keep[i] * s + k]; g.setAttribute(name, new THREE.BufferAttribute(o, s)); };
    f('position', this.v); f('normal', this.n); f('color', this.c); f('aMat', this.m, 4); f('aPiv', this.pv); f('aSw', this.sw); g.setIndex(new THREE.BufferAttribute(keep.length < 65536 ? new Uint16Array(idx) : idx, 1));
    if (scale !== 1) { g.scale(scale, scale, scale); const p = g.attributes.aPiv.array, s = g.attributes.aSw.array; for (let i = 0; i < p.length; i += 3) { p[i] *= scale; p[i + 1] *= scale; p[i + 2] *= scale; if (s[i + 2] > 1.5) s[i] *= scale; } }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  /** Köşelere gölgelenme işler: çevresi dolu olan köşe koyulaşır. */
  shade(cell = .13, amt = .75) {
    const v = this.v, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < v.length; i++) { const a = i % 3; if (v[i] < lo[a]) lo[a] = v[i]; if (v[i] > hi[a]) hi[a] = v[i]; } const N = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / cell) + 3), G = new Uint8Array(N[0] * N[1] * N[2]), at = (x, y, z) => { const i = (x - lo[0]) / cell + 1 | 0, j = (y - lo[1]) / cell + 1 | 0, k = (z - lo[2]) / cell + 1 | 0; return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : i + N[0] * (j + N[1] * k); };
    for (let i = 0; i < v.length; i += 9) { const L = Math.max(Math.hypot(v[i] - v[i + 3], v[i + 1] - v[i + 4], v[i + 2] - v[i + 5]), Math.hypot(v[i] - v[i + 6], v[i + 1] - v[i + 7], v[i + 2] - v[i + 8])), n = Math.min(24, Math.ceil(L / cell * 1.4)); for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const p = a / n, q = b / n, r = 1 - p - q, k = at(v[i] * r + v[i + 3] * p + v[i + 6] * q, v[i + 1] * r + v[i + 4] * p + v[i + 7] * q, v[i + 2] * r + v[i + 5] * p + v[i + 8] * q); if (k >= 0) G[k] = 1; } }
    const dirs = []; for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 7, r = Math.sqrt(1 - y * y), a = i * 2.399; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    for (let i = 0; i < v.length; i += 3) { if (this.m[i / 3 * 4] > .8) continue; const n = this.n; let o = 0, w = 0; for (const d of dirs) { const k = d[0] * n[i] + d[1] * n[i + 1] + d[2] * n[i + 2]; if (k < .15) continue; w += k; for (let s = 1.7; s < 5.5; s += 1.1) { const q = at(v[i] + d[0] * cell * s + n[i] * cell * .5, v[i + 1] + d[1] * cell * s + n[i + 1] * cell * .5, v[i + 2] + d[2] * cell * s + n[i + 2] * cell * .5); if (q >= 0 && G[q]) { o += k * (1 - (s - 1.7) / 5); break; } } } const g = 1 - amt * o / w; for (let a = 0; a < 3; a++) this.c[i + a] *= g; }
    return this;
  }
}
export const both = f => { f(1); f(-1); };
export const ringOf = (n, f, off = 0) => { for (let i = 0; i < n; i++) f(off + i / n * TAU, i); };

export const rnd1 = () => Math.random() * 2 - 1;
