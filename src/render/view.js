/* Oyundaki varlıkların sahneye çizimi: düşmanlar, silahlar, mermiler */
import * as THREE from 'three';
import { TAU, angDiff } from '../core/math.js';
import { SLOT, pathY } from '../config/paths.js';
import { WEAPONS } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';
import { CREATURE } from './models/creatures.js';
import { weaponGeo } from './models/weapons.js';
import { V3, Kit, Geo, M, both, ringOf, uberMaterial, rnd1 } from './kit.js';

const CAP = { bocek: 340, topakcik: 220, cin: 220 };
/* arkasında kor bırakanlar */
const HOT = { tazi: 6, topak: 2, golem: 1.5, semender: 3, anka: 12, bombaci: 5, lord: 22, ejder: 3 };
const SPIN = { buz: 1, fener: 1 };
const ITEMS = {
  shell: k => k.add(Geo.ico(.26, 1), { c: 0x2a2a34, m: [-2, .3, .5] }),
  bolt: k => k.add(Geo.cyl(.045, .045, 1.1, 5), { c: 0xe8c79a, m: M.wood, r: [Math.PI / 2, 0, 0] }).add(Geo.cone(.11, .36, 4), { c: 0xffd9a0, m: [1.2, 0, 1], p: [0, 0, .6], r: [Math.PI / 2, 0, 0] }),
  spear: k => k.add(Geo.cyl(.08, .08, 2.4, 6), { c: 0x9fb0c6, m: M.iron, r: [Math.PI / 2, 0, 0] }).add(Geo.cone(.2, .7, 4), { c: 0xeaf2fa, m: [.4, 1, .15], p: [0, 0, 1.4], r: [Math.PI / 2, 0, 0] }),
  rocket: k => { k.add(Geo.cyl(.1, .1, .6, 8), { c: 0xdfe6ee, m: M.iron, r: [Math.PI / 2, 0, 0] }).add(Geo.cone(.11, .28, 8), { c: 0xff5a4a, m: [.6, 0, .5], p: [0, 0, .42], r: [Math.PI / 2, 0, 0] }); both(s => k.add(Geo.cube(.3, .02, .16), { c: 0x3d5a78, p: [s * .1, 0, -.25] })); },
  blob: k => k.add(Geo.ico(.24, 1), { c: 0x9be84a, m: [1.1, 0, .2] }),
  saw: k => { k.add(Geo.cyl(.62, .62, .06, 20), { c: 0xdfe6ee, m: [.15, 1, .2] }).add(Geo.cyl(.16, .16, .12, 8), { c: 0x5b6474, m: M.iron }); ringOf(12, a => k.add(Geo.cone(.1, .26, 3), { c: 0xdfe6ee, m: [.15, 1, .2], p: [Math.sin(a) * .7, 0, Math.cos(a) * .7], r: [Math.PI / 2, 0, -a - .5], s: [1, 1, .4] })); },
};

