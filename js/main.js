'use strict';
/* ---------- Oyun döngüsü, girişler, kalite ayarı, kayıt ---------- */
const KEY = 'kor-kalesi-v1';
const QUALITY = { low: { low: true, dpr: 1, shadow: 1024, grid: 208, post: false, msaa: 0, tex: 256 }, med: { dpr: 1.5, shadow: 1536, grid: 256, post: true, msaa: 0, tex: 512 }, high: { dpr: 2, shadow: 2048, grid: 320, post: true, msaa: 4, tex: 512 } };
class Game {
  constructor() {
    let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
    this.opt = { snd: true, mus: true, gfx: 'oto', auto: null, ...d.opt }; this.hasSave = !!d.sim; this.speed = 1; this.acc = 0; this.inMenu = true; this.paused = false; this.scale = 1; this.fps = 60; this.slow = 0;
    const mob = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4; this.mob = mob;
    this.ql = this.opt.gfx !== 'oto' ? this.opt.gfx : this.opt.auto || (mob ? (mem <= 3 || cores <= 4 ? 'low' : 'med') : cores <= 4 ? 'med' : 'high'); this.Q = QUALITY[this.ql] || QUALITY.med;
    this.sim = new Sim(d.sim, (...a) => this.on(...a)); this.snd = new Sound(); this.snd.on = this.opt.snd; this.snd.music = this.opt.mus;
  }
  persist() { this.hasSave = true; this.store(this.sim.save()); }
  store(sim) { try { localStorage.setItem(KEY, JSON.stringify({ sim: sim === undefined ? (this.hasSave ? this.sim.save() : null) : sim, opt: this.opt })); } catch { } }
  async init() {
    const Q = this.Q, r = this.r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !Q.post, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = Q.low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    U.fogC.value = new THREE.Color(.105, .026, .016); const s = this.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(0, U.fogD.value); s.fog.color.copy(U.fogC.value); this.cam = new THREE.PerspectiveCamera(46, 1, .5, 900); this.rig = new Rig(this.cam);
    const wait = () => new Promise(f => setTimeout(f, 0)), pr = (t, p) => { $('loadT').textContent = t; $('loadB').style.width = p + '%'; return wait(); };
    await pr('Kayalar yontuluyor', 8); makeNoiseTextures(Q.tex); await pr('Kayalar yontuluyor', 22); this.world = new World(s, r, Q); let p = 22; for (const t of this.world.build()) await pr(t, p = Math.min(78, p + 8));
    this.fx = new FX(s, Q); this.view = new View(s, this.world, this.fx, Q); this.world.menu = true; this.world.onBolt = () => this.snd.play('thunder', 3); await pr('Düşmanlar toplanıyor', 82); this.thumbnails(); await pr('Son hazırlıklar', 92);
    this.ui = new UI(this); this.view.sync(this.sim); this.post(); this.size(); this.input(); this.ui.menu(); this.ui.tick(); addEventListener('resize', () => this.size());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.sim.phase === 'fight' && !this.paused) this.pause(); this.last = 0; });
    this.frame(performance.now()); $('load').classList.add('off'); document.body.classList.remove('load'); setTimeout(() => $('load').remove(), 900); r.setAnimationLoop(t => this.frame(t));
  }
  /* dükkân ve düşman resimleri gerçek modellerden çekilir */
  thumbnails() {
    const r = this.r, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50), W = 176; s.environment = this.scene.environment; const k = new THREE.DirectionalLight(0xffe2c0, 3.4); k.position.set(-3, 5, 4); const l = new THREE.DirectionalLight(0xff6a24, 3); l.position.set(4, 1, -3); s.add(k, l, new THREE.HemisphereLight(0xa08aa0, 0xff7a3a, 1.2)); r.setPixelRatio(1); r.setSize(W, W, false); r.setClearColor(0, 0); this.thumbs = {}; const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), sm = r.shadowMap.enabled; r.shadowMap.enabled = false; const heat = U.heat.value; U.heat.value = .25;
    const shot = (n, geos, tilt = .3) => { const g = new THREE.Group(); for (const [q, y] of geos) { const m = new THREE.Mesh(q, this.world.uber); m.position.y = y; g.add(m); } g.rotation.y = .55; s.add(g); const b = new THREE.Box3().setFromObject(g), o = b.getCenter(V3()), h = b.getSize(V3()).length() * .5, d = h / Math.sin(15 * Math.PI / 180) * .68; c.position.set(o.x, o.y + Math.sin(tilt) * d, o.z + Math.cos(tilt) * d); c.lookAt(o); r.render(s, c); x.clearRect(0, 0, W, W); x.drawImage(r.domElement, 0, 0); this.thumbs[n] = cv.toDataURL(); s.remove(g); };
    for (const n in WEAPONS) { const g = weaponGeo(n, 1); shot(n, [[g.base, 0], [g.head, n === 'diken' ? 0 : g.y]], WEAPONS[n].kind === 'trap' ? .75 : .3); } for (const n in ENEMIES) shot(n, [[this.view.types[n].g, 0]], .2); r.shadowMap.enabled = sm; U.heat.value = heat;
  }
  post() {
    if (!this.Q.post) return; const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.Q.msaa }), c = this.comp = new EffectComposer(this.r, rt); c.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .36, .6, 1.15); c.addPass(this.bloom);
    this.fin = new ShaderPass(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uT: U.time, uN: { value: U.noise.value }, uHurt: { value: 0 }, uIce: { value: 0 }, uAs: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse, uN; uniform float uT, uHurt, uIce, uAs; varying vec2 v; void main(){ vec3 b = texture2D(tDiffuse, v).rgb; float h = smoothstep(0.25, 1.6, b.r - b.b); vec2 n = texture2D(uN, v * vec2(uAs, 1.0) * 1.1 - vec2(0.0, uT * 0.09)).rg - 0.5; vec3 c = texture2D(tDiffuse, v + n * (0.0011 + 0.0034 * h + 0.0022 * smoothstep(0.55, 1.0, v.y)) * (1.0 - uIce)).rgb; vec2 q = v - 0.5; float vg = dot(q, q); c *= 1.0 - vg * 0.85; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.1); c = mix(c, vec3(l) * vec3(0.55, 0.95, 1.35), uIce * 0.45); c += vec3(0.5, 0.02, 0.0) * uHurt * smoothstep(0.12, 0.5, vg); c *= 1.0 + (fract(sin(dot(v * 913.0 + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.045; gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); c.addPass(this.fin);
  }
  size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; this.W = w; this.H = h; const d = Math.min(devicePixelRatio || 1, this.Q.dpr) * this.scale; this.r.setPixelRatio(d); this.r.setSize(w, h, false); if (this.comp) { this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.fin.uniforms.uAs.value = w / h; } this.cam.aspect = w / h; const was = this.rig.port; this.rig.fit(w / h); this.cam.updateProjectionMatrix(); if (was !== this.rig.port && !this.inMenu) this.home(); }
  home() { const s = this.sim, o = openPaths(s.level); let x = 0, z = 0; if (o.length < 3) for (const i of o) { x += PATHS[i].pts[90][0] / o.length; z += PATHS[i].pts[90][1] / o.length; } this.rig.focus(x * (this.rig.port ? .62 : .35), z * .4 + 2.5, this.rig.port && o.length > 1 ? 1.4 : 1); }
  lookAt(p) { const t = this.rig.t, r = this.rig; const k = r.port ? .3 : .24; t.x = lerp(t.x, p.x, r.port ? .85 : .55); t.z = lerp(t.z, p.z, r.port ? .85 : .55) + 0; const off = t.d * k * (r.port ? 1 : .6); t.x += Math.sin(t.yaw) * off * .6; t.z += Math.cos(t.yaw) * off * .6; }

  /* --- kural olaylarına görsel ve işitsel karşılık --- */
  on(n, a, b) {
    const { fx, view, snd, ui } = this; if (!fx) return; const v = a && a.slot && view.tv.get(a.slot);
    switch (n) {
      case 'build': view.addTurret(a, true); snd.play('build'); fx.ring(a.x, a.y + .15, a.z, 2.6, [.4, 1.6, 2.6]); fx.puff(a.x, a.y + .3, a.z, 10, [.16, .13, .12], 1.6, .9, .6); fx.burst(a.x, a.y + .5, a.z, 14, [.5, 1.8, 3], 5, .5, .12); break;
      case 'upgrade': view.addTurret(a, true); snd.play('upgrade'); fx.ring(a.x, a.y + .15, a.z, 3, [2.6, 1.5, .4], .7); fx.burst(a.x, a.y + 1, a.z, 30, [3, 1.8, .5], 6, .8, .13, 4, 1); break;
      case 'sell': view.removeTurret(a); snd.play('sell'); fx.puff(a.x, a.y + .4, a.z, 10, [.12, .1, .1], 1.5); break;
      case 'towerUp': snd.play('upgrade'); fx.ring(0, 2.5, 0, 7, [.5, 1.7, 3], .9); fx.burst(0, 8, 0, 50, [.5, 1.8, 3], 9, 1, .16, 3, .6); break;
      case 'start': snd.play('wave'); snd.mood = 1; break; case 'wave': if (a.big) { snd.play('wave', 1); ui.banner('Büyük akın geliyor'); snd.mood = 2; } else if (this.sim.time > 5) snd.mood = 1; break;
      case 'spawn': if (a.b.boss) { ui.banner('Volkan Lordu uyandı', PATHS[a.path].name); snd.play('roar'); fx.shake = .5; snd.mood = 2; this.world.boom.fill(1); } if (a.d < 1) fx.burst(a.x, a.y + 1, a.z, 5, [3, .8, .15], 3, .5, .2); break;
      case 'shot': if (v) v.kick = 1; snd.play(a.type, a.type === 'balista' ? .07 : .1); { const s = Math.sin(a.aim), c = Math.cos(a.aim), h = a.type === 'havan'; fx.burst(a.x + s * 1.6, a.y + (h ? 2.9 : 2.1), a.z + c * 1.6, h ? 9 : 2, [3, 1.2, .3], h ? 5 : 2, .25, h ? .28 : .12); if (h) fx.puff(a.x + s * 1.6, a.y + 3, a.z + c * 1.6, 4, [.1, .09, .09], 1, .9, .4); } break;
      case 'pulse': if (v) v.kick = 1; snd.play('pulse', .12); fx.ring(a.x, Math.max(1.5, a.y - .3), a.z, a.st.range, [.25, .9, 1.6], .6); fx.burst(a.x, a.y + 2.4, a.z, 9, [.6, 1.9, 3], 6, .5, .12, 1, .1); break;
      case 'arc': if (v) v.kick = 1; snd.play('arc', .07); fx.arc(b, [1.5, 1.1, 3.6]); for (const p of b.slice(1)) fx.burst(...p, 5, [1.6, 1.2, 3.8], 5, .3, .12); this.flash(a.x, a.y + 3, a.z, 30, 0x9a7aff); break;
      case 'trap': if (v) v.kick = 1; if (a.type === 'mayin') { snd.play('boom', .08); fx.boom(a.x, a.y, a.z, a.st.range, [3, .6, 1.8]); fx.shake += .12; this.flash(a.x, a.y + 1, a.z, 70, 0xff5aa0); } else { snd.play('trap', .09); fx.burst(a.x, a.y + .4, a.z, 5, [2.4, 1.6, 1], 4, .3, .08); } break;
      case 'boltHit': fx.burst(a.px, a.py, a.pz, 5, [3, 1.4, .4], 4, .3, .1); break;
      case 'boom': if (a.k === 'gulle') { snd.play('boom', .08); fx.boom(a.px, a.py, a.pz, a.splash); fx.shake += .07; this.flash(a.px, a.py + 1, a.pz, 60, 0xff7a2a); } else { fx.ring(a.px, pathY(a.px, a.pz) + .1, a.pz, 2.2, [.4, 1.4, 2.6], .4); fx.burst(a.px, a.py, a.pz, 14, [.5, 1.8, 3.2], 6, .45, .15); } break;
      case 'burn': break; case 'coreShot': snd.play('core', .15); fx.burst(0, 13.2, 0, 6, [.5, 1.8, 3.2], 3, .3, .22, 0); break;
      case 'die': { view.kill(a); const s = a.b.boss ? 4 : 1 + a.b.h * .3, y = a.y + a.b.h; if (!b) { snd.play('die', .06); const q = this.proj(a.x, y + 1, a.z); if (q) ui.pop(q.x, q.y, '+' + a.gain); } fx.burst(a.x, y, a.z, 14 * s, [3, .8, .14], 5 * Math.sqrt(s), .6, .17); fx.puff(a.x, y, a.z, 3 * s, [.08, .055, .055], 1, 1, .5 * Math.sqrt(s)); if (a.b.boss) { fx.boom(a.x, a.y, a.z, 7); fx.shake = .9; snd.play('meteor'); if (!b) ui.banner('Volkan Lordu devrildi', '+' + a.gain + ' altın'); } break; }
      case 'towerHit': this.hurt = Math.min(1, (this.hurt || 0) + .3); snd.play('hurt', .16); fx.shake = Math.min(.35, fx.shake + (a.b.boss ? .3 : .05)); { const r = Math.hypot(a.x, a.z) || 1, k = 3 / r; fx.burst(a.x * k, a.y + 1.4, a.z * k, 9, [2.4, 1.1, .5], 5, .5, .13); fx.puff(a.x * k, a.y + 1, a.z * k, 3, [.12, .1, .1], 1, .9, .5); } break;
      case 'blocked': { const r = Math.hypot(a.x, a.z) || 1; fx.burst(a.x / r * 5.4, a.y + 1.5, a.z / r * 5.4, 6, [.5, 1.9, 3.4], 4, .35, .12, 2); } break;
      case 'heal': fx.ring(a.x, a.y + .12, a.z, 4.6, [.35, 1.9, .3], .8); fx.burst(a.x, a.y + 2, a.z, 7, [.5, 2.6, .4], 3, .7, .13, -3); break;
      case 'roar': snd.play('roar'); fx.ring(a.x, a.y + .15, a.z, 9, [3, .4, .1], .9); fx.shake = .45; break;
      case 'meteor': snd.play('fall'); (this.mets = this.mets || []).push({ x: a.x, z: a.z, t: 0, d: a.dur }); break;
      case 'meteorHit': snd.play('meteor'); fx.boom(a.x, pathY(a.x, a.z), a.z, SKILLS.meteor.r, [3.6, 1.2, .25]); fx.burst(a.x, 2, a.z, 60, [3.6, 1.1, .2], 17, 1, .3, 14, .8); fx.shake = .7; this.flash(a.x, 3, a.z, 260, 0xff7a2a); break;
      case 'winter': snd.play('winter'); fx.ring(0, 2, 0, 42, [.3, 1, 1.8], 1.3); break; case 'shield': snd.play('shield'); fx.ring(0, 2.4, 0, 9, [.4, 1.6, 3], .8); break;
      case 'finish': this.done(a); break;
    }
  }
  flash(x, y, z, p, c) { const l = this.world.blast; if (p < l.intensity) return; l.position.set(x, y, z); l.intensity = p; l.color.set(c); }
  proj(x, y, z) { const v = (this._pv || (this._pv = V3())).set(x, y, z).project(this.cam); return v.z > 1 ? null : { x: (v.x * .5 + .5) * this.W, y: (.5 - v.y * .5) * this.H }; }
  done(r) {
    this.ui.aim = null; this.ui.sel = null; this.ui.panel(); this.ui.sticky = ''; this.ui.hint(''); this.snd.mood = 0; this.mets = []; if (r.won) { this.fx.ring(0, 2.5, 0, 46, [.5, 1.6, 2.8], 1.6); this.fx.shake = .5; this.snd.play('win'); this.ui.banner('Kule ayakta'); } else { this.snd.play('lose'); this.fx.boom(0, 3, 0, 9); this.fx.boom(1, 8, 1, 6); this.fx.shake = 1.1; this.flash(0, 7, 5, 300, 0xff6a2a); this.ui.banner('Kule yıkıldı'); }
    this.persist(); setTimeout(() => { if (this.sim.phase === r.phase || this.sim.phase === 'won' || this.sim.phase === 'lost') this.ui.result(r); }, 1900);
  }
  start() { if (this.sim.phase !== 'build' || this.inMenu) return; this.snd.init(); if (!this.sim.turrets.size) { this.ui.hint('Önce en az bir silah kur: yol kenarındaki mavi rünlere dokun.', 4); this.snd.play('no'); return; } this.persist(); this.ui.sel = null; this.ui.sticky = ''; this.ui.hint(''); this.sim.start(); this.ui.panel(); this.ui.banner('Bölüm ' + this.sim.level, '3 dakika dayan'); if (this.sim.level === 1) { this.ui.sticky = "Meteor'a dokun, sonra düşmanların üstüne bırak."; setTimeout(() => this.sim.phase === 'fight' && this.ui.sticky && this.ui.hint(this.ui.sticky), 9000); } }
  setSpeed(s) { this.speed = s; $('bSpeed').textContent = s + 'x'; $('bSpeed').classList.toggle('on', s > 1); this.snd.play('tap'); }
  pause() { if (this.inMenu || !$('screen').hidden) return; this.paused = true; this.ui.opts(true); }
  useSkill(k) { const s = this.sim; if (s.phase !== 'fight') return; if (s.cd[k] > 0) { this.snd.play('no'); return; } if (SKILLS[k].aim) { this.ui.aim = this.ui.aim === k ? null : k; this.snd.play('tap'); this.ui.hint(this.ui.aim ? 'Meteorun düşeceği yere dokun.' : ''); } else s.skill(k); }
  toBuild() { this.inMenu = false; this.world.menu = false; this.rig.menu = false; this.paused = false; this.ui.screen(''); this.ui.show('hud', true); this.sim.next(); this.home(); this.ui.sel = null; this.ui.panel(); this.ui.prep(); const nw = PATHS.find(p => p.open === this.sim.level); if (nw && this.sim.level > 1) this.ui.banner(nw.name + ' açıldı', 'Artık oradan da gelecekler'); this.ui.sticky = this.sim.level === 1 && !this.sim.turrets.size ? 'Yol kenarındaki mavi rünlerden birine dokun ve bir Balista kur.' : ''; this.ui.hint(this.ui.sticky); }
  menuAct(a, v) {
    this.snd.init(); this.snd.play('tap'); const ui = this.ui;
    if (a === 'play' || a === 'next') { if (a === 'play') Object.assign(this.rig.s, { d: 26, p: .3, yaw: .3, x: 0, z: 0 }); this.toBuild(); }
    if (a === 'help') ui.help(); if (a === 'opts') ui.opts(false); if (a === 'new') ui.confirmNew();
    if (a === 'new2') { const o = this.sim; this.sim = new Sim(null, (...x) => this.on(...x)); o.emit = () => { }; this.view.sync(this.sim); Object.assign(this.rig.s, { d: 26, p: .3 }); this.persist(); this.toBuild(); }
    if (a === 'back') { if (this.inMenu) ui.menu(); else { ui.screen(''); this.paused = false; this.last = 0; } }
    if (a === 'retry') { this.sim.enemies.length = 0; this.toBuild(); } if (a === 'home') { if (this.sim.phase !== 'build') { this.sim.next(); this.view.corpses.length = 0; } this.paused = false; this.inMenu = this.world.menu = this.rig.menu = true; ui.sel = null; ui.panel(); ui.hint(''); this.snd.mood = 0; ui.menu(); }
    if (a === 'full') { const e = document.documentElement; try { (document.fullscreenElement ? document.exitFullscreen() : e.requestFullscreen()).catch(() => { }); } catch { } }
    if (a === 'snd' || a === 'mus') { this.opt[a] = v === 'true'; this.snd.on = this.opt.snd; this.snd.music = this.opt.mus; this.snd.apply(); this.store(); ui.opts(!this.inMenu); }
    if (a === 'gfx') { this.opt.gfx = v; this.opt.auto = null; this.store(); const real = v === 'oto' ? null : v; if (real !== this.ql) { if (this.sim.phase === 'fight') { ui.opts(true); $('screen').querySelector('.set').insertAdjacentHTML('beforeend', '<p>Yeni grafik ayarı oyunu bir sonraki açışında geçerli olur.</p>'); } else location.reload(); } else ui.opts(!this.inMenu); }
  }
  ground(px, py) { const v = V3(px / this.W * 2 - 1, 1 - py / this.H * 2, .5).unproject(this.cam).sub(this.cam.position), t = (1.4 - this.cam.position.y) / v.y; return t > 0 ? { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t } : null; }
  tap(x, y) {
    if (this.inMenu || this.paused) return; const s = this.sim, ui = this.ui; if (ui.aim) { const g = this.ground(x, y); if (g && Math.hypot(g.x, g.z) < 46) { s.skill(ui.aim, g.x, g.z); ui.aim = null; ui.sticky = ''; ui.hint(''); } return; } if (s.phase !== 'fight' && s.phase !== 'build') return;
    let best = null, bd = this.mob ? 40 : 34; for (const q of SLOTS) { if (!s.slotOpen(q.id)) continue; for (const h of s.turrets.has(q.id) && q.kind === 'pad' ? [.4, 2.2] : [.2]) { const p = this.proj(q.x, q.y + h, q.z); if (!p) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = q.id; } } }
    if (!best) for (const h of [4, 7, 10, 13]) { const p = this.proj(0, h, 0); if (p && Math.hypot(p.x - x, p.y - y) < 40) best = 'tower'; } ui.select(best);
  }
  input() {
    const c = $('gl'), P = new Map(); let moved = 0, btn = 0; c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', e => { this.snd.init(); try { c.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { moved = 0; btn = e.button; } else moved = 99; });
    c.addEventListener('pointermove', e => {
      this.mx = e.clientX; this.my = e.clientY; const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (P.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 9) { if (btn === 2) this.rig.turn(-dx * .005, dy * .004); else this.rig.pan(dx, dy, this.H); } }
      else if (P.size === 2) { const o = [...P.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 10 && b > 10) this.rig.zoom(a / b); let r = Math.atan2(e.clientY - o[1], e.clientX - o[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]); if (r > Math.PI) r -= TAU; if (r < -Math.PI) r += TAU; this.rig.turn(r); this.rig.pan(dx / 2, dy / 2, this.H); }
      p[0] = e.clientX; p[1] = e.clientY;
    });
    const up = e => { if (!P.delete(e.pointerId)) return; if (e.type === 'pointerup' && !P.size && moved <= 9 && btn === 0) this.tap(e.clientX, e.clientY); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { e.preventDefault(); this.rig.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0014)); }, { passive: false });
    addEventListener('keydown', e => { if (e.repeat || this.inMenu) return; if (e.code === 'Space') { e.preventDefault(); if (!$('screen').hidden) { if (this.paused) this.menuAct('back'); } else if (this.sim.phase === 'build') this.start(); else this.pause(); } if (!$('screen').hidden) return; const k = { Digit1: 'meteor', Digit2: 'ayaz', Digit3: 'kalkan' }[e.code]; if (k) this.useSkill(k); if (e.code === 'Escape') { if (this.ui.aim) { this.ui.aim = null; this.ui.hint(''); } else if (this.ui.sel) this.ui.select(null); else this.pause(); } });
  }
  /* zemin işaretleri: boş yuvalar, seçili silahın menzili, meteor hedefi */
  marks(T) {
    const s = this.sim, m = this.fx.marks, ui = this.ui; if (this.inMenu) return; const bl = s.phase === 'build' ? 1 : .4; if (s.phase === 'build' || s.phase === 'fight') for (const q of SLOTS) if (!s.turrets.has(q.id) && s.slotOpen(q.id)) { const tr = q.kind === 'trap'; m.push(q.x, q.y + (tr ? .16 : .1), q.z, tr ? 1.25 : 1.6, ...(tr ? [2.6, 1.3, .3] : [.35, 1.7, 2.9]), bl * (ui.sel === q.id ? 1.4 : 1), tr ? 1 : 0, q.x); }
    if (ui.sel && ui.sel !== 'tower') { const q = SLOT[ui.sel], t = s.turrets.get(ui.sel), R = t ? t.st.range : ui.ghost ? wStats(ui.ghost, 1).range : 0; m.push(q.x, q.y + .2, q.z, 2.3, 1.6, 2, 2.4, .8, 5, 0); if (R) m.push(q.x, q.y + .35, q.z, R, .5, 1.7, 2.8, .8, 2, 0); }
    if (ui.aim && !this.mob && this.mx !== undefined) { const g = this.ground(this.mx, this.my); if (g) m.push(g.x, 2.3, g.z, SKILLS.meteor.r, 3, .8, .2, .9, 3, (T * .8) % 1); }
    for (const k of this.mets || []) { const f = clamp(k.t / k.d, 0, 1), h = (1 - f) * 34; m.push(k.x, pathY(k.x, k.z) + .2, k.z, SKILLS.meteor.r, 3.4, .8, .15, 1, 3, f); const x = k.x - (1 - f) * 14, z = k.z - (1 - f) * 10, y = 1.5 + h; this.fx.lines.push(x, y, z, x - 3.4, y + 8, z - 2.4, 3.4, 1.1, .2, 1.1); this.fx.lines.push(x, y, z, x - .6, y + 1.3, z - .4, 4.5, 2.6, .9, 1.2); for (let i = 0; i < 3; i++) this.fx.fire.put(x + rnd1() * .6, y + rnd1() * .6, z + rnd1() * .6, rnd1(), 2, rnd1(), .6, 3, .8, .12, .6, .7, .1, 0); }
  }
  frame(now) {
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now; const dt = Math.min(raw, .1), run = !this.paused && !this.inMenu, T = U.time.value += this.paused ? 0 : dt; this.adapt(raw);
    this.fx.begin(); if (run) { this.acc += dt * this.speed; let n = 0; while (this.acc >= 1 / 60 && n++ < 20) { this.acc -= 1 / 60; this.sim.step(1 / 60); } if (n >= 20) this.acc = 0; }
    const vd = this.paused ? 0 : dt; if (this.mets) this.mets = this.mets.filter(k => (k.t += vd * this.speed) < k.d); this.view.update(vd * (this.sim.phase === 'fight' ? this.speed : 1), this.sim, T); this.marks(T); this.world.update(vd, this.sim); this.rig.update(dt, T, this.fx.shake, this.world); this.fx.update(vd); this.hurt = (this.hurt || 0) * Math.exp(-dt * 4); if (!this.inMenu) this.ui.tick();
    /* gölgeler iki (düşük ayarda üç) karede bir yenilenir */
    this.r.shadowMap.autoUpdate = false; if ((this.fn = (this.fn || 0) + 1) % (this.Q.low ? 3 : 2) === 0) this.r.shadowMap.needsUpdate = true;
    if (this.comp) { const u = this.fin.uniforms; u.uHurt.value = this.hurt + (this.sim.phase === 'fight' && this.sim.hp < this.sim.maxHp * .3 ? .35 + .25 * Math.sin(T * 5) : 0); u.uIce.value += ((this.sim.winter > 0 ? 1 : 0) - u.uIce.value) * Math.min(1, dt * 4); this.comp.render(); } else this.r.render(this.scene, this.cam);
  }
  /* kare hızı düşerse çözünürlük azalır, yine yetmezse bir sonraki açılışta kalite düşer */
  adapt(raw) {
    if (raw > .4 || this.lock) return; this.fps += (1 / Math.max(raw, .004) - this.fps) * .04; if ((this.at = (this.at || 0) + raw) < 2.5) return; this.at = 0;
    /* çözünürlük düşürmek işe yaramadıysa (ör. ekran 30 Hz'e sabitse) geri al ve bir daha dokunma */
    if (this.tried) { const gain = this.fps / this.tried; this.tried = 0; if (gain < 1.06) { this.scale = 1; this.lock = true; this.size(); return; } }
    if (this.fps < 42 && this.scale > .6) { this.tried = this.fps; this.scale = Math.max(.6, this.scale - .14); this.size(); }
    else if (this.fps < 26 && this.scale <= .6 && this.opt.gfx === 'oto' && this.ql !== 'low') { this.opt.auto = this.ql === 'high' ? 'med' : 'low'; this.store(); if (this.bloom) this.bloom.enabled = false; this.lock = true; }
  }
}
async function boot() { const g = window.KK = new Game(); await g.init(); }
