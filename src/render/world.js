import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rngFrom } from '../core/math.js';
import { PATHS, SLOTS, PADS, pathY } from '../config/paths.js';
import { V3, U, fbm, ridge, uberMaterial } from './kit.js';
import { towerGeo, crystalGeo, haloGeo, gateGeo, padGeo, trapSlotGeo, columnGeo, shardGeo, brazierGeo, bonesGeo } from './models/environment.js';

/* ---------- Volkan vadisi: arazi, lav gölü, gökyüzü, duman, alevler, kapılar ---------- */
const CONES = [{ x: -35, z: -60, h: 23, r: 23, c: 4.6 }, { x: 40, z: -58, h: 20, r: 21, c: 4 }, { x: 4, z: -140, h: 82, r: 80, c: 13 }, { x: -128, z: -52, h: 64, r: 66, c: 11 }, { x: 130, z: -66, h: 70, r: 70, c: 12 }, { x: 84, z: 108, h: 50, r: 56, c: 9 }, { x: -92, z: 104, h: 52, r: 58, c: 9 }];
const pathDist = (x, z) => { let m = 1e9; for (const p of PATHS) for (let i = 0; i < p.pts.length; i += 2) { const q = p.pts[i], d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
function terrainH(x, z, out) {
  const r = Math.hypot(x, z), n = fbm(x * .13 + 50, z * .13 + 50, 4, 5), rough = ridge(x * .09 + 20, z * .09 + 20, 4, 11);
  let h = -1.9 + n * 1.1, dp = 99, dd = 99;
  if (r < 62) { dp = pathDist(x, z); for (const s of PADS) dd = Math.min(dd, Math.hypot(s.x - x, s.z - z)); }
  const free = smooth(3, 5.4, Math.min(dp, dd + 1)), o = smooth(.55, .74, fbm(x * .1 + 9, z * .1 + 31, 3, 21)) * free * smooth(8, 11, r);
  h = Math.max(h, -1.9 + o * (3.1 + rough * 2.4));
  const pr = smooth(3.7 + n * .8, 1.95, dp), py = pathY(x, z); if (pr > 0) h = Math.max(h, lerp(-1.9, py + (rough - .5) * .5 * smooth(1.7, 2.6, dp), pr));
  const pd = smooth(2.9 + n * .7, 1.35, dd); if (pd > 0) h = Math.max(h, lerp(-1.9, 1.55, pd));
  const ce = smooth(8.6 + n * 1.2, 5.2, r); if (ce > 0) h = Math.max(h, lerp(-1.9, 2.25, ce));
  const corr = smooth(2.6, 7, dp), ms = smooth(39 + n * 5, 78, r) * corr, south = 1 - .5 * smooth(10, 60, z);
  if (r > 36) { const big = ridge(x * .022 + 7, z * .022 + 3, 5, 31); h = Math.max(h, h + ms * (5 + big * 34) * south + smooth(38, 46, r) * corr * (1.8 + rough * 3)); }
  for (const c of CONES) { const d = Math.hypot(c.x - x, c.z - z); if (d < c.r) { const w = d * (1 + (fbm(x * .09, z * .09, 3, 60) - .5) * .5), k = clamp(1 - w / c.r, 0, 1); let y = c.h * Math.pow(k, 1.45) * 1.25; const rim = c.h * Math.pow(1 - c.c / c.r, 1.45) * 1.25; if (w < c.c) y = rim - (1 - w / c.c) * c.h * .16; h = Math.max(h, h * .35 + y + (rough - .5) * 2 * smooth(0, .3, k)); } }
  if (out) out.path = smooth(2.15, 1.55, dp) > smooth(7.4, 6.6, r) ? smooth(2.15, 1.55, dp) : smooth(7.4, 6.6, r); return h;
}

export class World {
  constructor(scene, renderer, Q) { this.scene = scene; this.r = renderer; this.Q = Q; this.group = new THREE.Group(); scene.add(this.group); this.boom = new Float32Array(CONES.length); }
  env() {
    const s = new THREE.Scene(), g = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 d; void main(){ vec3 n = normalize(d); vec3 c = mix(vec3(.17,.15,.19), vec3(.06,.075,.115), smoothstep(-.15,.45,n.y)); c += vec3(.55,.22,.14) * smoothstep(-.1,-.75,n.y); c += vec3(4.2,4.2,4.6) * pow(max(dot(n, normalize(vec3(-.5,.75,.35))),0.),24.); c += vec3(1.1,.62,.55) * pow(max(dot(n, normalize(vec3(.8,.12,-.6))),0.),10.); c += vec3(.25,.7,1.2) * pow(max(dot(n, normalize(vec3(.1,.5,.9))),0.),12.); gl_FragColor = vec4(c,1.); }` }));
    s.add(g); const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, .03).texture; p.dispose();
  }
  lights() {
    const k = this.key = new THREE.DirectionalLight(0xe6ecff, 3.0); k.position.set(-26, 46, 20); k.castShadow = true; k.shadow.mapSize.setScalar(this.Q.shadow); const c = k.shadow.camera; c.left = -42; c.right = 42; c.top = 42; c.bottom = -42; c.near = 5; c.far = 120; k.shadow.bias = -.0006; k.shadow.normalBias = .06;
    this.hemi = new THREE.HemisphereLight(0x93a6cc, 0x4d3f4c, 1.15); this.core = new THREE.PointLight(0x5fd0ff, 60, 26, 1.8); this.core.position.set(0, 13, 0); this.blast = new THREE.PointLight(0xffa06a, 0, 26, 1.7);
    this.scene.add(k, this.hemi, this.core, this.blast);
  }
  *build() {
    yield 'Kayalar yontuluyor'; this.env(); this.lights(); this.uber = uberMaterial(false); yield* this.terrain();
    yield 'Lav gölü ısınıyor'; this.lava(); this.sky(); yield 'Yanardağlar uyanıyor'; this.plumes(); this.flames(); this.props(); this.flow();
  }
  *terrain() {
    const N = this.Q.grid, pos = new Float32Array((N + 1) ** 2 * 3), pa = new Float32Array((N + 1) ** 2), idx = new Uint32Array(N * N * 6), f = u => 47 * u + 190 * Math.pow(Math.abs(u), 6) * u, o = {};
    for (let j = 0; j <= N; j++) { for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, x = f(i / N * 2 - 1), z = f(j / N * 2 - 1); pos[k * 3] = x; pos[k * 3 + 1] = terrainH(x, z, o); pos[k * 3 + 2] = z; pa[k] = o.path; } if (j % 48 === 47) yield 'Kayalar yontuluyor'; }
    let q = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if ((i + j) & 1) idx.set([a, c, b, b, c, d], q); else idx.set([a, c, d, a, d, b], q); q += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPath', new THREE.BufferAttribute(pa, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: .55 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT: U.time, uN: U.noise, uNr: U.nrm, uHeat: U.heat, uCone: { value: CONES.map(c => new THREE.Vector4(c.x, c.z, c.r, c.c)) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPath; varying float vP; varying vec3 vW, vN;').replace('#include <begin_vertex>', 'vec3 transformed = position; vP = aPath; vW = position; vN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT, uHeat; uniform sampler2D uN, uNr; uniform vec4 uCone[${CONES.length}]; varying float vP; varying vec3 vW, vN; float gCob, gRock, gCrk; vec3 gN;`)
        .replace('#include <color_fragment>', `
vec3 an = pow(abs(normalize(vN)), vec3(4.0)); an /= an.x + an.y + an.z; float far = smoothstep(40.0, 75.0, length(vW.xz)); float sc = far > 0.5 ? 0.026 : 0.115;
vec4 aN = texture2D(uN, vW.zy * 0.115) * an.x + texture2D(uN, vW.xz * 0.115) * an.y + texture2D(uN, vW.xy * 0.115) * an.z, aF = texture2D(uN, vW.zy * 0.026) * an.x + texture2D(uN, vW.xz * 0.026) * an.y + texture2D(uN, vW.xy * 0.026) * an.z; vec4 a1 = mix(aN, aF, far); float bump = abs(far - 0.5) * 2.0; vec4 cb = texture2D(uN, vW.xz * 0.118);
vec4 big = texture2D(uN, vW.xz * 0.013); gCob = smoothstep(0.25, 0.7, vP + (a1.g - 0.5) * 0.5); gRock = a1.r;
vec3 rock = mix(vec3(0.030, 0.034, 0.044), vec3(0.112, 0.120, 0.146), a1.r * a1.r * 1.5); rock = mix(rock, vec3(0.088, 0.078, 0.104), smoothstep(0.45, 0.8, big.g) * 0.5);
rock = mix(rock, vec3(0.180, 0.192, 0.225), smoothstep(0.78, 0.98, vN.y) * smoothstep(0.42, 0.75, big.r + a1.g * 0.25 - 0.1) * 0.65);
float gap = smoothstep(0.05, 0.24, cb.b); vec3 cob = mix(vec3(0.135, 0.142, 0.165), vec3(0.290, 0.300, 0.335), cb.a) * (0.7 + 0.6 * a1.g); cob = mix(vec3(0.030, 0.033, 0.042), cob, gap);
diffuseColor.rgb = mix(rock, cob, gCob); gCrk = (1.0 - gap) * step(0.8, texture2D(uN, vW.xz * 0.031).g + 0.18) * gCob;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95 - 0.35 * a1.r, 0.82 - 0.2 * cb.a, gCob);')
        .replace('#include <normal_fragment_maps>', `
{ vec4 nA = texture2D(uNr, vW.xz * sc) * 2.0 - 1.0, nX = texture2D(uNr, vW.zy * sc) * 2.0 - 1.0, nZ = texture2D(uNr, vW.xy * sc) * 2.0 - 1.0, nC = texture2D(uNr, vW.xz * 0.118) * 2.0 - 1.0, nD = texture2D(uNr, vW.xz * sc * 3.7) * 2.0 - 1.0;
vec3 p = (vec3(nA.x, 0.0, nA.y) * an.y * (1.0 - gCob * 0.7) + vec3(0.0, nX.y, nX.x) * an.x + vec3(nZ.x, nZ.y, 0.0) * an.z) * bump + vec3(nC.z, 0.0, nC.w) * gCob * 1.1 + vec3(nD.x, 0.0, nD.y) * an.y * 0.45;
gN = normalize(normalize(vN) + p * 1.15); normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz); }`)
        .replace('#include <emissivemap_fragment>', `
{ vec3 e = vec3(0.95, 0.26, 0.10); float near = exp(-max(vW.y - 0.05, 0.0) * 1.7); totalEmissiveRadiance += e * near * (0.006 + 0.20 * smoothstep(0.35, 0.0, vW.y)) * (0.5 + gRock) * uHeat * (1.0 - far * 0.7);
totalEmissiveRadiance += e * diffuseColor.rgb * exp(-max(vW.y, 0.0) * 0.30) * 0.14 * uHeat * (1.15 - gN.y);
totalEmissiveRadiance += vec3(1.0, 0.28, 0.05) * gCrk * (0.55 + 0.45 * sin(uT * 1.3 + vW.x + vW.z)) * 0.22;
for (int i = 0; i < ${CONES.length}; i++) { vec2 d = vW.xz - uCone[i].xy; float l = length(d); if (l < uCone[i].z * 1.12) { float ks = 26.0 / uCone[i].z; float a = atan(d.y, d.x); vec4 w1 = texture2D(uN, vec2(a * 0.32, l * 0.011 * ks) + float(i) * 0.17); float st = abs(sin(a * 2.5 + float(i) * 2.0 + (w1.r - 0.5) * 5.0)); float k = l / uCone[i].z; float wd = mix(0.05, 0.13, k); float s = smoothstep(wd, wd * 0.25, st) * smoothstep(1.1, 0.75, k + w1.g * 0.25) * step(uCone[i].w * 0.9, l);
float fl = texture2D(uN, vec2(a * 1.2, l * 0.05 * ks - uT * 0.035)).r; totalEmissiveRadiance += mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.62, 0.18), fl) * s * (0.5 + 2.0 * fl * fl) * 0.95; totalEmissiveRadiance += vec3(1.0, 0.3, 0.06) * smoothstep(uCone[i].w * 1.25, uCone[i].w * 0.5, l) * 1.5; } } }`);
    };
    const t = this.ground = new THREE.Mesh(g, m); t.receiveShadow = true; t.castShadow = true; t.frustumCulled = false; this.group.add(t);
    /* kıyı parıltısı için küçük yükseklik haritası */
    const H = 160, d = new Uint8Array(H * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < H; i++) { const x = (i / (H - 1) * 2 - 1) * 56, z = (j / (H - 1) * 2 - 1) * 56, h = this.fastH(x, z, pos, N); d[(j * H + i) * 4] = clamp((h + 2) / 4, 0, 1) * 255; d[(j * H + i) * 4 + 3] = 255; }
    this.hTex = new THREE.DataTexture(d, H, H); this.hTex.magFilter = this.hTex.minFilter = THREE.LinearFilter; this.hTex.needsUpdate = true;
  }
  fastH(x, z, pos, N) { this._p = pos || this._p; this._n = N || this._n; const inv = v => { let a = -1, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (47 * m + 190 * Math.pow(Math.abs(m), 6) * m < v) a = m; else b = m; } return (a + 1) / 2 * this._n; }; const i = clamp(Math.round(inv(x)), 0, this._n), j = clamp(Math.round(inv(z)), 0, this._n); return this._p[(j * (this._n + 1) + i) * 3 + 1]; }
  height(x, z) { return this.fastH(x, z); }
  lava() {
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: U.time, uN: U.noise, uH: { value: this.hTex }, uF: U.fogC, uD: U.fogD, uHeat: U.heat },
      vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
      fragmentShader: `uniform float uT, uD, uHeat; uniform sampler2D uN, uH; uniform vec3 uF; varying vec3 w;
void main(){ vec2 p = w.xz * 0.030; vec2 f = vec2(uT * 0.0055, uT * 0.0032);
vec2 q = vec2(texture2D(uN, p * 0.7 + f).r, texture2D(uN, p * 0.7 - f.yx + 0.37).g) - 0.5; vec4 a = texture2D(uN, p * 1.25 + q * 0.16 + f * 1.4), b = texture2D(uN, p * 3.1 - q * 0.22 - f * 2.0), c = texture2D(uN, p * 0.42 + q * 0.1 + 0.6);
float crust = smoothstep(0.0, 0.20, a.b) * (0.66 + 0.34 * smoothstep(0.0, 0.3, b.b)); float open = smoothstep(0.56, 0.86, c.r + (b.g - 0.5) * 0.35); float heat = mix(1.0 - crust, 0.40 + 0.55 * b.r, open * 0.8);
heat += 0.06 * sin(uT * 0.8 + c.g * 12.0); float sh = 0.0; vec2 u = w.xz / 112.0 + 0.5; if (abs(w.x) < 55.0 && abs(w.z) < 55.0) { float h = texture2D(uH, u).r * 4.0 - 2.0; sh = smoothstep(-0.75, 0.1, h + (b.g - 0.5) * 0.7); } heat = clamp(heat * 0.80 - 0.05 + sh * 0.30, 0.0, 1.2);
vec3 col = mix(vec3(0.020, 0.020, 0.028), vec3(0.150, 0.022, 0.020), smoothstep(0.05, 0.38, heat)); col = mix(col, vec3(0.52, 0.075, 0.030), smoothstep(0.32, 0.7, heat)); col = mix(col, vec3(1.10, 0.27, 0.075), smoothstep(0.7, 1.06, heat)); col = mix(col, vec3(1.70, 0.72, 0.26), smoothstep(1.05, 1.35, heat));
col += vec3(0.036, 0.040, 0.054) * crust * b.r * (1.0 - open); col *= uHeat; float d = length(w - cameraPosition) * uD; col = mix(uF * 1.7, col, exp(-d * d)); gl_FragColor = vec4(col, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), m); l.rotation.x = -Math.PI / 2; l.renderOrder = 1; this.group.add(l);
  }
  sky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { uT: U.time, uN: U.noise, uB: U.bolt, uF: U.fogC }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform float uT, uB; uniform sampler2D uN; uniform vec3 uF; varying vec3 d;
