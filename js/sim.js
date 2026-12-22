'use strict';
/* ---------- Oyun kuralları. Çizimden bağımsızdır; olanı `emit` ile duyurur ---------- */
class Sim {
  constructor(save, emit) {
    this.emit = emit || (() => {});
    this.gold = START_GOLD; this.level = 1; this.turrets = new Map(); this.up = { sur: 0, kristal: 0, tapinak: 0 };
    this.stats = { kills: 0, earned: 0 }; this.stars = {}; this.uid = 1;
    this.phase = 'build'; this.enemies = []; this.shots = []; this.fires = []; this.resetBattle();
    if (save) this.load(save);
  }
  resetBattle() {
    this.time = 0; this.earned = 0; this.kills = 0; this.cursor = 0; this.enemies.length = 0; this.shots.length = 0; this.fires.length = 0;
    this.plan = levelPlan(this.level); this.maxHp = towerMaxHp(this.up.sur); this.hp = this.maxHp; this.shield = 0; this.winter = 0;
    this.cd = { meteor: 0, ayaz: 0, kalkan: 0 }; this.meteors = []; this.coreT = 0; this.waveI = 0; this.hurt = false;
    for (const t of this.turrets.values()) { t.cd = 0; t.mute = 0; t.beam = null; t.heat = 0; }
  }
  save() {
    return { v: 1, gold: this.gold, level: this.level, up: { ...this.up }, stats: { ...this.stats }, stars: { ...this.stars }, turrets: [...this.turrets.values()].map(t => [t.slot, t.type, t.lvl, t.mode, t.spent]) };
  }
  load(s) {
    this.gold = Math.max(0, +s.gold || 0); this.level = Math.max(1, s.level | 0); Object.assign(this.up, s.up); Object.assign(this.stats, s.stats); this.stars = { ...s.stars };
    for (const [slot, type, lvl, mode, spent] of s.turrets || []) if (SLOT[slot] && WEAPONS[type]) this.addTurret(slot, type, lvl, mode, spent);
    this.resetBattle();
  }
  addTurret(slot, type, lvl = 1, mode = 'ilk', spent = 0) {
    const s = SLOT[slot], t = { id: this.uid++, slot, type, lvl, mode, spent, x: s.x, y: s.y, z: s.z, cd: 0, mute: 0, beam: null, heat: 0, now: 0, aim: Math.atan2(s.x, s.z), st: wStats(type, lvl) };
    this.turrets.set(slot, t); return t;
  }
  slotOpen(slot) { const s = SLOT[slot]; return s.path < 0 || PATHS[s.path].open <= this.level; }
  build(slot, type) {
    const w = WEAPONS[type]; if (this.turrets.has(slot) || this.gold < w.cost || SLOT[slot].kind !== w.kind || !this.slotOpen(slot)) return null;
    this.gold -= w.cost; const t = this.addTurret(slot, type, 1, type === 'mercek' ? 'guclu' : 'ilk', w.cost); t.now = w.cost; this.emit('build', t); return t;
  }
  upgrade(slot) {
    const t = this.turrets.get(slot), c = t && upCost(t.type, t.lvl); if (!c || this.gold < c) return false;
    this.gold -= c; t.spent += c; t.now += c; t.lvl++; t.st = wStats(t.type, t.lvl); this.emit('upgrade', t); return true;
  }
  /* bu hazırlıkta harcanan tam geri döner, eskisi %70 */
  sellValue(t) { return Math.round((t.spent - t.now) * .7 + t.now); }
  sell(slot) { const t = this.turrets.get(slot); if (!t) return; this.gold += this.sellValue(t); this.turrets.delete(slot); this.emit('sell', t); }
  upgradeTower(k) {
    const c = towerUpCost(k, this.up[k]); if (!c || this.gold < c) return false; this.gold -= c; this.up[k]++;
    if (k === 'sur') { const m = towerMaxHp(this.up.sur); this.hp += m - this.maxHp; this.maxHp = m; } this.emit('towerUp', k); return true;
  }

  start() { if (this.phase !== 'build') return; this.resetBattle(); this.phase = 'fight'; for (const t of this.turrets.values()) t.now = 0; this.emit('start'); }
  finish(won) {
    this.phase = won ? 'won' : 'lost'; const n = this.level, bonus = won ? levelBonus(n) : 0, perfect = won && !this.hurt ? Math.round(levelBonus(n) * .5) : 0;
    const f = this.hp / this.maxHp, stars = won ? (f > .8 ? 3 : f > .4 ? 2 : 1) : 0;
    if (won) this.stars[n] = Math.max(this.stars[n] || 0, stars);
    this.gold += this.earned + bonus + perfect; this.stats.kills += this.kills; this.stats.earned += this.earned + bonus + perfect;
    const res = { won, level: n, kills: this.kills, earned: this.earned, bonus, perfect, stars, time: this.time };
    if (won) { for (const e of this.enemies) this.emit('die', e, true); this.enemies.length = 0; this.level++; }
    this.emit('finish', res); return res;
  }
  next() { this.phase = 'build'; this.resetBattle(); this.emit('build-phase'); }

