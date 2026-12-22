/* Oyun kuralları. Çizimden, sesten ve arayüzden habersizdir; olan biteni `emit` ile duyurur.
   Bu sayede aynı kurallar tarayıcıda, telefonda ve denge testlerinde birebir çalışır. */
import { TAU, clamp, lerp, smooth, angDiff, dist2 } from './math.js';
import { PATHS, SLOT, pathY } from '../config/paths.js';
import { WEAPONS, MAX_LVL, wStats, upCost, buildCost } from '../config/weapons.js';
import { ENEMIES, PHASES } from '../config/enemies.js';
import { towerUpCost, towerMaxHp, towerDmg, SKILLS, skillCd, meteorDmg } from '../config/tower.js';
import { ROUND_TIME, START_GOLD, levelPlan, hpMul, armorMul, dmgMul, levelBonus } from '../config/levels.js';

const NO_ARMOR = { elektrik: 1, asit: 1, buyu: 1 };

export class Sim {
  constructor(save, emit) {
    this.emit = emit || (() => { }); this.rnd = Math.random;
    this.gold = START_GOLD; this.level = 1; this.turrets = new Map(); this.up = { sur: 0, kristal: 0, tapinak: 0 };
    this.stats = { kills: 0, earned: 0 }; this.stars = {}; this.seen = {}; this.uid = 1; this.phase = 'build'; this.enemies = []; this.shots = []; this.fires = [];
    if (save) this.load(save); this.resetBattle();
  }
  resetBattle() {
    this.time = 0; this.earned = 0; this.kills = 0; this.cursor = 0; this.enemies.length = this.shots.length = this.fires.length = 0;
    this.plan = levelPlan(this.level); this.maxHp = towerMaxHp(this.up.sur); this.hp = this.maxHp; this.shield = 0; this.winter = 0;
    this.cd = { meteor: 0, ayaz: 0, kalkan: 0 }; this.meteors = []; this.coreT = 0; this.waveI = 0; this.hurt = false; this.auraT = 0;
    this.mHp = hpMul(this.level); this.mArm = armorMul(this.level); this.mDmg = dmgMul(this.level); this.mGold = this.plan.goldMul; this.coin = 0;
    for (const t of this.turrets.values()) { t.cd = 0; t.mute = 0; t.beam = null; t.heat = 0; t.buff = 1; }
  }

  /* --- kayıt --- */
  save() { return { v: 2, gold: this.gold, level: this.level, up: { ...this.up }, stats: { ...this.stats }, stars: { ...this.stars }, seen: { ...this.seen }, turrets: [...this.turrets.values()].map(t => [t.slot, t.type, t.lvl, t.mode, t.spent]) }; }
  load(s) {
    this.gold = Math.max(0, +s.gold || 0); this.level = Math.max(1, s.level | 0); Object.assign(this.up, s.up); Object.assign(this.stats, s.stats); this.stars = { ...s.stars }; this.seen = { ...s.seen };
    for (const [slot, type, lvl, mode, spent] of s.turrets || []) {
      /* eski sürümün haritası farklıydı: silahların parası kasaya geri döner */
      if (s.v >= 2 && SLOT[slot] && WEAPONS[type] && this.slotOpen(slot)) this.addTurret(slot, type, lvl, mode, spent); else this.gold += +spent || 0;
    }
  }

