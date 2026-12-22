/* Kartlar. Her 3 bölümde bir üç kart gelir; aynı kart yeniden seçilirse seviyesi artar.
   v: seviye başına değerler; kart metnindeki {0}, {1} yerlerine yazılır (yüzdeler tam sayıdır)
   need: kartın gelmesi için bu silahlardan birinin açılmış olması gerekir */
import { WEAPONS } from './weapons.js';

export const CARD_EVERY = 3, OFFER = 3;
export const TIERS = ['sade', 'nadir', 'efsane'];
export const CARDS = {
  /* hasar türleri */
  keskin: { tier: 0, v: [[25], [50], [80]], fx: (m, [a]) => m.type.delici += a / 100 },
  barut: { tier: 0, v: [[25], [50], [80]], fx: (m, [a]) => m.type.patlama += a / 100 },
  ayaz: { tier: 0, v: [[30, 6], [60, 12]], fx: (m, [a, b]) => { m.slowT += a / 100; m.slow += b / 100; } },
  firtina: { tier: 1, need: ['yildirim'], v: [[1, 15], [2, 30], [3, 50]], fx: (m, [a, b]) => { m.chain += a; m.type.elektrik += b / 100; } },
  kezzap: { tier: 0, need: ['asit'], v: [[35], [70], [110]], fx: (m, [a]) => m.type.asit += a / 100 },
  gunes: { tier: 1, need: ['mercek'], v: [[30, 25], [60, 50]], fx: (m, [a, b]) => { m.heat += a / 100; m.type.isik += b / 100; } },
  basinc: { tier: 0, need: ['su'], v: [[30, 25], [60, 50]], fx: (m, [a, b]) => { m.type.su += a / 100; m.knock += b / 100; } },
  kristal: { tier: 0, v: [[70], [140], [230]], fx: (m, [a]) => m.core += a / 100 },
  /* para */
  faiz: { tier: 1, v: [[8], [13], [18]], fx: (m, [a]) => m.interest += a / 100 },
  kelle: { tier: 0, v: [[12], [22], [34]], fx: (m, [a]) => m.bounty += a / 100 },
  tuzakci: { tier: 0, v: [[35, 20], [60, 40]], fx: (m, [a, b]) => { m.trapCost -= a / 100; m.trap += b / 100; } },
  toptanci: { tier: 1, v: [[10], [0]], fx: (m, [a]) => m.dup = a / 100 },
  demirci: { tier: 1, v: [[12], [22]], fx: (m, [a]) => m.upCost -= a / 100 },
  hazine: { tier: 2, v: [[20], [35]], fx: (m, [a]) => m.hoard += a / 100 },
  /* bütün silahlar */
  kartal: { tier: 0, v: [[8], [15], [22]], fx: (m, [a]) => m.range += a / 100 },
  seri: { tier: 1, v: [[10], [19], [28]], fx: (m, [a]) => m.rate += a / 100 },
  pusu: { tier: 0, v: [[50], [100], [160]], fx: (m, [a]) => m.ambush += a / 100 },
  cellat: { tier: 2, v: [[8], [13], [18]], fx: (m, [a]) => m.exec += a / 100 },
  kirilgan: { tier: 1, v: [[16], [30]], fx: (m, [a]) => m.shatter += a / 100 },
  balyoz: { tier: 0, v: [[2], [4]], fx: (m, [a]) => m.breaker = a },
  delgec: { tier: 1, v: [[35], [65]], fx: (m, [a]) => m.pierce += a / 100 },
  devavcisi: { tier: 0, v: [[25], [50], [80]], fx: (m, [a]) => m.giant += a / 100 },
  yalniz: { tier: 1, v: [[30], [55]], fx: (m, [a]) => m.lone += a / 100 },
  suru: { tier: 1, v: [[7, 28], [11, 44]], fx: (m, [a, b]) => { m.pack += a / 100; m.packMax += b / 100; } },
  /* zincirleme etkiler */
  ceset: { tier: 2, v: [[14, 25], [24, 35]], fx: (m, [a, b]) => { m.burst += a / 100; m.burstDmg += b / 100; } },
  yanardag: { tier: 1, v: [[40, 40], [80, 90]], fx: (m, [a, b]) => { m.zoneT += a / 100; m.zone += b / 100; } },
  camtop: { tier: 2, v: [[35, 30], [65, 45]], fx: (m, [a, b]) => { m.all += a / 100; m.hp *= 1 - b / 100; } },
  /* kule ve büyüler */
  taskalp: { tier: 0, v: [[30], [65], [110]], fx: (m, [a]) => m.hp *= 1 + a / 100 },
  cansuyu: { tier: 1, v: [[1], [2]], fx: (m, [a]) => m.siphon += a / 1000 },
  kadimsoz: { tier: 0, v: [[15], [28]], fx: (m, [a]) => m.cd -= a / 100 },
  yagmur: { tier: 1, v: [[1], [2], [3]], fx: (m, [a]) => m.meteors += a },
  sonnefes: { tier: 2, v: [[30], [60]], fx: (m, [a]) => m.last = a / 100 },
};
export const cardMax = id => CARDS[id].v.length;
/** Eldeki kartların toplam etkisi. Kurallar yalnızca bu nesneye bakar. */
export function modsOf(cards) {
  const m = { type: Object.fromEntries(['delici', 'patlama', 'buz', 'elektrik', 'isik', 'asit', 'su', 'buyu'].map(k => [k, 1])), all: 1, range: 1, rate: 1, slow: 0, slowT: 1, chain: 0, heat: 1, knock: 1, core: 1, trap: 1, zone: 1, zoneT: 1,
    ambush: 1, shatter: 1, giant: 1, exec: 0, breaker: 1, pierce: 0, lone: 0, pack: 0, packMax: 0, burst: 0, burstDmg: 0, hoard: 0, interest: 0, bounty: 1, trapCost: 1, upCost: 1, dup: .2, hp: 1, siphon: 0, cd: 1, meteors: 0, last: 0 };
  for (const id in cards) CARDS[id].fx(m, CARDS[id].v[cards[id] - 1]); return m;
}
/** Bir kart çeker: eldeki en üst seviyedekiler ve henüz işe yaramayacaklar gelmez, nadirler seyrektir. */
export function drawCard(cards, level, rnd, skip = []) {
  const pool = Object.keys(CARDS).filter(id => !skip.includes(id) && (cards[id] || 0) < cardMax(id) && (!CARDS[id].need || CARDS[id].need.some(w => WEAPONS[w].unlock <= level)));
  const W = [10, 5 + level * .1, 1.6 + level * .08], w = id => W[CARDS[id].tier] * (cards[id] ? 1.5 : 1); let r = rnd() * pool.reduce((a, id) => a + w(id), 0);
  for (const id of pool) if ((r -= w(id)) <= 0) return id; return pool[pool.length - 1];
}
