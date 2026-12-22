'use strict';
/* ---------- Oyun verileri: yollar, yuvalar, silahlar, düşmanlar, bölüm planı ---------- */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rngFrom(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const ROUND_TIME = 180;      // her bölüm 3 dakika
const FINAL_LEVEL = 20;      // zaferden sonra sonsuz mod açılır
const START_GOLD = 330;

/* --- Yollar: aynı kıvrımın dört yöne dönmüş, hafifçe bozulmuş hâlleri --- */
const BASE_PTS = [[-41, -3], [-31, 1], [-25.5, 8], [-18, 8.6], [-16.6, .5], [-20, -8], [-12, -10], [-9.2, -3.2], [-4.4, -.7]];
const PATH_DEF = [
  { name: 'Batı Geçidi', open: 1, turn: 0, jit: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]] },
  { name: 'Doğu Geçidi', open: 3, turn: 2, jit: [[0, 3], [-1, 1], [0, .6], [0, 1], [-.6, 0], [1, -.6], [0, .8], [0, 0], [0, 0]] },
  { name: 'Kuzey Yarığı', open: 6, turn: 1, jit: [[0, -2], [1, 0], [0, 1], [.6, 0], [0, .6], [-1, 0], [0, -.4], [0, 0], [0, 0]] },
  { name: 'Güney Çukuru', open: 10, turn: 3, jit: [[0, 2], [0, -1], [1, 0], [-.5, .5], [0, 0], [0, 1], [.5, 0], [0, 0], [0, 0]] },
];
const turnPt = ([x, z], k) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, z]; };

function makePath(pts) {
  const raw = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 30; j++) {
    const t = j / 30, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    raw.push([f(0), f(1)]);
  }
  raw.push(pts[pts.length - 1].slice());
  const step = .25, out = [raw[0]]; let carry = 0;
  for (let i = 1; i < raw.length; i++) {
    let [ax, az] = raw[i - 1]; const [bx, bz] = raw[i]; let L = Math.hypot(bx - ax, bz - az), at = step - carry;
    while (at <= L) { out.push([lerp(ax, bx, at / L), lerp(az, bz, at / L)]); at += step; }
    carry = L - (at - step);
  }
  const len = (out.length - 1) * step;
  return {
    pts: out, len,
    at(d, o = {}) {
      const u = clamp(d, 0, len - .001) / step, i = Math.min(out.length - 2, u | 0), f = u - i, a = out[i], b = out[i + 1];
      const i2 = Math.min(out.length - 1, i + 3), i0 = Math.max(0, i - 2);
      const dx = out[i2][0] - out[i0][0], dz = out[i2][1] - out[i0][1], n = Math.hypot(dx, dz) || 1;
      o.x = lerp(a[0], b[0], f); o.z = lerp(a[1], b[1], f); o.dx = dx / n; o.dz = dz / n; return o;
    }
  };
}
const PATHS = PATH_DEF.map(def => {
  const pts = BASE_PTS.map((p, i) => { const q = turnPt(p, def.turn); return [q[0] + def.jit[i][0], q[1] + def.jit[i][1]]; });
  const p = makePath(pts), s = pts[0], e = pts[pts.length - 1], n = pts.length - 1;
  p.air = makePath(pts.map((q, i) => [lerp(q[0], lerp(s[0], e[0], i / n), .62), lerp(q[1], lerp(s[1], e[1], i / n), .62)]));
  p.name = def.name; p.open = def.open; return p;
});
/* yol zemininin yüksekliği: kuleye yaklaştıkça yükselir */
const pathY = (x, z) => 1.3 + .95 * (1 - smooth(5, 12, Math.hypot(x, z)));

