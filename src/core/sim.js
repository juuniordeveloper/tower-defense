/* Oyun kuralları. Çizimden, sesten ve arayüzden habersizdir; olan biteni `emit` ile duyurur.
   Bu sayede aynı kurallar tarayıcıda, telefonda ve denge testlerinde birebir çalışır. */
import { TAU, clamp, lerp, smooth, angDiff, dist2, rngFrom } from './math.js';
import { PATHS, SLOT, pathY } from '../config/paths.js';
import { WEAPONS, PATH_LVL, BRANCH, wStats, upCost, buildCost } from '../config/weapons.js';
import { CARD_EVERY, OFFER, modsOf, drawCard } from '../config/cards.js';
import { ENEMIES, PHASES } from '../config/enemies.js';
import { towerUpCost, towerMaxHp, towerDmg, SKILLS, skillCd, meteorDmg } from '../config/tower.js';
import { ROUND_TIME, START_GOLD, levelPlan, hpMul, armorMul, dmgMul, levelBonus, killScore, levelScore } from '../config/levels.js';

const NO_ARMOR = { elektrik: 1, asit: 1, buyu: 1 };

/* Bir "oyun" (run): 1. bölümden başlar, kule yıkılınca biter. Altın, silah ve kartlar yalnız bu oyuna aittir. */
export class Sim {
  constructor(save, emit, seed) {
    this.emit = emit || (() => { }); this.rnd = Math.random; this.seed = seed ?? 1 + (Math.random() * 1e6 | 0);
    this.gold = START_GOLD; this.level = 1; this.turrets = new Map(); this.up = { sur: 0, kristal: 0, tapinak: 0 }; this.cards = {}; this.offer = null; this.draws = 0;
    this.score = 0; this.stats = { kills: 0, earned: 0 }; this.seen = {}; this.uid = 1; this.phase = 'build'; this.enemies = []; this.shots = []; this.zones = []; this.mods = modsOf(this.cards);
    if (save) this.load(save); this.resetBattle();
  }
  resetBattle() {
    this.time = 0; this.earned = 0; this.kills = 0; this.gained = 0; this.cursor = 0; this.enemies.length = this.shots.length = this.zones.length = 0;
    this.plan = levelPlan(this.level, this.seed); this.maxHp = this.fullHp(); this.hp = this.maxHp; this.shield = 0; this.winter = 0;
    this.cd = { meteor: 0, ayaz: 0, kalkan: 0 }; this.meteors = []; this.bursts = []; this.coreT = 0; this.waveI = 0; this.hurt = false; this.saved = false; this.auraT = 0;
    this.mHp = hpMul(this.level); this.mArm = armorMul(this.level); this.mDmg = dmgMul(this.level); this.mGold = this.plan.goldMul * this.mods.bounty; this.coin = 0;
    this.rich = 1 + Math.min(this.mods.hoard, this.gold / (60 * this.level) / 100);
    for (const t of this.turrets.values()) { t.cd = 0; t.mute = 0; t.beam = null; t.heat = 0; t.buff = 1; t.syn = 1; }
  }
  fullHp() { return Math.round(towerMaxHp(this.up.sur) * this.mods.hp); }

  /* --- kayıt --- */
  save() { return { v: 3, seed: this.seed, gold: this.gold, level: this.level, score: this.score, up: { ...this.up }, stats: { ...this.stats }, cards: { ...this.cards }, offer: this.offer && { ids: [...this.offer.ids], rolled: [...this.offer.rolled] }, draws: this.draws, turrets: [...this.turrets.values()].map(t => [t.slot, t.type, t.lvl, t.mode, t.spent, t.path]) }; }
  load(s) {
    this.seed = s.seed | 0 || this.seed; this.gold = Math.max(0, +s.gold || 0); this.level = Math.max(1, s.level | 0); this.score = +s.score || 0; Object.assign(this.up, s.up); Object.assign(this.stats, s.stats); this.cards = { ...s.cards }; this.offer = s.offer || null; this.draws = s.draws | 0; this.mods = modsOf(this.cards);
    for (const [slot, type, lvl, mode, spent, path] of s.turrets || []) if (SLOT[slot] && WEAPONS[type] && this.slotOpen(slot)) this.addTurret(slot, type, lvl, mode, spent, path); else this.gold += +spent || 0;
  }

