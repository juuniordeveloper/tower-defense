/* Kural olaylarının görsel ve işitsel karşılığı. Kurallar ekranı bilmez; bu dosya olayları efekte çevirir. */
import { pathY } from '../config/paths.js';
import { SKILLS } from '../config/tower.js';
import { WEAPONS } from '../config/weapons.js';
import { GLOW } from '../config/theme.js';
import { t, fmt, enemy, pathName } from '../i18n/index.js';
const MUZZLE = { havan: 2.9, zipkin: 2.6, gok: 3, asit: 2.8 };
export function feedback(g, n, a, b) {
  const { fx, view, snd, ui, sim } = g; if (!fx) return; const v = a && a.slot && view.tv.get(a.slot), many = sim.enemies.length > 60 ? .5 : 1;
  switch (n) {
    case 'build': view.addTurret(a, true); snd.play('build'); fx.ring(a.x, a.y + .15, a.z, 2.6, [.4, 1.4, 2.2]); fx.puff(a.x, a.y + .3, a.z, 8, [.15, .16, .19], 1.6, .9, .6); break;
    case 'upgrade': view.addTurret(a, true); snd.play('upgrade'); fx.ring(a.x, a.y + .15, a.z, 3, [1.9, 1.4, .6], .7); fx.burst(a.x, a.y + 1, a.z, 24, [2, 1.5, .6], 6, .8, .12, 4, 1); break;
    case 'sell': view.removeTurret(a); snd.play('sell'); fx.puff(a.x, a.y + .4, a.z, 8, [.12, .13, .16], 1.5); break;
    case 'towerUp': snd.play('upgrade'); fx.ring(0, 2.5, 0, 7, [.4, 1.4, 2.3], .9); fx.burst(0, 8, 0, 40, [.4, 1.5, 2.4], 9, 1, .15, 3, .6); break;
    case 'start': snd.play('wave'); snd.mood = 1; break;
    case 'wave': if (a.big) { snd.play('wave', 1); ui.banner(t('bigWave')); snd.mood = 2; } else if (sim.time > 5) snd.mood = 1; break;
    case 'spawn': if (a.b.boss) { const x = enemy(a.type); ui.banner(t('bossCame', x.name), pathName(a.path) + ': ' + x.note); snd.play('roar'); fx.shake = .5; snd.mood = 2; } break;
    case 'shot': { if (v) v.kick = 1; snd.play(a.type, a.type === 'civi' ? .06 : .1); const s = Math.sin(a.aim), c = Math.cos(a.aim), h = MUZZLE[a.type] || 2.1, big = a.type === 'havan' || a.type === 'zipkin'; if (a.type !== 'civi' || Math.random() < .3) fx.burst(a.x + s * 1.6, a.y + h, a.z + c * 1.6, big ? 7 : 2, GLOW[WEAPONS[a.type].type], big ? 5 : 2, .25, big ? .22 : .1); if (big) fx.puff(a.x + s * 1.6, a.y + h, a.z + c * 1.6, 3, [.12, .13, .16], 1, .9, .4); break; }
    case 'pulse': if (v) v.kick = 1; snd.play('pulse', .12); fx.ring(a.x, Math.max(1.5, a.y - .3), a.z, a.st.range, [.2, .65, 1.1], .6); break;
    case 'arc': if (v) v.kick = 1; snd.play('arc', .07); fx.arc(b, [1.2, .95, 2.7]); for (const p of b.slice(1)) fx.burst(...p, 3, GLOW.elektrik, 5, .3, .1); g.flash(a.x, a.y + 3, a.z, 18, 0x9a8aff); break;
    case 'trap': if (v) v.kick = 1; if (a.type === 'mayin') { snd.play('boom', .08); fx.boom(a.x, a.y, a.z, a.st.range, [1.9, .6, 1.4]); fx.shake += .1; g.flash(a.x, a.y + 1, a.z, 45, 0xff8ac0); } else if (a.type === 'diken') { snd.play('trap', .09); fx.burst(a.x, a.y + .4, a.z, 4, GLOW.delici, 4, .3, .07); } break;
    case 'boltHit': if (a.k === 'zipkin') { fx.burst(a.px, a.py, a.pz, 14, [1.4, 1.7, 2.1], 8, .45, .14); fx.ring(a.px, pathY(a.px, a.pz) + .1, a.pz, 1.8, [.7, .9, 1.2], .35); } else if (Math.random() < many) fx.burst(a.px, a.py, a.pz, a.k === 'civi' ? 2 : 4, GLOW.delici, 4, .25, .08); break;
    case 'boom': { const y = a.py; if (a.k === 'gulle') { snd.play('boom', .08); fx.boom(a.px, y, a.pz, a.splash); fx.shake += .05; g.flash(a.px, y + 1, a.pz, 36, 0xffa06a); } else if (a.k === 'fuze') { snd.play('boom', .1); fx.burst(a.px, y, a.pz, 16, GLOW.patlama, 9, .45, .2, 2, .1); fx.puff(a.px, y, a.pz, 4, [.12, .13, .16], 1.4, .9, .7); } else if (a.k === 'asit') { snd.play('splash', .1); fx.ring(a.px, y + .1, a.pz, a.splash * 1.2, GLOW.asit, .7); fx.burst(a.px, y + .3, a.pz, 12, GLOW.asit, 5, .6, .16, 10); } else if (a.k === 'su') { snd.play('splash', .1); fx.ring(a.px, y + .1, a.pz, a.splash * 1.3, GLOW.su, .4); fx.burst(a.px, y + .3, a.pz, 14, GLOW.su, 7, .5, .16, 12); fx.puff(a.px, y + .6, a.pz, 4, [.22, .25, .3], 1.3, 1, .8, .4); } else { fx.ring(a.px, pathY(a.px, a.pz) + .1, a.pz, 2.2, [.3, 1.1, 1.8], .4); fx.burst(a.px, y, a.pz, 10, GLOW.buyu, 6, .45, .13); } break; }
    case 'coreShot': snd.play('core', .15); break;
    case 'cut': if (Math.random() < many) { snd.play('trap', .09); fx.burst(a.x, a.y + a.b.h, a.z, 4, GLOW.delici, 5, .3, .08); } break;
    case 'ward': snd.play(b ? 'crack' : 'ward', .08); if (b) { fx.burst(a.x, a.y + a.b.h, a.z, 12, [.5, 1.3, 2.2], 6, .5, .12); } break;
    case 'immune': snd.play('immune', .15); if (Math.random() < .25) fx.burst(a.x, a.y + a.b.h, a.z, 2, [1.2, 1.3, 1.5], 5, .25, .08); break;
    case 'fall': fx.puff(a.x, a.y + .4, a.z, 4, [.16, .17, .2], 1, .8, .5); break;
    case 'rise': snd.play('rise', .15); fx.ring(a.x, a.y + .12, a.z, 2, [.4, 1.7, 1], .5); fx.burst(a.x, a.y + .6, a.z, 10, a.b.fly ? GLOW.patlama : [.5, 1.8, 1.1], 4, .6, .13, -2); break;
    case 'emp': snd.play('emp', .1); fx.boom(a.x, a.y, a.z, 3); fx.ring(a.x, a.y + .3, a.z, 6, [.9, .7, 2], .8); break;
    case 'burrow': snd.play('dig', .12); fx.puff(a.x, pathY(a.x, a.z) + .2, a.z, 7, [.14, .12, .1], 1.6, .9, .7); break;
    case 'blink': snd.play('blink', .1); fx.lines.push(b[0], b[1] + 1, b[2], a.x, a.y + 1, a.z, .9, .5, 1.7, .22); fx.burst(b[0], b[1] + 1, b[2], 7, [1, .6, 1.9], 4, .4, .12, 0); fx.burst(a.x, a.y + 1, a.z, 7, [1, .6, 1.9], 4, .4, .12, 0); break;
    case 'heal': fx.ring(a.x, a.y + .12, a.z, 4.6, [.35, 1.5, .4], .8); fx.burst(a.x, a.y + 2, a.z, 6, [.4, 1.8, .5], 3, .7, .12, -3); break;
    case 'wardCast': fx.ring(a.x, a.y + .12, a.z, 4.8, [.35, 1, 1.9], .8); snd.play('shield', .6); break;
    case 'summon': snd.play('summon', .4); fx.ring(a.x, a.y + .12, a.z, 2.4, [1.7, .5, .4], .6); break;
    case 'phase': ui.phase(b); fx.ring(a.x, a.y + .2, a.z, 6, GLOW[b[0]], .9); break;
    case 'siege': snd.play('havan', .2); break;
    case 'roar': snd.play('roar'); fx.ring(a.x, a.y + .15, a.z, 9, [1.8, .5, .3], .9); fx.shake = .4; break;
    case 'die': {
      view.kill(a); const s = a.b.boss ? 4 : 1 + a.b.h * .3, y = a.y + a.b.h; if (!b) { snd.play('die', .06); if (a.gain) { const q = g.proj(a.x, y + 1, a.z); if (q) ui.pop(q.x, q.y, '+' + a.gain); } }
      fx.burst(a.x, y, a.z, 8 * s * many, [1.9, .8, .35], 5 * Math.sqrt(s), .5, .14); if (Math.random() < many) fx.puff(a.x, y, a.z, 2 * s, [.09, .1, .12], 1, 1, .5 * Math.sqrt(s)); if (a.b.boss) { fx.boom(a.x, pathY(a.x, a.z), a.z, 7); fx.shake = .9; snd.play('meteor'); if (!b) ui.banner(t('bossDown', enemy(a.type).name), a.gain ? t('gain', fmt(a.gain)) : ''); } break;
    }
    case 'towerHit': { g.hurt = Math.min(1, (g.hurt || 0) + .25); snd.play('hurt', .16); fx.shake = Math.min(.3, fx.shake + (a.b.boss ? .25 : .03)); const r = Math.hypot(a.x, a.z) || 1, k = 3 / r; fx.burst(a.x * k, a.y + 1.4, a.z * k, 6, [1.6, 1, .6], 5, .5, .12); fx.puff(a.x * k, a.y + 1, a.z * k, 2, [.13, .14, .17], 1, .9, .5); break; }
    case 'blocked': { const r = Math.hypot(a.x, a.z) || 1; fx.burst(a.x / r * 5.4, a.y + 1.5, a.z / r * 5.4, 5, [.4, 1.5, 2.6], 4, .35, .12, 2); break; }
    case 'meteor': snd.play('fall'); g.mets.push({ x: a.x, z: a.z, t: 0, d: a.dur }); break;
    case 'meteorHit': snd.play('meteor'); fx.boom(a.x, pathY(a.x, a.z), a.z, SKILLS.meteor.r, [2.4, 1, .35]); fx.burst(a.x, 2, a.z, 45, [2.3, .9, .3], 17, 1, .26, 14, .8); fx.shake = .6; g.flash(a.x, 3, a.z, 150, 0xffa06a); break;
    case 'winter': snd.play('winter'); fx.ring(0, 2, 0, 42, [.25, .8, 1.4], 1.3); break;
    case 'shield': snd.play('shield'); fx.ring(0, 2.4, 0, 9, [.35, 1.3, 2.3], .8); break;
    case 'burst': snd.play('boom', .12); fx.boom(a.x, pathY(a.x, a.z), a.z, 2.3, [1.8, .7, .25]); break;
    case 'exec': fx.lines.push(a.x - .7, a.y + a.b.h + 1, a.z, a.x + .7, a.y + .2, a.z, 2.4, .5, .4, .16); fx.burst(a.x, a.y + a.b.h, a.z, 6, [2.2, .4, .3], 5, .35, .1); break;
    case 'last': snd.play('shield'); snd.play('roar', .5); fx.ring(0, 2.5, 0, 26, [2, 1.3, .5], 1.4); fx.burst(0, 6, 0, 60, [2.2, 1.4, .5], 14, 1.2, .2, 3, .6); fx.shake = .7; g.flash(0, 7, 5, 160, 0xffd08a); ui.banner(t('lastBreath'), '', 'rec'); break;
    case 'finish': g.done(a); break;
  }
}
