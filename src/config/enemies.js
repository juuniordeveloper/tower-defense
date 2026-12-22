/* Düşmanlar.
   res: hasar türü çarpanı (0 = işlemez, 1'den küçük = dirençli, büyük = zayıf)
   armor: her vuruştan düşülen miktar · shield: tamamen yutulan vuruş sayısı · cost: dalga bütçesindeki tehdit payı */
/* CROWD: aynı tehdidi daha çok sayıda düşmana böler. Büyüdükçe kalabalık artar, tek düşman zayıflar. */
export const CROWD = 1.75;
const E = (name, o) => { const k = o.boss ? 1 : CROWD; return { name, h: 1, armor: 0, mass: 1, res: {}, ...o, gap: (o.gap ?? 1) / k, hp: Math.round(o.hp / k), dmg: o.dmg / k, armor: (o.armor || 0) / (o.boss ? 1 : 1.35), cost: (o.cost || 0) / k }; };
export const ENEMIES = {
  bocek: E('Kor Böceği', { hp: 16, spd: 3.1, dmg: 2, gold: 2, cost: 15, gap: .2, h: .35, mass: .5, res: { patlama: 1.5, isik: .4 }, note: 'Yüzlercesi birden gelir. Tek tek vuran silahlar yetişemez.' }),
  cin: E('Kor Cini', { hp: 48, spd: 2.5, dmg: 5, gold: 5, cost: 44, gap: .5, h: .7, res: { su: 1.6 }, note: 'Sıradan asker, kalabalık gelir.' }),
  tazi: E('Cehennem Tazısı', { hp: 40, spd: 4.6, dmg: 6, gold: 6, cost: 52, gap: .45, h: .6, res: { su: 1.6, buz: 1.3 }, note: 'Çok hızlı koşar. Yavaşlatmazsan geçer.' }),
  golem: E('Lav Golemi', { hp: 270, spd: 1.35, dmg: 24, gold: 22, cost: 225, gap: 1.9, h: 1.3, armor: 5, mass: 3, res: { su: 1.6, patlama: .8 }, note: 'Yavaş, dayanıklı ve hafif zırhlı.' }),
  yarasa: E('Kül Yarasası', { hp: 46, spd: 3, dmg: 6, gold: 7, cost: 62, gap: .5, h: .1, fly: 3, res: { elektrik: 1.3 }, note: 'Uçar. Yer silahları ve tuzaklar işlemez.' }),
  topak: E('Magma Topağı', { hp: 130, spd: 1.8, dmg: 10, gold: 9, cost: 165, gap: 1.2, h: .7, mass: 1.5, res: { su: 1.7, delici: .7 }, split: 'topakcik', note: 'Ölünce ikiye bölünür.' }),
  topakcik: E('Topakçık', { hp: 42, spd: 2.7, dmg: 4, gold: 3, cost: 0, h: .4, mass: .6, res: { su: 1.7 }, minor: true, note: 'Magma Topağının parçası.' }),
  kalkanli: E('Kalkan Taşıyıcı', { hp: 100, spd: 2, dmg: 9, gold: 12, cost: 150, gap: 1, h: 1, shield: 10, note: 'Kalkanı ilk vuruşları tamamen yutar. Vuruşun gücü değil sayısı önemlidir.' }),
  iskelet: E('Kemik Savaşçı', { hp: 70, spd: 2.3, dmg: 8, gold: 9, cost: 105, gap: .7, h: .9, res: { delici: .5, patlama: 1.6 }, revive: ['patlama', 'isik'], note: 'Bir kez dirilir. Patlama veya ışıkla ölürse kalkamaz.' }),
  hayalet: E('Kül Hayaleti', { hp: 85, spd: 2.4, dmg: 9, gold: 12, cost: 125, gap: .9, h: 1, stealth: true, res: { delici: .5, isik: 1.8 }, note: 'Görünmez. Rün Feneri olmadan silahlar nişan alamaz.' }),
  sovalye: E('Obsidyen Şövalye', { hp: 180, spd: 1.9, dmg: 15, gold: 18, cost: 235, gap: 1.2, h: 1.1, armor: 16, mass: 2, res: { isik: .6, asit: 1.4 }, note: 'Kalın zırh küçük vuruşları yutar. Asit zırhı eritir.' }),
  saman: E('Magma Şamanı', { hp: 130, spd: 1.8, dmg: 6, gold: 20, cost: 190, gap: 2.4, h: 1.1, heal: .09, note: 'Yanındakileri iyileştirir. Önce onu indir.' }),
  semender: E('Ateş Semenderi', { hp: 95, spd: 3.4, dmg: 9, gold: 11, cost: 130, gap: .7, h: .5, noslow: true, res: { buz: .2, su: 2, asit: .7 }, note: 'Yavaşlatılamaz. Suya dayanamaz.' }),
  trol: E('Lav Trolü', { hp: 390, spd: 1.55, dmg: 28, gold: 32, cost: 430, gap: 2.4, h: 1.5, mass: 3, regen: .035, res: { asit: 1.5 }, note: 'Canı sürekli yenilenir. Asit bunu durdurur.' }),
  berserk: E('Kor Çılgını', { hp: 190, spd: 1.9, dmg: 18, gold: 17, cost: 215, gap: 1.2, h: 1.1, mass: 1.5, enrage: true, res: { buz: 1.3 }, note: 'Canı yarıya inince iki kat hızlanır.' }),
  bombaci: E('Fitilli Bombacı', { hp: 110, spd: 2.7, dmg: 45, gold: 14, cost: 155, gap: 1.1, h: .8, emp: true, res: { patlama: .4, su: 1.6 }, note: 'Ölünce yakındaki silahları susturur. Suyla ölürse fitili söner.' }),
  aynaci: E('Ayna Golemi', { hp: 300, spd: 1.5, dmg: 24, gold: 27, cost: 330, gap: 2, h: 1.3, mass: 3, res: { isik: 0, elektrik: .25, patlama: 1.5, delici: 1.2 }, note: 'Işık hiç işlemez, elektriği yansıtır. Kırılgandır.' }),
  sicrayan: E('Köz Sıçrayanı', { hp: 90, spd: 2.2, dmg: 9, gold: 13, cost: 150, gap: .9, h: .8, blink: 4.5, res: { delici: .8, buz: 1.4 }, note: 'Birkaç saniyede bir ileri ışınlanır. Yavaşlarsa yapamaz.' }),
  davulcu: E('Savaş Davulcusu', { hp: 170, spd: 2, dmg: 8, gold: 21, cost: 205, gap: 3, h: 1.1, haste: 1.4, note: 'Çevresindekileri hızlandırır.' }),
  sahin: E('Kor Şahini', { hp: 60, spd: 5, dmg: 9, gold: 9, cost: 95, gap: .5, h: .1, fly: 3.4, res: { buz: 1.4 }, note: 'Çok hızlı uçar.' }),
  ejder: E('Ateş Ejderi', { hp: 460, spd: 1.8, dmg: 28, gold: 42, cost: 520, gap: 3, h: .2, fly: 3.6, mass: 3, armor: 6, note: 'Uçan, zırhlı ağır düşman.' }),
  kostebek: E('Magma Solucanı', { hp: 170, spd: 2.1, dmg: 16, gold: 18, cost: 230, gap: 1.4, h: .8, burrow: [3.6, 2.8], mass: 2, res: { elektrik: .5, patlama: 1.3 }, note: 'Yer altına dalar. Alttayken yalnızca mayın işler.' }),
  buyucu: E('Kalkan Büyücüsü', { hp: 150, spd: 1.8, dmg: 6, gold: 23, cost: 220, gap: 3, h: 1.1, ward: 4, note: 'Yakınındakilere kalkan verir.' }),
  mancinik: E('Kuşatma Arabası', { hp: 380, spd: 1.3, dmg: 34, gold: 34, cost: 400, gap: 3, h: 1.1, armor: 12, mass: 4, siege: 11, res: { asit: 1.5, patlama: 1.3, elektrik: .6 }, note: 'Kuleye yaklaşmadan uzaktan taş atar.' }),
  cagirici: E('Ateş Çağırıcı', { hp: 190, spd: 1.6, dmg: 6, gold: 26, cost: 290, gap: 3.4, h: 1.2, summon: ['bocek', 3, 4], note: 'Durmadan Kor Böceği çağırır.' }),
  anka: E('Anka', { hp: 260, spd: 2.4, dmg: 22, gold: 34, cost: 420, gap: 2, h: .2, fly: 3.4, mass: 2, revive: ['su', 'buz'], res: { buz: 1.5, patlama: .8 }, note: 'Uçar ve küllerinden doğar. Buzla ölürse doğamaz.' }),
  lord: E('Volkan Lordu', { boss: true, hp: 2300, spd: .95, dmg: 80, gold: 200, cost: 0, h: 2.6, armor: 5, mass: 20, roar: 11, res: { su: 1.4 }, note: 'Kükreyince yakındaki silahları susturur.' }),
  kralice: E('Kor Kraliçesi', { boss: true, hp: 2900, spd: 1, dmg: 70, gold: 260, cost: 0, h: 1.8, mass: 20, summon: ['bocek', 5, 2.8], res: { patlama: .7, asit: 1.4 }, note: 'Yürüdükçe böcek doğurur.' }),
  kadim: E('Kadim Ejder', { boss: true, hp: 2700, spd: 1, dmg: 80, gold: 320, cost: 0, h: .6, fly: 4.4, mass: 20, armor: 8, summon: ['yarasa', 2, 5], roar: 14, note: 'Uçan patron. Yer silahlarını boşver.' }),
  dev: E('Obsidyen Dev', { boss: true, hp: 3500, spd: .85, dmg: 95, gold: 400, cost: 0, h: 2.6, mass: 20, armor: 15, shield: 16, reward: 12, res: { isik: 0, asit: 1.5 }, note: 'Zırhı çok kalın, kalkanı 12 saniyede bir yenilenir.' }),
  kiyamet: E('Kıyamet Lordu', { boss: true, hp: 2700, spd: .78, dmg: 90, gold: 600, cost: 0, h: 2.8, mass: 20, armor: 12, roar: 13, phase: 8, note: 'Her 8 saniyede bir başka hasar türlerine bağışık olur.' }),
};
/** Kıyamet Lordu'nun sırayla bağışık olduğu türler */
export const PHASES = [['delici', 'asit'], ['patlama', 'su'], ['isik', 'elektrik', 'buz']];
