/* Bölüm planları. Her oyunun bir tohumu vardır: dalgalar oyundan oyuna değişir ama aynı oyunda
   aynı bölüm hep aynı dalgaları getirir, önizleme bu yüzden doğrudur. Tohum 0 standart sıradır. */
import { rngFrom, clamp } from '../core/math.js';
import { PATHS, openPaths } from './paths.js';
import { ENEMIES } from './enemies.js';

export const ROUND_TIME = 180, FINAL_LEVEL = 25, START_GOLD = 420;
/* [ana tehditler], [yan tehditler], patron */
const THEMES = [
  [['cin'], ['bocek']], [['tazi'], ['cin', 'bocek']], [['golem'], ['cin', 'bocek']], [['yarasa'], ['cin', 'tazi']], [['topak'], ['golem', 'cin', 'yarasa'], 'lord'],
  [['kalkanli'], ['tazi', 'bocek']], [['hayalet'], ['iskelet', 'cin']], [['sovalye'], ['iskelet', 'saman', 'yarasa']], [['semender', 'bocek'], ['kalkanli', 'golem']], [['bocek', 'topak'], ['yarasa', 'sovalye'], 'kralice'],
  [['trol'], ['berserk', 'kalkanli']], [['sahin', 'yarasa'], ['bombaci', 'hayalet']], [['aynaci'], ['sicrayan', 'iskelet']], [['tazi', 'kalkanli'], ['davulcu', 'berserk', 'semender']], [['ejder', 'sahin'], ['yarasa', 'bombaci', 'sovalye'], 'kadim'],
  [['kostebek'], ['iskelet', 'trol', 'cin']], [['sovalye', 'hayalet'], ['buyucu', 'saman']], [['mancinik'], ['trol', 'davulcu', 'tazi']], [['bocek', 'semender'], ['cagirici', 'bombaci', 'ejder']], [['aynaci', 'sovalye'], ['buyucu', 'kalkanli', 'sahin'], 'dev'],
  [['anka'], ['ejder', 'bocek', 'iskelet']], [['sicrayan', 'tazi'], ['davulcu', 'semender', 'berserk']], [['hayalet', 'kostebek'], ['trol', 'buyucu', 'anka']], [['mancinik', 'sovalye'], ['aynaci', 'saman', 'berserk', 'ejder']], [['trol', 'anka', 'kalkanli'], ['cagirici', 'sovalye', 'semender', 'hayalet'], 'kiyamet'],
];
const SEEN = {}; THEMES.forEach(([a, b, c], i) => { for (const k of [...a, ...b, c]) if (k && !(k in SEEN)) SEEN[k] = i + 1; });

export const hpMul = n => Math.pow(1.15, n - 1) * (n > FINAL_LEVEL ? Math.pow(1.06, n - FINAL_LEVEL) : 1);
export const armorMul = n => Math.pow(hpMul(n), .5);
export const dmgMul = n => Math.pow(1.1, n - 1);
/** Bölümün toplam düşman geliri; dalga ne kadar kalabalık olursa olsun sabittir. */
export const incomeFor = n => 400 * (1 + .28 * (n - 1));
export const levelBonus = n => 90 + 25 * n;
/* puan: düşmanın tehdidi kadar, bölüm ilerledikçe artar; ayakta kalan bölüm ayrıca puan verir */
export const killScore = (b, n) => Math.max(1, Math.round((b.boss ? 900 : b.cost / 8) * (1 + .12 * (n - 1))));
export const levelScore = (n, hp) => Math.round(200 * n + 100 * n * hp);
/* tek tek bölümlerin ince ayarı (npm run balance ile ölçülür) */
const TRIM = { 1: .5, 2: .78, 3: 1.18, 4: 1.2, 5: 1.4, 6: 1.12, 7: 1.12, 8: 1.45, 9: 1.15, 10: .9, 11: 1.25, 12: 1.02, 13: 1.5, 14: 1.32, 15: .97, 16: 1.1, 17: 1.05, 18: 1.15, 19: 1.02, 20: 1, 21: .73, 22: 1.2, 23: .9, 24: .85, 25: .6 };
/* her bölüme eklenen sürü payı: tek tek vuran silahları meşgul eder, kalabalık her bölümde büyür */
const HORDE = ['bocek', 'cin', 'bocek', 'tazi'], hordeFor = n => n < 3 ? 0 : 700 + 210 * n;
const RAMP = n => .97 + .017 * Math.min(n, 25);
export const budgetFor = (n, seed = 0) => 6700 * (1 + .18 * (n - 1)) * (TRIM[orderOf(n, seed)] || 1) * RAMP(n);