  spawn(type, path, d = 0, off) {
    const b = ENEMIES[type], hp = b.hp * hpMul(this.level) * (b.boss && this.level === 10 ? .8 : 1); // dördüncü yol da aynı bölümde açıldığı için
    const e = { id: this.uid++, type, b, path, d, off: off ?? (Math.random() * 2 - 1) * (b.boss ? .2 : 1.05), hp, max: hp, slow: 0, slowT: 0, stun: 0, frozen: 0, atk: Math.random() * .6, heal: 1.5, roar: 6, ph: Math.random() * TAU, flash: 0, x: 0, y: 0, z: 0, dx: 0, dz: 1, stop: Math.random() * (b.boss ? .2 : 1.8), at: false, dead: false, age: 0, mv: 1 };
    this.place(e); this.enemies.push(e); this.emit('spawn', e); return e;
  }
  place(e) {
    const p = e.b.fly ? PATHS[e.path].air : PATHS[e.path], q = p.at(e.d, this._q || (this._q = {})), left = p.len - e.d, o = e.off * (1 + 1.5 * (1 - smooth(1, 7, left)));
    e.x = q.x - q.dz * o; e.z = q.z + q.dx * o; e.dx = q.dx; e.dz = q.dz; e.y = (e.b.fly ? 1.8 + e.b.fly + Math.sin(e.age * 2 + e.ph) * .3 : pathY(q.x, q.z)); e.left = left;
  }
  hit(e, dmg, phys) {
    if (e.dead) return; if (phys && e.b.phys) dmg *= 1 - e.b.phys; e.hp -= dmg; e.flash = 1;
    if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    e.dead = true; const g = Math.max(1, Math.round(e.b.gold * goldMul(this.level))); this.earned += g; this.kills++; e.gain = g; this.emit('die', e);
    if (e.b.split) for (const s of [-1, 1]) this.spawn(e.b.split, e.path, Math.max(0, e.d + s * .5), clamp(e.off + s * .5, -1.1, 1.1));
  }
  slowE(e, s, t) { if (e.b.boss) s *= .5; if (s >= e.slow || e.slowT <= 0) e.slow = s; e.slowT = Math.max(e.slowT, t); }
  stunE(e, t) { if (e.b.boss) t *= .25; e.stun = Math.max(e.stun, t); }
  area(x, z, r, dmg, phys, air, fn) { for (const e of this.enemies.slice()) if (!e.dead && (air || !e.b.fly) && (e.x - x) ** 2 + (e.z - z) ** 2 < (r + (e.b.boss ? .8 : .25)) ** 2) { this.hit(e, dmg, phys); fn && fn(e); } }
  target(t, r) {
    let best = null, bs = -1e9; const air = WEAPONS[t.type].air;
    for (const e of this.enemies) {
      if (e.dead || (e.b.fly && !air)) continue; const d2 = (e.x - t.x) ** 2 + (e.z - t.z) ** 2; if (d2 > r * r) continue;
      const s = t.mode === 'guclu' ? e.hp : t.mode === 'yakin' ? -d2 : -e.left / e.b.spd; if (s > bs) { bs = s; best = e; }
    }
    return best;
  }