  /* --- kartlar --- */
  /** Aynı oyunda sayfa yenilense de aynı kartlar gelir. */
  draw(skip) { return drawCard(this.cards, this.level, rngFrom(this.seed * 911 + ++this.draws * 37), skip); }
  makeOffer() { const ids = []; for (let i = 0; i < OFFER; i++) { const id = this.draw(ids); if (id) ids.push(id); } this.offer = ids.length ? { ids, rolled: ids.map(() => false) } : null; }
  /** Her kart bir kez yenilenebilir. */
  reroll(i) { const o = this.offer; if (!o || o.rolled[i]) return false; const id = this.draw([...o.ids]); if (!id) return false; o.rolled[i] = true; o.ids[i] = id; return true; }
  pick(i) {
    const id = this.offer?.ids[i]; if (!id) return null; this.cards[id] = (this.cards[id] || 0) + 1; this.offer = null; this.mods = modsOf(this.cards);
    for (const t of this.turrets.values()) t.st = this.statsOf(t.type, t.lvl, t.path); this.resetBattle(); this.emit('card', id, this.cards[id]); return id;
  }
  /** Silahın kartlarla birlikte gerçek değerleri */
  statsOf(type, lvl, path) {
    const s = wStats(type, lvl, path), m = this.mods, trap = WEAPONS[type].kind === 'trap'; if (!trap) { s.range *= m.range; s.rate *= m.rate; }
    if (s.slow) { s.slow += m.slow; s.slowT *= m.slowT; } if (WEAPONS[type].chain && path !== 'b') s.chain += m.chain; s.knock *= m.knock; if (trap) { s.dmg *= m.trap; if (s.burn) s.burn *= m.trap; } if (s.fireT) s.fireT *= m.zoneT; if (s.pool) s.pool *= m.zoneT; if (WEAPONS[type].beam) s.heat = (s.heat || 1) * m.heat; return s;
  }

  /* --- kurma, geliştirme, taşıma --- */
  addTurret(slot, type, lvl = 1, mode = 'ilk', spent = 0, path = null) {
    const s = SLOT[slot], t = { id: this.uid++, slot, type, lvl, mode, spent, x: s.x, y: s.y, z: s.z, cd: 0, mute: 0, beam: null, heat: 0, buff: 1, syn: 1, path, aim: Math.atan2(s.x, s.z), st: this.statsOf(type, lvl, path) };
    this.turrets.set(slot, t); return t;
  }
  slotOpen(slot) { const s = SLOT[slot]; return s.path < 0 || PATHS[s.path].open <= this.level; }
  unlocked(type) { return WEAPONS[type].unlock <= this.level; }
  priceOf(type) { let n = 0; for (const t of this.turrets.values()) if (t.type === type) n++; return buildCost(type, n, this.mods.dup, WEAPONS[type].kind === 'trap' ? this.mods.trapCost : 1); }
  upPrice(t) { return upCost(t.type, t.lvl, this.mods.upCost * (WEAPONS[t.type].kind === 'trap' ? this.mods.trapCost : 1)); }
  build(slot, type) {
    const w = WEAPONS[type], c = this.priceOf(type); if (this.turrets.has(slot) || this.gold < c || SLOT[slot].kind !== w.kind || !this.slotOpen(slot) || !this.unlocked(type)) return null;
    this.gold -= c; const t = this.addTurret(slot, type, 1, type === 'mercek' || type === 'zipkin' ? 'guclu' : 'ilk', c); this.emit('build', t); return t;
  }
  /** 3. seviyeye çıkarken bir yol (a / b) seçmek gerekir. */
  upgrade(slot, path) {
    const t = this.turrets.get(slot), c = t && this.upPrice(t); if (!c || this.gold < c) return false; if (t.lvl + 1 === PATH_LVL) { if (!BRANCH[t.type][path]) return false; t.path = path; }
    this.gold -= c; t.spent += c; t.lvl++; t.st = this.statsOf(t.type, t.lvl, t.path); this.emit('upgrade', t); return true;
  }
  /** Hazırlıkta söken parasının tamamını geri alır, savaşın ortasında %60'ını. */
  sellValue(t) { return Math.round(t.spent * (this.phase === 'fight' ? .6 : 1)); }
  sell(slot) { const t = this.turrets.get(slot); if (!t) return; this.gold += this.sellValue(t); this.turrets.delete(slot); this.emit('sell', t); }
  sellAll() { if (this.phase === 'build') for (const k of [...this.turrets.keys()]) this.sell(k); }
  move(from, to) {
    const t = this.turrets.get(from), s = SLOT[to]; if (!t || !s || this.phase !== 'build' || this.turrets.has(to) || SLOT[from].kind !== s.kind || !this.slotOpen(to)) return false;
    this.emit('sell', t); this.turrets.delete(from); this.emit('build', this.addTurret(to, t.type, t.lvl, t.mode, t.spent, t.path)); return true;
  }
  upgradeTower(k) {
    const c = towerUpCost(k, this.up[k]); if (!c || this.gold < c) return false; this.gold -= c; this.up[k]++;
    if (k === 'sur') { const m = this.fullHp(); this.hp += m - this.maxHp; this.maxHp = m; } this.emit('towerUp', k); return true;
  }

