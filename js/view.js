'use strict';
/* ---------- Oyundaki varlıkların sahneye çizimi ve kamera ---------- */
class View {
  constructor(scene, world, fx, Q) {
    this.scene = scene; this.w = world; this.fx = fx; this.mat = uberMaterial(true); this.types = {}; this.corpses = []; this.tv = new Map(); this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = V3(); this.s = V3(); this.up = V3(0, 1, 0);
    for (const k in ENEMIES) { const g = CREATURE[k](), cap = k === 'lord' ? 8 : k === 'ejder' ? 50 : 170, f = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); f.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iFx', f); const m = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); this.types[k] = { m, f, cap, g }; }
    const shell = new Kit(); shell.add(Geo.ico(.26, 1), { c: 0x2a2226, m: [-3, .3, .5] }); const bolt = new Kit(); bolt.add(Geo.cyl(.045, .045, 1.1, 5), { c: 0xe8c79a, m: M.wood, r: [Math.PI / 2, 0, 0] }).add(Geo.cone(.11, .36, 4), { c: 0xffb45a, m: M.glow, p: [0, 0, .6], r: [Math.PI / 2, 0, 0] });
    this.shell = new THREE.InstancedMesh(shell.bake(), world.uber, 60); this.bolt = new THREE.InstancedMesh(bolt.bake(), world.uber, 120); for (const m of [this.shell, this.bolt]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
  }
  addTurret(t, pop) {
    this.removeTurret(t); const g = weaponGeo(t.type, t.lvl), o = new THREE.Group(), b = new THREE.Mesh(g.base, this.w.uber), h = new THREE.Mesh(g.head, this.w.uber); b.castShadow = h.castShadow = true; b.receiveShadow = true; h.position.y = g.y; o.add(b, h); o.position.set(t.x, t.y, t.z); const sc = WEAPONS[t.type].kind === 'trap' ? 1.05 : 1.36; if (WEAPONS[t.type].kind === 'trap') { const s = SLOT[t.slot]; o.rotation.y = Math.atan2(s.dx, s.dz); }
    this.scene.add(o); this.tv.set(t.slot, { t, o, h, y: g.y, sc, kick: 0, pop: pop ? 0 : 1 }); o.scale.setScalar(pop ? .01 : sc);
  }
  removeTurret(t) { const v = this.tv.get(t.slot); if (v) { this.scene.remove(v.o); this.tv.delete(t.slot); } }
  sync(sim) { for (const v of [...this.tv.values()]) this.removeTurret(v.t); for (const t of sim.turrets.values()) this.addTurret(t); }
  kill(e, blown) { if (this.corpses.length < 90) this.corpses.push({ type: e.type, x: e.x, y: e.y, z: e.z, r: e.r || 0, ph: e.ph, t: 0, frost: e.slowT > 0 ? .6 : 0 }); }
  update(dt, sim, T) {
    const fx = this.fx, m4 = this.m4;
    for (const k in this.types) this.types[k].n = 0;
    const put = (type, x, y, z, r, tilt, sc, a, b, c, d) => { const o = this.types[type]; if (o.n >= o.cap) return; this.q.setFromEuler(this._e || (this._e = new THREE.Euler())); this._e.set(tilt, r, 0, 'YXZ'); this.q.setFromEuler(this._e); m4.compose(this.v.set(x, y, z), this.q, this.s.setScalar(sc)); o.m.setMatrixAt(o.n, m4); o.f.array.set([a, b, c, d], o.n * 4); o.n++; };
    for (const e of sim.enemies) {
      if (e.dead) continue; let w = Math.atan2(e.dx, e.dz); if (e.at) w = Math.atan2(-e.x, -e.z); if (e.r === undefined) e.r = w; e.r += (((w - e.r + Math.PI) % TAU + TAU) % TAU - Math.PI) * Math.min(1, dt * 9);
      const l = e.at ? Math.max(0, Math.sin((1 - e.atk) * TAU)) : 0, sp = Math.min(1, e.age * 2.2), fr = sim.winter > 0 || e.frozen > 0 ? 1 : e.slowT > 0 ? .62 : 0;
      put(e.type, e.x + Math.sin(e.r) * l * .35, e.y, e.z + Math.cos(e.r) * l * .35, e.r, l * .35 + (e.b.fly ? .12 : 0), sp * (e.b.boss ? 1.15 : 1.3) * (1 + (e.id % 7) * .018), e.ph, Math.max(e.flash, 0), fr, 0);
      if (e.hp < e.max * .995) fx.bars.push(e.x, e.y + e.b.h * 2.5 + (e.b.boss ? 1.4 : .7), e.z, e.b.boss ? 1.7 : e.b.hp > 140 ? .75 : .5, Math.max(0, e.hp / e.max), e.b.boss ? 1 : 0);
      if (Math.random() < dt * (e.b.boss ? 26 : e.type === 'tazi' ? 7 : 2.2)) fx.fire.put(e.x + rnd1() * .3 * (e.b.boss ? 4 : 1), e.y + e.b.h * (.6 + Math.random()), e.z + rnd1() * .3, rnd1() * .3, .8, rnd1() * .3, .7, 2.4, .6, .1, .3, .1, .02, -1);
    }
    for (let i = this.corpses.length; i--;) { const c = this.corpses[i]; c.t += dt * 2; if (c.t >= 1) { this.corpses.splice(i, 1); continue; } put(c.type, c.x, c.y - c.t * .15, c.z, c.r, -c.t * .7, c.type === 'lord' ? 1.15 : 1.3, c.ph, .25 * (1 - c.t), c.frost, c.t * .95 + .02); }
    for (const k in this.types) { const o = this.types[k]; o.m.count = o.n; o.m.visible = o.n > 0; if (o.n) { o.m.instanceMatrix.clearUpdateRanges(); o.m.instanceMatrix.addUpdateRange(0, o.n * 16); o.m.instanceMatrix.needsUpdate = true; o.f.clearUpdateRanges(); o.f.addUpdateRange(0, o.n * 4); o.f.needsUpdate = true; } }
    for (const v of this.tv.values()) {
      const t = v.t, h = v.h; v.kick = Math.max(0, v.kick - dt * 5); if (v.pop < 1) { v.pop = Math.min(1, v.pop + dt * 3.2); const p = v.pop - 1; v.o.scale.setScalar(v.sc * Math.max(.01, 1 + 2.7 * p * p * p + 1.7 * p * p)); }
      if (t.type === 'balista' || t.type === 'havan' || t.type === 'mercek') { let d = ((t.aim - h.rotation.y + Math.PI) % TAU + TAU) % TAU - Math.PI; h.rotation.y += d * Math.min(1, dt * 14); const k = v.kick * (t.type === 'havan' ? .28 : .16); h.position.set(-Math.sin(h.rotation.y) * k, v.y - (t.type === 'havan' ? k * .4 : 0), -Math.cos(h.rotation.y) * k); }
      else if (t.type === 'buz') { h.rotation.y = T * .9 + t.id; h.position.y = v.y + Math.sin(T * 1.8 + t.id) * .1; h.scale.setScalar(1 + v.kick * .25); }
      else if (t.type === 'yildirim') { h.rotation.y = T * 2; h.scale.setScalar(1 + v.kick * .35); if (sim.phase === 'fight' && Math.random() < dt * 2) fx.arc([[t.x, t.y + 4, t.z], [t.x + rnd1() * .9, t.y + 1.8 + Math.random(), t.z + rnd1() * .7]], [.9, .6, 2], .05); }
      else if (t.type === 'diken') h.position.y = -.72 + .72 * Math.min(1, v.kick * 1.6); else { const r = t.cd <= 0 ? 1 : 0; h.position.y += ((r ? .1 : -.12) - h.position.y) * Math.min(1, dt * 6); h.rotation.y = r ? T * .8 : h.rotation.y; }
      if (t.mute > 0 && Math.random() < dt * 14) fx.smoke.put(t.x + rnd1() * .5, t.y + 1.6, t.z + rnd1() * .5, 0, 1, 0, .8, .1, .08, .1, .5, .3, .8);
      if (t.beam && !t.beam.dead) { const e = t.beam, a = [t.x, t.y + 2.9, t.z], b = [e.x, e.y + e.b.h, e.z], q = .1 + t.heat * .16, j = 1 + Math.sin(T * 60) * .12; fx.lines.push(...a, ...b, 3.4 * j, 1.5 + t.heat, .3 + t.heat * .6, q); fx.lines.push(...a, ...b, 1, .3, .05, q * 3); if (Math.random() < dt * 40 * fx.k) fx.burst(b[0], b[1], b[2], 1, [3.4, 1.7, .4], 3, .35, .12); }
    }
    let nb = 0, ns = 0; for (const s of sim.shots) {
      if (s.x === undefined) continue;
      if (s.k === 'ok') { if (nb < 120) { this.v.set(s.px - s.sx, s.py - s.sy, s.pz - s.sz).normalize(); this.q.setFromUnitVectors(this.f || (this.f = V3(0, 0, 1)), this.v); const d = this.v.clone(); m4.compose(this.v.set(s.x, s.y, s.z), this.q, this.s.setScalar(1)); this.bolt.setMatrixAt(nb++, m4); fx.lines.push(s.x, s.y, s.z, s.x - d.x * 1.9, s.y - d.y * 1.9, s.z - d.z * 1.9, 1.3, .55, .15, .07); } }
      else if (s.k === 'gulle') { if (ns < 60) { m4.makeRotationY(T * 7); m4.setPosition(s.x, s.y, s.z); this.shell.setMatrixAt(ns++, m4); } if (Math.random() < dt * 50 * fx.k) { fx.fire.put(s.x, s.y, s.z, rnd1() * .5, rnd1() * .5, rnd1() * .5, .4, 2.6, .8, .15, .5, .26, .04, 0); if (Math.random() < .4) fx.smoke.put(s.x, s.y, s.z, 0, .4, 0, .9, .08, .06, .06, .4, .2, .6); } }
      else { fx.lines.push(s.x, s.y, s.z, s.x + .01, s.y + .01, s.z, .5, 2, 3.4, .42); if (Math.random() < dt * 70 * fx.k) fx.fire.put(s.x, s.y, s.z, rnd1() * .6, rnd1() * .6, rnd1() * .6, .45, .4, 1.6, 3, .5, .2, .02, 0); }
    }
    this.bolt.count = nb; this.shell.count = ns; if (nb) this.bolt.instanceMatrix.needsUpdate = true; if (ns) this.shell.instanceMatrix.needsUpdate = true;
    for (const f of sim.fires) if (Math.random() < dt * 34 * fx.k) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * f.r; fx.fire.put(f.x + Math.cos(a) * r, pathY(f.x, f.z) + .1, f.z + Math.sin(a) * r, 0, 1.6 + Math.random() * 1.4, 0, .6, 2.6, .7, .1, .5, .34, .05, -1); }
  }
}

/* --- Kamera: sürükle kaydır, tekerlek/iki parmak yakınlaş ve döndür --- */
class Rig {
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
