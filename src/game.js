/* Oyun kabuğu: sahneyi kurar, döngüyü çevirir, ekranlar arasında geçirir */
import * as THREE from 'three';
import { clamp, lerp } from './core/math.js';
import { Sim } from './core/sim.js';
import { PATHS, SLOTS, SLOT, openPaths, pathY } from './config/paths.js';
import { wStats } from './config/weapons.js';
import { SKILLS } from './config/tower.js';
import { FOG, POST } from './config/theme.js';
import { V3, U, makeNoiseTextures, rnd1 } from './render/kit.js';
import { World } from './render/world.js';
import { FX } from './render/fx.js';
import { View } from './render/view.js';
import { Rig } from './render/camera.js';
import { createPost } from './render/post.js';
import { renderThumbnails } from './render/thumbnails.js';
import { feedback } from './render/feedback.js';
import { Sound } from './audio/sound.js';
import { UI, $ } from './ui/ui.js';
import { readSave, writeSave } from './platform/storage.js';
import { bindInput } from './platform/input.js';
import { bindNative } from './platform/native.js';
import { LANGS, detect, setLang, t, pathName } from './i18n/index.js';

export const SPEEDS = [1, 2, 3, 5];
const QUALITY = { low: { low: true, coarse: 1.4, dpr: 1, shadow: 1024, grid: 208, post: false, msaa: 0, tex: 256 }, med: { coarse: 1.2, dpr: 1.5, shadow: 1536, grid: 256, post: true, msaa: 0, tex: 512 }, high: { coarse: 1, dpr: 2, shadow: 2048, grid: 320, post: true, msaa: 4, tex: 512 } };

