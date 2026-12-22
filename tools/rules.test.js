/* Oyunun söz verdiği kurallar: yollar, artan kalabalık, bağışıklıklar, iade, eski kayıtlar */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { goodAgainst } from '../src/core/advice.js';
import { ENEMIES } from '../src/config/enemies.js';
import { WEAPONS } from '../src/config/weapons.js';
import { openPaths } from '../src/config/paths.js';
import { levelPlan, hpMul, FINAL_LEVEL } from '../src/config/levels.js';

test('her 5 bölümde bir yol açılır', () => { for (const [n, c] of [[1, 1], [5, 1], [6, 2], [10, 2], [11, 3], [16, 4], [20, 4], [21, 5]]) assert.equal(openPaths(n).length, c, 'bölüm ' + n); });
test('düşman sayısı ve gücü artar', () => { const avg = (a, b) => { let s = 0; for (let n = a; n <= b; n++) s += levelPlan(n).spawns.length; return s / (b - a + 1); }; assert.ok(avg(1, 5) < avg(6, 10) && avg(6, 10) < avg(16, 20) && avg(1, 5) * 1.8 < avg(21, 25)); for (let n = 2; n < 40; n++) assert.ok(hpMul(n) > hpMul(n - 1)); });
test('her düşman oyunda görünür', () => { const seen = new Set(); for (let n = 1; n <= FINAL_LEVEL; n++) for (const k in levelPlan(n).counts) seen.add(k); for (const k in ENEMIES) if (!ENEMIES[k].minor) assert.ok(seen.has(k), k); });
test('her düşmana karşı bir silah, her silaha bir iş vardır', () => { for (const k in ENEMIES) assert.ok(goodAgainst(k, () => true).length >= 1, k); for (const w in WEAPONS) if (w !== 'balista' && w !== 'diken') assert.ok(Object.keys(ENEMIES).some(k => goodAgainst(k, () => true).includes(w)), w); });
test('ışık aynaya işlemez, kalkan vuruş sayar, zırh küçük vuruşu keser', () => {
  const s = new Sim(); s.level = 12; s.resetBattle(); const a = s.spawn('aynaci', 0), hp = a.hp; s.hit(a, 1e6, 'isik'); assert.equal(a.hp, hp);
  const k = s.spawn('kalkanli', 0), h = k.hp, n = k.shield; for (let i = 0; i < n; i++) s.hit(k, 1e6, 'delici'); assert.equal(k.hp, h); s.hit(k, 5, 'delici'); assert.ok(k.hp < h);
  const o = s.spawn('sovalye', 0), small = s.hit(o, 20, 'delici'); assert.ok(small < 8); o.melt = 1; assert.equal(s.hit(o, 20, 'delici'), 20);
});
test('hazırlıkta söküm paranın tamamını verir, taşıma bedavadır', () => { const s = new Sim(), g = s.gold; assert.ok(s.build('p00', 'balista')); s.upgrade('p00'); assert.ok(s.move('p00', 'p01')); assert.equal(s.turrets.get('p01').lvl, 2); s.sellAll(); assert.equal(s.gold, g); });
test('kilitli silah ve kapalı yol kullanılamaz', () => { const s = new Sim(); s.gold = 1e6; assert.equal(s.build('p00', 'mercek'), null); assert.equal(s.build('p20', 'balista'), null); });
test('eski sürüm kaydı açılır, silah parası iade edilir', () => { const s = new Sim({ v: 1, gold: 500, level: 7, up: { sur: 2 }, stats: {}, stars: {}, turrets: [['p00', 'mercek', 3, 'ilk', 900], ['c3', 'balista', 1, 'ilk', 100]] }); assert.equal(s.gold, 1500); assert.equal(s.level, 7); assert.equal(s.turrets.size, 0); });
test('her bölüm hatasız sonuna kadar oynanır (sonsuz mod dahil)', () => { for (const n of [3, 8, 12, 15, 20, 23, 25, 30, 41]) { const s = new Sim(); s.level = n; s.gold = 1e7; s.resetBattle(); const list = Object.keys(WEAPONS); let i = 0; for (const slot of ['p00', 'p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p20', 'p21', 'p40', 'p10', 'p30', 'c0', 'c1', 't00', 't01', 't02']) { for (let q = 0; q < 15; q++) if (s.build(slot, list[i++ % list.length])) break; for (let u = 0; u < 4; u++) s.upgrade(slot); } s.start(); s.maxHp = s.hp = 1e12; let c = 0; while (s.phase === 'fight' && c++ < 7000) { s.step(1 / 30); if (c % 300 === 0) { s.skill('meteor', 5, 5); s.skill('ayaz'); s.skill('kalkan'); } } assert.equal(s.phase, 'won', 'bölüm ' + n); assert.ok(Number.isFinite(s.gold)); } });
