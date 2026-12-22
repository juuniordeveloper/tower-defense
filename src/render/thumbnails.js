/* Dükkân ve düşman resimleri gerçek modellerden çekilir; ayrı resim dosyası gerekmez */
import * as THREE from 'three';
import { V3, U } from './kit.js';
import { WEAPONS } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';
import { weaponGeo } from './models/weapons.js';
export function renderThumbnails(r, scene, world, view) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 60), W = 176, out = {}, cv = document.createElement('canvas'); s.environment = scene.environment; cv.width = cv.height = W; const x = cv.getContext('2d');
  const k = new THREE.DirectionalLight(0xffffff, 3.6), l = new THREE.DirectionalLight(0x8fb4ff, 2.4); k.position.set(-3, 5, 4); l.position.set(4, 1, -3); s.add(k, l, new THREE.HemisphereLight(0xc4d2ee, 0x5a5566, 1.8)); r.setPixelRatio(1); r.setSize(W, W, false); r.setClearColor(0, 0); const sm = r.shadowMap.enabled, heat = U.heat.value; r.shadowMap.enabled = false; U.heat.value = .1;
  const shot = (n, geos, tilt) => { const g = new THREE.Group(); for (const [q, y] of geos) { const m = new THREE.Mesh(q, world.uber); m.position.y = y; g.add(m); } g.rotation.y = .55; s.add(g); const b = new THREE.Box3().setFromObject(g), o = b.getCenter(V3()), h = b.getSize(V3()).length() * .5, d = h / Math.sin(15 * Math.PI / 180) * .7; c.position.set(o.x, o.y + Math.sin(tilt) * d, o.z + Math.cos(tilt) * d); c.lookAt(o); r.render(s, c); x.clearRect(0, 0, W, W); x.drawImage(r.domElement, 0, 0); out[n] = cv.toDataURL(); s.remove(g); };
  for (const n in WEAPONS) { const g = weaponGeo(n, 1); shot(n, [[g.base, 0], [g.head, g.y]], WEAPONS[n].kind === 'trap' ? .75 : .3); }
  for (const n in ENEMIES) shot(n, [[view.types[n].g, 0]], ENEMIES[n].fly ? .6 : .2);
  r.shadowMap.enabled = sm; U.heat.value = heat; return out;
}