export class Game {
  constructor() {
    const d = readSave(); this.opt = { snd: true, mus: true, gfx: 'oto', auto: null, ...d.opt }; this.rec = { level: 0, score: 0, runs: [], ...d.rec }; this.known = d.known || {}; this.hasSave = !!d.sim; this.speed = 1; this.acc = 0; this.inMenu = true; this.paused = false; this.scale = 1; this.fps = 60; this.mets = []; this.hurt = 0;
    const mob = this.mob = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
    this.ql = this.opt.gfx !== 'oto' ? this.opt.gfx : this.opt.auto || (mob ? (mem <= 3 || cores <= 4 ? 'low' : 'med') : cores <= 4 ? 'med' : 'high'); this.Q = QUALITY[this.ql] || QUALITY.med;
    this.newSim(d.sim); this.snd = new Sound(); this.snd.on = this.opt.snd; this.snd.music = this.opt.mus;
  }
  newSim(save) { if (this.sim) this.sim.emit = () => { }; this.sim = new Sim(save, (...a) => feedback(this, ...a)); if (this.view) { this.view.sync(this.sim); this.view.corpses.length = 0; } }
  persist() { this.hasSave = true; this.store(); }
  /** Biten oyunu listeye yazar; en uzağa giden oyun rekordur (eşitlikte puanı yüksek olan). */
  endRun() {
    const s = this.sim, r = this.rec; this.hasSave = false; if (s.level < 2 && !s.score) return; const runs = [...r.runs, { l: s.level, s: Math.round(s.score) }].sort((a, b) => b.l - a.l || b.s - a.s).slice(0, 10);
    this.rec = { level: runs[0].l, score: runs[0].s, runs };
  }
  store() { writeSave({ rec: this.rec, known: this.known, sim: this.hasSave ? (this.sim.phase === 'fight' ? this.before : this.sim.save()) : null, opt: this.opt }); }
  async init() {
    if (!LANGS[this.opt.lang]) this.opt.lang = detect(); await setLang(this.opt.lang); $('loadH').textContent = document.title = t('title');
    const Q = this.Q, r = this.r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !Q.post, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = POST.exposure; r.shadowMap.enabled = true; r.shadowMap.type = Q.low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    U.fogC.value = new THREE.Color(...FOG); const s = this.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(0, U.fogD.value); s.fog.color.copy(U.fogC.value); this.cam = new THREE.PerspectiveCamera(46, 1, .5, 900); this.rig = new Rig(this.cam);
    const step = (k, p) => { $('loadT').textContent = t('l' + k); $('loadB').style.width = p + '%'; return new Promise(f => setTimeout(f, 0)); };
    await step(1, 4); makeNoiseTextures(Q.tex); this.world = new World(s, r, Q); let p = 8; for (const k of this.world.build()) await step(k, p = Math.min(38, p + 6));
    this.fx = new FX(s, Q); this.view = new View(s, this.world, this.fx); this.world.menu = true; this.world.onBolt = () => this.snd.play('thunder', 3); await step(4, 42); for (const i of this.view.build()) await step(4, 42 + i * .8); await step(5, 68); this.thumbs = {}; p = 68; for (const _ of renderThumbnails(r, s, this.world, this.view, this.thumbs)) await step(5, p = Math.min(94, p + 2)); await step(6, 96);
    this.ui = new UI(this); this.view.sync(this.sim); if (Q.post) Object.assign(this, createPost(r, s, this.cam, Q)); this.size(); bindInput($('gl'), this); this.ui.menu(); this.ui.tick(); addEventListener('resize', () => this.size());
    const sleep = off => { this.snd.suspend(off); if (off && this.sim.phase === 'fight' && !this.paused) this.pause(); this.last = 0; };
    document.addEventListener('visibilitychange', () => sleep(document.hidden)); bindNative({ onBack: () => this.back(), onSleep: sleep });
    this.frame(performance.now()); $('load').classList.add('off'); document.body.classList.remove('load'); setTimeout(() => $('load').remove(), 900); r.setAnimationLoop(t => this.frame(t));
  }
  size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; this.W = w; this.H = h; const d = Math.min(devicePixelRatio || 1, this.Q.dpr) * this.scale; this.r.setPixelRatio(d); this.r.setSize(w, h, false); if (this.comp) { this.comp.setPixelRatio(d); this.comp.setSize(w, h); } this.cam.aspect = w / h; const was = this.rig.port; this.rig.fit(w / h); this.cam.updateProjectionMatrix(); if (was !== this.rig.port && !this.inMenu) this.home(); }
  home() { const s = this.sim, o = openPaths(s.level); let x = 0, z = 0; if (o.length < 2) for (const i of o) { x += PATHS[i].pts[90][0]; z += PATHS[i].pts[90][1]; } this.rig.focus(x * (this.rig.port ? .62 : .35), z * .4 + 2.5, this.rig.port && o.length > 1 ? 1.4 : o.length > 2 ? 1.12 : 1); }
  lookAt(p) { const t = this.rig.t, r = this.rig; const k = r.port ? .3 : .24; t.x = lerp(t.x, p.x, r.port ? .85 : .55); t.z = lerp(t.z, p.z, r.port ? .85 : .55) + 0; const off = t.d * k * (r.port ? 1 : .6); t.x += Math.sin(t.yaw) * off * .6; t.z += Math.cos(t.yaw) * off * .6; }

  flash(x, y, z, p, c) { const l = this.world.blast; if (p < l.intensity) return; l.position.set(x, y, z); l.intensity = p; l.color.set(c); }
  proj(x, y, z) { const v = (this._pv || (this._pv = V3())).set(x, y, z).project(this.cam); return v.z > 1 ? null : { x: (v.x * .5 + .5) * this.W, y: (.5 - v.y * .5) * this.H }; }

  /* --- akış --- */
  done(r) {
    const { ui, fx, snd } = this; ui.aim = ui.sel = null; ui.panel(); ui.sticky = ''; ui.hint(''); snd.mood = 0; this.mets = [];
    if (r.won) { fx.ring(0, 2.5, 0, 46, [.4, 1.2, 2], 1.6); fx.shake = .4; snd.play('win'); ui.banner(t('stands')); } else { snd.play('lose'); fx.boom(0, 3, 0, 9); fx.boom(1, 8, 1, 6); fx.shake = 1.1; this.flash(0, 7, 5, 200, 0xffa06a); ui.banner(t('lostTitle')); }
    const s = this.sim, old = this.rec; if (r.won) this.persist(); else { this.endRun(); this.store(); }
    setTimeout(() => { if (this.sim !== s || this.inMenu) return; if (s.phase === 'won') ui.won(r); else if (s.phase === 'lost') ui.over(r, old); }, 1900);
  }
  start() {
    const { sim, ui } = this; if (sim.phase !== 'build' || this.inMenu) return; this.snd.init(); if (!sim.turrets.size) { ui.hint(t('needGun'), 4); this.snd.play('no'); return; }
    this.persist(); this.before = sim.save(); ui.sel = ui.moving = null; ui.sticky = ''; ui.hint(''); sim.start(); ui.panel(); for (const k in sim.plan.counts) this.known[k] = 1;
    const rec = this.rec.level; if (rec && sim.level > rec) { ui.banner(t('recNow'), t(sim.level === rec + 1 ? 'recNewSub' : 'hold'), 'rec'); if (sim.level === rec + 1) this.snd.play('win'); } else ui.banner(t('level', sim.level), rec && sim.level === rec ? t('recEdge', rec) : t('hold'));
    if (sim.level === 1) { ui.sticky = t('hintSkill'); setTimeout(() => sim.phase === 'fight' && ui.sticky && ui.hint(ui.sticky), 9000); }
  }
  cycleSpeed() { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; $('bSpeed').textContent = this.speed + 'x'; $('bSpeed').classList.toggle('on', this.speed > 1); this.snd.play('tap'); }
  screenOpen() { return !$('screen').hidden; }
  pause() { if (this.inMenu || this.screenOpen()) return; this.paused = true; this.ui.opts(true); }
  toggle() { if (this.screenOpen()) { if (this.paused) this.act('back'); } else if (this.sim.phase === 'build') this.start(); else this.pause(); }
  /** Geri tuşu: açık olanı kapatır; ana menüdeyse false döner (uygulamadan çıkılır). */
  back() { const ui = this.ui; if (this.inMenu) { if (ui.at === 'menu') return false; this.act('back'); } else if (ui.aim || ui.moving) { ui.aim = ui.moving = null; ui.hint(''); ui.panel(); } else if (ui.sel || ui.foe) { ui.showFoe(null); ui.select(null); } else if (this.screenOpen()) { if (this.paused) this.act('back'); } else this.pause(); return true; }
  useSkill(k) { const s = this.sim, ui = this.ui; if (s.phase !== 'fight') return; if (s.cd[k] > 0) { this.snd.play('no'); return; } if (SKILLS[k].aim) { ui.aim = ui.aim === k ? null : k; this.snd.play('tap'); ui.hint(ui.aim ? t('hintAim') : ''); } else s.skill(k); }
  setMenu(on) { this.inMenu = this.world.menu = this.rig.menu = on; this.paused = false; }
  /** Bekleyen kart seçimi varsa önce o, sonra hazırlık. */
  go() { this.setMenu(false); if (this.sim.offer) { this.sim.phase = 'build'; this.ui.offer(); } else this.toBuild(); }
  toBuild() {
    const { sim, ui } = this; this.setMenu(false); ui.screen(''); ui.show('hud', true); sim.next(); this.home(); ui.sel = null; ui.panel(); ui.prep(); ui.strip(); const nw = sim.level > 1 ? PATHS.findIndex(p => p.open === sim.level) : -1; if (nw > 0) ui.banner(t('pathOpen', pathName(nw)), t('pathFrom'));
    ui.sticky = sim.level === 1 && !sim.turrets.size ? t('hintBuild') : ''; ui.hint(ui.sticky);
  }
  act(a, v) {
    const ui = this.ui; this.snd.init(); this.snd.play('tap');
    switch (a) {
      case 'play': Object.assign(this.rig.s, { d: 26, p: .3, yaw: .3, x: 0, z: 0 }); this.go(); break; case 'next': this.go(); break;
      case 'help': ui.help(); break; case 'opts': ui.opts(false); break; case 'new': ui.confirm(t('newTitle'), t('newText', this.sim.level), t('newYes'), 'new2'); break; case 'cards': if (!this.inMenu) { this.paused = true; ui.deck(); } break;
      case 'quit': ui.confirm(t('quit'), t('quitText'), t('quitYes'), 'quit2'); break;
      case 'quit2': { const s = this.sim, old = this.rec, r = { level: s.level, score: s.score }; s.phase = 'lost'; s.killer = null; this.paused = false; this.snd.mood = 0; this.endRun(); this.store(); ui.over(r, old); break; }
      case 'pick': { const i = +v; if (!this.sim.offer || this.picking) break; this.picking = true; ui.picked(i, () => { this.picking = false; this.sim.pick(i); this.persist(); this.toBuild(); }); this.snd.play('upgrade'); break; }
      case 'roll': if (!this.picking && this.sim.reroll(+v)) { this.persist(); ui.offer(+v); this.snd.play('blink'); } break;
      case 'lang': this.opt.lang = v; this.store(); setLang(v).then(() => { ui.texts(); if (ui.at === 'menu') ui.menu(); else ui.opts(!this.inMenu); }); break;
      case 'new2': if (this.hasSave) this.endRun(); this.newSim(null); Object.assign(this.rig.s, { d: 26, p: .3 }); this.persist(); this.toBuild(); break;
      case 'back': if (this.inMenu) ui.menu(); else { ui.screen(''); this.paused = false; this.last = 0; } break;
      case 'home': if (this.sim.phase === 'lost') this.newSim(null); if (this.sim.phase !== 'build') { this.sim.next(); this.view.corpses.length = 0; } this.setMenu(true); ui.sel = null; ui.panel(); ui.hint(''); this.snd.mood = 0; ui.menu(); break;
      case 'full': try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }); } catch { } break;
      case 'snd': case 'mus': this.opt[a] = v === 'true'; this.snd.on = this.opt.snd; this.snd.music = this.opt.mus; this.snd.apply(); this.store(); ui.opts(!this.inMenu); break;
      case 'gfx': { this.opt.gfx = v; this.opt.auto = null; this.store(); const change = v !== 'oto' && v !== this.ql; if (change && this.sim.phase !== 'fight') location.reload(); else { ui.opts(!this.inMenu); if (change) $('gfxNote').hidden = false; } break; }
    }
  }
  ground(px, py) { const v = V3(px / this.W * 2 - 1, 1 - py / this.H * 2, .5).unproject(this.cam).sub(this.cam.position), t = (1.4 - this.cam.position.y) / v.y; return t > 0 ? { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t } : null; }
  tap(x, y) {
    if (this.inMenu || this.paused) return; const s = this.sim, ui = this.ui;
    if (ui.aim) { const g = this.ground(x, y); if (g && Math.hypot(g.x, g.z) < 46) { s.skill(ui.aim, g.x, g.z); ui.aim = null; ui.sticky = ''; ui.hint(''); } return; } if (s.phase !== 'fight' && s.phase !== 'build') return;
    let best = null, bd = this.mob ? 40 : 34; for (const q of SLOTS) { if (!s.slotOpen(q.id)) continue; for (const h of s.turrets.has(q.id) && q.kind === 'pad' ? [.4, 2.2] : [.2]) { const p = this.proj(q.x, q.y + h, q.z); if (!p) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = q.id; } } }
    if (!best) for (const h of [4, 7, 10, 13]) { const p = this.proj(0, h, 0); if (p && Math.hypot(p.x - x, p.y - y) < 40) best = 'tower'; }
    if (ui.moving) { const from = ui.moving; ui.moving = null; ui.hint(''); if (best && best !== 'tower' && s.move(from, best)) { this.persist(); ui.prep(); } else this.snd.play('no'); ui.panel(); return; }
    ui.showFoe(null); ui.select(best);
  }
  /* zemin işaretleri: boş yuvalar, seçili silahın menzili, meteor hedefi */
  marks(T) {
    const s = this.sim, m = this.fx.marks, ui = this.ui; if (this.inMenu) return; const bl = s.phase === 'build' ? 1 : .35, mk = ui.moving && SLOT[ui.moving].kind;
    if (s.phase === 'build' || s.phase === 'fight') for (const q of SLOTS) if (!s.turrets.has(q.id) && s.slotOpen(q.id) && (!mk || mk === q.kind)) { const tr = q.kind === 'trap'; m.push(q.x, q.y + (tr ? .16 : .1), q.z, tr ? 1.25 : 1.6, ...(tr ? [1.5, 1.1, .5] : [.3, 1.15, 1.9]), bl * (ui.sel === q.id || mk ? 1.5 : 1), tr ? 1 : 0, q.x); }
    if (ui.sel && ui.sel !== 'tower') { const q = SLOT[ui.sel], t = s.turrets.get(ui.sel), R = t ? t.st.range : ui.ghost ? wStats(ui.ghost, 1).range : 0; m.push(q.x, q.y + .2, q.z, 2.3, 1.3, 1.6, 1.9, .8, 5, 0); if (R) m.push(q.x, q.y + .35, q.z, R, .4, 1.3, 2, .8, 2, 0); }
    if (ui.aim && !this.mob && this.mx !== undefined) { const g = this.ground(this.mx, this.my); if (g) m.push(g.x, 2.3, g.z, SKILLS.meteor.r, 2, .8, .4, .9, 3, (T * .8) % 1); }
    for (const k of this.mets) { const f = clamp(k.t / k.d, 0, 1), h = (1 - f) * 34, x = k.x - (1 - f) * 14, z = k.z - (1 - f) * 10, y = 1.5 + h; m.push(k.x, pathY(k.x, k.z) + .2, k.z, SKILLS.meteor.r, 2.2, .8, .3, 1, 3, f); this.fx.lines.push(x, y, z, x - 3.4, y + 8, z - 2.4, 2, .8, .25, 1.1); this.fx.lines.push(x, y, z, x - .6, y + 1.3, z - .4, 2.8, 1.8, .8, 1.2); for (let i = 0; i < 3; i++) this.fx.fire.put(x + rnd1() * .6, y + rnd1() * .6, z + rnd1() * .6, rnd1(), 2, rnd1(), .6, 2, .8, .25, .4, .7, .1, 0); }
  }
  frame(now) {
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now; const dt = Math.min(raw, .1), run = !this.paused && !this.inMenu, T = U.time.value += this.paused ? 0 : dt, sim = this.sim; this.adapt(raw); this.fx.begin();
    if (run && sim.phase === 'fight') { this.acc += dt * this.speed; let n = 0; while (this.acc >= 1 / 60 && n++ < 40) { this.acc -= 1 / 60; sim.step(1 / 60); } if (n >= 40) this.acc = 0; } else this.acc = 0;
    const vd = this.paused ? 0 : dt; this.mets = this.mets.filter(k => (k.t += vd * this.speed) < k.d); this.view.update(vd * (sim.phase === 'fight' ? this.speed : 1), sim, T); this.marks(T); this.world.update(vd, sim); this.rig.update(dt, T, this.fx.shake, this.world); this.fx.update(vd); this.hurt *= Math.exp(-dt * 4); if (!this.inMenu) this.ui.tick();
    /* gölgeler iki (düşük ayarda üç) karede bir yenilenir */
    this.r.shadowMap.autoUpdate = false; if ((this.fn = (this.fn || 0) + 1) % (this.Q.low ? 3 : 2) === 0) this.r.shadowMap.needsUpdate = true;
    if (this.comp) { const u = this.fin.uniforms; u.uHurt.value = this.hurt + (sim.phase === 'fight' && sim.hp < sim.maxHp * .3 ? .35 + .25 * Math.sin(T * 5) : 0); u.uIce.value += ((sim.winter > 0 ? 1 : 0) - u.uIce.value) * Math.min(1, dt * 4); this.comp.render(); } else this.r.render(this.scene, this.cam);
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
