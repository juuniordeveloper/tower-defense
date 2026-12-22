/* Giriş noktası */
import { Game } from './game.js';
import { L, setLang, detect, t } from './i18n/index.js';
try { const g = globalThis.KK = new Game(); await g.init(); }
catch (err) { console.error(err); const e = document.getElementById('loadT'); if (e) { if (!L.d) await setLang(detect()); e.textContent = t('loadErr'); } }
