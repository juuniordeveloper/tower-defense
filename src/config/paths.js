/* Harita: beş yol, silah yuvaları ve tuzak yerleri.
   Bütün yollar tek bir kıvrımın 72 derece aralıkla döndürülmüş hâlidir. */
import { TAU, clamp, lerp, smooth } from '../core/math.js';

const BASE_PTS = [[-41, -3], [-32, .5], [-26.5, 6.6], [-20, 7], [-18, 0], [-20.5, -6.6], [-13.6, -8.2], [-9.4, -3.4], [-4.4, -.8]];
const PATH_DEF = [
  { name: 'Batı Geçidi', open: 1, turn: 0 },
  { name: 'Doğu Geçidi', open: 6, turn: 2 },
  { name: 'Güney Çukuru', open: 11, turn: 4 },
  { name: 'Kuzey Yarığı', open: 16, turn: 1 },
  { name: 'Kül Kapısı', open: 21, turn: 3 },
];
const rot = ([x, z], k) => { const a = k * TAU / 5, c = Math.cos(a), s = Math.sin(a); return [x * c - z * s, x * s + z * c]; };

function makePath(pts) {
  const raw = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 30; j++) {
    const t = j / 30, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    raw.push([f(0), f(1)]);
  }
  raw.push(pts[pts.length - 1].slice());
  const step = .25, out = [raw[0]]; let carry = 0;
  for (let i = 1; i < raw.length; i++) {
    const [ax, az] = raw[i - 1], [bx, bz] = raw[i], L = Math.hypot(bx - ax, bz - az); let at = step - carry;
    while (at <= L) { out.push([lerp(ax, bx, at / L), lerp(az, bz, at / L)]); at += step; }
    carry = L - (at - step);
  }
  const len = (out.length - 1) * step;
  return {
    pts: out, len,
    at(d, o = {}) {
      const u = clamp(d, 0, len - .001) / step, i = Math.min(out.length - 2, u | 0), f = u - i, a = out[i], b = out[i + 1];
      const i2 = Math.min(out.length - 1, i + 3), i0 = Math.max(0, i - 2), dx = out[i2][0] - out[i0][0], dz = out[i2][1] - out[i0][1], n = Math.hypot(dx, dz) || 1;
      o.x = lerp(a[0], b[0], f); o.z = lerp(a[1], b[1], f); o.dx = dx / n; o.dz = dz / n; return o;
    }
  };
}
export const PATHS = PATH_DEF.map(def => {
  const pts = BASE_PTS.map(p => rot(p, def.turn)), p = makePath(pts), s = pts[0], e = pts[pts.length - 1], n = pts.length - 1;
  p.air = makePath(pts.map((q, i) => [lerp(q[0], lerp(s[0], e[0], i / n), .62), lerp(q[1], lerp(s[1], e[1], i / n), .62)]));
  p.name = def.name; p.open = def.open; return p;
});
export const openPaths = n => PATHS.map((_, i) => i).filter(i => PATHS[i].open <= n);
/** Yol zemininin yüksekliği: kuleye yaklaştıkça yükselir. */
export const pathY = (x, z) => 1.3 + .95 * (1 - smooth(5, 12, Math.hypot(x, z)));

const PAD_LOCAL = [[-22.6, 2.6], [-15.6, -3.6], [-22.6, 11.2], [-14.6, 5.4], [-25.2, -3.6], [-17, -12], [-31.5, 6.6]];
export const SLOTS = [];
PATH_DEF.forEach((def, pi) => {
  PAD_LOCAL.forEach((p, i) => { const [x, z] = rot(p, def.turn); SLOTS.push({ id: `p${pi}${i}`, kind: 'pad', path: pi, x, z }); });
  [.36, .6, .82].forEach((f, i) => { const q = PATHS[pi].at(PATHS[pi].len * f); SLOTS.push({ id: `t${pi}${i}`, kind: 'trap', path: pi, x: q.x, z: q.z, dx: q.dx, dz: q.dz }); });
});
for (let i = 0; i < 5; i++) { const [x, z] = rot([5.28, -8.67], i); SLOTS.push({ id: `c${i}`, kind: 'pad', path: -1, x, z }); }
for (const s of SLOTS) s.y = s.kind === 'trap' ? pathY(s.x, s.z) : (s.path < 0 ? 2.75 : 2.05);
export const SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s]));
export const PADS = SLOTS.filter(s => s.kind === 'pad');