  /* --- kurma, geliştirme, taşıma --- */
  addTurret(slot, type, lvl = 1, mode = 'ilk', spent = 0) {
    const s = SLOT[slot], t = { id: this.uid++, slot, type, lvl, mode, spent, x: s.x, y: s.y, z: s.z, cd: 0, mute: 0, beam: null, heat: 0, buff: 1, aim: Math.atan2(s.x, s.z), st: wStats(type, lvl) };
    this.turrets.set(slot, t); return t;
  }
  slotOpen(slot) { const s = SLOT[slot]; return s.path < 0 || PATHS[s.path].open <= this.level; }
  unlocked(type) { return WEAPONS[type].unlock <= this.level; }
  priceOf(type) { let n = 0; for (const t of this.turrets.values()) if (t.type === type) n++; return buildCost(type, n); }
  build(slot, type) {
    const w = WEAPONS[type], c = this.priceOf(type); if (this.turrets.has(slot) || this.gold < c || SLOT[slot].kind !== w.kind || !this.slotOpen(slot) || !this.unlocked(type)) return null;
    this.gold -= c; const t = this.addTurret(slot, type, 1, type === 'mercek' || type === 'zipkin' ? 'guclu' : 'ilk', c); this.emit('build', t); return t;
  }
  upgrade(slot) {
    const t = this.turrets.get(slot), c = t && upCost(t.type, t.lvl); if (!c || this.gold < c) return false;
    this.gold -= c; t.spent += c; t.lvl++; t.st = wStats(t.type, t.lvl); this.emit('upgrade', t); return true;
  }
  /** Hazırlıkta söken parasının tamamını geri alır, savaşın ortasında %60'ını. */
  sellValue(t) { return Math.round(t.spent * (this.phase === 'fight' ? .6 : 1)); }
  sell(slot) { const t = this.turrets.get(slot); if (!t) return; this.gold += this.sellValue(t); this.turrets.delete(slot); this.emit('sell', t); }
  sellAll() { if (this.phase === 'build') for (const k of [...this.turrets.keys()]) this.sell(k); }
  move(from, to) {
    const t = this.turrets.get(from), s = SLOT[to]; if (!t || !s || this.phase !== 'build' || this.turrets.has(to) || SLOT[from].kind !== s.kind || !this.slotOpen(to)) return false;
    this.emit('sell', t); this.turrets.delete(from); this.emit('build', this.addTurret(to, t.type, t.lvl, t.mode, t.spent)); return true;
  }
  upgradeTower(k) {
    const c = towerUpCost(k, this.up[k]); if (!c || this.gold < c) return false; this.gold -= c; this.up[k]++;
    if (k === 'sur') { const m = towerMaxHp(this.up.sur); this.hp += m - this.maxHp; this.maxHp = m; } this.emit('towerUp', k); return true;
  }

  /* --- bölüm akışı --- */
  start() { if (this.phase !== 'build') return; this.resetBattle(); this.phase = 'fight'; this.auras(); this.emit('start'); }
  finish(won) {
    this.phase = won ? 'won' : 'lost'; const n = this.level, bonus = won ? levelBonus(n) : 0, perfect = won && !this.hurt ? Math.round(levelBonus(n) * .5) : 0, f = this.hp / this.maxHp, stars = won ? (f > .8 ? 3 : f > .4 ? 2 : 1) : 0;
    if (won) this.stars[n] = Math.max(this.stars[n] || 0, stars);
    this.gold += this.earned + bonus + perfect; this.stats.kills += this.kills; this.stats.earned += this.earned + bonus + perfect;
    const res = { won, level: n, kills: this.kills, earned: this.earned, bonus, perfect, stars, time: this.time };
    if (won) { for (const e of this.enemies) this.emit('die', e, true); this.enemies.length = 0; this.level++; }
    this.emit('finish', res); return res;
  }
  next() { this.phase = 'build'; this.resetBattle(); }