/* --- Yuvalar --- */
const PAD_LOCAL = [[-21.4, 4], [-14, -5.7], [-21.8, 12.5], [-13, 4.6], [-24.6, -5.2], [-15.4, -13.6], [-31, 7.6]];
const SLOTS = [];
PATH_DEF.forEach((def, pi) => {
  PAD_LOCAL.forEach((p, i) => { const [x, z] = turnPt(p, def.turn); SLOTS.push({ id: `p${pi}${i}`, kind: 'pad', path: pi, x, z }); });
  [.36, .6, .82].forEach((f, i) => { const q = PATHS[pi].at(PATHS[pi].len * f); SLOTS.push({ id: `t${pi}${i}`, kind: 'trap', path: pi, x: q.x, z: q.z, dx: q.dx, dz: q.dz }); });
});
[[-6, 6], [6, -6], [-6, -6], [6, 6]].forEach(([x, z], i) => SLOTS.push({ id: `c${i}`, kind: 'pad', path: -1, x, z }));
for (const s of SLOTS) s.y = s.kind === 'trap' ? pathY(s.x, s.z) : (s.path < 0 ? 2.75 : 2.05);
const SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s]));

/* --- Silahlar --- */
const MAX_LVL = 5;
const WEAPONS = {
  balista: { name: 'Balista', kind: 'pad', cost: 100, range: 9.5, dmg: 19, rate: 1.25, phys: true, air: true, desc: 'Hızlı ve ucuz. Tek hedefe ok atar, havadakileri de vurur.', perk: 'Oklar arkadaki düşmanı da deler' },
  havan: { name: 'Havan', kind: 'pad', cost: 170, range: 11.5, dmg: 36, rate: .48, splash: 2.7, phys: true, air: false, desc: 'Uzak menzilli patlayıcı gülle. Kalabalığı dağıtır, uçanlara yetişemez.', perk: 'Düştüğü yer 3 saniye yanar' },
  buz: { name: 'Buz Dikilitaşı', kind: 'pad', cost: 140, range: 7.2, dmg: 7, rate: .8, slow: .38, slowT: 1.7, air: true, desc: 'Çevresindeki herkesi yavaşlatan soğuk dalgalar yayar.', perk: 'Dalgalar bazen düşmanı dondurur' },
  yildirim: { name: 'Yıldırım Kulesi', kind: 'pad', cost: 230, range: 8.6, dmg: 30, rate: .8, chain: 3, air: true, desc: 'Düşmandan düşmana sıçrar. Zırhı umursamaz.', perk: 'Üç düşmana daha sıçrar' },
  mercek: { name: 'Güneş Merceği', kind: 'pad', cost: 320, range: 10, dmg: 34, rate: 1, beam: true, air: true, desc: 'Aynı hedefe baktıkça ısınan ışın. Dev düşmanların korkulu rüyası.', perk: 'Işın iki kat hızlı ısınır' },
  diken: { name: 'Diken Tuzağı', kind: 'trap', cost: 80, range: 1.9, dmg: 20, rate: .8, phys: true, air: false, desc: 'Yolun içine kurulur, üstünden geçenlere saplanır.', perk: 'Dikenler düşmanı da yavaşlatır' },
  mayin: { name: 'Rün Mayını', kind: 'trap', cost: 130, range: 2.8, dmg: 130, rate: .115, phys: false, air: false, desc: 'Üstüne basılınca patlar ve sersemletir, sonra kendini yeniden doldurur.', perk: 'İki kat uzun sersemletir' },
};
const DMG_MUL = [1, 1.62, 2.6, 4.1, 6.5], UP_COST = [0, .9, 1.6, 2.8, 4.8];
function wStats(type, lvl) {
  const w = WEAPONS[type], i = lvl - 1;
  return {
    dmg: w.dmg * DMG_MUL[i], rate: w.rate * (1 + .07 * i), range: w.range * (w.kind === 'trap' ? 1 + .03 * i : 1 + .045 * i),
    splash: (w.splash || 0) * (1 + .07 * i), slow: w.slow ? w.slow + .05 * i : 0, slowT: w.slowT || 0,
    chain: w.chain ? w.chain + (i >> 1) + (lvl >= 5 ? 3 : 0) : 0,
  };
}
const upCost = (type, lvl) => lvl >= MAX_LVL ? null : Math.round(WEAPONS[type].cost * UP_COST[lvl] / 5) * 5;