  /* --- bölüm akışı --- */
  start() { if (this.phase !== 'build' || this.offer) return; this.resetBattle(); this.phase = 'fight'; this.auras(); this.emit('start'); }
  finish(won) {
    this.phase = won ? 'won' : 'lost'; const n = this.level, bonus = won ? levelBonus(n) : 0, perfect = won && !this.hurt ? Math.round(levelBonus(n) * .5) : 0, interest = won ? Math.round(Math.min(this.gold, 900 * n) * this.mods.interest) : 0, f = Math.max(0, this.hp / this.maxHp);
    const clear = won ? levelScore(n, f) : 0; this.score += clear; this.gold += this.earned + bonus + perfect + interest; this.stats.kills += this.kills; this.stats.earned += this.earned + bonus + perfect + interest;
    const res = { won, level: n, kills: this.kills, earned: this.earned, bonus, perfect, interest, points: this.gained + clear, score: this.score, hp: f, time: this.time };
    if (won) { for (const e of this.enemies) this.emit('die', e, true); this.enemies.length = 0; this.level++; if (n % CARD_EVERY === 0) this.makeOffer(); }
    this.emit('finish', res); return res;
  }
  next() { this.phase = 'build'; this.resetBattle(); }

  /* --- düşmanlar --- */
  spawn(type, path, d = 0, off, free) {
    const b = ENEMIES[type], hp = b.hp * this.mHp, sh = b.shield ? Math.round(b.shield * (1 + (this.level - 1) * .05)) : 0;
    const e = { id: this.uid++, type, b, path, d, off: off ?? (this.rnd() * 2 - 1) * (b.boss ? .2 : 1.15), hp, max: hp, armor: b.armor * this.mArm, melt: 0, meltT: 0, shield: sh, shieldMax: sh, reT: b.reward || 0, slow: 0, slowT: 0, stun: 0, frozen: 0, dot: 0, dotT: 0, tar: 0, haste: 0, kb: 0, atk: this.rnd() * .6, heal: 1.5, sum: 2, ward: 1.5, blink: (b.blink || 0) * (.4 + this.rnd() * .6), roar: 6, phT: b.phase || 0, phase: 0, res: b.res, under: false, burT: b.burrow ? this.rnd() * 2 + .6 : 0, down: 0, revived: false, hidden: !!b.stealth, free, ph: this.rnd() * TAU, flash: 0, x: 0, y: 0, z: 0, dx: 0, dz: 1, stop: (b.siege || 0) + this.rnd() * (b.boss ? .2 : 1.8), at: false, dead: false, age: 0, mv: 1, last: '', mark: 0, tarK: 1.4 };
    if (b.phase) this.setPhase(e, 0); this.place(e); this.enemies.push(e); this.seen[type] = 1; this.emit('spawn', e); return e;
  }
  setPhase(e, i) { e.phase = i % PHASES.length; e.res = { ...e.b.res }; for (const k of PHASES[e.phase]) e.res[k] = 0; this.emit('phase', e, PHASES[e.phase]); }
  place(e) {
    const p = e.b.fly ? PATHS[e.path].air : PATHS[e.path], q = p.at(e.d, this._q || (this._q = {})), left = p.len - e.d, o = e.off * (1 + 1.5 * (1 - smooth(1, 7, left)));
    e.x = q.x - q.dz * o; e.z = q.z + q.dx * o; e.dx = q.dx; e.dz = q.dz; e.y = e.b.fly ? 1.8 + e.b.fly + Math.sin(e.age * 2 + e.ph) * .3 : pathY(q.x, q.z); e.left = left;
  }
  targetable(e) { return !e.dead && !e.under && !e.hidden && e.down <= 0; }
  /** Tek vuruş: kalkan → tür çarpanı → zırh. */
  hit(e, dmg, type, under, crack = 0) {
    if (e.dead || e.down > 0 || (e.under && !under)) return 0; const m = e.res[type] ?? 1, M = this.mods;
    if (e.shield > 0) { e.shield = Math.max(0, e.shield - M.breaker - crack); e.flash = .6; this.emit('ward', e, e.shield === 0); return 0; }
    if (m <= 0) { this.emit('immune', e); return 0; }
    dmg *= m * M.type[type] * M.all * this.rich * (1 + e.mark); if (type === 'patlama' && e.tar > 0) dmg *= e.tarK; if (e.b.boss || e.b.mass >= 3) dmg *= M.giant; if (M.ambush > 1 && e.hp >= e.max * .995) dmg *= M.ambush; if (M.shatter > 1 && (e.slowT > 0 || this.winter > 0)) dmg *= M.shatter;
    const arm = e.armor * (1 - e.melt) * (1 - M.pierce); if (arm > 0 && !NO_ARMOR[type]) dmg = Math.max(dmg * .15, dmg - arm);
    e.hp -= dmg; e.flash = 1; e.last = type; if (M.exec && !e.b.boss && e.hp > 0 && e.hp < e.max * M.exec) { e.hp = 0; this.emit('exec', e); } if (e.hp <= 0) this.kill(e); return dmg;
  }
  kill(e) {
    if (e.dead) return; const b = e.b;
    if (b.revive && !e.revived && !b.revive.includes(e.last)) { e.revived = true; e.down = 1.6; e.hp = e.max * .5; e.dotT = 0; this.emit('fall', e); return; }
    e.dead = true; if (!e.free) this.coin += b.gold * this.mGold; const g = Math.floor(this.coin); this.coin -= g; this.earned += g; this.kills++; e.gain = g; if (!e.free) { const p = killScore(b, this.level); this.score += p; this.gained += p; } this.emit('die', e);
    if (this.mods.siphon) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.mods.siphon); if (this.mods.burst && this.rnd() < this.mods.burst) this.bursts.push({ x: e.x, y: e.y, z: e.z, dmg: e.max * this.mods.burstDmg, t: .12 });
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
  target(t, r, skip) {
    let best = null, bs = -1e9; const air = t.st.air, r2 = r * r;
    for (const e of this.enemies) {
      if (!this.targetable(e) || (air === 'only' ? !e.b.fly : !air && e.b.fly) || skip?.includes(e)) continue; const d2 = (e.x - t.x) ** 2 + (e.z - t.z) ** 2; if (d2 > r2) continue;
      const s = t.mode === 'guclu' ? e.hp : t.mode === 'yakin' ? -d2 : -e.left / e.b.spd; if (s > bs) { bs = s; best = e; }
    }
    return best;
  }
  /** Fener ışığı, davul, güçlendirme: yarım saniyede bir hesaplanır. */
  auras() {
    const lamps = [], M = this.mods, same = {}; for (const t of this.turrets.values()) same[t.type] = (same[t.type] || 0) + 1;
    for (const t of this.turrets.values()) { t.buff = 1; t.syn = 1 + (same[t.type] === 1 ? M.lone : Math.min(M.packMax, M.pack * (same[t.type] - 1))); if (t.type === 'fener' && t.mute <= 0) lamps.push(t); }
    for (const l of lamps) for (const t of this.turrets.values()) if (t !== l && dist2(t, l) < l.st.range ** 2) t.buff = Math.max(t.buff, 1 + l.st.buff);
    for (const e of this.enemies) { e.mark = 0; for (const l of lamps) if (l.st.mark && dist2(e, l) < l.st.range ** 2) e.mark = Math.max(e.mark, l.st.mark * (1 + .15 * (l.lvl - 3))); if (e.b.stealth) { e.hidden = this.winter <= 0 && e.left > 3; if (e.hidden) for (const l of lamps) if (dist2(e, l) < l.st.range ** 2) { e.hidden = false; break; } } }
    for (const e of this.enemies) if (e.b.haste && !e.dead) for (const o of this.enemies) if (o !== e && !o.b.haste && dist2(o, e) < 30) o.haste = .7;
  }