  /* --- düşmanlar --- */
  spawn(type, path, d = 0, off, free) {
    const b = ENEMIES[type], hp = b.hp * this.mHp, sh = b.shield ? Math.round(b.shield * (1 + (this.level - 1) * .05)) : 0;
    const e = { id: this.uid++, type, b, path, d, off: off ?? (this.rnd() * 2 - 1) * (b.boss ? .2 : 1.15), hp, max: hp, armor: b.armor * this.mArm, melt: 0, meltT: 0, shield: sh, shieldMax: sh, reT: b.reward || 0, slow: 0, slowT: 0, stun: 0, frozen: 0, dot: 0, dotT: 0, tar: 0, haste: 0, kb: 0, atk: this.rnd() * .6, heal: 1.5, sum: 2, ward: 1.5, blink: (b.blink || 0) * (.4 + this.rnd() * .6), roar: 6, phT: b.phase || 0, phase: 0, res: b.res, under: false, burT: b.burrow ? this.rnd() * 2 + .6 : 0, down: 0, revived: false, hidden: !!b.stealth, free, ph: this.rnd() * TAU, flash: 0, x: 0, y: 0, z: 0, dx: 0, dz: 1, stop: (b.siege || 0) + this.rnd() * (b.boss ? .2 : 1.8), at: false, dead: false, age: 0, mv: 1, last: '' };
    if (b.phase) this.setPhase(e, 0); this.place(e); this.enemies.push(e); this.seen[type] = 1; this.emit('spawn', e); return e;
  }
  setPhase(e, i) { e.phase = i % PHASES.length; e.res = { ...e.b.res }; for (const k of PHASES[e.phase]) e.res[k] = 0; this.emit('phase', e, PHASES[e.phase]); }
  place(e) {
    const p = e.b.fly ? PATHS[e.path].air : PATHS[e.path], q = p.at(e.d, this._q || (this._q = {})), left = p.len - e.d, o = e.off * (1 + 1.5 * (1 - smooth(1, 7, left)));
    e.x = q.x - q.dz * o; e.z = q.z + q.dx * o; e.dx = q.dx; e.dz = q.dz; e.y = e.b.fly ? 1.8 + e.b.fly + Math.sin(e.age * 2 + e.ph) * .3 : pathY(q.x, q.z); e.left = left;
  }
  targetable(e) { return !e.dead && !e.under && !e.hidden && e.down <= 0; }
  /** Tek vuruş: kalkan → tür çarpanı → zırh. */
  hit(e, dmg, type, under) {
    if (e.dead || e.down > 0 || (e.under && !under)) return 0; const m = e.res[type] ?? 1;
    if (e.shield > 0) { e.shield--; e.flash = .6; this.emit('ward', e, e.shield === 0); return 0; }
    if (m <= 0) { this.emit('immune', e); return 0; }
    dmg *= m * (type === 'patlama' && e.tar > 0 ? 1.4 : 1); const arm = e.armor * (1 - e.melt); if (arm > 0 && !NO_ARMOR[type]) dmg = Math.max(dmg * .15, dmg - arm);
    e.hp -= dmg; e.flash = 1; e.last = type; if (e.hp <= 0) this.kill(e); return dmg;
  }
  kill(e) {
    if (e.dead) return; const b = e.b;
    if (b.revive && !e.revived && !b.revive.includes(e.last)) { e.revived = true; e.down = 1.6; e.hp = e.max * .5; e.dotT = 0; this.emit('fall', e); return; }
    e.dead = true; if (!e.free) this.coin += b.gold * this.mGold; const g = Math.floor(this.coin); this.coin -= g; this.earned += g; this.kills++; e.gain = g; this.emit('die', e);
    if (b.split) for (const s of [-1, 1]) this.spawn(b.split, e.path, Math.max(0, e.d + s * .5), clamp(e.off + s * .5, -1.1, 1.1));
    if (b.emp && e.last !== 'su') { this.emit('emp', e); for (const t of this.turrets.values()) if (dist2(t, e) < 27) { t.mute = 4; t.beam = null; } }
  }
  slowE(e, s, t) { if (e.b.noslow) return; if (e.b.boss) s *= .5; s *= clamp(e.res.buz ?? 1, 0, 1.3); if (s >= e.slow || e.slowT <= 0) e.slow = s; e.slowT = Math.max(e.slowT, t); }
  stunE(e, t) { if (e.b.boss) t *= .2; e.stun = Math.max(e.stun, t); }
  knock(e, k) { if (e.kb > 0 || e.b.fly || e.b.siege && e.at) return; e.kb = 1; e.d = Math.max(0, e.d - k * (e.b.boss ? .15 : 1.4 / (.4 + e.b.mass))); }
  /** air: true herkes, false yerdekiler, 'only' uçanlar */
  area(x, z, r, dmg, type, air, fn, under) {
    for (const e of this.enemies.slice()) {
      if (e.dead || (air === 'only' ? !e.b.fly : !air && e.b.fly) || (e.under && !under)) continue; const R = r + (e.b.boss ? .8 : .25); if ((e.x - x) ** 2 + (e.z - z) ** 2 > R * R) continue;
      if (dmg > 0) this.hit(e, dmg, type, under); if (fn && !e.dead) fn(e);
    }
  }
  target(t, r) {
    let best = null, bs = -1e9; const air = WEAPONS[t.type].air, r2 = r * r;
    for (const e of this.enemies) {
      if (!this.targetable(e) || (air === 'only' ? !e.b.fly : !air && e.b.fly)) continue; const d2 = (e.x - t.x) ** 2 + (e.z - t.z) ** 2; if (d2 > r2) continue;
      const s = t.mode === 'guclu' ? e.hp : t.mode === 'yakin' ? -d2 : -e.left / e.b.spd; if (s > bs) { bs = s; best = e; }
    }
    return best;
  }
  /** Fener ışığı, davul, güçlendirme: yarım saniyede bir hesaplanır. */
  auras() {
    const lamps = []; for (const t of this.turrets.values()) { t.buff = 1; if (t.type === 'fener' && t.mute <= 0) lamps.push(t); }
    for (const l of lamps) for (const t of this.turrets.values()) if (t !== l && dist2(t, l) < l.st.range ** 2) t.buff = Math.max(t.buff, 1 + l.st.buff);
    for (const e of this.enemies) { if (e.b.stealth) { e.hidden = this.winter <= 0 && e.left > 3; if (e.hidden) for (const l of lamps) if (dist2(e, l) < l.st.range ** 2) { e.hidden = false; break; } } }
    for (const e of this.enemies) if (e.b.haste && !e.dead) for (const o of this.enemies) if (o !== e && !o.b.haste && dist2(o, e) < 30) o.haste = .7;
  }