/* --- Kule geliştirmeleri --- */
const TOWER_UPS = {
  sur: { name: 'Surlar', desc: 'Kulenin dayanıklılığını artırır', cost: 140, grow: 1.5, max: 12 },
  kristal: { name: 'Kristal', desc: 'Kulenin kendi büyü atışını güçlendirir', cost: 120, grow: 1.5, max: 12 },
  tapinak: { name: 'Tapınak', desc: 'Meteor, ayaz ve kalkan daha güçlü ve sık olur', cost: 160, grow: 1.55, max: 8 },
};
const towerUpCost = (k, l) => l >= TOWER_UPS[k].max ? null : Math.round(TOWER_UPS[k].cost * Math.pow(TOWER_UPS[k].grow, l) / 10) * 10;
const towerMaxHp = l => Math.round(600 * Math.pow(1.32, l));
const towerDmg = l => 16 * Math.pow(1.42, l);

/* --- Yetenekler --- */
const SKILLS = {
  meteor: { name: 'Meteor', cd: 26, aim: true, r: 3.8, desc: 'Seçtiğin yere düşer' },
  ayaz: { name: 'Ayaz', cd: 42, desc: 'Herkesi 5 saniye yavaşlatır' },
  kalkan: { name: 'Kalkan', cd: 55, desc: 'Kuleyi onarır, 5 saniye korur' },
};
const skillCd = (k, l) => SKILLS[k].cd * Math.pow(.95, l);
const meteorDmg = (l, n) => 150 * Math.pow(1.3, l) * Math.pow(1.1, n - 1);

/* --- Düşmanlar --- (hp, hız, kuleye vuruş/sn, ödül, bütçe maliyeti) */
const ENEMIES = {
  cin: { name: 'Kor Cini', hp: 46, spd: 2.5, dmg: 5, gold: 6, cost: 46, gap: .75, h: .7, from: 1, w: 10, note: 'Kalabalık gelir' },
  tazi: { name: 'Cehennem Tazısı', hp: 36, spd: 4.5, dmg: 5, gold: 7, cost: 50, gap: .55, h: .6, from: 2, w: 7, note: 'Çok hızlı' },
  golem: { name: 'Lav Golemi', hp: 240, spd: 1.35, dmg: 20, gold: 23, cost: 215, gap: 2.4, h: 1.3, phys: .2, from: 3, w: 6, note: 'Yavaş ama dayanıklı' },
  yarasa: { name: 'Kül Yarasası', hp: 42, spd: 3, dmg: 5, gold: 9, cost: 62, gap: .7, h: .1, fly: 3, from: 4, w: 6, note: 'Uçar, havan ve tuzak işlemez' },
  topak: { name: 'Magma Topağı', hp: 120, spd: 1.8, dmg: 9, gold: 10, cost: 165, gap: 1.6, h: .7, from: 5, w: 5, split: 'topakcik', note: 'Ölünce ikiye bölünür' },
  topakcik: { name: 'Topakçık', hp: 38, spd: 2.7, dmg: 4, gold: 4, cost: 0, gap: 1, h: .4, from: 999, w: 0 },
  sovalye: { name: 'Obsidyen Şövalye', hp: 160, spd: 1.95, dmg: 13, gold: 18, cost: 200, gap: 1.5, h: 1.1, phys: .55, from: 6, w: 6, note: 'Zırhlı: yıldırım ve mercek kullan' },
  saman: { name: 'Magma Şamanı', hp: 120, spd: 1.8, dmg: 6, gold: 21, cost: 210, gap: 3, h: 1.1, from: 7, w: 3, note: 'Yanındakileri iyileştirir' },
  ejder: { name: 'Ateş Ejderi', hp: 430, spd: 1.75, dmg: 24, gold: 46, cost: 520, gap: 3.4, h: .2, fly: 3.6, from: 9, w: 4, note: 'Uçan ağır düşman' },
  lord: { name: 'Volkan Lordu', hp: 1900, spd: .95, dmg: 70, gold: 260, cost: 0, gap: 6, h: 2.6, phys: .15, from: 999, w: 0, boss: true, note: 'Kükreyince silahları susturur' },
};

