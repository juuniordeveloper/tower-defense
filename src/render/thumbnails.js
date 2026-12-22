/* Dükkân, düşman ve kart resimleri gerçek modellerden çekilir; ayrı resim dosyası gerekmez */
import * as THREE from 'three';
import { V3, U } from './kit.js';
import { WEAPONS } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';
import { CARDS } from '../config/cards.js';
import { weaponGeo } from './models/weapons.js';
import { EMBLEM, CARD_ART } from './models/emblems.js';
/** Sırayla çizer, her birkaç resimde bir durur ki yükleme çubuğu donmasın. Sonuç out içine yazılır. */
export function* renderThumbnails(r, scene, world, view, out) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 80), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); s.environment = scene.environment;
  const k = new THREE.DirectionalLight(0xfff1de, 3.8), l = new THREE.DirectionalLight(0x8fb4ff, 2.6); k.position.set(-3, 5, 4); l.position.set(4, 1, -3); s.add(k, l, new THREE.HemisphereLight(0xc4d2ee, 0x5a5566, 1.5));
  const size = W => { cv.width = cv.height = W; r.setPixelRatio(1); r.setSize(W, W, false); r.setClearColor(0, 0); }, sm = r.shadowMap.enabled, heat = U.heat.value; let W = 176;
  const shot = (geos, tilt, zoom = .7, yaw = .55) => {
    const g = new THREE.Group(); for (const [q, y] of geos) { const m = new THREE.Mesh(q, world.uber); m.position.y = y; g.add(m); } g.rotation.y = yaw; s.add(g);
    const b = new THREE.Box3().setFromObject(g), o = b.getCenter(V3()), d = b.getSize(V3()).length() * .5 / Math.sin(15 * Math.PI / 180) * zoom; c.position.set(o.x, o.y + Math.sin(tilt) * d, o.z + Math.cos(tilt) * d); c.lookAt(o);
    r.shadowMap.enabled = false; U.heat.value = .1; r.render(s, c); r.shadowMap.enabled = sm; U.heat.value = heat; s.remove(g);
    /* modelin çevresindeki boşluk kırpılır, resim kutuyu doldurur */
    x.clearRect(0, 0, W, W); x.drawImage(r.domElement, 0, 0); const p = x.getImageData(0, 0, W, W).data; let l = W, t = W, e = 0, q = 0; for (let i = 3, n = 0; n < W * W; i += 4, n++) if (p[i] > 40) { const u = n % W, v = n / W | 0; if (u < l) l = u; if (u > e) e = u; if (v < t) t = v; if (v > q) q = v; }
    const m = Math.max(e - l, q - t) + 1, z = m * 1.06; x.clearRect(0, 0, W, W); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, (l + e) / 2 - z / 2, (t + q) / 2 - z / 2, z, z, 0, 0, W, W); return cv.toDataURL();
  };
  const tint = (g, c) => { const q = g.clone(), a = q.attributes.color, m = q.attributes.aMat, k = new THREE.Color(c); for (let i = 0; i < a.count; i++) { const v = (a.getX(i) + a.getY(i) + a.getZ(i)) * .7 + .35; a.setXYZ(i, k.r * v, k.g * v, k.b * v); if (m.getX(i) < .9) m.setXYZW(i, .22, .1, .06, 0); } return q; };
  size(W); let i = 0;
  for (const n in WEAPONS) { const g = weaponGeo(n, 1); out[n] = shot([[g.base, 0], [g.head, g.y]], WEAPONS[n].kind === 'trap' ? .75 : .3); if (++i % 6 === 0) yield; }
  for (const n in ENEMIES) { out[n] = shot([[view.types[n].g, 0]], ENEMIES[n].fly ? .75 : .16, ENEMIES[n].fly ? .56 : .66, ENEMIES[n].fly ? .7 : .45); if (++i % 6 === 0) yield; }
  size(W = 300);
  for (const n in CARDS) { const a = CARD_ART[n]; let geos, tilt = .3, zoom = .68; if (!a) geos = [[EMBLEM[n]().bake(), 0]]; else if (a[0] === 'e') { geos = [[view.types[a[1]].g, 0]]; tilt = ENEMIES[a[1]].fly ? .8 : .16; zoom = ENEMIES[a[1]].fly ? .54 : .64; } else { const g = weaponGeo(...a.slice(1, 4)); geos = [[g.base, 0], [g.head, g.y]]; if (a[4]) geos = geos.map(([q, y]) => [tint(q, a[4]), y]); tilt = WEAPONS[a[1]].kind === 'trap' ? .7 : .3; } out['k_' + n] = shot(geos, tilt, zoom); if (++i % 5 === 0) yield; }
}
