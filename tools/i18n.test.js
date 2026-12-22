/* Altı dilin hepsi eksiksiz mi? Eksik metin, eksik yer tutucu veya oyunda karşılığı olmayan anahtar kalmasın. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENEMIES } from '../src/config/enemies.js';
import { WEAPONS, DMG } from '../src/config/weapons.js';
import { CARDS } from '../src/config/cards.js';
import { PATHS } from '../src/config/paths.js';
const LANGS = ['tr', 'en', 'es', 'fr', 'ru', 'zh'], D = {}; for (const l of LANGS) D[l] = (await import(`../src/i18n/${l}.js`)).default;
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? flat(v, p + k + '.') : [[p + k, v]]), holes = s => [...new Set(s.match(/\{\d\}/g) || [])].sort().join('');
const ref = new Map(flat(D.tr));
for (const l of LANGS) test('sözlük: ' + l, () => { const m = new Map(flat(D[l])); assert.deepEqual([...m.keys()].sort(), [...ref.keys()].sort()); for (const [k, v] of m) { assert.ok(v.trim(), k); assert.equal(holes(v), holes(ref.get(k)), k); } });
test('her düşmanın, silahın, kartın ve yolun metni vardır', () => { const d = D.tr; for (const k in ENEMIES) assert.equal(d.enemy[k]?.length, 2, k); for (const k in WEAPONS) assert.equal(d.weapon[k]?.length, 7, k); for (const k in DMG) assert.ok(d.dmg[k], k); assert.equal(d.path.length, PATHS.length); for (const k in CARDS) { assert.equal(d.card[k]?.length, 2, k); const n = (holes(d.card[k][1]).match(/\d/g) || []).length; assert.ok(CARDS[k].v.every(v => v.length >= n), k); } });
test('kodda kullanılan her anahtar sözlükte vardır', () => { for (const f of ['src/game.js', 'src/ui/ui.js', 'src/ui/screens.js', 'src/render/feedback.js']) for (const [, k] of fs.readFileSync(f, 'utf8').matchAll(/\bt\('([a-zA-Z0-9]+)'\s*[,)]/g)) assert.ok(D.tr.ui[k] || k === 'h' || k === 'l', f + ': ' + k); });
test('Çince yazı tipi sözlükle birlikte yenilenmiştir', () => { assert.ok(fs.existsSync('src/assets/fonts/noto-serif-sc-900-oyun.woff2') && fs.existsSync('src/assets/fonts/noto-sans-sc-500-oyun.woff2')); });
