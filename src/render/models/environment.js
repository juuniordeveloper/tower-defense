import { TAU } from '../../core/math.js';
import { Kit, Geo, M, both, ringOf } from '../kit.js';
import { C } from './colors.js';
import { Sculpt, horn } from '../sculpt.js';

/* --- Merkez kule --- */
export function towerGeo(lvl) {
  const k = new Kit(), st = { c: 0x5b4f55, m: M.stone }, dk = { c: 0x332b31, m: [0, .05, .6] }, go = { c: C.gold, m: M.gold };
  k.add(Geo.cyl(3.5, 4, .7, 8), { ...st, p: [0, .35, 0], j: .03 }).add(Geo.cyl(3.05, 3.3, .6, 8), { ...dk, p: [0, .95, 0] });
  k.add(Geo.lathe([[2.75, 1.1], [2.45, 2.6], [2.05, 4.6], [1.85, 6.6], [1.9, 7.4], [2.5, 8.1], [2.6, 8.5], [0, 8.5]], 16), { ...st });
  k.add(Geo.tor(2.5, .1, 6, 32), { ...go, p: [0, 2.55, 0], r: [Math.PI / 2, 0, 0], sm: 1 }).add(Geo.tor(1.92, .09, 6, 32), { ...go, p: [0, 6.5, 0], r: [Math.PI / 2, 0, 0], sm: 1 }).add(Geo.tor(2.6, .1, 6, 32), { ...go, p: [0, 8.45, 0], r: [Math.PI / 2, 0, 0], sm: 1 });
  ringOf(8, a => {
    const s = Math.sin(a), c = Math.cos(a), R = (r, y) => [s * r, y, c * r];
    k.add(Geo.box(.62, 3.6, 1.15, .1), { ...dk, p: R(2.75, 2.1), r: [0, a, 0] }).add(Geo.box(.5, 1.7, .8, .1), { ...dk, p: R(2.3, 4.4), r: [0, a, 0] });
    k.add(Geo.cone(.3, 1, 4), { ...dk, p: R(2.95, 4.3), r: [0, a, 0] }).add(Geo.cone(.09, .5, 4), { ...go, p: R(2.95, 4.95), r: [0, a, 0] });
    k.add(Geo.box(.62, .75, .42, .06), { ...st, p: R(2.5, 8.85), r: [0, a, 0] }).add(Geo.box(.3, .5, .3, .05), { ...dk, p: R(2.28, 7.75), r: [.35, a, 0] });
  });
  ringOf(8, (a, i) => {
    const s = Math.sin(a), c = Math.cos(a), R = (r, y) => [s * r, y, c * r];
    k.add(Geo.box(.34, 1, .12, .04), { c: 0xffa045, m: [3.2, 0, 1], p: R(2.02, 5.35), r: [-.1, a, 0] }).add(Geo.box(.5, .16, .22, .04), { ...go, p: R(2.05, 5.98), r: [0, a, 0] });
    if (i % 2) k.add(Geo.box(.24, .6, .1, .03), { c: 0xffa045, m: [3.2, 0, 1], p: R(2.34, 3.35), r: [-.15, a, 0] });
    else k.add(Geo.box(.9, 1.5, .14, .04), { c: 0x7c1a20, m: M.cloth, p: R(2.63, 3.55), r: [-.16, a, 0] }).add(Geo.oct(.2), { ...go, p: R(2.76, 3.7), r: [0, a, 0], s: [1, 1.4, .4] });
  }, TAU / 16);
  k.add(Geo.box(1.5, 2, .7, .1), { ...dk, p: [0, 1.9, 2.75] }).add(Geo.box(.95, 1.55, .1, .04), { c: 0xff7a2a, m: [1.6, 0, 1], p: [0, 1.75, 3.1] }).add(Geo.box(.1, 1.6, .16, .03), { ...go, p: [0, 1.75, 3.12] });
  k.add(Geo.cyl(1.15, 1.7, 1.1, 8), { ...dk, p: [0, 9, 0] }).add(Geo.tor(1.2, .1, 6, 24), { ...go, p: [0, 9.55, 0], r: [Math.PI / 2, 0, 0], sm: 1 });
  ringOf(4, a => { const s = Math.sin(a), c = Math.cos(a); k.add(Geo.cone(.2, 3, 5), { ...dk, p: [s * 1.45, 10.7, c * 1.45], r: [c * .16, 0, -s * .16] }).add(Geo.cone(.09, .9, 5), { ...go, p: [s * 1.7, 12.3, c * 1.7], r: [c * .16, 0, -s * .16] }); }, TAU / 8);
  return k.bake();
}
export function crystalGeo() { const k = new Kit(); k.add(Geo.oct(1), { c: 0x3fd0ff, m: [2.2, .1, .1], s: [.72, 1.6, .72] }).add(Geo.oct(.6), { c: 0xd8f8ff, m: [4, 0, .1], s: [.5, 1.5, .5] }); return k.bake(); }
export function haloGeo() { const k = new Kit(); k.add(Geo.tor(1.5, .06, 6, 40), { c: C.gold, m: M.gold, sm: 1 }); ringOf(6, a => k.add(Geo.oct(.14), { c: 0x6fe0ff, m: M.glow, p: [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0] })); return k.bake(); }