const hpMul = n => Math.pow(1.2, n - 1) * (n > 12 ? Math.pow(1.022, n - 12) : 1) * (n > FINAL_LEVEL ? Math.pow(1.05, n - FINAL_LEVEL) : 1);
const goldMul = n => 1 + .055 * (n - 1);
const levelBonus = n => 90 + 25 * n;
const openPaths = n => PATHS.map((p, i) => i).filter(i => PATHS[i].open <= n);

/* simülasyonla bulunan ince ayar: zorluk düzgün artsın */
const TRIM = { 10: .9, 11: 1.15, 13: 1.2, 17: .92, 18: .92, 19: 1.06, 20: .94 };
/* Bölüm planı: aynı bölüm her zaman aynı dalgaları getirir, böylece önizleme doğrudur */
function levelPlan(n) {
  const rnd = rngFrom(n * 97 + 13), paths = openPaths(n), spawns = [], bursts = Math.min(14, 8 + Math.floor(n / 3));
  const budget = 1950 * (1 + .30 * (n - 1) + .008 * (n - 1) ** 2) * (TRIM[n] || 1);
  const pool = Object.keys(ENEMIES).filter(k => ENEMIES[k].from <= n);
  const fresh = pool.find(k => ENEMIES[k].from === n);
  const pick = () => { let tot = 0; for (const k of pool) tot += ENEMIES[k].w; let r = rnd() * tot; for (const k of pool) if ((r -= ENEMIES[k].w) <= 0) return k; return pool[0]; };
  let wsum = 0; const wts = []; for (let i = 0; i < bursts; i++) { const w = (.55 + .9 * i / (bursts - 1)) * (i % 3 === 2 ? 1.35 : 1); wts.push(w); wsum += w; }
  const newest = paths.reduce((a, b) => PATHS[b].open > PATHS[a].open ? b : a, paths[0]);
  const waves = [];
  for (let i = 0; i < bursts; i++) {
    const t0 = 3 + i * (160 / bursts), B = budget * wts[i] / wsum, groups = n >= 3 && rnd() < Math.min(.85, .25 + n * .05) ? 2 : 1;
    let type = i === 1 && fresh ? fresh : i === 0 ? 'cin' : pick(), path = i === 0 && PATHS[newest].open === n ? newest : paths[Math.floor(rnd() * paths.length)];
    const big = i % 3 === 2; waves.push({ t: t0, big });
    for (let g = 0; g < groups; g++) {
      const e = ENEMIES[type], c = Math.max(1, Math.round(B / groups / e.cost)), gap = Math.min(e.gap, 13 / c);
      for (let j = 0; j < c; j++) spawns.push({ t: t0 + g * 1.5 + j * gap + rnd() * .15, type, path });
      type = pick(); path = paths[(paths.indexOf(path) + 1 + Math.floor(rnd() * Math.max(1, paths.length - 1))) % paths.length];
    }
  }
  if (n % 5 === 0) { const c = 1 + Math.floor(n / 15); for (let j = 0; j < c; j++) spawns.push({ t: 104 + j * 9, type: 'lord', path: paths[(paths.indexOf(newest) + j) % paths.length] }); }
  spawns.sort((a, b) => a.t - b.t);
  const counts = {}; for (const s of spawns) counts[s.type] = (counts[s.type] || 0) + 1;
  return { spawns, counts, waves, paths, fresh };
}
