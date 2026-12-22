/* Denge denemesi: farklı oyuncu tipleri oyunu tek canla, baştan oynar; kule yıkılınca oyun biter.
   Kullanım: npm run balance -- <tip> <oyun sayısı> <son bölüm> <beceri 0-1>
   uyum: her bölüm düşmana göre yeniden kurar · sabit: hiç sökmez, sadece ekler · mono:<silah>: tek silaha yüklenir */
import { Sim } from '../src/core/sim.js';
import { PATHS, SLOTS, openPaths } from '../src/config/paths.js';
import { WEAPONS, PATH_LVL, wStats } from '../src/config/weapons.js';
import { CARDS } from '../src/config/cards.js';
import { ENEMIES } from '../src/config/enemies.js';
import { towerUpCost } from '../src/config/tower.js';
import { hpMul, armorMul } from '../src/config/levels.js';

const [mode = 'uyum', runs = '4', max = '40', skillArg = '.8'] = process.argv.slice(2), N = +runs, MAX = +max, skill = +skillArg, memo = {};
function cover(slot, range, path, air) { const k = `${slot.id}|${range.toFixed(1)}|${path}|${air}`; if (memo[k] !== undefined) return memo[k]; let c = 0; for (const q of (air ? PATHS[path].air : PATHS[path]).pts) if ((q[0] - slot.x) ** 2 + (q[1] - slot.z) ** 2 < range * range) c++; return memo[k] = c / 4; }
/* bir silahın bir düşman türüne geçiş boyunca verdiği yaklaşık toplam hasar */
function worth(slot, type, lvl, k, share, n, path) {
  const w = WEAPONS[type], e = ENEMIES[k], s = wStats(type, lvl, path); if ((s.air === 'only' && !e.fly) || (!s.air && e.fly)) return 0; const m = e.res[w.type] ?? 1; if (!m && type !== 'buz') return 0;
  let len = 0; for (const p in share) len += share[p] * cover(slot, s.range, p, e.fly); const t = len / e.spd, crowd = Math.min(12, 1.6 / (e.gap + .08)); let per = s.dmg, r = s.rate, many = 1;
  if (type === 'mercek') { per = s.dmg * 2 * .2; r = 5; } if (type === 'testere') many = (1 + crowd * .7) * (s.back ? 1.8 : 1) * (s.wide ? 1.4 : 1); if (s.multi) many = Math.min(1 + s.multi * s.multiK, 1 + crowd * .5); if (s.cleave) many = Math.min(1 + s.cleave, 1 + crowd * .3); if (s.pierce) many = 1 + crowd * .4; if (s.prism) many = Math.min(1 + s.prism * s.prismK, 1 + crowd * .5); if (s.fire) many = 1; if (s.finish) many = 1.3; if (s.heat) many = 1.3; if (type === 'yildirim') many = Math.min(1 + s.chain * .8, 1 + crowd * .6); if (s.splash) many = 1 + crowd * .55 * s.splash / 2.4; if (type === 'buz') many = 1 + crowd; if (w.kind === 'trap') many = 1 + crowd * .4;
  const arm = (e.armor || 0) * armorMul(n); per *= m; if (arm && !['elektrik', 'asit'].includes(w.type)) per = Math.max(per * .15, per - arm); let v = per * r * t * many * (e.burrow ? .5 : 1); if (type === 'asit') v += s.dot * m * 4 * Math.min(1, t * r / 3) * many * (e.armor || e.regen || e.heal ? 1.8 : 1); if (e.shield) v *= r * many > 2 ? 1.3 : .55; if (type === 'su') v *= path === 'b' ? 1 : 1.35; if (s.fire) v *= 1 + s.fire * 5; if (s.pool) v *= 1.6; if (s.stun || s.freeze) v *= 1.25; if (s.venom) v *= 1 + s.venom * 3; return v;
}
function shop(s) {
  const n = s.level, plan = s.plan; if (mode === 'uyum') s.sellAll();
  const hp = {}, share = {}; for (const q of plan.spawns) { hp[q.type] = (hp[q.type] || 0) + ENEMIES[q.type].hp * hpMul(n); (share[q.type] ??= {})[q.path] = (share[q.type]?.[q.path] || 0) + 1; }
  for (const k in share) for (const p in share[k]) share[k][p] /= plan.counts[k];
  const kinds = Object.keys(hp), total = kinds.reduce((a, k) => a + hp[k], 0), cap = Object.fromEntries(kinds.map(k => [k, 0])), have = t => [...s.turrets.values()].filter(q => q.type === t).length, need = k => hp[k] / plan.counts[k] * 6, noise = () => 1 + (Math.random() * 2 - 1) * (1 - skill);
  const add = (slot, type, l, sg, p) => { for (const k of kinds) cap[k] += sg * worth(slot, type, l, k, share[k], n, p); }; for (const t of s.turrets.values()) add(SLOTS.find(q => q.id === t.slot), t.type, t.lvl, 1, t.path);
  const gain = (slot, type, a, b, pa, pb) => { let g = 0; for (const k of kinds) { const d = worth(slot, type, b, k, share[k], n, pb) - (a ? worth(slot, type, a, k, share[k], n, pa) : 0), N0 = need(k); g += hp[k] / total * (Math.log(1 + (cap[k] + d) / N0) - Math.log(1 + cap[k] / N0)) * (ENEMIES[k].boss ? 3 : 1); } return g; };
  const wealth = s.gold + [...s.turrets.values()].reduce((a, t) => a + t.spent, 0);
  if (mode === 'ezber') return rote(s);
  const only = mode.startsWith('mono:') ? mode.slice(5) : null;
  for (let g = 0; g < 400; g++) {
    for (const k in s.up) { const c = towerUpCost(k, s.up[k]); if (c && c < wealth * .05 && c <= s.gold) s.upgradeTower(k); }
    const o = []; for (const sl of SLOTS) {
      if (!s.slotOpen(sl.id)) continue; const t = s.turrets.get(sl.id);
      if (!t) for (const k in WEAPONS) { const w = WEAPONS[k]; if (w.kind !== sl.kind || !s.unlocked(k) || (only && k !== only && s.unlocked(only))) continue; const c = s.priceOf(k); let v = k === 'fener' || k === 'katran' ? 0 : gain(sl, k, 0, 1); if (k === 'buz') v += .05 / (1 + have('buz') ** 2) * (plan.counts.tazi || plan.counts.sicrayan ? 2 : 1); if (k === 'fener' && plan.counts.hayalet) v = Object.keys(share.hayalet).reduce((a, p) => a + share.hayalet[p] * cover(sl, 9, p), 0) * .02 / (1 + have('fener') * 1.2); if (k === 'katran') v = .012 * (1 + have('havan') * .3) / (1 + have('katran')); o.push([v / c * noise(), () => { if (s.build(sl.id, k)) add(sl, k, 1, 1); }, c]); }
      else { const c = s.upPrice(t); if (c) for (const p of t.lvl + 1 === PATH_LVL ? ['a', 'b'] : [t.path]) o.push([gain(sl, t.type, t.lvl, t.lvl + 1, t.path, p) / c * noise(), () => { add(sl, t.type, t.lvl, -1, t.path); s.upgrade(sl.id, p); add(sl, t.type, t.lvl, 1, t.path); }, c]); }
    }
    o.sort((a, b) => b[0] - a[0]); const q = o.find(q => q[2] <= s.gold); if (!q || q[0] <= 0) break; q[1]();
  }
}
/* düşmana bakmadan hep aynı düzeni büyüten oyuncu */
function rote(s) {
  const order = ['havan', 'balista', 'buz', 'yildirim', 'mercek', 'havan', 'zipkin'];
  for (const sl of SLOTS) { if (!s.slotOpen(sl.id) || s.turrets.has(sl.id)) continue; const list = sl.kind === 'trap' ? ['diken'] : order.filter(k => s.unlocked(k)); s.build(sl.id, list[s.turrets.size % list.length]); }
  for (let g = 0; g < 300; g++) { const t = [...s.turrets.values()].filter(t => s.upPrice(t)).sort((a, b) => a.lvl - b.lvl || s.upPrice(a) - s.upPrice(b))[0]; if (!t || !s.upgrade(t.slot, 'a')) break; }
  for (const k in s.up) { const c = towerUpCost(k, s.up[k]); if (c && c <= s.gold * .5) s.upgradeTower(k); }
}
/* kart seçimi: elindeki silahlara yarayanı alır; beceriksiz oyuncu rastgele seçer */
function choose(s) {
  const o = s.offer; if (!o) return; const mine = {}; for (const t of s.turrets.values()) mine[WEAPONS[t.type].type] = (mine[WEAPONS[t.type].type] || 0) + t.spent; const sum = Object.values(mine).reduce((a, b) => a + b, 1);
  const T = { keskin: 'delici', barut: 'patlama', firtina: 'elektrik', kezzap: 'asit', gunes: 'isik', basinc: 'su' }, V = { camtop: 1.1, seri: 1, ceset: 1.1, hazine: 1, delgec: s.level > 7 ? .8 : .4, pusu: .7, kirilgan: .7, faiz: s.level < 13 ? .9 : .3, kelle: s.level < 13 ? .8 : .3, demirci: .7, cellat: .7, kartal: .6, devavcisi: .6, taskalp: .5, sonnefes: .8, yalniz: .5, suru: .7 };
  const val = id => (T[id] ? mine[T[id]] / sum * 1.6 || 0 : V[id] ?? .35) * (1 - skill * .5 + Math.random() * (1 - skill * .5)); const v = o.ids.map(val); if (process.env.NOCARD) { s.offer = null; return; }
  o.ids.forEach((id, i) => { if (v[i] < .4 && s.reroll(i)) v[i] = val(o.ids[i]); }); s.pick(v.indexOf(Math.max(...v)));
}
const reach = [], pts = [], hpAt = {}, stop = Date.now() + 50000; let conc = 0, picks = {};
for (let r = 0; r < N && Date.now() < stop; r++) {
  const s = new Sim(null, null, +process.env.SEED || undefined); let why = '';
  while (s.level <= MAX && Date.now() < stop) {
    choose(s); shop(s); const n = s.level; s.start(); while (s.phase === 'fight') { s.step(1 / 30); conc = Math.max(conc, s.enemies.length); if (Math.random() < .04) { if (s.cd.meteor <= 0 && s.enemies.length > 5) { const e = s.enemies.reduce((a, b) => a.left < b.left ? a : b); s.skill('meteor', e.x, e.z); } if (s.hp < s.maxHp * .6) s.skill('kalkan'); if (s.enemies.length > 18) s.skill('ayaz'); } }
    (hpAt[n] ??= []).push(s.phase === 'won' ? s.hp / s.maxHp : 0);
    if (s.phase === 'lost') { if (process.env.WHY) { const by = {}; for (const e of s.enemies) by[e.type] = (by[e.type] || 0) + 1; const b = s.enemies.find(e => e.b.boss); why = ` kayip sn ${s.time | 0} ${JSON.stringify(by)}${b ? ' patron %' + Math.round(100 * b.hp / b.max) : ''}`; } break; } s.next();
  }
  reach.push(s.level + (s.phase === 'lost' ? '' : '+')); pts.push(s.score); if (why) console.log('  ', s.level, why, JSON.stringify(s.cards));
}
let L = ''; for (const n in hpAt) L += `${n}:${Math.round(100 * hpAt[n].reduce((a, b) => a + b, 0) / hpAt[n].length)} `;
console.log(`${(mode + ' ' + skill).padEnd(14)} yenildigi bolum: ${reach.join(' ')} | puan ${pts.map(p => (p / 1000).toFixed(0) + 'k').join(' ')} | kalabalik ${conc} | kule% ${L}`);
