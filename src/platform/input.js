/* Dokunma, fare ve klavye */
import { TAU, clamp } from '../core/math.js';
export function bindInput(canvas, g) {
  const P = new Map(); let moved = 0, btn = 0; canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { g.snd.init(); try { canvas.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { moved = 0; btn = e.button; } else moved = 99; });
  canvas.addEventListener('pointermove', e => {
    g.mx = e.clientX; g.my = e.clientY; const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (P.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 9) { if (btn === 2) g.rig.turn(-dx * .005, dy * .004); else g.rig.pan(dx, dy, g.H); } }
    else if (P.size === 2) {
      const o = [...P.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 10 && b > 10) g.rig.zoom(a / b);
      let r = Math.atan2(e.clientY - o[1], e.clientX - o[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]); if (r > Math.PI) r -= TAU; if (r < -Math.PI) r += TAU; g.rig.turn(r); g.rig.pan(dx / 2, dy / 2, g.H);
    }
    p[0] = e.clientX; p[1] = e.clientY;
  });
  const up = e => { if (!P.delete(e.pointerId)) return; if (e.type === 'pointerup' && !P.size && moved <= 9 && btn === 0) g.tap(e.clientX, e.clientY); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); g.rig.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0014)); }, { passive: false });
  addEventListener('keydown', e => {
    if (e.repeat || g.inMenu) return;
    if (e.code === 'Space') { e.preventDefault(); g.toggle(); return; } if (g.screenOpen()) return;
    const k = { Digit1: 'meteor', Digit2: 'ayaz', Digit3: 'kalkan' }[e.code]; if (k) g.useSkill(k); if (e.code === 'Escape') g.back();
  });
}
