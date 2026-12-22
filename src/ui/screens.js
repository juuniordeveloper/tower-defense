/* Tam ekranlar: ana menü, kart seçimi, bölüm sonu, oyun sonu, ayarlar */
import { WEAPONS } from '../config/weapons.js';
import { ENEMIES } from '../config/enemies.js';
import { CARDS, CARD_EVERY, TIERS, cardMax } from '../config/cards.js';
import { goodAgainst } from '../core/advice.js';
import { LANGS, L, t, fmt, enemy, weapon, card } from '../i18n/index.js';

const svg = n => `<svg><use href="#i-${n}"/></svg>`, el = id => document.getElementById(id);
const seg = (a, list, cur) => `<div class="seg">${list.map(([v, n]) => `<button data-a="${a}" data-v="${v}" class="${String(cur) === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const langs = () => `<div class="langs">${Object.entries(LANGS).map(([k, n]) => `<button data-a="lang" data-v="${k}" lang="${k}" class="${L.code === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const row = (a, b, c = '') => `<dt class="${c}">${a}</dt><dd class="${c}">${b}</dd>`;

export class Screens {
  constructor(game) { this.g = game; }
  screen(html, cls = '', at = '') { const e = el('screen'); this.at = at; e.hidden = !html; e.className = cls; e.innerHTML = html || ''; e.scrollTop = 0; }

  menu() {
    const g = this.g, s = g.sim, r = g.rec, has = g.hasSave; el('hud').hidden = true;
    const rec = r.level ? `<aside class="record"><h2>${svg('crown')}${t('record')}</h2><p class="big">${t('level', r.level)}</p><p class="pts">${t('points', fmt(r.score))}</p>${r.runs.length ? `<h3>${t('best')}</h3><ol>${r.runs.slice(0, 5).map(q => `<li><span>${t('level', q.l)}</span><b>${fmt(q.s)}</b></li>`).join('')}</ol>` : ''}<p class="dare">${t('dare', r.level + 1)}</p></aside>` : `<aside class="record none"><h2>${svg('crown')}${t('record')}</h2><p>${t('noRecord')}</p></aside>`;
    this.screen(`<div class="menu"><div class="hero"><h1>${t('title')}</h1><p>${t('tag')}</p><div class="play"><button class="go" data-a="play">${t(has ? 'cont' : 'play')}</button>${has ? `<p>${t('contSub', s.level, fmt(s.score))}</p>` : ''}</div><div class="row">${has ? `<button class="btn" data-a="new">${t('fresh')}</button>` : ''}<button class="btn" data-a="help">${t('how')}</button><button class="btn" data-a="opts">${t('opts')}</button></div>${langs()}</div>${rec}</div>`, 'home', 'menu');
  }
  help() { this.screen(`<div class="box"><h2>${t('how')}</h2><ul>${[1, 2, 3, 4, 5, 6].map(i => `<li>${t('h' + i, CARD_EVERY)}</li>`).join('')}</ul><button class="go" data-a="back">${t('ok')}</button></div>`, 'dim'); }
  opts(paused) {
    const o = this.g.opt, oo = [['true', t('on')], ['false', t('off')]];
    this.screen(`<div class="box"><h2>${t(paused ? 'paused' : 'opts')}</h2><div class="set"><div><span>${t('sound')}</span>${seg('snd', oo, o.snd)}</div><div><span>${t('music')}</span>${seg('mus', oo, o.mus)}</div><div><span>${t('gfx')}</span>${seg('gfx', [['oto', t('auto')], ['low', t('low')], ['med', t('mid')], ['high', t('high')]], o.gfx)}</div><p id="gfxNote" hidden>${t('gfxNote')}</p></div>${langs()}<button class="go" data-a="back">${t(paused ? 'cont' : 'ok')}</button>${paused ? `<div class="row">${Object.keys(this.g.sim.cards).length ? `<button class="btn" data-a="cards">${t('myCards')}</button>` : ''}<button class="btn" data-a="full">${t('full')}</button><button class="btn" data-a="home">${t('home')}</button><button class="btn bad" data-a="quit">${t('quit')}</button></div>` : ''}</div>`, 'dim', 'opts');
  }
  confirm(title, text, yes, act) { this.screen(`<div class="box"><h2>${title}</h2><p>${text}</p><button class="go" data-a="${act}">${yes}</button><button class="btn" data-a="back">${t('cancel')}</button></div>`, 'dim'); }

  /* --- kartlar --- */
  tablet(id, lvl, o = {}) {
    const c = CARDS[id], x = card(id, c.v[lvl - 1]), max = cardMax(id);
    return `<${o.tag || 'div'} class="tablet ${TIERS[c.tier]}" ${o.at || ''}><span class="tier">${t(TIERS[c.tier])}</span><span class="art"><img src="${this.g.thumbs['k_' + id]}" alt=""></span><span class="nm">${x.name}</span><span class="lv">${Array.from({ length: max }, (_, i) => `<i class="${i < lvl ? 'on' : ''} ${o.fresh && i === lvl - 1 ? 'up' : ''}"></i>`).join('')}<em>${lvl > 1 || !o.fresh ? t('cardLevel', lvl) : t('new')}</em></span><span class="tx">${x.text}</span></${o.tag || 'div'}>`;
  }
  offer(flip = -1) {
    const s = this.g.sim, o = s.offer; el('hud').hidden = true;
    this.screen(`<div class="deal"><header><h2>${t('pickTitle')}</h2><p>${t('pickSub')}</p></header><div class="hand">${o.ids.map((id, i) => `<div class="slot ${flip < 0 ? 'in' : flip === i ? 'flip' : ''}" style="--i:${i}">${this.tablet(id, (s.cards[id] || 0) + 1, { fresh: 1, tag: 'button', at: `data-a="pick" data-v="${i}"` })}<button class="roll" data-a="roll" data-v="${i}" ${o.rolled[i] ? 'disabled' : ''}>${svg('roll')}${t(o.rolled[i] ? 'rolled' : 'roll')}</button></div>`).join('')}</div></div>`, 'dim cardsBg', 'offer');
  }
  /** Seçilen kart parlar, ötekiler söner. */
  picked(i, then) { el('screen').querySelectorAll('.slot').forEach((e, k) => e.classList.add(k === i ? 'chosen' : 'gone')); setTimeout(then, 620); }
  deck() { const c = Object.entries(this.g.sim.cards); this.screen(`<div class="deal"><header><h2>${t('myCards')}</h2></header><div class="hand all">${c.map(([k, l]) => this.tablet(k, l)).join('')}</div><button class="go" data-a="back">${t('ok')}</button></div>`, 'dim cardsBg', 'deck'); }

  /* --- sonuçlar --- */
  count(id, end, from) { const t0 = performance.now(), run = () => { const e = el(id); if (!e) return; const f = Math.min(1, (performance.now() - t0) / 1100); e.textContent = fmt(end - (end - from) * (1 - f) ** 3); if (f < 1) requestAnimationFrame(run); }; run(); }
  won(r) {
    const g = this.g, s = g.sim, tot = r.earned + r.bonus + r.perfect + r.interest, rec = g.rec.level, got = Object.keys(WEAPONS).filter(k => WEAPONS[k].unlock === s.level), left = rec - r.level;
    const goal = !rec ? '' : s.level > rec ? `<p class="goal beat">${svg('crown')}${t('recBeat', s.level)}</p>` : `<p class="goal">${svg('crown')}${left <= 1 ? t('recEdge', rec) : t('recLeft', left)}</p>`;
    this.screen(`<div class="box win"><h2>${t('wonTitle', r.level)}</h2>${goal}${got.length ? `<div class="unlock">${got.map(k => `<span><img src="${g.thumbs[k]}" alt=""><b>${weapon(k).name}</b></span>`).join('')}<p>${t('unlocked')}</p></div>` : ''}
      <dl>${row(t('kills'), fmt(r.kills))}${row(t('fromKills'), '+' + fmt(r.earned))}${row(t('bonus'), '+' + fmt(r.bonus))}${r.perfect ? row(t('perfect'), '+' + fmt(r.perfect)) : ''}${r.interest ? row(t('interest'), '+' + fmt(r.interest)) : ''}${row(t('inChest'), `<span id="sumT"></span>`, 'sum')}${row(t('score'), `<span id="sumS"></span>`, 'sum2')}</dl><button class="go" data-a="next">${s.offer ? t('toCards') : t('toLevel', s.level)}</button></div>`, 'dim');
    this.count('sumT', s.gold, s.gold - tot); this.count('sumS', s.score, s.score - r.points);
  }
  /** Oyun bitti: ulaşılan bölüm rekorla yan yana durur. */
  over(r, old) {
    const g = this.g, s = g.sim, best = r.level > old.level || (r.level === old.level && r.score > old.score), max = Math.max(r.level, old.level, 1), cards = Object.entries(s.cards), k = s.killer, tip = k && goodAgainst(k, () => true).slice(0, 3);
    const bar = (n, v, c) => `<div class="${c}"><span>${n}</span><i style="--w:${Math.max(6, 100 * v / max)}%"></i><b>${v || '-'}</b></div>`;
    this.screen(`<div class="box over ${best ? 'best' : ''}"><h2>${t(best && old.level ? 'recNew' : 'lostTitle')}</h2><p class="reach">${t('level', r.level)}</p><p class="pts"><span id="sumS"></span></p>
      <div class="cmp">${bar(t('thisRun'), r.level, 'me')}${old.level ? bar(t('oldRec'), old.level, 'old') : ''}</div><p class="goal ${best ? 'beat' : ''}">${!old.level ? t('firstRec') : best ? t('beatBy', old.level) : r.level === old.level ? t('soClose') : old.level - r.level === 1 ? t('behind1') : t('behind', old.level - r.level)}</p>
      ${k ? `<div class="killer"><img src="${g.thumbs[k]}" alt=""><p>${t('killer', `<b>${enemy(k).name}</b>`)}${tip.length ? '<br>' + t('killerTip', tip.map(w => weapon(w).name).join(', ')) : ''}</p></div>` : ''}
      <dl>${row(t('kills'), fmt(s.stats.kills))}${row(t('totalGold'), fmt(s.stats.earned))}</dl>${cards.length ? `<div class="mini">${cards.map(([c, l]) => `<span title="${card(c, []).name}"><img src="${g.thumbs['k_' + c]}" alt="${card(c, []).name}"><i>${l}</i></span>`).join('')}</div>` : ''}
      <button class="go" data-a="new2">${t('again')}</button><button class="btn" data-a="home">${t('home')}</button></div>`, 'dim', 'over');
    this.count('sumS', r.score, 0);
  }
}
