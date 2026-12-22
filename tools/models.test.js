/* Her düşmanın ve silahın modeli kurulabiliyor mu, sürüler için yeterince hafif mi? */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURE } from '../src/render/models/creatures.js';
import { weaponGeo } from '../src/render/models/weapons.js';
import { ENEMIES } from '../src/config/enemies.js';
import { WEAPONS } from '../src/config/weapons.js';
import { CARDS } from '../src/config/cards.js';
import { EMBLEM, CARD_ART } from '../src/render/models/emblems.js';
const ok = g => { const a = g.attributes.position.array; assert.ok(a.length > 0); for (const v of a) assert.ok(Number.isFinite(v)); return g.index ? g.index.count / 3 : a.length / 9; };
for (const k in ENEMIES) test('düşman: ' + k, t => { const n = ok(CREATURE[k]()); t.diagnostic(k + ' ' + n + ' üçgen'); assert.ok(n < (ENEMIES[k].boss ? 11500 : k === 'bocek' ? 500 : 8500), k + ' çok ağır: ' + n); });
for (const k in WEAPONS) test('silah: ' + k, () => { for (const [l, p] of [[1], [3, 'a'], [5, 'a'], [3, 'b'], [5, 'b']]) { const g = weaponGeo(k, l, p); ok(g.base); ok(g.head); } });
for (const k in CARDS) test('kart resmi: ' + k, () => { if (!CARD_ART[k]) ok(EMBLEM[k]().bake()); });
