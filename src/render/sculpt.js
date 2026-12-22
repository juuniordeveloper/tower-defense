/* Heykel aracı: yumuşak birleşen kas ve gövde parçalarından (uzaklık alanı) tek parça, pürüzsüz model çıkarır.
   Üstüne boynuz, zırh, bıçak gibi sert parçalar eklenir; gölgelenme ve kenar aşınması köşelere işlenir. */
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { Kit, M, V3 } from './kit.js';

const rotInv = r => { const e = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r))).elements; return e.slice(); };
export class Sculpt extends Kit {
  static coarse = 1; /* düşük ayarda örgü seyrekleşir */
  constructor(k = .1) { super(); this.pr = []; this.sm = k; }
  _p(o, d) { const col = new THREE.Color(o.c ?? 0x888888), m = o.m || M.hide; this.pr.push({ k: o.k ?? this.sm, col: [col.r, col.g, col.b], m: m.length > 3 ? m : [...m, 0], limb: o.limb && this.lim[o.limb] ? o.limb : null, cut: !!o.cut, ck: o.ck ?? .3, ...d }); return this; }
  /** Eldeki sert eşya bükülmesin: elin olduğu noktadaki dönüşü aynen izleyen 'g'+uzuv tanımlar. */
  grip(limb, p) { const [v, w] = this.lim[limb]; return this.limb('g' + limb, v, [w[0], w[1] - .7 * Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]), w[2] + .3]); }
  /** yumurta biçimi; r sayı ya da [x,y,z] */
  ball(p, r, o = {}) { const q = typeof r === 'number' ? [r, r, r] : r; return this._p(o, { t: 0, p, r: q, R: o.r ? rotInv(o.r) : null, b: [p, Math.max(...q)] }); }
  /** boğumlu uzuv: [x,y,z,kalınlık] noktaları */
  tube(pts, o = {}) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; this._p(o, { t: 1, p: a, d, q: 1 / Math.max(1e-6, d[0] ** 2 + d[1] ** 2 + d[2] ** 2), r1: a[3], r2: b[3], e: b }); } return this; }
  box(p, h, o = {}) { return this._p(o, { t: 2, p, r: h, R: o.r ? rotInv(o.r) : null, round: o.round ?? .04 }); }
  _d(f, x, y, z) {
    let a = x - f.p[0], b = y - f.p[1], c = z - f.p[2];
    if (f.t === 1) { const d = f.d, h = clamp((a * d[0] + b * d[1] + c * d[2]) * f.q, 0, 1); a -= d[0] * h; b -= d[1] * h; c -= d[2] * h; return Math.sqrt(a * a + b * b + c * c) - (f.r1 + (f.r2 - f.r1) * h); }
    if (f.R) { const R = f.R, A = R[0] * a + R[1] * b + R[2] * c, B = R[3] * a + R[4] * b + R[5] * c; c = R[6] * a + R[7] * b + R[8] * c; a = A; b = B; }
    const r = f.r; if (f.t === 0) { const u = a / r[0], v = b / r[1], w = c / r[2], k0 = Math.sqrt(u * u + v * v + w * w), g = Math.sqrt((u / r[0]) ** 2 + (v / r[1]) ** 2 + (w / r[2]) ** 2); return g < 1e-6 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / g; }
    const q = f.round, u = Math.abs(a) - r[0] + q, v = Math.abs(b) - r[1] + q, w = Math.abs(c) - r[2] + q; return Math.sqrt(Math.max(u, 0) ** 2 + Math.max(v, 0) ** 2 + Math.max(w, 0) ** 2) + Math.min(Math.max(u, v, w), 0) - q;
  }
  dist(x, y, z) {
    let d = 9; for (const f of this.pr) { const e = this._d(f, x, y, z), k = f.k; if (f.cut) { const h = clamp(.5 - .5 * (d + e) / k, 0, 1); d = d + (-e - d) * h + k * h * (1 - h); } else if (e - d < k) { const h = clamp(.5 + .5 * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h); } } return d;
  }
  /* renk, malzeme ve uzuv ağırlığı */
  _look(x, y, z) {
    let d = 9, c = [0, 0, 0], m = [0, 0, 1, 0]; const L = {}; let D0 = 9;
    for (const f of this.pr) {
      const e = this._d(f, x, y, z), k = f.k, ck = Math.max(.012, k * f.ck); let h;
      if (f.cut) { h = clamp(.5 - .5 * (d + e) / ck, 0, 1); const q = clamp(.5 - .5 * (d + e) / k, 0, 1); d = d + (-e - d) * q + k * q * (1 - q); }
      else { h = clamp(.5 + .5 * (d - e) / ck, 0, 1); const q = clamp(.5 + .5 * (d - e) / k, 0, 1); d = d + (e - d) * q - k * q * (1 - q); if (f.limb) L[f.limb] = Math.min(L[f.limb] ?? 9, e); else D0 = Math.min(D0, e); }
      for (let i = 0; i < 3; i++) c[i] += (f.col[i] - c[i]) * h; for (let i = 0; i < 4; i++) m[i] += (f.m[i] - m[i]) * h;
    }
    let limb = null, best = 9, second = D0; for (const n in L) if (L[n] < best) { second = Math.min(second, best); best = L[n]; limb = n; } else second = Math.min(second, L[n]);
    return { c, m, limb, w: limb ? clamp(.5 + .5 * (Math.min(D0, second) - best) / (this.soft || .09), 0, 1) : 0 };
  }
  _grad(x, y, z, e = .012) { const a = this.dist(x + e, y - e, z - e), b = this.dist(x - e, y - e, z + e), c = this.dist(x - e, y + e, z - e), d = this.dist(x + e, y + e, z + e); const n = [a - b - c + d, -a - b + c + d, -a + b - c + d], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
  _ao(x, y, z, n, R = .3) { let o = 0, w = 1, s = 0; for (let i = 1; i < 5; i++) { const h = R * i / 4; o += w * Math.max(0, h - this.dist(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h; s += w; w *= .72; } return clamp(1 - 1.15 * o / s, .16, 1); }
  /* uzaklık alanını üçgenlere çevirir (surface nets) */
  _mesh(cell) {
    const lo = [9, 9, 9], hi = [-9, -9, -9], ex = (p, r) => { for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); } };
    for (const f of this.pr) if (!f.cut) { if (f.t === 1) { ex(f.p, f.r1); ex(f.e, f.r2); } else ex(f.p, f.t ? Math.hypot(...f.r) : f.R ? Math.max(...f.r) : 0); if (f.t === 0 && !f.R) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], f.p[i] - f.r[i]); hi[i] = Math.max(hi[i], f.p[i] + f.r[i]); } }
    const B = 4, N = [0, 1, 2].map(i => { lo[i] -= cell * 1.6; return (Math.ceil((hi[i] - lo[i] + cell * 1.6) / cell / B) + 0) * B + 1; }), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), P = (i, a) => lo[a] + i * cell, rad = B * cell * .87;
    const near = new Uint8Array(F.length); /* yalnızca yüzeye yakın bloklar tam hesaplanır */
    for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
      const d = this.dist(P(i + B / 2, 0), P(j + B / 2, 1), P(k + B / 2, 2)), far = Math.abs(d) > rad * 1.5 + .02;
      for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = id(i + a, j + b, k + c); if (near[q]) continue; if (far) F[q] = d; else { near[q] = 1; F[q] = this.dist(P(i + a, 0), P(j + b, 1), P(k + c, 2)); } }
    }
    const vi = new Int32Array(F.length).fill(-1), vs = [], quads = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], st = [1, nx, nx * ny];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = id(i, j, k); let mask = 0; const g = []; for (let c = 0; c < 8; c++) { const v = F[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny]; g.push(v); if (v < 0) mask |= 1 << c; } if (!mask || mask === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if ((g[a] < 0) !== (g[b] < 0)) { const t = g[a] / (g[a] - g[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      vi[o] = vs.length; vs.push([P(i + x / n, 0), P(j + y / n, 1), P(k + z / n, 2)]);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = id(i, j, k), s = F[o] < 0; for (let a = 0; a < 3; a++) { const q = o + st[a]; if ((F[q] < 0) === s) continue; const u = st[(a + 1) % 3], v = st[(a + 2) % 3], w = [vi[o - u - v], vi[o - v], vi[o], vi[o - u]]; if (w.some(e => e < 0)) continue; quads.push(s ? w : w.reverse()); }
    }
    return [vs, quads];
  }
  /** cell: örgü sıklığı (küçük = ayrıntılı). grime: alta doğru koyulaşma */
  bake(scale = 1, { cell = .075, grime = .25 } = {}) {
    /* örgüden ince parçalar kaybolmasın */
    cell *= Sculpt.coarse; const min = cell * .82; for (const f of this.pr) if (!f.cut) { if (f.t === 1) { f.r1 = Math.max(f.r1, min); f.r2 = Math.max(f.r2, min); } else f.r = f.r.map(q => Math.max(q, min)); }
    if (this.pr.length) {
      const [vs, quads] = this._mesh(cell), at = vs.map(p => {
        for (let q = 0; q < 2; q++) { const n = this._grad(...p), d = clamp(this.dist(...p), -cell, cell); p[0] -= n[0] * d; p[1] -= n[1] * d; p[2] -= n[2] * d; }
        const n = this._grad(...p, .02), l = this._look(...p), ao = this._ao(...p, n), th = clamp((this.dist(p[0] - n[0] * .09, p[1] - n[1] * .09, p[2] - n[2] * .09) + .09) / .09, 0, 1), g = ao * (1 + .55 * th) * (1 - grime * clamp(1 - p[1] / .8, 0, 1)); return { p, n, ...l, g };
      });
      for (const q of quads) {
        const [a, b, c, d] = q.map(i => at[i]), l1 = (a.p[0] - c.p[0]) ** 2 + (a.p[1] - c.p[1]) ** 2 + (a.p[2] - c.p[2]) ** 2, l2 = (b.p[0] - d.p[0]) ** 2 + (b.p[1] - d.p[1]) ** 2 + (b.p[2] - d.p[2]) ** 2;
        for (const v of l1 < l2 ? [a, b, c, a, c, d] : [a, b, d, b, c, d]) { const L = v.limb && v.w > .02 ? this.lim[v.limb] : null; this.v.push(...v.p); this.n.push(...v.n); this.c.push(v.c[0] * v.g, v.c[1] * v.g, v.c[2] * v.g); this.m.push(...v.m); if (L) { this.pv.push(...L[0]); this.sw.push(L[1][0] * v.w, L[1][1], L[1][2]); } else { this.pv.push(0, 0, 0); this.sw.push(0, 0, 0); } }
      }
      /* sert parçalar da gövdenin gölgesinde kalır; sculpt köşeleri en sonda olduğundan ilk kısım işlenir */
      const hard = this.v.length / 3 - quads.length * 6; for (let i = 0; i < hard; i++) { const j = i * 3; if (this.m[i * 4] > .8) continue; const n = [this.n[j], this.n[j + 1], this.n[j + 2]], g = this._ao(this.v[j] + n[0] * .02, this.v[j + 1] + n[1] * .02, this.v[j + 2] + n[2] * .02, n, .26) * (1 - grime * clamp(1 - this.v[j + 1] / .8, 0, 1)); for (let q = 0; q < 3; q++) this.c[j + q] *= g; }
    }
    return super.bake(scale);
  }
}

/* ---------- sert parça biçimleri ---------- */
/** noktalardan geçen, kalınlığı değişen kıvrık boru: boynuz, kuyruk, kablo, dal. pts: [x,y,z,r] */
export function horn(pts, sides = 7, seg = pts.length * 3, ridge = 0) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), false, 'centripetal'), n = pts.length - 1, pos = [], nor = [], idx = [], fr = cv.computeFrenetFrames(seg, false), t = V3();
  for (let i = 0; i <= seg; i++) { const u = i / seg, q = Math.min(n - 1e-4, cv.getUtoTmapping(u) * n), a = q | 0, r = (pts[a][3] + (pts[a + 1][3] - pts[a][3]) * (q - a)) * (1 + ridge * (i % 2 ? -1 : 1)); cv.getPointAt(u, t); for (let j = 0; j <= sides; j++) { const w = j / sides * Math.PI * 2, s = Math.sin(w), c = -Math.cos(w), N = fr.normals[i], B = fr.binormals[i], x = c * N.x + s * B.x, y = c * N.y + s * B.y, z = c * N.z + s * B.z; pos.push(t.x + x * r, t.y + y * r, t.z + z * r); nor.push(x, y, z); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** z boyunca uzanan, ortası sırtlı kesici ağız. out: [z, yarı genişlik] */
export function blade(out, th = .03) {
  const p = []; for (let i = 0; i < out.length - 1; i++) { const [z0, w0, x0 = 0] = out[i], [z1, w1, x1 = 0] = out[i + 1]; for (const s of [1, -1]) for (const u of [1, -1]) { const A = [x0, u * th * Math.min(1, w0 * 12), z0], B = [x0 + s * w0, 0, z0], C = [x1 + s * w1, 0, z1], D = [x1, u * th * Math.min(1, w1 * 12), z1]; for (const f of s * u > 0 ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) p.push(...f); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** kubbe: omuzluk, miğfer, kabuk */
export const dome = (r, open = .5, a = 12, b = 5, arc = Math.PI * 2, from = 0) => new THREE.SphereGeometry(r, a, b, from, arc, 0, Math.PI * open);
/** kıvrımlı kumaş: r(t) yarıçap, y0'dan y1'e; from/arc ile yarım açık pelerin */
export function drape(rad, y0, y1, folds = 9, depth = .06, a = 26, b = 7, arc = Math.PI * 2, from = 0, ragged = .08) {
  const pos = [], idx = []; for (let i = 0; i <= b; i++) { const t = i / b, r = rad(t); for (let j = 0; j <= a; j++) { const w = from + arc * j / a, f = 1 + Math.cos(w * folds + Math.sin(w * 2) * .8) * depth * t, y = y0 + (y1 - y0) * t + (i === b ? (Math.sin(w * folds * 1.7) * .5 + .5) * ragged : 0); pos.push(Math.sin(w) * r * f, y, Math.cos(w) * r * f); } }
  for (let i = 0; i < b; i++) for (let j = 0; j < a; j++) { const q = i * (a + 1) + j, s = q + a + 1; idx.push(q, s, q + 1, s, s + 1, q + 1); }
  if (arc < 6.2) { const n = idx.length; for (let i = 0; i < n; i += 3) idx.push(idx[i], idx[i + 2], idx[i + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** zarımsı kanat: kemik uçları arasında içe kavisli yelken. pts: [x, z] dış hat; y'si hafif bombeli */
export function sail(root, tips, sag = .3, n = 5, bow = .12) {
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c, ...a, ...c, ...b), Y = (x, z) => Math.sin(Math.min(1, Math.hypot(x, z) / 2) * Math.PI) * bow;
  for (let i = 0; i < tips.length - 1; i++) { const a = tips[i], b = tips[i + 1], pt = (u, v) => { const ex = a[0] + (b[0] - a[0]) * u, ez = a[1] + (b[1] - a[1]) * u, pull = 1 - sag * Math.sin(u * Math.PI), x = root[0] + (ex - root[0]) * v * (1 - (1 - pull) * v), z = root[1] + (ez - root[1]) * v * (1 - (1 - pull) * v); return [x, Y(x, z) - Math.sin(u * Math.PI) * .05 * v, z]; }; for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n; tri(pt(u0, 0), pt(u1, .5), pt(u0, .5)); tri(pt(u0, .5), pt(u1, .5), pt(u1, 1)); tri(pt(u0, .5), pt(u1, 1), pt(u0, 1)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