  skill(k, x, z) {
    if (this.phase !== 'fight' || this.cd[k] > 0) return false; const l = this.up.tapinak; this.cd[k] = skillCd(k, l);
    if (k === 'meteor') { this.meteors.push({ x, z, t: .85 }); this.emit('meteor', { x, z, dur: .85 }); }
    if (k === 'ayaz') { this.winter = 5 + l * .3; this.emit('winter'); }
    if (k === 'kalkan') { this.shield = 5 + l * .3; this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .2); this.emit('shield'); }
    return true;
  }

  step(dt) {
    if (this.phase !== 'fight') return;
    this.time += dt; const S = this.plan.spawns;
    while (this.waveI < this.plan.waves.length && this.plan.waves[this.waveI].t <= this.time) this.emit('wave', this.plan.waves[this.waveI++]);
    while (this.cursor < S.length && S[this.cursor].t <= this.time) { const s = S[this.cursor++]; this.spawn(s.type, s.path); }
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.shield = Math.max(0, this.shield - dt); this.winter = Math.max(0, this.winter - dt); if ((this.auraT -= dt) <= 0) { this.auraT = .4; this.auras(); }
    for (let i = this.meteors.length; i--;) { const m = this.meteors[i]; if ((m.t -= dt) <= 0) { this.meteors.splice(i, 1); this.emit('meteorHit', m); this.area(m.x, m.z, SKILLS.meteor.r, meteorDmg(this.up.tapinak, this.level), 'buyu', true, e => this.stunE(e, .8), true); } }
    for (let i = this.fires.length; i--;) { const f = this.fires[i]; f.t -= dt; f.k -= dt; if (f.k <= 0) { f.k = .5; this.area(f.x, f.z, f.r, f.dmg, 'patlama', false); } if (f.t <= 0) this.fires.splice(i, 1); }
    this.moveEnemies(dt); if (this.hp <= 0) { this.hp = 0; this.finish(false); return; }
    for (const t of this.turrets.values()) this.runTurret(t, dt);
    this.runCore(dt); this.moveShots(dt);
    let n = 0; for (const e of this.enemies) if (!e.dead) this.enemies[n++] = e; this.enemies.length = n;
    if (this.time >= ROUND_TIME) this.finish(true);
  }
  strike(e, d) { if (this.shield > 0) this.emit('blocked', e); else { this.hp -= d; this.hurt = true; this.emit('towerHit', e, d); } }
  moveEnemies(dt) {
    for (const e of this.enemies.slice()) {
      if (e.dead) continue; const b = e.b; e.age += dt; e.flash = Math.max(0, e.flash - dt * 6);
      if (e.down > 0) { e.down -= dt; if (e.down <= 0) { e.last = ''; this.emit('rise', e); } continue; }
      e.slowT -= dt; e.stun -= dt; e.frozen -= dt; e.tar -= dt; e.haste -= dt; e.kb -= dt; if (e.meltT > 0 && (e.meltT -= dt) <= 0) e.melt = 0;
      if (e.dotT > 0) { e.dotT -= dt; e.hp -= e.dot * (e.res.asit ?? 1) * dt; if (e.hp <= 0) { e.last = 'asit'; this.kill(e); continue; } } else if (b.regen) e.hp = Math.min(e.max, e.hp + e.max * b.regen * dt);
      const slowed = e.slowT > 0 || (this.winter > 0 && !b.noslow); let m = e.slowT > 0 ? 1 - Math.min(.8, e.slow) : 1; if (this.winter > 0 && !b.noslow) m = Math.min(m, b.boss ? .6 : .3);
      if (e.haste > 0) m *= 1.4; e.mad = b.enrage && e.hp < e.max * .5; if (e.mad) m *= 1.9; if (e.under) m *= 1.25; if (e.stun > 0 || e.frozen > 0) m = 0; e.mv = m; e.ph += dt * m * (b.fly ? 9 : 4 + Math.min(b.spd, 3.4) * 2.4);
      const p = b.fly ? PATHS[e.path].air : PATHS[e.path];
      if (e.d < p.len - e.stop) { e.d += b.spd * m * dt; e.at = false; }
      else { e.at = true; e.atk -= dt * Math.min(1.4, m); if (e.atk <= 0) { const d = b.dmg * this.mDmg * (e.mad ? 1.5 : 1); if (b.siege) { e.atk = 3; this.emit('siege', e); this.shots.push({ k: 'tas', sx: e.x, sy: e.y + 1.6, sz: e.z, px: 0, py: 6, pz: 0, t: 0, dur: 1.1, foe: e, dmg: d * 3 }); } else { e.atk = 1; this.strike(e, d); if (b.emp && e.last !== 'su') { e.last = 'su'; this.kill(e); continue; } } } }
      if (b.burrow && (e.burT -= dt) <= 0) { const near = e.left < 9; e.under = near ? false : !e.under; e.burT = near ? 99 : b.burrow[e.under ? 0 : 1]; this.emit('burrow', e); }
      if (b.blink && !e.at) { if (!slowed) e.blink -= dt; if (e.blink <= 0) { e.blink = b.blink; const ox = e.x, oy = e.y, oz = e.z; e.d = Math.min(p.len - e.stop, e.d + 5.5); this.place(e); this.emit('blink', e, [ox, oy, oz]); } }
      if (b.heal && (e.heal -= dt) <= 0) { e.heal = 2.6; this.emit('heal', e); for (const o of this.enemies) if (!o.dead && o.dotT <= 0 && dist2(o, e) < 20) o.hp = Math.min(o.max, o.hp + o.max * (o.b.boss ? .02 : b.heal)); }
      if (b.ward && (e.ward -= dt) <= 0) { e.ward = 5; const q = Math.round(b.ward + this.level * .15); this.emit('wardCast', e); for (const o of this.enemies) if (!o.dead && !o.b.ward && !o.b.boss && dist2(o, e) < 22) { o.shield = Math.max(o.shield, q); o.shieldMax = Math.max(o.shieldMax, q); } }
      if (b.summon && !e.at && (e.sum -= dt) <= 0) { const [k, c, cd] = b.summon; e.sum = cd; this.emit('summon', e); for (let i = 0; i < c; i++) this.spawn(k, e.path, Math.max(0, e.d - .5 - i * .4), undefined, true).age = .3; }
      if (b.roar && (e.roar -= dt) <= 0) { e.roar = b.roar; this.emit('roar', e); for (const t of this.turrets.values()) if (dist2(t, e) < 64) { t.mute = 2.6; t.beam = null; } }
      if (b.reward && (e.reT -= dt) <= 0) { e.reT = b.reward; e.shield = e.shieldMax; this.emit('wardCast', e); }
      if (b.phase && (e.phT -= dt) <= 0) { e.phT = b.phase; this.setPhase(e, e.phase + 1); }
      this.place(e); if (e.under) e.y -= 1.7;
    }
  }

  /* --- silahlar --- */
  runTurret(t, dt) {
    const w = WEAPONS[t.type], s = t.st, five = t.lvl >= MAX_LVL; t.cd -= dt; if (t.mute > 0) { t.mute -= dt; t.beam = null; return; } if (t.type === 'fener') return;
    const dmg = s.dmg * t.buff;
    if (w.beam) {
      const ok = t.beam && this.targetable(t.beam) && dist2(t.beam, t) < s.range ** 2; if (!ok) { t.beam = this.target(t, s.range); t.heat = 0; t.cd = .2; } if (!t.beam) return;
      t.heat = Math.min(1, t.heat + dt / (five ? 2 : 4)); t.aim = Math.atan2(t.beam.x - t.x, t.beam.z - t.z);
      if (t.cd <= 0) { t.cd = .2; const e = t.beam, f = e.flash; this.hit(e, dmg * s.rate * (1 + 2.2 * t.heat) * .2, 'isik'); e.flash = Math.max(f, .35); } return;
    }
    if (w.kind === 'trap') {
      if (t.cd > 0) return; let any = false; for (const e of this.enemies) if (!e.dead && !e.b.fly && dist2(e, t) < 1.9 ** 2 && (!e.under || t.type === 'mayin')) { any = true; break; } if (!any) return; t.cd = 1 / s.rate; this.emit('trap', t);
      if (t.type === 'katran') this.area(t.x, t.z, s.range, 0, 'buyu', false, e => { this.slowE(e, s.slow, s.slowT); e.tar = Math.max(e.tar, s.slowT + 2); });
      else if (t.type === 'mayin') this.area(t.x, t.z, s.range, dmg, 'patlama', false, e => { this.stunE(e, five ? 1.6 : .8); if (e.under) { e.under = false; e.burT = e.b.burrow[1]; this.emit('burrow', e); } }, true);
      else this.area(t.x, t.z, s.range, dmg, 'delici', false, five ? e => this.slowE(e, .4, 1) : null); return;
    }
    if (t.type === 'buz') { if (t.cd > 0 || !this.target(t, s.range)) return; t.cd = 1 / s.rate; this.emit('pulse', t); this.area(t.x, t.z, s.range, dmg, 'buz', true, e => { this.slowE(e, s.slow, s.slowT); if (five && !e.b.noslow && this.rnd() < .12) e.frozen = e.b.boss ? .2 : 1; }); return; }
    if (t.type === 'yildirim') {
      if (t.cd > 0) return; let e = this.target(t, s.range); if (!e) return; t.cd = 1 / s.rate; const pts = [[t.x, t.y + 4, t.z]], seen = new Set(); let d = dmg;
      for (let i = 0; i <= s.chain && e; i++) { seen.add(e); pts.push([e.x, e.y + e.b.h, e.z]); const at = e; this.hit(e, d, 'elektrik'); d *= .8; e = null; let bd = 16; for (const o of this.enemies) if (this.targetable(o) && !seen.has(o)) { const q = dist2(o, at); if (q < bd) { bd = q; e = o; } } } this.emit('arc', t, pts); return;
    }
    /* dönüp nişan alanlar */
    const e = this.target(t, s.range); if (!e) return; const da = angDiff(Math.atan2(e.x - t.x, e.z - t.z), t.aim); t.aim += clamp(da, -9 * dt, 9 * dt); if (t.cd > 0 || Math.abs(da) > .35) return;
    t.cd = 1 / s.rate; const D = Math.sqrt(dist2(e, t)), sn = Math.sin(t.aim), cs = Math.cos(t.aim), S = { sx: t.x + sn * 1.5, sz: t.z + cs * 1.5, t: 0, dmg, type: w.type, w: t.type, five }, home = (k, y, v) => Object.assign(S, { k, sy: t.y + y, e, dur: Math.max(.05, D / v), px: e.x, py: e.y + e.b.h, pz: e.z });
    const lob = (k, y, dur) => { const p = PATHS[e.path], q = p.at(Math.min(p.len - e.stop, e.d + e.b.spd * e.mv * dur)), o = e.off * .6; return Object.assign(S, { k, sy: t.y + y, dur, splash: s.splash, px: q.x - q.dz * o, py: pathY(q.x, q.z), pz: q.z + q.dx * o }); };
    if (t.type === 'balista') home('ok', 2.1, 32); else if (t.type === 'civi') home('civi', 2, 40); else if (t.type === 'zipkin') home('zipkin', 2.4, 48); else if (t.type === 'gok') Object.assign(home('fuze', 2.6, 22), { splash: s.splash, air: 'only' });
    else if (t.type === 'havan') lob('gulle', 2.5, .55 + D * .055); else if (t.type === 'asit') { lob('asit', 2.2, .4 + D * .035); S.dot = s.dot * t.buff; S.melt = s.melt; } else if (t.type === 'su') { lob('su', 2, .2 + D * .025); S.knock = s.knock; }
    else if (t.type === 'testere') Object.assign(S, { k: 'testere', sy: pathY(e.x, e.z) + .5, y: pathY(e.x, e.z) + .5, x: S.sx, z: S.sz, vx: sn, vz: cs, go: 0, len: w.saw, seen: new Set(), back: false });
    this.shots.push(S); this.emit('shot', t);
  }
  runCore(dt) {
    this.coreT -= dt; if (this.coreT > 0) return; let best = null, bd = 13 ** 2; for (const e of this.enemies) if (this.targetable(e)) { const d = e.x * e.x + e.z * e.z; if (d < bd) { bd = d; best = e; } } if (!best) return; this.coreT = .9;
    this.shots.push({ k: 'buyu', sx: 0, sy: 13.2, sz: 0, e: best, t: 0, dur: .25 + Math.sqrt(bd) * .02, dmg: towerDmg(this.up.kristal), type: 'buyu', splash: 1.6, air: true, px: best.x, py: best.y, pz: best.z }); this.emit('coreShot');
  }
  moveShots(dt) {
    const S = this.shots; for (let i = S.length; i--;) {
      const s = S[i];
      if (s.k === 'testere') {
        const v = 17 * dt * (s.back ? -1 : 1); s.x += s.vx * v; s.z += s.vz * v; s.go += Math.abs(v); for (const e of this.enemies) if (!e.dead && !e.b.fly && !e.under && !s.seen.has(e) && (e.x - s.x) ** 2 + (e.z - s.z) ** 2 < (e.b.boss ? 3 : 1)) { s.seen.add(e); this.hit(e, s.dmg, 'delici'); this.emit('cut', e); }
        if (s.go >= s.len) { if (s.five && !s.back) { s.back = true; s.go = 0; s.seen.clear(); } else S.splice(i, 1); } continue;
      }
      s.t += dt / s.dur; if (s.e && !s.e.dead && !s.e.under) { s.px = s.e.x; s.py = s.e.y + s.e.b.h; s.pz = s.e.z; }
      const t = Math.min(1, s.t), arc = s.k === 'gulle' || s.k === 'tas' ? 2.5 + s.dur * 2.6 : s.k === 'asit' ? 2.4 : s.k === 'su' ? .5 : 0; s.x = lerp(s.sx, s.px, t); s.z = lerp(s.sz, s.pz, t); s.y = lerp(s.sy, s.py, t) + Math.sin(t * Math.PI) * arc; if (s.t < 1) continue; S.splice(i, 1);
      if (s.foe) { this.strike({ ...s.foe, x: s.foe.x, z: s.foe.z, y: 4 }, s.dmg); continue; }
      if (s.splash) {
        const fn = s.k === 'su' ? e => this.knock(e, s.knock) : s.k === 'asit' ? e => { e.dot = Math.max(e.dotT > 0 ? e.dot : 0, s.dot); e.dotT = 4; e.melt = Math.max(e.melt, s.melt); e.meltT = 5; } : s.k === 'fuze' && s.five ? e => this.slowE(e, .35, 1.2) : null;
        this.area(s.px, s.pz, s.splash, s.dmg, s.type, s.air ?? false, fn); this.emit('boom', s); if (s.k === 'gulle' && s.five) { this.fires.push({ x: s.px, z: s.pz, r: s.splash * .8, dmg: s.dmg * .14, t: 3, k: .5 }); }
      } else {
        const e = s.e; if (!this.targetable(e)) continue; this.emit('boltHit', s); this.hit(e, s.dmg * (s.k === 'zipkin' && s.five && e.hp < e.max * .5 ? 2 : 1), s.type);
        if (s.k === 'ok' && s.five) { let b = null, bd = 9; for (const o of this.enemies) if (o !== e && this.targetable(o)) { const q = dist2(o, e); if (q < bd) { bd = q; b = o; } } if (b) this.hit(b, s.dmg * .7, 'delici'); }
      }
    }
  }
}
