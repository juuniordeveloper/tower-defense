/* Oyunun söz verdiği kurallar: yollar, artan kalabalık, bağışıklıklar, iade, eski kayıtlar */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Sim } from '../src/core/sim.js';
import { migrate } from '../src/platform/storage.js';
import { goodAgainst } from '../src/core/advice.js';
import { ENEMIES } from '../src/config/enemies.js';
import { WEAPONS } from '../src/config/weapons.js';
import { openPaths } from '../src/config/paths.js';
import { levelPlan, hpMul, FINAL_LEVEL } from '../src/config/levels.js';
import { CARDS, CARD_EVERY, OFFER, cardMax } from '../src/config/cards.js';
import { BRANCH, PATH_LVL } from '../src/config/weapons.js';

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
test('eski sürüm kaydı: ayarlar kalır, oyun baştan başlar', () => { const opt = { snd: false, gfx: 'low' }, d = migrate({ sim: { v: 1, gold: 500, level: 7, turrets: [] }, opt }); assert.equal(d.sim, null); assert.deepEqual(d.opt, opt); const now = { sim: new Sim().save(), rec: { level: 4 } }; assert.equal(migrate(now), now); assert.deepEqual(migrate({}), {}); });
test('her bölüm hatasız sonuna kadar oynanır (sonsuz mod dahil)', () => { for (const n of [3, 8, 12, 15, 20, 23, 25, 30, 41]) { const s = new Sim(null, () => { }, 5); s.level = n; s.gold = 1e7; for (const k in CARDS) s.cards[k] = cardMax(k); s.offer = { ids: ['keskin'], rolled: [false] }; s.cards.keskin--; s.pick(0); s.resetBattle(); const list = Object.keys(WEAPONS); let i = 0; for (const slot of ['p00', 'p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p20', 'p21', 'p40', 'p10', 'p30', 'c0', 'c1', 't00', 't01', 't02']) { for (let q = 0; q < 15; q++) if (s.build(slot, list[i++ % list.length])) break; for (let u = 0; u < 4; u++) s.upgrade(slot, i % 2 ? 'a' : 'b'); } s.start(); s.maxHp = s.hp = 1e12; let c = 0; while (s.phase === 'fight' && c++ < 7000) { s.step(1 / 30); if (c % 300 === 0) { s.skill('meteor', 5, 5); s.skill('ayaz'); s.skill('kalkan'); } } assert.equal(s.phase, 'won', 'bölüm ' + n); assert.ok(Number.isFinite(s.gold)); } });
/* --- tek canlı oyun, kartlar, yollar --- */
const win = s => { s.start(); s.finish(true); s.next(); };
test('kule yıkılınca oyun biter, kazanınca bölüm ilerler', () => { const s = new Sim(); s.build('p00', 'balista'); s.start(); s.finish(true); assert.equal(s.level, 2); s.next(); s.start(); s.hp = 0; s.step(1 / 60); assert.equal(s.phase, 'lost'); assert.equal(s.level, 2); });
test('en az 20 kart vardır, hepsinin en az 2 seviyesi vardır', () => { assert.ok(Object.keys(CARDS).length >= 20); for (const k in CARDS) assert.ok(cardMax(k) >= 2, k); });
test('kart seçimi her 3 bölümde bir gelir ve seçilmeden bölüm başlamaz', () => { const s = new Sim(); for (let n = 1; n <= 9; n++) { win(s); assert.equal(!!s.offer, n % CARD_EVERY === 0, 'bölüm ' + n); if (s.offer) { assert.equal(s.offer.ids.length, OFFER); assert.ok(OFFER <= 3); assert.equal(new Set(s.offer.ids).size, OFFER); s.start(); assert.equal(s.phase, 'build'); s.pick(0); } } });
test('her kart yalnız bir kez yenilenir', () => { const s = new Sim(); for (let i = 0; i < 3; i++) win(s); const old = s.offer.ids[1]; assert.ok(s.reroll(1)); assert.notEqual(s.offer.ids[1], old); assert.equal(s.reroll(1), false); assert.ok(s.reroll(0)); });
test('aynı kart seviye atlar, son seviyeden sonra gelmez', () => { const s = new Sim(); for (const k in CARDS) if (k !== 'kelle') s.cards[k] = cardMax(k); for (let i = 1; i <= cardMax('kelle'); i++) { s.makeOffer(); assert.deepEqual(s.offer.ids, ['kelle']); s.pick(0); assert.equal(s.cards.kelle, i); } s.makeOffer(); assert.equal(s.offer, null); });
test('silah 3. seviyede yol ister, iki yol farklıdır', () => { for (const k in WEAPONS) { assert.ok(BRANCH[k].a && BRANCH[k].b, k); const get = p => { const s = new Sim(); s.gold = 1e6; s.level = 40; const slot = WEAPONS[k].kind === 'trap' ? 't00' : 'p00'; assert.ok(s.build(slot, k), k); s.upgrade(slot); assert.equal(s.upgrade(slot), false); assert.ok(s.upgrade(slot, p)); assert.equal(s.turrets.get(slot).lvl, PATH_LVL); return JSON.stringify(s.turrets.get(slot).st); }; assert.notEqual(get('a'), get('b'), k); } });
test('balistanın yolları: biri yalnız yere, biri yalnız havaya atar', () => { const f = p => { const s = new Sim(); s.gold = 1e6; s.build('p00', 'balista'); s.upgrade('p00'); s.upgrade('p00', p); return s.turrets.get('p00').st.air; }; assert.equal(f('a'), false); assert.equal(f('b'), 'only'); });
test('yarım kalan oyun kartlar, yollar ve bekleyen seçimle geri açılır', () => { const s = new Sim(); s.gold = 5000; for (let i = 0; i < 3; i++) win(s); s.build('p00', 'havan'); s.upgrade('p00'); s.upgrade('p00', 'a'); s.reroll(2); const c = new Sim(JSON.parse(JSON.stringify(s.save()))); assert.deepEqual(c.save(), s.save()); assert.equal(c.turrets.get('p00').path, 'a'); assert.deepEqual(c.plan.counts, s.plan.counts); });
test('derlemesiz sayfa (GitHub Pages) kurulu Three.js sürümünü kullanır', () => { const page = fs.readFileSync('index.html', 'utf8'), v = JSON.parse(fs.readFileSync('node_modules/three/package.json', 'utf8')).version; assert.ok(page.includes(`three@${v}/build/`)); assert.ok(page.indexOf('importmap') < page.indexOf('type="module"')); });