export class View {
  constructor(scene, world, fx) {
    this.scene = scene; this.w = world; this.fx = fx; this.mat = uberMaterial(true); this.types = {}; this.items = {}; this.corpses = []; this.tv = new Map();
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = V3(); this.s = V3(); this.fwd = V3(0, 0, 1);
    for (const k in ENEMIES) {
      const g = CREATURE[k](), cap = ENEMIES[k].boss ? 8 : CAP[k] || 170, f = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); f.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iFx', f);
      this.types[k] = { ...this.pool(g, this.mat, cap), f, g };
    }
    for (const k in ITEMS) { const b = new Kit(); ITEMS[k](b); this.items[k] = this.pool(b.bake(), world.uber, 90); }
    this.bub = this.pool(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n, p; void main(){ mat4 m = modelViewMatrix * instanceMatrix; n = normalize(mat3(m) * normal); vec4 q = m * vec4(position, 1.0); p = q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 n, p; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(-p))), 2.0); gl_FragColor = vec4(vec3(0.22, 0.62, 1.15) * (f * 0.95 + 0.06), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), 160, false); this.bub.m.renderOrder = 8;
  }
  pool(geo, mat, cap, cast = true) { const m = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = cast; m.frustumCulled = false; m.count = 0; this.scene.add(m); return { m, cap, n: 0 }; }
  flush(o) { o.m.count = o.n; o.m.visible = o.n > 0; if (!o.n) return; const u = (b, s) => { b.clearUpdateRanges(); b.addUpdateRange(0, o.n * s); b.needsUpdate = true; }; u(o.m.instanceMatrix, 16); if (o.f) u(o.f, 4); }

  addTurret(t, pop) {
    this.removeTurret(t); const g = weaponGeo(t.type, t.lvl), trap = WEAPONS[t.type].kind === 'trap', o = new THREE.Group(), b = new THREE.Mesh(g.base, this.w.uber), h = new THREE.Mesh(g.head, this.w.uber); b.castShadow = h.castShadow = b.receiveShadow = true; h.position.y = g.y; o.add(b, h); o.position.set(t.x, t.y, t.z); const sc = trap ? 1.05 : 1.36; if (trap) { const s = SLOT[t.slot]; o.rotation.y = Math.atan2(s.dx, s.dz); }
    this.scene.add(o); this.tv.set(t.slot, { t, o, h, y: g.y, sc, kick: 0, pop: pop ? 0 : 1 }); o.scale.setScalar(pop ? .01 : sc);
  }
  removeTurret(t) { const v = this.tv.get(t.slot); if (v) { this.scene.remove(v.o); this.tv.delete(t.slot); } }
  sync(sim) { for (const v of [...this.tv.values()]) this.removeTurret(v.t); for (const t of sim.turrets.values()) this.addTurret(t); }
  kill(e) { if (this.corpses.length < 120 && !e.under) this.corpses.push({ type: e.type, x: e.x, y: e.y, z: e.z, r: e.r || 0, ph: e.ph, t: 0, frost: e.slowT > 0 ? .6 : 0, sc: e.b.boss ? 1.15 : 1.3 }); }

  put(type, x, y, z, r, tilt, sc, a, b, c, d) { const o = this.types[type]; if (o.n >= o.cap) return; this.e.set(tilt, r, 0, 'YXZ'); this.q.setFromEuler(this.e); this.m4.compose(this.v.set(x, y, z), this.q, this.s.setScalar(sc)); o.m.setMatrixAt(o.n, this.m4); const f = o.f.array, i = o.n * 4; f[i] = a; f[i + 1] = b; f[i + 2] = c; f[i + 3] = d; o.n++; }
  item(k, x, y, z, dir, sc = 1) { const o = this.items[k]; if (o.n >= o.cap) return; if (typeof dir === 'number') this.q.setFromEuler(this.e.set(0, dir, 0)); else this.q.setFromUnitVectors(this.fwd, dir); this.m4.compose(this.v.set(x, y, z), this.q, this.s.setScalar(sc)); o.m.setMatrixAt(o.n++, this.m4); }

  update(dt, sim, T) {
    for (const k in this.types) this.types[k].n = 0; for (const k in this.items) this.items[k].n = 0; this.bub.n = 0;
    this.enemies(dt, sim); this.turrets(dt, sim, T); this.shots(dt, sim, T);
    for (const k in this.types) this.flush(this.types[k]); for (const k in this.items) this.flush(this.items[k]); this.flush(this.bub);
  }
  enemies(dt, sim) {
    const fx = this.fx;
    for (const e of sim.enemies) {
      if (e.dead) continue; const b = e.b; let w = Math.atan2(e.dx, e.dz); if (e.at) w = Math.atan2(-e.x, -e.z); if (e.r === undefined) e.r = w; e.r += angDiff(w, e.r) * Math.min(1, dt * 9);
      if (e.under) { if (Math.random() < dt * 26) fx.puff(e.x, e.y + 1.8, e.z, 1, [.12, .1, .09], .8, .7, .5); continue; }
      const l = e.at && !b.siege ? Math.max(0, Math.sin((1 - e.atk) * TAU)) : 0, sp = Math.min(1, e.age * 2.2), fr = (sim.winter > 0 && !b.noslow) || e.frozen > 0 ? 1 : e.slowT > 0 ? .26 : 0, down = e.down > 0, size = sp * (b.boss ? 1.15 : 1.3) * (1 + (e.id % 7) * .018);
      this.put(e.type, e.x + Math.sin(e.r) * l * .35, e.y + (down ? .25 : 0), e.z + Math.cos(e.r) * l * .35, e.r, down ? -1.45 : l * .35 + (b.fly ? .12 : 0), size, e.ph, Math.max(e.flash, 0), fr, e.hidden ? -1 : 0);
      if (e.shield > 0 && this.bub.n < this.bub.cap) { const R = b.boss ? 3.2 : .75 + b.h * .55; this.m4.makeScale(R, R * 1.1, R); this.m4.setPosition(e.x, e.y + b.h * (b.boss ? 1 : 1.05), e.z); this.bub.m.setMatrixAt(this.bub.n++, this.m4); }
      const by = e.y + b.h * (b.boss ? 2.2 : 2.5) + (b.boss ? 1.4 : .7), bw = b.boss ? 1.7 : b.hp > 85 ? .75 : .5;
      if (e.shield > 0) fx.bars.push(e.x, by + .28, e.z, bw, e.shield / Math.max(1, e.shieldMax), 2); if (e.hp < e.max * .995 && !e.hidden) fx.bars.push(e.x, by, e.z, bw, Math.max(0, e.hp / e.max), b.boss ? 1 : 0);
      const near = fx.k, hot = HOT[e.type]; if (hot && Math.random() < dt * hot * near) fx.fire.put(e.x + rnd1() * .3 * (b.boss ? 4 : 1), e.y + b.h * (.6 + Math.random()), e.z + rnd1() * .3, rnd1() * .3, .8, rnd1() * .3, .7, 1.4, .5, .14, .2, .1, .02, -1);
      if (e.dotT > 0 && Math.random() < dt * 5 * near) fx.fire.put(e.x + rnd1() * .3, e.y + b.h, e.z + rnd1() * .3, 0, .6, 0, .6, .5, 1.3, .15, .1, .12, .03, -1);
      if (e.tar > 0 && Math.random() < dt * 3 * near) fx.puff(e.x, e.y + .2, e.z, 1, [.02, .02, .03], .3, .5, .3); if (e.haste > 0 && Math.random() < dt * 4 * near) fx.fire.put(e.x, e.y + .3, e.z, -e.dx * 2, .3, -e.dz * 2, .4, 1.6, 1.2, .4, .2, .1, .02, 0);
      if (e.mad && Math.random() < dt * 8 * near) fx.fire.put(e.x + rnd1() * .3, e.y + 1.6, e.z + rnd1() * .3, 0, 1.4, 0, .5, 2, .3, .3, .2, .14, .02, -1);
    }
    for (let i = this.corpses.length; i--;) { const c = this.corpses[i]; c.t += dt * 2; if (c.t >= 1) { this.corpses.splice(i, 1); continue; } this.put(c.type, c.x, c.y - c.t * .15, c.z, c.r, -c.t * .7, c.sc, c.ph, .25 * (1 - c.t), c.frost, c.t * .95 + .02); }
  }
  turrets(dt, sim, T) {
    const fx = this.fx;
    for (const v of this.tv.values()) {
      const t = v.t, h = v.h, trap = WEAPONS[t.type].kind === 'trap'; v.kick = Math.max(0, v.kick - dt * 5); if (v.pop < 1) { v.pop = Math.min(1, v.pop + dt * 3.2); const p = v.pop - 1; v.o.scale.setScalar(v.sc * Math.max(.01, 1 + 2.7 * p * p * p + 1.7 * p * p)); }
      if (SPIN[t.type]) { h.rotation.y = T * .9 + t.id; h.position.y = v.y + Math.sin(T * 1.8 + t.id) * .1; h.scale.setScalar(1 + v.kick * .25); }
      else if (t.type === 'yildirim') { h.rotation.y = T * 2; h.scale.setScalar(1 + v.kick * .35); if (sim.phase === 'fight' && Math.random() < dt * 1.5) fx.arc([[t.x, t.y + 4, t.z], [t.x + rnd1() * .9, t.y + 1.8 + Math.random(), t.z + rnd1() * .7]], [.7, .55, 1.6], .05); }
      else if (t.type === 'diken') h.position.y = -.72 + .72 * Math.min(1, v.kick * 1.6);
      else if (t.type === 'mayin') { const r = t.cd <= 0 ? 1 : 0; h.position.y += ((r ? .1 : -.12) - h.position.y) * Math.min(1, dt * 6); if (r) h.rotation.y = T * .8; }
      else if (t.type === 'katran') h.scale.y = 1 + Math.sin(T * 2 + t.id) * .25;
      else { h.rotation.y += angDiff(t.aim, h.rotation.y) * Math.min(1, dt * 14); const big = t.type === 'havan' || t.type === 'zipkin', k = v.kick * (big ? .3 : t.type === 'civi' ? .08 : .16); h.position.set(-Math.sin(h.rotation.y) * k, v.y - (t.type === 'havan' ? k * .4 : 0), -Math.cos(h.rotation.y) * k); }
      if (t.mute > 0 && Math.random() < dt * 12) fx.smoke.put(t.x + rnd1() * .5, t.y + 1.6, t.z + rnd1() * .5, 0, 1, 0, .8, .1, .1, .14, .5, .3, .8); if (t.type === 'asit' && !trap && Math.random() < dt * 2 * fx.k) fx.fire.put(t.x + rnd1() * .4, t.y + 2.6, t.z + rnd1() * .4, 0, .7, 0, .7, .4, 1, .12, .1, .1, .03, -.5);
      if (t.beam && !t.beam.dead) { const e = t.beam, a = [t.x, t.y + 2.9, t.z], b = [e.x, e.y + e.b.h, e.z], q = .07 + t.heat * .1, j = 1 + Math.sin(T * 60) * .1; fx.lines.push(...a, ...b, 1.7 * j, 1.35 + t.heat * .4, .55 + t.heat * .4, q); fx.lines.push(...a, ...b, .35, .22, .06, q * 3); if (Math.random() < dt * 30 * fx.k) fx.burst(b[0], b[1], b[2], 1, [2, 1.5, .6], 3, .35, .1); }
    }
  }
  shots(dt, sim, T) {
    const fx = this.fx, dir = this._d || (this._d = V3()), trail = (s, n, c, life, a, b) => { if (Math.random() < dt * n * fx.k) fx.fire.put(s.x, s.y, s.z, rnd1() * .5, rnd1() * .5, rnd1() * .5, life, ...c, .2, a, b, 0); };
    for (const s of sim.shots) {
      if (s.x === undefined) continue; dir.set(s.px - s.sx, s.py - s.sy, s.pz - s.sz).normalize(); const tail = (l, r, g, b, w) => fx.lines.push(s.x, s.y, s.z, s.x - dir.x * l, s.y - dir.y * l, s.z - dir.z * l, r, g, b, w);
      switch (s.k) {
        case 'ok': this.item('bolt', s.x, s.y, s.z, dir); tail(1.7, .7, .55, .3, .06); break;
        case 'civi': tail(.9, 1.1, 1.3, 1.5, .06); break;
        case 'zipkin': this.item('spear', s.x, s.y, s.z, dir); tail(4.5, .5, .75, 1.1, .12); break;
        case 'fuze': this.item('rocket', s.x, s.y, s.z, dir); trail(s, 60, [2, 1, .4], .3, .2, .04); if (Math.random() < dt * 30 * fx.k) fx.puff(s.x, s.y, s.z, 1, [.14, .15, .18], .2, .6, .35, .35); break;
        case 'gulle': case 'tas': this.item('shell', s.x, s.y, s.z, T * 7, s.k === 'tas' ? 1.7 : 1); trail(s, 40, [1.8, .7, .2], .4, .24, .04); break;
        case 'asit': this.item('blob', s.x, s.y, s.z, T * 5); trail(s, 30, [.5, 1.3, .15], .4, .16, .03); break;
        case 'su': tail(2.2, .25, .8, 1.5, .26); trail(s, 60, [.35, .9, 1.5], .35, .2, .05); break;
        case 'testere': this.item('saw', s.x, s.y, s.z, T * 22); if (Math.random() < dt * 30 * fx.k) fx.burst(s.x, s.y, s.z, 1, [1.6, 1.4, .9], 3, .3, .07); break;
        default: fx.lines.push(s.x, s.y, s.z, s.x + .01, s.y + .01, s.z, .35, 1.4, 2.4, .36); trail(s, 60, [.3, 1.1, 2], .45, .18, .02);
      }
    }
    for (const f of sim.fires) if (Math.random() < dt * 22 * fx.k) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * f.r; fx.fire.put(f.x + Math.cos(a) * r, pathY(f.x, f.z) + .1, f.z + Math.sin(a) * r, 0, 1.6 + Math.random() * 1.4, 0, .6, 1.7, .6, .15, .3, .3, .05, -1); }
  }
}