  skill(k, x, z) {
    if (this.phase !== 'fight' || this.cd[k] > 0) return false; const l = this.up.tapinak; this.cd[k] = skillCd(k, l) * this.mods.cd;
    if (k === 'meteor') { const fall = (x, z, d, k = 1) => { this.meteors.push({ x, z, t: d, k }); this.emit('meteor', { x, z, dur: d }); }; fall(x, z, .85); for (let i = 0; i < this.mods.meteors; i++) { const near = this.enemies.filter(e => !e.dead && !e.under), e = near[this.rnd() * near.length | 0], a = this.rnd() * TAU; fall(e ? e.x : x + Math.cos(a) * 5, e ? e.z : z + Math.sin(a) * 5, 1.15 + i * .3, .6); } }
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
    for (let i = this.meteors.length; i--;) { const m = this.meteors[i]; if ((m.t -= dt) <= 0) { this.meteors.splice(i, 1); this.emit('meteorHit', m); this.area(m.x, m.z, SKILLS.meteor.r, meteorDmg(this.up.tapinak, this.level) * m.k, 'buyu', true, e => this.stunE(e, .8), true); } }
    for (let i = this.bursts.length; i--;) { const q = this.bursts[i]; if ((q.t -= dt) <= 0) { this.bursts.splice(i, 1); this.emit('burst', q); this.area(q.x, q.z, 2.3, q.dmg, 'patlama', true); } }
    for (let i = this.zones.length; i--;) { const f = this.zones[i]; f.t -= dt; f.k -= dt; if (f.k <= 0) { f.k = .5; this.area(f.x, f.z, f.r, f.dmg * this.mods.zone, f.type, false, f.melt ? e => { e.melt = Math.max(e.melt, f.melt); e.meltT = 3; } : null); } if (f.t <= 0) this.zones.splice(i, 1); }
    this.moveEnemies(dt); if (this.hp <= 0) { if (this.mods.last && !this.saved) { this.saved = true; this.hp = this.maxHp * this.mods.last; this.shield = 4; for (const e of this.enemies) if (!e.dead && e.left < 12) { this.stunE(e, 2.5); this.knock(e, 4); } this.emit('last'); } else { this.hp = 0; this.finish(false); return; } }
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
      if (e.dotT > 0) { e.dotT -= dt; e.hp -= e.dot * (e.res.asit ?? 1) * this.mods.type.asit * dt; if (e.hp <= 0) { e.last = 'asit'; this.kill(e); continue; } } else if (b.regen) e.hp = Math.min(e.max, e.hp + e.max * b.regen * dt);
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
    const w = WEAPONS[t.type], s = t.st; t.cd -= dt; if (t.mute > 0) { t.mute -= dt; t.beam = t.beams = null; return; } if (t.type === 'fener') return;
    const dmg = s.dmg * t.buff * t.syn;
    if (w.beam) {
      const ok = t.beam && this.targetable(t.beam) && dist2(t.beam, t) < s.range ** 2; if (!ok) { t.beam = this.target(t, s.range); t.heat = 0; t.cd = .2; } if (!t.beam) { t.beams = null; return; }
      t.heat = Math.min(1, t.heat + dt / 4 * s.heat); t.aim = Math.atan2(t.beam.x - t.x, t.beam.z - t.z);
      if (t.cd <= 0) {
        t.cd = .2; const p = dmg * s.rate * (1 + 2.2 * t.heat * (s.heatK || 1)) * .2, ray = (e, k) => { const f = e.flash; this.hit(e, p * k, 'isik'); e.flash = Math.max(f, .35); }, main = t.beam; t.beams = null; ray(main, 1);
        if (s.prism) { const list = [main]; for (let i = 0; i < s.prism; i++) { const e = this.target(t, s.range, list); if (!e) break; list.push(e); ray(e, s.prismK); } t.beams = list.slice(1); }
      } return;
    }
    if (w.kind === 'trap') {
      if (t.cd > 0) return; let any = false; for (const e of this.enemies) if (!e.dead && !e.b.fly && dist2(e, t) < 1.9 ** 2 && (!e.under || t.type === 'mayin')) { any = true; break; } if (!any) return; t.cd = 1 / s.rate; this.emit('trap', t);
      if (t.type === 'katran') this.area(t.x, t.z, s.range, s.burn || 0, 'patlama', false, e => { this.slowE(e, s.slow, s.slowT); e.tar = Math.max(e.tar, s.slowT + 2); e.tarK = s.tarK || 1.4; });
      else if (t.type === 'mayin') this.area(t.x, t.z, s.range, dmg, 'patlama', false, e => { this.stunE(e, s.stun); if (e.under) { e.under = false; e.burT = e.b.burrow[1]; this.emit('burrow', e); } }, true);
      else this.area(t.x, t.z, s.range, dmg, 'delici', false, s.venom ? e => this.poison(e, dmg * s.venom, 0) : s.stun ? e => this.stunE(e, s.stun) : null); return;
    }
    if (t.type === 'buz') { if (t.cd > 0 || !this.target(t, s.range)) return; t.cd = 1 / s.rate; this.emit('pulse', t); this.area(t.x, t.z, s.range, dmg, 'buz', true, e => { this.slowE(e, s.slow, s.slowT); if (s.freeze && !e.b.noslow && this.rnd() < s.freeze) e.frozen = e.b.boss ? .2 : 1; }); return; }
    if (t.type === 'yildirim') {
      if (t.cd > 0) return; let e = this.target(t, s.range); if (!e) return; t.cd = 1 / s.rate; const pts = [[t.x, t.y + 4, t.z]], seen = new Set(); let d = dmg;
      for (let i = 0; i <= s.chain && e; i++) { seen.add(e); pts.push([e.x, e.y + e.b.h, e.z]); const at = e; this.hit(e, d, 'elektrik'); if (s.stun) this.stunE(e, s.stun); d *= .8; e = null; let bd = 16; for (const o of this.enemies) if (this.targetable(o) && !seen.has(o)) { const q = dist2(o, at); if (q < bd) { bd = q; e = o; } } } this.emit('arc', t, pts); return;
    }
    /* dönüp nişan alanlar */
    const e = this.target(t, s.range); if (!e) return; const da = angDiff(Math.atan2(e.x - t.x, e.z - t.z), t.aim); t.aim += clamp(da, -9 * dt, 9 * dt); if (t.cd > 0 || Math.abs(da) > .35) return;
    t.cd = 1 / s.rate; const D = Math.sqrt(dist2(e, t)), sn = Math.sin(t.aim), cs = Math.cos(t.aim), S = { sx: t.x + sn * 1.5, sz: t.z + cs * 1.5, t: 0, dmg, type: w.type, w: t.type, st: s, path: t.path }, home = (k, y, v) => Object.assign(S, { k, sy: t.y + y, e, dur: Math.max(.05, D / v), px: e.x, py: e.y + e.b.h, pz: e.z });
    const lob = (k, y, dur) => { const p = PATHS[e.path], q = p.at(Math.min(p.len - e.stop, e.d + e.b.spd * e.mv * dur)), o = e.off * .6; return Object.assign(S, { k, sy: t.y + y, dur, splash: s.splash, px: q.x - q.dz * o, py: pathY(q.x, q.z), pz: q.z + q.dx * o }); };
    if (t.type === 'balista') home('ok', 2.1, 32); else if (t.type === 'gok') Object.assign(home('fuze', 2.6, 22), { splash: s.splash, air: 'only' });
    else if (t.type === 'civi') { home('civi', 2, 40); if (s.multi) { const list = [e]; for (let i = 0; i < s.multi; i++) { const o = this.target(t, s.range, list); if (!o) break; list.push(o); this.shots.push({ ...S, e: o, px: o.x, py: o.y + o.b.h, pz: o.z, dmg: dmg * s.multiK }); } } }
    else if (t.type === 'zipkin') { home('zipkin', 2.4, 48); if (s.pierce) { const k = s.range + 2; Object.assign(S, { e: null, line: true, dur: k / 48, px: t.x + sn * k, py: e.y + e.b.h, pz: t.z + cs * k, seen: new Set() }); } }
    else if (t.type === 'havan') lob('gulle', 2.5, .55 + D * .055); else if (t.type === 'asit') { lob('asit', 2.2, .4 + D * .035); S.dot = s.dot * t.buff * t.syn; S.melt = s.melt; } else if (t.type === 'su') { lob('su', 2, .2 + D * .025); S.knock = s.knock; }
    else if (t.type === 'testere') Object.assign(S, { k: 'testere', sy: pathY(e.x, e.z) + .5, y: pathY(e.x, e.z) + .5, x: S.sx, z: S.sz, vx: sn, vz: cs, go: 0, len: s.saw, wide: s.wide || 1, seen: new Set(), back: false });
    this.shots.push(S); this.emit('shot', t);
  }
  poison(e, dot, melt) { e.dot = Math.max(e.dotT > 0 ? e.dot : 0, dot); e.dotT = 4; if (melt) { e.melt = Math.max(e.melt, melt); e.meltT = 5; } }
  runCore(dt) {
    this.coreT -= dt; if (this.coreT > 0) return; let best = null, bd = 13 ** 2; for (const e of this.enemies) if (this.targetable(e)) { const d = e.x * e.x + e.z * e.z; if (d < bd) { bd = d; best = e; } } if (!best) return; this.coreT = .9;
    this.shots.push({ k: 'buyu', sx: 0, sy: 13.2, sz: 0, e: best, t: 0, dur: .25 + Math.sqrt(bd) * .02, dmg: towerDmg(this.up.kristal) * this.mods.core, type: 'buyu', splash: 1.6, air: true, px: best.x, py: best.y, pz: best.z }); this.emit('coreShot');
  }
  moveShots(dt) {
    const S = this.shots; for (let i = S.length; i--;) {
      const s = S[i];
      if (s.k === 'testere') {
        const v = 17 * dt * (s.back ? -1 : 1); s.x += s.vx * v; s.z += s.vz * v; s.go += Math.abs(v); for (const e of this.enemies) if (!e.dead && !e.b.fly && !e.under && !s.seen.has(e) && (e.x - s.x) ** 2 + (e.z - s.z) ** 2 < (e.b.boss ? 3 : 1) * s.wide * s.wide) { s.seen.add(e); this.hit(e, s.dmg, 'delici'); this.emit('cut', e); }
        if (s.go >= s.len) { if (s.st.back && !s.back) { s.back = true; s.go = 0; s.seen.clear(); } else S.splice(i, 1); } continue;
      }
      s.t += dt / s.dur; if (s.e && !s.e.dead && !s.e.under) { s.px = s.e.x; s.py = s.e.y + s.e.b.h; s.pz = s.e.z; }
      const t = Math.min(1, s.t), arc = s.k === 'gulle' || s.k === 'tas' ? 2.5 + s.dur * 2.6 : s.k === 'asit' ? 2.4 : s.k === 'su' ? .5 : 0; s.x = lerp(s.sx, s.px, t); s.z = lerp(s.sz, s.pz, t); if (s.line) for (const e of this.enemies) if (this.targetable(e) && !s.seen.has(e) && (e.x - s.x) ** 2 + (e.z - s.z) ** 2 < (e.b.boss ? 5 : 1.7)) { s.seen.add(e); this.emit('cut', e); this.hit(e, s.dmg, s.type); }
      s.y = lerp(s.sy, s.py, t) + Math.sin(t * Math.PI) * arc; if (s.t < 1) continue; S.splice(i, 1);
      if (s.foe) { this.strike({ ...s.foe, x: s.foe.x, z: s.foe.z, y: 4 }, s.dmg); continue; }
      if (s.line) continue; const q = s.st;
      if (s.splash) {
        const fn = s.k === 'su' ? e => this.knock(e, s.knock) : s.k === 'asit' ? e => this.poison(e, s.dot, s.melt) : q?.hobble ? e => this.slowE(e, q.hobble, 1.6) : null;
        this.area(s.px, s.pz, s.splash, s.dmg, s.type, s.air ?? false, fn); this.emit('boom', s);
        if (q?.fire) this.zones.push({ x: s.px, z: s.pz, r: s.splash * .85, dmg: s.dmg * q.fire, type: 'patlama', t: q.fireT, k: .5 }); if (q?.pool) this.zones.push({ x: s.px, z: s.pz, r: s.splash, dmg: s.dot * .4, type: 'asit', melt: s.melt, t: q.pool, k: .5 });
      } else {
        const e = s.e; if (!this.targetable(e)) continue; this.emit('boltHit', s); if (q.shred) { e.melt = Math.min(1, e.melt + q.shred); e.meltT = 3; } this.hit(e, s.dmg * (q.finish && e.hp < e.max * .5 ? q.finish : 1), s.type, false, q.crack);
        if (q.cleave) { let b = null, bd = 9; for (const o of this.enemies) if (o !== e && this.targetable(o) && !o.b.fly) { const d = dist2(o, e); if (d < bd) { bd = d; b = o; } } if (b) this.hit(b, s.dmg * q.cleave, 'delici'); }
      }
    }
  }
}
