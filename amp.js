// Guitar amp built from Web Audio parts: boost, two drive stages, tone controls, speaker cabinet, echo and reverb.
(function (root) {
  const PRESETS = {
    clean: { name: 'Clean', gain: 12, bass: 55, mid: 45, treble: 60, delay: 0, reverb: 30, trim: 4.5 },
    blues: { name: 'Blues crunch', gain: 42, bass: 50, mid: 65, treble: 55, delay: 0, reverb: 25, trim: 1 },
    rock: { name: 'Classic rock', gain: 66, bass: 55, mid: 62, treble: 58, delay: 0, reverb: 15, trim: 0.5 },
    metal: { name: 'Metal', gain: 90, bass: 68, mid: 35, treble: 66, delay: 0, reverb: 8, trim: 0.45 },
    lead: { name: 'Lead', gain: 78, bass: 48, mid: 72, treble: 58, delay: 40, reverb: 35, trim: 0.35 },
    surf: { name: 'Surf', gain: 24, bass: 45, mid: 50, treble: 72, delay: 22, reverb: 80, trim: 2.2, rank: 1 },
    fuzz: { name: 'Fuzz', gain: 100, bass: 60, mid: 72, treble: 46, delay: 0, reverb: 20, trim: 0.36, rank: 3 },
    doom: { name: 'Doom', gain: 96, bass: 92, mid: 45, treble: 36, delay: 12, reverb: 45, trim: 0.36, rank: 5 },
  };
  const curve = f => { const c = new Float32Array(4097); for (let i = 0; i < 4097; i++) c[i] = f((i / 2048 - 1) * 8); return c; };
  class Amp {
    constructor(ctx) {
      this.ctx = ctx; const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
      const F = (type, f, q = .7, gain = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; };
      const S = f => { const n = ctx.createWaveShaper(); n.curve = curve(f); n.oversample = '2x'; return n; };
      this.input = G(); this.boost = G(); this.tight = F('highpass', 75); this.push = F('peaking', 800, .6, 0);
      this.pre = G(); const s1 = S(x => Math.tanh(x + .15) - Math.tanh(.15)), hp = F('highpass', 60), fizz = F('lowpass', 7500); this.pre2 = G(); const s2 = S(Math.tanh);
      this.bass = F('lowshelf', 130); this.mid = F('peaking', 650, .7); this.treble = F('highshelf', 2600);
      const cab = [F('highpass', 80), F('peaking', 115, 1, 3), F('peaking', 420, 1, -3), F('peaking', 2700, 1.1, 5), F('lowpass', 4800, .8), F('lowpass', 5600, .6)];
      this.level = G(); this.echo = ctx.createDelay(1); this.echo.delayTime.value = .36; const fb = G(.32), eLp = F('lowpass', 2500); this.echoMix = G(0);
      const rev = ctx.createConvolver(); rev.buffer = this.room(1.6); this.revMix = G(0);
      this.volume = G(.8); this.on = G(1); const safe = S(x => Math.tanh(x)), sIn = G(1 / 8); this.output = G(); // safe: soft ceiling, never louder than full scale
      const chain = (...n) => n.reduce((a, b) => (a.connect(b), b));
      chain(this.input, this.boost, this.tight, this.push, this.pre, s1, hp, fizz, this.pre2, s2, this.bass, this.mid, this.treble, ...cab, this.level);
      this.level.connect(this.volume); chain(this.level, this.echo, eLp, this.echoMix, this.volume); eLp.connect(fb); fb.connect(this.echo); chain(this.level, rev, this.revMix, this.volume);
      chain(this.volume, this.on, sIn, safe, this.output);
    }
    room(secs) { const c = this.ctx, n = c.sampleRate * secs | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { lp += .45 * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - i / n, 3) * .5; } } return b; }
    ramp(p, v) { p.setTargetAtTime(v, this.ctx.currentTime, .02); }
    set(s) { // knobs 0-100
      const g = s.gain / 100, db = x => Math.pow(10, x / 20);
      this.ramp(this.pre.gain, db(-14 + g * 40) / 8); this.ramp(this.pre2.gain, db(-4 + g * 20) / 8);
      this.ramp(this.push.gain, g * 8); this.ramp(this.tight.frequency, 70 + g * 60);
      this.ramp(this.bass.gain, (s.bass - 50) * .24); this.ramp(this.mid.gain, (s.mid - 50) * .24); this.ramp(this.treble.gain, (s.treble - 50) * .24);
      this.ramp(this.level.gain, .5 * db(8 * Math.pow(1 - g, 2)) * (s.trim || 1)); this.ramp(this.echoMix.gain, s.delay / 100 * .7); this.ramp(this.revMix.gain, s.reverb / 100 * .8);
    }
    setBoost(db) { this.ramp(this.boost.gain, Math.pow(10, db / 20)); }
  }
  Object.assign(root, { Amp, PRESETS });
})(window);
