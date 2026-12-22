'use strict';
/* ---------- Bütün modeller kodla kurulur; hepsi +z yönüne bakar ---------- */
const C = { basalt: 0x4a4044, dark: 0x262024, obs: 0x15121c, iron: 0x74737c, gold: 0xe0a13c, wood: 0x6b4128, wood2: 0x8a5a36, ice: 0x8fdcff, cyan: 0x39c8ff, ember: 0xff5a14, hot: 0xffb14a, bone: 0xd8c7a5, red: 0x8e2016, skin: 0xb8371c, cloth: 0x5a1f2c };

/* --- Merkez kule --- */
function towerGeo(lvl) {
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
function crystalGeo() { const k = new Kit(); k.add(Geo.oct(1), { c: 0x3fd0ff, m: [2.2, .1, .1], s: [.72, 1.6, .72] }).add(Geo.oct(.6), { c: 0xd8f8ff, m: [4, 0, .1], s: [.5, 1.5, .5] }); return k.bake(); }
function haloGeo() { const k = new Kit(); k.add(Geo.tor(1.5, .06, 6, 40), { c: C.gold, m: M.gold, sm: 1 }); ringOf(6, a => k.add(Geo.oct(.14), { c: 0x6fe0ff, m: M.glow, p: [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0] })); return k.bake(); }

/* --- Silahlar: gövde + dönen başlık --- */
const wCache = {};
function weaponGeo(type, lvl) {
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

/* --- Düşmanlar --- */
const eyes = (k, y, z, x, r, l, c = 0xffe08a) => both(s => k.add(Geo.sph(r, 6, 5), { c, m: M.hot, p: [s * x, y, z], limb: l }));
const CREATURE = {
  cin() {
    const k = new Kit(), sk = { c: C.skin, m: [-.8, 0, .7] }, dk = { c: 0x54150f, m: M.hide };
    k.limb('b', [0, 0, 0], [.05, 0, 2]); both(s => { k.limb('l' + s, [s * .16, .42, 0], [.75, s > 0 ? 0 : Math.PI, 0]).limb('a' + s, [s * .3, .8, 0], [.7, s > 0 ? Math.PI : 0, 0]); });
    k.add(Geo.ico(.3, 1), { ...sk, p: [0, .66, 0], s: [1, 1.05, .85], j: .02, limb: 'b' }).add(Geo.ico(.27, 1), { ...sk, p: [0, 1.03, .08], s: [1.1, .95, 1], limb: 'b' }).add(Geo.box(.3, .07, .1, .02), { c: 0xffc860, m: M.hot, p: [0, .93, .31], limb: 'b' }); eyes(k, 1.08, .32, .11, .05, 'b');
    both(s => {
      k.add(Geo.cone(.07, .42, 5), { c: 0x2b1614, m: M.obs, p: [s * .19, 1.32, .02], r: [-.3, 0, -s * .45], limb: 'b' }).add(Geo.cone(.09, .34, 4), { ...sk, p: [s * .34, 1.07, 0], r: [0, 0, -s * 1.4], limb: 'b' });
      k.add(Geo.cyl(.08, .06, .42, 6), { ...dk, p: [s * .16, .24, 0], limb: 'l' + s }).add(Geo.box(.15, .08, .26, .03), { c: 0x2b1614, m: M.obs, p: [s * .16, .04, .06], limb: 'l' + s });
      k.add(Geo.cyl(.07, .06, .46, 6), { ...sk, p: [s * .35, .6, .04], r: [-.3, 0, s * .2], limb: 'a' + s }).add(Geo.ico(.09), { ...dk, p: [s * .4, .38, .12], limb: 'a' + s });
    });
    k.add(Geo.cone(.05, .55, 5), { ...dk, p: [0, .5, -.42], r: [-2, 0, 0], limb: 'b' }).add(Geo.box(.05, .75, .05, .01), { c: 0x50352a, m: M.wood, p: [.42, .55, .25], r: [1.1, 0, 0], limb: 'a1' }).add(Geo.cone(.08, .3, 4), { c: C.hot, m: M.glow, p: [.42, .74, .66], r: [1.1, 0, 0], limb: 'a1' });
    return k.bake(1.12);
  },
  tazi() {
    const k = new Kit(), sk = { c: 0x2c1a1c, m: [-1.7, 0, .6] }; k.limb('b', [0, 0, 0], [.09, 0, 2]);
    k.add(Geo.ico(.34, 1), { ...sk, p: [0, .72, .28], s: [.85, .95, 1.15], j: .03, limb: 'b' }).add(Geo.ico(.27, 1), { ...sk, p: [0, .68, -.35], s: [.85, .9, 1.3], j: .02, limb: 'b' }).add(Geo.box(.3, .28, .42, .08), { ...sk, p: [0, .98, .72], r: [.1, 0, 0], limb: 'b' }).add(Geo.box(.2, .15, .36, .04), { ...sk, p: [0, .9, 1], r: [.15, 0, 0], limb: 'b' }).add(Geo.box(.17, .05, .3, .02), { c: 0xffb14a, m: M.hot, p: [0, .82, 1], r: [.25, 0, 0], limb: 'b' }); eyes(k, 1.05, .92, .11, .045, 'b');
    both(s => { k.add(Geo.cone(.08, .32, 4), { ...sk, p: [s * .12, 1.2, .58], r: [-.5, 0, -s * .3], limb: 'b' }); for (const [z, ph] of [[.42, 0], [-.52, 2.4]]) { const n = 'l' + s + z; k.limb(n, [s * .2, .66, z], [.95, ph + (s > 0 ? 0 : .7), 0]); k.add(Geo.cyl(.1, .06, .42, 6), { ...sk, p: [s * .2, .47, z], r: [.2, 0, 0], limb: n }).add(Geo.cyl(.05, .045, .36, 5), { ...sk, p: [s * .2, .18, z - .06], r: [-.15, 0, 0], limb: n }).add(Geo.box(.13, .07, .2, .02), { c: 0x120c0e, m: M.obs, p: [s * .2, .03, z], limb: n }); } });
    for (let i = 0; i < 6; i++) k.add(Geo.cone(.08, .36 - Math.abs(i - 1.5) * .03, 4), { c: 0xff6a18, m: [2.8, 0, 1], p: [0, 1.06 - i * .035, .5 - i * .2], r: [-.7, 0, 0], limb: 'b' });
    k.add(Geo.cone(.07, .7, 5), { c: 0xff7a22, m: M.glow, p: [0, .9, -.95], r: [-1.1, 0, 0], limb: 'b' }); return k.bake(1.08);
  },
  golem() {
    const k = new Kit(), rk = { c: 0x4b3c3b, m: [-1.5, 0, .9] }, dk = { c: 0x2f2628, m: [-.8, 0, .9] }; k.limb('b', [0, 0, 0], [.05, 0, 2]);
    k.add(Geo.ico(.72, 1), { ...rk, p: [0, 1.35, 0], s: [1.15, .95, .85], j: .07, limb: 'b' }).add(Geo.ico(.42, 0), { ...dk, p: [0, .82, 0], s: [1.2, .8, .9], j: .05, limb: 'b' }).add(Geo.ico(.32, 1), { ...rk, p: [0, 1.86, .34], j: .04, limb: 'b' }).add(Geo.box(.4, .1, .12, .03), { c: C.hot, m: M.hot, p: [0, 1.88, .62], limb: 'b' }).add(Geo.oct(.2), { c: 0xff7420, m: M.hot, p: [0, 1.36, .6], limb: 'b' });
    both(s => {
      k.limb('l' + s, [s * .36, .75, 0], [.45, s > 0 ? 0 : Math.PI, 0]).limb('a' + s, [s * .85, 1.6, 0], [.42, s > 0 ? Math.PI : 0, 0]);
      k.add(Geo.ico(.42, 0), { ...dk, p: [s * .86, 1.68, 0], j: .05, limb: 'a' + s }).add(Geo.cyl(.22, .27, .6, 6), { ...rk, p: [s * .98, 1.18, .05], j: .03, limb: 'a' + s }).add(Geo.ico(.38, 1), { ...rk, p: [s * 1.02, .72, .12], s: [1, 1.05, 1.05], j: .05, limb: 'a' + s });
      k.add(Geo.cyl(.24, .3, .65, 6), { ...rk, p: [s * .36, .42, 0], j: .03, limb: 'l' + s }).add(Geo.box(.5, .2, .66, .06), { ...dk, p: [s * .36, .1, .08], j: .02, limb: 'l' + s });
      k.add(Geo.cone(.16, .55, 5), { c: 0x1d181d, m: M.obs, p: [s * .5, 2.05, -.25], r: [-.5, 0, -s * .4], limb: 'b' });
    }); k.add(Geo.cone(.2, .75, 5), { c: 0x1d181d, m: M.obs, p: [0, 2.05, -.35], r: [-.6, 0, 0], limb: 'b' }); return k.bake(1.02);
  },
  yarasa() {
    const k = new Kit(), sk = { c: 0x3a1b22, m: [-.9, 0, .7] }; k.limb('b', [0, 0, 0], [.1, 1.5, 2]);
    k.add(Geo.ico(.26, 1), { ...sk, s: [.9, .9, 1.3], limb: 'b' }).add(Geo.ico(.2, 1), { ...sk, p: [0, .12, .36], limb: 'b' }).add(Geo.cone(.08, .4, 4), { ...sk, p: [0, 0, -.45], r: [-1.6, 0, 0], limb: 'b' }); eyes(k, .17, .52, .08, .045, 'b');
    both(s => { k.add(Geo.cone(.07, .28, 4), { ...sk, p: [s * .12, .34, .3], r: [0, 0, -s * .3], limb: 'b' }); k.limb('w' + s, [s * .16, .05, 0], [s * .75, 0, 1]); const w = new THREE.Shape(); w.moveTo(0, .3); w.lineTo(.75, .55); w.lineTo(1.35, .25); w.lineTo(1.05, -.1); w.lineTo(.8, .02); w.lineTo(.6, -.32); w.lineTo(.35, -.12); w.lineTo(0, -.35); k.add(new THREE.ExtrudeGeometry(w, { depth: .03, bevelEnabled: false }), { c: 0xa0281a, m: [.5, 0, .8], p: [s * .15, .05, 0], r: [Math.PI / 2, 0, 0], s: [s, 1, 1], limb: 'w' + s }); k.add(Geo.box(1.3, .05, .06, .02), { ...sk, p: [s * .8, .07, .42], r: [0, s * -.06, 0], limb: 'w' + s }); });
    return k.bake(1.15);
  },
  topak(mini) {
    const k = new Kit(); k.limb('b', [0, .1, 0], [.12, 0, 2]); k.add(Geo.ico(.6, 2), { c: 0x7a2412, m: [-2.6, 0, .5], p: [0, .56, 0], s: [1.1, .9, 1.1], j: .03, limb: 'b' }).add(Geo.cyl(.62, .74, .18, 10), { c: 0xff5a14, m: [1.8, 0, 1], p: [0, .1, 0] }); eyes(k, .72, .56, .2, .1, 'b', 0xfff0b0); k.add(Geo.box(.36, .1, .1, .03), { c: 0xffd070, m: M.hot, p: [0, .46, .62], limb: 'b' });
    if (!mini) { ringOf(6, (a, i) => k.add(Geo.ico(.19, 0), { c: 0x2b2226, m: M.stone, p: [Math.sin(a) * .5, .7 + (i % 2) * .22, Math.cos(a) * .5 - .1], j: .03, limb: 'b' })); k.add(Geo.ico(.22, 0), { c: 0x2b2226, m: M.stone, p: [.05, 1.1, -.05], j: .03, limb: 'b' }); } return k.bake(mini ? .62 : 1.12);
  },
  topakcik() { return CREATURE.topak(true); },
  sovalye() {
    const k = new Kit(), ar = { c: 0x2a2438, m: [0, .75, .24] }, tr = { c: 0xb5722c, m: M.gold }; k.limb('b', [0, 0, 0], [.04, 0, 2]);
    k.add(Geo.cyl(.42, .3, .62, 8), { ...ar, p: [0, 1.12, 0], s: [1, 1, .72], limb: 'b' }).add(Geo.cyl(.34, .42, .32, 8), { ...ar, p: [0, .74, 0], s: [1, 1, .8], limb: 'b' }).add(Geo.box(.62, .07, .5, .02), { ...tr, p: [0, .88, 0], limb: 'b' }).add(Geo.box(.34, .4, .38, .1), { ...ar, p: [0, 1.65, .03], limb: 'b' }).add(Geo.box(.28, .06, .1, .02), { c: 0xff5a1a, m: M.hot, p: [0, 1.67, .2], limb: 'b' }).add(Geo.box(.05, .4, .5, .02), { c: 0xc4301c, m: [.5, 0, .9], p: [0, 1.95, -.05], limb: 'b' }).add(Geo.oct(.1), { c: 0xff5a1a, m: M.hot, p: [0, 1.2, .32], limb: 'b' });
    k.add(Geo.box(.66, 1.1, .05, .02), { c: 0x6b1a1e, m: M.cloth, p: [0, .95, -.34], r: [.14, 0, 0], limb: 'b' });
    both(s => { k.limb('l' + s, [s * .18, .7, 0], [.55, s > 0 ? 0 : Math.PI, 0]).limb('a' + s, [s * .46, 1.35, 0], [s > 0 ? .4 : .12, s > 0 ? Math.PI : 0, 0]); k.add(Geo.ico(.25, 1), { ...ar, p: [s * .5, 1.42, 0], s: [1.1, .8, 1], limb: 'a' + s }).add(Geo.cone(.08, .35, 4), { ...tr, p: [s * .58, 1.66, 0], r: [0, 0, -s * .5], limb: 'a' + s }).add(Geo.cyl(.1, .12, .55, 6), { ...ar, p: [s * .55, 1.05, .06], limb: 'a' + s }).add(Geo.cyl(.13, .1, .6, 6), { ...ar, p: [s * .18, .38, 0], limb: 'l' + s }).add(Geo.box(.22, .14, .4, .04), { ...ar, p: [s * .18, .07, .06], limb: 'l' + s }); });
    k.add(Geo.box(.1, 1.35, .05, .02), { c: 0xff7a28, m: [1.8, .3, .3], p: [.58, 1.25, .5], r: [.7, 0, 0], limb: 'a1' }).add(Geo.box(.34, .07, .1, .02), { ...tr, p: [.58, .85, .17], r: [.7, 0, 0], limb: 'a1' }); k.add(Geo.box(.66, .95, .1, .05), { ...ar, p: [-.58, 1, .38], r: [0, -.15, 0], limb: 'a-1' }).add(Geo.oct(.2), { ...tr, p: [-.58, 1.02, .45], s: [1, 1.4, .3], limb: 'a-1' }); return k.bake(1.1);
  },
  saman() {
    const k = new Kit(), rb = { c: 0x471a3a, m: M.cloth }; k.limb('b', [0, 0, 0], [.07, 0, 2]).limb('a1', [.34, 1.3, 0], [.25, 0, 0]).limb('a-1', [-.34, 1.3, 0], [.35, 1.5, 0]);
    k.add(Geo.lathe([[.62, 0], [.5, .25], [.34, .8], [.36, 1.25], [.2, 1.5], [0, 1.55]], 9), { ...rb, limb: 'b' }).add(Geo.ico(.24, 1), { c: C.bone, m: M.bone, p: [0, 1.68, .08], s: [.9, 1.15, .95], limb: 'b' }).add(Geo.cone(.38, .6, 8), { ...rb, p: [0, 1.82, -.08], r: [-.25, 0, 0], limb: 'b' }); eyes(k, 1.7, .29, .09, .05, 'b', 0x8cff7a);
    both(s => k.add(Geo.cone(.06, .5, 5), { c: C.bone, m: M.bone, p: [s * .28, 1.98, 0], r: [0, 0, -s * .7], limb: 'b' }).add(Geo.cone(.15, .7, 6), { ...rb, p: [s * .42, 1.05, .16], r: [-.6, 0, s * .25], limb: 'a' + s }));
    k.add(Geo.cyl(.04, .05, 1.9, 6), { c: C.wood, m: M.wood, p: [.52, 1.05, .38], limb: 'a1' }).add(Geo.oct(.2), { c: 0x7dff6a, m: [2.6, 0, .3], p: [.52, 2.12, .38], s: [1, 1.4, 1], limb: 'a1' }).add(Geo.tor(.26, .035, 5, 16, 4.6), { c: C.gold, m: M.gold, p: [.52, 2.12, .38], sm: 1, limb: 'a1' }); ringOf(5, a => k.add(Geo.ico(.06), { c: C.bone, m: M.bone, p: [Math.sin(a) * .37, 1.22, Math.cos(a) * .37], limb: 'b' })); return k.bake(1.05);
  },
  ejder() {
    const k = new Kit(), sk = { c: 0x7a1d14, m: [-1.1, .1, .5] }, dk = { c: 0x2c1418, m: M.obs }; k.limb('b', [0, 0, 0], [.14, 1.5, 2]);
    k.add(Geo.ico(.6, 1), { ...sk, s: [.85, .8, 1.5], j: .03, limb: 'b' }).add(Geo.cyl(.2, .36, .9, 7), { ...sk, p: [0, .38, 1.05], r: [.95, 0, 0], limb: 'b' }).add(Geo.box(.44, .36, .6, .1), { ...sk, p: [0, .72, 1.6], limb: 'b' }).add(Geo.box(.3, .2, .5, .05), { ...sk, p: [0, .66, 2.02], limb: 'b' }).add(Geo.box(.26, .06, .44, .02), { c: C.hot, m: M.hot, p: [0, .54, 2], limb: 'b' }); eyes(k, .84, 1.84, .2, .07, 'b');
    for (let i = 0; i < 6; i++) k.add(Geo.cyl(.26 - i * .04, .3 - i * .04, .42, 6), { ...sk, p: [0, -.05 + i * .04, -1 - i * .36], r: [Math.PI / 2 - .1, 0, 0], limb: 'b' }).add(Geo.cone(.09, .34, 4), { ...dk, p: [0, .5 - i * .06, .5 - i * .42], r: [-.4, 0, 0], limb: 'b' }); k.add(Geo.oct(.26), { c: 0xff6a18, m: M.glow, p: [0, .2, -3.1], s: [1, .4, 1.6], limb: 'b' });
    both(s => { k.add(Geo.cone(.08, .6, 5), { ...dk, p: [s * .16, 1.02, 1.36], r: [-1.1, 0, -s * .25], limb: 'b' }).add(Geo.cone(.12, .5, 5), { ...dk, p: [s * .34, -.5, -.3], r: [2.8, 0, 0], limb: 'b' }); k.limb('w' + s, [s * .4, .2, .1], [s * .55, 0, 1]); const w = new THREE.Shape(); w.moveTo(0, .5); w.lineTo(1.1, 1.15); w.lineTo(2.7, .7); w.lineTo(2.3, .05); w.lineTo(1.8, .2); w.lineTo(1.5, -.6); w.lineTo(1, -.25); w.lineTo(.6, -.9); w.lineTo(0, -.6); k.add(new THREE.ExtrudeGeometry(w, { depth: .05, bevelEnabled: false }), { c: 0xb8401a, m: [.45, 0, .7], p: [s * .4, .25, .1], r: [Math.PI / 2, 0, 0], s: [s, 1, 1], limb: 'w' + s }).add(Geo.box(1.35, .12, .14, .04), { ...dk, p: [s * .95, .25, .92], r: [0, -s * .52, 0], limb: 'w' + s }).add(Geo.box(1.7, .1, .11, .03), { ...dk, p: [s * 2.3, .25, 1.03], r: [0, s * .27, 0], limb: 'w' + s }); });
    return k.bake(.86);
  },
  lord() {
    const k = new Kit(), rk = { c: 0x3a2c30, m: [-2, .05, .75] }, dk = { c: 0x17131b, m: M.obs }, go = { c: 0xc27a2c, m: M.gold }; k.limb('b', [0, 0, 0], [.1, 0, 2]);
    k.add(Geo.ico(1.25, 2), { ...rk, p: [0, 3.3, 0], s: [1.2, 1, .8], j: .06, limb: 'b' }).add(Geo.ico(.85, 1), { ...rk, p: [0, 2.2, 0], s: [1, .9, .8], j: .05, limb: 'b' }).add(Geo.cyl(.95, 1.05, .35, 10), { ...go, p: [0, 1.85, 0], s: [1, 1, .85], limb: 'b' }).add(Geo.box(.9, 1.1, .12, .04), { c: 0x6b1a1e, m: M.cloth, p: [0, 1.25, .78], limb: 'b' });
    k.add(Geo.ico(.55, 1), { ...rk, p: [0, 4.55, .35], s: [.95, 1.1, 1], j: .04, limb: 'b' }).add(Geo.box(.7, .22, .25, .05), { ...dk, p: [0, 4.85, .78], limb: 'b' }).add(Geo.box(.5, .14, .2, .04), { c: C.hot, m: M.hot, p: [0, 4.28, .85], limb: 'b' }); eyes(k, 4.68, .86, .2, .1, 'b'); k.add(Geo.oct(.45), { c: 0xff6418, m: [7, 0, 1], p: [0, 3.4, .95], s: [1, 1.3, .6], limb: 'b' }).add(Geo.tor(.55, .08, 6, 20), { ...go, p: [0, 3.4, .92], sm: 1, limb: 'b' });
    ringOf(5, a => k.add(Geo.cone(.12, .8, 5), { ...go, p: [Math.sin(a) * .42, 5.3, .3 + Math.cos(a) * .42], r: [Math.cos(a) * .25, 0, -Math.sin(a) * .25], limb: 'b' }));
    both(s => {
      k.limb('l' + s, [s * .6, 1.7, 0], [.4, s > 0 ? 0 : Math.PI, 0]).limb('a' + s, [s * 1.6, 3.9, 0], [.38, s > 0 ? Math.PI : 0, 0]);
      k.add(Geo.cone(.22, 1.5, 6), { ...dk, p: [s * .6, 5.05, .1], r: [.3, 0, -s * 1], limb: 'b' }).add(Geo.cone(.15, .9, 6), { ...dk, p: [s * 1.2, 5.6, .3], r: [.4, 0, -s * .2], limb: 'b' });
      k.add(Geo.ico(.75, 1), { ...dk, p: [s * 1.6, 4, 0], s: [1.1, .85, 1], j: .05, limb: 'a' + s }); for (let i = 0; i < 3; i++) k.add(Geo.cone(.15, .75, 5), { ...go, p: [s * (1.35 + i * .36), 4.7 - i * .2, -.1], r: [0, 0, -s * (.15 + i * .4)], limb: 'a' + s });
      k.add(Geo.cyl(.38, .42, 1.2, 7), { ...rk, p: [s * 1.85, 3, .1], j: .04, limb: 'a' + s }).add(Geo.cyl(.5, .42, .9, 8), { ...dk, p: [s * 1.92, 2.15, .3], limb: 'a' + s }).add(Geo.ico(.5, 1), { ...rk, p: [s * 1.92, 1.6, .4], j: .05, limb: 'a' + s });
      k.add(Geo.cyl(.42, .5, 1.2, 7), { ...rk, p: [s * .6, 1.05, 0], j: .04, limb: 'l' + s }).add(Geo.box(.95, .4, 1.25, .12), { ...dk, p: [s * .6, .2, .15], limb: 'l' + s });
    });
    k.add(Geo.cyl(.1, .12, 4, 7), { ...dk, p: [1.92, 1.9, 1.1], r: [1.15, 0, 0], limb: 'a1' }).add(Geo.box(1.1, 1, 1, .15), { ...rk, p: [1.92, 2.75, 2.95], r: [1.15, 0, 0], j: .05, limb: 'a1' }).add(Geo.tor(.62, .1, 6, 16), { ...go, p: [1.92, 2.62, 2.65], r: [1.15 - Math.PI / 2, 0, 0], limb: 'a1' });
    return k.bake(.98);
  },
};

/* --- Çevre parçaları --- */
function gateGeo() {
  const k = new Kit(), st = { c: 0x3f353a, m: [-.5, 0, .85] }, dk = { c: 0x17131b, m: M.obs };
  both(s => { k.add(Geo.box(1.5, 5.2, 1.7, .2), { ...st, p: [s * 3, 2.2, 0], j: .06 }).add(Geo.box(1.9, .8, 2.1, .15), { ...dk, p: [s * 3, .1, 0] }).add(Geo.cone(.5, 2.6, 5), { ...dk, p: [s * 3.3, 6, 0], r: [0, 0, -s * .2] }).add(Geo.cone(.3, 1.6, 5), { ...dk, p: [s * 4, 4.6, 0], r: [0, 0, -s * .7] }).add(Geo.box(.5, 2.4, .12, .04), { c: 0xff6a1c, m: [2.2, 0, 1], p: [s * 3, 2.5, .88] }); });
  k.add(Geo.box(7.6, 1.3, 1.8, .2), { ...st, p: [0, 5.1, 0], j: .06 }).add(Geo.ico(.8, 1), { c: C.bone, m: M.bone, p: [0, 5.3, .9], s: [.95, 1.1, .8] }).add(Geo.box(.7, .35, .4, .06), { c: C.bone, m: M.bone, p: [0, 4.55, 1.05] }); both(s => k.add(Geo.sph(.2, 8, 6), { c: 0xff7a22, m: M.hot, p: [s * .3, 5.35, 1.45] }).add(Geo.cone(.2, 1.4, 5), { c: C.bone, m: M.bone, p: [s * .95, 6, .8], r: [0, 0, -s * .7] })); return k.bake();
}
function padGeo() { const k = new Kit(); k.add(Geo.cyl(1.5, 1.85, 2.4, 6), { c: 0x453a40, m: M.stone, p: [0, -1.24, 0], j: .06 }).add(Geo.cyl(1.38, 1.5, .16, 6), { c: 0x6c5f66, m: [0, .05, .7], p: [0, -.02, 0] }); ringOf(6, a => k.add(Geo.box(.2, .28, .3, .05), { c: 0x51454c, m: M.stone, p: [Math.sin(a) * 1.4, .06, Math.cos(a) * 1.4], r: [0, a, 0] })); return k.bake(); }
function trapSlotGeo() { const k = new Kit(); both(s => k.add(Geo.box(2.7, .14, .22, .05), { c: 0x6c5f66, m: M.stone, p: [0, .02, s * 1.35] }).add(Geo.box(.22, .14, 2.7, .05), { c: 0x6c5f66, m: M.stone, p: [s * 1.35, .02, 0] })); return k.bake(); }
function columnGeo() { const k = new Kit(); k.add(Geo.cyl(.46, .5, 1, 6), { c: 0x3b3238, m: [0, .05, .7], p: [0, .5, 0] }); return k.bake(); }
function shardGeo() { const k = new Kit(); k.add(Geo.cone(.5, 2, 5), { c: 0x120f18, m: M.obs, p: [0, .8, 0], j: .06 }).add(Geo.cone(.3, 1.3, 5), { c: 0x120f18, m: M.obs, p: [.45, .5, .1], r: [0, 0, -.5], j: .04 }); return k.bake(); }
function brazierGeo() { const k = new Kit(); k.add(Geo.cyl(.1, .16, 1.1, 6), { c: 0x3a3238, m: M.iron, p: [0, .5, 0] }).add(Geo.cyl(.34, .16, .3, 8), { c: 0x54484e, m: M.iron, p: [0, 1.15, 0] }).add(Geo.cyl(.27, .27, .05, 8), { c: 0xff8a2c, m: M.hot, p: [0, 1.3, 0] }); return k.bake(); }
function bonesGeo() {
  const k = new Kit(), b = { c: 0xb9a583, m: M.bone }; for (let i = 0; i < 7; i++) { const z = i * 1.5 - 4.5, r = 2.3 - Math.abs(i - 2.4) * .24; both(s => k.add(Geo.tor(r, .15, 5, 12, 2.1), { ...b, p: [s * .1, 0, z], r: [0, s > 0 ? 0 : Math.PI, 0] })); k.add(Geo.box(.45, .5, 1.1, .12), { ...b, p: [0, r - .02, z] }).add(Geo.cone(.14, .7, 4), { ...b, p: [0, r + .5, z], r: [-.3, 0, 0] }); }
  k.add(Geo.box(1.4, 1, 2, .3), { ...b, p: [0, 1.3, 7], r: [.25, 0, 0] }).add(Geo.box(.95, .55, 1.6, .18), { ...b, p: [0, .8, 8.4], r: [.25, 0, 0] }); both(s => k.add(Geo.sph(.27, 8, 6), { c: 0x120c0c, m: M.stone, p: [s * .55, 1.5, 7.6] }).add(Geo.cone(.25, 2, 6), { ...b, p: [s * .65, 2.2, 5.9], r: [-1, 0, -s * .3] })); return k.bake();
}
