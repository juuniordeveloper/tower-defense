/* Silahlar. Her silahın bir hasar türü ve bir işi vardır; hiçbiri her düşmana yetmez. */
export const DMG = {
  delici: { name: 'Delici', color: '#d9c9a8' },
  patlama: { name: 'Patlama', color: '#ff9a5c' },
  buz: { name: 'Buz', color: '#8fdcff' },
  elektrik: { name: 'Elektrik', color: '#c3a8ff' },
  isik: { name: 'Işık', color: '#ffe48a' },
  asit: { name: 'Asit', color: '#a8e05a' },
  su: { name: 'Su', color: '#5aa8ff' },
  buyu: { name: 'Büyü', color: '#6fe0ff' },
};
export const MAX_LVL = 5;
/* air: true = herkes, false = yalnız yerdekiler, 'only' = yalnız uçanlar */
export const WEAPONS = {
  balista: { name: 'Balista', kind: 'pad', type: 'delici', unlock: 1, cost: 100, range: 9.5, dmg: 20, rate: 1.2, air: true, desc: 'Ucuz ve dengeli, havaya da atar.', good: 'Tek tek gelen zayıflar', perk: 'Oklar arkadaki düşmanı da deler' },
  civi: { name: 'Çivi Makinesi', kind: 'pad', type: 'delici', unlock: 1, cost: 130, range: 7.6, dmg: 6.5, rate: 5.5, air: true, desc: 'Çok hızlı, küçük vuruşlar. Zırha işlemez.', good: 'Kalkanları kırar', perk: 'Atış hızı yarı yarıya artar' },
  havan: { name: 'Havan', kind: 'pad', type: 'patlama', unlock: 1, cost: 170, range: 12, dmg: 42, rate: .46, splash: 2.6, air: false, desc: 'Uzağa ağır gülle atar. Uçanlara yetişemez.', good: 'Kalabalıklar ve kemikler', perk: 'Düştüğü yer 3 saniye yanar' },
  buz: { name: 'Buz Dikilitaşı', kind: 'pad', type: 'buz', unlock: 1, cost: 140, range: 7.4, dmg: 6, rate: .8, slow: .36, slowT: 1.7, air: true, desc: 'Çevresindeki herkesi yavaşlatır, az vurur.', good: 'Hızlılar ve sıçrayanlar', perk: 'Dalgalar bazen düşmanı dondurur' },
  gok: { name: 'Gök Avcısı', kind: 'pad', type: 'patlama', unlock: 4, cost: 180, range: 13, dmg: 34, rate: 1.25, splash: 2.4, air: 'only', desc: 'Yalnızca uçanlara patlayan mermi atar.', good: 'Bütün uçanlar', perk: 'Vurduğu uçanı yavaşlatır' },
  testere: { name: 'Testere Fırlatıcı', kind: 'pad', type: 'delici', unlock: 3, cost: 190, range: 9, dmg: 26, rate: .62, saw: 13, air: false, desc: 'Düz giden testere, yoluna çıkan herkesi keser.', good: 'Sürüler ve uzun sıralar', perk: 'Testere geri döner, iki kez keser' },
  yildirim: { name: 'Yıldırım Kulesi', kind: 'pad', type: 'elektrik', unlock: 6, cost: 240, range: 8.4, dmg: 22, rate: .8, chain: 3, air: true, desc: 'Düşmandan düşmana sıçrar, zırhı umursamaz.', good: 'Zırhlılar ve gruplar', perk: 'Üç düşmana daha sıçrar' },
  fener: { name: 'Rün Feneri', kind: 'pad', type: 'buyu', unlock: 7, cost: 150, range: 9, dmg: 0, rate: 0, buff: .12, air: true, desc: 'Görünmezleri açığa çıkarır, yakınındaki silahları güçlendirir.', good: 'Görünmez düşmanlar', perk: 'Güçlendirme iki katına çıkar' },
  asit: { name: 'Asit Kazanı', kind: 'pad', type: 'asit', unlock: 8, cost: 170, range: 9, dmg: 8, rate: .7, splash: 2, dot: 15, dotT: 4, melt: .55, air: false, desc: 'Zırhı eritir, iyileşmeyi durdurur, zamanla yakar.', good: 'Zırhlılar ve yenilenenler', perk: 'Zırhı tamamen eritir' },
  su: { name: 'Buhar Topu', kind: 'pad', type: 'su', unlock: 9, cost: 200, range: 8, dmg: 24, rate: .7, splash: 2.1, knock: 1.5, air: false, desc: 'Tazyikli suyla düşmanı geri iter.', good: 'Ateşten yaratıklar', perk: 'Daha uzağa iter' },
  zipkin: { name: 'Ağır Zıpkın', kind: 'pad', type: 'delici', unlock: 10, cost: 320, range: 14.5, dmg: 160, rate: .25, air: true, desc: 'Çok uzaktan tek ve dev bir vuruş.', good: 'Patronlar ve tehlikeli tekler', perk: 'Canı yarının altındakine iki kat vurur' },
  mercek: { name: 'Güneş Merceği', kind: 'pad', type: 'isik', unlock: 11, cost: 320, range: 9, dmg: 24, rate: 1, beam: true, air: true, desc: 'Aynı hedefe baktıkça ısınır. Kalabalıkta zaman kaybeder.', good: 'Zırhsız devler, hayaletler', perk: 'Işın iki kat hızlı ısınır' },
  diken: { name: 'Diken Tuzağı', kind: 'trap', type: 'delici', unlock: 1, cost: 80, range: 1.9, dmg: 20, rate: .8, air: false, desc: 'Üstünden geçenlere saplanır.', good: 'Zırhsız kalabalık', perk: 'Dikenler düşmanı da yavaşlatır' },
  katran: { name: 'Katran Çukuru', kind: 'trap', type: 'buyu', unlock: 2, cost: 90, range: 2.4, dmg: 0, rate: 2, slow: .45, slowT: 1.6, air: false, desc: 'Yavaşlatır. Katranlı düşman patlamadan %40 fazla hasar alır.', good: 'Havanla birlikte', perk: 'Katran çok daha uzun yapışır' },
  mayin: { name: 'Rün Mayını', kind: 'trap', type: 'patlama', unlock: 5, cost: 140, range: 2.8, dmg: 150, rate: .115, air: false, desc: 'Basılınca patlar, sersemletir. Yer altındakine de işler.', good: 'Yer altından gelenler', perk: 'İki kat uzun sersemletir' },
};
const DMG_MUL = [1, 1.62, 2.6, 4.1, 6.5], UP_COST = [0, .9, 1.6, 2.8, 4.8];
export function wStats(type, lvl) {
  const w = WEAPONS[type], i = lvl - 1, five = lvl >= 5;
  return {
    dmg: w.dmg * DMG_MUL[i], rate: w.rate * (1 + .07 * i) * (five && type === 'civi' ? 1.5 : 1), range: w.range * (1 + (w.kind === 'trap' ? .03 : .045) * i), splash: (w.splash || 0) * (1 + .07 * i),
    slow: w.slow ? w.slow + .045 * i : 0, slowT: (w.slowT || 0) * (five && type === 'katran' ? 2 : 1), chain: w.chain ? w.chain + (i >> 1) + (five ? 3 : 0) : 0,
    dot: (w.dot || 0) * DMG_MUL[i], melt: w.melt ? (five ? 1 : w.melt + .08 * i) : 0, knock: w.knock ? w.knock + .2 * i + (five ? .8 : 0) : 0, buff: w.buff ? (w.buff + .04 * i) * (five ? 2 : 1) : 0,
  };
}
export const upCost = (type, lvl) => lvl >= MAX_LVL ? null : Math.round(WEAPONS[type].cost * UP_COST[lvl] / 5) * 5;
/** Aynı silahtan her fazladan kopya %20 pahalıdır: tek silaha yığılmak pahalıya patlar. */
export const buildCost = (type, have) => Math.round(WEAPONS[type].cost * (1 + .2 * have) / 5) * 5;
