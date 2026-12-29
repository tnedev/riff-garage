// Decides hit or miss for each expected note from live guitar audio. Runs in the browser and in Node tests.
// It also learns the player's timing (cable, speaker, screen and human delay) from the notes they hit,
// so a constant delay never turns good playing into misses.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./detector.js') : root.Detector;
  const RING = 8192, EARLY = .15, LATE = .2, WIDE = [.2, .42], SHIFT = [-.15, .4]; // seconds
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  class Scorer {
    // events: [{t, d, n:[{s,f}]}] in song seconds. cents: how far each string is out of tune. shift: timing learned earlier, or null.
    constructor(events, { sr = 48000, cents = [0, 0, 0, 0, 0, 0], gateDb = -86, from = -1e9, to = 1e9, shift = null } = {}) {
      Object.assign(this, { sr, cents, gate: Math.pow(10, gateDb / 20), ring: new Float32Array(RING), env: [], onsets: [], next: 0, streak: 0, best: 0, hits: 0, misses: 0, shift: shift || 0, sure: shift !== null, off: [], dry: 0, log: [] });
      this.ev = events.map(e => ({ ...e, state: e.t < from || e.t >= to ? 'skip' : e.state === 'ghost' ? 'ghost' : 'wait' })); // ghost: played by the band at this level
    }
    // Until the timing is known, or after several misses in a row, look much further around the beat.
    window() { return !this.sure || this.dry >= 3 ? WIDE : [EARLY, LATE]; }
    // b: newest samples. t: song time at the end of b. rate: playback speed.
    feed(b, t, rate = 1) {
      const l = this.hear(b, t, rate);
      const out = [], cache = {}, [early, late] = this.window(), spec = L => cache[L] || (cache[L] = D.series(this.ring.subarray(RING - L), this.sr));
      for (let i = this.next; i < this.ev.length; i++) {
        const n = this.ev[i], at = n.t + this.shift * rate; if (at - early * rate > t) break;
        if (n.state !== 'wait') { if (i === this.next) this.next++; continue; }
        if (l > this.gate / 2) {
          const far = o => Math.abs(o.t - at), free = this.onsets.filter(o => !o.used && o.t >= at - early * rate && o.t <= at + late * rate).sort((a, b) => far(a) - far(b));
          for (const o of free) {
            const since = (t - o.t) / rate * this.sr; if (since < 2300 || since > 11000) continue;
            if (this.heard(n, since, spec)) { o.used = true; this.mark(n, 'hit', (o.t - at) / rate, out); this.learn((o.t - n.t) / rate); break; }
          }
        }
        if (n.state === 'wait' && t > at + (late + .2) * rate) this.mark(n, 'miss', 0, out);
      }
      return out;
    }
    // Takes in new audio and notes when a string was picked.
    hear(b, t, rate = 1) {
      this.ring.copyWithin(0, b.length); this.ring.set(b, RING - b.length);
      // onset = sudden rise in the bright part of the sound
      let e = 0, l = 0; for (let i = 1; i < b.length; i++) { const x = b[i] - b[i - 1]; e += x * x; l += b[i] * b[i]; }
      e = Math.sqrt(e / b.length); l = Math.sqrt(l / b.length); this.level = l;
      const past = this.env.slice(-6, -1), base = past.length ? past.reduce((a, v) => a + v, 0) / past.length : 0, last = this.onsets[this.onsets.length - 1];
      if (l > this.gate && e > 1.5 * base && (!last || t - last.t > .07 * rate)) { this.onsets.push({ t: t - b.length / this.sr * rate / 2 }); this.log.push(+this.onsets[this.onsets.length - 1].t.toFixed(3)); }
      this.env.push(e); if (this.env.length > 12) this.env.shift();
      while (this.onsets.length && this.onsets[0].t < t - 1.5) this.onsets.shift();
      return l;
    }
    // "Wait for me" mode: has this one note been played since the last one?
    waitFor(b, t, n) {
      const l = this.hear(b, t); if (!n || l < this.gate / 2) return false; const cache = {}, spec = L => cache[L] || (cache[L] = D.series(this.ring.subarray(RING - L), this.sr));
      for (const o of this.onsets) { const since = (t - o.t) * this.sr; if (!o.used && since >= 2300 && since < 16000 && this.heard(n, since, spec)) { this.onsets.forEach(q => { if (q.t <= o.t) q.used = true; }); return true; } }
      return false;
    }
    learn(off) {
      this.off.push(off); if (this.off.length > 12) this.off.shift(); if (this.off.length < (this.sure ? 6 : 4)) return;
      const m = med(this.off), spread = med(this.off.map(x => Math.abs(x - m))); if (spread > .07) return; // too uneven to trust
      this.shift = Math.max(SHIFT[0], Math.min(SHIFT[1], this.shift + (m - this.shift) * (this.sure ? .25 : 1))); this.sure = true;
    }
    heard(n, since, spec) {
      const want = n.n.map(x => ({ m: D.OPEN[x.s] + x.f, c: this.cents[x.s] || 0 }));
      if (want.length === 1) { // right pitch, either as the string was last tuned or in proper tune
        const p = D.pitch(this.ring.subarray(RING - 2048), this.sr), d = p && (D.midi(p.freq) - want[0].m) * 100;
        if (p && (Math.abs(d - want[0].c) < 40 || Math.abs(d) < 35)) return true;
      }
      if (n.strum) return since >= 8192 && this.strummed(n, want, spec);
      const L = since >= 6144 ? 6144 : since >= 4096 ? 4096 : 0; if (!L) return false;
      
      const s = spec(L), ok = want.filter(w => D.presenceIn(s, w.m, w.c) >= D.PRESENT || (Math.abs(w.c) > 12 && D.presenceIn(s, w.m, 0) >= D.PRESENT + .3)).length;
      return ok >= Math.ceil(want.length / 2);
    }
    // A strummed chord: each of its note names (the seventh is optional) must ring out on at least one of its own strings.
    strummed(n, want, spec) {
      const s = spec(8192), root = want[0].m % 12, own = {}; for (const w of want) { const p = w.m % 12, iv = (p - (n.root ?? root) + 12) % 12; if (iv === 10 || iv === 11) continue; own[p] = Math.max(own[p] ?? -1, Math.min(2, D.presenceIn(s, w.m, w.c), 2), Math.abs(w.c) > 12 ? Math.min(2, D.presenceIn(s, w.m, 0) - .3) : -1); }
      const v = Object.values(own); const four = new Set(want.map(w => w.m % 12)).size > 3; // the extra note of a seventh chord blurs its neighbours, so allow more
      return v.reduce((x, y) => x + y, 0) / v.length > (four ? .3 : .6) && Math.min(...v) > (four ? -.6 : -.1);
    }
    mark(n, state, err, out) {
      n.state = state; n.err = err;
      if (state === 'hit') { this.hits++; this.dry = 0; this.streak++; this.best = Math.max(this.best, this.streak); } else { this.misses++; this.dry++; this.streak = 0; }
      out.push(n);
    }
    get accuracy() { const t = this.hits + this.misses; return t ? this.hits / t : 0; }
    medianError() { const e = this.ev.filter(n => n.state === 'hit').map(n => n.err); return e.length ? med(e) : 0; }
  }
  if (typeof module !== 'undefined') module.exports = { Scorer }; else Object.assign(root, { Scorer });
})(this);
