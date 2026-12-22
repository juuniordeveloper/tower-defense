import { clamp } from '../core/math.js';
import { rnd1 } from './kit.js';

/* --- Kamera: sürükle kaydır, tekerlek/iki parmak yakınlaş ve döndür --- */
export class Rig {
  constructor(cam) { this.c = cam; this.t = { x: 0, z: 0, d: 50, yaw: 0, p: .66 }; this.s = { ...this.t }; this.menu = true; }
  fit(aspect) { this.aspect = aspect; this.port = aspect < 1; this.c.fov = this.port ? 56 : 46; this.home = this.port ? { d: clamp(42 / Math.pow(aspect / .5, .5), 34, 48), p: .86 } : { d: clamp(47 / Math.min(1, aspect / 1.6), 47, 58), p: .64 }; }
  focus(x, z, zoom = 1) { Object.assign(this.t, { x, z, d: this.home.d * zoom, p: this.home.p }); }
  pan(dx, dy, h) { const k = 2 * this.s.d * Math.tan(this.c.fov * Math.PI / 360) / h, c = Math.cos(this.s.yaw), s = Math.sin(this.s.yaw), a = -dx * k, b = -dy * k / Math.sin(this.s.p); this.t.x += a * c + b * s; this.t.z += -a * s + b * c; const r = Math.hypot(this.t.x, this.t.z); if (r > 34) { this.t.x *= 34 / r; this.t.z *= 34 / r; } }
  zoom(f) { this.t.d = clamp(this.t.d * f, 15, this.port ? 86 : 72); } turn(a, b = 0) { this.t.yaw += a; this.t.p = clamp(this.t.p + b, .3, 1.35); }
  update(dt, T, shake, world) {
    if (this.menu) { const a = Math.sin(T * .05) * .5 - .05, r = this.port ? 33 : 27; this.c.position.set(Math.sin(a) * r, 8.5 + Math.sin(T * .11) * 1.2, Math.cos(a) * r); this.c.lookAt(this.port ? 0 : -5 * Math.cos(a), this.port ? 13 : 9.5, 5 * Math.sin(a)); return; }
    const k = 1 - Math.exp(-dt * 9); for (const n in this.s) this.s[n] += (this.t[n] - this.s[n]) * k; const s = this.s, h = Math.cos(s.p) * s.d, x = s.x + Math.sin(s.yaw) * h, z = s.z + Math.cos(s.yaw) * h; let y = 1.5 + Math.sin(s.p) * s.d; y = Math.max(y, world.height(x, z) + 3);
    this.c.position.set(x + rnd1() * shake, y + rnd1() * shake, z + rnd1() * shake); this.c.lookAt(s.x, 1.5, s.z);
  }
}