  skill(k, x, z) {
    if (this.phase !== 'fight' || this.cd[k] > 0) return false; const l = this.up.tapinak; this.cd[k] = skillCd(k, l);
    if (k === 'meteor') { this.meteors.push({ x, z, t: .85 }); this.emit('meteor', { x, z, dur: .85 }); }
    if (k === 'ayaz') { this.winter = 5 + l * .3; this.emit('winter'); }
    if (k === 'kalkan') { this.shield = 5 + l * .3; this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .22); this.emit('shield'); }
    return true;
  }

  step(dt) {
    if (this.phase !== 'fight') return;
    this.time += dt; const S = this.plan.spawns;
    while (this.waveI < this.plan.waves.length && this.plan.waves[this.waveI].t <= this.time) this.emit('wave', this.plan.waves[this.waveI++]);
    while (this.cursor < S.length && S[this.cursor].t <= this.time) { const s = S[this.cursor++]; this.spawn(s.type, s.path); }
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.shield = Math.max(0, this.shield - dt); this.winter = Math.max(0, this.winter - dt);

    for (let i = this.meteors.length; i--;) { const m = this.meteors[i]; if ((m.t -= dt) <= 0) { this.meteors.splice(i, 1); this.emit('meteorHit', m); this.area(m.x, m.z, SKILLS.meteor.r, meteorDmg(this.up.tapinak, this.level), false, true, e => this.stunE(e, .8)); } }
    for (let i = this.fires.length; i--;) { const f = this.fires[i]; f.t -= dt; f.k -= dt; if (f.k <= 0) { f.k = .5; this.area(f.x, f.z, f.r, f.dmg, false, false); } if (f.t <= 0) this.fires.splice(i, 1); }

    this.moveEnemies(dt);
    if (this.hp <= 0) { this.hp = 0; this.finish(false); return; }
    for (const t of this.turrets.values()) this.runTurret(t, dt);
    this.runCore(dt); this.moveShots(dt);
    for (let i = this.enemies.length; i--;) if (this.enemies[i].dead) this.enemies.splice(i, 1);
    if (this.time >= ROUND_TIME) this.finish(true);
  }
  moveEnemies(dt) {
    const dm = Math.pow(1.09, this.level - 1);
    for (const e of this.enemies.slice()) {
      if (e.dead) continue; e.age += dt; e.flash = Math.max(0, e.flash - dt * 6); e.slowT -= dt; e.stun -= dt; e.frozen -= dt;
      let m = e.slowT > 0 ? 1 - Math.min(.8, e.slow) : 1; if (this.winter > 0) m = Math.min(m, e.b.boss ? .6 : .3); if (e.stun > 0 || e.frozen > 0) m = 0; e.mv = m;
      e.ph += dt * m * (e.b.fly ? 9 : 4 + e.b.spd * 2.4);
      const p = e.b.fly ? PATHS[e.path].air : PATHS[e.path];
      if (e.d < p.len - e.stop) { e.d += e.b.spd * m * dt; e.at = false; }
      else { e.at = true; e.atk -= dt * m; if (e.atk <= 0) { e.atk = 1; const d = e.b.dmg * dm; if (this.shield > 0) this.emit('blocked', e); else { this.hp -= d; this.hurt = true; this.emit('towerHit', e, d); } } }
      if (e.type === 'saman' && (e.heal -= dt) <= 0) { e.heal = 2.6; this.emit('heal', e); for (const o of this.enemies) if (!o.dead && (o.x - e.x) ** 2 + (o.z - e.z) ** 2 < 20) o.hp = Math.min(o.max, o.hp + o.max * (o.b.boss ? .02 : .09)); }
      if (e.b.boss && (e.roar -= dt) <= 0) { e.roar = 11; this.emit('roar', e); for (const t of this.turrets.values()) if ((t.x - e.x) ** 2 + (t.z - e.z) ** 2 < 64) { t.mute = 2.6; t.beam = null; } }
      this.place(e);
    }
  }
  runTurret(t, dt) {
    const w = WEAPONS[t.type], s = t.st, five = t.lvl >= 5; t.cd -= dt;
    if (t.mute > 0) { t.mute -= dt; t.beam = null; return; }
    if (w.beam) {
      const inR = t.beam && !t.beam.dead && (t.beam.x - t.x) ** 2 + (t.beam.z - t.z) ** 2 < s.range ** 2;
      if (!inR) { t.beam = this.target(t, s.range); t.heat = 0; }
      if (t.beam) { t.heat = Math.min(1, t.heat + dt / (five ? 1.6 : 3.2)); t.aim = Math.atan2(t.beam.x - t.x, t.beam.z - t.z); const fl = t.beam.flash; this.hit(t.beam, s.dmg * s.rate * (1 + 3 * t.heat) * dt, false); t.beam.flash = Math.max(fl, .35); }
      return;
    }
    if (t.type === 'balista' || t.type === 'havan') {
      const e = this.target(t, s.range); if (!e) return; const want = Math.atan2(e.x - t.x, e.z - t.z); let da = ((want - t.aim + Math.PI) % TAU + TAU) % TAU - Math.PI; t.aim += clamp(da, -9 * dt, 9 * dt);
      if (t.cd > 0 || Math.abs(da) > .35) return; t.cd = 1 / s.rate; const D = Math.hypot(e.x - t.x, e.z - t.z), sx = t.x + Math.sin(t.aim) * 1.5, sz = t.z + Math.cos(t.aim) * 1.5;
      if (t.type === 'balista') this.shots.push({ k: 'ok', sx, sy: t.y + 2.1, sz, e, t: 0, dur: Math.max(.05, D / 32), dmg: s.dmg, phys: true, pierce: five, px: e.x, py: e.y + e.b.h, pz: e.z });
      else { const dur = .55 + D * .055, p = PATHS[e.path], q = p.at(Math.min(p.len - e.stop, e.d + e.b.spd * e.mv * dur)); this.shots.push({ k: 'gulle', sx, sy: t.y + 2.5, sz, t: 0, dur, dmg: s.dmg, phys: true, splash: s.splash, burn: five, px: q.x - q.dz * e.off * .5, py: pathY(q.x, q.z), pz: q.z + q.dx * e.off * .5 }); }
      this.emit('shot', t); return;
    }
    if (t.cd > 0) return;
    if (t.type === 'buz') {
      if (!this.target(t, s.range)) return; t.cd = 1 / s.rate; this.emit('pulse', t);
      this.area(t.x, t.z, s.range, s.dmg, false, true, e => { this.slowE(e, s.slow, s.slowT); if (five && Math.random() < .12) e.frozen = e.b.boss ? .2 : 1; });
    } else if (t.type === 'yildirim') {
      let e = this.target(t, s.range); if (!e) return; t.cd = 1 / s.rate; const pts = [[t.x, t.y + 4, t.z]], seen = new Set(); let d = s.dmg;
      for (let i = 0; i <= s.chain && e; i++) {
        seen.add(e); pts.push([e.x, e.y + e.b.h, e.z]); const ex = e.x, ez = e.z; this.hit(e, d, false); d *= .78; e = null; let bd = 16;
        for (const o of this.enemies) if (!o.dead && !seen.has(o)) { const q = (o.x - ex) ** 2 + (o.z - ez) ** 2; if (q < bd) { bd = q; e = o; } }
      }
      this.emit('arc', t, pts);
    } else {
      let any = false; for (const e of this.enemies) if (!e.dead && !e.b.fly && (e.x - t.x) ** 2 + (e.z - t.z) ** 2 < 1.9 ** 2) { any = true; break; }
      if (!any) return; t.cd = 1 / s.rate; this.emit('trap', t);
      this.area(t.x, t.z, s.range, s.dmg, t.type === 'diken', false, e => { if (t.type === 'mayin') this.stunE(e, five ? 1.6 : .8); else if (five) this.slowE(e, .4, 1); });
    }
  }
  runCore(dt) {
    this.coreT -= dt; if (this.coreT > 0) return; let best = null, bd = 13 ** 2;
    for (const e of this.enemies) if (!e.dead) { const d = e.x * e.x + e.z * e.z; if (d < bd) { bd = d; best = e; } }
    if (!best) return; this.coreT = .9; const D = Math.sqrt(bd);
    this.shots.push({ k: 'buyu', sx: 0, sy: 13.2, sz: 0, e: best, t: 0, dur: .25 + D * .02, dmg: towerDmg(this.up.kristal), splash: 1.6, px: best.x, py: best.y, pz: best.z }); this.emit('coreShot');
  }
  moveShots(dt) {
    for (let i = this.shots.length; i--;) {
      const s = this.shots[i]; s.t += dt / s.dur; if (s.e && !s.e.dead) { s.px = s.e.x; s.py = s.e.y + s.e.b.h; s.pz = s.e.z; }
      const t = Math.min(1, s.t); s.x = lerp(s.sx, s.px, t); s.z = lerp(s.sz, s.pz, t); s.y = lerp(s.sy, s.py, t) + (s.k === 'gulle' ? Math.sin(t * Math.PI) * (2.5 + s.dur * 2.6) : 0);
      if (s.t < 1) continue; this.shots.splice(i, 1);
      if (s.splash) { this.area(s.px, s.pz, s.splash, s.dmg, s.phys, !s.phys); this.emit('boom', s); if (s.burn) { this.fires.push({ x: s.px, z: s.pz, r: s.splash * .8, dmg: s.dmg * .14, t: 3, k: .5 }); this.emit('burn', s); } }
      else {
        const e = s.e; if (e.dead) { continue; } this.emit('boltHit', s); this.hit(e, s.dmg, true);
        if (s.pierce) { let b = null, bd = 9; for (const o of this.enemies) if (!o.dead && o !== e) { const q = (o.x - e.x) ** 2 + (o.z - e.z) ** 2; if (q < bd) { bd = q; b = o; } } if (b) this.hit(b, s.dmg * .7, true); }
      }
    }
  }
}
