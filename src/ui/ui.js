/* Savaş arayüzü: üst çubuk, silah dükkânı, yol ayrımı, düşman bilgi kartı. Menü ve sonuç ekranları screens.js içindedir. */
import { WEAPONS, DMG, MAX_LVL, PATH_LVL, BRANCH } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';
import { PATHS, SLOT } from '../config/paths.js';
import { TOWER_UPS, SKILLS, towerUpCost, towerMaxHp, towerDmg, meteorDmg, skillCd } from '../config/tower.js';
import { ROUND_TIME, hpMul } from '../config/levels.js';
import { cardMax } from '../config/cards.js';
import { goodAgainst, targetsOf } from '../core/advice.js';
import { t, fmt, dec, pct, dmgName, enemy, weapon, pathName, towerUp, skill } from '../i18n/index.js';
import { Screens } from './screens.js';

export const $ = id => document.getElementById(id);
export const svg = n => `<svg><use href="#i-${n}"/></svg>`;
export const pips = (n, max) => `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const cost = c => `<span class="cost">${svg('coin')}${fmt(c)}</span>`, chip = k => `<i class="chip" style="--c:${DMG[k]}">${dmgName(k)}</i>`;

export class UI extends Screens {
  constructor(game) {
    super(game); this.sel = this.aim = this.moving = this.foe = null; this.c = {}; this.pops = []; this.pi = 0; for (let i = 0; i < 16; i++) { const e = document.createElement('i'); $('pops').append(e); this.pops.push(e); }
    const on = (id, f, attr = 'button') => $(id).onclick = e => { const b = e.target.closest(attr); if (b) f(b); };
    on('skills', b => game.useSkill(b.dataset.s)); on('bStart', () => game.start()); on('bPause', () => game.pause()); on('bSpeed', () => game.cycleSpeed()); on('hpBox', () => this.select(this.sel === 'tower' ? null : 'tower')); on('myCards', () => game.act('cards'));
    on('panel', b => this.act(b.dataset)); on('prepE', b => { game.snd.play('tap'); this.showFoe(this.foe === b.dataset.e ? null : b.dataset.e); }); on('bClear', () => this.clearAll()); on('foe', () => this.showFoe(null)); on('screen', b => game.act(b.dataset.a, b.dataset.v));
const P = $('panel'), over = e => { const b = e.pointerType === 'mouse' && e.target.closest('[data-b]'); if (b) this.preview(b.dataset.b); };
    P.onpointerdown = e => this.touch = e.pointerType !== 'mouse'; P.onpointerover = over; P.onpointerleave = e => { if (e.pointerType === 'mouse') this.preview(null); }; this.texts();
  }
  /** Dil değişince sabit yazılar yenilenir. */
  texts() {
    this.c = {}; $('skills').innerHTML = Object.keys(SKILLS).map((k, i) => { const s = skill(k); return `<button class="sk ${k}" data-s="${k}" aria-label="${s.name}: ${s.desc}" title="${s.desc}"><span>${svg(k)}<i></i><em></em></span><b>${s.name}</b></button>`; }).join('');
    $('bStart').textContent = t('start'); $('bClear').textContent = t('clear'); $('scoreL').textContent = t('score'); $('hpBox').title = t('towerTitle'); $('bPause').setAttribute('aria-label', t('paused')); $('bSpeed').setAttribute('aria-label', t('speed')); $('gl').setAttribute('aria-label', t('field')); document.title = t('title'); this.strip();
  }
  set(id, v) { if (this.c[id] !== v) { this.c[id] = v; $(id).textContent = v; } }
  show(id, on) { const e = $(id); if (e.hidden === on) e.hidden = !on; }
  select(s) { if (this.sel === s) return; this.sel = s; this.ghost = null; this.panel(); if (s) { this.g.snd.play('tap'); this.clearView(s); } }
  /** Kamera yalnız seçilen yer panelin altında kalıyorsa kayar. */
  clearView(s) { const q = s === 'tower' ? { x: 0, y: 4, z: 0 } : SLOT[s], p = this.g.proj(q.x, q.y + 1, q.z), r = $('panel').getBoundingClientRect(), m = 50; if (!p || p.x < m || p.x > innerWidth - m || p.y < m + 30 || p.y > innerHeight - m || (p.x > r.left - m && p.x < r.right + m && p.y > r.top - m && p.y < r.bottom + m)) this.g.lookAt(q); }
  act(d) {
    const g = this.g, s = g.sim; let ok = true; if (d.x !== undefined) return this.select(null);
    /* dokunmatikte ilk dokunuş tanıtır, ikincisi kurar */
    if (d.b && this.touch && this.ghost !== d.b) { this.preview(d.b); g.snd.play('tap'); return; }
    if (d.b) { if (!s.unlocked(d.b)) { g.snd.play('no'); return; } ok = !!s.build(this.sel, d.b); } else if (d.u !== undefined) ok = s.upgrade(this.sel, d.u || undefined); else if (d.t) ok = s.upgradeTower(d.t); else if (d.sell !== undefined) { s.sell(this.sel); this.sel = null; } else if (d.m) { s.turrets.get(this.sel).mode = d.m; g.snd.play('tap'); }
    else if (d.move !== undefined) { this.moving = this.sel; this.sel = null; this.panel(); this.hint(t('moveHint')); g.snd.play('tap'); return; }
    if (!ok) { g.snd.play('no'); this.hint(t('poor'), 3); return; } this.ghost = null; this.panel(); this.prep(); g.persist();
  }
  clearAll() {
    const g = this.g, b = $('bClear'); if (!this.sure) { this.sure = setTimeout(() => { this.sure = 0; b.textContent = t('clear'); }, 2600); b.textContent = t('sure'); g.snd.play('tap'); return; }
    clearTimeout(this.sure); this.sure = 0; b.textContent = t('clear'); g.sim.sellAll(); g.persist(); this.prep(); this.hint(t('cleared'), 3);
  }
  /** Bu bölümde gelen düşman türleri */
  coming() { return Object.keys(this.g.sim.plan.counts); }
  /** Dükkânda üstüne gelinen silahı tek satırda anlatır, menzilini haritada gösterir. */
  preview(n) {
    this.ghost = n; const e = $('shopI'); if (!e) return; for (const b of $('panel').querySelectorAll('.tile')) b.classList.toggle('on', b.dataset.b === n);
    if (!n) { e.innerHTML = `<b>${t(SLOT[this.sel].kind === 'trap' ? 'trapTitle' : 'padTitle')}</b>`; return; }
    const w = WEAPONS[n], x = weapon(n), s = this.g.sim, open = s.unlocked(n), good = targetsOf(n, this.coming(), 1);
    e.innerHTML = `<b>${x.name}</b>${chip(w.type)}<span>${open ? x.desc : t('opens', w.unlock) + '. ' + x.good}</span>${good.length && open ? `<span class="vs">${t('goodVs')} ${good.slice(0, 5).map(k => `<img src="${this.g.thumbs[k]}" alt="${enemy(k).name}" title="${enemy(k).name}">`).join('')}</span>` : ''}${this.touch && open ? `<button class="go" data-b="${n}">${t('build')}</button>` : ''}`;
  }
  panel() {
    const p = $('panel'), s = this.g.sim, k = this.sel, T = this.g.thumbs; document.body.classList.toggle('panel', !!k); if (k) this.showFoe(null); this.show('prep', s.phase === 'build' && !k && !this.g.inMenu && !this.moving && !this.g.screenOpen()); this.show('skills', s.phase === 'fight' && !k); p.hidden = !k; if (!k) return;
    const x0 = `<button class="cl" data-x aria-label="${t('close')}">${svg('x')}</button>`, poor = c => s.gold < c ? 'poor' : '', keep = p.querySelector('.tiles')?.scrollLeft || 0, q = s.turrets.get(k); p.className = k === 'tower' || q ? 'side' : 'shop';
    if (k === 'tower') {
      p.innerHTML = `<header><h2>${t('towerTitle')}</h2>${x0}</header>${Object.keys(TOWER_UPS).map(n => { const u = towerUp(n), l = s.up[n], c = towerUpCost(n, l), v = n === 'sur' ? t('hpUp', fmt(towerMaxHp(l) * s.mods.hp), fmt(towerMaxHp(l + 1) * s.mods.hp)) : n === 'kristal' ? t('dmgUp', fmt(towerDmg(l) * s.mods.core), fmt(towerDmg(l + 1) * s.mods.core)) : t('metUp', fmt(meteorDmg(l, s.level)), fmt(meteorDmg(l + 1, s.level))); return `<button class="opt ${c ? poor(c) : 'off'}" data-t="${n}"><span class="n">${u.name} <em>${l + (c ? 1 : 0)}</em>${c ? cost(c) : ''}</span><span>${u.desc}</span><span class="v">${c ? v : t('maxed')}</span></button>`; }).join('')}`; return;
    }
    const slot = SLOT[k], foes = this.coming();
    if (!q) {
      const list = Object.entries(WEAPONS).filter(([, w]) => w.kind === slot.kind).map(([n, w]) => ({ n, w, open: s.unlocked(n), good: targetsOf(n, foes, 1).length > 0 })).sort((a, b) => b.open - a.open || (a.open ? b.good - a.good : a.w.unlock - b.w.unlock)).filter((e, i, l) => e.open || i < l.filter(o => o.open).length + 2);
      p.innerHTML = `<div class="inf"><div id="shopI"></div>${x0}</div><div class="tiles">${list.map(({ n, w, open, good }) => { const c = s.priceOf(n); return `<button class="tile ${open ? poor(c) : 'lock'} ${open && good ? 'good' : ''}" data-b="${n}"><img src="${T[n]}" alt=""><span>${weapon(n).name}</span>${open ? cost(c) : `<i>${t('level', w.unlock)}</i>`}</button>`; }).join('')}</div>`;
      this.preview(this.ghost); p.querySelector('.tiles').scrollLeft = keep;
    } else {
      const w = WEAPONS[q.type], x = weapon(q.type), a = q.st, c = s.upPrice(q), fork = c && q.lvl + 1 === PATH_LVL, b = c && !fork ? s.statsOf(q.type, q.lvl + 1, q.path) : null, build = s.phase === 'build', way = q.path && q.lvl >= PATH_LVL ? x[q.path] : null;
      const row = (n, v, f = dec) => a[v] ? `<span>${t(n)} <b>${f(a[v])}</b>${b && f(b[v]) !== f(a[v]) ? `<em>${f(b[v])}</em>` : ''}</span>` : '';
      const st = row(w.beam ? 'sDps' : 'sDmg', 'dmg') + (w.beam || !w.dmg ? '' : row('sRate', 'rate')) + row('sRange', 'range') + row('sSplash', 'splash') + row('sSlow', 'slow', pct) + row('sChain', 'chain') + row('sDot', 'dot') + row('sMelt', 'melt', pct) + row('sBuff', 'buff', pct) + row('sMark', 'mark', pct);
      const air = w.kind === 'trap' || a.air === false ? t('ground') : a.air === 'only' ? t('air') : t('both');
      p.innerHTML = `<header><img src="${T[q.type]}" alt=""><div><h2>${way ? way.name : x.name}</h2>${pips(q.lvl, MAX_LVL)}</div>${x0}</header><p class="ch">${chip(w.type)}<span>${air}</span></p><p class="use">${way ? way.desc : x.desc}</p><div class="st">${st}</div>
      ${fork ? `<div class="fork"><h3>${t('forkTitle')}</h3>${['a', 'b'].map(o => `<button class="opt ${poor(c)}" data-u="${o}"><span class="n">${x[o].name}${cost(c)}</span><span>${x[o].desc}</span></button>`).join('')}</div>` : c ? `<button class="go ${poor(c)}" data-u>${t('upgrade')} ${cost(c)}</button>` : `<p class="v">${t('maxed')}</p>`}
      ${!fork && !way ? `<p class="soon">${t('forkSoon', PATH_LVL)}</p>` : ''}${w.kind === 'pad' && q.type !== 'buz' && q.type !== 'fener' ? `<div class="seg" role="group" aria-label="${t('target')}">${[['ilk', 'tFirst'], ['guclu', 'tStrong'], ['yakin', 'tNear']].map(([m, n]) => `<button data-m="${m}" class="${q.mode === m ? 'on' : ''}">${t(n)}</button>`).join('')}</div>` : ''}
      <div class="row">${build ? `<button class="btn" data-move>${t('move')}</button>` : ''}<button class="btn" data-sell>${t('sell')} ${cost(s.sellValue(q))}</button></div>`;
    }
  }
  prep() {
    const s = this.g.sim, pl = s.plan, nw = s.level > 1 && PATHS.findIndex(p => p.open === s.level), rec = this.g.rec.level; if (s.phase !== 'build') return; const list = this.coming().sort((a, b) => !!ENEMIES[b].boss - !!ENEMIES[a].boss || pl.counts[b] - pl.counts[a]), total = Object.values(pl.counts).reduce((a, b) => a + b, 0);
    $('prepT').innerHTML = (nw > 0 ? `<b>${t('pathOpen', pathName(nw))}</b> ` : '') + t('coming', fmt(total)) + (rec && s.level >= rec && s.level > 1 ? ` <b class="hot">${s.level > rec ? t('recNow') : t('recEdge', rec)}</b>` : ''); this.show('bClear', s.turrets.size > 0);
    $('prepE').innerHTML = list.map(k => `<button class="foe ${this.g.known[k] ? '' : 'new'} ${ENEMIES[k].boss ? 'boss' : ''}" data-e="${k}" aria-label="${enemy(k).name}, ${pl.counts[k]}" title="${enemy(k).name}"><img src="${this.g.thumbs[k]}" alt=""><b>${pl.counts[k]}</b></button>`).join('');
  }
  /** Bu oyunda toplanan kartlar, can çubuğunun altında */
  strip() { const c = Object.entries(this.g.sim.cards), e = $('myCards'); e.hidden = !c.length; e.setAttribute('aria-label', t('myCards')); e.innerHTML = c.slice(-9).map(([k, l]) => `<span><img src="${this.g.thumbs['k_' + k]}" alt=""><i>${l < cardMax(k) ? l : '★'}</i></span>`).join('') + (c.length > 9 ? `<b>+${c.length - 9}</b>` : ''); }
  /** Düşman kartı: ne yapar, neye dayanıklı, hangi silah iyi gelir */
  showFoe(k) {
    this.foe = k; this.show('foe', !!k); if (!k) return; const s = this.g.sim, e = ENEMIES[k], x = enemy(k), T = this.g.thumbs, r = Object.entries(e.res), list = f => r.filter(([, m]) => f(m)).map(([n]) => chip(n)).join(''), weak = list(m => m >= 1.3), strong = list(m => m > 0 && m <= .6), none = list(m => m === 0), good = goodAgainst(k, w => s.unlocked(w));
    const tags = [e.fly && 'gFly', e.armor >= 8 ? 'gArmor' : e.armor && 'gLight', e.stealth && 'gHide', e.shield && 'gShield', e.spd >= 3.3 && 'gFast', e.regen && 'gRegen', e.noslow && 'gNoslow'].filter(Boolean).map(n => t(n));
    const line = (n, v) => v ? `<div class="ln"><span>${t(n)}</span><p>${v}</p></div>` : '';
    $('foe').innerHTML = `<header><img src="${T[k]}" alt=""><div><h2>${x.name}</h2><p>${t('hp', fmt(e.hp * hpMul(s.level)))}${tags.length ? '<br>' + tags.join(', ') : ''}</p></div><button aria-label="${t('close')}">${svg('x')}</button></header><p class="note">${x.note}</p>${line('weak', weak)}${line('strong', strong)}${line('immune', none)}${line('use', good.slice(0, 5).map(w => `<span class="w"><img src="${T[w]}" alt="">${weapon(w).name}</span>`).join(''))}`;
  }
  phase(kinds) { this.set('bossP', t('immuneNow', kinds.map(dmgName).join(', '))); }
  banner(a, b = '', cls = '') { const e = $('banner'); e.className = cls; e.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; void e.offsetWidth; e.classList.add('on'); }
  hint(x, sec = 0) { this.show('hint', !!x); if (x) $('hint').textContent = x; clearTimeout(this.ht); if (sec) this.ht = setTimeout(() => this.hint(this.sticky || ''), sec * 1000); }
  pop(x, y, v) { const e = this.pops[this.pi = (this.pi + 1) % this.pops.length]; e.textContent = v; e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: `translate(${x}px,${y}px) scale(1.25)`, opacity: 1 }, { transform: `translate(${x}px,${y - 42}px)`, opacity: 0 }], { duration: 800, easing: 'ease-out' }); }
  tick() {
    const g = this.g, s = g.sim, fight = s.phase === 'fight', r = Math.max(0, Math.ceil(ROUND_TIME - (s.phase === 'build' ? 0 : s.time))), lv = s.phase === 'won' ? s.level - 1 : s.level; this.set('time', (r / 60 | 0) + ':' + String(r % 60).padStart(2, '0')); $('time').classList.toggle('end', r <= 10 && fight); this.set('lvT', t('level', lv)); this.set('goldT', fmt(s.gold)); this.set('earnT', fight && s.earned ? '+' + fmt(s.earned) : '');
    /* rekor: geçilene kadar hedef, geçilince canlı rekor */
    const rec = g.rec, beat = rec.level && lv > rec.level; this.set('recT', rec.level ? beat ? t('recNow') : t('recShort', rec.level) : t('recFirst')); $('recBox').classList.toggle('beat', !!beat); this.set('scoreT', fmt(s.score)); $('score').classList.toggle('beat', rec.score > 0 && s.score > rec.score);
    this.set('hpT', fmt(Math.max(0, s.hp)) + ' / ' + fmt(s.maxHp)); const h = (Math.max(0, s.hp) / s.maxHp).toFixed(3); if (this.c.h !== h) { this.c.h = h; $('hpI').style.transform = `scaleX(${h})`; $('hpBox').classList.toggle('low', h < .3); }
    if (fight) for (const b of $('skills').children) { const k = b.dataset.s, l = s.cd[k], q = Math.ceil(l), f = b.firstChild; f.children[1].style.transform = `scaleY(${(l / (skillCd(k, s.up.tapinak) * s.mods.cd)).toFixed(3)})`; if (b._t !== q) { b._t = q; f.children[2].textContent = q || ''; b.classList.toggle('wait', q > 0); } b.classList.toggle('aim', this.aim === k); }
    const bo = fight && s.enemies.find(e => e.b.boss); this.show('boss', !!bo); if (bo) { this.set('bossN', enemy(bo.type).name); $('bossI').style.width = 100 * bo.hp / bo.max + '%'; if (!bo.b.phase) this.set('bossP', bo.shield > 0 ? t('shieldLeft', Math.ceil(bo.shield)) : ''); }
  }
}