void main(){ vec3 n = normalize(d); float y = max(n.y, 0.0); vec2 p = n.xz / (y + 0.22); float t = uT * 0.004; vec4 a = texture2D(uN, p * 0.06 + t), b = texture2D(uN, p * 0.17 - t * 1.6 + a.rg * 0.12), e = texture2D(uN, p * 0.42 + t * 2.0 + b.gr * 0.1);
float c = a.r * 0.5 + b.g * 0.33 + e.r * 0.17; float cl = smoothstep(0.30, 0.72, c); vec3 col = mix(vec3(0.082, 0.100, 0.165), vec3(0.016, 0.021, 0.038), cl); col += vec3(0.30, 0.20, 0.25) * pow(1.0 - y, 7.0) * (1.05 - cl * 0.75);
float side = 0.0; ${CONES.slice(2, 5).map(c => { const l = Math.hypot(c.x, c.z); return `side += pow(max(dot(normalize(n.xz + 1e-4), vec2(${(c.x / l).toFixed(3)}, ${(c.z / l).toFixed(3)})), 0.0), 22.0);`; }).join(' ')} col += vec3(0.42, 0.16, 0.12) * side * pow(1.0 - y, 3.5) * (0.3 + 0.7 * (1.0 - cl)); col += vec3(0.75, 0.55, 0.9) * uB * (0.15 + smoothstep(0.62, 0.35, c)) * smoothstep(0.0, 0.3, y);
col = mix(uF * 1.9, col, smoothstep(-0.03, 0.13, n.y)); gl_FragColor = vec4(col, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const s = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), m); s.frustumCulled = false; s.renderOrder = -5; this.group.add(s);
  }
  quads(n, attrs, mat, order) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, a, s] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); g.instanceCount = n;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; this.group.add(m); return m;
  }
  plumes() {
    const per = this.Q.low ? 12 : 22, n = per * CONES.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); let i = 0;
    CONES.forEach((c, k) => { const top = c.h * Math.pow(1 - c.c / c.r, 1.45) * 1.25; for (let j = 0; j < per; j++, i++) { A.set([c.x, top - 1, c.z, c.c], i * 4); B.set([j / per, Math.random(), k, .7 + Math.random() * .6], i * 4); } });
    this.plume = this.quads(n, [['aA', A, 4], ['aB', B, 4]], new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: U.time, uN: U.noise, uBm: { value: this.boom } },
      vertexShader: `attribute vec4 aA, aB; uniform float uT, uBm[${CONES.length}]; varying vec2 v; varying float l, s, bm; void main(){ v = position.xy; s = aB.y; bm = uBm[int(aB.z)]; float sp = 0.034 / sqrt(aA.w * 0.22); l = fract(aB.x + uT * sp); float h = aA.w * (0.4 + 8.0 * l * (1.0 + bm * 0.25)); vec3 c = aA.xyz + vec3(sin(s * 40.0 + l * 2.0) * aA.w * (0.35 + l * 1.1) + l * l * aA.w * 3.4, h, cos(s * 31.0) * aA.w * (0.35 + l)); float z = aA.w * (0.75 + 2.9 * l) * aB.w; float a = s * 6.28 + uT * 0.05 * (s - 0.5) * 4.0; vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * z; vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += p; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uN; varying vec2 v; varying float l, s, bm; void main(){ float r = length(v); vec4 n = texture2D(uN, v * 0.16 + s * 3.0); float a = smoothstep(1.0, 0.15, r + (n.r - 0.5) * 0.9) * smoothstep(0.0, 0.07, l) * smoothstep(1.0, 0.45, l) * 0.62; vec3 c = mix(vec3(0.034, 0.038, 0.052), vec3(0.110, 0.116, 0.145), n.g * n.r * 1.6 + v.y * 0.12); c += vec3(0.80, 0.22, 0.07) * (0.6 + bm * 1.4) * exp(-l * 9.0) * (0.4 + n.r) + vec3(0.11, 0.035, 0.025) * exp(-l * 3.0) * smoothstep(0.4, -0.8, v.y); gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), 3);
    /* kraterlerden fışkıran lav damlaları */
    const m = this.Q.low ? 260 : 700, P = new Float32Array(m * 4), R = new Float32Array(m * 4); for (let k = 0; k < m; k++) { const ci = k % CONES.length, c = CONES[ci]; P.set([c.x, c.h * Math.pow(1 - c.c / c.r, 1.45) * 1.25 - 1, c.z, c.c], k * 4); R.set([Math.random(), Math.random(), Math.random(), ci], k * 4); }
    this.quads(m, [['aA', P, 4], ['aB', R, 4]], new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.time, uBm: { value: this.boom } },
      vertexShader: `attribute vec4 aA, aB; uniform float uT, uBm[${CONES.length}]; varying vec2 v; varying float l; void main(){ v = position.xy; float b = uBm[int(aB.w)]; float T = 1.7 + aB.x * 1.2; float t = fract(uT / T * 0.7 + aB.y) * T; l = t / T; float a = aB.z * 6.28, k = sqrt(aA.w); vec3 vel = vec3(cos(a) * (1.0 + 3.0 * aB.x), 7.0 + 6.0 * aB.y, sin(a) * (1.0 + 3.0 * aB.x)) * k * (0.62 + b * 0.75); vec3 c = aA.xyz + vel * t - vec3(0.0, 4.9 * t * t * k * 0.62, 0.0); vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * aA.w * (0.045 + 0.05 * aB.x) * (1.0 - l * 0.6) * (1.0 + b); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying vec2 v; varying float l; void main(){ float a = smoothstep(1.0, 0.1, length(v)); gl_FragColor = vec4(mix(vec3(2.4, 1.0, 0.35), vec3(0.8, 0.14, 0.04), l) * a, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), 4);
    /* havada uçuşan korlar */
    const e = this.Q.low ? 60 : 160, E = new Float32Array(e * 4); for (let k = 0; k < e; k++) E.set([(Math.random() - .5) * 100, Math.random(), (Math.random() - .5) * 100, Math.random()], k * 4);
    this.quads(e, [['aA', E, 4]], new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.time },
      vertexShader: 'attribute vec4 aA; uniform float uT; varying vec2 v; varying float k; void main(){ v = position.xy; float l = fract(aA.y + uT * (0.03 + 0.04 * aA.w)); vec3 c = vec3(aA.x + sin(uT * 0.7 + aA.w * 30.0) * 1.8 + l * 7.0, l * 24.0, aA.z + cos(uT * 0.5 + aA.w * 17.0) * 1.8); k = smoothstep(0.0, 0.08, l) * smoothstep(1.0, 0.5, l) * (0.45 + 0.55 * sin(uT * (4.0 + aA.w * 5.0) + aA.w * 60.0)); vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * (0.05 + 0.09 * aA.w); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec2 v; varying float k; void main(){ float a = smoothstep(1.0, 0.0, length(v)) * k; gl_FragColor = vec4(vec3(1.7, 0.75, 0.30) * a, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), 8);
  }
  flames() {
    const L = [], rnd = rngFrom(77); let g = 0; this.braziers = [];
    PATHS.forEach((p, i) => { for (const f of [.16, .3, .46, .66, .86]) { const q = p.at(p.len * f), s = (this.braziers.length % 2 ? 1 : -1) * 2.25, x = q.x - q.dz * s, z = q.z + q.dx * s, y = this.height(x, z) - .1; if (PADS.some(s => Math.hypot(s.x - x, s.z - z) < 1.7)) continue; this.braziers.push([x, y, z]); L.push([x, y + 1.25, z, .55]); } });
    const want = this.Q.low ? 10 : 22; while (L.length < want + this.braziers.length && g++ < 6000) { const a = rnd() * TAU, r = 9 + rnd() * 36, x = Math.cos(a) * r, z = Math.sin(a) * r, h = this.height(x, z); if (h > .35 || h < -1.5 || pathDist(x, z) < 3.2) continue; L.push([x, -.15, z, .7 + rnd() * rnd() * 1.9]); }
    const A = new Float32Array(L.length * 4), S = new Float32Array(L.length); L.forEach((f, i) => { A.set(f, i * 4); S[i] = rnd(); });
    this.quads(L.length, [['aA', A, 4], ['aS', S, 1]], World.flameMat(), 6);
  }
  static flameMat() {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: U.time, uN: U.noise },
      vertexShader: 'attribute vec4 aA; attribute float aS; varying vec2 v; varying float s; void main(){ v = position.xy * 0.5 + 0.5; s = aS; vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); vec3 p = aA.xyz + r * position.x * aA.w * 0.62 + vec3(0.0, v.y * aA.w * 2.0, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform float uT; uniform sampler2D uN; varying vec2 v; varying float s; void main(){ float t = uT * (0.42 + s * 0.2) + s * 9.0; vec2 q = vec2(v.x * 0.22 + s, v.y * 0.24 - t); float n = texture2D(uN, q).r, m = texture2D(uN, q * 2.1 + 0.3).g; float x = (v.x - 0.5) * 2.0 + (n - 0.5) * 1.1 * v.y; float w = 0.72 * pow(1.0 - v.y, 0.62) * smoothstep(0.0, 0.12, v.y + 0.06); float f = smoothstep(w, w * 0.25, abs(x)) * smoothstep(0.0, 0.42, n * 0.75 + m * 0.5 + 0.22 - v.y * 0.95); vec3 c = mix(vec3(0.95, 0.13, 0.03), vec3(2.2, 0.95, 0.28), clamp(f * 1.35 - v.y * 0.55, 0.0, 1.0)); c = mix(c, vec3(2.8, 2.0, 1.0), smoothstep(0.75, 1.0, f) * smoothstep(0.45, 0.0, v.y)); gl_FragColor = vec4(c * f * 0.45, f);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  }
  inst(geo, list, cast = true) { const m = new THREE.InstancedMesh(geo, this.uber, list.length); list.forEach((l, i) => m.setMatrixAt(i, l)); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; }
  props() {
    const T = (x, y, z, ry = 0, s = 1, sy = s, rx = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, sy, s)), rnd = rngFrom(5), cols = [], sh = []; let g = 0;
    const clear = (x, z) => Math.min(pathDist(x, z) - .4, ...PADS.map(s => Math.hypot(s.x - x, s.z - z) - .2));
    const want = this.Q.low ? 150 : 330; while (cols.length < want && g++ < 900) { const a = rnd() * TAU, r = 9 + rnd() * 36, cx = Math.cos(a) * r, cz = Math.sin(a) * r; if (clear(cx, cz) < 3.6 || Math.hypot(cx, cz) < 9) continue; const n = 4 + rnd() * 9 | 0, top = .8 + rnd() * 2.6; for (let i = 0; i < n; i++) { const q = i ? Math.ceil((Math.sqrt(12 * i + 9) - 3) / 6) : 0, b = i * 2.4, x = cx + Math.cos(b) * q * .92, z = cz + Math.sin(b) * q * .92; if (clear(x, z) < 2.8) continue; const h = Math.max(.4, top * (1 - q * .22) + (rnd() - .5) * 1.2); cols.push(T(x, -1.6, z, .26, 1, h + 1.6, (rnd() - .5) * .05, (rnd() - .5) * .05)); } }
    this.inst(columnGeo(), cols);
    g = 0; while (sh.length < (this.Q.low ? 40 : 90) && g++ < 3000) { const a = rnd() * TAU, r = 8 + rnd() * 40, x = Math.cos(a) * r, z = Math.sin(a) * r; if (clear(x, z) < 2.7) continue; const h = this.height(x, z); if (h < -.6) continue; sh.push(T(x, h - .2, z, rnd() * 6, .5 + rnd() * .9, .5 + rnd() * 1.3, (rnd() - .5) * .6, (rnd() - .5) * .6)); }
    this.inst(shardGeo(), sh); this.inst(brazierGeo(), this.braziers.map(b => T(b[0], b[1], b[2]))); this.inst(padGeo(), PADS.map(s => T(s.x, s.y, s.z, .3, 1.18, 1))); this.inst(trapSlotGeo(), SLOTS.filter(s => s.kind === 'trap').map(s => T(s.x, s.y + .02, s.z, Math.atan2(s.dx, s.dz))));
    const bo = new THREE.Mesh(bonesGeo(), this.uber); bo.position.set(-28, -.5, 25); bo.rotation.set(.05, 2.2, .16); bo.scale.setScalar(1.15); bo.castShadow = bo.receiveShadow = true; this.group.add(bo);
    /* kapılar */
    const gg = gateGeo(); this.gates = PATHS.map((p, i) => {
      const q = p.at(4.5), a = Math.atan2(q.dx, q.dz), y = pathY(q.x, q.z), m = new THREE.Mesh(gg, this.uber); m.position.set(q.x, y - .5, q.z); m.rotation.y = a; m.scale.setScalar(.92); m.castShadow = m.receiveShadow = true; this.group.add(m);
      const u = { uT: U.time, uN: U.noise, uO: { value: 0 }, uS: { value: i * .3 } }, d = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uT, uO, uS; uniform sampler2D uN; varying vec2 v; void main(){ float r = length(v); float a = atan(v.y, v.x) / 6.2831; vec4 n = texture2D(uN, vec2(a * 2.0 + r * 0.5 + uS, r * 0.45 + uT * 0.12)), m = texture2D(uN, vec2(a * 3.0 - r * 0.8, r * 0.8 + uT * 0.2)); float f = n.r * 0.65 + m.g * 0.5; vec3 on = mix(vec3(0.16, 0.05, 0.38), vec3(1.15, 0.62, 2.0), smoothstep(0.4, 0.85, f + (0.5 - r) * 0.35)); vec3 off = vec3(0.014, 0.014, 0.024) + vec3(0.07, 0.03, 0.14) * smoothstep(0.62, 0.8, f); gl_FragColor = vec4(mix(off, on, uO), 0.96);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); d.position.set(0, 2.3, -.1); m.add(d); m.userData.u = u; return m;
    });
    /* kule */
    this.tower = new THREE.Group(); const t = new THREE.Mesh(towerGeo(1), this.uber); this.crystal = new THREE.Mesh(crystalGeo(), this.uber); this.crystal.position.y = 13.2; this.halo = new THREE.Mesh(haloGeo(), this.uber); this.halo.position.y = 13.2; this.halo2 = new THREE.Mesh(this.halo.geometry, this.uber); this.halo2.position.y = 13.2; this.halo2.scale.setScalar(.8);
    for (const o of [t, this.crystal, this.halo, this.halo2]) { o.castShadow = o !== this.crystal; o.receiveShadow = true; this.tower.add(o); } this.tower.position.y = 2.2; this.tower.scale.setScalar(.86); this.group.add(this.tower);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 40, 24, 0, TAU, 0, Math.PI * .6), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.time, uN: U.noise, uA: { value: 0 } }, vertexShader: 'varying vec3 n, p, o; void main(){ o = position; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); p = m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uT, uA; uniform sampler2D uN; varying vec3 n, p, o; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(-p))), 2.2); vec4 k = texture2D(uN, vec2(atan(o.x, o.z) * 0.6366, o.y * 0.16)); float e = smoothstep(0.14, 0.0, k.b) * (0.4 + 0.6 * sin(uT * 4.0 + k.a * 20.0)); gl_FragColor = vec4(vec3(0.25, 0.95, 1.9) * (f * 1.1 + e * 0.5 + 0.05) * uA, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.dome.position.y = 2; this.dome.scale.set(1, 2.1, 1); this.dome.renderOrder = 9; this.dome.visible = false; this.group.add(this.dome);
  }
  /* hazırlık sırasında düşmanın geleceği yolu gösteren akan oklar */
  flow() {
    this.flows = PATHS.map(p => {
      const v = [], uv = [], ix = [], q = {}; let k = 0; for (let d = 5; d < p.len - 1; d += .6) { p.at(d, q); for (const s of [-1, 1]) { const x = q.x - q.dz * s * .8, z = q.z + q.dx * s * .8; v.push(x, pathY(q.x, q.z) + .13, z); uv.push(s, d); } if (k) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); k += 2; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const u = { uT: U.time, uA: { value: 0 }, uL: { value: p.len } };
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT, uA, uL; varying vec2 v; void main(){ float c = fract((v.y + abs(v.x) * 0.75) / 2.6 - uT * 0.9); float a = smoothstep(0.62, 0.7, c) * smoothstep(0.98, 0.9, c) * smoothstep(1.0, 0.85, abs(v.x)); a *= smoothstep(4.0, 12.0, v.y) * smoothstep(uL, uL - 6.0, v.y) * (0.35 + 0.65 * smoothstep(0.55, 1.0, sin(v.y * 0.16 - uT * 1.6) * 0.5 + 0.5)); gl_FragColor = vec4(vec3(1.25, 0.85, 0.50) * a * uA, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      m.renderOrder = 5; m.frustumCulled = false; this.group.add(m); m.userData.u = u; return m;
    });
  }
  update(dt, sim) {
    const t = U.time.value; this.crystal.rotation.y = t * .7; this.crystal.position.y = 13.2 + Math.sin(t * 1.4) * .18; const cs = 1 + sim.up.kristal * .05; this.crystal.scale.setScalar(cs); this.halo.rotation.set(1.35 + Math.sin(t * .6) * .2, t * .5, 0); this.halo2.rotation.set(1.8, -t * .8, .4); this.core.intensity = 60 + Math.sin(t * 3) * 8;
    const build = sim.phase === 'build'; PATHS.forEach((p, i) => { const op = p.open <= sim.level ? 1 : 0, g = this.gates[i].userData.u.uO; g.value += (op - g.value) * Math.min(1, dt * 1.5); const f = this.flows[i].userData.u.uA, w = op && build && !this.menu ? 1 : 0; f.value += (w - f.value) * Math.min(1, dt * 4); this.flows[i].visible = f.value > .01; });
    const s = this.dome.material.uniforms.uA; s.value += ((sim.shield > 0 ? 1 : 0) - s.value) * Math.min(1, dt * 6); this.dome.visible = s.value > .01;
    for (let i = 0; i < this.boom.length; i++) { this.boom[i] *= Math.exp(-dt * .7); if (Math.random() < dt * .02) this.boom[i] = 1; }
    U.bolt.value *= Math.exp(-dt * 7); if (Math.random() < dt * .025) { U.bolt.value = 1; this.onBolt && this.onBolt(); }
    U.heat.value += ((sim.winter > 0 ? .35 : 1) - U.heat.value) * Math.min(1, dt * 3); this.blast.intensity *= Math.exp(-dt * 7);
  }
}
