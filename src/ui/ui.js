/* Arayüz: üst çubuk, dükkân, düşman bilgi kartı, sonuç ve menü ekranları */
import { WEAPONS, DMG, MAX_LVL, wStats, upCost } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';
import { PATHS, SLOT } from '../config/paths.js';
import { TOWER_UPS, SKILLS, towerUpCost, towerMaxHp, towerDmg, meteorDmg, skillCd } from '../config/tower.js';
import { ROUND_TIME, FINAL_LEVEL, hpMul } from '../config/levels.js';
import { goodAgainst, targetsOf } from '../core/advice.js';

export const $ = id => document.getElementById(id);
const svg = n => `<svg><use href="#i-${n}"/></svg>`, fmt = n => Math.round(n).toLocaleString('tr-TR'), dec = v => v >= 10 ? fmt(v) : v.toFixed(v < 1 ? 2 : 1).replace('.', ','), pct = v => '%' + Math.round(v * 100);
const cost = c => `<span class="cost">${svg('coin')}${fmt(c)}</span>`, chip = t => `<i class="chip" style="--c:${DMG[t].color}">${DMG[t].name}</i>`;

export class UI {
  constructor(game) {
    this.g = game; this.sel = this.aim = this.moving = this.foe = null; this.c = {}; this.pops = []; this.pi = 0; for (let i = 0; i < 16; i++) { const e = document.createElement('i'); $('pops').append(e); this.pops.push(e); }
    $('skills').innerHTML = Object.entries(SKILLS).map(([k, s]) => `<button class="sk ${k === 'meteor' ? '' : 'c'}" data-s="${k}" aria-label="${s.name}: ${s.desc}" title="${s.desc}">${svg(k)}${s.name}<i></i><em></em></button>`).join('');
    const on = (id, f, attr = 'button') => $(id).onclick = e => { const b = e.target.closest(attr); if (b) f(b); };
    on('skills', b => game.useSkill(b.dataset.s)); on('bStart', () => game.start()); on('bPause', () => game.pause()); on('bSpeed', () => game.cycleSpeed()); on('hpBox', () => this.select(this.sel === 'tower' ? null : 'tower'));
    on('panel', b => this.act(b.dataset)); on('prepE', b => { game.snd.play('tap'); this.showFoe(this.foe === b.dataset.e ? null : b.dataset.e); }); on('bClear', () => this.clearAll()); on('foe', () => this.showFoe(null)); on('screen', b => game.act(b.dataset.a, b.dataset.v));
    $('panel').onpointerover = e => { const b = e.target.closest('[data-b]'); this.ghost = b ? b.dataset.b : null; }; $('panel').onpointerleave = () => this.ghost = null;
  }
  set(id, v) { if (this.c[id] !== v) { this.c[id] = v; $(id).textContent = v; } }
  show(id, on) { const e = $(id); if (e.hidden === on) e.hidden = !on; }
  select(s) { if (this.sel === s) return; this.sel = s; this.ghost = null; this.panel(); if (s) { this.g.snd.play('tap'); this.g.lookAt(s === 'tower' ? { x: 0, z: 0 } : SLOT[s]); } }
  act(d) {
    const g = this.g, s = g.sim; let ok = true; if (d.x !== undefined) return this.select(null);
    if (d.b) { if (!s.unlocked(d.b)) { g.snd.play('no'); return; } ok = !!s.build(this.sel, d.b); } else if (d.u !== undefined) ok = s.upgrade(this.sel); else if (d.t) ok = s.upgradeTower(d.t); else if (d.sell !== undefined) { s.sell(this.sel); this.sel = null; } else if (d.m) { s.turrets.get(this.sel).mode = d.m; g.snd.play('tap'); }
    else if (d.move !== undefined) { this.moving = this.sel; this.sel = null; this.panel(); this.hint('Silahın yeni yerine dokun.'); g.snd.play('tap'); return; }
    if (!ok) { g.snd.play('no'); this.hint('Paran yetmiyor. Başka bir silahı sökersen parasını geri alırsın.', 3); return; } this.ghost = null; this.panel(); this.prep(); g.persist();
  }
  clearAll() {
    const g = this.g, b = $('bClear'); if (!this.sure) { this.sure = setTimeout(() => { this.sure = 0; b.textContent = 'Hepsini sök'; }, 2600); b.textContent = 'Emin misin?'; g.snd.play('tap'); return; }
    clearTimeout(this.sure); this.sure = 0; b.textContent = 'Hepsini sök'; g.sim.sellAll(); g.persist(); this.prep(); this.hint('Bütün paran geri geldi. Yeni düzenini kur.', 3);
  }
  /** Bu bölümde gelen düşman türleri */
  coming() { return Object.keys(this.g.sim.plan.counts); }
  panel() {
    const p = $('panel'), s = this.g.sim, k = this.sel, T = this.g.thumbs; document.body.classList.toggle('panel', !!k); if (k) this.showFoe(null); this.show('prep', s.phase === 'build' && !k && !this.g.inMenu && !this.moving); this.show('skills', s.phase === 'fight' && !k); p.hidden = !k; if (!k) return;
    const head = t => `<header><h2>${t}</h2>${cost(s.gold)}<button data-x aria-label="Kapat">${svg('x')}</button></header>`, poor = c => s.gold < c ? 'poor' : '', keep = p.querySelector('.cards')?.scrollLeft || 0;
    if (k === 'tower') { p.innerHTML = head('Kuleni güçlendir') + `<div class="ups">${Object.entries(TOWER_UPS).map(([n, u]) => { const l = s.up[n], c = towerUpCost(n, l), v = n === 'sur' ? `${fmt(towerMaxHp(l))} → ${fmt(towerMaxHp(l + 1))} can` : n === 'kristal' ? `${fmt(towerDmg(l))} → ${fmt(towerDmg(l + 1))} hasar` : `Meteor ${fmt(meteorDmg(l, s.level))} → ${fmt(meteorDmg(l + 1, s.level))}`; return `<button class="card ${c ? poor(c) : 'off'}" data-t="${n}"><span class="n">${u.name} ${l + 1}${c ? cost(c) : '<span>En üst</span>'}</span><p>${u.desc}</p>${c ? `<p><b>${v}</b></p>` : ''}</button>`; }).join('')}</div>`; return; }
    const t = s.turrets.get(k), slot = SLOT[k], foes = this.coming();
    if (!t) {
      const face = (l, c) => l.slice(0, 5).map(e => `<img class="${c}" src="${T[e]}" alt="${ENEMIES[e].name}" title="${ENEMIES[e].name}">`).join(''), list = Object.entries(WEAPONS).filter(([, w]) => w.kind === slot.kind).map(([n, w]) => ({ n, w, open: s.unlocked(n), good: targetsOf(n, foes, 1) })).sort((a, b) => b.open - a.open || (a.open ? (b.good.length > 0) - (a.good.length > 0) : a.w.unlock - b.w.unlock));
      p.innerHTML = head(slot.kind === 'trap' ? 'Yola tuzak kur' : 'Silah kur') + `<div class="cards">${list.map(({ n, w, open, good }) => { const c = s.priceOf(n); return `<button class="card ${open ? poor(c) : 'lock'}" data-b="${n}"><img src="${T[n]}" alt=""><span class="n">${w.name}${open ? cost(c) : ''}</span>${open ? `<span class="ch">${chip(w.type)}</span><p>${w.desc}</p>${good.length ? `<span class="vs">İyi gelir ${face(good, '')}</span>` : '<span class="vs no">Bu bölümde özel hedefi yok</span>'}` : `<p>${w.unlock}. bölümde açılır. ${w.good}.</p>`}</button>`; }).join('')}</div>`;
    } else {
      const w = WEAPONS[t.type], a = t.st, c = upCost(t.type, t.lvl), b = c ? wStats(t.type, t.lvl + 1) : null, row = (n, q, f = dec) => a[q] ? `<span>${n} <b>${f(a[q])}</b>${b && f(b[q]) !== f(a[q]) ? ` <em>→ ${f(b[q])}</em>` : ''}</span>` : '', build = s.phase === 'build';
      p.innerHTML = head(w.name) + `<div class="tw"><img src="${T[t.type]}" alt=""><div><div class="pips" title="Seviye ${t.lvl}/${MAX_LVL}">${Array.from({ length: MAX_LVL }, (_, i) => `<i class="${i < t.lvl ? 'on' : ''}"></i>`).join('')}${chip(w.type)}</div><div class="st">${row(w.beam ? 'Hasar/sn' : 'Hasar', 'dmg')}${w.beam || !w.dmg ? '' : row('Atış/sn', 'rate')}${row('Menzil', 'range')}${row('Patlama', 'splash')}${row('Yavaşlatma', 'slow', pct)}${row('Sıçrama', 'chain')}${row('Asit/sn', 'dot')}${row('Zırh eritme', 'melt', pct)}${row('Güçlendirme', 'buff', pct)}</div><p class="use">${w.good}</p>${t.lvl >= 4 ? `<p class="perk">${t.lvl < 5 ? 'Seviye 5: ' : ''}${w.perk}</p>` : ''}${w.kind === 'pad' && t.type !== 'buz' && t.type !== 'fener' ? `<div class="seg">Hedef ${[['ilk', 'Öndeki'], ['guclu', 'Güçlü'], ['yakin', 'Yakın']].map(([m, n]) => `<button data-m="${m}" class="${t.mode === m ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}</div>
      <div class="acts">${c ? `<button class="go ${poor(c)}" data-u>Geliştir ${cost(c)}</button>` : '<button class="go off">En üst seviye</button>'}<div>${build ? '<button class="btn" data-move>Taşı</button>' : ''}<button class="btn" data-sell>Sök ${cost(s.sellValue(t))}</button></div></div></div>`;
    }
    const cs = p.querySelector('.cards'); if (cs) cs.scrollLeft = keep;
  }
  prep() {
    const s = this.g.sim, pl = s.plan, nw = s.level > 1 && PATHS.find(p => p.open === s.level); if (s.phase !== 'build') return; const list = this.coming().sort((a, b) => !!ENEMIES[b].boss - !!ENEMIES[a].boss || pl.counts[b] - pl.counts[a]), total = Object.values(pl.counts).reduce((a, b) => a + b, 0);
    $('prepT').innerHTML = (nw ? `<b>${nw.name} açıldı.</b> ` : '') + `${fmt(total)} düşman geliyor. Zayıf yanını görmek için dokun.`; this.show('bClear', s.turrets.size > 0);
    $('prepE').innerHTML = list.map(k => `<button class="foe ${pl.fresh.includes(k) ? 'new' : ''} ${ENEMIES[k].boss ? 'boss' : ''}" data-e="${k}" aria-label="${ENEMIES[k].name}, ${pl.counts[k]} tane"><img src="${this.g.thumbs[k]}" alt=""><b>${pl.counts[k]}</b></button>`).join('');
  }
  /** Düşman kartı: ne yapar, neye dayanıklı, hangi silah iyi gelir */
  showFoe(k) {
    this.foe = k; this.show('foe', !!k); if (!k) return; const s = this.g.sim, e = ENEMIES[k], T = this.g.thumbs, r = Object.entries(e.res), list = f => r.filter(([, m]) => f(m)).map(([t]) => chip(t)).join(''), weak = list(m => m >= 1.3), strong = list(m => m > 0 && m <= .6), none = list(m => m === 0), good = goodAgainst(k, w => s.unlocked(w));
    const tags = [e.fly && 'Uçar', e.armor >= 8 ? 'Kalın zırh' : e.armor && 'Hafif zırh', e.stealth && 'Görünmez', e.shield && 'Kalkanlı', e.spd >= 3.3 && 'Hızlı', e.regen && 'Yenilenir', e.noslow && 'Yavaşlamaz'].filter(Boolean);
    $('foe').innerHTML = `<header><img src="${T[k]}" alt=""><div><h2>${e.name}</h2><p>${fmt(e.hp * hpMul(s.level))} can${tags.length ? ', ' + tags.join(', ').toLocaleLowerCase('tr') : ''}</p></div><button aria-label="Kapat">${svg('x')}</button></header><p>${e.note}</p>${weak ? `<p>Zayıf: ${weak}</p>` : ''}${strong ? `<p>Dayanıklı: ${strong}</p>` : ''}${none ? `<p>Hiç işlemez: ${none}</p>` : ''}${good.length ? `<div class="use2">${good.slice(0, 6).map(w => `<span><img src="${T[w]}" alt="">${WEAPONS[w].name}</span>`).join('')}</div>` : ''}`;
  }
  phase(names) { this.set('bossP', 'Şu an işlemez: ' + names.join(', ')); }
  banner(a, b = '', small) { const e = $('banner'); e.classList.toggle('sm', !!small); e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  hint(t, sec = 0) { this.show('hint', !!t); if (t) $('hint').textContent = t; clearTimeout(this.ht); if (sec) this.ht = setTimeout(() => this.hint(this.sticky || ''), sec * 1000); }
  pop(x, y, t) { const e = this.pops[this.pi = (this.pi + 1) % this.pops.length]; e.textContent = t; e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: `translate(${x}px,${y}px) scale(1.2)`, opacity: 1 }, { transform: `translate(${x}px,${y - 42}px)`, opacity: 0 }], { duration: 800, easing: 'ease-out' }); }
  tick() {
    const s = this.g.sim, fight = s.phase === 'fight', r = Math.max(0, Math.ceil(ROUND_TIME - (s.phase === 'build' ? 0 : s.time))); this.set('time', (r / 60 | 0) + ':' + String(r % 60).padStart(2, '0')); $('time').classList.toggle('end', r <= 10 && fight); this.set('lvT', 'Bölüm ' + (s.phase === 'won' ? s.level - 1 : s.level)); this.set('goldT', fmt(s.gold)); this.set('earnT', fight ? '+' + fmt(s.earned) : '');
    this.set('hpT', fmt(Math.max(0, s.hp)) + ' / ' + fmt(s.maxHp)); const h = (Math.max(0, s.hp) / s.maxHp).toFixed(3); if (this.c.h !== h) { this.c.h = h; $('hpI').style.transform = `scaleX(${h})`; }
    if (fight) for (const b of $('skills').children) { const k = b.dataset.s, l = s.cd[k], t = Math.ceil(l); b.children[1].style.transform = `scaleY(${l / skillCd(k, s.up.tapinak)})`; if (b._t !== t) { b._t = t; b.children[2].textContent = t || ''; } b.classList.toggle('aim', this.aim === k); }
    const bo = fight && s.enemies.find(e => e.b.boss); this.show('boss', !!bo); if (bo) { this.set('bossN', bo.b.name); $('bossI').style.width = 100 * bo.hp / bo.max + '%'; if (!bo.b.phase) this.set('bossP', bo.shield > 0 ? 'Kalkan: ' + bo.shield + ' vuruş' : ''); }
  }
  screen(html, cls = '', at = '') { const e = $('screen'); this.at = at; e.hidden = !html; e.className = cls; e.innerHTML = html || ''; }
  menu() {
    const g = this.g, l = g.sim.level, has = g.hasSave; this.show('hud', false);
    this.screen(`<div class="menu"><h1>Kor<br>Kalesi</h1><p>Yanardağların ortasında tek bir kule kaldı. Gelen düşmana göre silah kur, her bölümde 3 dakika dayan.</p><button class="go" data-a="play">${has ? 'Devam et' : 'Savunmaya başla'}</button>${has ? `<p>Bölüm ${l}, kasada ${fmt(g.sim.gold)} altın</p>` : ''}<div class="row"><button class="btn" data-a="help">Nasıl oynanır</button><button class="btn" data-a="opts">Ayarlar</button>${has ? '<button class="btn" data-a="new">Baştan başla</button>' : ''}</div></div>`, '', 'menu');
  }
  help() { this.screen(`<div class="box"><h2>Nasıl oynanır</h2><ul><li>Yol kenarındaki <b>mavi rünlere</b> silah, yolun içindeki karelere tuzak kur.</li><li>Her düşmanın bir zayıf yanı var. Bölümden önce <b>düşman resmine dokun</b>, hangi silahın iyi geldiğini gör.</li><li>Hazırlıkta sökülen silahın <b>parasının tamamı</b> geri gelir. Her bölüm düzenini baştan kurabilirsin.</li><li>Aynı silahtan çok kurarsan fiyatı artar, karışık kurmak daha ucuzdur.</li><li>Her 5 bölümde <b>yeni bir yol</b> açılır. Süre dolduğunda kule ayaktaysa kazanırsın.</li><li>Tek parmakla kaydır, iki parmakla yakınlaş ve döndür. Farede tekerlek ve sağ tuş aynı işi görür.</li></ul><button class="go" data-a="back">Anladım</button></div>`, 'dim'); }
  opts(paused) {
    const g = this.g, seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => `<button data-a="${a}" data-v="${v}" class="${String(cur) === v ? 'on' : ''}">${n}</button>`).join('')}</div>`, oo = [['true', 'Açık'], ['false', 'Kapalı']];
    this.screen(`<div class="box"><h2>${paused ? 'Duraklatıldı' : 'Ayarlar'}</h2><div class="set"><div>Ses ${seg('snd', oo, g.opt.snd)}</div><div>Müzik ${seg('mus', oo, g.opt.mus)}</div><div>Grafik ${seg('gfx', [['oto', 'Oto'], ['low', 'Düşük'], ['med', 'Orta'], ['high', 'Yüksek']], g.opt.gfx)}</div></div><button class="go" data-a="back">${paused ? 'Devam et' : 'Tamam'}</button>${paused ? `<button class="btn" data-a="full">Tam ekran</button>${g.sim.phase === 'fight' ? '<button class="btn" data-a="retry">Bölümü baştan al</button>' : ''}<button class="btn" data-a="home">Ana menü</button>` : ''}</div>`, 'dim');
  }
  confirmNew() { this.screen(`<div class="box"><h2>Baştan başla</h2><p>Bölüm ${this.g.sim.level}, altınların ve bütün silahların silinecek.</p><button class="go" data-a="new2">Sil ve başla</button><button class="btn" data-a="back">Vazgeç</button></div>`, 'dim'); }
  result(r) {
    const s = this.g.sim, tot = r.earned + r.bonus + r.perfect, fin = r.won && r.level === FINAL_LEVEL, got = r.won ? Object.values(WEAPONS).filter(w => w.unlock === s.level).map(w => w.name) : [];
    this.screen(`<div class="box"><h2>${fin ? 'Volkan sustu' : r.won ? `Bölüm ${r.level} tamam` : 'Kule yıkıldı'}</h2>${r.won ? `<div class="stars">${[1, 2, 3].map(i => `<span class="${i <= r.stars ? 'on' : ''}" style="animation-delay:${i * .18}s">${svg('star')}</span>`).join('')}</div>` : `<p>${fmt(r.time)} saniye dayandın. Kazandığın altın sende kaldı. Düzenini düşmana göre değiştirip yeniden dene.</p>`}${fin ? `<p>${FINAL_LEVEL} bölümün hepsini savundun. Buradan sonrası sonsuz mod: ne kadar dayanabilirsin?</p>` : ''}${got.length ? `<p class="perk">Yeni silah açıldı: ${got.join(', ')}</p>` : ''}
      <dl><dt>Öldürülen düşman</dt><dd>${fmt(r.kills)}</dd><dt>Düşmanlardan</dt><dd>+${fmt(r.earned)}</dd>${r.bonus ? `<dt>Bölüm ödülü</dt><dd>+${fmt(r.bonus)}</dd>` : ''}${r.perfect ? `<dt>Kule hiç hasar almadı</dt><dd>+${fmt(r.perfect)}</dd>` : ''}<dt class="sum">Kasadaki altın</dt><dd class="sum" id="sumT">${fmt(s.gold)}</dd></dl><button class="go" data-a="next">${r.won ? (fin ? 'Sonsuz moda geç' : `Bölüm ${r.level + 1}`) : 'Yeniden dene'}</button></div>`, 'dim');
    const end = s.gold, t0 = performance.now(), run = () => { const e = $('sumT'); if (!e) return; const f = Math.min(1, (performance.now() - t0) / 1100); e.textContent = fmt(end - tot * (1 - f) ** 3); if (f < 1) requestAnimationFrame(run); }; run();
  }
}
