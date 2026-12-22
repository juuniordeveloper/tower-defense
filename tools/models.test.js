/* Her düşmanın ve silahın modeli kurulabiliyor mu, sürüler için yeterince hafif mi? */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURE } from '../src/render/models/creatures.js';
import { weaponGeo } from '../src/render/models/weapons.js';
import { ENEMIES } from '../src/config/enemies.js';
import { WEAPONS } from '../src/config/weapons.js';
const ok = g => { const a = g.attributes.position.array; assert.ok(a.length > 0); for (const v of a) assert.ok(Number.isFinite(v)); return a.length / 9; };
for (const k in ENEMIES) test('düşman: ' + k, t => { const n = ok(CREATURE[k]()); t.diagnostic(k + ' ' + n + ' üçgen'); assert.ok(n < (ENEMIES[k].boss ? 7000 : k === 'bocek' ? 400 : 3500), k + ' çok ağır: ' + n); });
for (const k in WEAPONS) test('silah: ' + k, () => { for (const l of [1, 3, 5]) { const g = weaponGeo(k, l); ok(g.base); ok(g.head); } });