const shuffle = (a, r) => { for (let i = a.length; i-- > 1;) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const ORDER = {};
/** Bu oyunda n. bölümde hangi tema oynanır? İlk iki bölüm sabittir, gerisi kendi beşliğinin içinde karışır. */
export function orderOf(n, seed) {
  if (!seed || n > FINAL_LEVEL) return n; let o = ORDER[seed];
  if (!o) {
    const r = rngFrom(seed * 7 + 1); o = [0, 1, 2, ...shuffle([3, 4], r), 5];
    let b = shuffle([6, 7, 8, 9], r); if (b[0] === 7) b = [b[1], 7, b[2], b[3]]; o.push(...b, 10);
    for (const k of [11, 16, 21]) o.push(...shuffle([k, k + 1, k + 2, k + 3], r), k + 4); ORDER[seed] = o;
  }
  return o[n];
}
const BOSSES = ['lord', 'kralice', 'kadim', 'dev', 'kiyamet'];
export function themeOf(n, seed = 0) {
  const all = Object.keys(ENEMIES).filter(k => !ENEMIES[k].boss && !ENEMIES[k].minor), r = rngFrom(n * 31 + 7 + seed * 101);
  if (n > FINAL_LEVEL) { const take = c => Array.from({ length: c }, () => all.splice(r() * all.length | 0, 1)[0]); return [take(3), take(4), n % 5 === 0 ? BOSSES[r() * 5 | 0] : null]; }
  const [main, side, boss] = THEMES[orderOf(n, seed) - 1]; if (!seed || n < 3) return [main, side, boss];
  /* yan tehditlerin bir kısmı daha önce tanışılmış başka düşmanlarla değişir */
  const pool = all.filter(k => SEEN[k] <= n + 1 && !main.includes(k) && !side.includes(k) && (k !== 'hayalet' || n >= 7)), alt = side.map(k => pool.length && r() < .45 ? pool.splice(r() * pool.length | 0, 1)[0] : k);
  const swap = rngFrom(seed * 13 + 5)() < .5; return [main, alt, boss === 'kralice' && swap ? 'kadim' : boss === 'kadim' && swap ? 'kralice' : boss];
}
export function levelPlan(n, seed = 0) {
  const rnd = rngFrom(n * 97 + 13 + seed * 57), paths = openPaths(n), spawns = [], [main, side, boss] = themeOf(n, seed), bursts = Math.min(18, 10 + Math.floor(n / 3)), budget = budgetFor(n, seed);
  const newest = paths.reduce((a, b) => PATHS[b].open > PATHS[a].open ? b : a, paths[0]), from = a => a[rnd() * a.length | 0];
  let sum = 0; const wts = Array.from({ length: bursts }, (_, i) => { const w = (.5 + 1 * i / (bursts - 1)) * (i % 3 === 2 ? 1.4 : 1); sum += w; return w; }), waves = []; let lastPath = newest;
  for (let i = 0; i < bursts; i++) {
    const t0 = 2 + i * (158 / bursts), B = budget * wts[i] / sum, big = i % 3 === 2; waves.push({ t: t0, big });
    /* her dalga bir ana tehdit ve yanında bir yan tehdit taşır; yollar sırayla zorlanır */
    const groups = [[i < main.length ? main[i] : from(main), .62], [i < side.length ? side[i] : from(side), .38]];
    for (const [type, part] of groups) {
      const e = ENEMIES[type]; let c = Math.max(1, Math.round(B * part / e.cost)), split = paths.length > 1 && c >= 4 && rnd() < .55 ? 2 : 1;
      for (let g = 0; g < split; g++) {
        const others = paths.filter(p => p !== lastPath), path = lastPath = i === 0 && g === 0 ? newest : others.length ? from(others) : paths[0], m = g ? Math.floor(c / split) : Math.ceil(c / split), gap = clamp(12 / m, .06, e.gap);
        for (let j = 0; j < m; j++) spawns.push({ t: t0 + g * .8 + (part < .5 ? 2 : 0) + j * gap + rnd() * .1, type, path });
      }
    }
    const type = HORDE[(i + n) % HORDE.length], c = Math.round(hordeFor(n) * wts[i] / sum / ENEMIES[type].cost), path = from(paths);
    for (let j = 0; j < c; j++) spawns.push({ t: t0 + 4.5 + j * Math.min(5 / c, .3), type, path });
  }
  if (boss) spawns.push({ t: 92, type: boss, path: newest });
  spawns.sort((a, b) => a.t - b.t);
  const counts = {}; for (const s of spawns) counts[s.type] = (counts[s.type] || 0) + 1;
  const raw = spawns.reduce((a, q) => a + ENEMIES[q.type].gold, 0);
  return { spawns, counts, goldMul: incomeFor(n) / raw, waves, paths, boss };
}
