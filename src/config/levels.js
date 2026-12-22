/* Bölüm planları. Aynı bölüm her zaman aynı dalgaları getirir, önizleme bu yüzden doğrudur. */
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
export const firstLevel = k => SEEN[k] || 1;

export const hpMul = n => Math.pow(1.15, n - 1) * (n > FINAL_LEVEL ? Math.pow(1.06, n - FINAL_LEVEL) : 1);
export const armorMul = n => Math.pow(hpMul(n), .5);
export const dmgMul = n => Math.pow(1.1, n - 1);
/** Bölümün toplam düşman geliri; dalga ne kadar kalabalık olursa olsun sabittir. */
export const incomeFor = n => 400 * (1 + .28 * (n - 1));
export const levelBonus = n => 90 + 25 * n;
/* tek tek bölümlerin ince ayarı (npm run balance ile ölçülür) */
const TRIM = { 1: .5, 2: .78, 3: 1.18, 4: 1.2, 5: 1.4, 6: 1.12, 7: 1.12, 8: 1.45, 9: 1.15, 10: 1, 11: 1.25, 12: 1.02, 13: 1.5, 14: 1.32, 15: .97, 16: 1.1, 17: 1.05, 18: 1.15, 19: 1.02, 20: 1, 21: .73, 22: 1.2, 23: .9, 24: .85, 25: .6 };
/* her bölüme eklenen sürü payı: tek tek vuran silahları meşgul eder, kalabalık her bölümde büyür */
const HORDE = ['bocek', 'cin', 'bocek', 'tazi'], hordeFor = n => n < 3 ? 0 : 700 + 210 * n;
export const budgetFor = n => 6700 * (1 + .18 * (n - 1)) * (TRIM[n] || 1);

export function themeOf(n) {
  if (n <= FINAL_LEVEL) return THEMES[n - 1];
  const r = rngFrom(n * 31 + 7), pool = Object.keys(ENEMIES).filter(k => !ENEMIES[k].boss && !ENEMIES[k].minor), take = c => Array.from({ length: c }, () => pool.splice(r() * pool.length | 0, 1)[0]);
  return [take(3), take(4), n % 5 === 0 ? ['lord', 'kralice', 'kadim', 'dev', 'kiyamet'][r() * 5 | 0] : null];
}
export function levelPlan(n) {
  const rnd = rngFrom(n * 97 + 13), paths = openPaths(n), spawns = [], [main, side, boss] = themeOf(n), bursts = Math.min(18, 10 + Math.floor(n / 3)), budget = budgetFor(n);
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
  return { spawns, counts, goldMul: incomeFor(n) / raw, waves, paths, fresh: Object.keys(counts).filter(k => firstLevel(k) === n), boss };
}
