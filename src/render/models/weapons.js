import { TAU } from '../../core/math.js';
import { Kit, Geo, M, both, ringOf } from '../kit.js';
import { C } from './colors.js';
import { WEAPONS, MAX_LVL } from '../../config/weapons.js';

/* --- Silahlar: gövde + dönen başlık --- */
const wCache = {};
export function weaponGeo(type, lvl) {
  const key = type + lvl; if (wCache[key]) return wCache[key];
  const b = new Kit(), h = new Kit(), t = lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1, big = 1 + (lvl - 1) * .045; let y = 1.2;
  const metal = t === 3 ? { c: C.gold, m: M.gold } : t === 2 ? { c: 0xa9b0bd, m: M.iron } : { c: C.iron, m: M.iron }, dk = { c: 0x3a3238, m: [0, .1, .6] };
  if (WEAPONS[type].kind === 'pad') {
    b.add(Geo.cyl(.98, 1.14, .3, 8), { c: 0x584c52, m: M.stone, p: [0, .15, 0], j: .02 });
    ringOf(MAX_LVL, (a, i) => b.add(Geo.oct(.11), { ...(i < lvl ? { c: 0xffc05a, m: [3, 0, 1] } : { c: 0x2a2226, m: M.stone }), p: [Math.sin(a) * 1.06, .22, Math.cos(a) * 1.06], s: [1, 1.3, 1] }));
  }
  if (type === 'balista') {
    b.add(Geo.cyl(.28, .5, .95, 6), { c: C.wood, m: M.wood, p: [0, .75, 0] }); ringOf(3, a => b.add(Geo.box(.16, .16, .95, .04), { c: C.wood2, m: M.wood, p: [Math.sin(a) * .42, .5, Math.cos(a) * .42], r: [.75, a, 0] })); b.add(Geo.cyl(.36, .36, .16, 10), { ...metal, p: [0, 1.2, 0] });
    h.add(Geo.box(.3, .24, 2, .05), { c: C.wood, m: M.wood, p: [0, .22, .1] }).add(Geo.box(.12, .1, 1.9, .02), { ...metal, p: [0, .38, .15] }).add(Geo.box(.46, .36, .36, .06), { ...metal, p: [0, .25, .85] });
    both(s => { h.add(Geo.box(.95, .17, .2, .05), { c: C.wood2, m: M.wood, p: [s * .58, .3, .78], r: [0, s * .42, 0] }).add(Geo.box(.55, .13, .15, .04), { ...metal, p: [s * 1.16, .3, .46], r: [0, s * .8, 0] }).add(Geo.box(1.28, .03, .03, .01), { c: 0xe8dcc0, m: M.cloth, p: [s * .66, .34, -.08], r: [0, -s * .58, 0] }); if (t > 1) h.add(Geo.cone(.1, .5, 4), { ...metal, p: [s * 1.36, .3, .2], r: [-1, 0, -s * .5] }); });
    h.add(Geo.cyl(.045, .045, 1.5, 6), { c: 0xe8c79a, m: M.wood, p: [0, .48, .3], r: [Math.PI / 2, 0, 0] }).add(Geo.cone(.12, .4, 4), { c: t === 3 ? 0x66dcff : 0xffa24a, m: [2.4, 0, .3], p: [0, .48, 1.2], r: [Math.PI / 2, 0, 0] });
    if (t === 3) both(s => h.add(Geo.box(.05, .5, .8, .02), { c: C.gold, m: M.gold, p: [s * .22, .5, -.6], r: [.3, 0, s * -.3] }));
  } else if (type === 'havan') {
    b.add(Geo.cyl(.7, .85, .5, 8), { ...dk, p: [0, .5, 0] }).add(Geo.tor(.72, .07, 6, 20), { ...metal, p: [0, .74, 0], r: [Math.PI / 2, 0, 0], sm: 1 }); y = .85;
    both(s => h.add(Geo.box(.22, .85, .75, .07), { ...dk, p: [s * .55, .3, 0] }).add(Geo.cyl(.2, .2, .18, 10), { ...metal, p: [s * .68, .45, 0], r: [0, 0, Math.PI / 2] }));
    const r = [.72, 0, 0]; h.add(Geo.cyl(.44, .5, 1.35, 12), { c: 0x2e2b33, m: [0, .8, .4], p: [0, .75, .3], r }).add(Geo.cyl(.54, .54, .22, 12), { ...metal, p: [0, 1.2, .7], r }).add(Geo.cyl(.52, .55, .2, 12), { ...metal, p: [0, .42, .02], r }).add(Geo.cyl(.36, .36, .06, 12), { c: 0xff6a1c, m: [2.6, 0, 1], p: [0, 1.29, .78], r }).add(Geo.sph(.45, 10, 8), { c: 0x2e2b33, m: [0, .8, .4], p: [0, .28, -.1], sm: 1 });
    if (t > 1) h.add(Geo.tor(.5, .06, 6, 18), { ...metal, p: [0, .8, .35], r: [.72 + Math.PI / 2, 0, 0], sm: 1 }); if (t === 3) ringOf(4, a => h.add(Geo.cone(.09, .35, 4), { c: C.gold, m: M.gold, p: [Math.sin(a) * .55, 1.35 - Math.cos(a) * .32, .82 + Math.cos(a) * .4], r }), .78);
  } else if (type === 'buz') {
    b.add(Geo.cyl(.55, .8, .45, 6), { ...dk, p: [0, .5, 0] }); ringOf(6, a => b.add(Geo.cone(.15, .7 + .12 * t, 4), { c: C.ice, m: M.ice, p: [Math.sin(a) * .62, .7, Math.cos(a) * .62], r: [Math.cos(a) * .5, 0, -Math.sin(a) * .5] })); y = 1.75;
    h.add(Geo.oct(.5), { c: 0x7fd6ff, m: [.9, .15, .05], s: [.85, 2, .85] }).add(Geo.oct(.3), { c: 0xe6fbff, m: [3, 0, .1], s: [.7, 2, .7] }); ringOf(2 + t, a => h.add(Geo.oct(.17), { c: 0xaee9ff, m: [1.4, .1, .05], p: [Math.sin(a) * .85, .1, Math.cos(a) * .85], s: [.7, 1.8, .7] }));
    if (t > 1) h.add(Geo.tor(.85, .035, 5, 28), { ...metal, p: [0, .1, 0], r: [Math.PI / 2, 0, 0], sm: 1 });
  } else if (type === 'yildirim') {
    b.add(Geo.cyl(.42, .72, .6, 6), { ...dk, p: [0, .55, 0] }).add(Geo.cyl(.13, .2, 2, 8), { ...metal, p: [0, 1.7, 0] }); for (let i = 0; i < 3 + t; i++) b.add(Geo.tor(.44 - i * .055, .07, 6, 20), { c: 0xc9763a, m: [0, 1, .3], p: [0, 1.05 + i * .24, 0], r: [Math.PI / 2, 0, 0], sm: 1 });
    ringOf(3, a => b.add(Geo.box(.1, 1.5, .14, .03), { ...metal, p: [Math.sin(a) * .55, 1.15, Math.cos(a) * .55], r: [-.22, a, 0] })); y = 2.95;
    h.add(Geo.ico(.34, 2), { c: 0xb79bff, m: [2.6, 0, .2], sm: 1 }).add(Geo.tor(.55, .05, 6, 26), { ...metal, r: [1.2, 0, 0], sm: 1 }); if (t > 1) h.add(Geo.tor(.66, .04, 6, 26), { ...metal, r: [.4, 1, 0], sm: 1 }); ringOf(4, a => h.add(Geo.cone(.06, .35, 4), { ...metal, p: [Math.sin(a) * .5, .1, Math.cos(a) * .5], r: [Math.cos(a), 0, -Math.sin(a)] }));
  } else if (type === 'mercek') {
    b.add(Geo.cyl(.5, .8, .6, 8), { ...dk, p: [0, .55, 0] }).add(Geo.cyl(.2, .34, .9, 8), { ...metal, p: [0, 1.2, 0] }); y = 2.1;
    both(s => h.add(Geo.box(.12, 1.1, .2, .04), { ...metal, p: [s * .82, 0, 0] })); h.add(Geo.box(1.7, .14, .22, .05), { ...metal, p: [0, -.55, 0] }).add(Geo.tor(.68, .1, 8, 30), { c: C.gold, m: M.gold, sm: 1 }).add(Geo.sph(.6, 18, 12), { c: 0xffd27a, m: [1.7, .1, .05], s: [1, 1, .28], sm: 1 }).add(Geo.sph(.26, 12, 8), { c: 0xfff1c9, m: M.hot, s: [1, 1, .9], sm: 1 });
    ringOf(4 + t * 2, a => h.add(Geo.cone(.08, .3 + .06 * t, 4), { c: C.gold, m: M.gold, p: [Math.sin(a) * .88, Math.cos(a) * .88, 0], r: [0, 0, -a] }));
  } else if (type === 'civi') {
    b.add(Geo.cyl(.3, .55, .8, 6), { ...dk, p: [0, .65, 0] }).add(Geo.cyl(.42, .42, .14, 12), { ...metal, p: [0, 1.1, 0] }); y = 1.35;
    h.add(Geo.box(.7, .5, .8, .08), { ...dk, p: [0, .1, -.1] }).add(Geo.cyl(.34, .34, .3, 12), { ...metal, p: [0, .5, -.2], r: [0, 0, Math.PI / 2], sm: 1 }).add(Geo.box(.74, .12, .3, .03), { c: 0x4fb6c9, m: M.stone, p: [0, .2, .2] });
    for (let i = 0; i < 2 + t; i++) { const a = i / (2 + t) * TAU; h.add(Geo.cyl(.06, .06, 1.1, 6), { ...metal, p: [Math.sin(a) * .16, .12 + Math.cos(a) * .16, .75], r: [Math.PI / 2, 0, 0] }); } h.add(Geo.cyl(.27, .27, .12, 12), { ...dk, p: [0, .12, 1.05], r: [Math.PI / 2, 0, 0] });
  } else if (type === 'gok') {
    b.add(Geo.cyl(.45, .8, .7, 6), { ...dk, p: [0, .6, 0] }).add(Geo.cyl(.22, .3, .6, 8), { ...metal, p: [0, 1.15, 0] }); y = 1.7; const r = [-.55, 0, 0];
    h.add(Geo.box(1.25, .8, .85, .08), { c: 0x3d5a78, m: [0, .4, .5], r }); both(s => { for (const q of [-.19, .19]) h.add(Geo.cyl(.16, .16, 1, 10), { ...metal, p: [s * .3, q + .22, .3], r: [Math.PI / 2 - .55, 0, 0] }).add(Geo.cone(.12, .34, 8), { c: 0xff5a4a, m: [.7, 0, .5], p: [s * .3, q + .52, .8], r: [Math.PI / 2 - .55, 0, 0] }); h.add(Geo.box(.1, .5, .9, .03), { ...metal, p: [s * .7, 0, 0], r }); });
    if (t > 1) h.add(Geo.lathe([[0, 0], [.3, .06], [.42, .2]], 12), { ...metal, p: [0, .65, -.35], r: [-.4, 0, 0] });
  } else if (type === 'testere') {
    b.add(Geo.cyl(.6, .85, .5, 8), { ...dk, p: [0, .5, 0] }).add(Geo.cyl(.4, .4, .2, 10), { ...metal, p: [0, .85, 0] }); y = 1;
    both(s => h.add(Geo.box(.14, .34, 2, .04), { c: C.wood, m: M.wood, p: [s * .28, .2, .15] }).add(Geo.box(.16, .7, .3, .04), { ...metal, p: [s * .3, .35, -.5] })); h.add(Geo.cyl(.62, .62, .06, 22), { c: 0xdfe6ee, m: [0, 1, .18], p: [0, .5, .35], r: [0, 0, Math.PI / 2] }).add(Geo.cyl(.16, .16, .34, 8), { ...metal, p: [0, .5, .35], r: [0, 0, Math.PI / 2] });
    ringOf(12, a => h.add(Geo.cone(.1, .24, 3), { c: 0xdfe6ee, m: [0, 1, .18], p: [0, .5 + Math.cos(a) * .68, .35 + Math.sin(a) * .68], r: [a + .5, 0, 0], s: [.4, 1, 1] })); if (t > 1) h.add(Geo.box(.7, .1, .2, .03), { ...metal, p: [0, .12, 1.05] });
  } else if (type === 'fener') {
    b.add(Geo.cyl(.35, .7, .5, 6), { ...dk, p: [0, .5, 0] }).add(Geo.cyl(.12, .16, 1.5, 6), { ...metal, p: [0, 1.4, 0] }); ringOf(3, a => b.add(Geo.box(.07, .95, .07, .02), { ...metal, p: [Math.sin(a) * .42, 2.5, Math.cos(a) * .42] })); b.add(Geo.cyl(.52, .4, .12, 6), { ...metal, p: [0, 2.05, 0] }).add(Geo.cone(.6, .5, 6), { ...dk, p: [0, 3.2, 0] }); y = 2.5;
    h.add(Geo.oct(.3), { c: 0x6fe8e0, m: [2, 0, .1], s: [.8, 1.35, .8] }); ringOf(2 + t, a => h.add(Geo.box(.16, .24, .04, .01), { c: 0x6fe8e0, m: [1.6, 0, 1], p: [Math.sin(a) * .75, 0, Math.cos(a) * .75], r: [0, a, 0] }));
  } else if (type === 'asit') {
    b.add(Geo.cyl(.6, .85, .4, 8), { ...dk, p: [0, .45, 0] }); ringOf(3, a => b.add(Geo.box(.12, .7, .12, .03), { ...metal, p: [Math.sin(a) * .6, .8, Math.cos(a) * .6], r: [Math.cos(a) * -.2, 0, Math.sin(a) * .2] })); y = 1.05;
    h.add(Geo.lathe([[.1, 0], [.55, .12], [.75, .5], [.66, .9], [.76, 1.02], [.62, 1.02], [.55, .85], [0, .85]], 14), { c: 0x39443a, m: [0, .6, .45] }).add(Geo.cyl(.56, .56, .06, 14), { c: 0x8fe03a, m: [1.3, 0, .2], p: [0, .9, 0] }).add(Geo.cyl(.12, .2, .6, 8), { ...metal, p: [0, .75, .75], r: [1, 0, 0] }).add(Geo.tor(.74, .05, 6, 20), { ...metal, p: [0, .5, 0], r: [Math.PI / 2, 0, 0], sm: 1 }); [[.2, .1], [-.25, .15], [.05, -.28]].slice(0, t).forEach(q => h.add(Geo.sph(.13, 8, 6), { c: 0xb6f06a, m: [1.4, 0, .2], p: [q[0], .96, q[1]] }));
  } else if (type === 'su') {
    b.add(Geo.cyl(.55, .8, .5, 8), { ...dk, p: [0, .5, 0] }).add(Geo.cyl(.34, .34, .2, 10), { ...metal, p: [0, .85, 0] }); y = 1.1;
    h.add(Geo.cyl(.42, .42, 1, 12), { c: 0x2f6f9f, m: [0, .6, .35], p: [0, .35, -.25], r: [Math.PI / 2, 0, 0], sm: 1 }).add(Geo.sph(.42, 12, 8), { c: 0x2f6f9f, m: [0, .6, .35], p: [0, .35, -.75], sm: 1 }).add(Geo.cyl(.13, .24, .9, 10), { ...metal, p: [0, .35, .65], r: [Math.PI / 2, 0, 0] }).add(Geo.cyl(.2, .2, .14, 10), { ...metal, p: [0, .35, 1.1], r: [Math.PI / 2, 0, 0] }).add(Geo.cyl(.08, .08, .5, 6), { ...metal, p: [.2, .9, -.4] }).add(Geo.sph(.13, 8, 6), { c: 0x7fd0ff, m: [1.2, 0, .1], p: [0, .82, -.15] });
    for (let i = 0; i < t; i++) h.add(Geo.tor(.44, .045, 6, 18), { ...metal, p: [0, .35, .1 - i * .32], sm: 1 });
  } else if (type === 'zipkin') {
    b.add(Geo.cyl(.5, .9, .8, 6), { ...dk, p: [0, .65, 0] }).add(Geo.cyl(.5, .5, .2, 10), { ...metal, p: [0, 1.15, 0] }); y = 1.3;
    h.add(Geo.box(.4, .34, 2.6, .06), { c: 0x33405a, m: [0, .5, .5], p: [0, .2, .1] }).add(Geo.cyl(.09, .09, 2.5, 8), { ...metal, p: [0, .5, .5], r: [Math.PI / 2, 0, 0] }).add(Geo.cone(.2, .7, 4), { c: 0xdfe6ee, m: [0, 1, .15], p: [0, .5, 2], r: [Math.PI / 2, 0, 0] });
    both(s => { h.add(Geo.box(1.3, .2, .24, .05), { ...metal, p: [s * .75, .3, .9], r: [0, s * .5, 0] }).add(Geo.box(1.5, .04, .04, .01), { c: 0xe8dcc0, m: M.cloth, p: [s * .7, .42, -.1], r: [0, -s * .55, 0] }).add(Geo.cone(.08, .4, 4), { c: 0xdfe6ee, m: [0, 1, .15], p: [s * .13, .5, 1.6], r: [-1.2, 0, -s * .5] }).add(Geo.cyl(.3, .3, .1, 12), { ...metal, p: [s * .28, .25, -.9], r: [0, 0, Math.PI / 2] }); }); if (t === 3) h.add(Geo.oct(.2), { c: 0xff5a6a, m: M.glow, p: [0, .6, -.6] });
  } else if (type === 'katran') {
    y = 0; b.add(Geo.cyl(1.3, 1.36, .14, 14), { c: 0x3c4048, m: M.stone, p: [0, .04, 0], j: .03 }).add(Geo.cyl(1.12, 1.12, .05, 18), { c: 0x0d0e13, m: [0, .3, .08], p: [0, .13, 0] }); [[.4, .3, .22], [-.45, .1, .17], [.05, -.5, .2], [-.2, .6, .13]].forEach(q => h.add(Geo.sph(q[2], 10, 6), { c: 0x15161d, m: [0, .4, .06], p: [q[0], .12, q[1]], s: [1, .6, 1], sm: 1 }));
    for (let i = 0; i < lvl; i++) b.add(Geo.oct(.1), { c: 0xffc05a, m: [2, 0, 1], p: [Math.sin(i * .28 - .56) * 1.28, .16, Math.cos(i * .28 - .56) * 1.28] });
  } else if (type === 'diken') {
    y = 0; b.add(Geo.box(2.5, .12, 2.5, .05), { c: 0x3c3238, m: [0, .4, .6], p: [0, .04, 0] }); both(s => b.add(Geo.box(2.6, .2, .16, .05), { ...metal, p: [0, .08, s * 1.22] }).add(Geo.box(.16, .2, 2.6, .05), { ...metal, p: [s * 1.22, .08, 0] }));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) h.add(Geo.cone(.11, .75 + t * .1, 5), { c: t === 3 ? 0xffc15a : 0xc9ccd6, m: [0, 1, .25], p: [-.84 + i * .56, .2, -.84 + j * .56] });
    for (let i = 0; i < lvl; i++) b.add(Geo.oct(.1), { c: 0xffc05a, m: [3, 0, 1], p: [-.5 + i * .25, .2, 1.24] });
  } else {
    y = .1; b.add(Geo.cyl(1.15, 1.3, .16, 10), { c: 0x3c3238, m: [0, .2, .6], p: [0, .05, 0] }).add(Geo.tor(1.02, .06, 6, 28), { ...metal, p: [0, .14, 0], r: [Math.PI / 2, 0, 0], sm: 1 });
    h.add(Geo.cyl(.5, .62, .2, 6), { ...metal, p: [0, .08, 0] }).add(Geo.oct(.34), { c: 0xff4fa0, m: [2.8, 0, .2], p: [0, .28, 0], s: [1, .75, 1] }); ringOf(6, a => h.add(Geo.box(.12, .05, .42, .02), { c: 0xff4fa0, m: [2, 0, 1], p: [Math.sin(a) * .8, .06, Math.cos(a) * .8], r: [0, a, 0] }));
    for (let i = 0; i < lvl; i++) b.add(Geo.oct(.1), { c: 0xffc05a, m: [3, 0, 1], p: [Math.sin(i * .28 - .56) * 1.2, .16, Math.cos(i * .28 - .56) * 1.2] });
  }
  return wCache[key] = { base: b.bake(big), head: h.bake(big), y: y * big };
}

