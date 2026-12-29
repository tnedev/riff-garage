// Synthetic plucked strings (Karplus-Strong) through the detector. Run: node test_detector.js
const D = require('./detector.js'), sr = 48000;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
function pluck(m, secs, gain = 0.1) {
  const P = sr / D.hz(m), L = Math.floor(P - 0.5), fr = P - 0.5 - L, a = (1 - fr) / (1 + fr), d = new Float32Array(L), o = new Float32Array(sr * secs);
  let lp = 0; for (let i = 0; i < L; i++) { lp += 0.35 * (rnd() - lp); d[i] = lp; }
  let prev = 0, ax = 0, ay = 0;
  for (let i = 0, j = 0; i < o.length; i++, j = (j + 1) % L) { const x = d[j], y = 0.998 * 0.5 * (x + prev); prev = x; const z = a * y + ax - a * ay; ax = y; ay = z; d[j] = z; o[i] = x * gain + rnd() * 2e-5; }
  return o;
}
for (const N of [2048, 3072, 4096]) {
  let ok = 0, tot = 0, lat = [], bad = [], ms = 0, cnt = 0, wrong = 0;
  D.OPEN.forEach(o => { for (let f = 0; f <= 12; f++) {
    const m = o + f, x = new Float32Array(sr * 0.7 + 4800); x.set(pluck(m, 0.7), 4800); tot++;
    let run = 0, last = null, first = null;
    for (let e = 4800 + 512; e <= x.length; e += 512) {
      const w = x.subarray(Math.max(0, e - N), e); if (w.length < N || D.rms(w) < 5e-4) continue;
      const t = performance.now(), p = D.pitch(w, sr); ms += performance.now() - t; cnt++;
      if (!p) { run = 0; continue; } run = p.midi === last ? run + 1 : 1; last = p.midi;
      if (run === 2) { if (p.midi !== m) wrong++; else if (first === null) first = (e - 4800) / sr * 1000; }
    }
    if (first !== null) { ok++; lat.push(first); } else bad.push(D.name(m));
  } });
  lat.sort((a, b) => a - b);
  console.log(`window ${N}: ${ok}/${tot} notes, false notes ${wrong}, median ${lat[lat.length >> 1].toFixed(0)} ms, p95 ${lat[Math.floor(lat.length * .95)].toFixed(0)} ms, cpu ${(ms / cnt).toFixed(2)} ms/frame`, bad.join(' '));
}
const CH = { E: [40,47,52,56,59,64], Em: [40,47,52,55,59,64], A: [45,52,57,61,64], Am: [45,52,57,60,64], D: [50,57,62,66], Dm: [50,57,62,65], G: [43,47,50,55,59,67], C: [48,52,55,60,64], F: [41,48,53,57,60,65], E5: [40,47,52], A5: [45,52,57], G5: [43,50,55] };
let good = 0; const miss = [];
for (const [n, ms] of Object.entries(CH)) {
  const x = new Float32Array(sr); ms.forEach((m, i) => { const p = pluck(m, 0.9, 0.05), o = 2400 + i * 400; for (let k = 0; k < p.length && k + o < sr; k++) x[k + o] += p[k]; });
  const g = D.chord(x.subarray(7200, 7200 + 8192), sr); if (g.name === n) good++; else miss.push(`${n}->${g.name}`);
}
console.log(`chords: ${good}/${Object.keys(CH).length}`, miss.join(' '));