/* --- Çevre parçaları --- */
export function gateGeo() {
  const k = new Sculpt(.14), st = { c: 0x453a40, m: [-.5, 0, .85] }, dk = { c: 0x17131b, m: M.obs }, bn = { c: 0xcdbd9c, m: [0, 0, .62, .6] }, pit = { c: 0x120c10, m: M.hide || [0, 0, .9], cut: 1, k: .06 }, gl = { c: 0xa47aff, m: [1.7, 0, 1] };
  /* sütunlar: üst üste taş bloklar, yanlarda dişler */
  both(s => {
    for (let i = 0; i < 5; i++) k.add(Geo.box(1.62 - (i % 2) * .2, 1.02, 1.8 - (i % 2) * .16, .12), { ...st, c: [0x453a40, 0x3a3036, 0x4e4248][i % 3], p: [s * 3, .5 + i * 1.0, 0], r: [0, Math.sin(i * 7 + s) * .05, 0], j: .05 });
    k.add(Geo.box(2.1, .5, 2.3, .12), { ...dk, p: [s * 3, .05, 0] }).add(Geo.box(1.9, .3, 2.05, .08), { ...dk, p: [s * 3, .42, 0] });
    k.add(horn([[s * 3.2, 5.4, 0, .42], [s * 3.75, 6.7, 0, .28], [s * 3.55, 8.1, 0, .01]], 8, 7), { ...dk, sm: 1 }).add(horn([[s * 3.6, 4.2, 0, .28], [s * 4.5, 4.7, 0, .18], [s * 4.9, 5.7, 0, .01]], 7, 6), { ...dk, sm: 1 });
    for (const y of [1.3, 2.3, 3.3]) k.add(Geo.oct(.2), { ...gl, p: [s * 3, y + .2, .9], s: [.8, 1.7, .4] });
  });
  /* kemer taşları */
  for (let i = -3; i <= 3; i++) k.add(Geo.box(1.06, 1.25, 1.75 + (i % 2 ? .12 : 0), .1), { ...st, c: i % 2 ? 0x4e4248 : 0x3f353b, p: [i * 1.06, 5.15 - Math.abs(i) * .05, 0], r: [0, 0, -i * .035], j: .04 });
  /* boynuzlu kafatası */
  k.ball([0, 5.75, .85], [.72, .7, .7], bn).ball([0, 5.05, 1.2], [.42, .5, .5], bn).ball([0, 4.72, 1.42], [.34, .22, .3], bn);
  both(s => k.ball([s * .34, 5.86, 1.32], [.3, .13, .22], { ...bn, k: .1 }).ball([s * .52, 5.25, 1.12], [.2, .18, .3], { ...bn, k: .1 }).ball([s * .3, 5.55, 1.5], [.2, .17, .22], pit).ball([s * .1, 5.05, 1.72], [.06, .12, .1], pit)
    .add(horn([[s * .5, 6.05, .75, .26], [s * 1.25, 6.35, .7, .22], [s * 1.75, 7.05, .8, .14], [s * 1.6, 7.8, 1.0, .01]], 9, 9), { c: 0x8a7a62, m: [0, 0, .5, .5], sm: 1 }).add(Geo.sph(.09, 8, 6), { c: 0xc8a0ff, m: [3, 0, 1], p: [s * .3, 5.55, 1.42] })
    .add(horn([[s * .26, 4.68, 1.6, .07], [s * .27, 4.42, 1.68, .045], [s * .24, 4.2, 1.62, .004]], 6, 4), { ...bn, sm: 1 }));
  for (let i = -2; i <= 2; i++) k.add(Geo.cone(.05, .2, 5), { ...bn, p: [i * .1, 4.5, 1.66 - Math.abs(i) * .03], r: [Math.PI, 0, 0] });
  return k.bake(1, { cell: .11, grime: .1 });
}
export function padGeo() { const k = new Kit(); k.add(Geo.cyl(1.5, 1.85, 2.4, 6), { c: 0x453a40, m: M.stone, p: [0, -1.24, 0], j: .06 }).add(Geo.cyl(1.38, 1.5, .16, 6), { c: 0x6c5f66, m: [0, .05, .7], p: [0, -.02, 0] }); ringOf(6, a => k.add(Geo.box(.2, .28, .3, .05), { c: 0x51454c, m: M.stone, p: [Math.sin(a) * 1.4, .06, Math.cos(a) * 1.4], r: [0, a, 0] })); return k.bake(); }
export function trapSlotGeo() { const k = new Kit(); both(s => k.add(Geo.box(2.7, .14, .22, .05), { c: 0x6c5f66, m: M.stone, p: [0, .02, s * 1.35] }).add(Geo.box(.22, .14, 2.7, .05), { c: 0x6c5f66, m: M.stone, p: [s * 1.35, .02, 0] })); return k.bake(); }
export function columnGeo() { const k = new Kit(); k.add(Geo.cyl(.46, .5, 1, 6), { c: 0x3b3238, m: [0, .05, .7], p: [0, .5, 0] }); return k.bake(); }
export function shardGeo() { const k = new Kit(); k.add(Geo.cone(.5, 2, 5), { c: 0x120f18, m: M.obs, p: [0, .8, 0], j: .06 }).add(Geo.cone(.3, 1.3, 5), { c: 0x120f18, m: M.obs, p: [.45, .5, .1], r: [0, 0, -.5], j: .04 }); return k.bake(); }
export function brazierGeo() { const k = new Kit(); k.add(Geo.cyl(.1, .16, 1.1, 6), { c: 0x3a3238, m: M.iron, p: [0, .5, 0] }).add(Geo.cyl(.34, .16, .3, 8), { c: 0x54484e, m: M.iron, p: [0, 1.15, 0] }).add(Geo.cyl(.27, .27, .05, 8), { c: 0xff8a2c, m: M.hot, p: [0, 1.3, 0] }); return k.bake(); }
export function bonesGeo() {
  const k = new Kit(), b = { c: 0xb9a583, m: M.bone }; for (let i = 0; i < 7; i++) { const z = i * 1.5 - 4.5, r = 2.3 - Math.abs(i - 2.4) * .24; both(s => k.add(Geo.tor(r, .15, 5, 12, 2.1), { ...b, p: [s * .1, 0, z], r: [0, s > 0 ? 0 : Math.PI, 0] })); k.add(Geo.box(.45, .5, 1.1, .12), { ...b, p: [0, r - .02, z] }).add(Geo.cone(.14, .7, 4), { ...b, p: [0, r + .5, z], r: [-.3, 0, 0] }); }
  k.add(Geo.box(1.4, 1, 2, .3), { ...b, p: [0, 1.3, 7], r: [.25, 0, 0] }).add(Geo.box(.95, .55, 1.6, .18), { ...b, p: [0, .8, 8.4], r: [.25, 0, 0] }); both(s => k.add(Geo.sph(.27, 8, 6), { c: 0x120c0c, m: M.stone, p: [s * .55, 1.5, 7.6] }).add(Geo.cone(.25, 2, 6), { ...b, p: [s * .65, 2.2, 5.9], r: [-1, 0, -s * .3] })); return k.bake();
}
