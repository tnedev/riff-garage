// Simulated guitarist: plays each chart quietly, out of tune and with uneven timing, then checks the score.
// Run: node test_game.js [song] [part] [difficulty 1-6]
const { SONGS, OPEN } = require('./songs.js'), { Scorer } = require('./scorer.js'), D = require('./detector.js'), C = require('./chords.js'), A = require('./arrange.js'), sr = 48000;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
const CENTS = [-60, -35, -15, -8, -8, -40];
function string(x, at, len, midi, gain) { // Karplus-Strong pluck, stops when the string is played again
  const P = sr / D.hz(midi), L = Math.floor(P - .5), fr = P - .5 - L, a = (1 - fr) / (1 + fr), d = new Float32Array(L); let lp = 0, prev = 0, ax = 0, ay = 0;
  for (let i = 0; i < L; i++) { lp += .35 * (rnd() - lp); d[i] = lp; }
  for (let i = 0, j = 0; i < len && at + i < x.length; i++, j = (j + 1) % L) { const v = d[j], y = .4985 * (v + prev); prev = v; const z = a * y + ax - a * ay; ax = y; ay = z; d[j] = z; if (at + i >= 0) x[at + i] += v * gain * Math.min(1, (len - i) / 480); }
}
function play(ev, secs, { shift = 0, late = 0, jitter = .03 } = {}) {
  const x = new Float32Array(sr * secs), at = ev.map(e => Math.round((e.t + late + jitter * rnd()) * sr));
  ev.forEach((e, i) => { const end = at[i + 1] || at[i] + e.d * sr; for (const [k, n] of e.n.entries()) string(x, at[i] + (e.strum ? (e.up ? e.n.length - 1 - k : k) * 330 : 0), Math.min(end - at[i], e.d * sr * 1.1), OPEN[n.s] + n.f + shift + CENTS[n.s] / 100, .0011); });
  for (let i = 0; i < x.length; i++) x[i] = Math.round(x[i] * 32768 + rnd() * .5) / 32768; // 16-bit cable at the level measured on the real guitar
  return x;
}
function score(ev, x) { const s = new Scorer(ev, { sr, cents: CENTS }); let ms = 0, worst = 0, n = 0; for (let i = 0; i + 512 <= x.length; i += 512) { const t = performance.now(); s.feed(x.subarray(i, i + 512), (i + 512) / sr); const q = performance.now() - t; ms += q; worst = Math.max(worst, q); n++; } return { s, ms: ms / n, worst }; }
let fail = 0; const pick = process.argv.slice(2);
for (const song of SONGS) for (const [li, lv] of song.levels.entries()) {
  if (pick[0] && (pick[0] !== song.id || +pick[1] !== li)) continue;
  A.strokes(lv.notes, song.bpb); const hard = +pick[2] || 6, all = lv.notes.filter(e => e.need <= hard).map(e => ({ up: e.up, t: e.b * song.spb, d: e.d * song.spb, ...(e.ch ? { ch: e.ch, ...C.atLevel(e.ch, hard, e.up) } : { n: hard >= 5 ? e.n : [e.n[0]] }) }));
  for (const e of lv.notes) for (const n of e.n) if (n.s < 0 || n.s > 5 || n.f < 0 || n.f > 12 || !Number.isFinite(n.f)) throw Error('bad note ' + JSON.stringify(e));
  const t0 = all[0].t - 1, ev = all.map(e => ({ ...e, t: e.t - t0 })).filter(e => e.t < 24), secs = 26;
  const good = score(ev, play(ev, secs)), off = score(ev, play(ev, secs, { shift: 1 })), late = score(ev, play(ev, secs, { late: .3 })), none = score(ev, play([], secs));
  const pc = r => (100 * r.s.accuracy).toFixed(0) + '%';
  // in chromatic tunes a note one fret up can really be the next or previous note, so those are allowed
  const same = ev.filter(e => ev.some(o => o !== e && Math.abs(o.t - e.t) < .45 && OPEN[o.n[0].s] + o.n[0].f + 1 === OPEN[e.n[0].s] + e.n[0].f)).length / ev.length;
  const ok = good.s.accuracy >= .93 && off.s.accuracy <= .1 + same && none.s.hits === 0; if (!ok) fail = 1;
  console.log(ok ? 'PASS' : 'FAIL', song.id, lv.name, 'L' + hard, `${ev.length} notes | played right ${pc(good)} | one fret off ${pc(off)} | 0.3 s late ${pc(late)} | silent ${pc(none)} | cpu ${good.ms.toFixed(2)} ms, worst ${good.worst.toFixed(0)}`);
}
process.exitCode = fail;
