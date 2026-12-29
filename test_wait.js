// "Wait for me" mode: right notes move the song on, wrong notes don't. Run: node test_wait.js
const { SONGS, OPEN } = require('./songs.js'), { Scorer } = require('./scorer.js'), fs = require('fs'), D = require('./detector.js'), sr = 48000, src = fs.readFileSync(__dirname + '/test_game.js', 'utf8');
const play = new Function('D', 'OPEN', 'sr', src.slice(src.indexOf('let seed'), src.indexOf('function score')) + ';return play')(D, OPEN, sr), CENTS = [-60, -35, -15, -8, -8, -40]; let bad = 0;
for (const [id, lv] of [['ode', 0], ['solo', 0], ['sun', 1], ['king', 1]]) {
  const notes = SONGS.find(s => s.id === id).levels[lv].notes.slice(0, 24), seq = []; let t = .5; const wrongAt = [];
  notes.forEach((n, i) => { if (i % 4 === 2) { seq.push({ t, d: .5, n: n.n.map(x => ({ s: x.s, f: x.f + 3 })) }); wrongAt.push(t); t += .6; } seq.push({ t, d: .5, n: n.n, i }); t += .45 + (i % 3) * .2; }); // a wrong note (3 frets up) before every 4th
  const x = play(seq, t + 1, { jitter: 0 }), s = new Scorer([], { cents: CENTS }); let i = 0; const moved = []; for (let k = 0; k + 512 <= x.length; k += 512) if (s.waitFor(x.subarray(k, k + 512), (k + 512) / sr, notes[i])) { moved.push((k + 512) / sr); i++; }
  const right = seq.filter(e => e.i !== undefined), okT = moved.filter((m, j) => right[j] && m > right[j].t && m < right[j].t + .3).length, ok = okT === notes.length; if (!ok) bad = 1; console.log(ok ? 'PASS' : 'FAIL', id, lv, `moved on correctly ${okT}/${notes.length}, wrong notes tried ${wrongAt.length}, average response ${Math.round(1000 * moved.reduce((a, m, j) => a + m - (right[j] ? right[j].t : m), 0) / moved.length)} ms`);
}
process.exitCode = bad;
