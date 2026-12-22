/* Giriş noktası */
import { Game } from './game.js';
try { const g = globalThis.KK = new Game(); await g.init(); }
catch (err) { console.error(err); const e = document.getElementById('loadT'); if (e) e.textContent = 'Oyun açılamadı. Tarayıcının 3D (WebGL) desteğini kontrol edip sayfayı yenile.'; }
