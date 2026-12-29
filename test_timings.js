// Checks the songs with exact timings: order, lengths, playable chords, and that taps on chord changes find the right place. Run: node test_timings.js
const { FAMOUS, fitChanges } = require('./famous.js'), Chords = require('./chords.js'), T = FAMOUS.filter(s => s.timed); let bad = 0; const no = (...a) => { bad++; console.log(...a); }, ids = new Set();
for (const s of FAMOUS) { if (ids.has(s.id)) no('duplicate', s.id); ids.add(s.id); if (!/^[\w-]{11}$/.test(s.yt)) no('video id', s.id); }
for (const s of T) {
  const ct = s.chords.map(c => ({ t: s.at(c.b), z: s.at(c.b + c.d), name: c.name })); let last = -1; for (const c of ct) { Chords.chord(c.name); if (!(c.t > last) || !(c.z > c.t)) no('order', s.title, c); last = c.t; } if (last > s.length) no('past the end', s.title);
  for (let t = 0; t < s.length; t += .7) if (Math.abs(s.at(s.beat(t)) - t) > .001) { no('beat and time disagree', s.title, t); break; }
  // the middle of Here Comes the Sun is counted in half beats, so it is left out here
  const pace = s.chords.slice(0, -4).filter(c => c.d >= 3).map(c => (s.at(c.b + c.d) - s.at(c.b)) / c.d / s.spb); if (s.id !== 'f-hcsun' && pace.some(p => p < .65 || p > 1.45)) no('tempo jumps', s.title, Math.min(...pace).toFixed(2), Math.max(...pace).toFixed(2));
  if (!s.sections.some(q => q.play) || !s.levels[0].notes.some(n => n.need === 1)) no('nothing to play', s.title);
  if (s.levels[0].notes.some(n => !(n.b >= 0 && n.d > 0 && s.at(n.b) < s.length))) no('bad note', s.title);
}
// taps up to 70 ms late or early, on a video that starts 1.7 s later than the record
let near = 0; for (const s of T) { const ct = s.chords.map(c => ({ t: s.at(c.b) })), five = ct.slice(4, 9), f = fitChanges(five.map((c, i) => c.t + 1.7 + [.05, -.03, .07, .02, .06][i]), ct); if (Math.abs(f.off - 1.7) < .08) near++; }
if (near < T.length * .6) no('tapping found the place in only', near);
console.log(bad ? `${bad} problems` : `All ${T.length} timed songs OK. Five taps found the place in ${near} of them.`); process.exitCode = bad ? 1 : 0;
