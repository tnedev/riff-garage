// Guitar note + chord detection. Plain JS: runs in the browser and in Node tests.
(function (root) {
  const NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const OPEN = [40, 45, 50, 55, 59, 64]; // E A D G B e (MIDI)
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const midi = f => 69 + 12 * Math.log2(f / 440);
  const name = m => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  const rms = b => { let s = 0; for (const v of b) s += v * v; return Math.sqrt(s / b.length); };

  // YIN pitch detection for single notes.
  function pitch(buf, sr, { fmin = 70, fmax = 1400, threshold = 0.15 } = {}) {
    const maxLag = Math.floor(sr / fmin), minLag = Math.floor(sr / fmax);
    const W = buf.length - maxLag - 1;
    if (W < maxLag / 2) return null;
    const d = new Float32Array(maxLag + 1);
    let sum = 0; d[0] = 1;
    for (let lag = 1; lag <= maxLag; lag++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + lag]; s += x * x; }
      sum += s;
      d[lag] = sum ? s * lag / sum : 1;
    }
    let lag = -1;
    for (let i = minLag; i < maxLag; i++) {
      if (d[i] < threshold) { while (i + 1 < maxLag && d[i + 1] < d[i]) i++; lag = i; break; }
    }
    if (lag < 1) return null;
    const a = d[lag - 1], b = d[lag], c = d[lag + 1], den = a - 2 * b + c;
    const f = sr / (lag + (den ? (a - c) / (2 * den) : 0));
    const m = midi(f), n = Math.round(m);
    return { freq: f, midi: n, name: name(n), cents: Math.round((m - n) * 100), clarity: 1 - b };
  }

  const TW = {};
  function fftMag(buf, windowed) {
    const n = buf.length, re = new Float64Array(n), im = new Float64Array(n);
    if (!TW[n]) { const c = new Float64Array(n / 2), q = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); q[i] = -Math.sin(2 * Math.PI * i / n); } TW[n] = [c, q]; }
    const [tc, ts] = TW[n];
    for (let i = 0, j = 0; i < n; i++) {
      re[j] = windowed ? buf[i] : buf[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
      let m = n >> 1; while (m >= 1 && j & m) { j ^= m; m >>= 1; } j |= m;
    }
    for (let len = 2; len <= n; len <<= 1) {
      const h = len >> 1, st = n / len;
      for (let i = 0; i < n; i += len) for (let k = 0, w = 0; k < h; k++, w += st) {
        const a = i + k, b = a + h, r = re[b] * tc[w] - im[b] * ts[w], q = re[b] * ts[w] + im[b] * tc[w];
        re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q;
      }
    }
    const out = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) out[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
    return out;
  }

  // 12 values: how much of each note name is present. buf length must be a power of 2.
  function chroma(buf, sr) {
    const mag = fftMag(buf), c = new Float64Array(12), bin = sr / buf.length;
    for (let m = 40; m <= 76; m++) {
      const lo = Math.max(1, Math.floor(hz(m - 0.4) / bin)), hi = Math.ceil(hz(m + 0.4) / bin);
      let p = 0; for (let i = lo; i <= hi; i++) p = Math.max(p, mag[i]);
      c[m % 12] += Math.sqrt(p);
    }
    const top = Math.max(...c) || 1;
    return c.map(v => v / top);
  }

  // Is this note sounding, even with other strings ringing? Compares the note's overtone
  // series with the series of its neighbours. cents = how far the string is out of tune.
  function series(buf, sr) {
    const pad = new Float32Array(16384), n = buf.length;
    for (let i = 0; i < n; i++) pad[i] = buf[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
    const mag = fftMag(pad, true), bin = sr / 16384;
    return (m, cents = 0) => {
      let s = 0;
      for (let h = 1; h <= 5; h++) {
        const f = hz(m + cents / 100) * h, r = Math.pow(2, 20 / 1200), lo = Math.floor(f / r / bin), hi = Math.ceil(f * r / bin);
        let p = 0; for (let i = lo; i <= hi; i++) p = Math.max(p, mag[i]);
        s += Math.log(p + 1e-7);
      }
      return s / 5;
    };
  }
  // Higher = more certain. Above PRESENT counts as heard. Tuned for 6144 samples (128 ms).
  const PRESENT = 0.8;
  function presence(buf, sr, m, cents = 0) { return presenceIn(series(buf, sr), m, cents); }
  function presenceIn(s, m, cents = 0) {
    const near = [-2, -1, 1, 2].map(d => s(m + d, cents));
    return s(m, cents) - Math.max(...near);
  }

  const SHAPES = { '': [0, 4, 7], 'm': [0, 3, 7], '5': [0, 7] };
  function chord(buf, sr) {
    const c = chroma(buf, sr), norm = Math.sqrt(c.reduce((s, v) => s + v * v, 0)) || 1;
    let best = null;
    for (let r = 0; r < 12; r++) for (const [q, iv] of Object.entries(SHAPES)) {
      const score = iv.reduce((s, i) => s + c[(r + i) % 12], 0) / Math.sqrt(iv.length) / norm;
      if (!best || score > best.score) best = { name: NAMES[r] + q, score };
    }
    return best;
  }

  const api = { NAMES, OPEN, hz, midi, name, rms, pitch, chroma, chord, series, presence, presenceIn, PRESENT };
  if (typeof module !== 'undefined') module.exports = api; else root.Detector = api;
})(this);
