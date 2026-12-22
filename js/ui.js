'use strict';
/* ---------- Arayüz: üst çubuk, dükkân, sonuç ve menü ekranları ---------- */
const $ = id => document.getElementById(id), svg = n => `<svg><use href="#i-${n}"/></svg>`, fmt = n => Math.round(n).toLocaleString('tr-TR'), cost = c => `<span class="cost">${svg('coin')}${fmt(c)}</span>`;
class UI {
  constructor(game) {
    this.g = game; this.sel = null; this.aim = null; this.c = {}; this.pops = []; for (let i = 0; i < 16; i++) { const e = document.createElement('i'); $('pops').append(e); this.pops.push(e); } this.pi = 0;
    $('skills').innerHTML = Object.entries(SKILLS).map(([k, s]) => `<button class="sk ${k === 'meteor' ? '' : 'c'}" data-s="${k}" aria-label="${s.name}: ${s.desc}" title="${s.desc}">${svg(k)}${s.name}<i></i><em></em></button>`).join('');
    $('skills').onclick = e => { const b = e.target.closest('[data-s]'); if (b) game.useSkill(b.dataset.s); };
    $('bStart').onclick = () => game.start(); $('bPause').onclick = () => game.pause(); $('bSpeed').onclick = () => game.setSpeed(game.speed === 1 ? 2 : game.speed === 2 ? 3 : 1); $('hpBox').onclick = () => this.select(this.sel === 'tower' ? null : 'tower');
    $('panel').onclick = e => { const b = e.target.closest('button'); if (b) this.act(b.dataset); }; $('panel').onpointerover = e => { const b = e.target.closest('[data-b]'); this.ghost = b ? b.dataset.b : null; }; $('panel').onpointerleave = () => this.ghost = null;
    $('screen').onclick = e => { const b = e.target.closest('button'); if (b) game.menuAct(b.dataset.a, b.dataset.v); };
  }
  set(id, v) { if (this.c[id] !== v) { this.c[id] = v; $(id).textContent = v; } }
  show(id, on) { const e = $(id); if (e.hidden === on) e.hidden = !on; }
  select(s) { if (this.sel === s && s) return; this.sel = s; this.ghost = null; this.panel(); if (s) { this.g.snd.play('tap'); const p = s === 'tower' ? { x: 0, z: 0 } : SLOT[s]; this.g.lookAt(p); } }
  act(d) {
    const g = this.g, s = g.sim; if (d.x !== undefined) return this.select(null); let ok = true;
    if (d.b) ok = !!s.build(this.sel, d.b); else if (d.u !== undefined) ok = s.upgrade(this.sel); else if (d.t) ok = s.upgradeTower(d.t); else if (d.sell !== undefined) { s.sell(this.sel); this.sel = null; } else if (d.m) { s.turrets.get(this.sel).mode = d.m; g.snd.play('tap'); }
    if (!ok) { g.snd.play('no'); this.hint('Paran yetmiyor. Bölümü bitirince kazandığın para kasaya eklenir.', 3); return; } this.ghost = null; this.panel(); this.prep(); g.persist();
  }
  panel() {
    const p = $('panel'), s = this.g.sim, k = this.sel, T = this.g.thumbs; document.body.classList.toggle('panel', !!k); this.show('prep', s.phase === 'build' && !k && !this.g.inMenu); this.show('skills', s.phase === 'fight' && !k); p.hidden = !k; if (!k) return;
    const x = `<button data-x aria-label="Kapat">${svg('x')}</button>`, head = t => `<header><h2>${t}</h2>${cost(s.gold)}${x}</header>`, poor = c => s.gold < c ? 'poor' : '', sc = p.querySelector('.cards')?.scrollLeft || 0;
    if (k === 'tower') { p.innerHTML = head('Kuleni güçlendir') + `<div class="ups">${Object.entries(TOWER_UPS).map(([n, u]) => { const l = s.up[n], c = towerUpCost(n, l), v = n === 'sur' ? `${fmt(towerMaxHp(l))} → ${fmt(towerMaxHp(l + 1))} can` : n === 'kristal' ? `${fmt(towerDmg(l))} → ${fmt(towerDmg(l + 1))} hasar` : `Meteor ${fmt(meteorDmg(l, s.level))} → ${fmt(meteorDmg(l + 1, s.level))}`; return `<button class="card ${c ? poor(c) : 'off'}" data-t="${n}"><span class="n">${u.name} ${l + 1}${c ? cost(c) : '<span>En üst</span>'}</span><p>${u.desc}</p>${c ? `<p><b style="color:#ffe3b5">${v}</b></p>` : ''}</button>`; }).join('')}</div>`; return; }
    const t = s.turrets.get(k), slot = SLOT[k];
    if (!t) { p.innerHTML = head(slot.kind === 'trap' ? 'Yola tuzak kur' : 'Silah kur') + `<div class="cards">${Object.entries(WEAPONS).filter(([, w]) => w.kind === slot.kind).map(([n, w]) => `<button class="card ${poor(w.cost)}" data-b="${n}"><img src="${T[n]}" alt=""><span class="n">${w.name}${cost(w.cost)}</span><p>${w.desc}</p></button>`).join('')}</div>`; return; }
    const w = WEAPONS[t.type], a = t.st, c = upCost(t.type, t.lvl), b = c ? wStats(t.type, t.lvl + 1) : null, f = v => v >= 10 ? fmt(v) : v.toFixed(1).replace('.', ','), row = (n, q, d) => `<span>${n} <b>${f(a[q])}</b>${b && f(b[q]) !== f(a[q]) ? ` <em>→ ${f(b[q])}</em>` : ''}${d || ''}</span>`;
    const pc = v => '%' + Math.round(v * 100);
    p.innerHTML = head(w.name) + `<div class="tw"><img src="${T[t.type]}" alt=""><div><div class="pips" title="Seviye ${t.lvl}/${MAX_LVL}">${Array.from({ length: MAX_LVL }, (_, i) => `<i class="${i < t.lvl ? 'on' : ''}"></i>`).join('')}</div><div class="st">${row(w.beam ? 'Hasar/sn' : 'Hasar', 'dmg')}${w.beam ? '' : `<span>Atış/sn <b>${a.rate.toFixed(2).replace('.', ',')}</b>${b ? ` <em>→ ${b.rate.toFixed(2).replace('.', ',')}</em>` : ''}</span>`}${row('Menzil', 'range')}${a.splash ? row('Patlama', 'splash') : ''}${a.slow ? `<span>Yavaşlatma <b>${pc(a.slow)}</b>${b ? ` <em>→ ${pc(b.slow)}</em>` : ''}</span>` : ''}${a.chain ? row('Sıçrama', 'chain') : ''}</div>${t.lvl >= 4 ? `<p class="perk">${t.lvl < 5 ? 'Seviye 5: ' : ''}${w.perk}</p>` : ''}${w.kind === 'pad' && t.type !== 'buz' ? `<div class="seg">Hedef ${[['ilk', 'Öndeki'], ['guclu', 'Güçlü'], ['yakin', 'Yakın']].map(([m, n]) => `<button data-m="${m}" class="${t.mode === m ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}</div>
      <div class="acts">${c ? `<button class="go ${poor(c)}" data-u>Geliştir ${cost(c)}</button>` : '<button class="go off">En üst seviye</button>'}<button class="btn" data-sell>Sat ${cost(s.sellValue(t))}</button></div></div>`;
    const cs = p.querySelector('.cards'); if (cs) cs.scrollLeft = sc;
  }
  prep() {
    const s = this.g.sim, pl = s.plan, nw = PATHS.find(p => p.open === s.level && s.level > 1); if (s.phase !== 'build') return; $('prepT').innerHTML = nw ? `<b style="color:var(--ice)">${nw.name} açıldı.</b> Bu bölümde gelenler:` : 'Bu bölümde gelenler:';
    const o = ['lord', ...Object.keys(ENEMIES).filter(k => k !== 'lord')]; $('prepE').innerHTML = o.filter(k => pl.counts[k]).map(k => `<span class="foe ${pl.fresh === k ? 'new' : ''}" title="${ENEMIES[k].name}: ${ENEMIES[k].note}"><img src="${this.g.thumbs[k]}" alt="${ENEMIES[k].name}"><b>${pl.counts[k]}</b></span>`).join('');
  }
  banner(a, b = '') { const e = $('banner'); e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  hint(t, sec = 0) { this.show('hint', !!t); if (t) $('hint').textContent = t; clearTimeout(this.ht); if (sec) this.ht = setTimeout(() => this.hint(this.sticky || ''), sec * 1000); }
  pop(x, y, t) { const e = this.pops[this.pi = (this.pi + 1) % this.pops.length]; e.textContent = t; e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: `translate(${x}px,${y}px) scale(1.3)`, opacity: 1 }, { transform: `translate(${x}px,${y - 46}px)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }); }
  tick() {
    const s = this.g.sim, r = Math.max(0, Math.ceil(ROUND_TIME - (s.phase === 'build' ? 0 : s.time))); this.set('time', (r / 60 | 0) + ':' + String(r % 60).padStart(2, '0')); $('time').classList.toggle('end', r <= 10 && s.phase === 'fight'); this.set('lvT', 'Bölüm ' + (s.phase === 'won' ? s.level - 1 : s.level)); this.set('goldT', fmt(s.gold)); this.set('earnT', s.phase === 'fight' ? '+' + fmt(s.earned) : '');
    this.set('hpT', fmt(Math.max(0, s.hp)) + ' / ' + fmt(s.maxHp)); const h = (Math.max(0, s.hp) / s.maxHp).toFixed(3); if (this.c.h !== h) { this.c.h = h; $('hpI').style.transform = `scaleX(${h})`; }
    if (s.phase === 'fight') { for (const b of $('skills').children) { const k = b.dataset.s, l = s.cd[k], t = Math.ceil(l); b.children[1].style.transform = `scaleY(${l / skillCd(k, s.up.tapinak)})`; if (b._t !== t) { b._t = t; b.children[2].textContent = t || ''; } b.classList.toggle('aim', this.aim === k); } }
    const bo = s.phase === 'fight' && s.enemies.find(e => e.b.boss); this.show('boss', !!bo); if (bo) $('bossI').style.width = 100 * bo.hp / bo.max + '%';
  }
  screen(html, cls = '') { const e = $('screen'); e.hidden = !html; e.className = cls; e.innerHTML = html || ''; }
  menu() {
    const g = this.g, l = g.sim.level, has = g.hasSave; this.show('hud', false);
    this.screen(`<div class="menu"><h1>Kor<br>Kalesi</h1><p>Yanardağların ortasında tek bir kule kaldı. Yollara silah kur, her bölümde 3 dakika dayan.</p><button class="go" data-a="play">${has ? 'Devam et' : 'Savunmaya başla'}</button>${has ? `<p>Bölüm ${l}, kasada ${fmt(g.sim.gold)} altın</p>` : ''}<div class="row"><button class="btn" data-a="help">Nasıl oynanır</button><button class="btn" data-a="opts">Ayarlar</button>${has ? '<button class="btn" data-a="new">Baştan başla</button>' : ''}</div></div>`);
  }
  help() { this.screen(`<div class="box"><h2>Nasıl oynanır</h2><ul><li>Yol kenarındaki <b>mavi rünlere</b> dokun, silah kur. Yolun içindeki karelere tuzak konur.</li><li>Her bölüm <b>3 dakika</b> sürer. Süre dolduğunda kule ayaktaysa kazanırsın.</li><li>Öldürdüğün her düşman türüne göre <b>altın</b> verir. Bölüm sonunda kasana eklenir ve hiç silinmez.</li><li>Kurduğun silaha dokunup geliştir. <b>Kuleye</b> dokunup onu da güçlendir.</li><li>Savaşta <b>Meteor, Ayaz ve Kalkan</b> bedavadır, dolunca tekrar kullan.</li><li>Tek parmakla kaydır, iki parmakla yakınlaş ve döndür. Farede tekerlek ve sağ tuş aynı işi görür.</li></ul><button class="go" data-a="back">Anladım</button></div>`, 'dim'); }
  opts(paused) {
    const g = this.g, seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => `<button data-a="${a}" data-v="${v}" class="${String(cur) === v ? 'on' : ''}">${n}</button>`).join('')}</div>`, oo = [['true', 'Açık'], ['false', 'Kapalı']];
    this.screen(`<div class="box"><h2>${paused ? 'Duraklatıldı' : 'Ayarlar'}</h2><div class="set"><div>Ses ${seg('snd', oo, g.opt.snd)}</div><div>Müzik ${seg('mus', oo, g.opt.mus)}</div><div>Grafik ${seg('gfx', [['oto', 'Oto'], ['low', 'Düşük'], ['med', 'Orta'], ['high', 'Yüksek']], g.opt.gfx)}</div></div><button class="go" data-a="back">${paused ? 'Devam et' : 'Tamam'}</button>${paused ? `<button class="btn" data-a="full">Tam ekran</button>${g.sim.phase === 'fight' ? '<button class="btn" data-a="retry">Bölümü baştan al</button>' : ''}<button class="btn" data-a="home">Ana menü</button>` : ''}</div>`, 'dim');
  }
  confirmNew() { this.screen(`<div class="box"><h2>Baştan başla</h2><p>Bölüm ${this.g.sim.level}, altınların ve bütün silahların silinecek.</p><button class="go" data-a="new2">Sil ve başla</button><button class="btn" data-a="back">Vazgeç</button></div>`, 'dim'); }
  result(r) {
    const tot = r.earned + r.bonus + r.perfect, fin = r.won && r.level === FINAL_LEVEL;
    this.screen(`<div class="box"><h2>${fin ? 'Volkan sustu' : r.won ? `Bölüm ${r.level} tamam` : 'Kule yıkıldı'}</h2>${r.won ? `<div class="stars">${[1, 2, 3].map(i => `<span class="${i <= r.stars ? 'on' : ''}" style="animation-delay:${i * .18}s">${svg('star')}</span>`).join('')}</div>` : `<p>${fmt(r.time)} saniye dayandın. Kazandığın altın ve silahların sende kaldı, güçlenip yeniden dene.</p>`}${fin ? '<p>20 bölümün hepsini savundun. Buradan sonrası sonsuz mod: ne kadar dayanabilirsin?</p>' : ''}
      <dl><dt>Öldürülen düşman</dt><dd>${fmt(r.kills)}</dd><dt>Düşmanlardan</dt><dd>+${fmt(r.earned)}</dd>${r.bonus ? `<dt>Bölüm ödülü</dt><dd>+${fmt(r.bonus)}</dd>` : ''}${r.perfect ? `<dt>Kule hiç hasar almadı</dt><dd>+${fmt(r.perfect)}</dd>` : ''}<dt class="sum">Kasadaki altın</dt><dd class="sum" id="sumT">${fmt(this.g.sim.gold)}</dd></dl><button class="go" data-a="next">${r.won ? (fin ? 'Sonsuz moda geç' : `Bölüm ${r.level + 1}`) : 'Yeniden dene'}</button></div>`, 'dim');
    const end = this.g.sim.gold, t0 = performance.now(), run = () => { const e = $('sumT'); if (!e) return; const f = Math.min(1, (performance.now() - t0) / 1100); e.textContent = fmt(end - tot * (1 - f) ** 3); if (f < 1) requestAnimationFrame(run); }; run();
  }
}
