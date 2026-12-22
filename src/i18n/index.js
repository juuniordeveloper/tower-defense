/* Dil katmanı. Oyundaki her yazı buradan geçer; yeni dil eklemek için bir sözlük dosyası yeter. */
export const LANGS = { tr: 'Türkçe', en: 'English', es: 'Español', fr: 'Français', ru: 'Русский', zh: '简体中文' };
const LOAD = { tr: () => import('./tr.js'), en: () => import('./en.js'), es: () => import('./es.js'), fr: () => import('./fr.js'), ru: () => import('./ru.js'), zh: () => import('./zh.js') };
export const L = { code: 'tr', d: null };
export function detect() { for (const l of navigator.languages || [navigator.language || 'en']) { const c = l.slice(0, 2).toLowerCase(); if (LANGS[c]) return c; } return 'en'; }
export async function setLang(code) { L.d = (await LOAD[code]()).default; L.code = code; document.documentElement.lang = code === 'zh' ? 'zh-Hans' : code; num = new Intl.NumberFormat(code); one = new Intl.NumberFormat(code, { maximumFractionDigits: 1 }); }
let num = new Intl.NumberFormat('tr'), one = num;
export const fmt = n => num.format(Math.round(n)), dec = n => n >= 10 ? fmt(n) : one.format(n);
const fill = (s, v) => s.replace(/\{(\d)\}/g, (_, i) => v[i] ?? '');
export const t = (k, ...v) => fill(L.d.ui[k] ?? k, v);
export const pct = v => fill(L.d.pct, [fmt(v * 100)]);
export const dmgName = k => L.d.dmg[k];
export const enemy = k => ({ name: L.d.enemy[k][0], note: L.d.enemy[k][1] });
/** Silah: ad, açıklama, neye iyi gelir, iki yol (ad, açıklama) */
export const weapon = k => { const w = L.d.weapon[k]; return { name: w[0], desc: w[1], good: w[2], a: { name: w[3], desc: w[4] }, b: { name: w[5], desc: w[6] } }; };
export const pathName = i => L.d.path[i];
export const towerUp = k => ({ name: L.d.tower[k][0], desc: L.d.tower[k][1] });
export const skill = k => ({ name: L.d.skill[k][0], desc: L.d.skill[k][1] });
export const card = (k, v = []) => ({ name: L.d.card[k][0], text: L.d.card[k][1].replace(/%?\{(\d)\}(\s?%)?/g, m => `<b>${fill(m, v)}</b>`) });
