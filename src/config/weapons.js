/* Silahlar. Her silahın bir hasar türü ve bir işi vardır; hiçbiri her düşmana yetmez.
   3. seviyede iki yoldan biri seçilir (a / b); yol, silahın çalışma biçimini değiştirir.
   Adlar ve açıklamalar src/i18n içindedir. */
export const DMG = { delici: '#e2d3b4', patlama: '#ff9a63', buz: '#8fdcff', elektrik: '#c5abff', isik: '#ffe48a', asit: '#a8e05a', su: '#64b0ff', buyu: '#74e2ff' };
export const MAX_LVL = 5, PATH_LVL = 3;
/* air: true = herkes, false = yalnız yerdekiler, 'only' = yalnız uçanlar */
export const WEAPONS = {
  balista: { kind: 'pad', type: 'delici', unlock: 1, cost: 100, range: 9.5, dmg: 20, rate: 1.2, air: true },
  civi: { kind: 'pad', type: 'delici', unlock: 1, cost: 130, range: 7.6, dmg: 6.5, rate: 5.5, air: true },
  havan: { kind: 'pad', type: 'patlama', unlock: 1, cost: 170, range: 12, dmg: 42, rate: .46, splash: 2.6, air: false },
  buz: { kind: 'pad', type: 'buz', unlock: 1, cost: 140, range: 7.4, dmg: 6, rate: .8, slow: .36, slowT: 1.7, air: true },
  testere: { kind: 'pad', type: 'delici', unlock: 3, cost: 190, range: 9, dmg: 26, rate: .62, saw: 13, air: false },
  gok: { kind: 'pad', type: 'patlama', unlock: 4, cost: 180, range: 13, dmg: 34, rate: 1.25, splash: 2.4, air: 'only' },
  yildirim: { kind: 'pad', type: 'elektrik', unlock: 6, cost: 240, range: 8.4, dmg: 22, rate: .8, chain: 3, air: true },
  fener: { kind: 'pad', type: 'buyu', unlock: 7, cost: 150, range: 9, dmg: 0, rate: 0, buff: .12, air: true },
  asit: { kind: 'pad', type: 'asit', unlock: 8, cost: 170, range: 9, dmg: 8, rate: .7, splash: 2, dot: 15, melt: .55, air: false },
  su: { kind: 'pad', type: 'su', unlock: 9, cost: 200, range: 8, dmg: 24, rate: .7, splash: 2.1, knock: 1.5, air: false },
  zipkin: { kind: 'pad', type: 'delici', unlock: 10, cost: 320, range: 14.5, dmg: 160, rate: .25, air: true },
  mercek: { kind: 'pad', type: 'isik', unlock: 11, cost: 320, range: 9, dmg: 24, rate: 1, beam: true, air: true },
  diken: { kind: 'trap', type: 'delici', unlock: 1, cost: 80, range: 1.9, dmg: 20, rate: .8, air: false },
  katran: { kind: 'trap', type: 'buyu', unlock: 2, cost: 90, range: 2.4, dmg: 0, rate: 2, slow: .45, slowT: 1.6, air: false },
  mayin: { kind: 'trap', type: 'patlama', unlock: 5, cost: 140, range: 2.8, dmg: 150, rate: .115, stun: .8, air: false },
};
/* mul çarpar, add ekler, set yazar */
export const BRANCH = {
  balista: { a: { mul: { dmg: 1.7 }, set: { air: false, cleave: .7 } }, b: { mul: { dmg: 1.7, range: 1.3 }, set: { air: 'only' } } },
  civi: { a: { set: { shred: .07, crack: 2 }, mul: { dmg: 1.15 } }, b: { set: { multi: 2, multiK: .6 } } },
  havan: { a: { mul: { dmg: .8 }, set: { fire: .2, fireT: 7 } }, b: { mul: { dmg: 2.35, rate: .8, splash: .75 } } },
  buz: { a: { set: { freeze: .17 }, mul: { slowT: 1.2 } }, b: { mul: { dmg: 5, slow: .75 } } },
  testere: { a: { set: { back: true } }, b: { mul: { dmg: 1.55, saw: .8, rate: .9 }, set: { wide: 1.9 } } },
  gok: { a: { mul: { rate: 1.7, dmg: .75, splash: 1.3 } }, b: { mul: { dmg: 2.7, rate: .8, splash: .5 }, set: { hobble: .5 } } },
  yildirim: { a: { add: { chain: 4 } }, b: { mul: { dmg: 3, range: 1.15 }, set: { chain: 0, stun: .5 } } },
  fener: { a: { mul: { buff: 2 } }, b: { mul: { range: 1.45 }, set: { mark: .18 } } },
  asit: { a: { mul: { dot: 1.5 }, set: { melt: 1 } }, b: { mul: { dot: .85 }, set: { pool: 5 } } },
  su: { a: { mul: { knock: 1.8, splash: 1.2 } }, b: { mul: { dmg: 2.2, splash: 1.25, knock: .2 } } },
  zipkin: { a: { set: { finish: 2.2 } }, b: { mul: { dmg: .8 }, set: { pierce: true } } },
  mercek: { a: { set: { heat: 2, heatK: 1.35 } }, b: { set: { prism: 2, prismK: .6 } } },
  diken: { a: { set: { venom: .55 } }, b: { mul: { dmg: 1.5, rate: .75 }, set: { stun: .55 } } },
  katran: { a: { set: { burn: 11, tarK: 1.8 } }, b: { add: { slow: .16 }, mul: { range: 1.3, slowT: 1.6 } } },
  mayin: { a: { mul: { rate: 2.1, dmg: .8 } }, b: { mul: { range: 1.6, dmg: 1.1 }, set: { stun: 2 } } },
};
const DMG_MUL = [1, 1.62, 2.6, 4.1, 6.5], UP_COST = [0, .9, 1.6, 2.8, 4.8];
export function wStats(type, lvl, path) {
  const w = WEAPONS[type], i = lvl - 1, k = DMG_MUL[i];
  const s = {
    dmg: w.dmg * k, rate: w.rate * (1 + .07 * i), range: w.range * (1 + (w.kind === 'trap' ? .03 : .045) * i), splash: (w.splash || 0) * (1 + .07 * i), air: w.air, saw: w.saw || 0,
    slow: w.slow ? w.slow + .045 * i : 0, slowT: w.slowT || 0, chain: w.chain ? w.chain + (i >> 1) : 0, dot: (w.dot || 0) * k, melt: w.melt ? w.melt + .08 * i : 0, knock: w.knock ? w.knock + .2 * i : 0, buff: w.buff ? w.buff + .04 * i : 0, stun: w.stun || 0,
  };
  const b = path && lvl >= PATH_LVL && BRANCH[type][path];
  if (b) { for (const q in b.mul) s[q] *= b.mul[q]; for (const q in b.add) s[q] += b.add[q]; Object.assign(s, b.set); if (s.burn) s.burn *= k; if (s.stun && lvl > 3) s.stun *= 1 + .12 * (lvl - 3); }
  return s;
}
export const upCost = (type, lvl, k = 1) => lvl >= MAX_LVL ? null : Math.round(WEAPONS[type].cost * UP_COST[lvl] * k / 5) * 5;
/** Aynı silahtan her fazladan kopya %20 pahalıdır: tek silaha yığılmak pahalıya patlar. */
export const buildCost = (type, have, step = .2, k = 1) => Math.round(WEAPONS[type].cost * (1 + step * have) * k / 5) * 5;
