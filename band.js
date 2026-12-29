// The band: recorded drums, bass, electric guitar and piano, plus synthesised organ and strings, scheduled slightly ahead of time.
// If the recordings cannot be loaded, simple synthesised versions take their place.
(function (root) {
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  class Band {
    constructor(ctx, out) {
      const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
      this.ctx = ctx; this.band = G(1); this.guide = G(1); this.band.connect(out); this.guide.connect(out); this.strings = {};
      const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
      const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 6); this.curve = c; const wc = new Float32Array(1025); for (let i = 0; i < 1025; i++) wc[i] = Math.tanh((i / 512 - 1) * 1.6) / .92; this.warm = wc;
      // one shared room for the whole band
      const rl = n * 1.3 | 0, rb = ctx.createBuffer(2, rl, n); for (let k = 0; k < 2; k++) { const x = rb.getChannelData(k); let lp = 0; for (let i = 0; i < rl; i++) { lp += .4 * ((Math.random() * 2 - 1) - lp); x[i] = lp * Math.pow(1 - i / rl, 3.2) * .5; } }
      const room = ctx.createConvolver(); room.buffer = rb; this.room = G(.5); this.room.connect(room); room.connect(this.band); this.open();
    }
    // Loads the recorded instruments. Each kind keeps a list of takes, so repeated hits never sound identical.
    async load(base = 'samples/') {
      const l = await fetch(base + 'index.json').then(r => r.json()), S = {}; await Promise.all(l.map(async s => { s.buf = await this.ctx.decodeAudioData(await fetch(base + s.f).then(r => r.arrayBuffer())); (S[s.k] ||= []).push(s); })); this.turn = {}; this.S = S;
    }
    take(kind, ok, key = kind) { const l = this.S[kind].filter(ok), i = this.turn[key] = ((this.turn[key] ?? -1) + 1) % l.length; return l[i]; }
    near(kind, m, n = 0) { const l = this.S[kind], d = Math.min(...l.map(s => Math.abs(s.m - m))), c = l.filter(s => Math.abs(s.m - m) < d + .3); return c[n % c.length]; }
    // One recorded hit. level: loudness wanted.
    shot(s, t, level, bus, rate = 1) { const b = this.ctx.createBufferSource(), g = this.ctx.createGain(); b.buffer = s.buf; b.playbackRate.value = rate; g.gain.value = level / s.rms; b.connect(g); g.connect(bus); b.start(t); return [b, g]; }
    // One recorded note at any pitch, stopped after len.
    note(kind, m, t, len, level, bus, { n = 0, rel = .06, bend } = {}) {
      const s = this.near(kind, m, n), b = this.ctx.createBufferSource(); b.buffer = s.buf; b.playbackRate.value = Math.pow(2, (m - s.m) / 12); b.connect(this.env(t, .001, len, level / s.rms, bus, rel));
      if (bend && len > .5) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 5.2; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + .24); g.gain.linearRampToValueAtTime(16, t + .6); o.connect(g); g.connect(b.detune); o.start(t); o.stop(t + len + .05); } b.start(t); b.stop(t + len + rel + .05);
    }
    real(e, t, spb) {
      const v = e.v || 1, len = (e.d || 1) * spb, K = this.kit, u = () => 1 + .06 * (Math.random() - .5);
      switch (e.k) {
        case 'kick': this.shot(this.take('kick', s => s.v === (v > .75 ? 2 : 1)), t, .17 * v, K); return true;
        case 'snare': this.shot(this.take('snare', s => s.v === (v > .85 ? 3 : v > .5 ? 2 : 1)), t, .13 * v * u(), K); return true;
        case 'tom': { const w = e.m >= 55 ? 1 : e.m >= 50 ? 2 : e.m >= 45 ? 3 : 4; this.shot(this.take('tom', s => s.v === w, 'tom' + w), t, .15 * v * u(), K); return true; }
        case 'hat': this.shot(this.take('hat', s => s.v === (v > .7 ? 2 : 1)), t, .032 * v * u(), K, u()); return true;
        case 'ride': this.shot(this.take('ride', () => true), t, .036 * v * u(), K); return true;
        case 'crash': this.shot(this.take('crash', () => true), t, .085 * v, K); return true;
        case 'bass': this.note('bass', e.m, t, len, .15 * v, this.bassBus, { n: this.k = (this.k || 0) + 1 }); return true;
        case 'gtr': case 'chug': { const up = e.up || 7, mute = e.k === 'chug'; [this.rhythmL, this.rhythmR].forEach((bus, side) => { let to = bus; if (mute) { to = this.ctx.createBiquadFilter(); to.frequency.value = 700; to.connect(bus); } (mute ? [0, up] : [0, up, 12]).forEach((i, j) => this.note('gtr', e.m + i, t + side * .008 + j * .004, mute ? Math.min(len, .16) : len, (mute ? .12 : .075) * v, to, { n: side, rel: mute ? .05 : .08 })); }); return true; }
        case 'piano': for (const m of e.ms) this.note('piano', m, t, Math.max(.3, len * .95), .034 * v, this.keysBus, { rel: .18 }); return true;
        case 'demo': case 'guide': case 'tune': case 'harm': { const bus = e.k === 'tune' ? this.tune : e.k === 'harm' ? this.harm : this.lead, big = e.n.length > 3; e.n.forEach((m, j) => this.note('gtr', m, t + (big ? (e.up ? e.n.length - 1 - j : j) * .009 : 0), len * .97, e.n.length > 1 ? .1 / Math.sqrt(e.n.length) : .11, e.k === 'demo' ? this.clean : big && e.k === 'guide' ? this.cleanG : bus, { bend: e.n.length === 1, n: j })); return true; }
      }
      return false;
    }
    open() {
      const x = this.ctx, G = v => { const g = x.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .7, gain = 0) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; }, chain = (...n) => n.reduce((a, b) => (a.connect(b), b));
      this.busB = G(1); this.busG = G(1); this.busB.connect(this.band); this.busG.connect(this.guide); this.wet = G(1); this.wet.connect(this.room);
      const amp = (bus, lp, g, pan, wet, echo) => { const i = G(1), w = x.createWaveShaper(), o = G(g), p = x.createStereoPanner(); w.curve = this.curve; w.oversample = '4x'; p.pan.value = pan; chain(i, F('highpass', 130), w, F('highpass', 85), F('peaking', 130, 1, 2.5), F('peaking', 480, .9, -4), F('peaking', 2500, .9, 5), F('lowpass', lp + 900, .8), F('lowpass', lp + 1900, .6), o, p, bus); const s = G(wet); o.connect(s); s.connect(this.wet); if (echo) { const d = x.createDelay(1), fb = G(.3), m = G(echo); d.delayTime.value = .33; o.connect(d); d.connect(fb); fb.connect(d); d.connect(m); m.connect(bus); } return i; };
      this.rhythmL = amp(this.busB, 3600, .42, -.6, .1); this.rhythmR = amp(this.busB, 3200, .35, .6, .1); this.lead = amp(this.busG, 4200, .4, .2, .2, .15); this.tune = amp(this.busB, 4200, .74, .12, .35, .22); this.harm = amp(this.busB, 4000, .34, -.35, .35, .2);
      const send = (v, w, pan = 0) => { const g = G(v), p = x.createStereoPanner(), s = G(w); p.pan.value = pan; g.connect(p); p.connect(this.busB); g.connect(s); s.connect(this.wet); return g; };
      this.drums = send(1.7, .1);
      // recorded kit: a little compression glues it together
      { const c = x.createDynamicsCompressor(), g = G(1.3), s = G(.1); c.threshold.value = -16; c.ratio.value = 3; c.attack.value = .012; c.release.value = .14; this.kit = G(1); chain(this.kit, F('highshelf', 6000, .7, 3), c, g, this.busB); g.connect(s); s.connect(this.wet); }
      { const w = x.createWaveShaper(); w.curve = this.warm; this.bassBus = G(1.6); chain(this.bassBus, w, F('highpass', 38), F('peaking', 90, .9, 3), F('peaking', 750, 1, 2), F('lowpass', 3800), G(.56), this.busB); }
      this.clean = send(1.5, .22, .15); this.cleanG = G(1.5); this.cleanG.connect(this.busG); this.keysBus = send(1.9, .25, .25); this.padBus = send(2.3, .3); this.organBus = send(1.9, .2, -.25);
    }
    stop() { const { busB, busG, wet } = this, t = this.ctx.currentTime; for (const b of [busB, busG, wet]) { b.gain.setTargetAtTime(0, t, .015); setTimeout(() => b.disconnect(), 150); } this.open(); }
    env(t, a, len, peak, bus, rel = .04) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, Math.max(t + a, t + len - rel)); g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + len - rel) + rel); g.connect(bus); return g; }
    hit(t, len, peak, bus) { const g = this.ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(bus); return g; }
    osc(type, f, t, len, dst, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dst); o.start(t); o.stop(t + len + .06); return o; }
    hiss(t, len, peak, type, f, bus) { const s = this.ctx.createBufferSource(), q = this.ctx.createBiquadFilter(); s.buffer = this.noise; q.type = type; q.frequency.value = f; s.connect(q); q.connect(this.hit(t, len, peak, bus)); s.start(t, Math.random() * .4); s.stop(t + Math.min(len, .55)); }
    // A real plucked string, worked out once per pitch and then reused.
    string(m) {
      if (this.strings[m]) return this.strings[m]; const sr = this.ctx.sampleRate, f = hz(m), n = sr * 3.2 | 0, buf = this.ctx.createBuffer(1, n, sr), x = buf.getChannelData(0), P = sr / f, bright = Math.min(.5, .2 + 60 / f), L = Math.floor(P - bright - .1), fr = P - bright - L, a = (1 - fr) / (1 + fr), d = new Float32Array(L), g = Math.pow(10, -3 / (f * 5)); let lp = 0, prev = 0, ax = 0, ay = 0, pk = 0, mean = 0;
      for (let i = 0; i < L; i++) { lp += .55 * ((Math.random() * 2 - 1) - lp); d[i] = lp; mean += lp / L; } const pick = Math.max(1, L * .14 | 0), raw = d.map((v, i) => (v - mean) * .7 + .45 * (1 - 2 * i / L)); for (let i = 0; i < L; i++) d[i] = raw[i] - .8 * raw[(i + L - pick) % L]; // noise plus a slope, picked near the bridge
      for (let i = 0, j = 0; i < n; i++, j = (j + 1) % L) { const v = d[j], y = g * ((1 - bright) * v + bright * prev); prev = v; const z = a * y + ax - a * ay; ax = y; ay = z; d[j] = z; x[i] = v; pk = Math.max(pk, Math.abs(v)); }
      for (let i = 0; i < n; i++) x[i] /= pk; return this.strings[m] = buf;
    }
    pluck(m, t, len, peak, bus, bend) { const s = this.ctx.createBufferSource(); s.buffer = this.string(m); s.connect(this.env(t, .002, len, peak, bus, .03)); if (bend && len > .5) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 5.3; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + .22); g.gain.linearRampToValueAtTime(14, t + .55); o.connect(g); g.connect(s.detune); o.start(t); o.stop(t + len + .05); } s.start(t); s.stop(t + len + .06); }
    play(e, t, spb) {
      if (this.S && this.real(e, t, spb)) return; const v = e.v || 1, len = (e.d || 1) * spb, B = this.busB, K = this.drums;
      switch (e.k) {
        case 'kick': { const o = this.osc('sine', 160, t, .26, this.hit(t, .26, .95 * v, K)); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + .08); this.hiss(t, .015, .3 * v, 'highpass', 2500, K); break; }
        case 'snare': { this.hiss(t, .19, .5 * v, 'highpass', 1500, K); this.hiss(t, .09, .35 * v, 'bandpass', 900, K); const o = this.osc('triangle', 230, t, .11, this.hit(t, .11, .42 * v, K)); o.frequency.exponentialRampToValueAtTime(165, t + .08); break; }
        case 'tom': { const f = hz(e.m), o = this.osc('sine', f * 1.5, t, .3, this.hit(t, .3, .6 * v, K)); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * .85, t + .16); this.hiss(t, .03, .14 * v, 'bandpass', 1200, K); break; }
        case 'hat': this.hiss(t, .05, .16 * v, 'highpass', 8000, K); break;
        case 'ride': this.hiss(t, .28, .075 * v, 'highpass', 6500, K); this.osc('square', 3150, t, .1, this.hit(t, .1, .012 * v, K)); break;
        case 'shaker': this.hiss(t, .07, .1 * v, 'bandpass', 7000, K); break;
        case 'crash': this.hiss(t, .5, .3 * v, 'highpass', 4800, K); break;
        case 'click': this.osc('square', e.hi ? 1500 : 1000, t, .04, this.hit(t, .05, .16, B)); break;
        case 'bass': { const f = this.ctx.createBiquadFilter(); f.frequency.setValueAtTime(1300, t); f.frequency.exponentialRampToValueAtTime(420, t + .16); f.connect(this.env(t, .005, len, .16 * v, B)); this.osc('sawtooth', hz(e.m), t, len, f); this.osc('sine', hz(e.m), t, len, f); break; }
        case 'gtr': case 'chug': { const up = e.up || 7, mute = e.k === 'chug'; for (const [bus, off] of [[this.rhythmL, 0], [this.rhythmR, .009]]) { let to = bus; if (mute) { to = this.ctx.createBiquadFilter(); to.frequency.value = 620; to.connect(bus); } for (const i of mute ? [0, up] : [0, up, 12]) this.pluck(e.m + i, t + off, len, (mute ? .5 : .28) * v, to); } break; }
        case 'piano': for (const m of e.ms) { const l = Math.max(.35, len), g = this.hit(t, l + .5, .11 * v, this.keysBus); this.osc('triangle', hz(m), t, l + .4, g); this.osc('sine', hz(m) * 2.003, t, l, this.hit(t, .35, .05 * v, this.keysBus)); } break;
        case 'bell': for (const m of e.ms) this.osc('sine', hz(m), t, .5, this.hit(t, .5, .05 * v, this.keysBus)); break;
        case 'organ': for (const m of e.ms) { const g = this.env(t, .012, len, .035 * v, this.organBus, .05); for (const [h, a] of [[1, 0], [2, 3], [3, -3]]) this.osc('sine', hz(m) * h, t, len, g, a); } break;
        case 'pad': { const f = this.ctx.createBiquadFilter(); f.frequency.value = 1700; f.connect(this.padBus); for (const m of e.ms) { const g = this.env(t, Math.min(.18, len / 3), len, .03 * v, f, Math.min(.2, len / 3)); this.osc('sawtooth', hz(m), t, len + .1, g, -7); this.osc('sawtooth', hz(m), t, len + .1, g, 7); } break; }
        case 'demo': case 'guide': case 'tune': case 'harm': { const bus = e.k === 'tune' || e.k === 'demo' ? this.tune : e.k === 'harm' ? this.harm : this.lead; for (const m of e.n) this.pluck(m, t, len * .96, e.n.length > 1 ? .4 : .6, bus, true); }
      }
    }
  }
  root.Band = Band;
})(window);
