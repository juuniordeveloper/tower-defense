/* Hangi silah hangi düşmana iyi gelir? Hazırlık ekranı ve dükkân bunu gösterir. 1 iyi, 0 idare eder, -1 zayıf */
import { WEAPONS } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';

export function match(weapon, enemy) {
  const w = WEAPONS[weapon], e = ENEMIES[enemy], m = e.res[w.type] ?? 1, slows = weapon === 'buz' || weapon === 'katran';
  if (weapon === 'fener') return e.stealth ? 1 : 0;
  if (w.air === 'only' ? !e.fly : !w.air && e.fly) return -1;
  if (w.air === 'only') return m < .6 ? 0 : 1;
  if (slows && e.noslow) return -1; if (slows && (e.spd >= 3.3 || e.blink || e.enrage)) return 1; if (weapon === 'katran') return 0;
  if (e.burrow) return weapon === 'mayin' ? 1 : m < .7 ? -1 : 0;
  if (m <= .6) return -1;
  if (e.shield) return weapon === 'civi' || weapon === 'yildirim' ? 1 : m >= 1.3 ? 1 : w.rate < .5 && w.kind === 'pad' ? -1 : 0;
  if (e.armor >= 8) { if (w.type === 'asit' || w.type === 'elektrik') return 1; if (w.dmg < 45 && w.type !== 'buz') return -1; }
  if ((e.regen || e.heal) && weapon === 'asit') return 1;
  if (e.gap <= .15) return w.splash || w.saw || w.chain ? 1 : w.beam || weapon === 'zipkin' ? -1 : 0;
  if (weapon === 'zipkin' && (e.hp >= 170 || e.boss || e.heal || e.summon || e.ward || e.haste)) return 1; if (w.beam && e.hp >= 170 && m >= 1) return 1;
  return m >= 1.3 ? 1 : 0;
}
export const goodAgainst = (enemy, unlocked) => Object.keys(WEAPONS).filter(k => unlocked(k) && match(k, enemy) > 0);
export const targetsOf = (weapon, enemies, want) => enemies.filter(e => match(weapon, e) === want);
