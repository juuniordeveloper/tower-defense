/* ---------- Ses: bütün efektler ve müzik WebAudio ile üretilir ---------- */
export class Sound {
  constructor() { this.on = true; this.music = true; this.last = {}; this.mood = 0; }
  init() {
    if (this.x) { if (this.x.state === 'suspended') this.x.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { const x = this.x = new A(), c = x.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.connect(x.destination); this.master = x.createGain(); this.master.connect(c); this.sfx = x.createGain(); this.sfx.gain.value = .75; this.sfx.connect(this.master); this.mus = x.createGain(); this.mus.connect(this.master);
      const n = x.sampleRate * 2, b = this.nb = x.createBuffer(1, n, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const ir = x.createBuffer(2, x.sampleRate * 2.4, x.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.6); } this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .3; this.rev.connect(rg); rg.connect(this.master);
      const s = x.createBufferSource(); s.buffer = b; s.loop = true; const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 130; const g = x.createGain(); g.gain.value = .5; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(); const l = x.createOscillator(), lg = x.createGain(); l.frequency.value = .13; lg.gain.value = .22; l.connect(lg); lg.connect(g.gain); l.start();
      this.next = x.currentTime + .1; this.beat = 0; this.apply(); setInterval(() => this.seq(), 120); } catch (e) { this.x = null; }
  }
  /* uygulama arka plana geçince ses kesilir */
  suspend(on) { if (this.x) (on ? this.x.suspend() : this.x.resume()).catch(() => { }); }
  apply() { if (!this.x) return; this.master.gain.value = this.on ? .8 : 0; this.mus.gain.value = this.music ? .5 : 0; }
  noise(t, dur, type, f0, f1, q, v, out = this.sfx, wet = 0) { const x = this.x, s = x.createBufferSource(); s.buffer = this.nb; const f = x.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = x.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(g); g.connect(out); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.rev); } s.start(t, Math.random()); s.stop(t + dur + .02); }
  tone(t, dur, type, f0, f1, v, out = this.sfx, wet = 0, atk = .004) { const x = this.x, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur); g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(out); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.rev); } o.start(t); o.stop(t + dur + .02); }
  play(k, gap = .05) {
    if (!this.x || !this.on) return; const t = this.x.currentTime; if (t - (this.last[k] || -9) < gap) return; this.last[k] = t; const r = .92 + Math.random() * .16, N = (...a) => this.noise(t, ...a), O = (...a) => this.tone(t, ...a);
    switch (k) {
      case 'balista': N(.09, 'bandpass', 2200 * r, 700, 1.2, .3); O(.1, 'triangle', 330 * r, 120, .22); break;
      case 'havan': O(.3, 'sine', 150 * r, 42, .7); N(.2, 'lowpass', 900, 120, .7, .5); break;
      case 'civi': N(.05, 'bandpass', 3400 * r, 1500, 2, .16); break;
      case 'zipkin': N(.22, 'bandpass', 1500 * r, 300, 1, .5, this.sfx, .3); O(.3, 'triangle', 210 * r, 60, .4); break;
      case 'gok': N(.35, 'bandpass', 700, 2600 * r, 1.2, .3); break; case 'testere': N(.3, 'bandpass', 3800 * r, 5200, 6, .2); O(.25, 'sawtooth', 420 * r, 560, .06); break;
      case 'asit': N(.25, 'lowpass', 900 * r, 300, 4, .35); O(.18, 'sine', 260 * r, 520, .12); break; case 'su': N(.4, 'bandpass', 1500 * r, 500, .8, .36); break;
      case 'splash': N(.3, 'lowpass', 1800 * r, 300, 1, .28); break; case 'ward': O(.09, 'sine', 1250 * r, 900, .07, this.sfx, .2); break; case 'crack': N(.2, 'highpass', 3500, 1800, 1, .22, this.sfx, .3); break;
      case 'immune': O(.07, 'square', 1900 * r, 1500, .03); break; case 'emp': O(.5, 'sawtooth', 1200, 60, .2, this.sfx, .4); break; case 'dig': N(.3, 'lowpass', 500 * r, 120, 1, .4); break; case 'blink': O(.2, 'sine', 400 * r, 1500, .09, this.sfx, .4); break;
      case 'summon': [196, 233, 277].forEach((f, i) => this.tone(t + i * .05, .5, 'sawtooth', f, f * .97, .05, this.sfx, .5)); break; case 'rise': O(.5, 'triangle', 120, 420 * r, .12, this.sfx, .5); break;
      case 'boom': N(.6, 'lowpass', 1100 * r, 60, .6, .62, this.sfx, .25); O(.4, 'sine', 95 * r, 32, .6); break;
      case 'meteor': N(1.4, 'lowpass', 1800, 40, .7, 1, this.sfx, .6); O(1, 'sine', 80, 24, 1); break; case 'fall': N(.85, 'bandpass', 300, 2600, 1.4, .3); break;
      case 'pulse': O(.4, 'sine', 1500 * r, 620, .09, this.sfx, .4); N(.3, 'highpass', 5000, 3000, .7, .07); break;
      case 'arc': N(.16, 'bandpass', 4200 * r, 1300, 2.4, .42); O(.12, 'sawtooth', 900 * r, 130, .1); break;
      case 'trap': N(.08, 'bandpass', 5200 * r, 2600, 5, .3); O(.07, 'square', 700 * r, 300, .06); break;
      case 'die': N(.2, 'bandpass', 900 * r, 180, 1, .26); O(.2, 'sawtooth', 210 * r, 55, .1); break;
      case 'core': O(.24, 'sine', 940 * r, 300, .13, this.sfx, .3); break;
      case 'hurt': O(.35, 'triangle', 110 * r, 45, .55); N(.2, 'lowpass', 1600, 200, .8, .42); break;
      case 'shield': [392, 587, 784].forEach((f, i) => this.tone(t + i * .06, .9, 'sine', f, f, .13, this.sfx, .6)); break;
      case 'winter': N(1.5, 'bandpass', 900, 5200, .8, .32, this.sfx, .6); [1174, 1567, 2093].forEach((f, i) => this.tone(t + i * .07, .9, 'sine', f, f * .99, .06, this.sfx, .6)); break;
      case 'build': N(.12, 'lowpass', 1500, 200, 1, .5); O(.16, 'triangle', 190, 90, .4); this.tone(t + .09, .3, 'triangle', 660, 655, .12, this.sfx, .3); break;
      case 'upgrade': [523, 659, 988].forEach((f, i) => this.tone(t + i * .07, .35, 'triangle', f, f, .15, this.sfx, .4)); break;
      case 'sell': [880, 660].forEach((f, i) => this.tone(t + i * .06, .15, 'triangle', f, f, .14)); break; case 'tap': O(.05, 'triangle', 520, 400, .1); break; case 'no': O(.16, 'square', 150, 110, .1); break;
      case 'wave': [73, 110].forEach(f => this.tone(t, 1.6, 'sawtooth', f, f * .98, .13, this.sfx, .7, .12)); break;
      case 'roar': O(1.4, 'sawtooth', 130, 38, .36, this.sfx, .6, .08); N(1.3, 'bandpass', 700, 160, .8, .6, this.sfx, .5); break;
      case 'win': [293, 370, 440, 587, 740].forEach((f, i) => this.tone(t + i * .13, 1.5, 'triangle', f, f, .17, this.sfx, .7, .02)); break; case 'lose': [220, 174, 146, 110].forEach((f, i) => this.tone(t + i * .24, 1.4, 'sawtooth', f, f * .97, .11, this.sfx, .7, .03)); break;
      case 'thunder': N(2.6, 'lowpass', 420, 40, .5, .34, this.sfx, .5); break;
    }
  }
  /* karanlık davul + uğultu; savaşta yoğunlaşır */
  seq() {
    const x = this.x; if (!x || x.state !== 'running') return; const step = .19; if (this.next < x.currentTime) this.next = x.currentTime + .05;
    while (this.next < x.currentTime + .3) {
      const t = this.next, b = this.beat % 64, h = this.mood, out = this.mus, kick = v => { this.tone(t, .42, 'sine', 105, 36, v, out, .25); this.noise(t, .07, 'lowpass', 900, 200, .7, v * .3, out); };
      if (h > 0) { if ([0, 6, 8, 14].includes(b % 16)) kick(.75); if (h > 1 && b % 4 === 2) kick(.35); if (b % 8 === 4) this.noise(t, .15, 'bandpass', 1500, 600, 1, .26, out, .3); if (b % 2) this.noise(t, .035, 'highpass', 7000, 6000, .7, .05, out); } else if (b % 32 === 0) kick(.42);
      const root = [73.4, 73.4, 58.3, 65.4][b >> 4]; if (b % 16 === 0) { for (const m of [1, 1.5, 2, h > 1 ? 2.378 : 2.997]) this.tone(t, step * 17, 'sawtooth', root * m, root * m * 1.003, .035, out, .5, .7); this.tone(t, step * 16, 'sine', root / 2, root / 2, .34, out, 0, .2); }
      if (h > 0 && b % 4 === 0) this.tone(t, .22, 'sawtooth', root, root, .1, out); const mel = [0, 3, 7, 8, 7, 3, 2, 0]; if (b % 8 === 0 && (h ? this.beat % 128 > 63 : this.beat % 128 < 64)) this.tone(t, 1.5, 'triangle', root * 4 * Math.pow(2, mel[b / 8] / 12), root * 4 * Math.pow(2, mel[b / 8] / 12), .07, out, .8, .05);
      this.beat++; this.next += step;
    }
  }
}
